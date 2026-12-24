import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { ObservatoryAudio } from './audio';
import {
  BADGE_DEFS,
  GLOSSARY_ENTRIES,
  OBSERVATION_NIGHTS,
  TOOLTIPS,
  TUTORIAL_STEPS,
} from './data/events';
import { OscilloscopeRenderer } from './render/oscilloscope';
import { StarCanvasRenderer } from './render/starCanvas';
import type {
  BandView,
  EventDiagnosis,
  GameScreen,
  ObservationNight,
  SavedProfile,
  TelemetryParams,
} from './types';

const LOCK_THRESHOLD = 82;

const DEFAULT_PROFILE: SavedProfile = {
  schemaVersion: 1,
  bestScore: 0,
  earnedBadges: [],
  completedRuns: 0,
};

class BetelgeuseObservatoryGame {
  private audio = new ObservatoryAudio();
  private starRenderer: StarCanvasRenderer;
  private scopeRenderer: OscilloscopeRenderer;

  // Core simulation state
  private screen: GameScreen = 'title';
  private paused = false;
  private simTime = 0;
  private nightIndex = 0;
  private score = 0;
  private dustSolved = 0;
  private correctCount = 0;
  private clumpCorrectCount = 0;
  private lockHistory: number[] = [];
  private bandView: BandView = 'visible';
  private wasLocked = false;
  private lockPercent = 0;
  private clumpProgress = -0.35;

  // Player slider model
  private playerParams: TelemetryParams = {
    pulsationFreq: 1.0,
    dustOpacity: 20,
    irToVisRatio: 1.0,
  };

  // Educational & onboarding state
  private tutorialActive = false;
  private tutorialStep = 0;
  private seenConcepts = new Set<string>();
  private profile: SavedProfile = structuredClone(DEFAULT_PROFILE);
  private runEarnedBadges: string[] = [];
  private driftToolUnlocked = false;
  private neutrinoToolUnlocked = false;

  // DOM references
  private elValNight = document.getElementById('val-night')!;
  private elValDust = document.getElementById('val-dust')!;
  private elValScore = document.getElementById('val-score')!;
  private elNightDate = document.getElementById('night-date')!;
  private elNightTitle = document.getElementById('night-title')!;
  private elNightBrief = document.getElementById('night-brief')!;
  private elReadoutVis = document.getElementById('readout-vis')!;
  private elReadoutIr = document.getElementById('readout-ir')!;
  private elChipDrift = document.getElementById('chip-drift')!;
  private elReadoutDrift = document.getElementById('readout-drift')!;
  private elChipNeutrino = document.getElementById('chip-neutrino')!;
  private elReadoutNeutrino = document.getElementById('readout-neutrino')!;
  private elClumpAlert = document.getElementById('clump-alert-tag')!;

  private elLockFill = document.getElementById('lock-fill')!;
  private elLockPct = document.getElementById('lock-pct')!;
  private elDiagHint = document.getElementById('diag-hint')!;

  private elSliderFreq = document.getElementById('slider-freq') as HTMLInputElement;
  private elSliderOpacity = document.getElementById('slider-opacity') as HTMLInputElement;
  private elSliderIr = document.getElementById('slider-ir') as HTMLInputElement;
  private elValFreq = document.getElementById('val-freq')!;
  private elValOpacity = document.getElementById('val-opacity')!;
  private elValIr = document.getElementById('val-ir')!;

  private btnDiagDust = document.getElementById('btn-diag-dust') as HTMLButtonElement;
  private btnDiagClump = document.getElementById('btn-diag-clump') as HTMLButtonElement;
  private btnDiagSupernova = document.getElementById('btn-diag-supernova') as HTMLButtonElement;
  private btnViewVis = document.getElementById('btn-view-vis') as HTMLButtonElement;
  private btnViewIr = document.getElementById('btn-view-ir') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private titleOverlay = document.getElementById('title-overlay')!;
  private titleRecords = document.getElementById('title-records')!;
  private conceptOverlay = document.getElementById('concept-overlay')!;
  private resultOverlay = document.getElementById('result-overlay')!;
  private summaryOverlay = document.getElementById('summary-overlay')!;
  private glossaryOverlay = document.getElementById('glossary-overlay')!;
  private tutorialCard = document.getElementById('tutorial-card')!;
  private tooltipPop = document.getElementById('tooltip-pop')!;

