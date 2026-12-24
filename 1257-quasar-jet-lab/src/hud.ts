import { CONCEPT_POPUPS, GLOSSARY_ENTRIES, MISSIONS, RANKS, TUTORIAL_STEPS } from './content';
import type { LabAudio } from './audio';
import type { AGNSimulation } from './simulation';
import type { ConceptId, SimState, ViewingMode } from './types';

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing DOM element #${id}`);
  return el as T;
}

export class LabHUD {
  private sim: AGNSimulation;
  private audio: LabAudio;
  private onSaveTrigger: () => void;

  // DOM Elements
  private hudRoot = byId<HTMLDivElement>('hud-root');
  private titleOverlay = byId<HTMLDivElement>('title-overlay');
  private btnStart = byId<HTMLButtonElement>('btn-start');
  private btnTitleGlossary = byId<HTMLButtonElement>('btn-title-glossary');
  private toastBanner = byId<HTMLDivElement>('toast-banner');

  private hudRank = byId<HTMLSpanElement>('hud-rank');
  private hudScore = byId<HTMLSpanElement>('hud-score');
  private hudMissionText = byId<HTMLSpanElement>('hud-mission-text');
  private hudModeBadge = byId<HTMLSpanElement>('hud-mode-badge');

  private hudEddVal = byId<HTMLElement>('hud-edd-val');
  private hudEddBar = byId<HTMLDivElement>('hud-edd-bar');
  private hudAlignVal = byId<HTMLElement>('hud-align-val');
  private hudAlignBar = byId<HTMLDivElement>('hud-align-bar');
  private hudFeedbackVal = byId<HTMLElement>('hud-feedback-val');
  private hudFeedbackBar = byId<HTMLDivElement>('hud-feedback-bar');
  private hudEffVal = byId<HTMLElement>('hud-eff-val');

  private hazardBanner = byId<HTMLDivElement>('hud-hazard-banner');
  private hazardTitle = byId<HTMLDivElement>('hud-hazard-title');
  private hazardDesc = byId<HTMLDivElement>('hud-hazard-desc');

  private wizardCard = byId<HTMLDivElement>('hud-wizard-card');
  private wizardStepLabel = byId<HTMLSpanElement>('wizard-step-label');
  private wizardTitle = byId<HTMLDivElement>('wizard-title');
  private wizardBody = byId<HTMLDivElement>('wizard-body');
  private btnSkipWizard = byId<HTMLButtonElement>('btn-skip-wizard');

  private hudAngleDeg = byId<HTMLSpanElement>('hud-angle-deg');
  private angleButtons: Record<ViewingMode, HTMLButtonElement> = {
    blazar: byId<HTMLButtonElement>('btn-angle-blazar'),
    quasar: byId<HTMLButtonElement>('btn-angle-quasar'),
    seyfert: byId<HTMLButtonElement>('btn-angle-seyfert'),
  };

  private sliderInflow = byId<HTMLInputElement>('slider-inflow');
  private sliderTwist = byId<HTMLInputElement>('slider-twist');
  private hudInflowVal = byId<HTMLSpanElement>('hud-inflow-val');
  private hudTwistVal = byId<HTMLSpanElement>('hud-twist-val');
  private btnLaunchJet = byId<HTMLButtonElement>('btn-launch-jet');
  private hudChargeSub = byId<HTMLSpanElement>('hud-charge-sub');

  private btnGlossary = byId<HTMLButtonElement>('btn-glossary');
  private btnWizard = byId<HTMLButtonElement>('btn-wizard');
  private btnMute = byId<HTMLButtonElement>('btn-mute');

  private conceptModal = byId<HTMLDivElement>('concept-modal');
  private conceptEyebrow = byId<HTMLDivElement>('concept-eyebrow');
  private conceptTitle = byId<HTMLHeadingElement>('concept-title');
  private conceptBody = byId<HTMLParagraphElement>('concept-body');
  private conceptWhy = byId<HTMLDivElement>('concept-why');
  private conceptTool = byId<HTMLDivElement>('concept-tool');
  private chkMutePopups = byId<HTMLInputElement>('chk-mute-popups');

  private glossaryModal = byId<HTMLDivElement>('glossary-modal');
  private glossaryGrid = byId<HTMLDivElement>('glossary-grid');

  private toastTimeout: number | null = null;
  private isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;

  constructor(sim: AGNSimulation, audio: LabAudio, onSaveTrigger: () => void) {
    this.sim = sim;
    this.audio = audio;
    this.onSaveTrigger = onSaveTrigger;

    this.populateGlossary();
    this.updatePointerHints();
    this.bindEvents();
    this.bindSimEvents();
    this.syncMuteLabel();
  }

