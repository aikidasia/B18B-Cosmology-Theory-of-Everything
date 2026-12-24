import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { ObservatoryAudio } from './audioManager';
import { getSkyStateId, SKY_STATES } from './cosmology';
import { SkyDomeScene } from './scenes/SkyDomeScene';
import { HudController } from './ui/HudController';
import type { CosmicExpansion, GamePublicState, PersistedProgress, SkyStateId, UniverseAge } from './types';

const STORAGE_KEY = 'dark_sky_paradox_progress_v1';

class DarkSkyParadoxApp {
  private readonly bus = new EventEmitter();
  private readonly audio = new ObservatoryAudio();
  private readonly hud: HudController;
  private game!: Phaser.Game;
  private scene: SkyDomeScene | null = null;

  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private age: UniverseAge = 'infinite';
  private expansion: CosmicExpansion = 'static';
  private discovered = new Set<SkyStateId>(['infinite_static']);
  private tourCompleted = false;
  private hasCelebratedSolvedThisSession = false;
  private pendingSolvedPopup = false;
  private modalDelayTimer: number | null = null;
  private paused = false;
  private lastGamepadButtons: boolean[] = [];

  constructor() {
    this.hud = new HudController(this.bus, {
      onStartExperience: () => this.startExperience(),
      onSetAge: (age) => this.setAge(age),
      onSetExpansion: (exp) => this.setExpansion(exp),
      onToggleMute: () => {
        const muted = this.audio.toggleMute();
        this.syncPublicState();
        return muted;
      },
      onTourStepSound: () => this.audio.playTourStep(),
      onTourComplete: () => {
        this.tourCompleted = true;
        this.persistProgress();
        if (this.pendingSolvedPopup && getSkyStateId(this.age, this.expansion) === 'finite_expanding') {
          this.pendingSolvedPopup = false;
          window.setTimeout(() => {
            this.hud.showExplanationModal('finite_expanding');
          }, 260);
        }
        this.syncPublicState();
      },
    });

    this.bus.on('scene-ready', (scene: SkyDomeScene) => {
      this.scene = scene;
      this.hud.setSceneReady();
      this.syncPublicState();
    });

    this.bus.on('sky-tap', (pos: { x: number; y: number }) => {
      this.audio.playSkyPing();
      const info = SKY_STATES[getSkyStateId(this.age, this.expansion)];
      this.hud.showSightlineToast(info.sightlineMessage, pos.x, pos.y);
    });

    this.bus.on('open-notes', () => {
      this.hud.openNotesModal(this.discovered);
    });

    this.bindKeyboardAndGamepad();
    this.registerWindowHandle();
  }

