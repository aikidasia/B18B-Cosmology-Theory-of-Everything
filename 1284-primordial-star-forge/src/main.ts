import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { CosmosAudio } from './audio';
import { CosmosScene, DEFAULT_SAVE } from './scenes/CosmosScene';
import { HudController } from './ui/HudController';
import { SaveData } from './types';

const SAVE_KEY = 'primordial_star_forge_save_v1';

async function bootstrap(): Promise<void> {
  // Wait for curated offline @font-face fonts to be ready
  try {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 800)),
      ]);
    }
  } catch {
    // Continue safely if fonts API is unavailable
  }

  const audio = new CosmosAudio();
  void audio.preload();

  const loadedSave = await loadState<SaveData>(SAVE_KEY, structuredClone(DEFAULT_SAVE));
  const mergedSave: SaveData = {
    ...structuredClone(DEFAULT_SAVE),
    ...(loadedSave && typeof loadedSave === 'object' ? loadedSave : {}),
  };

  let latestSave: SaveData = mergedSave;
  const cosmosScene = new CosmosScene();
  cosmosScene.bindServices(audio, mergedSave, (nextSave) => {
    latestSave = nextSave;
    void saveState(SAVE_KEY, nextSave);
  });

  const hasContinueSave = mergedSave.highestEpoch > 0 || mergedSave.starsForged > 0;
  const hud = new HudController(cosmosScene, audio, hasContinueSave);

  cosmosScene.eventsBus.once('scene_ready', () => {
    hud.setSceneReady();
  });

  const parentEl = document.getElementById('game-container') || document.body;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: parentEl,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#040914',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [cosmosScene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
  });

  // Auto-save on tab close / periodic checkpoint
  registerAutoSave(
    () => ({
      [SAVE_KEY]: latestSave,
    }),
    { intervalMs: 12000 }
  );

  // Expose deterministic window.game handle for pf-playtest & pf-inspect
  const buildState = () => {
    const snap = cosmosScene.getSnapshot();
    return {
      screen: snap.screen,
      score: snap.score,
      lives: Math.max(1, Math.round(snap.cloudStability / 33)),
      player: {
        epoch: snap.epochIndex + 1,
        metallicity: snap.metallicity,
        hydrogenRatio: snap.hydrogenRatio,
        phase: snap.phase,
        cloudStability: snap.cloudStability,
        starMassSolar: snap.metrics.starMassSolar,
      },
      epochIndex: snap.epochIndex,
      starsForged: snap.starsForged,
      habitableWorldsFound: snap.habitableWorldsFound,
      shockwaveActive: snap.shockwave.active,
      tutorialStep: snap.tutorialStepIndex,
    };
  };

  window.game = {
    get state() {
      return buildState();
    },
    sim(seconds: number) {
      cosmosScene.sim(seconds);
    },
    pause() {
      cosmosScene.setPaused(true);
    },
    resume() {
      cosmosScene.setPaused(false);
    },
    startGame() {
      cosmosScene.startNewGame(false);
    },
    ignite() {
      cosmosScene.igniteStar();
    },
    stabilize() {
      cosmosScene.stabilizeCloud();
    },
    scan() {
      cosmosScene.triggerHabitableScan();
    },
    seed() {
      cosmosScene.triggerSeedNebula();
    },
    setMetallicity(z: number) {
      cosmosScene.setMetallicity(z);
    },
    setHydrogenRatio(h: number) {
      cosmosScene.setHydrogenRatio(h);
    },
    dismissModal() {
      cosmosScene.dismissWizard();
    },
    triggerShockwave() {
      cosmosScene.triggerShockwaveNow();
    },
  };
}

void bootstrap();