  private rafId = 0;
  private lastTs = 0;

  constructor() {
    const starCanvas = document.getElementById('star-canvas') as HTMLCanvasElement;
    const scopeCanvas = document.getElementById('scope-canvas') as HTMLCanvasElement;
    this.starRenderer = new StarCanvasRenderer(starCanvas);
    this.scopeRenderer = new OscilloscopeRenderer(scopeCanvas);

    this.populateGlossary();
    this.bindEvents();
    this.registerWindowHandle();
    this.hydrateProfile();
    this.audio.preload().catch(() => {});
    document.body.classList.add('on-title');
    this.starRenderer.resize();

    // Start live animation loop immediately so Betelgeuse boils behind the title screen
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private async hydrateProfile(): Promise<void> {
    try {
      const saved = await loadState<SavedProfile>('betelgeuse_profile_v1', DEFAULT_PROFILE);
      this.profile = {
        ...structuredClone(DEFAULT_PROFILE),
        ...(saved && typeof saved === 'object' ? saved : {}),
        bestScore: Number.isFinite(saved?.bestScore) ? saved.bestScore : 0,
        completedRuns: Number.isFinite(saved?.completedRuns) ? saved.completedRuns : 0,
        earnedBadges: Array.isArray(saved?.earnedBadges) ? saved.earnedBadges : [],
      };
      if (this.profile.completedRuns > 0 || this.profile.bestScore > 0) {
        this.titleRecords.textContent = `Best Score: ${this.profile.bestScore}  •  Lifetime Badges: ${this.profile.earnedBadges.length}/${BADGE_DEFS.length}`;
      }
    } catch {
      // Keep default profile on storage error
    }
  }

  private getCurrentNight(): ObservationNight {
    return OBSERVATION_NIGHTS[Math.min(this.nightIndex, OBSERVATION_NIGHTS.length - 1)];
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      this.starRenderer.resize();
      this.scopeRenderer.resize();
    });

