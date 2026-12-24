import {
  deleteState,
  loadState,
  registerAutoSave,
  saveState,
} from '@pillowfort/web-kit/platform';
import { CosmicAudio } from './audio';
import {
  DEFAULT_BUDGET,
  ERAS,
  ERA_BY_ID,
  MAX_TIMELINE_EXP,
  MILESTONES,
  MIN_TIMELINE_EXP,
  TOTAL_SENSORS,
  TUTORIAL_STEPS,
  getEraForExponent,
} from './data';
import { CosmicRenderer } from './renderer';
import type {
  BudgetAllocation,
  EraId,
  GameHandle,
  GameScreen,
  GameStateSnapshot,
  ModalType,
  SaveState,
} from './types';
import { CosmicUI } from './ui';

const SAVE_KEY = 'deep_time_archivist_save_v1';

const DEFAULT_SAVE: SaveState = {
  schemaVersion: 1,
  placedIds: [],
  seenConcepts: [],
  budget: { ...DEFAULT_BUDGET },
  score: 0,
  tutorialDone: false,
  cameraExp: 10.2,
};

class DeepTimeGame {
  private canvas: HTMLCanvasElement;
  private renderer: CosmicRenderer;
  private audio: CosmicAudio;
  private ui: CosmicUI;

  private screen: GameScreen = 'title';
  private tutorialStep = 0;
  private tutorialTransition = 0;
  private cameraExp = 10.2;
  private targetCameraExp = 10.2;
  private zoom = 1.45;
  private targetZoom = 1.45;
  private time = 0;
  private paused = false;

  private placedIds = new Set<string>();
  private seenConcepts = new Set<string>();
  private budget: BudgetAllocation = { ...DEFAULT_BUDGET };
  private score = 0;
  private tutorialDone = false;

  private selectedMilestoneId: string | null = null;
  private activeModal: ModalType = null;
  private pendingConceptId: string | null = null;

  // Pointer & drag state
  private isPanning = false;
  private panStartX = 0;
  private panStartExp = 10.2;
  private panMoved = false;
  private dragPointer = { x: 0, y: 0, active: false };
  private hoverExp: number | null = null;

  private lastFrameMs = 0;
  private rafId = 0;

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.renderer = new CosmicRenderer(this.canvas);
    this.audio = new CosmicAudio();
    this.ui = new CosmicUI({
      onStartNew: () => this.startGame(false),
      onContinue: () => this.startGame(true),
      onTutorialNext: () => this.advanceTutorial(),
      onTutorialSkip: () => this.finishTutorial(),
      onSelectMilestone: (id) => this.selectMilestone(id),
      onStartCardDrag: (id, x, y) => this.beginCardDrag(id, x, y),
      onJumpToEra: (eraId) => this.jumpToEra(eraId),
      onJumpToExp: (exp) => this.jumpToExponent(exp),
      onZoom: (factor) => this.zoomBy(factor),
      onOpenModal: (modal) => this.openModal(modal),
      onCloseModal: () => this.closeModal(),
      onToggleMute: () => this.toggleMute(),
      onAdjustBudget: (eraId, delta) => this.adjustBudget(eraId, delta),
      onResetRun: () => this.resetRun(),
      onClickSound: () => this.audio.playClick(),
    });

