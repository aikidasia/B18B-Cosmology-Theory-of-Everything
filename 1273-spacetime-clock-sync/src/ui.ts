import { GLOSSARY_ENTRIES, SHIFTS, SLIDER_MAX, SLIDER_MIN } from './shifts';
import type { Simulation } from './simulation';
import { renderEquivalenceMiniCanvas } from './renderer';

export interface UICallbacks {
  onStartNew: () => void;
  onContinue: () => void;
  onRetryShift: () => void;
  onBackToTitle: () => void;
  onToggleMute: () => boolean;
  onUnlockAudio: () => void;
  onUiClick: () => void;
}

export class GameUI {
  private sim: Simulation;
  private cb: UICallbacks;
  private draggingSlider = false;
  private glossaryOpen = false;
  private lastRenderedPopupId = '';
  private lastSatCount = -1;

  // DOM references
  private hud = document.getElementById('hud')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private conceptOverlay = document.getElementById('concept-overlay')!;
  private glossaryOverlay = document.getElementById('glossary-overlay')!;
  private endOverlay = document.getElementById('end-overlay')!;

  private hudShift = document.getElementById('hud-shift')!;
  private hudShiftTitle = document.getElementById('hud-shift-title')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudTimer = document.getElementById('hud-timer')!;
  private hudIntegrityBar = document.getElementById('hud-integrity-bar')!;
  private hudShields = document.getElementById('hud-shields')!;
  private btnMute = document.getElementById('btn-mute')!;
  private statusBanner = document.getElementById('status-banner')!;
  private statusBannerText = document.getElementById('status-banner-text')!;

  private satTabs = document.getElementById('sat-tabs')!;
  private teleSatName = document.getElementById('tele-sat-name')!;
  private teleOrbitName = document.getElementById('tele-orbit-name')!;
  private teleLockBadge = document.getElementById('tele-lock-badge')!;
  private teleAlt = document.getElementById('tele-alt')!;
  private teleSpd = document.getElementById('tele-spd')!;
  private teleGr = document.getElementById('tele-gr')!;
  private teleSr = document.getElementById('tele-sr')!;
  private teleFlareRow = document.getElementById('tele-flare-row')!;
  private teleFlare = document.getElementById('tele-flare')!;
  private teleHint = document.getElementById('tele-hint')!;
  private teleDrift = document.getElementById('tele-drift')!;
  private teleDriftSub = document.getElementById('tele-drift-sub')!;

  private sliderValDisplay = document.getElementById('slider-val-display')!;
  private numberlineTrack = document.getElementById('numberline-track')!;
  private nlFill = document.getElementById('nl-fill')!;
  private nlTicks = document.getElementById('nl-ticks')!;
  private nlThumb = document.getElementById('nl-thumb')!;
  private btnLock = document.getElementById('btn-lock')!;

  private btnContinue = document.getElementById('btn-continue')!;
  private titleHighscore = document.getElementById('title-highscore')!;

  private conceptBadge = document.getElementById('concept-badge')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptVisualWrap = document.getElementById('concept-visual-wrap')!;
  private equivCanvas = document.getElementById('equiv-canvas') as HTMLCanvasElement;
  private conceptBody = document.getElementById('concept-body')!;
  private conceptFormula = document.getElementById('concept-formula')!;
  private conceptTip = document.getElementById('concept-tip')!;
  private btnConceptNext = document.getElementById('btn-concept-next')!;

  private endBadge = document.getElementById('end-badge')!;
  private endTitle = document.getElementById('end-title')!;
  private endBody = document.getElementById('end-body')!;
  private endScore = document.getElementById('end-score')!;
  private endHighscore = document.getElementById('end-highscore')!;
  private endShift = document.getElementById('end-shift')!;
  private btnEndPrimary = document.getElementById('btn-end-primary')!;

  constructor(sim: Simulation, callbacks: UICallbacks) {
    this.sim = sim;
    this.cb = callbacks;
    this.buildNumberLineTicks();
    this.buildGlossary();
    this.bindEvents();
  }

  private buildNumberLineTicks(): void {
    this.nlTicks.innerHTML = '';
    const range = SLIDER_MAX - SLIDER_MIN;
    for (let v = SLIDER_MIN; v <= SLIDER_MAX; v += 5) {
      const pct = ((v - SLIDER_MIN) / range) * 100;
      const tick = document.createElement('div');
      tick.className = v % 10 === 0 ? 'nl-tick major' : 'nl-tick';
      tick.style.left = `${pct}%`;
      this.nlTicks.appendChild(tick);
    }
  }