  public async boot(): Promise<void> {
    // Load fonts & persisted progress in parallel without blocking boot
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 1200)),
      ]);
    } catch {
      // ignore
    }

    void this.audio.preload();

    const saved = await loadState<PersistedProgress>(STORAGE_KEY, {
      discovered: ['infinite_static'],
      tourCompleted: false,
    });
    if (Array.isArray(saved.discovered)) {
      for (const id of saved.discovered) {
        if (id in SKY_STATES) this.discovered.add(id);
      }
    }
    this.tourCompleted = Boolean(saved.tourCompleted);
    this.hud.updateMuteUI(this.audio.isMuted());
    this.hud.updateCosmologyUI(this.age, this.expansion, this.discovered);

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: 'game-root',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#050816',
      scale: {
        mode: Phaser.Scale.RESIZE,
        width: '100%',
        height: '100%',
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [SkyDomeScene],
    };

    this.game = new Phaser.Game(config);
    this.game.scene.start('SkyDomeScene', {
      bus: this.bus,
      initialState: getSkyStateId(this.age, this.expansion),
    });

    // Handle WebGL context loss gracefully
    this.game.events.once('ready', () => {
      const canvas = this.game.canvas;
      if (canvas) {
        canvas.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
        });
      }
    });

    // Smooth SVG redshift wave animation loop synchronized with rAF
    let lastTime = performance.now();
    const tickUi = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (!this.paused) {
        this.hud.updateWaveSvg(dt);
        this.pollGamepad();
      }
      requestAnimationFrame(tickUi);
    };
    requestAnimationFrame(tickUi);
  }

  public startExperience(): void {
    if (this.screen === 'playing') return;
    this.screen = 'playing';
    this.audio.unlockAndStartBgm();
    this.audio.playTourStep();

    this.age = 'infinite';
    this.expansion = 'static';
    this.scene?.setTitleDemoMode(false);
    this.scene?.applySkyState('infinite_static', true);

    this.hud.showGameplayHud();
    this.hud.updateCosmologyUI(this.age, this.expansion, this.discovered);

    // Always begin with the welcoming interactive step-by-step tutorial tour
    this.hud.startTour();
    this.syncPublicState();
  }

  public setAge(nextAge: UniverseAge): void {
    if (this.screen !== 'playing') this.startExperience();
    if (this.age === nextAge) return;

    this.age = nextAge;
    this.audio.playToggleClick();
    navigator.vibrate?.(12);
    this.onCosmologyChanged('age-changed');
  }

  public setExpansion(nextExpansion: CosmicExpansion): void {
    if (this.screen !== 'playing') this.startExperience();
    if (this.expansion === nextExpansion) return;

    const turningOn = nextExpansion === 'expanding';
    this.expansion = nextExpansion;
    this.audio.playToggleClick();
    navigator.vibrate?.(turningOn ? 18 : 12);

    if (turningOn) {
      // Warm golden ripple feedback effect radiating across the sky-dome!
      this.scene?.triggerGoldenExpansionRipple();
      this.audio.playExpansionRipple();
    }

    this.onCosmologyChanged('expansion-changed');
  }

  private onCosmologyChanged(eventName: 'age-changed' | 'expansion-changed'): void {
    const stateId = getSkyStateId(this.age, this.expansion);
    const isNewDiscovery = !this.discovered.has(stateId);
    const isSolved = stateId === 'finite_expanding';

    this.discovered.add(stateId);
    this.scene?.applySkyState(stateId, false);
    this.hud.updateCosmologyUI(this.age, this.expansion, this.discovered);
    this.hud.notifyTourEvent(eventName);

    if (isSolved) {
      // Starry midnight sparkle congratulatory cue & joyful Paradox Solved banner!
      this.scene?.triggerParadoxSolvedSparkles();
      this.audio.playParadoxSolved();
      this.hud.showSolvedBanner();
    } else if (isNewDiscovery) {
      this.audio.playDiscovery();
    }

    // Automatically show brief friendly pop-up explanation card when discovering a new state or solving the paradox
    if (this.modalDelayTimer !== null) {
      window.clearTimeout(this.modalDelayTimer);
      this.modalDelayTimer = null;
    }

    const shouldShowPopup =
      (isNewDiscovery || (isSolved && !this.hasCelebratedSolvedThisSession)) && !this.hud.isTourActive();

    if (shouldShowPopup) {
      if (isSolved) this.hasCelebratedSolvedThisSession = true;
      this.modalDelayTimer = window.setTimeout(() => {
        if (!this.hud.isTourActive()) {
          this.hud.showExplanationModal(stateId);
        }
      }, 950);
    } else if (isSolved && this.hud.isTourActive()) {
      // Queue solved celebration card right after tour finishes if solved during tour
      this.hasCelebratedSolvedThisSession = true;
      this.pendingSolvedPopup = true;
    }

    this.persistProgress();
    this.syncPublicState();
  }

  private persistProgress(): void {
    void saveState<PersistedProgress>(STORAGE_KEY, {
      discovered: Array.from(this.discovered),
      tourCompleted: this.tourCompleted,
    });
  }

  private bindKeyboardAndGamepad(): void {
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startExperience();
        return;
      }
      if (this.screen !== 'playing') return;

      const key = e.key.toLowerCase();
      if (key === '1' || key === 'a') {
        this.setAge(this.age === 'infinite' ? 'finite' : 'infinite');
      } else if (key === '2' || key === 'e') {
        this.setExpansion(this.expansion === 'static' ? 'expanding' : 'static');
      } else if (key === 't' || key === '?') {
        this.hud.startTour();
      } else if (key === 'm') {
        const muted = this.audio.toggleMute();
        this.hud.updateMuteUI(muted);
      } else if (key === 'escape') {
        this.hud.closeModals();
        if (this.hud.isTourActive()) this.hud.endTour();
      }
    });
  }

  private pollGamepad(): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    const pressed = pad.buttons.map((b) => b.pressed);
    const justPressed = (idx: number) => Boolean(pressed[idx] && !this.lastGamepadButtons[idx]);

    if (this.screen === 'title') {
      if (justPressed(0) || justPressed(9)) {
        this.startExperience();
      }
    } else if (this.screen === 'playing') {
      if (justPressed(0)) {
        this.setAge(this.age === 'infinite' ? 'finite' : 'infinite');
      } else if (justPressed(1)) {
        this.setExpansion(this.expansion === 'static' ? 'expanding' : 'static');
      } else if (justPressed(3)) {
        this.hud.startTour();
      }
    }

    this.lastGamepadButtons = pressed;
  }

  private getPublicState(): GamePublicState {
    const skyState = getSkyStateId(this.age, this.expansion);
    const paradoxSolved = skyState === 'finite_expanding';
    return {
      screen: this.screen,
      score: this.discovered.size * 25 + (paradoxSolved ? 100 : 0),
      lives: 1,
      player: { x: 0.5, y: 0.5 },
      age: this.age,
      expansion: this.expansion,
      skyState,
      paradoxSolved,
      discoveredCount: this.discovered.size,
      tourActive: this.hud.isTourActive(),
      tourStep: this.hud.getTourStepIndex(),
      muted: this.audio.isMuted(),
    };
  }

  private syncPublicState(): void {
    if (window.game) {
      window.game.state = this.getPublicState();
    }
  }

  private registerWindowHandle(): void {
    window.game = {
      state: this.getPublicState(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.scene?.stepSimulation(dt);
          this.hud.updateWaveSvg(dt);
        }
        this.syncPublicState();
      },
      pause: () => {
        this.paused = true;
        this.scene?.setPaused(true);
      },
      resume: () => {
        this.paused = false;
        this.scene?.setPaused(false);
      },
      setAge: (age: UniverseAge) => this.setAge(age),
      setExpansion: (exp: CosmicExpansion) => this.setExpansion(exp),
      startExperience: () => this.startExperience(),
      startTour: () => this.hud.startTour(),
    };
  }
}

const app = new DarkSkyParadoxApp();
void app.boot();
