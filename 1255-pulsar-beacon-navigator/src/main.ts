import Phaser from 'phaser';
import { gameAudio } from './audio';
import { RadarScene } from './scenes/RadarScene';
import { HudController } from './ui/HudController';
import type { GameMode } from './types';

async function bootstrap(): Promise<void> {
  // Wait for bundled OFL fonts before rendering Phaser canvas text
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  // Kick off audio asset preloading in background
  void gameAudio.preload();

  const radarScene = new RadarScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#0B0D12',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [radarScene],
  });

  // Handle WebGL context loss gracefully
  game.events.once(Phaser.Core.Events.READY, () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  const uiRoot = document.getElementById('ui-root');
  let hud: HudController | null = null;
  if (uiRoot) {
    hud = new HudController(uiRoot, radarScene);
  }

  // Expose deterministic debug & playtest handle
  window.game = {
    get state() {
      return radarScene.getStateSnapshot();
    },
    sim(seconds: number) {
      radarScene.sim(seconds);
    },
    pause() {
      radarScene.setPaused(true);
    },
    resume() {
      radarScene.setPaused(false);
    },
    startMission(mode?: GameMode) {
      radarScene.startMission(mode ?? 'gps');
    },
    switchMode(mode: GameMode) {
      radarScene.switchMode(mode);
    },
    dismissModal() {
      hud?.closeModal();
    },
    lockSelectedBeacon() {
      radarScene.lockSelectedBeacon();
    },
    triggerWarp() {
      radarScene.triggerWarp();
    },
    lockGwSignature() {
      radarScene.lockGwSignature();
    },
  };
}

void bootstrap();
