import {
  CONCEPT_BRIEFS,
  GLOSSARY_TERMS,
  GPS_WAYPOINTS,
  getGlossaryTerm,
} from '../data/curriculum';
import { gameAudio } from '../audio';
import { gameBus, type HudTelemetry } from '../events';
import type { RadarScene } from '../scenes/RadarScene';

export class HudController {
  private root: HTMLElement;
  private scene: RadarScene;
  private lastTelemetry: HudTelemetry | null = null;

  // Persistent DOM sections
  private titleOverlay: HTMLDivElement;
  private hudTop: HTMLElement;
  private tutorialStrip: HTMLDivElement;
  private workspaceMid: HTMLDivElement;
  private dockEl: HTMLElement;
  private modalHost: HTMLDivElement;
  private toastEl: HTMLDivElement;
  private toastTimer: number | null = null;

  // Dynamic sub-elements to avoid rebuilding slider DOM while dragging
  private currentDockMode: 'none' | 'gps' | 'pta' = 'none';
  private oscCanvas: HTMLCanvasElement | null = null;
  private glossaryOpen = false;
  private activeModalType: 'none' | 'concept' | 'glossary' | 'discovery' = 'none';

  constructor(root: HTMLElement, scene: RadarScene) {
    this.root = root;
    this.scene = scene;

    // 1. Title Overlay
    this.titleOverlay = document.createElement('div');
    this.titleOverlay.className = 'title-overlay';
    this.titleOverlay.innerHTML = `
      <div class="title-card">
        <div class="title-eyebrow">DEEP-SPACE ASTROPHYSICS SIMULATOR</div>
        <h1 class="title-heading">PULSAR BEACON <span>NAVIGATOR</span></h1>
        <p class="title-subtitle">
          Triangulate your spacecraft across the Milky Way using millisecond pulsar lighthouses,
          then analyze 60 cosmic clocks to detect gravitational waves from orbiting supermassive black holes.
        </p>
        <div class="title-cta-row">
          <button type="button" class="btn-gold" id="btn-launch-mission">LAUNCH MISSION</button>
          <div class="title-secondary-row">
            <button type="button" class="btn-obsidian" id="btn-start-pta">60-PULSAR ARRAY</button>
            <button type="button" class="btn-obsidian" id="btn-title-glossary">GLOSSARY</button>
          </div>
        </div>
      </div>
    `;

    // 2. Top HUD Bar
    this.hudTop = document.createElement('header');
    this.hudTop.className = 'hud-top';
    this.hudTop.style.display = 'none';
    this.hudTop.innerHTML = `
      <div class="hud-pill interactive">
        <div class="mission-title-block">
          <span class="mission-kicker" id="hud-kicker">GALACTIC GPS</span>
          <span class="mission-name" id="hud-mission-name">Proxima Relay</span>
        </div>
      </div>
      <div class="mode-tabs interactive" role="tablist" aria-label="Observatory Mode">
        <button type="button" class="mode-tab active" id="tab-gps">Galactic GPS</button>
        <button type="button" class="mode-tab" id="tab-pta">60-Pulsar PTA</button>
      </div>
      <div class="hud-actions interactive">
        <div class="hud-pill">
          <span class="stat-chip" id="hud-score">0 PTS</span>
        </div>
        <button type="button" class="icon-btn" id="btn-glossary" title="Astrophysics Glossary">GLOSSARY</button>
        <button type="button" class="icon-btn" id="btn-mute" title="Toggle Audio">SFX ON</button>
      </div>
    `;

    // 3. Tutorial Hint Strip
    this.tutorialStrip = document.createElement('div');
    this.tutorialStrip.className = 'tutorial-strip';
    this.tutorialStrip.style.display = 'none';

    // 4. Instrument Dock
    this.workspaceMid = document.createElement('div');
    this.workspaceMid.className = 'workspace-middle';
    this.workspaceMid.style.display = 'none';

    this.dockEl = document.createElement('aside');
    this.dockEl.className = 'instrument-dock interactive';
    this.workspaceMid.appendChild(this.dockEl);

    // 5. Modal Host & Toast
    this.modalHost = document.createElement('div');
    this.toastEl = document.createElement('div');
    this.toastEl.className = 'toast-banner';
    this.toastEl.style.display = 'none';

    this.root.append(
      this.hudTop,
      this.tutorialStrip,
      this.workspaceMid,
      this.titleOverlay,
      this.modalHost,
      this.toastEl,
    );

    this.bindStaticButtons();
    this.bindBusEvents();
  }

