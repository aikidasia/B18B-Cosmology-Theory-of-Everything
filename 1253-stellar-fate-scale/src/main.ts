import Phaser from 'phaser';
import { preloadAudio } from './audio';
import { ObservatoryScene } from './scenes/ObservatoryScene';
import { HudController } from './ui/HudController';
import type { GameMode } from './types';

async function boot(): Promise<void> {
  // Wait for bundled OFL fonts before rendering Phaser canvas text
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font load errors
    }
  }

  // Kick off audio preloading in parallel
  void preloadAudio();

  const observatoryScene = new ObservatoryScene();
  const container = document.getElementById('game-container')!;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    backgroundColor: '#060a18',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    callbacks: {
      postBoot: (g) => {
        g.canvas?.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
        });
      },
    },
    scene: [observatoryScene],
  });

  const hud = await HudController.create(observatoryScene);

  // Enable title start buttons now that scene & HUD are ready
  document.querySelectorAll<HTMLButtonElement>('#title-overlay button').forEach((btn) => {
    btn.disabled = false;
  });

  // Expose deterministic window.game handle for playtesting & debugging
  window.game = {
    get state() {
      return hud.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        observatoryScene.stepSim(dt);
      }
    },
    pause() {
      game.scene.pause('ObservatoryScene');
    },
    resume() {
      game.scene.resume('ObservatoryScene');
    },
    setMass(mass: number) {
      hud.setMass(mass);
    },
    ignite() {
      hud.requestIgnite();
    },
    startGame(mode: GameMode = 'mission') {
      hud.startGame(mode);
    },
  };
}

void boot();
