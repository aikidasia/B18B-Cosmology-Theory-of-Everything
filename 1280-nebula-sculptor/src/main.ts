import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { NebulaAudio } from './audio';
import { STAGES } from './data';
import { NebulaRenderer } from './renderer';
import { NebulaSimulation } from './simulation';
import { BrushId, FilterMode, SaveData, ToolId, UpgradeDefinition } from './types';
import { NebulaUI } from './ui';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  unlockedBrushes: ['sweep'],
  unlockedTools: [],
  completedStages: [],
  seenConcepts: [],
};

const FILTER_ORDER: FilterMode[] = ['all', 'oiii', 'halpha', 'nsii'];

class NebulaSculptorApp {
  private canvas: HTMLCanvasElement;
  private sim: NebulaSimulation;
  private renderer: NebulaRenderer;
  private audio: NebulaAudio;
  private ui: NebulaUI;

  private rafId = 0;
  private lastTimestamp = 0;
  private hudSyncTimer = 0;
  private dragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private highScore = 0;
  private completedStages = new Set<string>();
  private gamepadCursor = { x: 0, y: 0, initialized: false };

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.audio = new NebulaAudio();
    this.renderer = new NebulaRenderer(this.canvas);

    this.sim = new NebulaSimulation({
      onConceptTrigger: (id) => this.ui.showConcept(id, false),
      onStageClear: (stage, res) => {
        this.completedStages.add(stage.id);
        this.highScore = Math.max(this.highScore, this.sim.score);
        void this.persistSave();
        this.ui.showStageComplete(stage, res);
      },
      onPlaySfx: (kind) => {
        if (kind === 'sweep') this.audio.playSweep(this.sim.storm.state === 'active');
        else if (kind === 'collect') this.audio.playCollect(1 + Math.random() * 0.12);
        else if (kind === 'resonance') this.audio.playResonance();
        else if (kind === 'flare') this.audio.playFlareWarn();
        else if (kind === 'storm') this.audio.playStorm();
        else if (kind === 'clear') this.audio.playStageClear();
      },
    });

    this.ui = new NebulaUI(this.sim, {
      onStartGame: (skipTutorial) => this.startGame(skipTutorial),
      onSelectBrush: (brush) => {
        this.sim.activeBrush = brush;
      },
      onToggleCompanion: () => {
        this.sim.companion.enabled = !this.sim.companion.enabled;
        if (this.sim.companion.enabled) {
          this.ui.showConcept('companion_star', false);
        }
      },
      onCycleFilter: () => {
        const idx = FILTER_ORDER.indexOf(this.sim.filterMode);
        this.sim.filterMode = FILTER_ORDER[(idx + 1) % FILTER_ORDER.length];
        this.ui.showConcept('emission_filter', false);
      },
      onToggleVectors: () => {
        this.sim.showVectors = !this.sim.showVectors;
      },
      onToggleMute: () => this.audio.toggleMute(),
      onPurchaseUpgrade: (up) => this.purchaseUpgrade(up),
      onNextStage: () => {
        const nextIdx = (this.sim.stageIndex + 1) % STAGES.length;
        this.sim.loadStage(nextIdx, true);
        this.ui.syncHUD();
      },
      onFreeSculpt: () => {
        this.sim.freeSculptMode = true;
      },
      onModalPauseChange: (paused) => {
        this.sim.paused = paused;
      },
      onPlayClick: () => {
        this.audio.unlockAndStart();
        this.audio.playClick();
      },
    });

    this.handleResize();
    this.bindInputs();
    this.registerWindowHandle();
    void this.hydrateSave();

    this.ui.setMutedLabel(this.audio.isMuted());

    // Start live animation loop immediately so title screen renders over a luminous animated nebula
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private async hydrateSave(): Promise<void> {
    try {
      const saved = await loadState<SaveData>('nebula_sculptor_save', DEFAULT_SAVE);
      if (saved && typeof saved === 'object') {
        this.highScore = Number.isFinite(saved.highScore) ? saved.highScore : 0;
        if (Array.isArray(saved.unlockedBrushes)) {
          for (const b of saved.unlockedBrushes) this.sim.unlockedBrushes.add(b);
        }
        if (Array.isArray(saved.unlockedTools)) {
          for (const t of saved.unlockedTools) this.sim.unlockedTools.add(t);
        }
        if (Array.isArray(saved.completedStages)) {
          for (const s of saved.completedStages) this.completedStages.add(s);
        }
        if (Array.isArray(saved.seenConcepts)) {
          for (const c of saved.seenConcepts) this.ui.seenConcepts.add(c);
        }
      }
    } catch {
      // Fall back cleanly to defaults
    }

    registerAutoSave(() => this.buildSaveSnapshot(), {
      intervalMs: 12000,
      key: 'nebula_sculptor_save',
    });
  }

