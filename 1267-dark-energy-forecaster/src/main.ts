import { SoundController } from './audio';
import { CONCEPTS, MISSIONS, TUTORIAL_STEPS } from './concepts';
import { describeUniverseState, evaluateFit, getSupernovaObs, PRESET_MODELS } from './cosmology';
import { createSupernovaDataset } from './data/supernovae';
import { HubbleDiagram } from './diagram';
import {
  ConceptId,
  CosmologyParams,
  DatasetMode,
  FitMetrics,
  GameHandle,
  GameStateSnapshot,
  ScreenState,
  Supernova,
} from './types';

class DarkEnergyForecasterApp {
  private supernovae: Supernova[] = createSupernovaDataset();
  private params: CosmologyParams = { ...PRESET_MODELS.gravity.params };
  private datasetMode: DatasetMode = '1998';
  private screen: ScreenState = 'title';
  private paused = false;

  private missionStage = 1; // 1, 2, 3
  private missionCompleted = 0; // 0..3
  private testedGravity = false;
  private inspectedHighZ = false;
  private score = 0;

  private selectedId: number | null = null;
  private showGhostGravity = true;
  private showGhostLambda = false;

  private tutorialActive = false;
  private tutorialStep = 0;
  private seenConcepts = new Set<ConceptId>();

  private diagram: HubbleDiagram;
  private sound: SoundController;
  private lastMetrics: FitMetrics;
  private rafId = 0;
  private lastTime = 0;

