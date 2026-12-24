import { SoundEngine } from '../audio/soundEngine';
import {
  computeModelFitPercent,
  CONCEPT_NOTES,
  GLOSSARY_ENTRIES,
  OBSERVATORY_CASES,
  STAR_TYPES,
  TUTORIAL_STEPS,
} from '../data/cases';
import { ObservatoryRenderer } from '../render/observatoryRenderer';
import { TdeSimulation } from '../sim/tdeSimulation';
import { ConceptId, SaveData, SimPhase, StarTypeId } from '../types';

export interface HudHooks {
  onStartGame: () => void;
  onSaveRequested: () => void;
}

export class HudController {
  private sim: TdeSimulation;
  private renderer: ObservatoryRenderer;
  private sound: SoundEngine;
  private saveData: SaveData;
  private hooks: HudHooks;

  public screen: 'title' | 'playing' | 'gameover' = 'title';
  public estimatedMass = 6.0;
  public currentFitPercent = 0;
  public tutorialStep = 0;
  public activeMobileTab: 'controls' | 'analysis' = 'controls';

  private conceptQueue: ConceptId[] = [];
  private activeConcept: ConceptId | null = null;
  private toastTimer = 0;
  private isDraggingOrbit = false;

  // Cached DOM references
  private elTitleOverlay: HTMLElement;
  private elHud: HTMLElement;
  private elBtnStart: HTMLButtonElement;
  private elBtnCaseCycle: HTMLButtonElement;
  private elCaseNum: HTMLElement;
  private elCaseName: HTMLElement;
  private elSolvedCount: HTMLElement;
  private elCaseMenu: HTMLElement;
  private elBtnGlossary: HTMLButtonElement;
  private elBtnMute: HTMLButtonElement;
  private elMuteIcon: HTMLElement;
  private elMuteLabel: HTMLElement;
  private elTutorialBanner: HTMLElement;
  private elTutorialBadge: HTMLElement;
  private elTutorialText: HTMLElement;
  private elBtnTutorialSkip: HTMLButtonElement;
  private elEventToast: HTMLElement;

  private elTabControls: HTMLButtonElement;
  private elTabAnalysis: HTMLButtonElement;
  private elTabAnalysisDot: HTMLElement;
  private elPanelControls: HTMLElement;
  private elPanelAnalysis: HTMLElement;

  private elSimTime: HTMLElement;
  private elStarReadout: HTMLElement;
  private elStarButtons: NodeListOf<HTMLButtonElement>;
  private elSliderApproach: HTMLInputElement;
  private elApproachReadout: HTMLElement;
  private elApproachHint: HTMLElement;
  private elBtnLaunch: HTMLButtonElement;
  private elBtnReset: HTMLButtonElement;
  private elWarpButtons: NodeListOf<HTMLButtonElement>;

  private elFlareBadge: HTMLElement;
  private elMetricPeak: HTMLElement;
  private elMetricFit: HTMLElement;
  private elSliderMass: HTMLInputElement;
  private elMassReadout: HTMLElement;
  private elEstimatorTip: HTMLElement;
  private elBtnSubmitMass: HTMLButtonElement;

  private elConceptModal: HTMLElement;
  private elConceptTitle: HTMLElement;
  private elConceptBody: HTMLElement;
  private elBtnConceptOk: HTMLButtonElement;

  private elVictoryModal: HTMLElement;
  private elVictoryTitle: HTMLElement;
  private elVictoryEst: HTMLElement;
  private elVictoryTrue: HTMLElement;
  private elVictoryAcc: HTMLElement;
  private elVictorySummary: HTMLElement;
  private elBtnVictoryStay: HTMLButtonElement;
  private elBtnVictoryNext: HTMLButtonElement;

  private elGlossaryModal: HTMLElement;
  private elGlossaryList: HTMLElement;
  private elBtnGlossaryClose: HTMLButtonElement;