  private bindStaticButtons(): void {
    this.titleOverlay.querySelector('#btn-launch-mission')?.addEventListener('click', () => {
      this.scene.startMission('gps');
    });
    this.titleOverlay.querySelector('#btn-start-pta')?.addEventListener('click', () => {
      this.scene.startMission('pta');
    });
    this.titleOverlay.querySelector('#btn-title-glossary')?.addEventListener('click', () => {
      gameAudio.unlockAndStartBgm();
      gameAudio.playSfx('ui_click');
      this.openGlossaryModal();
    });

    this.hudTop.querySelector('#tab-gps')?.addEventListener('click', () => {
      this.scene.switchMode('gps');
    });
    this.hudTop.querySelector('#tab-pta')?.addEventListener('click', () => {
      this.scene.switchMode('pta');
    });
    this.hudTop.querySelector('#btn-glossary')?.addEventListener('click', () => {
      gameAudio.playSfx('ui_click');
      this.openGlossaryModal();
    });
    this.hudTop.querySelector('#btn-mute')?.addEventListener('click', () => {
      const muted = gameAudio.toggleMute();
      this.updateMuteLabel(muted);
    });
  }

  private bindBusEvents(): void {
    gameBus.on('telemetry:update', (telemetry) => {
      this.lastTelemetry = telemetry;
      this.renderTelemetry(telemetry);
    });

    gameBus.on('concept:show', (conceptId) => {
      this.openConceptModal(conceptId);
    });

    gameBus.on('discovery:show', (payload) => {
      this.openDiscoveryModal(payload);
    });

    gameBus.on('toast:show', (message) => {
      this.showToast(message);
    });

    gameBus.on('audio:muteChanged', (muted) => {
      this.updateMuteLabel(muted);
    });
  }

  private updateMuteLabel(muted: boolean): void {
    const btn = this.hudTop.querySelector('#btn-mute');
    if (btn) btn.textContent = muted ? 'MUTED' : 'SFX ON';
  }

