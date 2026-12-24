import {
  deleteState,
  loadState,
  registerAutoSave,
  saveState,
} from '@pillowfort/web-kit/platform';
import { ClinicAudio } from './audio';
import { DeepFieldBackground } from './bgCanvas';
import {
  CONCEPT_POPUPS,
  GALAXY_CASES,
  GLOSSARY_TERMS,
  PHYSICS_MODELS,
  TUTORIAL_STEPS,
  getClinicRank,
} from './data';
import { evaluateSpectrumFit, renderSpectrographCanvas } from './spectrum';
import type {
  GalaxyCase,
  ModelFitResult,
  ModelId,
  SaveData,
  ScreenState,
} from './types';

const SAVE_KEY = 'redshift_clinic_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  solvedCaseIds: [],
  score: 0,
  seenConcepts: [],
  tutorialCompleted: false,
  caseAttempts: {},
};

class RedshiftClinicGame {
  private bg: DeepFieldBackground;
  private audio: ClinicAudio;

  private screen: ScreenState = 'title';
  private save: SaveData = structuredClone(DEFAULT_SAVE);

  // Active case state
  private activeCase: GalaxyCase | null = null;
  private sliderZ = 6.0;
  private redshiftVerified = false;
  private activeModels = new Set<ModelId>(['standard']);
  private currentFit: ModelFitResult | null = null;
  private caseSolvedThisSession = false;
  private lastFitWasMatch = false;

  // Tutorial & concept queue
  private tutorialStep = -1; // -1 = inactive, 0..3 = active step
  private conceptQueue: string[] = [];

  // Animation loop state
  private simTime = 0;
  private lastFrameMs = 0;
  private paused = false;
  private rafId = 0;
  private unsubscribeAutoSave: (() => void) | null = null;

  // Cached DOM references
  private titleScreen = document.getElementById('title-screen')!;
  private hudBar = document.getElementById('hud-bar')!;
  private workspaceScroll = document.getElementById('workspace-scroll')!;
  private deskView = document.getElementById('desk-view')!;
  private caseView = document.getElementById('case-view')!;
  private btnBackDesk = document.getElementById('btn-back-desk')!;
  private btnViewSummary = document.getElementById('btn-view-summary')!;
  private hudCases = document.getElementById('hud-cases')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudRank = document.getElementById('hud-rank')!;
  private btnMute = document.getElementById('btn-mute')!;
  private caseGrid = document.getElementById('case-grid')!;

  // Case view DOM
  private tutorialBanner = document.getElementById('tutorial-banner')!;
  private tutTitle = document.getElementById('tut-title')!;
  private tutBody = document.getElementById('tut-body')!;
  private btnTutNext = document.getElementById('btn-tut-next')!;
  private caseCodeBadge = document.getElementById('case-code-badge')!;
  private caseAgeBadge = document.getElementById('case-age-badge')!;
  private caseThumbImg = document.getElementById('case-thumb-img') as HTMLImageElement;
  private caseHeadline = document.getElementById('case-headline')!;
  private caseObservation = document.getElementById('case-observation')!;
  private specCanvas = document.getElementById('spec-canvas') as HTMLCanvasElement;
  private zSlider = document.getElementById('z-slider') as HTMLInputElement;
  private zReadout = document.getElementById('z-readout')!;
  private zStatusPill = document.getElementById('z-status-pill')!;
  private btnVerifyZ = document.getElementById('btn-verify-z') as HTMLButtonElement;
  private impostorHint = document.getElementById('impostor-hint')!;
  private fitPct = document.getElementById('fit-pct')!;
  private fitChisq = document.getElementById('fit-chisq')!;
  private fitBarFill = document.getElementById('fit-bar-fill')!;
  private fitDiagnostic = document.getElementById('fit-diagnostic')!;
  private modelList = document.getElementById('model-list')!;
  private verdictStatusTag = document.getElementById('verdict-status-tag')!;
  private verdictLockedMsg = document.getElementById('verdict-locked-msg')!;
  private verdictOptionsEl = document.getElementById('verdict-options')!;
  private verdictFeedbackEl = document.getElementById('verdict-feedback')!;

