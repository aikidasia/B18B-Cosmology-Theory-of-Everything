import { ObservatoryAudio } from './audio';
import { GLOSSARY_TERMS, PILLARS, PILLAR_ORDER, TUTORIAL_STEPS } from './data';
import { ObservatoryGame } from './game';
import type { PillarId } from './types';
import { CalibrationCanvasRenderer, ConsoleCanvasRenderer, StarfieldRenderer } from './visuals';

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing DOM element #${id}`);
  return el as T;
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

class ObservatoryApp {
  private audio: ObservatoryAudio;
  private game: ObservatoryGame;
  private starfield: StarfieldRenderer;
  private consoleRenderers = new Map<PillarId, ConsoleCanvasRenderer>();
  private calibRenderer: CalibrationCanvasRenderer;

  private activeAtlasTab: 'discoveries' | 'glossary' = 'discoveries';
  private toastTimeout: number | null = null;
  private lastRafTime = 0;
  private rafId = 0;

  // Cached DOM refs
  private consoleGrid = byId<HTMLElement>('console-grid');
  private timerPill = byId<HTMLElement>('timer-pill');
  private timerValue = byId<HTMLElement>('timer-value');
  private pauseTag = byId<HTMLElement>('pause-tag');
  private synthesisPct = byId<HTMLElement>('synthesis-pct');
  private synthesisFill = byId<HTMLElement>('synthesis-fill');
  private synthesisAria = byId<HTMLElement>('synthesis-bar-aria');
  private btnMute = byId<HTMLButtonElement>('btn-mute');

  private titleOverlay = byId<HTMLElement>('title-overlay');
  private calibOverlay = byId<HTMLElement>('calibration-overlay');
  private conceptOverlay = byId<HTMLElement>('concept-overlay');
  private atlasOverlay = byId<HTMLElement>('atlas-overlay');
  private gameoverOverlay = byId<HTMLElement>('gameover-overlay');
  private tutorialDock = byId<HTMLElement>('tutorial-dock');
  private toastBanner = byId<HTMLElement>('toast-banner');

  private sliderFreq = byId<HTMLInputElement>('slider-freq');
  private sliderPhase = byId<HTMLInputElement>('slider-phase');
  private valFreq = byId<HTMLElement>('val-freq');
  private valPhase = byId<HTMLElement>('val-phase');
  private calibMatchFill = byId<HTMLElement>('calib-match-fill');
  private calibMatchPct = byId<HTMLElement>('calib-match-pct');
  private calibPhaseGroup = byId<HTMLElement>('calib-phase-group');

  constructor() {
    this.audio = new ObservatoryAudio();
    this.game = new ObservatoryGame(this.audio);
    this.starfield = new StarfieldRenderer(byId<HTMLCanvasElement>('starfield-canvas'));
    this.calibRenderer = new CalibrationCanvasRenderer(byId<HTMLCanvasElement>('calibration-canvas'));

    this.buildConsoleCards();
    this.bindEvents();
    this.registerWindowHandle();
    this.syncUI();

    this.lastRafTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private buildConsoleCards(): void {
    this.consoleGrid.innerHTML = '';
    for (const id of PILLAR_ORDER) {
      const cfg = PILLARS[id];
      const card = document.createElement('article');
      card.className = 'console-card';
      card.dataset.pillar = id;
      card.style.setProperty('--panel-accent', cfg.accentHex);
      card.style.setProperty('--panel-accent-border', `rgba(${cfg.accentRgb}, 0.55)`);
      card.style.setProperty('--panel-accent-glow', `rgba(${cfg.accentRgb}, 0.45)`);
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `${cfg.name} console`);

      card.innerHTML = `
        <div class="console-header">
          <div class="console-title-group">
            <h2 class="console-name">${cfg.name}</h2>
            <div class="console-subtitle">${cfg.subtitle}</div>
          </div>
          <div class="console-header-right">
            <span class="status-badge sync" data-role="status">IN SYNC</span>
            <button class="info-btn" type="button" data-role="info" aria-label="Explain ${cfg.name}" title="Science Brief">?</button>
          </div>
        </div>
        <div class="console-viewport">
          <img class="console-art" src="${cfg.imagePath}" alt="${cfg.name} visualization" draggable="false" />
          <canvas class="console-canvas" data-role="canvas"></canvas>
          <button class="console-alert-cta" type="button" data-role="calibrate">
            ⚡ Calibrate Signal
          </button>
        </div>
        <div class="console-footer">
          <div class="console-progress-wrap">
            <div class="console-progress-meta">
              <span>${cfg.metricLabel} • ${cfg.metricUnit}</span>
              <span class="console-progress-pct" data-role="pct">0%</span>
            </div>
            <div class="console-bar-track">
              <div class="console-bar-fill" data-role="fill" style="background:${cfg.accentHex};"></div>
            </div>
          </div>
          <div class="tier-dots" data-role="tiers" title="Atlas Entries Unlocked">
            <span class="tier-pip" data-tier="1"></span>
            <span class="tier-pip" data-tier="2"></span>
            <span class="tier-pip" data-tier="3"></span>
          </div>
        </div>
      `;

      const infoBtn = card.querySelector<HTMLButtonElement>('[data-role="info"]');
      infoBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        void this.audio.unlockAndStartBgm();
        this.game.openConcept(id, false);
      });