  // Cached DOM references
  private el = {
    canvas: document.getElementById('hubble-canvas') as HTMLCanvasElement,
    titleOverlay: document.getElementById('title-overlay') as HTMLElement,
    btnStart: document.getElementById('btn-start-mission') as HTMLButtonElement,
    btnGlossary: document.getElementById('btn-glossary') as HTMLButtonElement,
    btnTutorial: document.getElementById('btn-tutorial') as HTMLButtonElement,
    btnMute: document.getElementById('btn-mute') as HTMLButtonElement,
    stageBadge: document.getElementById('mission-stage-badge') as HTMLElement,
    goalText: document.getElementById('mission-goal-text') as HTMLElement,
    btnDs1998: document.getElementById('btn-ds-1998') as HTMLButtonElement,
    btnDsDesi: document.getElementById('btn-ds-desi') as HTMLButtonElement,
    btnZoomIn: document.getElementById('btn-zoom-in') as HTMLButtonElement,
    btnZoomOut: document.getElementById('btn-zoom-out') as HTMLButtonElement,
    btnZoomReset: document.getElementById('btn-zoom-reset') as HTMLButtonElement,
    fitScoreVal: document.getElementById('fit-score-val') as HTMLElement,
    chi2Val: document.getElementById('chi2-val') as HTMLElement,
    highzResVal: document.getElementById('highz-res-val') as HTMLElement,
    verdictPill: document.getElementById('verdict-pill') as HTMLElement,
    fitMeterFill: document.getElementById('fit-meter-fill') as HTMLElement,
    universeVerdict: document.getElementById('universe-verdict') as HTMLElement,
    verdictTitle: document.getElementById('verdict-title') as HTMLElement,
    verdictDetail: document.getElementById('verdict-detail') as HTMLElement,
    hazeStatusTag: document.getElementById('haze-status-tag') as HTMLElement,
    btnCalibrateHaze: document.getElementById('btn-calibrate-haze') as HTMLButtonElement,
    btnFilterOutliers: document.getElementById('btn-filter-outliers') as HTMLButtonElement,
    presetGravity: document.getElementById('preset-gravity') as HTMLButtonElement,
    presetLambda: document.getElementById('preset-lambda') as HTMLButtonElement,
    presetDesi: document.getElementById('preset-desi') as HTMLButtonElement,
    sliderOm: document.getElementById('slider-om') as HTMLInputElement,
    sliderOl: document.getElementById('slider-ol') as HTMLInputElement,
    sliderW: document.getElementById('slider-w') as HTMLInputElement,
    valOm: document.getElementById('val-om') as HTMLElement,
    valOl: document.getElementById('val-ol') as HTMLElement,
    valW: document.getElementById('val-w') as HTMLElement,
    chkGhostGravity: document.getElementById('chk-ghost-gravity') as HTMLInputElement,
    chkGhostLambda: document.getElementById('chk-ghost-lambda') as HTMLInputElement,
    inspCountTag: document.getElementById('insp-count-tag') as HTMLElement,
    inspEmpty: document.getElementById('inspector-empty') as HTMLElement,
    inspContent: document.getElementById('inspector-content') as HTMLElement,
    inspName: document.getElementById('insp-name') as HTMLElement,
    inspMeta: document.getElementById('insp-meta') as HTMLElement,
    inspStatus: document.getElementById('insp-status') as HTMLElement,
    inspZ: document.getElementById('insp-z') as HTMLElement,
    inspMu: document.getElementById('insp-mu') as HTMLElement,
    inspSigma: document.getElementById('insp-sigma') as HTMLElement,
    inspNote: document.getElementById('insp-note') as HTMLElement,
    btnInspCalibrate: document.getElementById('btn-insp-calibrate') as HTMLButtonElement,
    btnInspExclude: document.getElementById('btn-insp-exclude') as HTMLButtonElement,
    conceptToast: document.getElementById('concept-toast') as HTMLElement,
    conceptBadge: document.getElementById('concept-badge') as HTMLElement,
    conceptTitle: document.getElementById('concept-title') as HTMLElement,
    conceptBody: document.getElementById('concept-body') as HTMLElement,
    conceptReal: document.getElementById('concept-real') as HTMLElement,
    btnConceptClose: document.getElementById('btn-concept-close') as HTMLButtonElement,
    btnConceptOk: document.getElementById('btn-concept-ok') as HTMLButtonElement,
    btnConceptGlossary: document.getElementById('btn-concept-glossary') as HTMLButtonElement,
    tutorialLayer: document.getElementById('tutorial-layer') as HTMLElement,
    spotlightBox: document.getElementById('spotlight-box') as HTMLElement,
    tutorialCard: document.getElementById('tutorial-card') as HTMLElement,
    tutStepTag: document.getElementById('tut-step-tag') as HTMLElement,
    tutTitle: document.getElementById('tut-title') as HTMLElement,
    tutBody: document.getElementById('tut-body') as HTMLElement,
    tutTip: document.getElementById('tut-tip') as HTMLElement,
    btnTutPrev: document.getElementById('btn-tut-prev') as HTMLButtonElement,
    btnTutNext: document.getElementById('btn-tut-next') as HTMLButtonElement,
    btnTutSkip: document.getElementById('btn-tut-skip') as HTMLButtonElement,
    milestoneOverlay: document.getElementById('milestone-overlay') as HTMLElement,
    milestoneEyebrow: document.getElementById('milestone-eyebrow') as HTMLElement,
    milestoneTitle: document.getElementById('milestone-title') as HTMLElement,
    milestoneBody: document.getElementById('milestone-body') as HTMLElement,
    milestoneStats: document.getElementById('milestone-stats') as HTMLElement,
    btnMilestonePrimary: document.getElementById('btn-milestone-primary') as HTMLButtonElement,
    btnMilestoneSecondary: document.getElementById('btn-milestone-secondary') as HTMLButtonElement,
    glossaryOverlay: document.getElementById('glossary-overlay') as HTMLElement,
    glossaryList: document.getElementById('glossary-list') as HTMLElement,
    btnGlossaryClose: document.getElementById('btn-glossary-close') as HTMLButtonElement,
  };

