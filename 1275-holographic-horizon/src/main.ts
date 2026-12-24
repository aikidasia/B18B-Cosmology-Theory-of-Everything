import Phaser from 'phaser';
import { HorizonScene } from './scenes/HorizonScene';
import { AudioController } from './systems/audio';
import { HorizonSimulation } from './systems/simulation';
import { OverlayController } from './ui/OverlayController';

async function bootstrap(): Promise<void> {
  // Ensure offline OFL fonts are ready before drawing Canvas/WebGL typography
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed gracefully if font loading promise rejects
    }
  }

  const sim = new HorizonSimulation();
  const audio = new AudioController();
  const overlay = new OverlayController(sim, audio);
  const scene = new HorizonScene();

  // Preload audio in parallel with Phaser boot
  audio.preload().catch(() => {
    // Audio preload failure should never block gameplay
  });

  scene.bindExternal(sim, audio, () => {
    overlay.markSceneReady();
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    backgroundColor: '#070913',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      roundPixels: false,
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Register deterministic window.game debug & playtest handle
  const buildState = () => {
    const snap = sim.getSnapshot();
    return {
      screen: snap.screen,
      score: snap.score,
      lives: Math.max(0, snap.totalBits - (snap.totalBits - snap.bitsRecovered)),
      phase: snap.phase,
      evaporationT: Number(snap.evaporationT.toFixed(3)),
      bitsRecovered: snap.bitsRecovered,
      totalBits: snap.totalBits,
      accuracy: snap.accuracy,
      currentEntropy: Number(snap.currentEntropy.toFixed(3)),
      paused: snap.paused,
      player: { x: Math.round(window.innerWidth * 0.3), y: Math.round(window.innerHeight * 0.5) },
    };
  };

  window.game = {
    get state() {
      return buildState();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
    },
    pause() {
      sim.paused = true;
      sim.emitState();
    },
    resume() {
      sim.paused = false;
      sim.emitState();
    },
    startSimulation() {
      overlay.startSimulation();
    },
    restart() {
      sim.startNewRun();
    },
  };
}

bootstrap();
