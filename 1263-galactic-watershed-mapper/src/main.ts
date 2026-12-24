import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { CosmographyAudio } from './audio';
import { getGlossaryById, TUTORIAL_STEPS } from './glossary';
import { LEVELS } from './levels';
import { CosmographyRenderer } from './renderer';
import {
  buildSectorField,
  createGalaxyParticles,
  sampleProbe,
  SectorFieldData,
  stepGalaxyParticles,
} from './simulation';
import {
  GalaxyParticle,
  GameHandle,
  GameStateSnapshot,
  ProbeReading,
  ScreenState,
  Stroke,
  ToolMode,
  ValidationResult,
  Vec2,
} from './types';
import { CosmographyUI } from './ui';
import { evaluateBoundary } from './validation';

interface SavedProgress {
  completedLevels: number[];
  unlockedConcepts: string[];
  tutorialCompleted: boolean;
}

class GalacticWatershedGame {
  private canvas: HTMLCanvasElement;
  private renderer: CosmographyRenderer;
  private audio: CosmographyAudio;
  private ui: CosmographyUI;

  private screen: ScreenState = 'title';
  private levelIndex = 0;
  private field: SectorFieldData;
  private particles: GalaxyParticle[] = [];

  private strokes: Stroke[] = [];
  private activeStroke: Stroke | null = null;
  private nextStrokeId = 1;

  private tool: ToolMode = 'draw';
  private hubbleSubtracted = true;
  private hubbleFactor = 0; // animated 0..1 (1 = Hubble expansion visible)

  private pointerDown = false;
  private pointerWorld: Vec2 | null = null;
  private probeReading: ProbeReading | null = null;

  private validation: ValidationResult | null = null;
  private validationFlash = 0;
  private showMissedHints = false;
  private liveAccuracy = 0;

  private tutorialActive = false;
  private tutorialStep = 0;
  private tutorialCompleted = false;

  private completedLevels = new Set<number>();
  private unlockedConcepts = new Set<string>(['watershed', 'great-attractor']);
  private shownPopups = new Set<string>();

  private time = 0;
  private paused = false;
  private lastFrameMs = 0;
  private rafId: number | null = null;

  constructor() {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
    if (!canvas) throw new Error('Missing #game-canvas');
    this.canvas = canvas;

    this.renderer = new CosmographyRenderer(this.canvas);
    this.audio = new CosmographyAudio();

    this.field = buildSectorField(LEVELS[0]);
    this.particles = createGalaxyParticles(this.field, 300);

    this.ui = new CosmographyUI({
      onStart: () => this.startGame(),
      onSelectTool: (t) => this.setTool(t),
      onToggleHubble: () => this.toggleHubble(),
      onClear: () => this.clearStrokes(),
      onValidate: () => this.validateMap(),
      onToggleMute: () => {
        const muted = this.audio.toggleMute();
        this.ui.updateMuteButton(muted);
      },
      onNextTutorial: () => this.advanceTutorial(),
      onSkipTutorial: () => this.skipTutorial(),
      onNextSector: () => this.goToNextSector(),
      onStayInSector: () => {
        this.screen = 'playing';
      },
      onPopupOpened: () => this.audio.playPopup(),
    });

    this.ui.bindGlossaryButton(() => {
      this.audio.playClick();
      this.ui.showGlossary(this.unlockedConcepts);
    });

    this.bindInput();
    this.registerWindowHandle();
    this.bootstrap();
  }

  private async bootstrap(): Promise<void> {
    await this.audio.init();
    this.ui.updateMuteButton(this.audio.isMuted());

    // Hydrate saved progress gracefully
    const saved = await loadState<SavedProgress>('galactic_watershed_v1', {
      completedLevels: [],
      unlockedConcepts: ['watershed', 'great-attractor'],
      tutorialCompleted: false,
    });
    if (saved) {
      saved.completedLevels?.forEach((id) => this.completedLevels.add(id));
      saved.unlockedConcepts?.forEach((c) => this.unlockedConcepts.add(c));
    }

    // Wait briefly for offline fonts so canvas labels render in Chakra Petch
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.catch(() => {});
    }

