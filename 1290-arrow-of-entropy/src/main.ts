import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { GameAudio } from './audio';
import { EntropyRenderer } from './renderer';
import { EntropySimulation } from './simulation';
import { STAGES, TUTORIAL_STEP2_MENTOR, TUTORIAL_STEP3_MENTOR } from './stages';
import { GameSaveData, ScreenMode, StageConfig, StageId } from './types';

const DEFAULT_SAVE: GameSaveData = {
  schemaVersion: 1,
  completedStages: [],
  bestScore: 0,
  lastStageIndex: 0,
};

const VALID_STAGE_IDS = new Set<StageId>(STAGES.map((s) => s.id));

class ArrowOfEntropyApp {
  private audio = new GameAudio();
  private sim: EntropySimulation;
  private renderer: EntropyRenderer;
  private ui: import('./ui').GameUI;

  private screen: ScreenMode = 'title';
  private score = 0;
  private saveData: GameSaveData = structuredClone(DEFAULT_SAVE);
  private paused = false;
  private pointerDown = false;
  private pointerPos = { x: 0.5, y: 0.5 };
  private lastFrameTime = 0;
  private rafId = 0;
  private lastGamepadStep = 0;

  constructor(GameUIClass: typeof import('./ui').GameUI) {
    const simCanvas = document.getElementById('sim-canvas') as HTMLCanvasElement;
    const graphCanvas = document.getElementById('graph-canvas') as HTMLCanvasElement;
    const fulcrumCanvas = document.getElementById('fulcrum-canvas') as HTMLCanvasElement;

    this.sim = new EntropySimulation({
      onBounce: (spd) => this.audio.playBounce(spd),
      onBloomStart: () => this.audio.playBloom(),
      onStageClear: (stage, bonus) => this.handleStageClear(stage, bonus),
      onTutorialStepAdvance: (step) => {
        if (step === 2) {
          this.audio.playMentor();
          this.ui.showMentor(TUTORIAL_STEP2_MENTOR);
        }
      },
    });

    this.renderer = new EntropyRenderer(simCanvas, graphCanvas, fulcrumCanvas);

    this.ui = new GameUIClass({
      onStartNew: () => this.startFreshJourney(),
      onContinue: () => this.continueJourney(),
      onSpeedChange: (val) => {
        this.audio.unlockAndStartBgm();
        this.sim.speedControl = val;
        this.audio.playClick();
      },
      onOrderChange: (val) => {
        this.audio.unlockAndStartBgm();
        this.sim.orderWeight = val;
        this.audio.playClick();
      },
      onReverseToggle: () => {
        this.audio.unlockAndStartBgm();
        this.sim.toggleReverseTime();
        this.audio.playRewind();
      },
      onScramble: () => {
        this.audio.unlockAndStartBgm();
        this.sim.scrambleCurrentStage();
        this.ui.syncSliders(this.sim);
        this.audio.playClick();
      },
      onMentorDismiss: (cardId) => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        if (cardId === 'tutorial_drift') {
          this.sim.advanceTutorialToFulcrum();
          this.audio.playMentor();
          this.ui.showMentor(TUTORIAL_STEP3_MENTOR);
        }
      },
      onNextStage: () => this.goToNextStage(),
      onReplayStage: () => {
        this.sim.scrambleCurrentStage();
        this.ui.syncSliders(this.sim);
      },
      onSelectStage: (index) => this.beginStage(index, true),
      onToggleMute: () => {
        this.audio.toggleMute();
        this.ui.updateLiveHud(this.sim, this.score, this.audio.isMuted());
      },
    });

