import Phaser from 'phaser';
import { SoundController } from './audio';
import { GameEngine } from './gameEngine';
import { HubScene } from './scenes/HubScene';
import type { GameHandle, ObservatoryId } from './types';
import { HudController } from './ui/HudController';

async function bootstrap(): Promise<void> {
  // Wait for local Chakra Petch @font-face before rendering canvas labels
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continue with fallback font if font API rejects
    }
  }

  const sound = new SoundController();
  void sound.init();

  const engine = new GameEngine();
  void engine.initPersistence();

  const hud = new HudController(engine, sound);
  hud.render(engine.getSnapshot());

  const hubScene = new HubScene();
  hubScene.bindEngine(engine);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#060b18',
    width: window.innerWidth,
    height: window.innerHeight,
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      powerPreference: 'high-performance',
    },
    scene: [hubScene],
  });

  // Expose deterministic window.game handle for playtesting & debugging
  const handle: GameHandle = {
    get state() {
      return engine.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        engine.sim(dt);
      }
      hud.render(engine.getSnapshot());
    },
    pause() {
      engine.pause();
    },
    resume() {
      engine.resume();
    },
    startShift(skipTutorial = false) {
      engine.startShift(skipTutorial);
    },
    selectAlert(alertId: string | null) {
      engine.selectAlert(alertId);
    },
    routeSelectedTo(obsId: ObservatoryId) {
      return engine.routeSelectedTo(obsId);
    },
    repairObservatory(obsId: ObservatoryId) {
      return engine.repairObservatory(obsId);
    },
    dismissConcept() {
      engine.dismissConcept();
    },
    triggerTestFlare() {
      engine.triggerTestFlare();
    },
  };

  window.game = handle;

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        engine.pause();
      });
      canvas.addEventListener('webglcontextrestored', () => {
        engine.resume();
      });
    }
  });
}

void bootstrap();