  public markSceneReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'BEGIN SIMULATION';
  }

  public showGameplayHUD(): void {
    this.titleOverlay.classList.add('hidden');
    this.hudRoot.classList.remove('hidden');
    this.sync(this.sim.state);
  }

  public showToast(message: string): void {
    this.toastBanner.textContent = message;
    this.toastBanner.classList.add('visible');
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
    }
    this.toastTimeout = window.setTimeout(() => {
      this.toastBanner.classList.remove('visible');
      this.toastTimeout = null;
    }, 3000);
  }

  public showConceptPopup(id: ConceptId): void {
    const def = CONCEPT_POPUPS[id];
    if (!def) return;
    this.conceptEyebrow.textContent = def.eyebrow;
    this.conceptTitle.textContent = def.title;
    this.conceptBody.textContent = def.body;
    this.conceptWhy.textContent = def.whyItMatters;
    this.conceptTool.textContent = def.realWorldTool;
    this.chkMutePopups.checked = !this.sim.state.autoPopupsEnabled;
    this.hudRoot.classList.add('hidden');
    this.conceptModal.classList.remove('hidden');
    this.sim.setPaused(true);
  }

  public toggleGlossary(forceOpen?: boolean): void {
    const isHidden = this.glossaryModal.classList.contains('hidden');
    const shouldOpen = forceOpen ?? isHidden;
    if (shouldOpen) {
      this.hudRoot.classList.add('hidden');
      this.glossaryModal.classList.remove('hidden');
      this.sim.setPaused(true);
    } else {
      this.glossaryModal.classList.add('hidden');
      if (this.conceptModal.classList.contains('hidden')) {
        if (this.sim.state.screen === 'playing') {
          this.hudRoot.classList.remove('hidden');
        }
        this.sim.setPaused(false);
      }
    }
  }

  public dismissModals(): void {
    this.conceptModal.classList.add('hidden');
    this.glossaryModal.classList.add('hidden');
    if (this.sim.state.screen === 'playing') {
      this.hudRoot.classList.remove('hidden');
    }
    this.sim.setPaused(false);
  }

  private updatePointerHints(): void {
    const hintInflow = document.getElementById('hint-inflow');
    const hintTwist = document.getElementById('hint-twist');
    if (this.isCoarsePointer) {
      if (hintInflow) hintInflow.textContent = '(Slide / Tap)';
      if (hintTwist) hintTwist.textContent = '(Slide / Tap)';
    }
  }

  private populateGlossary(): void {
    this.glossaryGrid.innerHTML = '';
    for (const entry of GLOSSARY_ENTRIES) {
      const card = document.createElement('div');
      card.className = 'glossary-item';
      card.innerHTML = `
        <div class="glossary-term">${entry.term}</div>
        <div class="glossary-def">${entry.definition}</div>
        <div class="glossary-tool">Telescope Tool: ${entry.realTool}</div>
      `;
      this.glossaryGrid.appendChild(card);
    }
  }

  private bindEvents(): void {
    const startAction = () => {
      if (this.btnStart.disabled) return;
      this.sim.startGame(false);
      this.showGameplayHUD();
      void this.audio.unlockAndStart().then(() => {
        this.audio.playClick(1.1);
      });
    };

    this.btnStart.addEventListener('click', startAction);

    // Allow tapping title overlay background to start on touch devices
    this.titleOverlay.addEventListener('click', (e) => {
      if (e.target === this.titleOverlay) {
        void startAction();
      }
    });

    this.btnTitleGlossary.addEventListener('click', async () => {
      await this.audio.unlockAndStart();
      this.audio.playClick();
      this.toggleGlossary(true);
    });

    // Sliders & Nudge buttons
    this.sliderInflow.addEventListener('input', () => {
      void this.audio.unlockAndStart();
      this.sim.setGasInflow(Number(this.sliderInflow.value));
    });

    this.sliderTwist.addEventListener('input', () => {
      void this.audio.unlockAndStart();
      this.sim.setMagneticTwist(Number(this.sliderTwist.value));
    });

    byId<HTMLButtonElement>('btn-inflow-down').addEventListener('click', () => {
      this.audio.playClick(0.9);
      this.sim.setGasInflow(this.sim.state.gasInflow - 6);
    });
    byId<HTMLButtonElement>('btn-inflow-up').addEventListener('click', () => {
      this.audio.playClick(1.1);
      this.sim.setGasInflow(this.sim.state.gasInflow + 6);
    });
    byId<HTMLButtonElement>('btn-twist-down').addEventListener('click', () => {
      this.audio.playClick(0.9);
      this.sim.setMagneticTwist(this.sim.state.magneticTwist - 6);
    });
    byId<HTMLButtonElement>('btn-twist-up').addEventListener('click', () => {
      this.audio.playClick(1.1);
      this.sim.setMagneticTwist(this.sim.state.magneticTwist + 6);
    });

    // Launch Jet button
    this.btnLaunchJet.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      if (!this.sim.launchJet()) {
        this.audio.playClick(0.75);
        this.showToast('Balance inflow & magnetic twist until Jet Charge reaches 75%+');
      }
    });

    // Viewing Angle Buttons
    (['blazar', 'quasar', 'seyfert'] as ViewingMode[]).forEach((mode) => {
      this.angleButtons[mode].addEventListener('click', () => {
        void this.audio.unlockAndStart();
        this.sim.setViewingMode(mode);
      });
    });

    // Top Action Buttons
    this.btnGlossary.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      this.audio.playClick();
      this.toggleGlossary();
    });

    this.btnWizard.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      this.audio.playClick(1.08);
      this.sim.restartWizard();
      this.showToast('Calibration Wizard restarted!');
    });

    this.btnSkipWizard.addEventListener('click', () => {
      this.audio.playClick(0.9);
      this.sim.skipWizard();
      this.onSaveTrigger();
    });

    this.btnMute.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      this.audio.toggleMute();
      this.syncMuteLabel();
      this.onSaveTrigger();
    });

    // Concept Modal
    const closeConcept = () => {
      this.audio.playClick();
      this.sim.setAutoPopups(!this.chkMutePopups.checked);
      this.conceptModal.classList.add('hidden');
      if (this.glossaryModal.classList.contains('hidden')) {
        if (this.sim.state.screen === 'playing') {
          this.hudRoot.classList.remove('hidden');
        }
        this.sim.setPaused(false);
      }
      this.onSaveTrigger();
    };
    byId<HTMLButtonElement>('btn-concept-close').addEventListener('click', closeConcept);
    byId<HTMLButtonElement>('btn-concept-ok').addEventListener('click', closeConcept);

    // Glossary Modal
    const closeGlossary = () => {
      this.audio.playClick();
      this.toggleGlossary(false);
    };
    byId<HTMLButtonElement>('btn-glossary-close').addEventListener('click', closeGlossary);
    byId<HTMLButtonElement>('btn-glossary-ok').addEventListener('click', closeGlossary);
  }

  private bindSimEvents(): void {
    this.sim.on('jet_launch', () => {
      this.audio.playJetLaunch();
      navigator.vibrate?.(22);
      this.showToast('RELATIVISTIC JET LAUNCHED! +Discovery Points');
      this.onSaveTrigger();
    });

    this.sim.on('galaxy_feedback', (count) => {
      this.audio.playFeedbackChime();
      this.showToast(`GALAXY FEEDBACK #${count}! Star formation stabilized (+180 PTS)`);
      this.onSaveTrigger();
    });

    this.sim.on('hazard_start', (hazard) => {
      this.audio.playWarning(hazard);
      navigator.vibrate?.([20, 40, 20]);
    });

    this.sim.on('hazard_clear', () => {
      this.audio.playFeedbackChime();
      this.showToast('Accretion & Magnetic Field Stabilized!');
    });

    this.sim.on('angle_change', (mode, angleDeg) => {
      this.audio.playAngleSwitch(angleDeg);
      const label = mode === 'blazar' ? 'Blazar (Head-On Jet)' : mode === 'seyfert' ? 'Seyfert (Dusty Torus)' : 'Quasar (Angled View)';
      this.showToast(`Viewing Angle: ${label}`);
    });

    this.sim.on('mission_complete', (title, reward) => {
      this.audio.playFeedbackChime();
      this.showToast(`LAB GOAL COMPLETE: ${title} (+${reward} PTS)`);
      this.onSaveTrigger();
    });

    this.sim.on('concept_discovered', (id) => {
      this.showConceptPopup(id);
      this.onSaveTrigger();
    });

    this.sim.on('tutorial_done', () => {
      this.audio.playFeedbackChime();
      this.showToast('Calibration Complete! You are ready for deep-space AGN research!');
      this.onSaveTrigger();
    });
  }

  private syncMuteLabel(): void {
    const muted = this.audio.isMuted();
    this.btnMute.textContent = muted ? 'Audio: OFF' : 'Audio: ON';
    this.btnMute.classList.toggle('active', !muted);
  }

  public sync(s: SimState): void {
    if (s.screen !== 'playing') return;

    // Score & Rank
    this.hudRank.textContent = RANKS[s.rankIndex]?.name ?? RANKS[0].name;
    this.hudScore.textContent = String(s.score);

    // Active Mission
    const activeMission = MISSIONS[s.activeMissionIndex];
    this.hudMissionText.textContent = activeMission
      ? `${activeMission.title}: ${activeMission.description}`
      : 'All lab goals complete! Free cosmic research mode.';

    // Mode Badge & Angle
    this.hudModeBadge.textContent = s.viewingMode.toUpperCase();
    this.hudAngleDeg.textContent = `${Math.round(s.viewingAngle)}°`;
    (['blazar', 'quasar', 'seyfert'] as ViewingMode[]).forEach((m) => {
      this.angleButtons[m].classList.toggle('active', s.viewingMode === m);
    });

    // Telemetry Meters
    const lumRounded = Math.round(s.luminosityPct);
    this.hudEddVal.textContent = `${lumRounded}%`;
    // 100% Eddington sits at 72% width on bar (max ~139%)
    const eddWidth = Math.min(100, (s.luminosityPct / 139) * 100);
    this.hudEddBar.style.width = `${eddWidth.toFixed(1)}%`;
    this.hudEddBar.classList.toggle('danger', s.luminosityPct > 100);
    this.hudEddBar.classList.toggle('gold', s.luminosityPct <= 100);

    const alignRounded = Math.round(s.jetAlignment);
    this.hudAlignVal.textContent = `${alignRounded}%`;
    this.hudAlignBar.style.width = `${alignRounded}%`;

    const fbRounded = Math.round(s.feedbackProgress);
    this.hudFeedbackVal.textContent = `${fbRounded}% (${s.galaxyFeedbackCount}×)`;
    this.hudFeedbackBar.style.width = `${fbRounded}%`;

    this.hudEffVal.textContent = `${s.massConversionPct.toFixed(1)}%`;

    // Sliders (avoid fighting user drag)
    if (document.activeElement !== this.sliderInflow) {
      this.sliderInflow.value = String(s.gasInflow);
    }
    if (document.activeElement !== this.sliderTwist) {
      this.sliderTwist.value = String(s.magneticTwist);
    }
    this.hudInflowVal.textContent = `${s.gasInflow}%`;
    this.hudTwistVal.textContent = `${s.magneticTwist}%`;

    // Launch Button
    const chargeRounded = Math.round(s.jetCharge);
    const canLaunch = s.jetCharge >= 75 && s.hazard === 'none' && s.jetActiveTimer <= 0;
    this.btnLaunchJet.classList.toggle('ready', canLaunch);
    if (s.jetActiveTimer > 0) {
      this.hudChargeSub.textContent = 'JET BLASTING!';
    } else if (canLaunch) {
      this.hudChargeSub.textContent = `READY (${chargeRounded}%)`;
    } else {
      this.hudChargeSub.textContent = `CHARGE ${chargeRounded}%`;
    }

    // Hazard Banner
    if (s.hazard === 'radiation_spike') {
      this.hazardBanner.classList.remove('hidden', 'shear');
      this.hazardTitle.textContent = 'HAZARD: RADIATION PRESSURE SPIKE!';
      this.hazardDesc.textContent = 'Luminosity exceeded 100% Eddington—fuel is blowing away! Lower Gas Inflow below 75%.';
    } else if (s.hazard === 'magnetic_shear') {
      this.hazardBanner.classList.remove('hidden');
      this.hazardBanner.classList.add('shear');
      this.hazardTitle.textContent = 'HAZARD: MAGNETIC SHEAR INSTABILITY!';
      this.hazardDesc.textContent = 'Magnetic lines are over-twisted! Ease Magnetic Twist back toward 60–75% to align jets.';
    } else {
      this.hazardBanner.classList.add('hidden');
    }

    // Calibration Wizard
    if (s.tutorialActive && s.tutorialStep < TUTORIAL_STEPS.length) {
      const step = TUTORIAL_STEPS[s.tutorialStep];
      this.wizardCard.classList.remove('hidden');
      this.wizardStepLabel.textContent = `CALIBRATION WIZARD • STEP ${s.tutorialStep + 1} / ${TUTORIAL_STEPS.length}`;
      this.wizardTitle.textContent = step.title;
      this.wizardBody.textContent = step.body;
    } else {
      this.wizardCard.classList.add('hidden');
    }
  }
}