    this.bindCanvasPointer(simCanvas);
    this.bindKeyboard();
    this.bindResize();
    this.registerWindowHandle();
  }

  async boot(): Promise<void> {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    this.audio.init().catch(() => {});

    // Hydrate persistent save safely
    try {
      const raw = await loadState<Partial<GameSaveData>>('entropy_save_v1', DEFAULT_SAVE);
      if (raw && typeof raw === 'object') {
        const completed = Array.isArray(raw.completedStages)
          ? raw.completedStages.filter((id): id is StageId => VALID_STAGE_IDS.has(id as StageId))
          : [];
        const bestScore = Number.isFinite(raw.bestScore) ? Math.max(0, Number(raw.bestScore)) : 0;
        const lastStageIndex =
          Number.isFinite(raw.lastStageIndex) &&
          Number(raw.lastStageIndex) >= 0 &&
          Number(raw.lastStageIndex) < STAGES.length
            ? Number(raw.lastStageIndex)
            : 0;
        this.saveData = {
          schemaVersion: 1,
          completedStages: completed,
          bestScore,
          lastStageIndex,
        };
      }
    } catch {
      this.saveData = structuredClone(DEFAULT_SAVE);
    }

    this.ui.setContinueVisible(
      this.saveData.completedStages.length > 0 || this.saveData.lastStageIndex > 0,
    );
    this.ui.refreshStageSelect(this.saveData.completedStages, this.saveData.lastStageIndex);
    this.ui.applyStageChrome(this.sim.stage, this.sim);

    registerAutoSave(
      () => ({
        entropy_save_v1: {
          ...this.saveData,
          bestScore: Math.max(this.saveData.bestScore, this.score),
          lastStageIndex: this.sim.stage.index,
        },
      }),
      { intervalMs: 12000 },
    );

    this.renderer.resize();
    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame((now) => this.loop(now));
  }

  private startFreshJourney(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.score = 0;
    this.screen = 'playing';
    this.ui.hideTitle();
    this.beginStage(0, true);
  }

  private continueJourney(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.screen = 'playing';
    this.ui.hideTitle();
    this.beginStage(this.saveData.lastStageIndex, true);
  }

  private beginStage(index: number, showIntroMentor: boolean): void {
    const safeIdx = Math.max(0, Math.min(STAGES.length - 1, index));
    const stage = STAGES[safeIdx];
    this.screen = 'playing';
    this.ui.hideTitle();
    this.sim.loadStage(stage, false);
    this.ui.applyStageChrome(stage, this.sim);
    this.ui.refreshStageSelect(this.saveData.completedStages, safeIdx);
    this.saveData.lastStageIndex = safeIdx;
    this.persistSave();

    if (showIntroMentor) {
      this.audio.playMentor();
      this.ui.showMentor(stage.introMentor);
    }
  }

  private handleStageClear(stage: StageConfig, bonusScore: number): void {
    this.score += bonusScore;
    if (!this.saveData.completedStages.includes(stage.id)) {
      this.saveData.completedStages.push(stage.id);
    }
    this.saveData.bestScore = Math.max(this.saveData.bestScore, this.score);
    this.ui.refreshStageSelect(this.saveData.completedStages, stage.index);
    this.persistSave();

    this.audio.playClear();
    const isFinal = stage.index >= STAGES.length - 1;
    this.ui.showStageClear(stage, isFinal);
  }

  private goToNextStage(): void {
    const nextIdx = this.sim.stage.index + 1;
    if (nextIdx >= STAGES.length) {
      this.screen = 'gameover';
      this.ui.showPhilosopherSummary(this.score);
    } else {
      this.beginStage(nextIdx, true);
    }
  }

  private persistSave(): void {
    saveState('entropy_save_v1', this.saveData).catch(() => {});
  }

  private bindCanvasPointer(canvas: HTMLCanvasElement): void {
    const handlePointer = (e: PointerEvent) => {
      const coords = this.renderer.getChamberNormalizedCoords(e.clientX, e.clientY);
      if (!coords) return;
      this.pointerPos = coords;
      this.sim.applyTouchImpulse(coords.x, coords.y);
    };

    canvas.addEventListener('pointerdown', (e) => {
      this.audio.unlockAndStartBgm();
      this.pointerDown = true;
      canvas.setPointerCapture?.(e.pointerId);
      handlePointer(e);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!this.pointerDown) return;
      handlePointer(e);
    });

    const endPointer = () => {
      this.pointerDown = false;
    };
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startFreshJourney();
        return;
      }

      if (this.ui.isMentorOpen() && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) {
        e.preventDefault();
        this.ui.dismissActiveModal();
        return;
      }

      if (this.screen !== 'playing' || this.ui.isAnyModalOpen()) return;

      if (e.key === 'r' || e.key === 'R') {
        this.audio.unlockAndStartBgm();
        this.sim.toggleReverseTime();
        this.audio.playRewind();
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.sim.speedControl = Math.max(10, this.sim.speedControl - 4);
        this.ui.syncSliders(this.sim);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.sim.speedControl = Math.min(100, this.sim.speedControl + 4);
        this.ui.syncSliders(this.sim);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        this.sim.orderWeight = Math.min(100, this.sim.orderWeight + 4);
        this.ui.syncSliders(this.sim);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        this.sim.orderWeight = Math.max(0, this.sim.orderWeight - 4);
        this.ui.syncSliders(this.sim);
      } else if (e.key === 'm' || e.key === 'M') {
        this.audio.toggleMute();
      }
    });
  }

  private pollGamepad(now: number): void {
    if (this.screen !== 'playing' || this.ui.isAnyModalOpen()) return;
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads.find((p) => p && p.connected);
    if (!pad || now - this.lastGamepadStep < 90) return;

    const lx = pad.axes[0] ?? 0;
    const ly = pad.axes[1] ?? 0;
    let changed = false;
    if (Math.abs(lx) > 0.25) {
      this.sim.speedControl = Math.max(10, Math.min(100, this.sim.speedControl + lx * 4));
      changed = true;
    }
    if (Math.abs(ly) > 0.25) {
      this.sim.orderWeight = Math.max(0, Math.min(100, this.sim.orderWeight - ly * 4));
      changed = true;
    }
    if (pad.buttons[2]?.pressed) {
      this.sim.toggleReverseTime();
      this.audio.playRewind();
      changed = true;
    }
    if (changed) {
      this.lastGamepadStep = now;
      this.ui.syncSliders(this.sim);
    }
  }

  private bindResize(): void {
    const onResize = () => this.renderer.resize();
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
  }

  private stepSimulation(dt: number): void {
    // Pause particle drift while a modal is open during gameplay, but keep title demo alive
    const frozenByModal = this.screen === 'playing' && this.ui.isAnyModalOpen();
    if (!this.paused && !frozenByModal) {
      this.sim.step(dt);
    }
    this.renderer.render(this.sim);
    this.ui.updateLiveHud(this.sim, this.score, this.audio.isMuted());
    this.syncWindowState();
  }

  private loop(now: number): void {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;
    this.pollGamepad(now);
    this.stepSimulation(dt);
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private syncWindowState(): void {
    if (!window.game) return;
    const st = window.game.state;
    st.screen = this.screen;
    st.score = this.score;
    st.lives = 3;
    st.stageId = this.sim.stage.id;
    st.stageIndex = this.sim.stage.index;
    st.tutorialStep = this.sim.tutorialStep;
    st.entropy = Math.round(this.sim.entropy * 10) / 10;
    st.targetEntropy = this.sim.stage.targetEntropy;
    st.stability = Math.round(this.sim.stability * 100) / 100;
    st.bloomProgress = Math.round(this.sim.bloomProgress * 100) / 100;
    st.reversed = this.sim.reversed;
    st.speedControl = this.sim.speedControl;
    st.orderWeight = this.sim.orderWeight;
    st.mentorOpen = this.ui.isMentorOpen();
    st.player = { x: Math.round(this.pointerPos.x * 100), y: Math.round(this.pointerPos.y * 100) };
  }

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: this.screen,
        score: this.score,
        lives: 3,
        stageId: this.sim.stage.id,
        stageIndex: this.sim.stage.index,
        tutorialStep: this.sim.tutorialStep,
        entropy: this.sim.entropy,
        targetEntropy: this.sim.stage.targetEntropy,
        stability: this.sim.stability,
        bloomProgress: this.sim.bloomProgress,
        reversed: this.sim.reversed,
        speedControl: this.sim.speedControl,
        orderWeight: this.sim.orderWeight,
        mentorOpen: false,
        player: { x: 50, y: 50 },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(1 / 60);
        }
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startStage: (index: number) => {
        this.beginStage(index, false);
      },
      dismissModal: () => {
        this.ui.dismissActiveModal();
      },
    };
  }
}

import { GameUI } from './ui';

const app = new ArrowOfEntropyApp(GameUI);
app.boot();
