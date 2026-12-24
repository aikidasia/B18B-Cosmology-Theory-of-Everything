import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { CosmicAudio } from './audio';
import { GalaxySimulation } from './simulation';
import { GalaxyScene } from './scenes/GalaxyScene';
import { ObservatoryUI } from './ui';
import { SpectrumMode } from './types';

interface SavedProgress {
  highScore: number;
}

const SAVE_KEY = 'starburst_galaxy_keeper_v1';

async function bootstrap(): Promise<void> {
  // Wait briefly for offline @font-face fonts so typography renders crisply
  if (document.fonts?.ready) {
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))]);
  }

  const saved = await loadState<SavedProgress>(SAVE_KEY, { highScore: 0 });
  const audio = new CosmicAudio();
  void audio.preload();

  const sim = new GalaxySimulation(saved.highScore ?? 0);
  const ui = new ObservatoryUI(sim, audio);

  // Persist high score when improved
  let lastSavedHigh = saved.highScore ?? 0;
  sim.on('stateChanged', (st) => {
    if (st.highScore > lastSavedHigh && (st.screen === 'victory' || st.screen === 'gameover' || st.highScore - lastSavedHigh >= 250)) {
      lastSavedHigh = st.highScore;
      void saveState<SavedProgress>(SAVE_KEY, { highScore: lastSavedHigh });
    }
  });

  const container = document.getElementById('game-container') ?? document.body;

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: container,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#050712',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: '100%',
      height: '100%',
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      roundPixels: false,
    },
    scene: [new GalaxyScene(sim, audio)],
  };

  const game = new Phaser.Game(config);

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        sim.setPaused(true);
      });
      canvas.addEventListener('webglcontextrestored', () => {
        if (sim.state.screen === 'playing' && !sim.state.activeConcept) {
          sim.setPaused(false);
        }
      });
    }
  });

  // Hardware gamepad polling in animation loop
  const pollLoop = (now: number) => {
    ui.pollGamepad(now);
    requestAnimationFrame(pollLoop);
  };
  requestAnimationFrame(pollLoop);

  // Pause gracefully on background tab
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && sim.state.screen === 'playing' && !sim.state.paused) {
      sim.setPaused(true);
    }
  });

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      const s = sim.state;
      return {
        screen: s.screen,
        score: s.score,
        lives: Math.max(0, Math.ceil(s.stability / 25)),
        myr: Math.round(s.myr),
        gasPressure: Math.round(s.gasPressure),
        starburstRate: Math.round(s.starburstRate),
        supernovaFeedback: Math.round(s.supernovaFeedback),
        stability: Math.round(s.stability),
        spectrum: s.spectrum,
        prologueStep: s.prologueStep,
        paused: s.paused,
        player: {
          gasInflow: s.gasInflow,
          sifterActive: s.sifterActive,
        },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
    },
    pause() {
      sim.setPaused(true);
    },
    resume() {
      sim.setPaused(false);
    },
    start() {
      sim.startNewGame(false);
    },
    restart() {
      sim.startNewGame(false);
    },
    setSpectrum(mode: SpectrumMode) {
      sim.setSpectrum(mode);
    },
    setGasInflow(val: number) {
      sim.setGasInflow(val);
    },
    triggerNursery() {
      return sim.triggerNursery();
    },
    dismissConcept() {
      sim.dismissConcept();
    },
    skipPrologue() {
      sim.skipPrologue();
    },
  };
}

void bootstrap();