    this.lastFrameMs = performance.now();
    this.loop(this.lastFrameMs);
  }

  private persistProgress(): void {
    const payload: SavedProgress = {
      completedLevels: Array.from(this.completedLevels),
      unlockedConcepts: Array.from(this.unlockedConcepts),
      tutorialCompleted: this.tutorialCompleted,
    };
    saveState('galactic_watershed_v1', payload).catch(() => {});
  }

  private bindInput(): void {
    window.addEventListener('resize', () => this.renderer.resize());

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing' || this.ui.isAnyModalOpen()) return;
      this.audio.unlockAndStartBgm();
      this.canvas.setPointerCapture(e.pointerId);
      this.pointerDown = true;

      const world = this.renderer.screenToWorld(e.clientX, e.clientY);
      this.pointerWorld = world;

      if (this.tool === 'draw') {
        this.activeStroke = { id: this.nextStrokeId++, points: [world] };
        this.validation = null;
        this.showMissedHints = false;
        this.audio.playDrawTick(world.y);
      } else if (this.tool === 'erase') {
        this.eraseAt(world);
      } else if (this.tool === 'probe') {
        this.probeReading = sampleProbe(this.field, world, this.hubbleFactor);
        this.audio.playProbe(this.probeReading.speedKmS);
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.screen !== 'playing') return;
      const world = this.renderer.screenToWorld(e.clientX, e.clientY);
      this.pointerWorld = world;

      if (this.tool === 'probe') {
        this.probeReading = sampleProbe(this.field, world, this.hubbleFactor);
        if (this.pointerDown) {
          this.audio.playProbe(this.probeReading.speedKmS);
        }
        return;
      }

      if (!this.pointerDown) return;

      if (this.tool === 'draw' && this.activeStroke) {
        const pts = this.activeStroke.points;
        const last = pts[pts.length - 1];
        if (Math.hypot(world.x - last.x, world.y - last.y) >= 0.015) {
          pts.push(world);
          this.audio.playDrawTick(world.y);
          this.updateLiveAccuracy();
        }
      } else if (this.tool === 'erase') {
        this.eraseAt(world);
      }
    });

    const finishPointer = () => {
      if (!this.pointerDown) return;
      this.pointerDown = false;
      if (this.activeStroke) {
        if (this.activeStroke.points.length >= 2) {
          this.strokes.push(this.activeStroke);
          this.updateLiveAccuracy();
          // Auto-advance interactive tutorial step 2 once player draws their first stroke!
          if (this.tutorialActive && this.tutorialStep === 1) {
            this.tutorialStep = 2;
            this.ui.updateTutorial(true, this.tutorialStep);
          }
        }
        this.activeStroke = null;
      }
    };

    this.canvas.addEventListener('pointerup', finishPointer);
    this.canvas.addEventListener('pointercancel', finishPointer);
    this.canvas.addEventListener('pointerleave', () => {
      if (!this.pointerDown) {
        this.pointerWorld = null;
        if (this.tool === 'probe') this.probeReading = null;
      }
    });

    // Keyboard shortcuts for desktop cosmographers
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startGame();
        return;
      }
      if (this.screen !== 'playing') return;
      if (e.key === '1' || e.key === 'd' || e.key === 'D') this.setTool('draw');
      else if (e.key === '2' || e.key === 'e' || e.key === 'E') this.setTool('erase');
      else if (e.key === '3' || e.key === 'p' || e.key === 'P') {
        if (this.field.level.probeUnlocked) this.setTool('probe');
      } else if (e.key === 'h' || e.key === 'H') {
        if (this.field.level.hubbleUnlocked) this.toggleHubble();
      } else if (e.key === 'Enter') {
        if (!this.ui.isAnyModalOpen()) this.validateMap();
      } else if (e.key === 'Escape') {
        this.ui.hideConceptPopup();
        this.ui.hideGlossary();
      }
    });
  }

  startGame(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.ui.showTitleScreen(false);
    this.screen = 'playing';
    this.loadLevel(0, !this.tutorialCompleted);
  }

  loadLevel(index: number, runTutorial = false): void {
    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.levelIndex = safeIdx;
    const level = LEVELS[safeIdx];

    this.field = buildSectorField(level);
    this.particles = createGalaxyParticles(this.field, 310);
    this.strokes = [];
    this.activeStroke = null;
    this.validation = null;
    this.validationFlash = 0;
    this.showMissedHints = false;
    this.liveAccuracy = 0;
    this.probeReading = null;

    this.hubbleSubtracted = level.initialHubbleSubtracted;
    this.hubbleFactor = this.hubbleSubtracted ? 0 : 1;
    this.tool = 'draw';
    this.screen = 'playing';

    level.unlocksConcepts.forEach((c) => this.unlockedConcepts.add(c));

    this.ui.hideToast();
    this.ui.hideCompleteModal();
    this.ui.updateLevelHeader(level);
    this.ui.updateToolSelection(this.tool);
    this.ui.updateHubbleButton(this.hubbleSubtracted, level.hubbleUnlocked);
    this.ui.updateAccuracy(0, level.targetAccuracy);

    if (runTutorial && safeIdx === 0) {
      this.tutorialActive = true;
      this.tutorialStep = 0;
      this.ui.updateTutorial(true, 0);
    } else {
      this.tutorialActive = false;
      this.ui.updateTutorial(false, -1);

      if (level.introConceptId && !this.shownPopups.has(level.introConceptId)) {
        const entry = getGlossaryById(level.introConceptId);
        if (entry) {
          this.shownPopups.add(level.introConceptId);
          this.ui.showConceptPopup(entry);
        }
      }
    }

    this.persistProgress();
  }

  setTool(tool: ToolMode): void {
    if (tool === 'probe' && !this.field.level.probeUnlocked) return;
    this.audio.playClick();
    this.tool = tool;
    this.ui.updateToolSelection(tool);
    this.canvas.style.cursor =
      tool === 'draw' ? 'crosshair' : tool === 'erase' ? 'cell' : 'help';
    if (tool !== 'probe') {
      this.probeReading = null;
    }
  }

  toggleHubble(): void {
    if (!this.field.level.hubbleUnlocked) return;
    this.hubbleSubtracted = !this.hubbleSubtracted;
    this.audio.playHubbleToggle(this.hubbleSubtracted);
    this.ui.updateHubbleButton(this.hubbleSubtracted, true);

    if (this.hubbleSubtracted) {
      this.ui.showToast(
        'Hubble expansion subtracted! Peculiar velocity streamlines revealed — trace the watershed divide.'
      );
      if (!this.shownPopups.has('peculiar-velocity')) {
        const entry = getGlossaryById('peculiar-velocity');
        if (entry) {
          this.shownPopups.add('peculiar-velocity');
          this.ui.showConceptPopup(entry);
        }
      }
    } else {
      this.ui.showToast(
        'Hubble expansion active: smooth outward stretching hides the gravitational divide.'
      );
    }
  }

  clearStrokes(): void {
    this.audio.playErase();
    this.strokes = [];
    this.activeStroke = null;
    this.validation = null;
    this.showMissedHints = false;
    this.liveAccuracy = 0;
    this.ui.updateAccuracy(0, this.field.level.targetAccuracy);
    this.ui.hideToast();
  }

  private eraseAt(worldPos: Vec2): void {
    const eraseRadiusSq = 0.068 * 0.068;
    const beforeCount = this.strokes.length;
    const kept: Stroke[] = [];

    for (const stroke of this.strokes) {
      let hit = false;
      for (const pt of stroke.points) {
        const dx = pt.x - worldPos.x;
        const dy = pt.y - worldPos.y;
        if (dx * dx + dy * dy <= eraseRadiusSq) {
          hit = true;
          break;
        }
      }
      if (!hit) kept.push(stroke);
    }

    if (kept.length !== beforeCount) {
      this.strokes = kept;
      this.validation = null;
      this.audio.playErase();
      this.updateLiveAccuracy();
    }
  }

  private updateLiveAccuracy(): void {
    const combined = this.activeStroke
      ? [...this.strokes, this.activeStroke]
      : this.strokes;
    const res = evaluateBoundary(this.field, combined, this.hubbleSubtracted);
    this.liveAccuracy = res.accuracy;
    this.ui.updateAccuracy(res.accuracy, this.field.level.targetAccuracy);
  }

  validateMap(): ValidationResult {
    const res = evaluateBoundary(this.field, this.strokes, this.hubbleSubtracted);
    this.validation = res;
    this.liveAccuracy = res.accuracy;
    this.validationFlash = 1.0;
    this.ui.updateAccuracy(res.accuracy, this.field.level.targetAccuracy);

    if (this.tutorialActive) {
      this.tutorialActive = false;
      this.tutorialCompleted = true;
      this.ui.updateTutorial(false, -1);
    }

    if (res.passed) {
      this.showMissedHints = false;
      this.completedLevels.add(this.field.level.id);
      this.screen = 'sector_complete';
      this.audio.playValidateSuccess();
      this.ui.hideToast();
      this.persistProgress();
      this.ui.showCompleteModal(
        this.field.level,
        res.accuracy,
        this.levelIndex >= LEVELS.length - 1
      );
    } else {
      this.showMissedHints = this.hubbleSubtracted;
      this.audio.playValidateRetry();
      this.ui.showToast(res.hintMessage, 5200);
    }

    return res;
  }

  private advanceTutorial(): void {
    this.audio.playClick();
    if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
      this.tutorialStep++;
      this.ui.updateTutorial(true, this.tutorialStep);
    } else {
      this.tutorialActive = false;
      this.tutorialCompleted = true;
      this.ui.updateTutorial(false, -1);
      this.persistProgress();
    }
  }

  skipTutorial(): void {
    this.audio.playClick();
    this.tutorialActive = false;
    this.tutorialCompleted = true;
    this.ui.updateTutorial(false, -1);
    this.persistProgress();
  }

  private goToNextSector(): void {
    this.audio.playClick();
    const nextIdx = (this.levelIndex + 1) % LEVELS.length;
    this.loadLevel(nextIdx, false);
  }

  private stepSimulation(dt: number): void {
    this.time += dt;

    // Smoothly blend Hubble expansion factor when toggled
    const targetHubble = this.hubbleSubtracted ? 0 : 1;
    const lerpRate = Math.min(1, dt * 4.5);
    this.hubbleFactor += (targetHubble - this.hubbleFactor) * lerpRate;
    if (Math.abs(this.hubbleFactor - targetHubble) < 0.005) {
      this.hubbleFactor = targetHubble;
    }

    if (this.validationFlash > 0) {
      this.validationFlash = Math.max(0, this.validationFlash - dt * 1.45);
    }

    stepGalaxyParticles(this.field, this.particles, dt, this.hubbleFactor);
  }

  private renderFrame(): void {
    this.renderer.render({
      field: this.field,
      particles: this.particles,
      strokes: this.strokes,
      activeStroke: this.activeStroke,
      hubbleFactor: this.hubbleFactor,
      time: this.time,
      tool: this.tool,
      pointerWorld: this.pointerWorld,
      probeReading: this.probeReading,
      validation: this.validation,
      validationFlash: this.validationFlash,
      showMissedHints: this.showMissedHints,
      isTitleScreen: this.screen === 'title',
    });
  }

  private loop = (nowMs: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;

    if (!this.paused) {
      this.stepSimulation(dt);
    }
    this.renderFrame();
    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private getStateSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen === 'sector_complete' ? 'playing' : this.screen,
      score: this.liveAccuracy,
      lives: LEVELS.length - this.completedLevels.size,
      levelIndex: this.levelIndex,
      levelName: this.field.level.name,
      accuracy: this.liveAccuracy,
      targetAccuracy: this.field.level.targetAccuracy,
      tool: this.tool,
      hubbleSubtracted: this.hubbleSubtracted,
      hubbleUnlocked: this.field.level.hubbleUnlocked,
      probeUnlocked: this.field.level.probeUnlocked,
      strokeCount: this.strokes.length,
      tutorialStep: this.tutorialStep,
      tutorialActive: this.tutorialActive,
      completedLevels: Array.from(this.completedLevels),
      muted: this.audio.isMuted(),
      player: {
        x: this.pointerWorld?.x ?? this.field.level.milkyWay.x,
        y: this.pointerWorld?.y ?? this.field.level.milkyWay.y,
        tool: this.tool,
      },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state(): GameStateSnapshot {
        return self.getStateSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
        self.renderFrame();
      },
      pause(): void {
        self.paused = true;
      },
      resume(): void {
        self.paused = false;
        self.lastFrameMs = performance.now();
      },
      startGame(): void {
        self.startGame();
      },
      loadLevel(index: number): void {
        self.loadLevel(index, false);
      },
      setTool(tool: ToolMode): void {
        self.setTool(tool);
      },
      toggleHubble(): void {
        self.toggleHubble();
      },
      validateMap(): ValidationResult {
        return self.validateMap();
      },
      clearStrokes(): void {
        self.clearStrokes();
      },
      skipTutorial(): void {
        self.skipTutorial();
      },
      getDividePoints(): Vec2[] {
        return self.field.dividePoints.map((p) => ({ x: p.x, y: p.y }));
      },
      addStroke(points: Vec2[]): void {
        if (points.length >= 2) {
          self.strokes.push({ id: self.nextStrokeId++, points });
          self.updateLiveAccuracy();
          if (self.tutorialActive && self.tutorialStep === 1) {
            self.tutorialStep = 2;
            self.ui.updateTutorial(true, 2);
          }
        }
      },
    };
    window.game = handle;
  }
}

new GalacticWatershedGame();
