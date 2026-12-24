import Phaser from 'phaser';
import { LabScene } from './scenes/LabScene';
import { LabAudio } from './systems/audioManager';
import { HudController } from './ui/HudController';
import { computeTunnelingProbability } from './physics/quantumMath';
import { GameHandle, LabMode, QuantumParams } from './types';

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const audio = new LabAudio();
  void audio.preload();

  new HudController();

  const labScene = new LabScene(audio);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#050814',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [labScene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic window.game handle for playtesting & inspection
  const handle: GameHandle = {
    get state() {
      return {
        screen: labScene.screen,
        score: labScene.score,
        lives: labScene.containment > 0 ? 1 : 0,
        mode: labScene.mode,
        containment: Math.round(labScene.containment),
        output: Math.round(labScene.output),
        strain: Math.round(labScene.strain),
        tunnelProbability: Number(computeTunnelingProbability(labScene.params).toFixed(3)),
        surgeActive: labScene.surgeActive,
        strayCount: labScene.getTelemetry().strayCount,
        player: {
          x: Math.round(labScene.collectorX),
          y: Math.round(labScene.collectorY),
        },
        params: { ...labScene.params },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        labScene.stepSimulation(dt);
      }
    },
    pause() {
      game.scene.pause('LabScene');
    },
    resume() {
      game.scene.resume('LabScene');
    },
    startGame() {
      labScene.startGame();
    },
    launchWave() {
      labScene.launchWave();
    },
    triggerThermalSurge() {
      labScene.triggerThermalSurge();
    },
    setMode(mode: LabMode) {
      labScene.setMode(mode);
    },
    setParams(partial: Partial<QuantumParams>) {
      labScene.setParams(partial);
    },
  };

  window.game = handle;
}

void boot();