    // Title Start CTA
    document.getElementById('btn-start')!.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.startNewCampaign(true);
    });

    // Play Again CTA
    document.getElementById('btn-play-again')!.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.startNewCampaign(false);
    });

    // Wavelength Camera Toggle
    this.btnViewVis.addEventListener('click', () => this.setBandView('visible'));
    this.btnViewIr.addEventListener('click', () => this.setBandView('infrared'));

    // Mute toggle
    this.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? 'Sound: OFF' : 'Sound: ON';
    });

    // Glossary & Tutorial buttons
    document.getElementById('btn-glossary')!.addEventListener('click', () => {
      this.audio.playClick();
      this.glossaryOverlay.classList.remove('hidden');
    });
    document.getElementById('btn-review-glossary')!.addEventListener('click', () => {
      this.audio.playClick();
      this.glossaryOverlay.classList.remove('hidden');
    });
    document.getElementById('btn-glossary-close')!.addEventListener('click', () => {
      this.audio.playClick();
      this.glossaryOverlay.classList.add('hidden');
    });
    document.getElementById('btn-tutorial')!.addEventListener('click', () => {
      this.audio.playClick();
      if (this.screen === 'playing') {
        this.startTutorial();
      }
    });

    // Tutorial controls
    document.getElementById('btn-tut-next')!.addEventListener('click', () => {
      this.audio.playClick();
      this.advanceTutorial();
    });
    document.getElementById('btn-tut-skip')!.addEventListener('click', () => {
      this.audio.playClick();
      this.endTutorial(true);
    });

    // Concept modal dismiss
    document.getElementById('btn-concept-ok')!.addEventListener('click', () => {
      this.audio.playClick();
      this.conceptOverlay.classList.add('hidden');
    });

    // Result modal next night
    document.getElementById('btn-next-night')!.addEventListener('click', () => {
      this.audio.playClick();
      this.resultOverlay.classList.add('hidden');
      this.advanceToNextNight();
    });

    // Sliders
    this.elSliderFreq.addEventListener('input', () => {
      this.playerParams.pulsationFreq = parseFloat(this.elSliderFreq.value);
      this.syncSliderLabels();
      this.audio.playSliderTick((this.playerParams.pulsationFreq - 0.4) / 2.6);
    });
    this.elSliderOpacity.addEventListener('input', () => {
      this.playerParams.dustOpacity = parseFloat(this.elSliderOpacity.value);
      this.syncSliderLabels();
      this.audio.playSliderTick(this.playerParams.dustOpacity / 100);
    });
    this.elSliderIr.addEventListener('input', () => {
      this.playerParams.irToVisRatio = parseFloat(this.elSliderIr.value);
      this.syncSliderLabels();
      this.audio.playSliderTick((this.playerParams.irToVisRatio - 0.3) / 2.3);
    });

    // Diagnosis buttons
    this.btnDiagDust.addEventListener('click', () => this.handleDiagnosis('dust_ejection'));
    this.btnDiagClump.addEventListener('click', () => this.handleDiagnosis('rogue_clump'));
    this.btnDiagSupernova.addEventListener('click', () => this.handleDiagnosis('core_collapse'));

    // Tooltips (hover + tap friendly)
    document.querySelectorAll<HTMLElement>('[data-tooltip]').forEach((el) => {
      const key = el.dataset.tooltip!;
      const show = (ev: MouseEvent | FocusEvent): void => {
        const info = TOOLTIPS[key];
        if (!info) return;
        document.getElementById('tt-title')!.textContent = info.title;
        document.getElementById('tt-body')!.textContent = info.body;
        const rect = el.getBoundingClientRect();
        this.tooltipPop.classList.add('visible');
        const popW = this.tooltipPop.offsetWidth || 260;
        const popH = this.tooltipPop.offsetHeight || 80;
        let left = rect.left + rect.width / 2 - popW / 2;
        left = Math.max(10, Math.min(window.innerWidth - popW - 10, left));
        let top = rect.bottom + 8;
        if (top + popH > window.innerHeight - 10) {
          top = Math.max(10, rect.top - popH - 8);
        }
        this.tooltipPop.style.left = `${left}px`;
        this.tooltipPop.style.top = `${top}px`;
        void ev;
      };
      const hide = (): void => {
        this.tooltipPop.classList.remove('visible');
      };
      el.addEventListener('mouseenter', show);
      el.addEventListener('mouseleave', hide);
      el.addEventListener('focus', show);
      el.addEventListener('blur', hide);
      el.addEventListener('click', (e) => {
        if (el.classList.contains('info-dot')) {
          e.stopPropagation();
          show(e);
        }
      });
    });

    document.addEventListener('click', () => {
      this.tooltipPop.classList.remove('visible');
    });

    // Keyboard shortcuts for desktop accessibility
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.startNewCampaign(true);
        return;
      }
      if (this.screen !== 'playing') return;
      if (e.key === 'v' || e.key === 'V') {
        this.setBandView(this.bandView === 'visible' ? 'infrared' : 'visible');
      } else if (e.key === 'm' || e.key === 'M') {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? 'Sound: OFF' : 'Sound: ON';
      } else if (e.key === 'h' || e.key === 'H') {
        this.glossaryOverlay.classList.toggle('hidden');
      }
    });
  }

  private setBandView(view: BandView): void {
    this.bandView = view;
    this.audio.playClick();
    this.btnViewVis.classList.toggle('active-vis', view === 'visible');
    this.btnViewIr.classList.toggle('active-ir', view === 'infrared');
  }

  private startNewCampaign(showTutorial: boolean): void {
    this.screen = 'playing';
    document.body.classList.remove('on-title');
    this.nightIndex = 0;
    this.score = 0;
    this.dustSolved = 0;
    this.correctCount = 0;
    this.clumpCorrectCount = 0;
    this.lockHistory = [];
    this.runEarnedBadges = [];
    this.driftToolUnlocked = false;
    this.neutrinoToolUnlocked = false;
    this.seenConcepts.clear();

    this.titleOverlay.classList.add('hidden');
    this.summaryOverlay.classList.add('hidden');
    this.resultOverlay.classList.add('hidden');
    this.conceptOverlay.classList.add('hidden');

    this.loadNight(0, !showTutorial);
    if (showTutorial) {
      this.startTutorial();
    }
    this.starRenderer.resize();
    this.scopeRenderer.resize();
  }

  private loadNight(index: number, triggerConcept: boolean): void {
    this.nightIndex = index;
    const night = this.getCurrentNight();
    this.wasLocked = false;
    this.clumpProgress = night.hasRogueClump ? 0.12 : -0.35;

    if (night.unlockedTool === 'drift') this.driftToolUnlocked = true;
    if (night.unlockedTool === 'neutrino') this.neutrinoToolUnlocked = true;

    // Reset sliders to a neutral baseline offset from target so player must tune them
    this.playerParams = {
      pulsationFreq: 1.0,
      dustOpacity: 20,
      irToVisRatio: 1.0,
    };
    this.elSliderFreq.value = String(this.playerParams.pulsationFreq);
    this.elSliderOpacity.value = String(this.playerParams.dustOpacity);
    this.elSliderIr.value = String(this.playerParams.irToVisRatio);
    this.syncSliderLabels();

    // Update HUD text
    this.elValNight.textContent = `${night.id} / ${OBSERVATION_NIGHTS.length}`;
    this.elValDust.textContent = `${this.dustSolved} / 3`;
    this.elValScore.textContent = String(this.score);
    this.elNightDate.textContent = night.dateLabel;
    this.elNightTitle.textContent = night.title;
    this.elNightBrief.textContent = night.brief;

    // Update unlocked real-world observatory sensors
    this.elChipDrift.style.display = this.driftToolUnlocked ? 'flex' : 'none';
    this.elChipNeutrino.style.display = this.neutrinoToolUnlocked ? 'flex' : 'none';

    if (triggerConcept && night.concept && !this.seenConcepts.has(night.concept.id)) {
      this.showConceptPopup(night);
    }
  }

  private showConceptPopup(night: ObservationNight): void {
    if (!night.concept) return;
    this.seenConcepts.add(night.concept.id);
    document.getElementById('concept-kicker')!.textContent = night.concept.kicker;
    document.getElementById('concept-title')!.textContent = night.concept.title;
    document.getElementById('concept-body')!.textContent = night.concept.body;
    document.getElementById('concept-realworld')!.innerHTML = night.concept.realWorld;
    this.conceptOverlay.classList.remove('hidden');
  }

  private startTutorial(): void {
    this.tutorialActive = true;
    this.tutorialStep = 0;
    this.conceptOverlay.classList.add('hidden');
    this.renderTutorialStep();
  }

  private renderTutorialStep(): void {
    this.clearSpotlights();
    const step = TUTORIAL_STEPS[this.tutorialStep];
    if (!step) {
      this.endTutorial(true);
      return;
    }
    document.getElementById('tut-step')!.textContent = `STEP ${this.tutorialStep + 1} OF ${TUTORIAL_STEPS.length}`;
    document.getElementById('tut-title')!.textContent = step.title;
    document.getElementById('tut-body')!.textContent = step.body;
    document.getElementById('tut-tip')!.textContent = step.tip;
    document.getElementById('btn-tut-next')!.textContent =
      this.tutorialStep === TUTORIAL_STEPS.length - 1 ? 'Start Night 1' : 'Next';
    if (step.highlightId) {
      document.getElementById(step.highlightId)?.classList.add('spotlight-ring');
    }
    this.tutorialCard.classList.remove('hidden');
    this.starRenderer.resize();
    this.scopeRenderer.resize();
  }

  private advanceTutorial(): void {
    this.tutorialStep += 1;
    if (this.tutorialStep >= TUTORIAL_STEPS.length) {
      this.endTutorial(true);
    } else {
      this.renderTutorialStep();
    }
  }

  private endTutorial(showFirstConcept: boolean): void {
    this.tutorialActive = false;
    this.clearSpotlights();
    this.tutorialCard.classList.add('hidden');
    this.starRenderer.resize();
    this.scopeRenderer.resize();
    if (showFirstConcept) {
      const night = this.getCurrentNight();
      if (night.concept && !this.seenConcepts.has(night.concept.id)) {
        this.showConceptPopup(night);
      }
    }
  }

  private clearSpotlights(): void {
    document.querySelectorAll('.spotlight-ring').forEach((el) => el.classList.remove('spotlight-ring'));
  }

  private syncSliderLabels(): void {
    this.elValFreq.textContent = `${this.playerParams.pulsationFreq.toFixed(2)} Hz`;
    this.elValOpacity.textContent = `${Math.round(this.playerParams.dustOpacity)}%`;
    this.elValIr.textContent = `${this.playerParams.irToVisRatio.toFixed(2)}×`;
  }

  private handleDiagnosis(choice: EventDiagnosis): void {
    if (this.screen !== 'playing' || this.lockPercent < LOCK_THRESHOLD) return;
    const night = this.getCurrentNight();
    const isCorrect = choice === night.diagnosis;
    this.lockHistory.push(this.lockPercent);

    if (isCorrect) {
      this.correctCount += 1;
      const points = 150 + this.lockPercent;
      this.score += points;
      if (night.diagnosis === 'dust_ejection') {
        this.dustSolved += 1;
      }
      if (night.hasRogueClump) {
        this.clumpCorrectCount += 1;
      }
      this.audio.playCorrectFanfare();
    } else {
      this.score += Math.round(this.lockPercent * 0.4);
      this.audio.playAlertBuzz();
    }

    this.elValDust.textContent = `${this.dustSolved} / 3`;
    this.elValScore.textContent = String(this.score);

    const verdictEl = document.getElementById('result-verdict')!;
    verdictEl.textContent = isCorrect
      ? `ACCURATE DIAGNOSIS • LOCK ${this.lockPercent}%`
      : `FALSE ALARM / MISDIAGNOSIS • LOCK ${this.lockPercent}%`;
    verdictEl.className = `result-verdict ${isCorrect ? 'good' : 'bad'}`;

    document.getElementById('result-title')!.textContent = isCorrect
      ? `${night.title} — Decoded!`
      : `Review: ${night.title}`;
    document.getElementById('result-body')!.textContent = isCorrect
      ? night.correctExplanation
      : night.wrongExplanation;
    document.getElementById('result-science')!.innerHTML = night.scienceTakeaway;

    document.getElementById('btn-next-night')!.textContent =
      this.nightIndex === OBSERVATION_NIGHTS.length - 1
        ? 'View Observatory Report & Badges'
        : `Proceed to Night ${this.nightIndex + 2}`;

    this.resultOverlay.classList.remove('hidden');
  }

  private advanceToNextNight(): void {
    if (this.nightIndex + 1 < OBSERVATION_NIGHTS.length) {
      this.loadNight(this.nightIndex + 1, true);
    } else {
      this.finishCampaign();
    }
  }

  private finishCampaign(): void {
    this.screen = 'summary';
    const avgLock =
      this.lockHistory.length > 0
        ? Math.round(this.lockHistory.reduce((a, b) => a + b, 0) / this.lockHistory.length)
        : 0;

    // Evaluate Precision Badges
    const earned: string[] = [];
    if (this.dustSolved >= 3) earned.push('dust_detective');
    if (avgLock >= 92) earned.push('photometry_ace');
    if (this.clumpCorrectCount >= 2) earned.push('clump_spotter');
    if (this.correctCount === OBSERVATION_NIGHTS.length) earned.push('supergiant_specialist');
    this.runEarnedBadges = earned;

    // Persist lifetime profile via Pillowfort platform storage
    const mergedBadges = Array.from(new Set([...this.profile.earnedBadges, ...earned]));
    this.profile = {
      schemaVersion: 1,
      bestScore: Math.max(this.profile.bestScore, this.score),
      earnedBadges: mergedBadges,
      completedRuns: this.profile.completedRuns + 1,
    };
    saveState('betelgeuse_profile_v1', this.profile).catch(() => {});

    document.getElementById('summary-title')!.textContent =
      this.correctCount === OBSERVATION_NIGHTS.length
        ? 'Master Supergiant Astronomer!'
        : 'Observatory Shift Complete';
    document.getElementById('summary-sub')!.textContent =
      `You decoded ${this.correctCount} of ${OBSERVATION_NIGHTS.length} nights (${this.dustSolved}/3 Giant Dust Ejections separated from false alarms) with ${avgLock}% average Signal Lock and a final score of ${this.score}.`;

    const badgesGrid = document.getElementById('summary-badges')!;
    badgesGrid.innerHTML = BADGE_DEFS.map((b) => {
      const has = earned.includes(b.id);
      return `
        <div class="badge-item ${has ? 'earned' : ''}">
          <div class="badge-icon">${b.icon}</div>
          <div>
            <div class="badge-name">${b.name} ${has ? '✓' : ''}</div>
            <div class="badge-desc">${b.desc}</div>
          </div>
        </div>
      `;
    }).join('');

    this.summaryOverlay.classList.remove('hidden');
  }

  private populateGlossary(): void {
    const list = document.getElementById('glossary-list')!;
    list.innerHTML = GLOSSARY_ENTRIES.map(
      (g) => `
      <div class="glossary-entry">
        <h4>${g.term}</h4>
        <p>${g.definition}</p>
      </div>
    `,
    ).join('');
  }

  private stepSimulation(dt: number): void {
    this.simTime += dt;
    const night = this.getCurrentNight();

    // Advance rogue clump transit cycle
    if (night.hasRogueClump) {
      const speed = night.clumpIsPrimary ? 0.12 : 0.16;
      this.clumpProgress += dt * speed;
      if (this.clumpProgress > 1.45) {
        this.clumpProgress = -0.35;
      }
    } else {
      this.clumpProgress = -0.35;
    }

    // Render Star Canvas
    this.starRenderer.render(
      this.simTime,
      night,
      this.bandView,
      this.clumpProgress,
      this.driftToolUnlocked,
    );

    // Render Oscilloscope & update live lock/readouts
    const reading = this.scopeRenderer.render(
      this.simTime,
      night,
      this.playerParams,
      this.clumpProgress,
    );

    this.lockPercent = reading.lockPercent;
    const isLocked = this.lockPercent >= LOCK_THRESHOLD;
    if (isLocked && !this.wasLocked && this.screen === 'playing') {
      this.audio.playLockChime();
    }
    this.wasLocked = isLocked;

    // Update live HUD readouts
    this.elReadoutVis.textContent = `${reading.visiblePct}%`;
    this.elReadoutIr.textContent = `${reading.infraredPct}%`;

    this.elLockFill.style.width = `${this.lockPercent}%`;
    this.elLockPct.textContent = isLocked ? `LOCKED: ${this.lockPercent}%` : `LOCK: ${this.lockPercent}%`;
    this.elLockPct.classList.toggle('locked', isLocked);

    // Enable/disable diagnosis buttons based on Signal Lock
    const canDiagnose = this.screen === 'playing' && isLocked;
    this.btnDiagDust.disabled = !canDiagnose;
    this.btnDiagClump.disabled = !canDiagnose;
    this.btnDiagSupernova.disabled = !canDiagnose;
    this.elDiagHint.innerHTML = isLocked
      ? '<strong style="color:var(--lock-green);">Signal Locked!</strong> Classify the dimming event below:'
      : `Reach <strong>${LOCK_THRESHOLD}% Signal Lock</strong> with the sliders to unlock classification.`;

    // Transit Drift sensor status
    if (this.driftToolUnlocked) {
      this.elReadoutDrift.textContent = reading.clumpActive ? 'DETECTED' : 'CLEAR';
      this.elChipDrift.classList.toggle('warn', reading.clumpActive);
    }

    // Rogue clump oscilloscope warning tag
    this.elClumpAlert.style.display =
      reading.clumpActive && this.driftToolUnlocked ? 'inline' : 'none';

    // Neutrino flux sensor status
    if (this.neutrinoToolUnlocked) {
      this.elReadoutNeutrino.textContent = night.neutrinoSpike ? 'SURGE (9.4σ)!' : 'NORMAL (0.2σ)';
      this.elChipNeutrino.classList.toggle('danger', night.neutrinoSpike);
    }
  }

  private loop = (ts: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    if (!this.paused) {
      this.stepSimulation(dt);
    }
    this.rafId = requestAnimationFrame(this.loop);
  };

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return {
          screen: self.screen === 'summary' ? 'gameover' : self.screen,
          score: self.score,
          nightIndex: self.nightIndex,
          totalNights: OBSERVATION_NIGHTS.length,
          dustSolved: self.dustSolved,
          lockPercent: self.lockPercent,
          tutorialActive: self.tutorialActive,
          bandView: self.bandView,
          badges: [...self.runEarnedBadges],
          lives: 1,
          player: { ...self.playerParams },
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(stepDt);
        }
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
        self.lastTs = performance.now();
      },
      setSliders(freq: number, opacity: number, irRatio: number) {
        self.playerParams = { pulsationFreq: freq, dustOpacity: opacity, irToVisRatio: irRatio };
        self.elSliderFreq.value = String(freq);
        self.elSliderOpacity.value = String(opacity);
        self.elSliderIr.value = String(irRatio);
        self.syncSliderLabels();
        self.stepSimulation(0.016);
      },
      submitDiagnosis(diag: EventDiagnosis) {
        self.handleDiagnosis(diag);
      },
      skipTutorial() {
        self.endTutorial(false);
      },
    };
  }
}

async function boot(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Proceed even if font API is unavailable
  }
  new BetelgeuseObservatoryGame();
}

boot();
