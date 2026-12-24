import { CONCEPTS, ERA_LABELS, PROLOGUE_STEPS } from './education';
import { GalaxySimulation } from './simulation';
import { CosmicAudio } from './audio';
import { ConceptId, SimState, SpectrumMode } from './types';

export class ObservatoryUI {
  private sim: GalaxySimulation;
  private audio: CosmicAudio;
  private isCoarsePointer = false;
  private fieldGuideOpen = false;
  private lastGamepadPoll = 0;

  // Root overlays
  private titleOverlay!: HTMLElement;
  private hudOverlay!: HTMLElement;
  private conceptModal!: HTMLElement;
  private fieldGuideModal!: HTMLElement;
  private endModal!: HTMLElement;

  // Top bar
  private eraTitleEl!: HTMLElement;
  private clockTextEl!: HTMLElement;
  private clockBarFill!: HTMLElement;
  private scoreValEl!: HTMLElement;
  private speedBtn!: HTMLButtonElement;
  private pauseBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private guideBtn!: HTMLButtonElement;
  private spectrumBtns!: NodeListOf<HTMLButtonElement>;

  // Telemetry & Prologue
  private telemetryPanel!: HTMLElement;
  private telBandEl!: HTMLElement;
  private telSfrEl!: HTMLElement;
  private telTempEl!: HTMLElement;
  private telWindEl!: HTMLElement;
  private prologueBanner!: HTMLElement;
  private prologueTitleEl!: HTMLElement;
  private prologueDescEl!: HTMLElement;
  private prologueSkipBtn!: HTMLButtonElement;
  private alertBanner!: HTMLElement;

  // Bottom deck: Meters & Controls
  private meterPressureFill!: HTMLElement;
  private meterPressureVal!: HTMLElement;
  private meterStarburstFill!: HTMLElement;
  private meterStarburstVal!: HTMLElement;
  private meterFeedbackFill!: HTMLElement;
  private meterFeedbackVal!: HTMLElement;
  private meterStabilityFill!: HTMLElement;
  private meterStabilityVal!: HTMLElement;

  private inflowSlider!: HTMLInputElement;
  private inflowValEl!: HTMLElement;
  private inflowMinusBtn!: HTMLButtonElement;
  private inflowPlusBtn!: HTMLButtonElement;
  private nurseryBtn!: HTMLButtonElement;
  private nurseryBtnLabel!: HTMLElement;
  private sifterHintEl!: HTMLElement;

  // Concept modal fields
  private conceptTagEl!: HTMLElement;
  private conceptTitleEl!: HTMLElement;
  private conceptSummaryEl!: HTMLElement;
  private conceptRealWorldEl!: HTMLElement;
  private conceptTipEl!: HTMLElement;
  private conceptContinueBtn!: HTMLButtonElement;

  // Field guide list
  private fieldGuideListEl!: HTMLElement;
  private fieldGuideCloseBtn!: HTMLButtonElement;

  // End modal fields
  private endBadgeEl!: HTMLElement;
  private endTitleEl!: HTMLElement;
  private endSubtitleEl!: HTMLElement;
  private endStatsEl!: HTMLElement;
  private endContinueBtn!: HTMLButtonElement;
  private endRestartBtn!: HTMLButtonElement;

  // Title buttons
  private startBtn!: HTMLButtonElement;
  private startQuickBtn!: HTMLButtonElement;
  private titleHighScoreEl!: HTMLElement;

  constructor(sim: GalaxySimulation, audio: CosmicAudio) {
    this.sim = sim;
    this.audio = audio;
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.bindElements();
    this.attachEvents();
    this.syncUI(this.sim.state);
  }

  private q<T extends HTMLElement>(id: string): T {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing UI element #${id}`);
    return el as T;
  }

