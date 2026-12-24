import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { GameAudio } from './audio';
import { OrbitalScene } from './scenes/OrbitalScene';
import { HudController } from './ui/hud';
import type { GameEvents, OrbitMode, SaveData } from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestEnergy: 1.0,
  missionsCompleted: 0,
  seenConcepts: [],
  tutorialDone: false,
};

async function hydrateSave(): Promise<SaveData> {
  try {
    const raw = await loadState<Partial<SaveData>>('ergosphere_surf_save', DEFAULT_SAVE);
    if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_SAVE);
    return {
      schemaVersion: 1,
      highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
      bestEnergy: Number.isFinite(raw.bestEnergy) ? Number(raw.bestEnergy) : 1.0,
      missionsCompleted: Number.isFinite(raw.missionsCompleted) ? Number(raw.missionsCompleted) : 0,
      seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts : [],
      tutorialDone: Boolean(raw.tutorialDone),
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

async function bootstrap(): Promise<void> {
  // Wait for bundled OFL fonts before rendering canvas labels
  if (document.fonts && document.fonts.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 1200)),
      ]);
    } catch {
      // ignore font race failure
    }
  }

  const bus = new EventEmitter<GameEvents>();
  const audio = new GameAudio();
  void audio.preload();

  const saveData = await hydrateSave();
  const hud = new HudController(bus);
  hud.setMuteLabel(audio.isMuted());

  bus.on('ui:toggleMute', () => {
    const muted = audio.toggleMute();
    hud.setMuteLabel(muted);
  });

  const persistProgress = (patch: Partial<SaveData>) => {
    Object.assign(saveData, patch);
    void saveState('ergosphere_surf_save', saveData);
  };

  const scene = new OrbitalScene(bus, audio, saveData, persistProgress);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#060811',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [scene],
  });

  // Trigger interactive onboarding tutorial on first Launch Mission
  let tutorialShownThisSession = false;
  bus.on('game:start', () => {
    if (!tutorialShownThisSession) {
      tutorialShownThisSession = true;
      hud.startTutorial(() => {
        persistProgress({ tutorialDone: true });
      });
    }
  });

  // Register periodic / tab-close auto-save
  registerAutoSave(
    () => ({
      ergosphere_surf_save: {
        ...saveData,
        highScore: Math.max(saveData.highScore, Math.round(scene.score)),
      },
    }),
    { intervalMs: 12000 }
  );

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic window.game handle for testing & inspection
  window.game = {
    get state() {
      return {
        screen: scene.screen,
        score: Math.round(scene.score),
        lives: 1,
        zone: scene.currentZone,
        energy: Number(scene.currentEnergy.toFixed(3)),
        spin: Number(scene.spin.toFixed(3)),
        missionIndex: scene.missionIndex,
        modalOpen: hud.isModalOpen(),
        player: {
          x: Number((scene.ship?.x ?? 0).toFixed(3)),
          y: Number((scene.ship?.y ?? 0).toFixed(3)),
          vx: Number((scene.ship?.vx ?? 0).toFixed(3)),
          vy: Number((scene.ship?.vy ?? 0).toFixed(3)),
          r: Number(Math.hypot(scene.ship?.x ?? 0, scene.ship?.y ?? 0).toFixed(3)),
        },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepSimulation(dt);
      }
    },
    pause() {
      scene.paused = true;
    },
    resume() {
      scene.paused = false;
    },
    launchOrbit(mode: OrbitMode) {
      scene.launchOrbit(mode);
    },
    triggerPenrose() {
      return scene.triggerPenroseSplit();
    },
    dismissModal() {
      hud.dismissModal();
    },
    setSpin(spin: number) {
      scene.setSpin(spin);
    },
  };
}

void bootstrap();