  // Modals
  private conceptModal = document.getElementById('concept-modal')!;
  private conceptKicker = document.getElementById('concept-kicker')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptSummary = document.getElementById('concept-summary')!;
  private conceptAnalogy = document.getElementById('concept-analogy')!;
  private conceptWhy = document.getElementById('concept-why')!;

  private glossaryModal = document.getElementById('glossary-modal')!;
  private glossaryList = document.getElementById('glossary-list')!;

  private summaryModal = document.getElementById('summary-modal')!;
  private sumSolved = document.getElementById('sum-solved')!;
  private sumScore = document.getElementById('sum-score')!;
  private sumRank = document.getElementById('sum-rank')!;

  constructor() {
    const bgCanvas = document.getElementById('bg-canvas') as HTMLCanvasElement;
    this.bg = new DeepFieldBackground(bgCanvas);
    this.audio = new ClinicAudio();

    this.bindEvents();
    this.renderGlossary();
    this.registerWindowHandle();
    this.hydrateSave();

    // Start render loop
    this.lastFrameMs = performance.now();
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  private async hydrateSave(): Promise<void> {
    try {
      const loaded = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
      if (loaded && typeof loaded === 'object') {
        this.save = {
          ...structuredClone(DEFAULT_SAVE),
          ...loaded,
          solvedCaseIds: Array.isArray(loaded.solvedCaseIds)
            ? loaded.solvedCaseIds.filter((id) =>
                GALAXY_CASES.some((c) => c.id === id),
              )
            : [],
          score: Number.isFinite(loaded.score) ? Number(loaded.score) : 0,
          seenConcepts: Array.isArray(loaded.seenConcepts)
            ? loaded.seenConcepts
            : [],
          tutorialCompleted: Boolean(loaded.tutorialCompleted),
          caseAttempts:
            loaded.caseAttempts && typeof loaded.caseAttempts === 'object'
              ? loaded.caseAttempts
              : {},
        };
      }
    } catch {
      this.save = structuredClone(DEFAULT_SAVE);
    }

    this.updateHud();
    this.syncWindowState();

    this.unsubscribeAutoSave = registerAutoSave(() => ({ [SAVE_KEY]: this.save }), {
      intervalMs: 12000,
    });
  }

  private persistSave(): void {
    saveState(SAVE_KEY, this.save).catch(() => {
      // Non-fatal fallback
    });
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      this.bg.resize();
      if (this.activeCase && this.currentFit) {
        renderSpectrographCanvas(
          this.specCanvas,
          this.activeCase,
          this.currentFit,
          this.sliderZ,
          this.redshiftVerified,
          this.simTime,
        );
      }
    });