  private buildGlossary(): void {
    const list = document.getElementById('glossary-list')!;
    list.innerHTML = '';
    for (const entry of GLOSSARY_ENTRIES) {
      const item = document.createElement('div');
      item.className = 'glossary-item';
      item.innerHTML = `
        <div class="glossary-item-head">
          <span class="glossary-term">${entry.term}</span>
          <span class="glossary-tag">${entry.tag}</span>
        </div>
        <div class="glossary-def">${entry.plainDefinition}</div>
        <div class="glossary-ex">Example: ${entry.example}</div>
      `;
      list.appendChild(item);
    }
  }

  private bindEvents(): void {
    const unlock = () => this.cb.onUnlockAudio();

    document.getElementById('btn-start')!.addEventListener('click', () => {
      unlock();
      this.cb.onStartNew();
    });

    this.btnContinue.addEventListener('click', () => {
      unlock();
      this.cb.onContinue();
    });

    this.btnConceptNext.addEventListener('click', () => {
      unlock();
      this.sim.dismissCurrentPopup();
    });

    document.getElementById('btn-guide')!.addEventListener('click', () => {
      unlock();
      this.cb.onUiClick();
      this.setGlossaryOpen(true);
    });

    document.getElementById('btn-glossary-close')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.setGlossaryOpen(false);
    });

    this.btnMute.addEventListener('click', () => {
      unlock();
      const muted = this.cb.onToggleMute();
      this.setMuteLabel(muted);
    });

    document.getElementById('btn-restart')!.addEventListener('click', () => {
      unlock();
      this.cb.onUiClick();
      this.cb.onRetryShift();
    });

    this.btnEndPrimary.addEventListener('click', () => {
      unlock();
      if (this.sim.state.screen === 'victory') {
        this.cb.onStartNew();
      } else {
        this.cb.onRetryShift();
      }
    });

    document.getElementById('btn-end-title')!.addEventListener('click', () => {
      unlock();
      this.cb.onBackToTitle();
    });

    // Nudge buttons
    document.getElementById('btn-minus-5')!.addEventListener('click', () => {
      unlock();
      this.sim.nudgeSlider(-5);
    });
    document.getElementById('btn-minus-1')!.addEventListener('click', () => {
      unlock();
      this.sim.nudgeSlider(-1);
    });
    document.getElementById('btn-plus-1')!.addEventListener('click', () => {
      unlock();
      this.sim.nudgeSlider(1);
    });
    document.getElementById('btn-plus-5')!.addEventListener('click', () => {
      unlock();
      this.sim.nudgeSlider(5);
    });

    this.btnLock.addEventListener('click', () => {
      unlock();
      this.sim.tryManualLock();
    });

    // Pointer drag on Number-Line Slider
    const updateFromClientX = (clientX: number) => {
      const rect = this.numberlineTrack.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const val = SLIDER_MIN + ratio * (SLIDER_MAX - SLIDER_MIN);
      this.sim.setActiveSlider(val, true);
    };

    this.numberlineTrack.addEventListener('pointerdown', (e) => {
      unlock();
      this.draggingSlider = true;
      this.numberlineTrack.setPointerCapture(e.pointerId);
      updateFromClientX(e.clientX);
    });

    this.numberlineTrack.addEventListener('pointermove', (e) => {
      if (!this.draggingSlider) return;
      updateFromClientX(e.clientX);
    });

    const stopDrag = () => {
      this.draggingSlider = false;
    };
    this.numberlineTrack.addEventListener('pointerup', stopDrag);
    this.numberlineTrack.addEventListener('pointercancel', stopDrag);
  }

  public setGlossaryOpen(open: boolean): void {
    this.glossaryOpen = open;
    this.glossaryOverlay.classList.toggle('hidden', !open);
    this.sim.state.paused = open;
  }

  public isGlossaryOpen(): boolean {
    return this.glossaryOpen;
  }

  public setMuteLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'SFX OFF' : 'SFX ON';
  }

  public configureTitleSave(highScore: number, highestShift: number): void {
    this.titleHighscore.textContent = `BEST SCORE: ${highScore}`;
    if (highestShift > 1) {
      this.btnContinue.textContent = `CONTINUE SHIFT ${highestShift}`;
      this.btnContinue.classList.remove('hidden');
    } else {
      this.btnContinue.classList.add('hidden');
    }
  }

  public update(): void {
    const st = this.sim.state;

    // Screen visibility
    const isTitle = st.screen === 'title';
    const isPlaying = st.screen === 'playing';
    const isEnd = st.screen === 'gameover' || st.screen === 'victory';
    const hasPopup = isPlaying && st.activePopupQueue.length > 0;

    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.hud.classList.toggle('hidden', !isPlaying || hasPopup || this.glossaryOpen);
    this.endOverlay.classList.toggle('hidden', !isEnd);

    if (isTitle) {
      this.conceptOverlay.classList.add('hidden');
      return;
    }

    if (isEnd) {
      this.conceptOverlay.classList.add('hidden');
      const won = st.screen === 'victory';
      this.endBadge.textContent = won ? 'MISSION ACCOMPLISHED' : 'SHIFT INTERRUPTED';
      this.endTitle.textContent = won ? 'Master Relativistic Engineer!' : 'Navigation Drift Alert';
      this.endBody.textContent = won
        ? 'You kept the entire Global Nav satellite constellation synchronized across Special Relativity, General Relativity, and geomagnetic solar storms!'
        : st.failReason || 'Global Nav drifted off target. Re-calibrate the atomic clocks and try again!';
      this.endScore.textContent = `${st.score}`;
      this.endHighscore.textContent = `${st.highScore}`;
      this.endShift.textContent = `${st.shiftNumber}/${SHIFTS.length}`;
      this.btnEndPrimary.textContent = won ? 'PLAY AGAIN' : 'RETRY SHIFT';
      return;
    }

    // Playing HUD updates
    const shift = this.sim.getCurrentShift();
    this.hudShift.textContent = `${shift.shiftNumber}/${SHIFTS.length}`;
    this.hudShiftTitle.textContent = shift.title;
    this.hudScore.textContent = `${st.score}`;

    const mins = Math.floor(st.timeRemaining / 60);
    const secs = Math.floor(st.timeRemaining % 60);
    this.hudTimer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    this.hudIntegrityBar.style.width = `${Math.max(0, Math.min(100, st.integrity)).toFixed(1)}%`;
    this.hudIntegrityBar.style.background =
      st.integrity < 30
        ? 'linear-gradient(90deg, #ff4f6d, #ff8b52)'
        : st.integrity < 60
          ? 'linear-gradient(90deg, #ffb347, #ffe07d)'
          : 'linear-gradient(90deg, #34f5a0, #38e8ff)';
    this.hudShields.textContent = '●'.repeat(Math.max(0, st.lives)) + '○'.repeat(Math.max(0, 3 - st.lives));

    // Status banner (Shift Cleared or Solar Flare)
    if (st.shiftCleared) {
      this.statusBanner.classList.remove('hidden');
      this.statusBanner.classList.add('cleared');
      this.statusBannerText.textContent = `SHIFT ${shift.shiftNumber} COMPLETE • ALL ATOMIC CLOCKS LOCKED!`;
    } else if (st.flareActive) {
      this.statusBanner.classList.remove('hidden');
      this.statusBanner.classList.remove('cleared');
      this.statusBannerText.textContent = `SOLAR FLARE ACTIVE (${st.flareTimer.toFixed(1)}s) • RE-CHECK OFFSET!`;
    } else if (st.flareWarning) {
      this.statusBanner.classList.remove('hidden');
      this.statusBanner.classList.remove('cleared');
      this.statusBannerText.textContent = 'WARNING: SOLAR FLARE INCOMING — EXPECT CRT STATIC';
    } else {
      this.statusBanner.classList.add('hidden');
    }

    // Satellite selector tabs
    if (this.lastSatCount !== st.satellites.length) {
      this.lastSatCount = st.satellites.length;
      this.satTabs.innerHTML = '';
      if (st.satellites.length > 1) {
        st.satellites.forEach((s, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'sat-tab';
          btn.dataset.idx = String(idx);
          btn.textContent = s.label;
          btn.addEventListener('click', () => {
            this.cb.onUnlockAudio();
            this.sim.selectSatellite(idx);
          });
          this.satTabs.appendChild(btn);
        });
      }
    }

    const tabBtns = this.satTabs.querySelectorAll<HTMLButtonElement>('.sat-tab');
    tabBtns.forEach((btn, idx) => {
      const sat = st.satellites[idx];
      if (!sat) return;
      btn.classList.toggle('active', idx === st.activeSatIndex);
      btn.classList.toggle('locked', sat.locked);
      btn.textContent = sat.locked ? `${sat.label} ✓` : sat.label;
    });

    // Active Satellite Telemetry
    const sat = this.sim.getActiveSatellite();
    if (sat) {
      const target = this.sim.getTargetUs(sat);
      const err = this.sim.getErrorUs(sat);
      const driftKm = this.sim.getDriftKm(sat);
      const inRange = err <= shift.toleranceUs;

      this.teleSatName.textContent = sat.label;
      this.teleOrbitName.textContent = sat.orbitName;
      this.teleAlt.textContent = `${sat.altitudeKm.toLocaleString()} km`;
      this.teleSpd.textContent = `${sat.speedKmh.toLocaleString()} km/h`;
      this.teleGr.textContent = `+${sat.grSpeedupUs} µs/d`;
      this.teleSr.textContent = `${sat.srSlowdownUs} µs/d`;

      if (st.flareActive || sat.flareOffsetUs !== 0) {
        this.teleFlareRow.classList.remove('hidden');
        const sign = sat.flareOffsetUs >= 0 ? '+' : '';
        this.teleFlare.textContent = `${sign}${sat.flareOffsetUs} µs/d`;
      } else {
        this.teleFlareRow.classList.add('hidden');
      }

      if (shift.shiftNumber === 1) {
        const flarePart = sat.flareOffsetUs !== 0
          ? ` + (${sat.flareOffsetUs >= 0 ? '+' : ''}${sat.flareOffsetUs})`
          : '';
        this.teleHint.textContent = `Target = +${sat.grSpeedupUs} + (${sat.srSlowdownUs})${flarePart} = ${target >= 0 ? '+' : ''}${target} µs/d`;
      } else if (st.flareActive) {
        this.teleHint.textContent = 'Live Target = GR + SR + Flare Static';
      } else {
        this.teleHint.textContent = 'Combine GR (+altitude) + SR (-speed)';
      }

      // Lock badge
      this.teleLockBadge.classList.remove('locked', 'in-range');
      if (sat.locked) {
        this.teleLockBadge.textContent = 'LOCKED';
        this.teleLockBadge.classList.add('locked');
      } else if (inRange) {
        this.teleLockBadge.textContent = `LOCKING ${Math.round(sat.lockCharge * 100)}%`;
        this.teleLockBadge.classList.add('in-range');
      } else {
        this.teleLockBadge.textContent = 'DRIFTING';
      }

      // Global Nav Drift Readout
      this.teleDrift.classList.remove('near', 'pinpoint');
      if (err === 0 || sat.locked) {
        this.teleDrift.textContent = '0.0 m';
        this.teleDrift.classList.add('pinpoint');
        this.teleDriftSub.textContent = 'Pinpoint Global Nav accuracy!';
      } else if (driftKm < 1.0) {
        this.teleDrift.textContent = `${Math.round(driftKm * 1000)} m/day`;
        this.teleDrift.classList.add('near');
        this.teleDriftSub.textContent = inRange ? 'Hold steady or tap LOCK SYNC' : 'Very close — fine-tune ±1';
      } else {
        this.teleDrift.textContent = `${driftKm.toFixed(1)} km/day`;
        this.teleDriftSub.textContent = 'High GPS error — slide toward target';
      }

      // Number-line slider visual update
      const sign = sat.sliderUs > 0 ? '+' : '';
      this.sliderValDisplay.textContent = `${sign}${sat.sliderUs} µs/day`;
      this.numberlineTrack.setAttribute('aria-valuenow', String(sat.sliderUs));

      const pct = ((sat.sliderUs - SLIDER_MIN) / (SLIDER_MAX - SLIDER_MIN)) * 100;
      this.nlThumb.style.left = `${pct}%`;
      this.nlThumb.classList.toggle('in-range', inRange || sat.locked);

      const zeroPct = 50;
      const fillLeft = Math.min(zeroPct, pct);
      const fillWidth = Math.abs(pct - zeroPct);
      this.nlFill.style.left = `${fillLeft}%`;
      this.nlFill.style.width = `${fillWidth}%`;
      this.nlFill.classList.toggle('in-range', inRange || sat.locked);

      this.btnLock.classList.toggle('ready', inRange && !sat.locked);
      this.btnLock.classList.toggle('locked', sat.locked);
      this.btnLock.textContent = sat.locked
        ? 'LOCKED ✓'
        : inRange
          ? 'LOCK SYNC!'
          : 'LOCK SYNC';
    }

    // Concept / Tutorial Modal
    const popup = st.activePopupQueue[0];
    if (popup) {
      this.conceptOverlay.classList.remove('hidden');
      if (this.lastRenderedPopupId !== popup.id) {
        this.lastRenderedPopupId = popup.id;
        this.conceptBadge.textContent = popup.badge;
        this.conceptTitle.textContent = popup.title;
        this.conceptBody.textContent = popup.body;
        this.btnConceptNext.textContent = popup.ctaLabel;

        if (popup.formula) {
          this.conceptFormula.textContent = popup.formula;
          this.conceptFormula.classList.remove('hidden');
        } else {
          this.conceptFormula.classList.add('hidden');
        }

        if (popup.tip) {
          this.conceptTip.textContent = popup.tip;
          this.conceptTip.classList.remove('hidden');
        } else {
          this.conceptTip.classList.add('hidden');
        }

        this.conceptVisualWrap.classList.toggle('hidden', popup.visual !== 'equivalence');
      }

      if (popup.visual === 'equivalence') {
        renderEquivalenceMiniCanvas(this.equivCanvas, st.elapsed);
      }
    } else {
      this.conceptOverlay.classList.add('hidden');
      this.lastRenderedPopupId = '';
    }
  }
}