  constructor(
    sim: TdeSimulation,
    renderer: ObservatoryRenderer,
    sound: SoundEngine,
    saveData: SaveData,
    hooks: HudHooks
  ) {
    this.sim = sim;
    this.renderer = renderer;
    this.sound = sound;
    this.saveData = saveData;
    this.hooks = hooks;

    this.elTitleOverlay = this.mustGet('title-overlay');
    this.elHud = this.mustGet('hud');
    this.elBtnStart = this.mustGet('btn-start') as HTMLButtonElement;
    this.elBtnCaseCycle = this.mustGet('btn-case-cycle') as HTMLButtonElement;
    this.elCaseNum = this.mustGet('hud-case-num');
    this.elCaseName = this.mustGet('hud-case-name');
    this.elSolvedCount = this.mustGet('hud-solved-count');
    this.elCaseMenu = this.mustGet('case-menu');
    this.elBtnGlossary = this.mustGet('btn-glossary') as HTMLButtonElement;
    this.elBtnMute = this.mustGet('btn-mute') as HTMLButtonElement;
    this.elMuteIcon = this.mustGet('mute-icon');
    this.elMuteLabel = this.mustGet('mute-label');
    this.elTutorialBanner = this.mustGet('tutorial-banner');
    this.elTutorialBadge = this.mustGet('tutorial-step-badge');
    this.elTutorialText = this.mustGet('tutorial-text');
    this.elBtnTutorialSkip = this.mustGet('btn-tutorial-skip') as HTMLButtonElement;
    this.elEventToast = this.mustGet('event-toast');

    this.elTabControls = this.mustGet('tab-controls') as HTMLButtonElement;
    this.elTabAnalysis = this.mustGet('tab-analysis') as HTMLButtonElement;
    this.elTabAnalysisDot = this.mustGet('tab-analysis-dot');
    this.elPanelControls = this.mustGet('panel-controls');
    this.elPanelAnalysis = this.mustGet('panel-analysis');

    this.elSimTime = this.mustGet('hud-sim-time');
    this.elStarReadout = this.mustGet('star-stats-readout');
    this.elStarButtons = document.querySelectorAll('#star-type-group .star-btn');
    this.elSliderApproach = this.mustGet('slider-approach') as HTMLInputElement;
    this.elApproachReadout = this.mustGet('approach-readout');
    this.elApproachHint = this.mustGet('approach-zone-hint');
    this.elBtnLaunch = this.mustGet('btn-launch') as HTMLButtonElement;
    this.elBtnReset = this.mustGet('btn-reset') as HTMLButtonElement;
    this.elWarpButtons = document.querySelectorAll('.warp-btn');

    this.elFlareBadge = this.mustGet('flare-status-badge');
    this.elMetricPeak = this.mustGet('metric-peak');
    this.elMetricFit = this.mustGet('metric-fit');
    this.elSliderMass = this.mustGet('slider-mass') as HTMLInputElement;
    this.elMassReadout = this.mustGet('mass-estimate-readout');
    this.elEstimatorTip = this.mustGet('estimator-tip');
    this.elBtnSubmitMass = this.mustGet('btn-submit-mass') as HTMLButtonElement;

    this.elConceptModal = this.mustGet('concept-modal');
    this.elConceptTitle = this.mustGet('concept-title');
    this.elConceptBody = this.mustGet('concept-body');
    this.elBtnConceptOk = this.mustGet('btn-concept-ok') as HTMLButtonElement;

    this.elVictoryModal = this.mustGet('victory-modal');
    this.elVictoryTitle = this.mustGet('victory-title');
    this.elVictoryEst = this.mustGet('victory-est');
    this.elVictoryTrue = this.mustGet('victory-true');
    this.elVictoryAcc = this.mustGet('victory-acc');
    this.elVictorySummary = this.mustGet('victory-summary');
    this.elBtnVictoryStay = this.mustGet('btn-victory-stay') as HTMLButtonElement;
    this.elBtnVictoryNext = this.mustGet('btn-victory-next') as HTMLButtonElement;

    this.elGlossaryModal = this.mustGet('glossary-modal');
    this.elGlossaryList = this.mustGet('glossary-list');
    this.elBtnGlossaryClose = this.mustGet('btn-glossary-close') as HTMLButtonElement;

    this.populateGlossary();
    this.bindEvents();
    this.updateMuteUi();
    this.updateMobileTabUi();
  }

  private mustGet(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing HUD element #${id}`);
    return el;
  }

  private populateGlossary(): void {
    this.elGlossaryList.innerHTML = '';
    for (const entry of GLOSSARY_ENTRIES) {
      const item = document.createElement('div');
      item.className = 'glossary-item';

      const term = document.createElement('div');
      term.className = 'glossary-term';
      term.textContent = entry.term;

      const def = document.createElement('div');
      def.className = 'glossary-def';
      def.textContent = entry.definition;

      item.appendChild(term);
      item.appendChild(def);
      this.elGlossaryList.appendChild(item);
    }
  }

