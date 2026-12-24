import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { LabAudio } from './audio';
import { LabHUD } from './hud';
import { AGNSimScene } from './scenes/AGNSimScene';
import { AGNSimulation } from './simulation';
import type { SaveData, ViewingMode } from './types';

const SAVE_KEY = 'quasar_jet_lab_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  seenConcepts: [],
  tutorialCompleted: false,
  autoPopupsEnabled: true,
  muted: false,
};

async function boot(): Promise<void> {
  // Wait briefly for offline OFL fonts so Canvas/DOM typography renders crisply
  if (document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => window.setTimeout(resolve, 400)),
    ]);
  }

  const savedRaw = await loadState<SaveData>(SAVE_KEY, DEFAULT_SAVE);
  const saved: SaveData = {
    ...DEFAULT_SAVE,
    ...(savedRaw && typeof savedRaw === 'object' ? savedRaw : {}),
  };

  const sim = new AGNSimulation(saved);
  const audio = new LabAudio(saved.muted);

  const persistSave = () => {
    void saveState(SAVE_KEY, sim.buildSaveData(audio.isMuted()));
  };

  const hud = new LabHUD(sim, audio, persistSave);
  const agnScene = new AGNSimScene();

  agnScene.bindSystems(sim, audio, hud, () => {
    hud.markSceneReady();
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#05040d',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      powerPreference: 'high-performance',
    },
    scene: [agnScene],
  });

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        sim.setPaused(true);
      });
      canvas.addEventListener('webglcontextrestored', () => {
        sim.setPaused(false);
      });
    }
  });

  // Register platform auto-save
  registerAutoSave(
    () => ({ [SAVE_KEY]: sim.buildSaveData(audio.isMuted()) }),
    { intervalMs: 12000 }
  );

  // Keyboard shortcuts for desktop & hardware accessibility
  window.addEventListener('keydown', (e) => {
    if (sim.state.screen === 'title') {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        const startBtn = document.getElementById('btn-start') as HTMLButtonElement | null;
        startBtn?.click();
      }
      return;
    }

    if (e.code === 'Escape') {
      hud.dismissModals();
      return;
    }

    if (e.code === 'KeyG') {
      e.preventDefault();
      hud.toggleGlossary();
      return;
    }

    if (e.code === 'KeyM') {
      e.preventDefault();
      const muteBtn = document.getElementById('btn-mute') as HTMLButtonElement | null;
      muteBtn?.click();
      return;
    }

    if (sim.state.paused) return;

    if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      sim.setGasInflow(sim.state.gasInflow + 4);
    } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      sim.setGasInflow(sim.state.gasInflow - 4);
    } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      sim.setMagneticTwist(sim.state.magneticTwist + 4);
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      sim.setMagneticTwist(sim.state.magneticTwist - 4);
    } else if (e.code === 'Space') {
      e.preventDefault();
      void audio.unlockAndStart();
      sim.launchJet();
    } else if (e.code === 'Digit1') {
      sim.setViewingMode('blazar');
    } else if (e.code === 'Digit2') {
      sim.setViewingMode('quasar');
    } else if (e.code === 'Digit3') {
      sim.setViewingMode('seyfert');
    }
  });

  // Expose deterministic window.game handle for automated playtesting & inspection
  window.game = {
    get state() {
      return sim.state;
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      hud.sync(sim.state);
    },
    pause() {
      sim.setPaused(true);
    },
    resume() {
      sim.setPaused(false);
    },
    startGame(skipTutorial = false) {
      sim.startGame(skipTutorial);
      hud.showGameplayHUD();
    },
    setControls(inflow?: number, twist?: number) {
      if (typeof inflow === 'number') sim.setGasInflow(inflow);
      if (typeof twist === 'number') sim.setMagneticTwist(twist);
      hud.sync(sim.state);
    },
    setViewingMode(mode: ViewingMode) {
      sim.setViewingMode(mode);
      hud.sync(sim.state);
    },
    launchJet() {
      const ok = sim.launchJet();
      hud.sync(sim.state);
      return ok;
    },
    dismissModals() {
      hud.dismissModals();
    },
  };
}

void boot();