      const calibBtn = card.querySelector<HTMLButtonElement>('[data-role="calibrate"]');
      calibBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        void this.audio.unlockAndStartBgm();
        this.game.handlePanelInteract(id);
      });

      card.addEventListener('click', () => {
        void this.audio.unlockAndStartBgm();
        this.game.handlePanelInteract(id);
      });

      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          void this.audio.unlockAndStartBgm();
          this.game.handlePanelInteract(id);
        }
      });

      this.consoleGrid.appendChild(card);

      const canvas = card.querySelector<HTMLCanvasElement>('[data-role="canvas"]');
      if (canvas) {
        this.consoleRenderers.set(id, new ConsoleCanvasRenderer(canvas, id));
      }
    }
  }

  private bindEvents(): void {
    // Title screen launch buttons
    byId<HTMLButtonElement>('btn-start-mission').addEventListener('click', () => {
      void this.audio.unlockAndStartBgm();
      this.audio.playUiClick();
      this.game.startMission(false);
    });

    byId<HTMLButtonElement>('btn-start-quick').addEventListener('click', () => {
      void this.audio.unlockAndStartBgm();
      this.audio.playUiClick();
      this.game.startMission(true);
    });

    // Top HUD controls
    byId<HTMLButtonElement>('btn-atlas').addEventListener('click', () => {
      void this.audio.unlockAndStartBgm();
      this.game.openAtlas(!this.game.atlasOpen);
    });

    byId<HTMLButtonElement>('btn-help').addEventListener('click', () => {
      void this.audio.unlockAndStartBgm();
      this.game.openTutorial();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? 'Sound: OFF' : 'Sound: ON';
      this.btnMute.setAttribute('aria-pressed', String(muted));
    });

    // Tutorial dock
    byId<HTMLButtonElement>('btn-tutorial-next').addEventListener('click', () => {
      void this.audio.unlockAndStartBgm();
      this.game.advanceTutorial();
    });

    byId<HTMLButtonElement>('btn-tutorial-skip').addEventListener('click', () => {
      void this.audio.unlockAndStartBgm();
      this.game.skipTutorial();
    });

    // Calibration controls
    byId<HTMLButtonElement>('btn-calib-close').addEventListener('click', () => {
      this.game.closeCalibration();
    });

    const onSliderInput = () => {
      const freq = parseFloat(this.sliderFreq.value);
      const phase = parseFloat(this.sliderPhase.value);
      this.game.updateCalibrationControls(freq, phase);
      this.syncCalibrationNumbers();
    };
    this.sliderFreq.addEventListener('input', onSliderInput);
    this.sliderPhase.addEventListener('input', onSliderInput);

    // Concept modal
    byId<HTMLButtonElement>('btn-concept-close').addEventListener('click', () => {
      this.game.closeConcept();
    });
    byId<HTMLButtonElement>('btn-concept-continue').addEventListener('click', () => {
      this.game.closeConcept();
    });

    // Atlas modal
    byId<HTMLButtonElement>('btn-atlas-close').addEventListener('click', () => {
      this.game.openAtlas(false);
    });
    byId<HTMLButtonElement>('tab-discoveries').addEventListener('click', () => {
      this.audio.playUiClick();
      this.activeAtlasTab = 'discoveries';
      this.renderAtlasContent();
    });
    byId<HTMLButtonElement>('tab-glossary').addEventListener('click', () => {
      this.audio.playUiClick();
      this.activeAtlasTab = 'glossary';
      this.renderAtlasContent();
    });

    // Game over buttons
    byId<HTMLButtonElement>('btn-play-again').addEventListener('click', () => {
      void this.audio.unlockAndStartBgm();
      this.audio.playUiClick();
      this.game.startMission(true);
    });
    byId<HTMLButtonElement>('btn-view-atlas-end').addEventListener('click', () => {
      this.activeAtlasTab = 'discoveries';
      this.game.openAtlas(true);
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? 'Sound: OFF' : 'Sound: ON';
        return;
      }

      if (e.key === 'Escape') {
        if (this.game.activeCalibration) this.game.closeCalibration();
        else if (this.game.conceptModalPillar) this.game.closeConcept();
        else if (this.game.atlasOpen) this.game.openAtlas(false);
        return;
      }

      // Arrow keys nudge calibration sliders smoothly
      if (this.game.activeCalibration && !this.game.activeCalibration.locked) {
        const s = this.game.activeCalibration;
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          e.preventDefault();
          this.game.updateCalibrationControls(s.playerFreq - 0.08, s.playerPhase);
          this.syncCalibrationControlsFromSession();
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          e.preventDefault();
          this.game.updateCalibrationControls(s.playerFreq + 0.08, s.playerPhase);
          this.syncCalibrationControlsFromSession();
        } else if (!s.singleAxis && (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W')) {
          e.preventDefault();
          this.game.updateCalibrationControls(s.playerFreq, s.playerPhase + 3);
          this.syncCalibrationControlsFromSession();
        } else if (!s.singleAxis && (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S')) {
          e.preventDefault();
          this.game.updateCalibrationControls(s.playerFreq, s.playerPhase - 3);
          this.syncCalibrationControlsFromSession();
        }
        return;
      }

      // Number keys 1-4 interact with consoles directly
      if (this.game.screen === 'playing' && !this.game.conceptModalPillar && !this.game.atlasOpen) {
        const idx = parseInt(e.key, 10) - 1;
        if (idx >= 0 && idx < PILLAR_ORDER.length) {
          void this.audio.unlockAndStartBgm();
          this.game.handlePanelInteract(PILLAR_ORDER[idx]);
        }
      }
    });

    // Window resize
    window.addEventListener('resize', () => {
      this.starfield.resize();
      this.calibRenderer.resize();
      for (const r of this.consoleRenderers.values()) {
        r.resize();
      }
    });

    // Game events
    this.game.on('stateChanged', () => this.syncUI());
    this.game.on('calibrationLocked', (pillarId, bonus) => {
      const cfg = PILLARS[pillarId];
      this.showToast(`✓ ${cfg.name} Synchronized! +${bonus}% Atlas Data`);
    });
    this.game.on('discoveryUnlocked', (pillarId, tier) => {
      const cfg = PILLARS[pillarId];
      const entry = cfg.entries[tier - 1];
      if (entry) {
        this.showToast(`★ New Atlas Entry: ${entry.title}`);
      }
    });
  }

  private showToast(message: string): void {
    this.toastBanner.textContent = message;
    this.toastBanner.classList.add('visible');
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
    }
    this.toastTimeout = window.setTimeout(() => {
      this.toastBanner.classList.remove('visible');
      this.toastTimeout = null;
    }, 3200);
  }

  private syncCalibrationControlsFromSession(): void {
    const s = this.game.activeCalibration;
    if (!s) return;
    this.sliderFreq.value = s.playerFreq.toFixed(2);
    this.sliderPhase.value = String(Math.round(s.playerPhase));
    this.syncCalibrationNumbers();
  }

  private syncCalibrationNumbers(): void {
    const s = this.game.activeCalibration;
    if (!s) return;
    this.valFreq.textContent = `${s.playerFreq.toFixed(2)} Hz`;
    this.valPhase.textContent = `${Math.round((s.playerPhase / 100) * 360)}°`;
    this.calibMatchFill.style.width = `${s.matchPercent}%`;
    this.calibMatchPct.textContent = `${s.matchPercent}%`;
    this.calibMatchPct.style.color =
      s.matchPercent >= 91 ? '#34d399' : s.matchPercent >= 70 ? '#fde047' : '#f8fafc';
  }

  private syncUI(): void {
    // Mute button
    const muted = this.audio.isMuted();
    this.btnMute.textContent = muted ? 'Sound: OFF' : 'Sound: ON';
    this.btnMute.setAttribute('aria-pressed', String(muted));

    // Overlays visibility
    const anyModalOpen =
      this.game.screen !== 'playing' ||
      Boolean(this.game.activeCalibration) ||
      Boolean(this.game.conceptModalPillar) ||
      this.game.atlasOpen;
    const appShell = document.querySelector('.app-shell');
    appShell?.classList.toggle('hidden-on-title', anyModalOpen);
    this.titleOverlay.classList.toggle('hidden', this.game.screen !== 'title');
    this.gameoverOverlay.classList.toggle('hidden', this.game.screen !== 'gameover' || this.game.atlasOpen);

    // Tutorial dock & highlight
    document.querySelectorAll('.tutorial-highlight').forEach((el) => el.classList.remove('tutorial-highlight'));
    const showTutorial = this.game.screen === 'playing' && this.game.tutorialActive && !this.game.activeCalibration;
    this.tutorialDock.classList.toggle('hidden', !showTutorial);
    if (showTutorial) {
      const step = TUTORIAL_STEPS[this.game.tutorialStepIndex];
      if (step) {
        byId<HTMLElement>('tutorial-step-badge').textContent =
          `TUTORIAL • STEP ${this.game.tutorialStepIndex + 1} OF ${TUTORIAL_STEPS.length}`;
        byId<HTMLElement>('tutorial-title').textContent = step.title;
        byId<HTMLElement>('tutorial-body').textContent = step.body;
        byId<HTMLButtonElement>('btn-tutorial-next').textContent = step.actionLabel;
        if (step.highlightSelector) {
          document.querySelector(step.highlightSelector)?.classList.add('tutorial-highlight');
        }
      }
    }

    // Calibration modal
    const calib = this.game.activeCalibration;
    this.calibOverlay.classList.toggle('hidden', !calib);
    if (calib) {
      const cfg = PILLARS[calib.pillarId];
      byId<HTMLElement>('calib-kicker').textContent = `${cfg.name.toUpperCase()} • CALIBRATION`;
      byId<HTMLElement>('calib-title').textContent = calib.isTutorial
        ? 'Tutorial: Align the Waveforms'
        : `Restore ${cfg.shortName} Signal Lock`;
      byId<HTMLElement>('calib-hint').textContent = calib.isTutorial
        ? 'Drag the Frequency slider (or use Left/Right arrows) until your glowing wave matches the dashed cosmic wave!'
        : cfg.calibrationHint;
      byId<HTMLElement>('calib-wave-legend').style.color = cfg.accentHex;
      this.calibPhaseGroup.classList.toggle('hidden', calib.singleAxis);
      this.syncCalibrationControlsFromSession();
      this.calibRenderer.resize();
    }

    // Concept modal
    const conceptId = this.game.conceptModalPillar;
    this.conceptOverlay.classList.toggle('hidden', !conceptId);
    if (conceptId) {
      const cfg = PILLARS[conceptId];
      byId<HTMLElement>('concept-kicker').textContent = `${cfg.name.toUpperCase()} • SCIENCE BRIEF`;
      byId<HTMLElement>('concept-title').textContent = cfg.conceptTitle;
      byId<HTMLElement>('concept-summary').textContent = cfg.conceptSummary;
      byId<HTMLElement>('concept-analogy').textContent = cfg.conceptAnalogy;
      byId<HTMLElement>('concept-how').textContent = cfg.conceptHowItWorks;
      byId<HTMLElement>('concept-tool').textContent = cfg.realWorldTool;
    }

    // Atlas modal
    this.atlasOverlay.classList.toggle('hidden', !this.game.atlasOpen);
    if (this.game.atlasOpen) {
      this.renderAtlasContent();
    }

    // Gameover modal
    if (this.game.screen === 'gameover') {
      this.renderGameOverSummary();
    }

    // Dynamic HUD & Console cards
    this.updateLiveHudAndCards();
  }

  private updateLiveHudAndCards(): void {
    // Timer
    this.timerValue.textContent = formatClock(this.game.timeRemaining);
    this.timerPill.classList.toggle('low-time', this.game.screen === 'playing' && this.game.timeRemaining <= 30);
    this.timerPill.classList.toggle('paused', this.game.isTimerPaused);
    if (this.game.pauseReason) {
      this.pauseTag.style.display = 'inline-block';
      this.pauseTag.textContent = `PAUSED • ${this.game.pauseReason.toUpperCase()}`;
    } else {
      this.pauseTag.style.display = 'none';
    }

    // Overall Atlas Synthesis
    const synth = Math.round(this.game.synthesis);
    this.synthesisPct.textContent = `${synth}%`;
    this.synthesisFill.style.width = `${synth}%`;
    this.synthesisAria.setAttribute('aria-valuenow', String(synth));

    // Console cards
    for (const id of PILLAR_ORDER) {
      const state = this.game.pillars[id];
      const card = this.consoleGrid.querySelector<HTMLElement>(`[data-pillar="${id}"]`);
      if (!card) continue;

      card.classList.toggle('drifting', state.status === 'drifting');
      card.classList.toggle('complete', state.status === 'complete');

      const badge = card.querySelector<HTMLElement>('[data-role="status"]');
      if (badge) {
        badge.className = `status-badge ${state.status}`;
        badge.textContent =
          state.status === 'complete'
            ? 'SYNTHESIZED'
            : state.status === 'drifting'
              ? 'DRIFT ALERT'
              : 'IN SYNC';
      }

      const pct = Math.round(state.progress);
      const pctEl = card.querySelector<HTMLElement>('[data-role="pct"]');
      if (pctEl) pctEl.textContent = `${pct}%`;

      const fillEl = card.querySelector<HTMLElement>('[data-role="fill"]');
      if (fillEl) fillEl.style.width = `${pct}%`;

      const pips = card.querySelectorAll<HTMLElement>('.tier-pip');
      pips.forEach((pip) => {
        const tierNum = parseInt(pip.dataset.tier || '0', 10);
        pip.classList.toggle('unlocked', state.unlockedTier >= tierNum);
      });
    }
  }

  private renderAtlasContent(): void {
    const tabDisc = byId<HTMLButtonElement>('tab-discoveries');
    const tabGlos = byId<HTMLButtonElement>('tab-glossary');
    tabDisc.classList.toggle('active', this.activeAtlasTab === 'discoveries');
    tabGlos.classList.toggle('active', this.activeAtlasTab === 'glossary');
    tabDisc.setAttribute('aria-selected', String(this.activeAtlasTab === 'discoveries'));
    tabGlos.setAttribute('aria-selected', String(this.activeAtlasTab === 'glossary'));

    const container = byId<HTMLElement>('atlas-content');
    container.innerHTML = '';

    if (this.activeAtlasTab === 'discoveries') {
      for (const id of PILLAR_ORDER) {
        const cfg = PILLARS[id];
        const st = this.game.pillars[id];
        const sec = document.createElement('div');
        sec.className = 'atlas-pillar-section';
        sec.style.borderLeft = `3px solid ${cfg.accentHex}`;

        const entriesHtml = cfg.entries
          .map((e) => {
            const unlocked = st.unlockedTier >= e.tier;
            return `
              <div class="atlas-entry-item ${unlocked ? 'unlocked' : 'locked'}" style="${unlocked ? `border-left-color:${cfg.accentHex};` : ''}">
                <strong>${unlocked ? '★' : '🔒'} Tier ${e.tier}: ${unlocked ? e.title : `Locked (Reach ${e.threshold}% on ${cfg.shortName})`}</strong>
                ${unlocked ? `<div>${e.finding}</div><div style="color:#94a3b8; font-size:12px; margin-top:2px;">Evidence: ${e.evidence}</div>` : ''}
              </div>
            `;
          })
          .join('');

        sec.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong style="color:${cfg.accentHex}; font-size:15px;">${cfg.name}</strong>
            <span style="font-family:var(--font-mono); font-size:12px; color:#cbd5e1;">${Math.round(st.progress)}% • ${st.unlockedTier}/3 Entries</span>
          </div>
          ${entriesHtml}
        `;
        container.appendChild(sec);
      }
    } else {
      for (const item of GLOSSARY_TERMS) {
        const accent = item.pillarId === 'general' ? '#38bdf8' : PILLARS[item.pillarId].accentHex;
        const row = document.createElement('div');
        row.className = 'atlas-entry-item unlocked';
        row.style.borderLeftColor = accent;
        row.innerHTML = `
          <strong style="color:${accent}; font-size:14px;">${item.term}</strong>
          <div style="margin-top:3px;">${item.simpleDef}</div>
          <div style="color:#94a3b8; font-size:12px; margin-top:3px;">Real-world astronomy: ${item.realWorldExample}</div>
        `;
        container.appendChild(row);
      }
    }
  }

  private renderGameOverSummary(): void {
    const won = this.game.won;
    byId<HTMLElement>('gameover-kicker').textContent = won
      ? 'GRAND CAPSTONE COMPLETE'
      : 'OBSERVATION WINDOW CLOSED';
    byId<HTMLElement>('gameover-title').textContent = won
      ? 'Atlas of the Observable Universe Compiled!'
      : 'Mission Timer Expired';
    byId<HTMLElement>('gameover-subtitle').textContent = won
      ? 'Outstanding work, Chief Cosmologist! You synchronized all four multi-messenger pillars and unified our cosmic archive.'
      : `Your observatory reached ${Math.round(this.game.synthesis)}% Atlas Synthesis. Calibrate drifting consoles quickly to lock in bonus data bursts and complete the Atlas!`;

    const unlockedTotal = PILLAR_ORDER.reduce((acc, id) => acc + this.game.pillars[id].unlockedTier, 0);
    byId<HTMLElement>('gameover-stats').innerHTML = `
      <div class="title-pillar-chip">
        <strong style="color:#38bdf8;">Atlas Synthesis</strong>
        ${Math.round(this.game.synthesis)}% Complete
      </div>
      <div class="title-pillar-chip">
        <strong style="color:#6ee7b7;">Calibrations Locked</strong>
        ${this.game.calibrationsCompleted} Signal Locks
      </div>
      <div class="title-pillar-chip">
        <strong style="color:#fde68a;">Time Remaining</strong>
        ${formatClock(this.game.timeRemaining)}
      </div>
      <div class="title-pillar-chip">
        <strong style="color:#ddd6fe;">Atlas Entries Logged</strong>
        ${unlockedTotal} / 12 Discoveries
      </div>
    `;

    const summaryList = byId<HTMLElement>('gameover-atlas-summary');
    summaryList.innerHTML = PILLAR_ORDER.map((id) => {
      const cfg = PILLARS[id];
      const st = this.game.pillars[id];
      const latest = st.unlockedTier > 0 ? cfg.entries[st.unlockedTier - 1].title : 'No entries logged yet';
      return `
        <div class="atlas-entry-item unlocked" style="border-left-color:${cfg.accentHex};">
          <strong style="color:${cfg.accentHex};">${cfg.name} (${Math.round(st.progress)}%)</strong>
          <div>Latest Discovery: ${latest}</div>
        </div>
      `;
    }).join('');
  }

  private registerWindowHandle(): void {
    const app = this;
    window.game = {
      get state() {
        return app.game.getSnapshot();
      },
      sim(seconds: number) {
        const stepSize = 1 / 60;
        let rem = Math.max(0, seconds);
        while (rem > 0) {
          const dt = Math.min(stepSize, rem);
          app.game.step(dt);
          rem -= dt;
        }
        app.syncUI();
      },
      pause() {
        app.game.manualPaused = true;
        app.syncUI();
      },
      resume() {
        app.game.manualPaused = false;
        app.syncUI();
      },
      startMission(skipTutorial = false) {
        app.game.startMission(skipTutorial);
      },
      triggerDrift(pillarId: PillarId) {
        app.game.triggerDrift(pillarId);
      },
      openCalibration(pillarId: PillarId) {
        app.game.openCalibration(pillarId, false);
      },
      autoLockCalibration() {
        app.game.autoLockCalibration();
      },
    };
  }

  private loop = (now: number): void => {
    const dt = Math.min(0.1, (now - this.lastRafTime) / 1000);
    this.lastRafTime = now;

    this.game.step(dt);
    this.updateLiveHudAndCards();

    const t = this.game.getElapsedReal();
    this.starfield.render(t);

    for (const id of PILLAR_ORDER) {
      this.consoleRenderers.get(id)?.render(t, this.game.pillars[id]);
    }

    if (this.game.activeCalibration) {
      this.calibRenderer.render(t, this.game.activeCalibration);
      this.syncCalibrationNumbers();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    this.audio.dispose();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  void document.fonts?.ready.catch(() => {});
  new ObservatoryApp();
});