  private bindElements(): void {
    this.titleOverlay = this.q('title-overlay');
    this.hudOverlay = this.q('hud-overlay');
    this.conceptModal = this.q('concept-modal');
    this.fieldGuideModal = this.q('field-guide-modal');
    this.endModal = this.q('end-modal');

    this.startBtn = this.q<HTMLButtonElement>('btn-start');
    this.startQuickBtn = this.q<HTMLButtonElement>('btn-start-quick');
    this.titleHighScoreEl = this.q('title-highscore');

    this.eraTitleEl = this.q('era-title');
    this.clockTextEl = this.q('clock-text');
    this.clockBarFill = this.q('clock-bar-fill');
    this.scoreValEl = this.q('score-val');
    this.speedBtn = this.q<HTMLButtonElement>('btn-speed');
    this.pauseBtn = this.q<HTMLButtonElement>('btn-pause');
    this.muteBtn = this.q<HTMLButtonElement>('btn-mute');
    this.guideBtn = this.q<HTMLButtonElement>('btn-guide');
    this.spectrumBtns = document.querySelectorAll<HTMLButtonElement>('[data-spectrum]');

    this.telemetryPanel = this.q('telemetry-panel');
    this.telBandEl = this.q('tel-band');
    this.telSfrEl = this.q('tel-sfr');
    this.telTempEl = this.q('tel-temp');
    this.telWindEl = this.q('tel-wind');

    this.prologueBanner = this.q('prologue-banner');
    this.prologueTitleEl = this.q('prologue-title');
    this.prologueDescEl = this.q('prologue-desc');
    this.prologueSkipBtn = this.q<HTMLButtonElement>('btn-skip-prologue');
    this.alertBanner = this.q('alert-banner');

    this.meterPressureFill = this.q('meter-pressure-fill');
    this.meterPressureVal = this.q('meter-pressure-val');
    this.meterStarburstFill = this.q('meter-starburst-fill');
    this.meterStarburstVal = this.q('meter-starburst-val');
    this.meterFeedbackFill = this.q('meter-feedback-fill');
    this.meterFeedbackVal = this.q('meter-feedback-val');
    this.meterStabilityFill = this.q('meter-stability-fill');
    this.meterStabilityVal = this.q('meter-stability-val');

    this.inflowSlider = this.q<HTMLInputElement>('inflow-slider');
    this.inflowValEl = this.q('inflow-val');
    this.inflowMinusBtn = this.q<HTMLButtonElement>('btn-inflow-minus');
    this.inflowPlusBtn = this.q<HTMLButtonElement>('btn-inflow-plus');
    this.nurseryBtn = this.q<HTMLButtonElement>('btn-nursery');
    this.nurseryBtnLabel = this.q('btn-nursery-label');
    this.sifterHintEl = this.q('sifter-hint');

    this.conceptTagEl = this.q('concept-tag');
    this.conceptTitleEl = this.q('concept-title');
    this.conceptSummaryEl = this.q('concept-summary');
    this.conceptRealWorldEl = this.q('concept-realworld');
    this.conceptTipEl = this.q('concept-tip');
    this.conceptContinueBtn = this.q<HTMLButtonElement>('btn-concept-continue');

    this.fieldGuideListEl = this.q('field-guide-list');
    this.fieldGuideCloseBtn = this.q<HTMLButtonElement>('btn-guide-close');

    this.endBadgeEl = this.q('end-badge');
    this.endTitleEl = this.q('end-title');
    this.endSubtitleEl = this.q('end-subtitle');
    this.endStatsEl = this.q('end-stats');
    this.endContinueBtn = this.q<HTMLButtonElement>('btn-end-continue');
    this.endRestartBtn = this.q<HTMLButtonElement>('btn-end-restart');
  }