    // Title controls
    document.getElementById('btn-start')!.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playLock();
      if (!this.save.tutorialCompleted && this.save.solvedCaseIds.length === 0) {
        this.openCase(GALAXY_CASES[0].id, true);
      } else {
        this.showDesk();
      }
    });

    document.getElementById('btn-title-glossary')!.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playPopup();
      this.glossaryModal.classList.remove('hidden');
    });

    // HUD buttons
    this.btnBackDesk.addEventListener('click', () => {
      this.audio.playToggle(false);
      this.showDesk();
    });

    this.btnViewSummary.addEventListener('click', () => {
      this.audio.playPopup();
      this.showSummaryModal();
    });

    document.getElementById('btn-glossary')!.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playPopup();
      this.glossaryModal.classList.remove('hidden');
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
    });

    // Tutorial controls
    this.btnTutNext.addEventListener('click', () => {
      this.audio.playToggle(true);
      if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
        this.setTutorialStep(this.tutorialStep + 1);
      } else {
        this.completeTutorial();
      }
    });

    document.getElementById('btn-tut-skip')!.addEventListener('click', () => {
      this.audio.playToggle(false);
      this.completeTutorial();
    });

    // Spectrograph slider & verify
    this.zSlider.addEventListener('input', () => {
      if (this.redshiftVerified || !this.activeCase) return;
      this.sliderZ = Number(this.zSlider.value);
      this.audio.playTick(this.sliderZ);
      this.refreshSpectrumAndModels();
    });

    // Also allow clicking/dragging directly on the spectrograph canvas to set sliderZ
    const handleCanvasPointer = (ev: PointerEvent) => {
      if (this.redshiftVerified || !this.activeCase) return;
      const rect = this.specCanvas.getBoundingClientRect();
      const padL = 44;
      const padR = 14;
      const plotW = Math.max(40, rect.width - padL - padR);
      const frac = Math.min(1, Math.max(0, (ev.clientX - rect.left - padL) / plotW));
      const wl = 0.7 + frac * (3.2 - 0.7);
      const rawZ = wl / 0.121567 - 1;
      const clampedZ = Math.min(
        this.activeCase.redshiftMax,
        Math.max(this.activeCase.redshiftMin, Math.round(rawZ * 10) / 10),
      );
      if (clampedZ !== this.sliderZ) {
        this.sliderZ = clampedZ;
        this.zSlider.value = clampedZ.toFixed(1);
        this.audio.playTick(this.sliderZ);
        this.refreshSpectrumAndModels();
      }
    };

    let draggingSpec = false;
    this.specCanvas.addEventListener('pointerdown', (ev) => {
      draggingSpec = true;
      this.specCanvas.setPointerCapture(ev.pointerId);
      handleCanvasPointer(ev);
    });
    this.specCanvas.addEventListener('pointermove', (ev) => {
      if (draggingSpec) handleCanvasPointer(ev);
    });
    this.specCanvas.addEventListener('pointerup', () => {
      draggingSpec = false;
    });
    this.specCanvas.addEventListener('pointercancel', () => {
      draggingSpec = false;
    });

    this.btnVerifyZ.addEventListener('click', () => this.attemptVerifyRedshift());

    document.getElementById('btn-help-redshift')!.addEventListener('click', () => {
      this.audio.playPopup();
      this.showConceptPopupNow('redshift_lyman');
    });

    // Modals
    document.getElementById('btn-concept-ok')!.addEventListener('click', () => {
      this.audio.playToggle(true);
      this.conceptModal.classList.add('hidden');
      this.drainConceptQueue();
    });

    document.getElementById('btn-glossary-close')!.addEventListener('click', () => {
      this.audio.playToggle(false);
      this.glossaryModal.classList.add('hidden');
    });

    document.getElementById('btn-summary-desk')!.addEventListener('click', () => {
      this.audio.playToggle(true);
      this.summaryModal.classList.add('hidden');
      this.showDesk();
    });

    document.getElementById('btn-summary-reset')!.addEventListener('click', () => {
      this.audio.playToggle(false);
      this.summaryModal.classList.add('hidden');
      this.save = structuredClone(DEFAULT_SAVE);
      deleteState(SAVE_KEY).catch(() => {});
      this.updateHud();
      this.showDesk();
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        if (!this.conceptModal.classList.contains('hidden')) {
          this.conceptModal.classList.add('hidden');
          this.drainConceptQueue();
        } else if (!this.glossaryModal.classList.contains('hidden')) {
          this.glossaryModal.classList.add('hidden');
        } else if (!this.summaryModal.classList.contains('hidden')) {
          this.summaryModal.classList.add('hidden');
        }
      } else if (ev.key.toLowerCase() === 'm' && this.screen !== 'title') {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
      } else if (ev.key.toLowerCase() === 'g' && this.screen !== 'title') {
        this.glossaryModal.classList.toggle('hidden');
      } else if (
        this.screen === 'case' &&
        this.activeCase &&
        !this.redshiftVerified &&
        this.conceptModal.classList.contains('hidden') &&
        this.glossaryModal.classList.contains('hidden')
      ) {
        if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') {
          ev.preventDefault();
          this.sliderZ = Math.min(
            this.activeCase.redshiftMax,
            Math.round((this.sliderZ + 0.4) * 10) / 10,
          );
          this.zSlider.value = this.sliderZ.toFixed(1);
          this.audio.playTick(this.sliderZ);
          this.refreshSpectrumAndModels();
          this.syncWindowState();
        } else if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') {
          ev.preventDefault();
          this.sliderZ = Math.max(
            this.activeCase.redshiftMin,
            Math.round((this.sliderZ - 0.4) * 10) / 10,
          );
          this.zSlider.value = this.sliderZ.toFixed(1);
          this.audio.playTick(this.sliderZ);
          this.refreshSpectrumAndModels();
          this.syncWindowState();
        } else if (ev.key === ' ' || ev.key === 'Enter') {
          if (document.activeElement === document.body) {
            ev.preventDefault();
            this.attemptVerifyRedshift();
          }
        }
      }
    });
  }

  private showDesk(): void {
    this.screen = 'desk';
    this.activeCase = null;
    this.clearTutorialHighlight();

    this.titleScreen.classList.add('hidden');
    this.hudBar.classList.remove('hidden');
    this.workspaceScroll.classList.remove('hidden');
    this.deskView.classList.remove('hidden');
    this.caseView.classList.add('hidden');
    this.btnBackDesk.classList.add('hidden');

    if (this.save.solvedCaseIds.length >= GALAXY_CASES.length) {
      this.btnViewSummary.classList.remove('hidden');
    } else {
      this.btnViewSummary.classList.add('hidden');
    }

    this.renderCaseGrid();
    this.updateHud();
    this.syncWindowState();
    this.workspaceScroll.scrollTop = 0;
  }

  private renderCaseGrid(): void {
    this.caseGrid.innerHTML = '';
    const solvedCount = this.save.solvedCaseIds.length;

    GALAXY_CASES.forEach((c) => {
      const isSolved = this.save.solvedCaseIds.includes(c.id);
      const isUnlocked = c.index <= solvedCount;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `case-card${isSolved ? ' solved' : ''}${!isUnlocked ? ' locked' : ''}`;
      card.disabled = !isUnlocked;

      const statusClass = isSolved
        ? 'status-solved'
        : isUnlocked
          ? 'status-open'
          : 'status-locked';
      const statusLabel = isSolved
        ? 'SOLVED ✓'
        : isUnlocked
          ? 'OPEN CASE'
          : `SOLVE CASE ${c.index} FIRST`;

      card.innerHTML = `
        <div class="case-card-top">
          <div class="case-thumb-wrap">
            <img src="${c.thumbnail}" alt="${c.title}" />
          </div>
          <div class="case-meta">
            <div class="case-code-row">
              <span class="case-code">${c.code}</span>
              <span class="status-pill ${statusClass}">${statusLabel}</span>
            </div>
            <h3 class="case-title">${c.title}</h3>
            <p class="case-sub">${c.subtitle} • z = ${isSolved ? c.trueRedshift.toFixed(1) : '???'}</p>
          </div>
        </div>
        <div class="case-card-headline">${c.clickbaitHeadline}</div>
      `;

      if (isUnlocked) {
        card.addEventListener('click', () => {
          this.audio.unlockAndStartBgm();
          this.audio.playToggle(true);
          this.openCase(c.id, false);
        });
      }

      this.caseGrid.appendChild(card);
    });
  }

  private openCase(caseId: string, startTutorial: boolean): void {
    const found = GALAXY_CASES.find((c) => c.id === caseId);
    if (!found) return;

    this.activeCase = found;
    this.screen = 'case';
    this.sliderZ = found.initialSliderZ;
    this.redshiftVerified = false;
    this.activeModels = new Set<ModelId>(['standard']);
    this.caseSolvedThisSession = false;
    this.lastFitWasMatch = false;

    this.titleScreen.classList.add('hidden');
    this.hudBar.classList.remove('hidden');
    this.workspaceScroll.classList.remove('hidden');
    this.deskView.classList.add('hidden');
    this.caseView.classList.remove('hidden');
    this.btnBackDesk.classList.remove('hidden');

    // Populate Case Brief
    this.caseCodeBadge.textContent = found.code;
    this.caseAgeBadge.textContent = `${found.cosmicAgeMyr} MYR AFTER BIG BANG`;
    this.caseThumbImg.src = found.thumbnail;
    this.caseHeadline.textContent = found.clickbaitHeadline;
    this.caseObservation.textContent = found.jwstObservation;

    // Configure slider
    this.zSlider.min = String(found.redshiftMin);
    this.zSlider.max = String(found.redshiftMax);
    this.zSlider.value = found.initialSliderZ.toFixed(1);
    this.zSlider.disabled = false;
    this.btnVerifyZ.disabled = false;
    this.btnVerifyZ.textContent = 'VERIFY REDSHIFT';

    if (found.impostorZ) {
      this.impostorHint.textContent = `Impostor Alert: Clickbait sources confused this with a dusty z ≈ ${found.impostorZ.toFixed(1)} galaxy. Slide past it to find the real Lyman Break!`;
      this.impostorHint.classList.remove('hidden');
    } else {
      this.impostorHint.classList.add('hidden');
    }

    // Reset verdict panel
    this.verdictFeedbackEl.classList.add('hidden');
    this.verdictFeedbackEl.innerHTML = '';

    this.renderModelButtons();
    this.refreshSpectrumAndModels();

    // Queue any unseen concept popups for this case
    this.conceptQueue = found.newConceptIds.filter(
      (cid) => !this.save.seenConcepts.includes(cid),
    );

    if (startTutorial || (!this.save.tutorialCompleted && found.index === 0)) {
      this.setTutorialStep(0);
    } else {
      this.tutorialStep = -1;
      this.tutorialBanner.classList.add('hidden');
      this.clearTutorialHighlight();
    }

    this.drainConceptQueue();
    this.updateHud();
    this.syncWindowState();
    this.workspaceScroll.scrollTop = 0;
  }

  private setTutorialStep(step: number): void {
    this.tutorialStep = step;
    const def = TUTORIAL_STEPS[step];
    if (!def) {
      this.completeTutorial();
      return;
    }

    this.tutorialBanner.classList.remove('hidden');
    this.tutTitle.textContent = def.title;
    this.tutBody.textContent = def.body;
    this.btnTutNext.textContent =
      step === TUTORIAL_STEPS.length - 1 ? 'FINISH GUIDE' : 'NEXT';

    this.clearTutorialHighlight();
    const target = document.querySelector(def.targetSelector);
    if (target) {
      target.classList.add('tutorial-focus');
    }
  }

  private clearTutorialHighlight(): void {
    document.querySelectorAll('.tutorial-focus').forEach((el) => {
      el.classList.remove('tutorial-focus');
    });
  }

  private completeTutorial(): void {
    this.tutorialStep = -1;
    this.save.tutorialCompleted = true;
    this.tutorialBanner.classList.add('hidden');
    this.clearTutorialHighlight();
    this.persistSave();
  }

  private drainConceptQueue(): void {
    if (this.conceptQueue.length === 0) return;
    if (!this.conceptModal.classList.contains('hidden')) return;
    const nextId = this.conceptQueue.shift()!;
    this.showConceptPopupNow(nextId);
  }

  private showConceptPopupNow(conceptId: string): void {
    const c = CONCEPT_POPUPS[conceptId];
    if (!c) return;
    if (!this.save.seenConcepts.includes(conceptId)) {
      this.save.seenConcepts.push(conceptId);
      this.persistSave();
    }
    this.conceptKicker.textContent = c.category;
    this.conceptTitle.textContent = c.title;
    this.conceptSummary.textContent = c.summary;
    this.conceptAnalogy.textContent = c.analogy;
    this.conceptWhy.textContent = c.whyItMatters;
    this.conceptModal.classList.remove('hidden');
    this.audio.playPopup();
  }

  private attemptVerifyRedshift(): void {
    if (!this.activeCase || this.redshiftVerified) return;

    const diff = Math.abs(this.sliderZ - this.activeCase.trueRedshift);
    if (diff <= this.activeCase.redshiftTolerance) {
      this.redshiftVerified = true;
      this.sliderZ = this.activeCase.trueRedshift;
      this.zSlider.value = this.activeCase.trueRedshift.toFixed(1);
      this.zSlider.disabled = true;
      this.btnVerifyZ.disabled = true;
      this.btnVerifyZ.textContent = 'VERIFIED ✓';
      this.audio.playLock();

      if (this.tutorialStep === 0 || this.tutorialStep === 1) {
        this.setTutorialStep(2);
      }

      // Show Bursty Star Formation concept popup on Case 1 once redshift is locked
      if (
        this.activeCase.index === 0 &&
        !this.save.seenConcepts.includes('bursty_sf')
      ) {
        this.conceptQueue.push('bursty_sf');
        this.drainConceptQueue();
      }

      this.renderModelButtons();
      this.refreshSpectrumAndModels();
      this.syncWindowState();
    } else {
      this.audio.playWrong();
      const direction =
        this.sliderZ < this.activeCase.trueRedshift ? 'higher (right)' : 'lower (left)';
      this.zStatusPill.className = 'status-pill status-open';
      this.zStatusPill.textContent = `SLIDE ${direction.toUpperCase()}`;
    }
  }

  private renderModelButtons(): void {
    if (!this.activeCase) return;
    this.modelList.innerHTML = '';

    const availableModels = PHYSICS_MODELS.filter(
      (m) => m.unlockCaseIndex <= this.activeCase!.index,
    );

    availableModels.forEach((m) => {
      const isOn = this.activeModels.has(m.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `model-btn${isOn ? ' active' : ''}`;
      btn.disabled = !this.redshiftVerified || this.caseSolvedThisSession;

      btn.innerHTML = `
        <span class="model-toggle-dot">${isOn ? '✓' : ''}</span>
        <span class="model-info">
          <span class="model-name-row">
            <span class="model-name">${m.name}</span>
            <span class="model-badge" style="color:${m.color}">${m.badge}</span>
          </span>
          <span class="model-desc">${m.plainExplanation}</span>
        </span>
      `;

      btn.addEventListener('click', () => {
        if (!this.redshiftVerified || this.caseSolvedThisSession) return;
        this.toggleModel(m.id);
      });

      this.modelList.appendChild(btn);
    });
  }

  private toggleModel(id: ModelId): void {
    if (id === 'standard') {
      // Standard baseline is mutually exclusive with refinements
      this.activeModels.clear();
      this.activeModels.add('standard');
      this.audio.playToggle(true);
    } else {
      this.activeModels.delete('standard');
      if (this.activeModels.has(id)) {
        this.activeModels.delete(id);
        this.audio.playToggle(false);
        if (this.activeModels.size === 0) {
          this.activeModels.add('standard');
        }
      } else {
        this.activeModels.add(id);
        this.audio.playToggle(true);
      }
    }

    this.renderModelButtons();
    this.refreshSpectrumAndModels();
    this.syncWindowState();
  }

  private refreshSpectrumAndModels(): void {
    if (!this.activeCase) return;

    const fit = evaluateSpectrumFit(
      this.activeCase,
      this.sliderZ,
      this.activeModels,
      this.redshiftVerified,
    );
    this.currentFit = fit;

    // Update redshift readout
    const breakUm = this.redshiftVerified
      ? fit.lymanBreakObservedUm
      : fit.lymanBreakSliderUm;
    this.zReadout.textContent = `Redshift z = ${this.sliderZ.toFixed(1)} | Break = ${breakUm.toFixed(2)} μm`;

    const isAligned =
      Math.abs(this.sliderZ - this.activeCase.trueRedshift) <=
      this.activeCase.redshiftTolerance;

    if (this.redshiftVerified) {
      this.zStatusPill.className = 'status-pill status-solved';
      this.zStatusPill.textContent = `LOCKED z=${this.activeCase.trueRedshift.toFixed(1)} ✓`;
    } else if (isAligned) {
      this.zStatusPill.className = 'status-pill status-solved';
      this.zStatusPill.textContent = 'CLIFF ALIGNED — CLICK VERIFY!';
    } else {
      this.zStatusPill.className = 'status-pill status-open';
      this.zStatusPill.textContent = 'ALIGN LYMAN CLIFF';
    }

    // Update Model Fit meter
    if (!this.redshiftVerified) {
      this.fitPct.textContent = '—';
      this.fitChisq.textContent = '—';
      this.fitBarFill.style.width = '0%';
      this.fitBarFill.classList.remove('matched');
    } else {
      this.fitPct.textContent = `${fit.fitPercent}%`;
      this.fitChisq.textContent = fit.chiSq.toFixed(2);
      this.fitBarFill.style.width = `${fit.fitPercent}%`;
      this.fitBarFill.classList.toggle('matched', fit.isMatch);
    }
    this.fitDiagnostic.textContent = fit.diagnostic;

    if (fit.isMatch && !this.lastFitWasMatch) {
      this.audio.playFitGood();
      if (this.tutorialStep === 2) {
        this.setTutorialStep(3);
      }
    }
    this.lastFitWasMatch = fit.isMatch;

    // Update Verdict Panel unlock state
    this.updateVerdictPanel(fit.isMatch);

    // Draw spectrograph immediately
    renderSpectrographCanvas(
      this.specCanvas,
      this.activeCase,
      fit,
      this.sliderZ,
      this.redshiftVerified,
      this.simTime,
    );
  }

  private updateVerdictPanel(unlocked: boolean): void {
    if (!this.activeCase) return;

    if (!unlocked && !this.caseSolvedThisSession) {
      this.verdictStatusTag.className = 'status-pill status-locked';
      this.verdictStatusTag.textContent = 'LOCKED';
      this.verdictLockedMsg.classList.remove('hidden');
      this.verdictOptionsEl.classList.add('hidden');
      return;
    }

    this.verdictStatusTag.className = this.caseSolvedThisSession
      ? 'status-pill status-solved'
      : 'status-pill status-open';
    this.verdictStatusTag.textContent = this.caseSolvedThisSession
      ? 'VERDICT SEALED ✓'
      : 'READY TO STAMP';
    this.verdictLockedMsg.classList.add('hidden');
    this.verdictOptionsEl.classList.remove('hidden');

    // Render options only if not already rendered for this case
    if (this.verdictOptionsEl.dataset.caseId !== this.activeCase.id) {
      this.verdictOptionsEl.dataset.caseId = this.activeCase.id;
      this.verdictOptionsEl.innerHTML = '';

      this.activeCase.verdictOptions.forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'verdict-btn';
        btn.textContent = opt.label;
        btn.addEventListener('click', () => this.submitVerdict(opt.id, btn));
        this.verdictOptionsEl.appendChild(btn);
      });
    }
  }

  private submitVerdict(optionId: string, clickedBtn: HTMLButtonElement): void {
    if (!this.activeCase || this.caseSolvedThisSession) return;

    const opt = this.activeCase.verdictOptions.find((o) => o.id === optionId);
    if (!opt) return;

    const attempts = (this.save.caseAttempts[this.activeCase.id] || 0) + 1;
    this.save.caseAttempts[this.activeCase.id] = attempts;

    if (opt.isCorrect) {
      this.caseSolvedThisSession = true;
      clickedBtn.classList.add('correct');
      this.verdictOptionsEl
        .querySelectorAll('button')
        .forEach((b) => ((b as HTMLButtonElement).disabled = true));

      this.audio.playStamp();

      const firstTimeSolve = !this.save.solvedCaseIds.includes(this.activeCase.id);
      if (firstTimeSolve) {
        this.save.solvedCaseIds.push(this.activeCase.id);
        const earned = attempts === 1 ? 100 : 75;
        this.save.score += earned;
      }

      if (this.tutorialStep >= 0) {
        this.completeTutorial();
      }

      this.persistSave();
      this.updateHud();
      this.renderModelButtons();

      const nextCase = GALAXY_CASES[this.activeCase.index + 1];
      const allSolved = this.save.solvedCaseIds.length >= GALAXY_CASES.length;

      this.verdictFeedbackEl.className = 'verdict-feedback good';
      this.verdictFeedbackEl.classList.remove('hidden');
      this.verdictFeedbackEl.innerHTML = `
        <div class="stamp-banner">VERDICT STAMPED // CLICKBAIT DEBUNKED</div>
        <div>${opt.feedback}</div>
        <div class="takeaway-box"><strong>KEY SCIENCE:</strong> ${this.activeCase.takeaway}</div>
        <div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap;">
          ${
            allSolved
              ? `<button id="btn-after-summary" class="btn-emerald btn-sm">VIEW CLINIC REPORT</button>`
              : nextCase
                ? `<button id="btn-after-next" class="btn-emerald btn-sm">NEXT CASE: ${nextCase.code.split('//')[1].trim()} →</button>`
                : ''
          }
          <button id="btn-after-desk" class="btn-ghost btn-sm">CASE DESK</button>
        </div>
      `;

      document.getElementById('btn-after-desk')?.addEventListener('click', () => {
        this.audio.playToggle(false);
        this.showDesk();
      });
      document.getElementById('btn-after-next')?.addEventListener('click', () => {
        this.audio.playToggle(true);
        if (nextCase) this.openCase(nextCase.id, false);
      });
      document.getElementById('btn-after-summary')?.addEventListener('click', () => {
        this.audio.playPopup();
        this.showSummaryModal();
      });

      this.verdictStatusTag.className = 'status-pill status-solved';
      this.verdictStatusTag.textContent = 'VERDICT SEALED ✓';
      this.syncWindowState();
    } else {
      this.audio.playWrong();
      clickedBtn.classList.add('wrong');
      clickedBtn.disabled = true;

      this.verdictFeedbackEl.className = 'verdict-feedback bad';
      this.verdictFeedbackEl.classList.remove('hidden');
      this.verdictFeedbackEl.innerHTML = `
        <strong>Not quite!</strong> ${opt.feedback}
      `;
    }
  }

  private showSummaryModal(): void {
    this.screen = 'summary';
    const solved = this.save.solvedCaseIds.length;
    this.sumSolved.textContent = `${solved}/${GALAXY_CASES.length}`;
    this.sumScore.textContent = String(this.save.score);
    this.sumRank.textContent = getClinicRank(solved, this.save.score);
    this.summaryModal.classList.remove('hidden');
    this.syncWindowState();
  }

  private renderGlossary(): void {
    this.glossaryList.innerHTML = GLOSSARY_TERMS.map(
      (g) => `
      <div class="glossary-item">
        <div class="glossary-head">
          <span class="glossary-term">${g.term}</span>
          <span class="glossary-cat">${g.category}</span>
        </div>
        <div class="glossary-def">${g.simpleDef}</div>
        <div class="glossary-analogy"><em>Analogy:</em> ${g.analogy}</div>
      </div>
    `,
    ).join('');
  }

  private updateHud(): void {
    const solved = this.save.solvedCaseIds.length;
    this.hudCases.textContent = `${solved}/${GALAXY_CASES.length}`;
    this.hudScore.textContent = String(this.save.score);
    this.hudRank.textContent = getClinicRank(solved, this.save.score);
  }

  private stepSimulation(dt: number): void {
    this.simTime += dt;
    this.bg.update(dt);
    this.bg.render(this.screen === 'title');

    if (this.screen === 'case' && this.activeCase && this.currentFit) {
      renderSpectrographCanvas(
        this.specCanvas,
        this.activeCase,
        this.currentFit,
        this.sliderZ,
        this.redshiftVerified,
        this.simTime,
      );
    }
  }

  private loop(nowMs: number): void {
    const dt = Math.min(0.05, Math.max(0, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;

    if (!this.paused) {
      this.stepSimulation(dt);
    }
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  private syncWindowState(): void {
    if (!window.game) return;
    const mappedScreen =
      this.screen === 'title'
        ? 'title'
        : this.screen === 'summary'
          ? 'gameover'
          : 'playing';
    window.game.state = {
      screen: mappedScreen,
      score: this.save.score,
      lives: 3,
      player: {
        rank: getClinicRank(this.save.solvedCaseIds.length, this.save.score),
        solvedCount: this.save.solvedCaseIds.length,
        totalCases: GALAXY_CASES.length,
        activeCaseId: this.activeCase ? this.activeCase.id : null,
        sliderZ: this.sliderZ,
        redshiftVerified: this.redshiftVerified,
        modelFitPercent: this.currentFit ? this.currentFit.fitPercent : 0,
      },
    };
  }

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: 'title',
        score: 0,
        lives: 3,
        player: {
          rank: getClinicRank(0, 0),
          solvedCount: 0,
          totalCases: GALAXY_CASES.length,
          activeCaseId: null,
          sliderZ: 6.0,
          redshiftVerified: false,
          modelFitPercent: 0,
        },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(dt);
        }
        this.syncWindowState();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
        this.lastFrameMs = performance.now();
      },
    };
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.unsubscribeAutoSave?.();
  }
}

document.fonts.ready.finally(() => {
  new RedshiftClinicGame();
});