  constructor() {
    this.sound = new SoundController();
    this.lastMetrics = evaluateFit(this.supernovae, this.params, this.datasetMode);

    this.diagram = new HubbleDiagram(this.el.canvas, {
      onSelectSupernova: (id) => this.selectSupernova(id),
      getSupernovae: () => this.supernovae,
      getParams: () => this.params,
      getDatasetMode: () => this.datasetMode,
      getSelectedId: () => this.selectedId,
      getShowPresets: () => ({
        gravity: this.showGhostGravity,
        lambda: this.showGhostLambda,
      }),
    });

    this.populateGlossary();
    this.bindUI();
    this.syncUI();
    this.registerWindowHandle();

    window.addEventListener('resize', () => {
      this.diagram.resize();
      if (this.tutorialActive) this.positionSpotlight();
    });

    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private loop(now: number): void {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    if (!this.paused) {
      this.step(dt);
    }
    this.diagram.render();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private step(dt: number): void {
    this.diagram.update(dt);
    // Keep fit meter smoothly synced while calibration bars animate
    const animating = this.supernovae.some(
      (s) => Math.abs((s.calibrated ? 1 : 0) - s.calibAnim) > 0.005
    );
    if (animating) {
      this.recomputeFitAndProgress(false);
      this.syncUI();
    }
  }

  private bindUI(): void {
    // Title screen start
    this.el.btnStart.addEventListener('click', () => {
      this.startMission();
    });

    // Top HUD buttons
    this.el.btnGlossary.addEventListener('click', () => {
      this.sound.playClick();
      this.el.glossaryOverlay.classList.remove('hidden');
    });
    this.el.btnGlossaryClose.addEventListener('click', () => {
      this.sound.playClick();
      this.el.glossaryOverlay.classList.add('hidden');
    });
    this.el.btnTutorial.addEventListener('click', () => {
      this.sound.playClick();
      this.startTutorial(0);
    });
    this.el.btnMute.addEventListener('click', () => {
      const muted = this.sound.toggleMute();
      this.el.btnMute.textContent = muted ? 'Sound: OFF' : 'Sound: ON';
    });

    // Dataset switcher
    this.el.btnDs1998.addEventListener('click', () => {
      this.sound.playClick();
      this.switchDataset('1998');
    });
    this.el.btnDsDesi.addEventListener('click', () => {
      this.sound.playClick();
      this.switchDataset('desi');
    });

    // Zoom controls
    this.el.btnZoomIn.addEventListener('click', () => {
      this.sound.playClick();
      this.diagram.zoomBy(0.8);
    });
    this.el.btnZoomOut.addEventListener('click', () => {
      this.sound.playClick();
      this.diagram.zoomBy(1.25);
    });
    this.el.btnZoomReset.addEventListener('click', () => {
      this.sound.playClick();
      this.diagram.resetView();
    });

    // Error margin / Haze tools
    this.el.btnCalibrateHaze.addEventListener('click', () => {
      this.calibrateAllHaze();
    });
    this.el.btnFilterOutliers.addEventListener('click', () => {
      this.toggleOutliersFilter();
    });

    // Presets
    this.el.presetGravity.addEventListener('click', () => {
      this.sound.playClick();
      this.testedGravity = true;
      this.setParams(
        PRESET_MODELS.gravity.params.omegaM,
        PRESET_MODELS.gravity.params.omegaL,
        PRESET_MODELS.gravity.params.w
      );
      this.maybeShowConcept('residuals');
    });
    this.el.presetLambda.addEventListener('click', () => {
      this.sound.playClick();
      this.setParams(
        PRESET_MODELS.lambdaCDM.params.omegaM,
        PRESET_MODELS.lambdaCDM.params.omegaL,
        PRESET_MODELS.lambdaCDM.params.w
      );
      this.maybeShowConcept('dark_energy');
    });
    this.el.presetDesi.addEventListener('click', () => {
      this.sound.playClick();
      this.setParams(
        PRESET_MODELS.desi.params.omegaM,
        PRESET_MODELS.desi.params.omegaL,
        PRESET_MODELS.desi.params.w
      );
      this.maybeShowConcept('equation_of_state');
    });

    // Cosmology sliders
    const onSliderInput = (source: 'om' | 'ol' | 'w') => {
      this.sound.playSliderTick();
      this.params.omegaM = parseFloat(this.el.sliderOm.value);
      this.params.omegaL = parseFloat(this.el.sliderOl.value);
      this.params.w = parseFloat(this.el.sliderW.value);

      if (source === 'ol' && this.params.omegaL >= 0.4) {
        this.maybeShowConcept('dark_energy');
      }
      if (source === 'w' && Math.abs(this.params.w + 1.0) >= 0.08) {
        this.maybeShowConcept('equation_of_state');
      }
      if (this.params.omegaL <= 0.05 && this.params.omegaM >= 0.9) {
        this.testedGravity = true;
      }

      this.recomputeFitAndProgress(true);
      this.syncUI();
    };

    this.el.sliderOm.addEventListener('input', () => onSliderInput('om'));
    this.el.sliderOl.addEventListener('input', () => onSliderInput('ol'));
    this.el.sliderW.addEventListener('input', () => onSliderInput('w'));

    // Ghost curve toggles
    this.el.chkGhostGravity.addEventListener('change', () => {
      this.sound.playClick();
      this.showGhostGravity = this.el.chkGhostGravity.checked;
    });
    this.el.chkGhostLambda.addEventListener('change', () => {
      this.sound.playClick();
      this.showGhostLambda = this.el.chkGhostLambda.checked;
    });

    // Inspector actions
    this.el.btnInspCalibrate.addEventListener('click', () => {
      if (this.selectedId === null) return;
      const sn = this.supernovae.find((s) => s.id === this.selectedId);
      if (!sn || sn.calibrated) return;
      sn.calibrated = true;
      this.sound.playCalibrate();
      this.maybeShowConcept('haze_errors');
      this.recomputeFitAndProgress(true);
      this.syncUI();
    });

    this.el.btnInspExclude.addEventListener('click', () => {
      if (this.selectedId === null) return;
      const sn = this.supernovae.find((s) => s.id === this.selectedId);
      if (!sn) return;
      sn.excluded = !sn.excluded;
      this.sound.playClick();
      this.maybeShowConcept('haze_errors');
      this.recomputeFitAndProgress(true);
      this.syncUI();
    });

    // Concept toast buttons
    const hideToast = () => this.el.conceptToast.classList.add('hidden');
    this.el.btnConceptClose.addEventListener('click', () => {
      this.sound.playClick();
      hideToast();
    });
    this.el.btnConceptOk.addEventListener('click', () => {
      this.sound.playClick();
      hideToast();
    });
    this.el.btnConceptGlossary.addEventListener('click', () => {
      this.sound.playClick();
      hideToast();
      this.el.glossaryOverlay.classList.remove('hidden');
    });

    // Tutorial buttons
    this.el.btnTutPrev.addEventListener('click', () => {
      this.sound.playClick();
      if (this.tutorialStep > 0) {
        this.tutorialStep--;
        this.renderTutorialStep();
      }
    });
    this.el.btnTutNext.addEventListener('click', () => {
      this.sound.playClick();
      if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
        this.tutorialStep++;
        this.renderTutorialStep();
      } else {
        this.endTutorial();
      }
    });
    this.el.btnTutSkip.addEventListener('click', () => {
      this.sound.playClick();
      this.endTutorial();
    });

    // Keyboard shortcuts (Escape, Arrow/WASD model tuning, Space/Enter actions)
    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        if (!this.el.glossaryOverlay.classList.contains('hidden')) {
          this.el.glossaryOverlay.classList.add('hidden');
        } else if (this.tutorialActive) {
          this.endTutorial();
        }
        return;
      }

      if (this.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) {
        ev.preventDefault();
        this.startMission();
        return;
      }

      if (this.screen !== 'playing') return;

      if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') {
        ev.preventDefault();
        this.sound.playSliderTick();
        this.setParams(this.params.omegaM, this.params.omegaL + 0.05);
      } else if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') {
        ev.preventDefault();
        this.sound.playSliderTick();
        this.setParams(this.params.omegaM, this.params.omegaL - 0.05);
      } else if (ev.key === 'ArrowUp' || ev.key === 'w' || ev.key === 'W') {
        ev.preventDefault();
        this.sound.playSliderTick();
        this.setParams(this.params.omegaM + 0.05, this.params.omegaL);
      } else if (ev.key === 'ArrowDown' || ev.key === 's' || ev.key === 'S') {
        ev.preventDefault();
        this.sound.playSliderTick();
        this.setParams(this.params.omegaM - 0.05, this.params.omegaL);
      } else if (ev.key === ' ' || ev.key === 'Enter') {
        if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
        ev.preventDefault();
        const nextId = this.selectedId === null ? 25 : (this.selectedId % 40) + 1;
        this.selectSupernova(nextId);
      }
    });
  }

  public startMission(): void {
    this.screen = 'playing';
    document.getElementById('app')?.classList.remove('on-title');
    this.el.titleOverlay.classList.add('hidden');
    void this.sound.unlockAndStartBgm();
    this.sound.playClick();
    this.diagram.resize();
    // Start the interactive spotlight tutorial on first launch
    this.startTutorial(0);
    this.syncUI();
  }

  public startTutorial(stepIndex: number): void {
    this.tutorialActive = true;
    this.tutorialStep = stepIndex;
    this.el.tutorialLayer.classList.remove('hidden');
    this.renderTutorialStep();
  }

  public endTutorial(): void {
    this.tutorialActive = false;
    this.el.tutorialLayer.classList.add('hidden');
    this.maybeShowConcept('redshift');
  }

  private renderTutorialStep(): void {
    const step = TUTORIAL_STEPS[this.tutorialStep];
    this.el.tutStepTag.textContent = `STEP ${this.tutorialStep + 1} OF ${TUTORIAL_STEPS.length}`;
    this.el.tutTitle.textContent = step.title;
    this.el.tutBody.textContent = step.body;
    this.el.tutTip.textContent = step.tip;
    this.el.btnTutPrev.disabled = this.tutorialStep === 0;
    this.el.btnTutNext.textContent =
      this.tutorialStep === TUTORIAL_STEPS.length - 1 ? 'Start Exploring!' : 'Next →';

    this.positionSpotlight();
  }

  private positionSpotlight(): void {
    const step = TUTORIAL_STEPS[this.tutorialStep];
    const target = document.querySelector(step.targetSelector) as HTMLElement | null;
    const stage = document.getElementById('diagram-stage');
    if (!target || !stage) return;

    // Ensure target is scrolled into view inside dock if needed
    target.scrollIntoView({ behavior: 'auto', block: 'nearest' });

    const r = target.getBoundingClientRect();
    const pad = 4;
    const bx = Math.max(4, r.left - pad);
    const by = Math.max(4, r.top - pad);
    const bw = Math.min(window.innerWidth - bx - 4, r.width + pad * 2);
    const bh = Math.min(window.innerHeight - by - 4, r.height + pad * 2);

    this.el.spotlightBox.style.left = `${bx}px`;
    this.el.spotlightBox.style.top = `${by}px`;
    this.el.spotlightBox.style.width = `${bw}px`;
    this.el.spotlightBox.style.height = `${bh}px`;

    // Always place tutorial card cleanly inside the open lower-left zone of #diagram-stage
    // so it NEVER overlaps the top HUD, top chart controls (dataset/legend/zoom), or right control dock!
    const card = this.el.tutorialCard;
    const sr = stage.getBoundingClientRect();
    const cw = Math.min(355, sr.width - 24);
    const ch = card.offsetHeight || 190;

    const minTop = sr.top + 54; // Always strictly below .chart-top-left and .chart-top-right
    const maxTop = Math.max(minTop, sr.bottom - ch - 14);
    const cx = Math.max(sr.left + 14, Math.min(sr.right - cw - 14, sr.left + 72));
    const cy = Math.min(maxTop, Math.max(minTop, sr.bottom - ch - 36));

    card.style.left = `${cx}px`;
    card.style.top = `${cy}px`;
  }

  public selectSupernova(id: number | null): void {
    this.selectedId = id;
    if (id !== null) {
      const sn = this.supernovae.find((s) => s.id === id);
      if (sn) {
        sn.inspected = true;
        const pitch = 0.85 + sn.z * 0.45;
        this.sound.playPing(pitch);
        if (sn.z > 0.5) {
          this.inspectedHighZ = true;
        }
        if (sn.isOutlier || (!sn.calibrated && sn.hazeLevel !== 'clear')) {
          this.maybeShowConcept('haze_errors');
        } else {
          this.maybeShowConcept('standard_candle');
        }
      }
    }
    this.recomputeFitAndProgress(true);
    this.syncUI();
    if (id !== null) {
      document.getElementById('inspector-card')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  public setParams(omegaM: number, omegaL: number, w?: number): void {
    this.params.omegaM = Math.max(0, Math.min(1.2, Number(omegaM.toFixed(2))));
    this.params.omegaL = Math.max(0, Math.min(1.2, Number(omegaL.toFixed(2))));
    if (typeof w === 'number') {
      this.params.w = Math.max(-1.5, Math.min(-0.4, Number(w.toFixed(2))));
    }
    if (this.params.omegaM >= 0.9 && this.params.omegaL <= 0.05) {
      this.testedGravity = true;
    }
    this.recomputeFitAndProgress(true);
    this.syncUI();
  }

  public calibrateAllHaze(): void {
    let changed = 0;
    for (const sn of this.supernovae) {
      if (!sn.calibrated) {
        sn.calibrated = true;
        changed++;
      }
    }
    if (changed > 0) {
      this.sound.playCalibrate();
      this.diagram.triggerScanSweep();
      this.maybeShowConcept('haze_errors');
    } else {
      this.sound.playClick();
    }
    this.recomputeFitAndProgress(true);
    this.syncUI();
  }

  private toggleOutliersFilter(): void {
    const outliers = this.supernovae.filter((s) => s.isOutlier);
    const allExcluded = outliers.every((s) => s.excluded);
    for (const sn of outliers) {
      sn.excluded = !allExcluded;
    }
    this.sound.playClick();
    this.maybeShowConcept('haze_errors');
    this.recomputeFitAndProgress(true);
    this.syncUI();
  }

  public switchDataset(mode: DatasetMode): void {
    this.datasetMode = mode;
    if (mode === 'desi') {
      this.maybeShowConcept('equation_of_state');
    }
    this.recomputeFitAndProgress(true);
    this.syncUI();
  }

  private maybeShowConcept(id: ConceptId): void {
    if (this.screen !== 'playing' || this.tutorialActive) return;
    if (this.seenConcepts.has(id)) return;
    this.seenConcepts.add(id);

    const c = CONCEPTS[id];
    this.el.conceptToast.className = `concept-toast ${c.accent}`;
    this.el.conceptBadge.textContent = `CONCEPT • ${c.subtitle.toUpperCase()}`;
    this.el.conceptTitle.textContent = c.term;
    this.el.conceptBody.textContent = c.plainEnglish;
    this.el.conceptReal.textContent = `In Real Life: ${c.realWorld}`;
    this.sound.playAlert();
  }

  private recomputeFitAndProgress(checkMilestones: boolean): void {
    const m = evaluateFit(this.supernovae, this.params, this.datasetMode);
    this.lastMetrics = m;

    // Score combines fit accuracy + discovery progress + data hygiene
    const inspectedCount = this.supernovae.filter((s) => s.inspected).length;
    this.score =
      this.missionCompleted * 300 +
      m.fitScore * 5 +
      m.calibratedCount * 2 +
      inspectedCount * 5;

    if (!checkMilestones || this.screen !== 'playing') return;

    // Stage 1: Test Gravity Only & inspect a distant supernova (z > 0.5)
    if (this.missionStage === 1 && this.testedGravity && this.inspectedHighZ) {
      this.completeStage(1);
      return;
    }

    // Stage 2: Calibrate haze, exclude outliers, & reach >= 90% fit in 1998 dataset with accelerating Dark Energy
    if (
      this.missionStage === 2 &&
      this.datasetMode === '1998' &&
      m.hazeRemaining === 0 &&
      m.fitScore >= 90 &&
      this.params.omegaL >= 0.45
    ) {
      this.completeStage(2);
      return;
    }

    // Stage 3: Switch to DESI dataset & reach >= 92% fit with evolving w > -0.94
    if (
      this.missionStage === 3 &&
      this.datasetMode === 'desi' &&
      m.fitScore >= 92 &&
      this.params.w > -0.94
    ) {
      this.completeStage(3);
    }
  }

  private completeStage(stage: number): void {
    this.missionCompleted = Math.max(this.missionCompleted, stage);
    this.sound.playDiscovery();
    const def = MISSIONS[stage - 1];

    this.el.milestoneEyebrow.textContent =
      stage === 3 ? 'FINAL OBSERVATORY REPORT' : `STAGE ${stage} COMPLETE`;
    this.el.milestoneTitle.textContent = def.rewardTitle;
    this.el.milestoneBody.textContent = def.rewardSummary;

    this.el.milestoneStats.innerHTML = `
      <div class="ms-item"><span class="ms-lbl">Fit Accuracy</span><strong>${this.lastMetrics.fitScore}%</strong></div>
      <div class="ms-item"><span class="ms-lbl">&chi;&sup2; / dof</span><strong>${this.lastMetrics.chi2Reduced.toFixed(2)}</strong></div>
      <div class="ms-item"><span class="ms-lbl">Model (&Omega;m / &Omega;&Lambda; / w)</span><strong>${this.params.omegaM.toFixed(2)} / ${this.params.omegaL.toFixed(2)} / ${this.params.w.toFixed(2)}</strong></div>
    `;

    if (stage < 3) {
      this.el.btnMilestoneSecondary.classList.add('hidden');
      this.el.btnMilestonePrimary.textContent =
        stage === 1 ? 'Start Stage 2: Discover Dark Energy →' : 'Start Stage 3: DESI Frontier →';
      this.el.btnMilestonePrimary.onclick = () => {
        this.sound.playClick();
        this.el.milestoneOverlay.classList.add('hidden');
        document.getElementById('app')?.classList.remove('modal-open');
        this.missionStage = stage + 1;
        if (this.missionStage === 3) {
          this.switchDataset('desi');
          this.showGhostLambda = true;
          this.el.chkGhostLambda.checked = true;
        }
        this.diagram.resize();
        this.syncUI();
      };
    } else {
      this.screen = 'gameover';
      this.el.btnMilestoneSecondary.classList.remove('hidden');
      this.el.btnMilestoneSecondary.textContent = 'Free Explore';
      this.el.btnMilestoneSecondary.onclick = () => {
        this.sound.playClick();
        this.screen = 'playing';
        this.el.milestoneOverlay.classList.add('hidden');
        document.getElementById('app')?.classList.remove('modal-open');
        this.diagram.resize();
        this.syncUI();
      };
      this.el.btnMilestonePrimary.textContent = 'Play New Mission';
      this.el.btnMilestonePrimary.onclick = () => {
        this.sound.playClick();
        this.resetFullRun();
      };
    }

    document.getElementById('app')?.classList.add('modal-open');
    this.el.milestoneOverlay.classList.remove('hidden');
    this.syncUI();
  }

  private resetFullRun(): void {
    this.supernovae = createSupernovaDataset();
    this.params = { ...PRESET_MODELS.gravity.params };
    this.datasetMode = '1998';
    this.missionStage = 1;
    this.missionCompleted = 0;
    this.testedGravity = false;
    this.inspectedHighZ = false;
    this.selectedId = null;
    this.screen = 'playing';
    this.el.milestoneOverlay.classList.add('hidden');
    document.getElementById('app')?.classList.remove('modal-open');
    this.diagram.resize();
    this.diagram.resetView();
    this.recomputeFitAndProgress(false);
    this.syncUI();
  }

  private populateGlossary(): void {
    this.el.glossaryList.innerHTML = '';
    for (const entry of Object.values(CONCEPTS)) {
      const div = document.createElement('div');
      div.className = `glossary-item ${entry.accent}`;
      div.innerHTML = `
        <h4>${entry.term}</h4>
        <div class="g-sub">${entry.subtitle}</div>
        <p>${entry.plainEnglish}</p>
        <div class="g-real"><strong>Real Observatory Connection:</strong> ${entry.realWorld}</div>
      `;
      this.el.glossaryList.appendChild(div);
    }
  }

  private syncUI(): void {
    const m = this.lastMetrics;
    const missionDef = MISSIONS[Math.min(2, this.missionStage - 1)];

    // Mission HUD
    this.el.stageBadge.textContent = `STAGE ${this.missionStage}/3`;
    this.el.goalText.textContent = missionDef.shortGoal;

    // Dataset buttons
    this.el.btnDs1998.className = `ds-btn ${this.datasetMode === '1998' ? 'active' : ''}`;
    this.el.btnDsDesi.className = `ds-btn ${this.datasetMode === 'desi' ? 'desi-active' : ''}`;

    // Fit meter
    this.el.fitScoreVal.textContent = String(m.fitScore);
    this.el.chi2Val.textContent = m.chi2Reduced.toFixed(2);
    const sign = m.meanHighZResidual >= 0 ? '+' : '';
    this.el.highzResVal.textContent = `${sign}${m.meanHighZResidual.toFixed(2)} mag`;
    this.el.verdictPill.textContent = m.verdictLabel;
    this.el.verdictPill.className = `verdict-pill ${m.verdict}`;
    this.el.fitMeterFill.style.width = `${m.fitScore}%`;

    const desc = describeUniverseState(this.params);
    this.el.universeVerdict.className = `universe-verdict ${desc.tone}`;
    this.el.verdictTitle.textContent = desc.title;
    this.el.verdictDetail.textContent = desc.detail;

    // Haze / Outliers controls
    const uncal = this.supernovae.filter((s) => !s.calibrated).length;
    if (uncal > 0) {
      this.el.hazeStatusTag.textContent = `${uncal} Hazy`;
      this.el.hazeStatusTag.className = 'mono-tag warn';
      this.el.btnCalibrateHaze.textContent = `Calibrate Haze (${uncal})`;
      this.el.btnCalibrateHaze.disabled = false;
    } else {
      this.el.hazeStatusTag.textContent = 'Haze Calibrated';
      this.el.hazeStatusTag.className = 'mono-tag ok';
      this.el.btnCalibrateHaze.textContent = 'Haze Calibrated ✓';
      this.el.btnCalibrateHaze.disabled = true;
    }

    const outliers = this.supernovae.filter((s) => s.isOutlier);
    const excCount = outliers.filter((s) => s.excluded).length;
    this.el.btnFilterOutliers.textContent =
      excCount === outliers.length
        ? 'Restore Outliers'
        : `Flag Outliers (${outliers.length - excCount})`;

    // Sliders
    this.el.sliderOm.value = this.params.omegaM.toFixed(2);
    this.el.sliderOl.value = this.params.omegaL.toFixed(2);
    this.el.sliderW.value = this.params.w.toFixed(2);
    this.el.valOm.textContent = this.params.omegaM.toFixed(2);
    this.el.valOl.textContent = this.params.omegaL.toFixed(2);
    this.el.valW.textContent = this.params.w.toFixed(2);

    // Inspector
    const inspectedCount = this.supernovae.filter((s) => s.inspected).length;
    this.el.inspCountTag.textContent = `${inspectedCount}/40 Inspected`;

    const sel = this.selectedId !== null
      ? this.supernovae.find((s) => s.id === this.selectedId) || null
      : null;

    if (!sel) {
      this.el.inspEmpty.classList.remove('hidden');
      this.el.inspContent.classList.add('hidden');
    } else {
      this.el.inspEmpty.classList.add('hidden');
      this.el.inspContent.classList.remove('hidden');
      const { mu, sigma } = getSupernovaObs(sel, this.datasetMode);
      this.el.inspName.textContent = sel.name;
      this.el.inspMeta.textContent = `${sel.hostGalaxy} • ${sel.telescope}`;
      this.el.inspZ.textContent = sel.z.toFixed(3);
      this.el.inspMu.textContent = mu.toFixed(2);
      this.el.inspSigma.textContent = `±${sigma.toFixed(2)}`;
      this.el.inspNote.textContent = sel.note;

      if (sel.excluded) {
        this.el.inspStatus.textContent = 'EXCLUDED';
        this.el.inspStatus.className = 'status-pill outlier';
      } else if (sel.isOutlier) {
        this.el.inspStatus.textContent = 'DUST OUTLIER';
        this.el.inspStatus.className = 'status-pill outlier';
      } else if (!sel.calibrated) {
        this.el.inspStatus.textContent = sel.hazeLevel === 'heavy' ? 'HEAVY HAZE' : 'MOD. HAZE';
        this.el.inspStatus.className = 'status-pill haze';
      } else {
        this.el.inspStatus.textContent = 'CALIBRATED';
        this.el.inspStatus.className = 'status-pill clean';
      }

      this.el.btnInspCalibrate.disabled = sel.calibrated;
      this.el.btnInspCalibrate.textContent = sel.calibrated ? 'Calibrated ✓' : 'Calibrate Star';
      this.el.btnInspExclude.textContent = sel.excluded ? 'Include in Fit' : 'Exclude Outlier';
    }
  }

  private getSnapshot(): GameStateSnapshot {
    const inspectedCount = this.supernovae.filter((s) => s.inspected).length;
    const calibratedCount = this.supernovae.filter((s) => s.calibrated).length;
    const ranks = ['Junior Observer', 'Hubble Analyst', 'Dark Energy Pioneer', 'Frontier Cosmologist'];
    return {
      screen: this.screen,
      score: this.score,
      lives: 3,
      player: {
        rank: ranks[Math.min(3, this.missionCompleted)],
        inspectedCount,
        calibratedCount,
      },
      missionStage: this.missionStage,
      missionCompleted: this.missionCompleted,
      datasetMode: this.datasetMode,
      params: { ...this.params },
      fitScore: this.lastMetrics.fitScore,
      chi2Reduced: Number(this.lastMetrics.chi2Reduced.toFixed(3)),
      tutorialActive: this.tutorialActive,
      tutorialStep: this.tutorialStep,
      selectedId: this.selectedId,
    };
  }

  private registerWindowHandle(): void {
    const app = this;
    const handle: GameHandle = {
      get state() {
        return app.getSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          app.step(dt);
        }
        app.diagram.render();
      },
      pause() {
        app.paused = true;
      },
      resume() {
        app.paused = false;
      },
      startMission() {
        app.startMission();
      },
      setParams(om: number, ol: number, w?: number) {
        app.setParams(om, ol, w);
      },
      calibrateAllHaze() {
        app.calibrateAllHaze();
      },
      selectSupernova(id: number | null) {
        app.selectSupernova(id);
      },
      switchDataset(mode: DatasetMode) {
        app.switchDataset(mode);
      },
      skipTutorial() {
        app.endTutorial();
      },
      completeReport() {
        app.completeStage(3);
      },
    };
    window.game = handle;
  }
}

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }
  new DarkEnergyForecasterApp();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => void boot());
} else {
  void boot();
}