    this.bindInputs();
    this.registerWindowHandle();
    this.hydrateSave();
    this.startLoop();
  }

  private async hydrateSave(): Promise<void> {
    try {
      const raw = await loadState<SaveState>(SAVE_KEY, DEFAULT_SAVE);
      if (raw && typeof raw === 'object') {
        const placed = Array.isArray(raw.placedIds)
          ? raw.placedIds.filter((id) => MILESTONES.some((m) => m.id === id))
          : [];
        const seen = Array.isArray(raw.seenConcepts) ? raw.seenConcepts : [];
        const b = raw.budget && typeof raw.budget === 'object' ? raw.budget : DEFAULT_BUDGET;
        const total =
          (Number(b.stelliferous) || 0) +
          (Number(b.degenerate) || 0) +
          (Number(b.blackhole) || 0) +
          (Number(b.dark) || 0);

        this.placedIds = new Set(placed);
        this.seenConcepts = new Set(seen);
        this.budget =
          total === TOTAL_SENSORS
            ? {
                stelliferous: Number(b.stelliferous) || 0,
                degenerate: Number(b.degenerate) || 0,
                blackhole: Number(b.blackhole) || 0,
                dark: Number(b.dark) || 0,
              }
            : { ...DEFAULT_BUDGET };
        this.score = Number.isFinite(raw.score) ? raw.score : 0;
        this.tutorialDone = Boolean(raw.tutorialDone);
        this.cameraExp = Number.isFinite(raw.cameraExp)
          ? Math.max(MIN_TIMELINE_EXP, Math.min(MAX_TIMELINE_EXP, raw.cameraExp))
          : 10.2;
        this.targetCameraExp = this.cameraExp;

        if (this.placedIds.size > 0 || this.tutorialDone) {
          this.ui.setHasSave(true);
        }
      }
    } catch {
      // Ignore storage errors and keep defaults
    }

    registerAutoSave(() => this.buildSaveSnapshot(), {
      intervalMs: 12000,
      key: SAVE_KEY,
    });
  }

  private buildSaveSnapshot(): SaveState {
    return {
      schemaVersion: 1,
      placedIds: Array.from(this.placedIds),
      seenConcepts: Array.from(this.seenConcepts),
      budget: { ...this.budget },
      score: this.score,
      tutorialDone: this.tutorialDone,
      cameraExp: Math.round(this.cameraExp * 100) / 100,
    };
  }

  private persistNow(): void {
    void saveState(SAVE_KEY, this.buildSaveSnapshot());
  }

  private bindInputs(): void {
    window.addEventListener('resize', () => this.renderer.resize());

    this.canvas.addEventListener('pointerdown', (e) => {
      void this.audio.unlockAndStart();
      if (this.screen !== 'playing' || this.activeModal) return;

      // Check if clicking an already-placed milestone to inspect its story
      const hit = this.renderer.hitTestPlacedMilestone(e.clientX, e.clientY, this.getRenderState());
      if (hit && !this.selectedMilestoneId) {
        this.audio.playClick();
        this.activeModal = 'story';
        this.ui.openStoryModal(hit, false);
        return;
      }

      // If a milestone card is selected (tap-to-place mode), tapping near timeline places it!
      if (this.selectedMilestoneId && !this.dragPointer.active) {
        const ty = this.renderer.getTimelineY();
        if (Math.abs(e.clientY - ty) < 135) {
          const dropExp = this.renderer.screenXToExp(e.clientX, this.cameraExp, this.zoom);
          this.attemptPlacement(this.selectedMilestoneId, dropExp);
          return;
        }
      }

      this.isPanning = true;
      this.panStartX = e.clientX;
      this.panStartExp = this.targetCameraExp;
      this.panMoved = false;
      this.canvas.classList.add('dragging');
      this.canvas.setPointerCapture?.(e.pointerId);
    });

    window.addEventListener('pointermove', (e) => {
      if (this.screen !== 'playing') return;

      if (this.dragPointer.active && this.selectedMilestoneId) {
        this.dragPointer.x = e.clientX;
        this.dragPointer.y = e.clientY;
        this.hoverExp = this.renderer.screenXToExp(e.clientX, this.cameraExp, this.zoom);
        return;
      }

      if (this.isPanning) {
        const dx = e.clientX - this.panStartX;
        if (Math.abs(dx) > 4) this.panMoved = true;
        const pxPerExp = this.renderer.getPixelsPerExponent(this.zoom);
        this.targetCameraExp = this.clampExp(this.panStartExp - dx / pxPerExp);
        this.cameraExp = this.targetCameraExp;
        this.syncHud();
        return;
      }

      if (this.selectedMilestoneId && !this.activeModal) {
        this.hoverExp = this.renderer.screenXToExp(e.clientX, this.cameraExp, this.zoom);
      } else {
        this.hoverExp = null;
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (this.dragPointer.active && this.selectedMilestoneId) {
        const ty = this.renderer.getTimelineY();
        const droppedOnCanvas = e.clientY < window.innerHeight - 135 && Math.abs(e.clientY - ty) < 180;
        const id = this.selectedMilestoneId;
        this.dragPointer.active = false;
        if (droppedOnCanvas) {
          const dropExp = this.renderer.screenXToExp(e.clientX, this.cameraExp, this.zoom);
          this.attemptPlacement(id, dropExp);
        }
        return;
      }

      if (this.isPanning) {
        this.isPanning = false;
        this.canvas.classList.remove('dragging');
      }
    });

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.screen !== 'playing' || this.activeModal) return;
        e.preventDefault();
        if (e.ctrlKey || Math.abs(e.deltaY) > Math.abs(e.deltaX) * 1.4) {
          const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
          this.zoomBy(factor, false);
        } else {
          const pxPerExp = this.renderer.getPixelsPerExponent(this.zoom);
          this.targetCameraExp = this.clampExp(this.targetCameraExp + e.deltaX / pxPerExp);
        }
      },
      { passive: false },
    );

    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startGame(false);
        return;
      }
      if (this.screen === 'tutorial' && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight')) {
        e.preventDefault();
        this.advanceTutorial();
        return;
      }
      if (this.screen !== 'playing') return;

      if (e.key === 'Escape') {
        if (this.activeModal) this.closeModal();
        else this.selectMilestone(null);
        return;
      }
      if (this.activeModal) return;

      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.targetCameraExp = this.clampExp(this.targetCameraExp + 2.5 / this.zoom);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.targetCameraExp = this.clampExp(this.targetCameraExp - 2.5 / this.zoom);
      } else if (e.key === '+' || e.key === '=') {
        this.zoomBy(1.25);
      } else if (e.key === '-' || e.key === '_') {
        this.zoomBy(1 / 1.25);
      } else if (e.key === 'c' || e.key === 'C') {
        this.openModal('calculator');
      } else if (e.key === 'b' || e.key === 'B') {
        this.openModal('budget');
      } else if (e.key === 'g' || e.key === 'G') {
        this.openModal('glossary');
      } else if (e.key === 'm' || e.key === 'M') {
        this.toggleMute();
      }
    });
  }

  private clampExp(exp: number): number {
    return Math.max(MIN_TIMELINE_EXP, Math.min(MAX_TIMELINE_EXP, exp));
  }

  startGame(skipTutorial = false): void {
    void this.audio.unlockAndStart();
    this.audio.playWhoosh(true);
    this.ui.setMuteLabel(this.audio.isMuted());

    if (skipTutorial || this.tutorialDone) {
      this.finishTutorial();
    } else {
      this.screen = 'tutorial';
      this.tutorialStep = 0;
      const step = TUTORIAL_STEPS[0];
      this.targetCameraExp = step.cameraExp;
      this.targetZoom = step.zoomScale;
      this.ui.setScreen('tutorial', 0);
    }
  }

  private advanceTutorial(): void {
    this.audio.playWhoosh(true);
    this.tutorialStep++;
    if (this.tutorialStep >= TUTORIAL_STEPS.length) {
      this.finishTutorial();
      return;
    }
    const step = TUTORIAL_STEPS[this.tutorialStep];
    this.targetCameraExp = step.cameraExp;
    this.targetZoom = step.zoomScale;
    this.ui.setScreen('tutorial', this.tutorialStep);
  }

  private finishTutorial(): void {
    this.tutorialDone = true;
    this.screen = 'playing';
    this.targetCameraExp = 10.2;
    this.targetZoom = 1.45;
    this.ui.setScreen('playing', this.tutorialStep);
    this.syncHud();
    this.ui.renderMilestoneTray(this.placedIds, this.selectedMilestoneId, this.budget);
    this.persistNow();

    if (!this.seenConcepts.has('logarithmic_scale')) {
      this.triggerConceptPopup('logarithmic_scale');
    }
  }

  private selectMilestone(id: string | null): void {
    this.selectedMilestoneId = id;
    this.canvas.classList.toggle('placing', Boolean(id));
    this.audio.playClick();
    this.ui.renderMilestoneTray(this.placedIds, this.selectedMilestoneId, this.budget);
    if (id) {
      const m = MILESTONES.find((item) => item.id === id);
      if (m) {
        this.ui.showFeedback(`Clue: ${m.clue}`, 'hint', 8000);
      }
    }
  }

  private beginCardDrag(id: string, x: number, y: number): void {
    this.selectedMilestoneId = id;
    this.dragPointer = { x, y, active: true };
    this.hoverExp = this.renderer.screenXToExp(x, this.cameraExp, this.zoom);
  }

  attemptPlacement(id: string, dropExp: number): boolean {
    const m = MILESTONES.find((item) => item.id === id);
    if (!m || this.placedIds.has(m.id)) return false;

    const era = ERA_BY_ID[m.eraId];
    const diff = dropExp - m.targetExp;

    if (Math.abs(diff) <= m.tolerance) {
      // Accurate placement!
      this.placedIds.add(m.id);
      this.selectedMilestoneId = null;
      this.canvas.classList.remove('placing');
      this.score += 100;
      this.audio.playChime(era.index);
      this.renderer.spawnCelebration(m.targetExp, this.cameraExp, this.zoom, era.accentColor);
      this.targetCameraExp = m.targetExp;

      this.syncHud();
      this.ui.renderMilestoneTray(this.placedIds, null, this.budget);
      this.persistNow();

      // Queue concept popup if this milestone introduces a brand-new concept
      if (m.conceptTrigger && !this.seenConcepts.has(m.conceptTrigger)) {
        this.pendingConceptId = m.conceptTrigger;
      }

      // Check if Stelliferous era just finished -> introduce Observatory Budget if unseen
      const stelliferousDone = MILESTONES.filter((x) => x.eraId === 'stelliferous').every((x) =>
        this.placedIds.has(x.id),
      );
      if (stelliferousDone && !this.seenConcepts.has('observatory_budget')) {
        this.pendingConceptId = 'observatory_budget';
      }

      if (this.placedIds.size === MILESTONES.length) {
        this.audio.playFanfare();
        this.activeModal = 'complete';
        this.ui.openCompleteModal(this.score);
      } else {
        this.activeModal = 'story';
        this.ui.openStoryModal(m, true);
      }
      return true;
    }

    // Off-scale placement: gentle encouraging nudge + directional hint
    this.audio.playNudge();
    const hint = diff < 0 ? m.hintTooEarly : m.hintTooLate;
    this.ui.showFeedback(`Placed at 10^${dropExp.toFixed(1)} — ${hint}`, 'hint', 7500);
    return false;
  }

  private triggerConceptPopup(conceptId: string): void {
    if (this.seenConcepts.has(conceptId)) return;
    this.seenConcepts.add(conceptId);
    this.activeModal = 'concept';
    this.ui.openConceptModal(conceptId);
    this.persistNow();
  }

  jumpToEra(eraId: EraId): void {
    const era = ERA_BY_ID[eraId];
    if (!era) return;
    this.audio.playWhoosh(era.startExp >= this.cameraExp);
    const mid =
      eraId === 'stelliferous'
        ? 10.5
        : eraId === 'degenerate'
          ? 24.0
          : eraId === 'blackhole'
            ? 68.0
            : 103.5;
    this.targetCameraExp = mid;
    this.targetZoom = eraId === 'stelliferous' ? 1.5 : eraId === 'dark' ? 1.3 : 0.72;

    if (this.budget[eraId] < era.minSensors) {
      this.ui.showFeedback(
        `${era.name} needs ${era.minSensors} Observatory Sensors in your Budget to unlock its milestones!`,
        'hint',
        6000,
      );
    } else if (!this.seenConcepts.has(era.conceptId)) {
      this.triggerConceptPopup(era.conceptId);
    }
  }

  jumpToExponent(exp: number): void {
    this.audio.playWhoosh(exp >= this.cameraExp);
    this.targetCameraExp = this.clampExp(exp);
    this.targetZoom = exp < 15 ? 1.55 : 0.95;
  }

  zoomBy(factor: number, playSound = true): void {
    this.targetZoom = Math.max(0.32, Math.min(3.4, this.targetZoom * factor));
    if (playSound) this.audio.playWhoosh(factor > 1);
  }

  openModal(modal: ModalType): void {
    this.audio.playClick();
    this.activeModal = modal;
    if (modal === 'calculator') {
      this.seenConcepts.add('cosmic_calculator');
      this.ui.openCalculatorModal();
    } else if (modal === 'budget') {
      this.seenConcepts.add('observatory_budget');
      this.ui.openBudgetModal(this.budget);
    } else if (modal === 'glossary') {
      this.ui.openGlossaryModal();
    } else if (modal === 'complete') {
      this.ui.openCompleteModal(this.score);
    }
  }

  closeModal(): void {
    this.audio.playClick();
    this.activeModal = null;
    this.ui.closeModal();

    if (this.pendingConceptId && !this.seenConcepts.has(this.pendingConceptId)) {
      const nextConcept = this.pendingConceptId;
      this.pendingConceptId = null;
      this.triggerConceptPopup(nextConcept);
    }
  }

  private adjustBudget(eraId: EraId, delta: number): void {
    const used =
      this.budget.stelliferous +
      this.budget.degenerate +
      this.budget.blackhole +
      this.budget.dark;
    const nextVal = this.budget[eraId] + delta;
    if (nextVal < 0) return;
    if (delta > 0 && used >= TOTAL_SENSORS) return;

    this.budget[eraId] = nextVal;
    this.audio.playClick();
    this.ui.openBudgetModal(this.budget);
    this.syncHud();
    this.ui.renderMilestoneTray(this.placedIds, this.selectedMilestoneId, this.budget);
    this.persistNow();
  }

  private toggleMute(): void {
    const muted = this.audio.toggleMute();
    this.ui.setMuteLabel(muted);
  }

  private async resetRun(): Promise<void> {
    this.placedIds.clear();
    this.seenConcepts.clear();
    this.budget = { ...DEFAULT_BUDGET };
    this.score = 0;
    this.selectedMilestoneId = null;
    this.cameraExp = 10.2;
    this.targetCameraExp = 10.2;
    this.zoom = 1.45;
    this.targetZoom = 1.45;
    this.closeModal();
    await deleteState(SAVE_KEY);
    this.syncHud();
    this.ui.renderMilestoneTray(this.placedIds, null, this.budget);
    this.ui.showFeedback('Fresh Cosmic Archive started! Ready to chart deep time.', 'success', 4500);
  }

  private syncHud(): void {
    const era = getEraForExponent(this.cameraExp);
    this.audio.setEraMood(era.id);

    // Highlight budget button if any remaining unplaced milestones are locked
    const hasLockedRemaining = MILESTONES.some(
      (m) => !this.placedIds.has(m.id) && this.budget[m.eraId] < ERA_BY_ID[m.eraId].minSensors,
    );
    const hasUnlockedRemaining = MILESTONES.some(
      (m) => !this.placedIds.has(m.id) && this.budget[m.eraId] >= ERA_BY_ID[m.eraId].minSensors,
    );

    this.ui.updateHud(
      this.cameraExp,
      this.placedIds.size,
      this.score,
      this.budget,
      hasLockedRemaining && !hasUnlockedRemaining,
    );
  }

  private getRenderState() {
    return {
      screen: this.screen,
      cameraExp: this.cameraExp,
      zoom: this.zoom,
      time: this.time,
      placedIds: this.placedIds,
      selectedMilestoneId: this.selectedMilestoneId,
      dragPointer: this.dragPointer,
      hoverExp: this.hoverExp,
      tutorialStep: this.tutorialStep,
      tutorialTransition: this.tutorialTransition,
      budget: this.budget,
    };
  }

  step(dt: number): void {
    const clampedDt = Math.min(0.08, Math.max(0, dt));
    this.time += clampedDt;

    // Smooth camera & zoom interpolation
    const prevExp = this.cameraExp;
    const lerpRate = Math.min(1, clampedDt * 8.5);
    this.cameraExp += (this.targetCameraExp - this.cameraExp) * lerpRate;
    this.zoom += (this.targetZoom - this.zoom) * lerpRate;

    this.renderer.updateParticles(clampedDt);

    if (this.screen === 'playing' && Math.abs(this.cameraExp - prevExp) > 0.01) {
      this.syncHud();
    }

    this.renderer.render(this.getRenderState());
  }

  private startLoop(): void {
    this.lastFrameMs = performance.now();
    const tick = (now: number) => {
      const dt = (now - this.lastFrameMs) / 1000;
      this.lastFrameMs = now;
      if (!this.paused) {
        this.step(dt);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private getSnapshot(): GameStateSnapshot {
    const era = getEraForExponent(this.cameraExp);
    return {
      screen: this.screen,
      score: this.score,
      placedCount: this.placedIds.size,
      totalMilestones: MILESTONES.length,
      currentExponent: Math.round(this.cameraExp * 100) / 100,
      currentEra: era.id,
      zoom: Math.round(this.zoom * 100) / 100,
      activeModal: this.activeModal,
      tutorialStep: this.tutorialStep,
      selectedMilestoneId: this.selectedMilestoneId,
      budget: { ...this.budget },
      lives: 3,
      player: {
        x: Math.round(this.cameraExp * 100) / 100,
        y: 0,
        exponent: Math.round(this.cameraExp * 100) / 100,
      },
    };
  }

  private registerWindowHandle(): void {
    const handle: GameHandle = {
      get state() {
        return gameInstance.getSnapshot();
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.step(dt);
        }
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
        this.lastFrameMs = performance.now();
      },
      startGame: (skipTutorial = false) => this.startGame(skipTutorial),
      jumpToExponent: (exp: number) => {
        this.cameraExp = this.clampExp(exp);
        this.targetCameraExp = this.cameraExp;
        this.syncHud();
        this.renderer.render(this.getRenderState());
      },
      openModal: (modal: ModalType) => this.openModal(modal),
      placeMilestoneForTest: (id: string, exp: number) => this.attemptPlacement(id, exp),
    };
    const gameInstance = this;
    window.game = handle;
  }
}

async function boot(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font promise rejects
    }
  }
  new DeepTimeGame();
}

void boot();