  private attachEvents(): void {
    this.startBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.sim.startNewGame(false);
    });

    this.startQuickBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.sim.startNewGame(true);
    });

    this.inflowSlider.addEventListener('input', () => {
      this.audio.unlockAndStartBgm();
      this.sim.setGasInflow(Number(this.inflowSlider.value));
    });

    this.inflowMinusBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.sim.nudgeGasInflow(-10);
    });

    this.inflowPlusBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.sim.nudgeGasInflow(10);
    });

    this.nurseryBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      if (!this.sim.triggerNursery()) {
        this.audio.playAlert();
      }
    });

    this.spectrumBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        const mode = btn.dataset.spectrum as SpectrumMode;
        if (mode) this.sim.setSpectrum(mode);
      });
    });

    this.speedBtn.addEventListener('click', () => {
      this.audio.playClick();
      this.sim.setSimSpeed(this.sim.state.simSpeed === 1 ? 2 : 1);
    });

    this.pauseBtn.addEventListener('click', () => {
      this.audio.playClick();
      this.sim.togglePause();
    });

    this.muteBtn.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.muteBtn.textContent = muted ? 'Muted' : 'Audio';
      this.muteBtn.setAttribute('aria-pressed', String(muted));
    });

    this.guideBtn.addEventListener('click', () => {
      this.audio.playClick();
      this.openFieldGuide();
    });

    this.fieldGuideCloseBtn.addEventListener('click', () => {
      this.audio.playClick();
      this.closeFieldGuide();
    });

    this.prologueSkipBtn.addEventListener('click', () => {
      this.audio.playClick();
      this.sim.skipPrologue();
    });

    this.conceptContinueBtn.addEventListener('click', () => {
      this.audio.playClick();
      this.sim.dismissConcept();
    });

    this.endContinueBtn.addEventListener('click', () => {
      this.audio.playClick();
      this.sim.continueEndless();
    });

    this.endRestartBtn.addEventListener('click', () => {
      this.audio.playClick();
      this.sim.startNewGame(false);
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.repeat && (e.code === 'Space' || e.code === 'KeyP')) return;
      if (this.sim.state.screen === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.audio.playClick();
          this.sim.startNewGame(false);
        }
        return;
      }

      if (this.sim.state.activeConcept && (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape')) {
        e.preventDefault();
        this.audio.playClick();
        this.sim.dismissConcept();
        return;
      }

      if (this.fieldGuideOpen && e.code === 'Escape') {
        this.closeFieldGuide();
        return;
      }

      if (this.sim.state.screen !== 'playing') return;

      switch (e.code) {
        case 'ArrowUp':
        case 'KeyW':
          e.preventDefault();
          this.sim.nudgeGasInflow(6);
          break;
        case 'ArrowDown':
        case 'KeyS':
          e.preventDefault();
          this.sim.nudgeGasInflow(-6);
          break;
        case 'Space':
          e.preventDefault();
          this.sim.triggerNursery();
          break;
        case 'Digit1':
          this.sim.setSpectrum('visible');
          break;
        case 'Digit2':
          this.sim.setSpectrum('infrared');
          break;
        case 'Digit3':
          this.sim.setSpectrum('xray');
          break;
        case 'KeyP':
          this.sim.togglePause();
          break;
        case 'KeyM': {
          const muted = this.audio.toggleMute();
          this.muteBtn.textContent = muted ? 'Muted' : 'Audio';
          break;
        }
      }
    });

    // Simulation listeners
    this.sim.on('stateChanged', (st) => this.syncUI(st));
    this.sim.on('victory', () => this.audio.playVictory());
    this.sim.on('alert', (_msg, level) => {
      if (level === 'danger') this.audio.playAlert();
    });

    // Update pointer hint if touch occurs
    window.addEventListener(
      'touchstart',
      () => {
        this.isCoarsePointer = true;
        this.syncUI(this.sim.state);
      },
      { passive: true, once: true }
    );
  }

  public pollGamepad(nowMs: number): void {
    if (nowMs - this.lastGamepadPoll < 120) return;
    this.lastGamepadPoll = nowMs;
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    for (const pad of pads) {
      if (!pad) continue;
      if (this.sim.state.screen === 'playing' && !this.sim.state.activeConcept) {
        const axisY = pad.axes[1] ?? 0;
        if (Math.abs(axisY) > 0.35) {
          this.sim.nudgeGasInflow(axisY < 0 ? 5 : -5);
        }
        if (pad.buttons[0]?.pressed) {
          this.sim.triggerNursery();
        }
      } else if (this.sim.state.activeConcept && pad.buttons[0]?.pressed) {
        this.sim.dismissConcept();
      }
    }
  }

  private openFieldGuide(): void {
    this.fieldGuideOpen = true;
    this.sim.setPaused(true);
    this.fieldGuideListEl.innerHTML = '';

    const allIds = Object.keys(CONCEPTS) as ConceptId[];
    for (const id of allIds) {
      const entry = CONCEPTS[id];
      const unlocked = this.sim.state.unlockedConcepts.includes(id);
      const card = document.createElement('div');
      card.className = `guide-card ${unlocked ? 'unlocked' : 'locked'}`;
      card.innerHTML = unlocked
        ? `<div class="guide-card-head"><span class="guide-tag" style="color:${entry.accent}">${entry.tag}</span><h4>${entry.title}</h4></div>
           <p>${entry.summary}</p>
           <p class="guide-rw"><strong>Real Astronomy:</strong> ${entry.realWorld}</p>`
        : `<div class="guide-card-head"><span class="guide-tag">UNDISCOVERED</span><h4>Locked Cosmic Phenomenon</h4></div>
           <p>Keep regulating the galaxy across cosmic eras to discover this concept.</p>`;
      this.fieldGuideListEl.appendChild(card);
    }

    this.fieldGuideModal.classList.remove('hidden');
  }

  private closeFieldGuide(): void {
    this.fieldGuideOpen = false;
    this.fieldGuideModal.classList.add('hidden');
    if (this.sim.state.screen === 'playing' && !this.sim.state.activeConcept) {
      this.sim.setPaused(false);
    }
  }

  private formatCosmicTime(myr: number): string {
    if (myr >= 1000) {
      return `${(myr / 1000).toFixed(2)} Gyr`;
    }
    return `${Math.floor(myr)} Myr`;
  }

  private syncUI(st: SimState): void {
    // 1. Screen visibility
    const isTitle = st.screen === 'title';
    const isEnd = st.screen === 'victory' || st.screen === 'gameover';

    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.hudOverlay.classList.toggle('hidden', isTitle);
    this.endModal.classList.toggle('hidden', !isEnd);

    if (isTitle) {
      this.titleHighScoreEl.textContent =
        st.highScore > 0 ? `Best Observatory Score: ${st.highScore.toLocaleString()}` : '';
      return;
    }

    // 2. Top bar & cosmic timescale
    const eraMeta = ERA_LABELS[st.era];
    this.eraTitleEl.textContent = eraMeta.name;
    this.clockTextEl.textContent =
      st.era === 'endless'
        ? `${this.formatCosmicTime(st.myr)} · Endless`
        : `${this.formatCosmicTime(st.myr)} / 1.00 Gyr`;
    const pct = Math.min(100, (st.myr / st.targetMyr) * 100);
    this.clockBarFill.style.width = `${pct.toFixed(1)}%`;
    this.scoreValEl.textContent = st.score.toLocaleString();

    this.speedBtn.textContent = `${st.simSpeed}×`;
    this.pauseBtn.textContent = st.paused ? 'Resume' : 'Pause';
    this.muteBtn.textContent = this.audio.isMuted() ? 'Muted' : 'Audio';

    // Spectrum buttons
    this.spectrumBtns.forEach((btn) => {
      const active = btn.dataset.spectrum === st.spectrum;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    // 3. Telescope Telemetry readout
    this.telemetryPanel.dataset.spectrum = st.spectrum;
    this.telBandEl.textContent = `${st.telemetry.observatoryRef} · ${st.telemetry.wavelength}`;
    this.telSfrEl.textContent = `${st.telemetry.sfrSolarMassPerYr.toFixed(1)} M☉/yr`;
    this.telTempEl.textContent = `${st.telemetry.coreTempMK.toFixed(1)} MK`;
    this.telWindEl.textContent = `${st.telemetry.windVelocityKmS} km/s`;

    // 4. Guided Prologue Banner vs Alert Banner
    if (st.prologueStep < PROLOGUE_STEPS.length && st.screen === 'playing') {
      const step = PROLOGUE_STEPS[st.prologueStep];
      this.prologueBanner.classList.remove('hidden');
      this.prologueTitleEl.textContent = step.title;
      this.prologueDescEl.textContent = this.isCoarsePointer
        ? step.instructionTouch
        : step.instructionDesktop;
      this.alertBanner.classList.add('hidden');
    } else {
      this.prologueBanner.classList.add('hidden');
      this.alertBanner.classList.remove('hidden');
      this.alertBanner.textContent = st.alertMessage;
      this.alertBanner.dataset.level = st.alertLevel;
    }

    // 5. Core Meters
    this.updateMeter(
      this.meterPressureFill,
      this.meterPressureVal,
      st.gasPressure,
      st.gasPressure >= 78 ? 'danger' : st.gasPressure < 22 ? 'warn' : 'ok'
    );
    this.updateMeter(
      this.meterStarburstFill,
      this.meterStarburstVal,
      st.starburstRate,
      st.quenchedTimer > 0 ? 'warn' : 'star'
    );
    this.updateMeter(
      this.meterFeedbackFill,
      this.meterFeedbackVal,
      st.supernovaFeedback,
      st.supernovaFeedback >= 75 ? 'danger' : st.supernovaFeedback >= 55 ? 'warn' : 'wind'
    );
    this.updateMeter(
      this.meterStabilityFill,
      this.meterStabilityVal,
      st.stability,
      st.stability <= 30 ? 'danger' : st.stability <= 55 ? 'warn' : 'eco'
    );

    // 6. Controls
    if (document.activeElement !== this.inflowSlider) {
      this.inflowSlider.value = String(Math.round(st.gasInflow));
    }
    this.inflowValEl.textContent = `${Math.round(st.gasInflow)}%`;

    const nurseryReady = st.nurseryCooldown <= 0 && st.quenchedTimer <= 0 && st.gasPressure >= 16;
    this.nurseryBtn.disabled = !nurseryReady;
    if (st.quenchedTimer > 0) {
      this.nurseryBtnLabel.textContent = `Quenched (${Math.ceil(st.quenchedTimer)}s)`;
    } else if (st.nurseryCooldown > 0) {
      this.nurseryBtnLabel.textContent = `Cooling (${st.nurseryCooldown.toFixed(1)}s)`;
    } else {
      this.nurseryBtnLabel.textContent = 'Ignite Nursery';
    }

    this.sifterHintEl.textContent = this.isCoarsePointer
      ? 'Drag on galaxy to sift rogue gas'
      : 'Drag across disk to sift rogue gas';

    // 7. Educational Concept Modal
    if (st.activeConcept) {
      const c = CONCEPTS[st.activeConcept];
      this.conceptTagEl.textContent = c.tag;
      this.conceptTagEl.style.color = c.accent;
      this.conceptTitleEl.textContent = c.title;
      this.conceptSummaryEl.textContent = c.summary;
      this.conceptRealWorldEl.textContent = c.realWorld;
      this.conceptTipEl.textContent = c.tip;
      this.conceptModal.classList.remove('hidden');
    } else {
      this.conceptModal.classList.add('hidden');
    }

    // 8. Victory / Game Over Modal
    if (isEnd) {
      const won = st.screen === 'victory';
      this.endBadgeEl.textContent = won ? '1.00 BILLION YEARS REACHED' : 'ECOSYSTEM COLLAPSED';
      this.endBadgeEl.dataset.state = won ? 'victory' : 'gameover';
      this.endTitleEl.textContent = won
        ? 'Stable Cosmic Ecosystem Achieved!'
        : 'Galaxy Starbirth Halted';
      this.endSubtitleEl.textContent = won
        ? 'You balanced gas inflow, 10× starbursts, and crimson bipolar superwinds across a full billion years of galactic evolution.'
        : st.endReason;
      this.endStatsEl.innerHTML = `
        <div class="end-stat"><span>Final Score</span><strong>${st.score.toLocaleString()}</strong></div>
        <div class="end-stat"><span>Cosmic Time</span><strong>${this.formatCosmicTime(st.myr)}</strong></div>
        <div class="end-stat"><span>Stars Born</span><strong>${Math.round(st.starsBornMillions)}M ★</strong></div>
        <div class="end-stat"><span>Blowouts Survived</span><strong>${st.blowoutCount}</strong></div>
      `;
      this.endContinueBtn.classList.toggle('hidden', !won);
    }
  }

  private updateMeter(
    fillEl: HTMLElement,
    valEl: HTMLElement,
    value: number,
    tone: string
  ): void {
    const v = Math.max(0, Math.min(100, Math.round(value)));
    fillEl.style.width = `${v}%`;
    fillEl.dataset.tone = tone;
    valEl.textContent = `${v}%`;
  }
}