  private buildSaveSnapshot(): SaveData {
    return {
      schemaVersion: 1,
      highScore: Math.max(this.highScore, this.sim.score),
      unlockedBrushes: Array.from(this.sim.unlockedBrushes),
      unlockedTools: Array.from(this.sim.unlockedTools),
      completedStages: Array.from(this.completedStages) as SaveData['completedStages'],
      seenConcepts: Array.from(this.ui.seenConcepts),
    };
  }

  private async persistSave(): Promise<void> {
    try {
      await saveState('nebula_sculptor_save', this.buildSaveSnapshot());
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }

  private startGame(skipTutorial: boolean): void {
    this.audio.unlockAndStart();
    this.sim.screen = 'playing';
    this.sim.paused = false;
    this.sim.loadStage(0, true);
    this.ui.showGameplay(!skipTutorial);
  }

  private purchaseUpgrade(up: UpgradeDefinition): boolean {
    if (
      this.sim.energy < up.energyCost ||
      this.sim.spectra.oiii < up.oiiiCost ||
      this.sim.spectra.halpha < up.halphaCost ||
      this.sim.spectra.nsii < up.nsiiCost
    ) {
      return false;
    }

    this.sim.energy -= up.energyCost;
    this.sim.spectra.oiii -= up.oiiiCost;
    this.sim.spectra.halpha -= up.halphaCost;
    this.sim.spectra.nsii -= up.nsiiCost;

    if (up.kind === 'brush') {
      this.sim.unlockedBrushes.add(up.id as BrushId);
      this.sim.activeBrush = up.id as BrushId;
    } else {
      const toolId = up.id as ToolId;
      this.sim.unlockedTools.add(toolId);
      if (toolId === 'vector_mapper') {
        this.sim.showVectors = true;
      } else if (toolId === 'emission_filter') {
        this.sim.filterMode = 'oiii';
        this.ui.showConcept('emission_filter', false);
      }
    }

    this.audio.playUpgrade();
    void this.persistSave();
    return true;
  }

  private handleResize = (): void => {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    this.renderer.resize(w, h);
    this.sim.resize(w, h);
  };

  private bindInputs(): void {
    window.addEventListener('resize', this.handleResize);

    // Pause loop & audio on background tab
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.audio.suspend();
      } else {
        this.audio.resume();
        this.lastTimestamp = performance.now();
      }
    });

    // Pointer / Touch drag sculpting on canvas
    this.canvas.addEventListener('pointerdown', (e) => {
      this.audio.unlockAndStart();
      if (this.sim.screen !== 'playing' || this.sim.paused) return;
      this.dragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.canvas.setPointerCapture?.(e.pointerId);
      this.sim.tapAt(e.clientX, e.clientY);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.dragging || this.sim.screen !== 'playing' || this.sim.paused) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.sim.applySweep(e.clientX, e.clientY, dx, dy);
    });

    const endDrag = () => {
      this.dragging = false;
      this.sim.pointer.active = false;
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
    this.canvas.addEventListener('pointerleave', endDrag);

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.sim.screen !== 'playing') return;
      const key = e.key.toLowerCase();
      if (key === '1' && this.sim.unlockedBrushes.has('sweep')) {
        this.sim.activeBrush = 'sweep';
        this.ui.syncHUD();
      } else if (key === '2' && this.sim.unlockedBrushes.has('dipole')) {
        this.sim.activeBrush = 'dipole';
        this.ui.syncHUD();
      } else if (key === '3' && this.sim.unlockedBrushes.has('toroidal')) {
        this.sim.activeBrush = 'toroidal';
        this.ui.syncHUD();
      } else if (key === '4' && this.sim.unlockedBrushes.has('stabilizer')) {
        this.sim.activeBrush = 'stabilizer';
        this.ui.syncHUD();
      } else if (key === 'c') {
        this.sim.companion.enabled = !this.sim.companion.enabled;
        this.ui.syncHUD();
      } else if (key === 'f' && this.sim.unlockedTools.has('emission_filter')) {
        const idx = FILTER_ORDER.indexOf(this.sim.filterMode);
        this.sim.filterMode = FILTER_ORDER[(idx + 1) % FILTER_ORDER.length];
        this.ui.syncHUD();
      } else if (key === 'v' && this.sim.unlockedTools.has('vector_mapper')) {
        this.sim.showVectors = !this.sim.showVectors;
        this.ui.syncHUD();
      } else if (key === 'm') {
        const muted = this.audio.toggleMute();
        this.ui.setMutedLabel(muted);
      } else if (key === 'escape') {
        this.ui.closeModals();
      }
    });
  }

  private pollGamepad(dt: number): void {
    if (this.sim.screen !== 'playing' || this.sim.paused) return;
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    if (!this.gamepadCursor.initialized) {
      this.gamepadCursor.x = this.sim.cx;
      this.gamepadCursor.y = this.sim.cy;
      this.gamepadCursor.initialized = true;
    }

    const ax = Math.abs(pad.axes[0] || 0) > 0.16 ? pad.axes[0] : 0;
    const ay = Math.abs(pad.axes[1] || 0) > 0.16 ? pad.axes[1] : 0;
    if (ax !== 0 || ay !== 0) {
      const dx = ax * 360 * dt;
      const dy = ay * 360 * dt;
      this.gamepadCursor.x = Math.max(40, Math.min(this.sim.width - 40, this.gamepadCursor.x + dx));
      this.gamepadCursor.y = Math.max(40, Math.min(this.sim.height - 40, this.gamepadCursor.y + dy));
      this.sim.applySweep(this.gamepadCursor.x, this.gamepadCursor.y, dx, dy);
    }
  }

  private loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
    this.lastTimestamp = now;

    this.pollGamepad(dt);
    this.sim.step(dt);
    this.renderer.render(this.sim);

    this.hudSyncTimer += dt;
    if (this.sim.screen === 'playing' && this.hudSyncTimer >= 0.12) {
      this.hudSyncTimer = 0;
      this.ui.syncHUD();
    }

    this.syncWindowHandle();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: this.sim.screen,
        score: this.sim.score,
        lives: 3,
        stageIndex: this.sim.stageIndex,
        stageName: this.sim.stage.name,
        resonance: Math.round(this.sim.resonance),
        energy: Math.floor(this.sim.energy),
        spectra: { ...this.sim.spectra },
        activeBrush: this.sim.activeBrush,
        companionEnabled: this.sim.companion.enabled,
        filterMode: this.sim.filterMode,
        stormActive: this.sim.storm.state === 'active',
        tutorialStep: this.sim.tutorialStep,
        paused: this.sim.paused,
        player: { x: Math.round(this.sim.cx), y: Math.round(this.sim.cy) },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.sim.step(1 / 60);
        }
        this.renderer.render(this.sim);
        this.ui.syncHUD();
        this.syncWindowHandle();
      },
      pause: () => {
        this.sim.paused = true;
        this.syncWindowHandle();
      },
      resume: () => {
        this.sim.paused = false;
        this.syncWindowHandle();
      },
      startStage: (index: number) => {
        this.sim.screen = 'playing';
        this.sim.paused = false;
        this.sim.tutorialStep = -1;
        this.ui.showGameplay(false);
        this.sim.loadStage(index, true);
        this.ui.syncHUD();
        this.syncWindowHandle();
      },
    };
  }

  private syncWindowHandle(): void {
    if (!window.game) return;
    const s = window.game.state;
    s.screen = this.sim.screen;
    s.score = this.sim.score;
    s.stageIndex = this.sim.stageIndex;
    s.stageName = this.sim.stage.name;
    s.resonance = Math.round(this.sim.resonance);
    s.energy = Math.floor(this.sim.energy);
    s.spectra = { ...this.sim.spectra };
    s.activeBrush = this.sim.activeBrush;
    s.companionEnabled = this.sim.companion.enabled;
    s.filterMode = this.sim.filterMode;
    s.stormActive = this.sim.storm.state === 'active';
    s.tutorialStep = this.sim.tutorialStep;
    s.paused = this.sim.paused;
    s.player = { x: Math.round(this.sim.pointer.x || this.sim.cx), y: Math.round(this.sim.pointer.y || this.sim.cy) };
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
  }
}

async function boot(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Proceed even if font API is unavailable
  }
  new NebulaSculptorApp();
}

void boot();
