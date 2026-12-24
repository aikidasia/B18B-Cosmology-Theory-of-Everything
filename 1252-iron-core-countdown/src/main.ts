import Phaser from 'phaser';
import { StarScene } from './scenes/StarScene';
import { HudController } from './ui/HudController';
import { GameAudio } from './systems/audio';
import { GameStorage } from './systems/storage';

async function bootstrap(): Promise<void> {
  // Wait for local OFL fonts to load before drawing canvas labels
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const audio = new GameAudio();
  const storage = new GameStorage();
  await storage.hydrate();
  storage.startAutoSave();
  void audio.preload();

  const starScene = new StarScene();
  const hud = new HudController(starScene, audio, storage);

  starScene.bindServices(audio, storage, {
    onHudUpdate: (snap) => hud.update(snap),
    onConceptNote: (note) => hud.showConceptNote(note),
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#040712',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      powerPreference: 'high-performance',
    },
    scene: [starScene],
  });

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        starScene.setPaused(true);
      });
      canvas.addEventListener('webglcontextrestored', () => {
        starScene.setPaused(false);
      });
    }
  });

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      return starScene.getPublicState();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        starScene.stepSimulation(dt);
      }
    },
    pause() {
      starScene.setPaused(true);
    },
    resume() {
      starScene.setPaused(false);
    },
    startMission(skipTutorial = true) {
      audio.unlockAndStartBgm();
      hud.startMissionFlow(skipTutorial);
    },
    skipToIron() {
      starScene.skipToIronCollapseForTest();
    },
  };
}

void bootstrap();