  private bindEvents(): void {
    // Start button (and tapping title backdrop)
    this.elBtnStart.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.playClick();
      this.enterObservatory();
    });

    // Case selector menu
    this.elBtnCaseCycle.addEventListener('click', (e) => {
      e.stopPropagation();
      this.sound.playClick();
      this.rebuildCaseMenu();
      this.elCaseMenu.classList.toggle('hidden');
    });

    document.addEventListener('click', () => {
      this.elCaseMenu.classList.add('hidden');
    });

    // Glossary
    this.elBtnGlossary.addEventListener('click', () => {
      this.sound.playClick();
      this.elGlossaryModal.classList.remove('hidden');
    });
    this.elBtnGlossaryClose.addEventListener('click', () => {
      this.sound.playClick();
      this.elGlossaryModal.classList.add('hidden');
    });
    this.elGlossaryModal.addEventListener('click', (e) => {
      if (e.target === this.elGlossaryModal) {
        this.elGlossaryModal.classList.add('hidden');
      }
    });

    // Mute
    this.elBtnMute.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.toggleMute();
      this.updateMuteUi();
    });

    // Tutorial Skip
    this.elBtnTutorialSkip.addEventListener('click', () => {
      this.sound.playClick();
      this.saveData.tutorialDone = true;
      this.elTutorialBanner.classList.add('hidden');
      this.hooks.onSaveRequested();
    });

    // Mobile Tabs
    this.elTabControls.addEventListener('click', () => {
      this.sound.playClick();
      this.activeMobileTab = 'controls';
      this.updateMobileTabUi();
    });
    this.elTabAnalysis.addEventListener('click', () => {
      this.sound.playClick();
      this.activeMobileTab = 'analysis';
      this.elTabAnalysisDot.classList.add('hidden');
      this.updateMobileTabUi();
    });

    // Star Type Selector
    this.elStarButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const starId = btn.dataset.star as StarTypeId;
        if (!starId || !STAR_TYPES[starId]) return;
        this.sound.playClick();
        this.sim.setStarType(starId);
        this.syncControlsFromSim();
      });
    });

    // Approach Slider
    this.elSliderApproach.addEventListener('input', () => {
      const val = parseFloat(this.elSliderApproach.value);
      this.sim.setApproachRatio(val);
      this.syncApproachReadout();
      this.checkTutorialProgress();
    });

    // Launch & Reset
    this.elBtnLaunch.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.playLaunch();
      this.sim.launch();
      this.syncControlsFromSim();
      this.checkTutorialProgress();
    });

    this.elBtnReset.addEventListener('click', () => {
      this.sound.playClick();
      this.sim.resetRun();
      this.syncControlsFromSim();
    });

    // Time Warp buttons
    this.elWarpButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const warp = parseFloat(btn.dataset.warp || '1');
        this.sound.playClick();
        this.sim.timeWarp = warp;
        this.syncWarpButtons();
      });
    });

    // Mass Estimator Slider
    this.elSliderMass.addEventListener('input', () => {
      this.estimatedMass = parseFloat(this.elSliderMass.value);
      this.syncEstimatorReadout();
    });

    // Submit Mass Estimate
    this.elBtnSubmitMass.addEventListener('click', () => {
      this.handleMassSubmission();
    });

    // Concept Note Dismiss
    this.elBtnConceptOk.addEventListener('click', () => {
      this.sound.playClick();
      this.dismissConceptCard();
    });

    // Victory Modal buttons
    this.elBtnVictoryStay.addEventListener('click', () => {
      this.sound.playClick();
      this.elVictoryModal.classList.add('hidden');
    });
    this.elBtnVictoryNext.addEventListener('click', () => {
      this.sound.playClick();
      this.elVictoryModal.classList.add('hidden');
      const nextIdx = (this.sim.currentCase.index + 1) % OBSERVATORY_CASES.length;
      this.selectCase(nextIdx);
    });

    // Direct canvas drag to adjust Closest Approach Rp
    const canvas = document.getElementById('sim-canvas') as HTMLCanvasElement;
    const handlePointerAdjust = (clientX: number, clientY: number) => {
      if (this.screen !== 'playing' || this.sim.phase !== 'ready') return;
      const rect = canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const worldDist = this.renderer.screenToWorldDist(sx, sy);
      const ratio = worldDist / Math.max(0.1, this.sim.rt);
      this.sim.setApproachRatio(ratio);
      this.elSliderApproach.value = this.sim.approachRatio.toFixed(2);
      this.syncApproachReadout();
      this.checkTutorialProgress();
    };

    canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing' || this.sim.phase !== 'ready') return;
      this.sound.unlockAndStartBgm();
      this.isDraggingOrbit = true;
      handlePointerAdjust(e.clientX, e.clientY);
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.isDraggingOrbit) return;
      handlePointerAdjust(e.clientX, e.clientY);
    });
    window.addEventListener('pointerup', () => {
      this.isDraggingOrbit = false;
    });
  }

  public enterObservatory(): void {
    if (this.screen === 'playing') return;
    this.screen = 'playing';
    this.elTitleOverlay.classList.add('hidden');
    this.elHud.classList.remove('hidden');

    // Load saved case cleanly
    const startIdx = Math.max(0, Math.min(OBSERVATORY_CASES.length - 1, this.saveData.currentCaseIndex));
    this.selectCase(startIdx, true);
    this.hooks.onStartGame();
  }

  public selectCase(index: number, silent = false): void {
    this.sim.loadCase(index);
    this.sim.timeWarp = 1;
    this.saveData.currentCaseIndex = this.sim.currentCase.index;
    this.estimatedMass = 12.0; // neutral starting guess
    this.elSliderMass.value = this.estimatedMass.toFixed(1);
    this.elCaseMenu.classList.add('hidden');
    this.syncControlsFromSim();
    this.syncHeaderFromSim();
    this.syncEstimatorReadout();
    this.updateTutorialBanner();

    if (!silent) {
      this.showToast(`Case ${this.sim.currentCase.index + 1}: ${this.sim.currentCase.title} (${this.sim.currentCase.galaxyName})`);
      this.hooks.onSaveRequested();
    }

    // Trigger Tidal Radius concept note when tutorial is not already explaining it
    if (this.saveData.tutorialDone && !this.saveData.seenConcepts.includes('tidal_radius')) {
      this.triggerConcept('tidal_radius');
    }
  }

  private rebuildCaseMenu(): void {
    this.elCaseMenu.innerHTML = '';
    for (const c of OBSERVATORY_CASES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `case-option${c.index === this.sim.currentCase.index ? ' active' : ''}`;

      const left = document.createElement('div');
      const name = document.createElement('div');
      name.className = 'case-opt-name';
      name.textContent = `${c.index + 1}. ${c.title}`;
      const sub = document.createElement('div');
      sub.className = 'case-opt-sub';
      sub.textContent = c.galaxyName;
      left.appendChild(name);
      left.appendChild(sub);
      btn.appendChild(left);

      if (this.saveData.solvedCaseIds.includes(c.id)) {
        const badge = document.createElement('span');
        badge.className = 'case-opt-badge';
        badge.textContent = `${c.trueMassMillionSolar.toFixed(1)}M M☉`;
        btn.appendChild(badge);
      }

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.sound.playClick();
        this.selectCase(c.index);
      });

      this.elCaseMenu.appendChild(btn);
    }
  }

  public onPhaseChange(phase: SimPhase): void {
    if (this.screen !== 'playing') return;

    if (phase === 'shredding') {
      this.sound.playShred();
    } else if (phase === 'flaring') {
      this.sound.playFlare();
      if (this.activeMobileTab === 'controls') {
        this.elTabAnalysisDot.classList.remove('hidden');
      }
    } else if (phase === 'slingshot') {
      this.sound.playSlingshot();
    } else if (phase === 'swallowed') {
      this.sound.playSwallow();
    }

    this.syncControlsFromSim();
    this.checkTutorialProgress();
  }

  public triggerConcept(conceptId: ConceptId): void {
    if (this.screen !== 'playing') return;
    if (this.saveData.seenConcepts.includes(conceptId)) return;
    if (this.activeConcept === conceptId || this.conceptQueue.includes(conceptId)) return;

    this.saveData.seenConcepts.push(conceptId);
    this.hooks.onSaveRequested();

    if (!this.activeConcept) {
      this.showConceptCard(conceptId);
    } else {
      this.conceptQueue.push(conceptId);
    }
  }

  private showConceptCard(conceptId: ConceptId): void {
    const note = CONCEPT_NOTES[conceptId];
    if (!note) return;
    this.activeConcept = conceptId;
    this.elConceptTitle.textContent = note.title;
    this.elConceptBody.textContent = note.body;
    this.elConceptModal.classList.remove('hidden');
  }

  private dismissConceptCard(): void {
    this.elConceptModal.classList.add('hidden');
    this.activeConcept = null;
    if (this.conceptQueue.length > 0) {
      const next = this.conceptQueue.shift()!;
      this.showConceptCard(next);
    }
  }

  public showToast(message: string): void {
    if (this.screen !== 'playing') return;
    this.elEventToast.textContent = message;
    this.elEventToast.classList.remove('hidden');
    this.toastTimer = 4.6;
  }

  public syncHeaderFromSim(): void {
    const c = this.sim.currentCase;
    this.elCaseNum.textContent = `CASE ${c.index + 1}/${OBSERVATORY_CASES.length}`;
    this.elCaseName.textContent = c.title;
    this.elSolvedCount.textContent = `${this.saveData.solvedCaseIds.length} / ${OBSERVATORY_CASES.length}`;
  }

  public syncControlsFromSim(): void {
    const star = this.sim.star;
    this.elStarReadout.textContent = `${star.massSolar.toFixed(1)} M☉ • ${star.radiusSolar.toFixed(1)} R☉`;

    this.elStarButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.star === this.sim.starTypeId);
    });

    this.elSliderApproach.value = this.sim.approachRatio.toFixed(2);
    this.elSliderApproach.disabled = this.sim.phase !== 'ready';
    this.elBtnLaunch.disabled = this.sim.phase !== 'ready';
    this.elBtnLaunch.textContent = this.sim.phase === 'ready' ? 'LAUNCH STAR' : 'IN PROGRESS';

    this.syncApproachReadout();
    this.syncWarpButtons();
    this.syncFlareBadge();
  }

  private syncApproachReadout(): void {
    this.elApproachReadout.innerHTML = `${this.sim.approachRatio.toFixed(2)} R<sub>t</sub>`;
    const outcome = this.sim.getPredictedOutcome();
    this.elApproachHint.className = 'approach-zone-hint';
    if (outcome === 'swallow') {
      this.elApproachHint.classList.add('zone-swallow');
      this.elApproachHint.textContent = 'Inside Event Horizon — Swallowed Whole (No Flare!)';
    } else if (outcome === 'tear') {
      this.elApproachHint.classList.add('zone-tear');
      this.elApproachHint.textContent = 'Inside Tidal Radius — Star Will Shred & Flare!';
    } else {
      this.elApproachHint.classList.add('zone-safe');
      this.elApproachHint.textContent = 'Safe Slingshot — Outside Tidal Radius';
    }
  }

  private syncWarpButtons(): void {
    this.elWarpButtons.forEach((btn) => {
      const w = parseFloat(btn.dataset.warp || '1');
      btn.classList.toggle('active', Math.abs(w - this.sim.timeWarp) < 0.01);
    });
  }

  private syncFlareBadge(): void {
    const p = this.sim.phase;
    this.elFlareBadge.className = 'panel-badge';
    if (p === 'flaring') {
      this.elFlareBadge.classList.add('flaring');
      this.elFlareBadge.textContent = 'FLARING';
    } else if (p === 'shredding') {
      this.elFlareBadge.classList.add('flaring');
      this.elFlareBadge.textContent = 'SHREDDING';
    } else if (p === 'slingshot') {
      this.elFlareBadge.classList.add('safe');
      this.elFlareBadge.textContent = 'SLINGSHOT';
    } else if (p === 'swallowed') {
      this.elFlareBadge.classList.add('swallowed');
      this.elFlareBadge.textContent = 'SWALLOWED';
    } else if (p === 'approaching') {
      this.elFlareBadge.textContent = 'APPROACHING';
    } else {
      this.elFlareBadge.textContent = 'DORMANT';
    }
  }

  public syncEstimatorReadout(): void {
    this.elMassReadout.textContent = `${this.estimatedMass.toFixed(1)}M M☉`;
    const hasEnoughData = this.sim.lightCurve.length >= 6;

    if (hasEnoughData) {
      this.currentFitPercent = computeModelFitPercent(
        this.sim.lightCurve,
        this.estimatedMass,
        this.sim.star,
        this.sim.activeBeta
      );
      this.elMetricFit.textContent = `${this.currentFitPercent}%`;
      this.elMetricPeak.textContent = `${this.sim.peakMonthObserved.toFixed(1)} mo`;
      this.elBtnSubmitMass.disabled = false;

      if (this.currentFitPercent >= 90) {
        this.elEstimatorTip.textContent = 'Strong curve match! Press Submit Mass Estimate to weigh the black hole.';
      } else {
        this.elEstimatorTip.innerHTML =
          'Slide until the dashed gold <strong>t<sup>&minus;5/3</sup></strong> model lines up with the cyan flare data.';
      }
    } else {
      this.currentFitPercent = 0;
      this.elMetricFit.textContent = '--%';
      this.elMetricPeak.textContent = '-- mo';
      this.elBtnSubmitMass.disabled = true;
      this.elEstimatorTip.innerHTML =
        'Trigger a flare, then match the dashed gold t<sup>&minus;5/3</sup> curve to the cyan data.';
    }
  }

  private handleMassSubmission(): void {
    if (this.sim.lightCurve.length < 6) return;

    const trueMass = this.sim.currentCase.trueMassMillionSolar;
    const relErr = Math.abs(this.estimatedMass - trueMass) / trueMass;
    const accuracy = Math.max(0, Math.min(100, Math.round((1 - relErr) * 100)));

    if (relErr <= 0.14 || this.currentFitPercent >= 88) {
      this.sound.playSuccess();
      const c = this.sim.currentCase;
      if (!this.saveData.solvedCaseIds.includes(c.id)) {
        this.saveData.solvedCaseIds.push(c.id);
      }
      if (!this.saveData.tutorialDone) {
        this.saveData.tutorialDone = true;
        this.elTutorialBanner.classList.add('hidden');
      }
      this.hooks.onSaveRequested();
      this.syncHeaderFromSim();

      this.elVictoryTitle.textContent = `${c.title} (${c.galaxyName})`;
      this.elVictoryEst.textContent = `${this.estimatedMass.toFixed(1)}M M☉`;
      this.elVictoryTrue.textContent = `${trueMass.toFixed(1)}M M☉`;
      this.elVictoryAcc.textContent = `${accuracy}%`;
      this.elVictorySummary.textContent = c.solvedSummary;

      const isLast = c.index === OBSERVATORY_CASES.length - 1;
      this.elBtnVictoryNext.textContent = isLast ? 'Replay Case 1' : 'Next Case';
      this.elVictoryModal.classList.remove('hidden');
    } else {
      this.sound.playError();
      const direction = this.estimatedMass < trueMass ? 'heavier (wider curve)' : 'lighter (narrower curve)';
      this.showToast(`Not quite! Fit is ${this.currentFitPercent}%. Try a ${direction} black hole mass.`);
    }
  }

  private updateTutorialBanner(): void {
    if (this.saveData.tutorialDone || this.sim.currentCase.index !== 0 || this.screen !== 'playing') {
      this.elTutorialBanner.classList.add('hidden');
      return;
    }
    this.elTutorialBanner.classList.remove('hidden');
    this.elTutorialBadge.textContent = `GUIDE ${this.tutorialStep + 1}/${TUTORIAL_STEPS.length}`;
    this.elTutorialText.textContent = TUTORIAL_STEPS[this.tutorialStep] || '';
  }

  private checkTutorialProgress(): void {
    if (this.saveData.tutorialDone || this.sim.currentCase.index !== 0) return;

    if (this.tutorialStep === 0 && this.sim.getPredictedOutcome() === 'tear') {
      this.tutorialStep = 1;
      this.updateTutorialBanner();
    } else if (this.tutorialStep <= 1 && (this.sim.phase === 'approaching' || this.sim.phase === 'shredding')) {
      this.tutorialStep = 2;
      this.updateTutorialBanner();
    } else if (this.tutorialStep <= 2 && this.sim.phase === 'flaring' && this.sim.lightCurve.length >= 6) {
      this.tutorialStep = 3;
      this.updateTutorialBanner();
    }
  }

  private updateMuteUi(): void {
    const muted = this.sound.isMuted();
    this.elMuteIcon.textContent = muted ? '✕' : '♫';
    this.elMuteLabel.textContent = muted ? 'Muted' : 'Sound On';
  }

  private updateMobileTabUi(): void {
    const isControls = this.activeMobileTab === 'controls';
    this.elTabControls.classList.toggle('active', isControls);
    this.elTabAnalysis.classList.toggle('active', !isControls);
    this.elPanelControls.classList.toggle('mobile-hidden', !isControls);
    this.elPanelAnalysis.classList.toggle('mobile-hidden', isControls);
  }

  public tick(dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.elEventToast.classList.add('hidden');
      }
    }

    if (this.screen !== 'playing') return;

    this.elSimTime.textContent = `T + ${this.sim.simMonths.toFixed(1)} mo`;
    this.syncEstimatorReadout();
    this.checkTutorialProgress();
  }
}