  private showToast(message: string): void {
    this.toastEl.textContent = message;
    this.toastEl.style.display = 'block';
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.style.display = 'none';
      this.toastTimer = null;
    }, 2800);
  }

  private renderTelemetry(t: HudTelemetry): void {
    const isPlaying = t.snapshot.screen === 'playing';
    const modalBlocking = this.isModalOpen();
    this.titleOverlay.style.display = isPlaying || modalBlocking ? 'none' : 'flex';
    this.hudTop.style.display = isPlaying && !modalBlocking ? 'flex' : 'none';
    this.workspaceMid.style.display = isPlaying && !modalBlocking ? 'flex' : 'none';

    if (!isPlaying || modalBlocking) {
      this.tutorialStrip.style.display = 'none';
      return;
    }

    // Update Top Bar
    const kickerEl = this.hudTop.querySelector('#hud-kicker');
    const nameEl = this.hudTop.querySelector('#hud-mission-name');
    const scoreEl = this.hudTop.querySelector('#hud-score');
    const tabGps = this.hudTop.querySelector('#tab-gps');
    const tabPta = this.hudTop.querySelector('#tab-pta');

    if (kickerEl) kickerEl.textContent = `${t.waypointSector} • ${t.waypointDistance}`;
    if (nameEl) nameEl.textContent = t.waypointName;
    if (scoreEl) scoreEl.textContent = `${t.snapshot.score} PTS`;
    tabGps?.classList.toggle('active', t.mode === 'gps');
    tabPta?.classList.toggle('active', t.mode === 'pta');

    // Update Tutorial Hint
    if (t.tutorialHint && !t.warping) {
      this.tutorialStrip.style.display = 'block';
      this.tutorialStrip.innerHTML = `<strong>GUIDANCE:</strong> ${t.tutorialHint}`;
    } else {
      this.tutorialStrip.style.display = 'none';
    }

    // Build or update Instrument Dock without destroying active sliders
    if (this.currentDockMode !== t.mode) {
      this.buildInstrumentDock(t.mode);
    }

    if (t.mode === 'gps') {
      this.updateGpsDock(t);
    } else {
      this.updatePtaDock(t);
    }
  }

  private buildInstrumentDock(mode: 'gps' | 'pta'): void {
    this.currentDockMode = mode;
    this.oscCanvas = null;

    if (mode === 'gps') {
      this.dockEl.innerHTML = `
        <div class="panel-header">
          <span class="panel-title">4-Pulsar Triangulation</span>
          <span class="panel-sub" id="gps-lock-count">0/4 LOCKED</span>
        </div>
        <div class="beacon-grid" id="gps-beacon-grid"></div>
        <div class="phase-meter-box">
          <div class="slider-label-row">
            <span id="gps-selected-label" style="font-size:12px;color:#F5C542;">PSR J0437-4715</span>
            <span class="panel-sub">PULSE SYNC</span>
          </div>
          <div class="phase-bar-track">
            <div class="phase-bar-zone" id="gps-sync-zone"></div>
            <div class="phase-bar-needle" id="gps-sync-needle"></div>
          </div>
          <button type="button" class="btn-gold" id="btn-lock-beacon">LOCK BEACON</button>
        </div>
        <div class="slider-group">
          <div class="slider-label-row">
            <span>Z-Axis Depth (Altitude)</span>
            <span class="slider-val" id="gps-z-val">0 ly</span>
          </div>
          <input type="range" class="gold-slider" id="slider-z-depth" min="-100" max="100" step="1" value="0" />
        </div>
        <div class="readout-grid">
          <div class="readout-cell">
            <div class="readout-label">3D Fix Accuracy</div>
            <div class="readout-value gold" id="gps-fix-acc">0%</div>
          </div>
          <div class="readout-cell">
            <div class="readout-label">Position Error</div>
            <div class="readout-value" id="gps-fix-err">--- km</div>
          </div>
        </div>
        <button type="button" class="btn-gold" id="btn-warp-jump" disabled>ENGAGE WARP JUMP</button>
      `;

      const zSlider = this.dockEl.querySelector('#slider-z-depth') as HTMLInputElement | null;
      zSlider?.addEventListener('input', () => {
        this.scene.setEstimatedZ(Number(zSlider.value));
      });

      this.dockEl.querySelector('#btn-lock-beacon')?.addEventListener('click', () => {
        this.scene.lockSelectedBeacon();
      });

      this.dockEl.querySelector('#btn-warp-jump')?.addEventListener('click', () => {
        this.scene.triggerWarp();
      });
    } else {
      this.dockEl.innerHTML = `
        <div class="panel-header">
          <span class="panel-title">60-Pulsar Timing Array</span>
          <span class="panel-sub">GW DETECTOR</span>
        </div>
        <div class="slider-group">
          <div class="slider-label-row">
            <span>Frequency Filter</span>
            <span class="slider-val" id="pta-freq-val">4.0 nHz</span>
          </div>
          <input type="range" class="gold-slider" id="slider-pta-freq" min="2" max="16" step="0.1" value="4" />
        </div>
        <div class="readout-grid">
          <div class="readout-cell">
            <div class="readout-label">Signal-to-Noise</div>
            <div class="readout-value gold" id="pta-snr-val">0%</div>
          </div>
          <div class="readout-cell">
            <div class="readout-label">Source Match</div>
            <div class="readout-value" id="pta-align-val">0%</div>
          </div>
        </div>
        <div class="oscilloscope-wrap">
          <div class="slider-label-row" style="margin-bottom:4px;">
            <span style="font-size:11px;color:#A9B2C4;" id="pta-osc-name">PSR Residual</span>
            <span style="font-size:11px;color:#F5C542;">±50 ns</span>
          </div>
          <canvas class="oscilloscope-canvas" id="pta-osc-canvas" width="260" height="64"></canvas>
        </div>
        <button type="button" class="btn-gold" id="btn-lock-gw" disabled>LOCK GW SIGNATURE</button>
      `;

      this.oscCanvas = this.dockEl.querySelector('#pta-osc-canvas') as HTMLCanvasElement | null;
      const freqSlider = this.dockEl.querySelector('#slider-pta-freq') as HTMLInputElement | null;
      freqSlider?.addEventListener('input', () => {
        this.scene.setPtaFilterFreq(Number(freqSlider.value));
      });

      this.dockEl.querySelector('#btn-lock-gw')?.addEventListener('click', () => {
        this.scene.lockGwSignature();
      });
    }
  }

  private updateGpsDock(t: HudTelemetry): void {
    const lockCountEl = this.dockEl.querySelector('#gps-lock-count');
    if (lockCountEl) {
      lockCountEl.textContent = `${t.snapshot.lockedBeacons}/${t.snapshot.totalBeacons} LOCKED`;
    }

    const grid = this.dockEl.querySelector('#gps-beacon-grid');
    if (grid) {
      if (grid.children.length !== t.beacons.length) {
        grid.innerHTML = '';
        t.beacons.forEach((b, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'beacon-slot';
          btn.dataset.idx = String(idx);
          btn.innerHTML = `
            <span class="beacon-slot-name">${b.catalogName.replace('PSR ', '')}</span>
            <span class="beacon-slot-meta"><span>${b.spinHz} Hz</span><span class="status-tag">OPEN</span></span>
          `;
          btn.addEventListener('click', () => this.scene.selectBeacon(idx));
          grid.appendChild(btn);
        });
      }

      t.beacons.forEach((b, idx) => {
        const slot = grid.children[idx] as HTMLElement | undefined;
        if (!slot) return;
        slot.classList.toggle('selected', idx === t.selectedBeaconIndex);
        slot.classList.toggle('locked', b.locked);
        const nameSpan = slot.querySelector('.beacon-slot-name');
        const statusSpan = slot.querySelector('.status-tag');
        if (nameSpan) nameSpan.textContent = b.catalogName.replace('PSR ', '');
        if (statusSpan) statusSpan.textContent = b.locked ? 'LOCKED' : 'SYNC';
      });
    }

    const activeBeacon = t.beacons[t.selectedBeaconIndex];
    const wp = GPS_WAYPOINTS[t.snapshot.waypointIndex];
    const selLabel = this.dockEl.querySelector('#gps-selected-label');
    const zoneEl = this.dockEl.querySelector('#gps-sync-zone') as HTMLElement | null;
    const needleEl = this.dockEl.querySelector('#gps-sync-needle') as HTMLElement | null;
    const lockBtn = this.dockEl.querySelector('#btn-lock-beacon') as HTMLButtonElement | null;

    if (activeBeacon && wp) {
      if (selLabel) selLabel.textContent = `${activeBeacon.catalogName} • ${activeBeacon.spinHz} Hz`;
      if (zoneEl) {
        const leftPct = (activeBeacon.targetPhase - wp.lockWindow) * 100;
        const widthPct = wp.lockWindow * 200;
        zoneEl.style.left = `${leftPct}%`;
        zoneEl.style.width = `${widthPct}%`;
      }
      if (needleEl) {
        needleEl.style.left = `${activeBeacon.phase * 100}%`;
      }
      if (lockBtn) {
        const allLocked = t.snapshot.lockedBeacons === t.snapshot.totalBeacons;
        lockBtn.disabled = allLocked || t.warping;
        lockBtn.textContent = allLocked
          ? 'ALL 4 BEACONS LOCKED'
          : activeBeacon.locked
            ? 'SELECT NEXT BEACON'
            : 'LOCK BEACON';
      }
    }

    const zSlider = this.dockEl.querySelector('#slider-z-depth') as HTMLInputElement | null;
    const zVal = this.dockEl.querySelector('#gps-z-val');
    if (zSlider && document.activeElement !== zSlider) {
      zSlider.value = String(Math.round(t.estimatedZ));
    }
    if (zVal) {
      const sign = t.estimatedZ > 0 ? '+' : '';
      zVal.textContent = `${sign}${Math.round(t.estimatedZ)} ly`;
    }

    const accEl = this.dockEl.querySelector('#gps-fix-acc');
    const errEl = this.dockEl.querySelector('#gps-fix-err');
    const warpBtn = this.dockEl.querySelector('#btn-warp-jump') as HTMLButtonElement | null;

    if (accEl) {
      accEl.textContent = `${t.fixAccuracyPct}%`;
      accEl.className = `readout-value ${t.fixReady ? 'good' : 'gold'}`;
    }
    if (errEl) {
      errEl.textContent = `${t.fixErrorKm} km`;
      errEl.className = `readout-value ${t.fixReady ? 'good' : ''}`;
    }
    if (warpBtn) {
      warpBtn.disabled = !t.fixReady || t.warping;
      warpBtn.textContent = t.warping ? 'WARPING...' : 'ENGAGE WARP JUMP';
    }
  }

  private updatePtaDock(t: HudTelemetry): void {
    const freqSlider = this.dockEl.querySelector('#slider-pta-freq') as HTMLInputElement | null;
    const freqVal = this.dockEl.querySelector('#pta-freq-val');
    const snrEl = this.dockEl.querySelector('#pta-snr-val');
    const alignEl = this.dockEl.querySelector('#pta-align-val');
    const oscName = this.dockEl.querySelector('#pta-osc-name');
    const lockBtn = this.dockEl.querySelector('#btn-lock-gw') as HTMLButtonElement | null;

    if (freqSlider && document.activeElement !== freqSlider) {
      freqSlider.value = t.ptaFilterFreq.toFixed(1);
    }
    if (freqVal) freqVal.textContent = `${t.ptaFilterFreq.toFixed(1)} nHz`;
    if (snrEl) {
      snrEl.textContent = `${t.ptaSnrPct}%`;
      snrEl.className = `readout-value ${t.ptaSnrPct >= 78 ? 'good' : 'gold'}`;
    }
    if (alignEl) {
      alignEl.textContent = `${t.ptaAlignmentPct}%`;
      alignEl.className = `readout-value ${t.ptaAlignmentPct >= 70 ? 'good' : ''}`;
    }
    if (oscName) oscName.textContent = t.ptaSelectedPulsarName;
    if (lockBtn) {
      lockBtn.disabled = !t.ptaCanLock;
      lockBtn.textContent = t.ptaGwDetected ? 'GW SIGNATURE MAPPED' : 'LOCK GW SIGNATURE';
    }

    // Draw live Timing Residual Oscilloscope
    if (this.oscCanvas) {
      const ctx = this.oscCanvas.getContext('2d');
      if (ctx) {
        const cw = this.oscCanvas.width;
        const ch = this.oscCanvas.height;
        ctx.clearRect(0, 0, cw, ch);

        // Center baseline
        ctx.strokeStyle = 'rgba(245, 197, 66, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, ch / 2);
        ctx.lineTo(cw, ch / 2);
        ctx.stroke();

        // Residual waveform
        const series = t.ptaSelectedResidualSeries;
        if (series.length > 1) {
          ctx.strokeStyle = t.ptaSnrPct >= 78 ? '#7BF1A8' : '#F5C542';
          ctx.lineWidth = 2;
          ctx.beginPath();
          series.forEach((val, idx) => {
            const x = (idx / (series.length - 1)) * cw;
            const y = ch / 2 - (val / 55) * (ch * 0.44);
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.stroke();
        }
      }
    }
  }

  // ==================== EDUCATIONAL MODALS ====================

  public openConceptModal(conceptId: string): void {
    const brief = CONCEPT_BRIEFS[conceptId];
    if (!brief) return;
    this.activeModalType = 'concept';
    this.scene.setConceptActive(conceptId);

    let activeTermId = brief.keyTermIds[0] ?? '';

    const renderModal = () => {
      const term = getGlossaryTerm(activeTermId);
      const chipsHtml = brief.keyTermIds
        .map((id) => {
          const gt = getGlossaryTerm(id);
          if (!gt) return '';
          return `<button type="button" class="term-chip ${id === activeTermId ? 'active' : ''}" data-term-id="${id}">${gt.term}</button>`;
        })
        .join('');

      this.modalHost.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card" role="dialog" aria-modal="true">
            <div class="modal-badge">${brief.badge}</div>
            <h2 class="modal-title">${brief.title}</h2>
            <p class="modal-body">${brief.summary}</p>
            <div class="real-world-box">
              <strong>Real-World Astrophysics</strong>
              ${brief.realWorldConnection}
            </div>
            <div>
              <div class="readout-label" style="margin-bottom:6px;">Tap a term for plain-language definition:</div>
              <div class="term-chip-row">${chipsHtml}</div>
            </div>
            ${
              term
                ? `<div class="inline-def-box">
                    <strong style="color:#FFD700;">${term.term}:</strong> ${term.shortDef}
                    <div class="analogy"><em>Think of it like this:</em> ${term.kidFriendlyAnalogy}</div>
                  </div>`
                : ''
            }
            <div class="modal-footer">
              <button type="button" class="btn-gold" id="btn-concept-continue">BEGIN NAVIGATION</button>
            </div>
          </div>
        </div>
      `;

      this.modalHost.querySelectorAll<HTMLButtonElement>('.term-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          gameAudio.playSfx('ui_click');
          activeTermId = chip.dataset.termId ?? '';
          renderModal();
        });
      });

      this.modalHost.querySelector('#btn-concept-continue')?.addEventListener('click', () => {
        gameAudio.playSfx('ui_click');
        this.closeModal();
      });
    };

    renderModal();
  }

  public openGlossaryModal(): void {
    this.glossaryOpen = true;
    this.activeModalType = 'glossary';
    if (this.lastTelemetry) this.renderTelemetry(this.lastTelemetry);

    const itemsHtml = GLOSSARY_TERMS.map(
      (t) => `
        <div class="glossary-item">
          <h4>${t.term}</h4>
          <p>${t.shortDef}</p>
          <p style="color:#F5C542;font-size:13px;"><em>Analogy:</em> ${t.kidFriendlyAnalogy}</p>
          <div class="fact"><strong>Real-World Science:</strong> ${t.realWorldFact}</div>
        </div>
      `,
    ).join('');

    this.modalHost.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-badge">K–12 ASTROPHYSICS GLOSSARY</div>
          <h2 class="modal-title">Cosmic Navigation Dictionary</h2>
          <div class="glossary-list">${itemsHtml}</div>
          <div class="modal-footer">
            <button type="button" class="btn-gold" id="btn-close-glossary">CLOSE GLOSSARY</button>
          </div>
        </div>
      </div>
    `;

    this.modalHost.querySelector('#btn-close-glossary')?.addEventListener('click', () => {
      gameAudio.playSfx('ui_click');
      this.closeModal();
    });
  }

  public openDiscoveryModal(payload: {
    badge: string;
    title: string;
    body: string;
    stats: Array<{ label: string; value: string }>;
    ctaLabel: string;
    onContinue: () => void;
  }): void {
    this.activeModalType = 'discovery';
    const statsHtml = payload.stats
      .map(
        (s) => `
          <div class="readout-cell">
            <div class="readout-label">${s.label}</div>
            <div class="readout-value gold">${s.value}</div>
          </div>
        `,
      )
      .join('');

    this.modalHost.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-badge">${payload.badge}</div>
          <h2 class="modal-title">${payload.title}</h2>
          <p class="modal-body">${payload.body}</p>
          <div class="readout-grid">${statsHtml}</div>
          <div class="modal-footer">
            <button type="button" class="btn-gold" id="btn-discovery-next">${payload.ctaLabel}</button>
          </div>
        </div>
      </div>
    `;

    this.modalHost.querySelector('#btn-discovery-next')?.addEventListener('click', () => {
      gameAudio.playSfx('ui_click');
      this.closeModal();
      payload.onContinue();
    });
  }

  public closeModal(): void {
    this.modalHost.innerHTML = '';
    this.glossaryOpen = false;
    this.activeModalType = 'none';
    this.scene.setConceptActive(null);
    if (this.lastTelemetry) {
      this.renderTelemetry(this.lastTelemetry);
    }
  }

  public isModalOpen(): boolean {
    return this.activeModalType !== 'none' || this.glossaryOpen;
  }
}
