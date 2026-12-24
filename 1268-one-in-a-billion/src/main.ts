import Phaser from 'phaser';
import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { EPOCHS } from './content';
import { LabScene } from './scenes/LabScene';
import { CosmologySim } from './simulation';
import { SaveData } from './types';
import { HudController } from './ui/HudController';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  bestScore: 0,
  highestEpoch: 0,
  skipBriefings: false
};

async function bootstrap(): Promise<void> {
  // Wait for curated offline fonts so canvas text uses Chakra Petch cleanly
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  // Persistent save hydration
  const rawSave = await loadState<Partial<SaveData>>('one_in_a_billion_save', DEFAULT_SAVE);
  const saveData: SaveData = {
    schemaVersion: 1,
    bestScore: Number.isFinite(rawSave?.bestScore) ? Number(rawSave.bestScore) : 0,
    highestEpoch: Number.isFinite(rawSave?.highestEpoch) ? Number(rawSave.highestEpoch) : 0,
    skipBriefings: Boolean(rawSave?.skipBriefings)
  };

  // Audio setup (@pillowfort/web-kit/audio)
  const audio = createAudio({
    bgmVolume: 0.34,
    sfxVolume: 0.65,
    muteStorageKey: 'one_in_a_billion_muted',
    defaultSfxMinGapMs: 70
  });

  let audioLoaded = false;
  const audioLoadPromise = audio
    .load({
      bgm: 'assets/audio/bgm_cosmic_lab.mp3',
      annihilate: 'assets/audio/sfx_annihilate.wav',
      inject: 'assets/audio/sfx_inject.wav',
      coolant: 'assets/audio/sfx_coolant.wav',
      warning: 'assets/audio/sfx_warning.wav',
      success: 'assets/audio/sfx_success.wav',
      baryon: 'assets/audio/sfx_baryon.wav',
      click: 'assets/audio/sfx_ui_click.wav'
    })
    .then(() => {
      audioLoaded = true;
    })
    .catch(() => {
      audioLoaded = false;
    });

  let bgmStarted = false;
  const ensureAudioUnlocked = () => {
    audio.unlock();
    if (!bgmStarted) {
      bgmStarted = true;
      audioLoadPromise.then(() => {
        if (audioLoaded) {
          audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
        }
      });
    }
  };

  window.addEventListener('pointerdown', ensureAudioUnlocked, { once: true });
  window.addEventListener('keydown', ensureAudioUnlocked, { once: true });

  // Build Simulation + LabScene + HUD
  let labScene!: LabScene;
  let hud!: HudController;

  const sim = new CosmologySim({
    onAnnihilation: (intensity) => {
      labScene?.triggerAnnihilationFlash(intensity);
      if (sim.screen === 'playing' && !sim.paused) {
        audio.playSfx('annihilate', { volume: 0.24 * intensity, rate: 0.94 + Math.random() * 0.14, minGapMs: 260 });
      }
    },
    onBaryonBorn: (_count, quality) => {
      labScene?.triggerCpPulseVisual();
      audio.playSfx('baryon', { volume: 0.72, rate: quality === 'perfect' ? 1.08 : 0.96 });
      hud?.showToast(
        quality === 'perfect'
          ? '✦ PERFECT CP PULSE! +1 Surviving Matter Baryon!'
          : '✦ CP Pulse Locked! +1 Matter Baryon Saved!'
      );
    },
    onCpInject: (success, reason) => {
      if (success) {
        audio.playSfx('inject', { volume: 0.65 });
      } else {
        audio.playSfx('warning', { volume: 0.45 });
        if (reason) hud?.showToast(reason);
      }
    },
    onCoolant: (side) => {
      labScene?.triggerCoolantVisual(side);
      audio.playSfx('coolant', { volume: 0.58 });
    },
    onThermalWarning: (side) => {
      audio.playSfx('warning', { volume: 0.52, minGapMs: 1800 });
      hud?.showToast(
        side === 'matter'
          ? '⚠ Matter Chamber overheating! Fire Coolant!'
          : '⚠ Antimatter Chamber overheating! Fire Coolant!'
      );
    },
    onTutorialAdvance: (stepIndex) => {
      audio.playSfx('click', { volume: 0.6, rate: 1.15 });
      if (stepIndex === 1) {
        hud?.showToast('Great balance! Now cool the warming chambers!');
      } else if (stepIndex === 2) {
        hud?.showToast('Nice cooling! Keep steady to complete observation!');
      }
    },
    onEpochComplete: (epoch) => {
      audio.playSfx('success', { volume: 0.8 });
      saveData.bestScore = Math.max(saveData.bestScore, sim.score);
      saveData.highestEpoch = Math.max(saveData.highestEpoch, epoch.index + 1);
      saveState('one_in_a_billion_save', saveData).catch(() => {});
      hud?.showEpochResult(epoch);
    },
    onGameOver: (reason) => {
      audio.playSfx('warning', { volume: 0.75 });
      saveData.bestScore = Math.max(saveData.bestScore, sim.score);
      saveState('one_in_a_billion_save', saveData).catch(() => {});
      hud?.showGameOver(reason);
    }
  });

  const startEpochFlow = (index: number, keepScore: boolean) => {
    ensureAudioUnlocked();
    sim.startEpoch(index, keepScore);
    hud.syncScreenVisibility();
    if (index > 0) {
      hud.showExplanation(sim.epoch.explanationId);
    } else {
      hud.showToast('Welcome to Epoch 1! Follow the Tutorial Banner above to begin.');
    }
  };

  hud = new HudController(
    sim,
    {
      onStartGame: () => startEpochFlow(0, false),
      onNextEpoch: () => startEpochFlow(Math.min(EPOCHS.length - 1, sim.epochIndex + 1), true),
      onRetryEpoch: () => startEpochFlow(sim.epochIndex, true),
      onStartSandbox: () => startEpochFlow(EPOCHS.length, true),
      onTriggerCp: () => {
        ensureAudioUnlocked();
        sim.triggerCpInject();
      },
      onTriggerCoolant: () => {
        ensureAudioUnlocked();
        sim.triggerCoolant('both');
      },
      onToggleMute: () => {
        ensureAudioUnlocked();
        return audio.toggleMute();
      },
      onUiClick: () => {
        ensureAudioUnlocked();
        audio.playSfx('click', { volume: 0.55 });
      },
      onSkipBriefingsChange: (skip) => {
        saveData.skipBriefings = skip;
        saveState('one_in_a_billion_save', saveData).catch(() => {});
      }
    },
    saveData.skipBriefings
  );

  hud.setMutedLabel(audio.isMuted());

  // Periodic & tab-close autosave
  registerAutoSave(
    () => {
      saveData.bestScore = Math.max(saveData.bestScore, sim.score);
      return { one_in_a_billion_save: saveData };
    },
    { intervalMs: 12000 }
  );

  // Phaser 4 Game setup
  labScene = new LabScene();
  labScene.bindExternal(
    sim,
    () => {
      hud.updateHud();
    },
    (side) => {
      ensureAudioUnlocked();
      sim.triggerCoolant(side);
    }
  );

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#060914',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      powerPreference: 'high-performance'
    },
    scene: [labScene]
  });

  // WebGL context loss guard
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (ev) => {
        ev.preventDefault();
        sim.paused = true;
      });
      canvas.addEventListener('webglcontextrestored', () => {
        if (sim.screen === 'playing') sim.paused = false;
      });
    }
  });

  // Hardware gamepad polling + HUD sync loop
  let prevA = false;
  let prevX = false;
  const pollLoop = () => {
    const pads = navigator.getGamepads?.();
    const gp = pads ? pads[0] : null;
    if (gp && sim.screen === 'playing' && !sim.paused) {
      const axis = gp.axes[0] ?? 0;
      const dLeft = gp.buttons[14]?.pressed ?? false;
      const dRight = gp.buttons[15]?.pressed ?? false;
      if (axis < -0.3 || dLeft) {
        sim.trimLeft = true;
        sim.trimRight = false;
      } else if (axis > 0.3 || dRight) {
        sim.trimRight = true;
        sim.trimLeft = false;
      } else if (Math.abs(axis) <= 0.3 && !dLeft && !dRight) {
        // Only clear if gamepad was actively steering
      }
      const btnA = gp.buttons[0]?.pressed ?? false;
      const btnX = gp.buttons[2]?.pressed ?? false;
      if (btnA && !prevA) sim.triggerCpInject();
      if (btnX && !prevX) sim.triggerCoolant('both');
      prevA = btnA;
      prevX = btnX;
    }

    hud.updateHud();
    requestAnimationFrame(pollLoop);
  };
  requestAnimationFrame(pollLoop);

  // Expose deterministic window.game handle for automated playtesting & inspection
  window.game = {
    get state() {
      return {
        screen: sim.screen,
        score: sim.score,
        lives: Math.ceil(sim.stability / 33.4),
        epoch: sim.epochIndex + 1,
        epochName: sim.epoch.name,
        baryonsSaved: sim.totalBaryonsAllEpochs,
        photonsCreated: sim.photonsCreated,
        stability: Math.round(sim.stability),
        beamAngle: Number(sim.beamAngle.toFixed(3)),
        matterTemp: Math.round(sim.matterTemp),
        antimatterTemp: Math.round(sim.antimatterTemp),
        ratioProgress: Number(sim.ratioProgress.toFixed(3)),
        tutorialStep: sim.tutorialStep,
        paused: sim.paused,
        player: {
          x: Number((sim.beamAngle * 200).toFixed(1)),
          y: 0
        }
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      hud.updateHud();
    },
    pause() {
      sim.paused = true;
    },
    resume() {
      sim.paused = false;
    },
    startEpoch(index: number) {
      startEpochFlow(index, false);
      hud.closeExplanation();
    },
    triggerCpInject() {
      sim.triggerCpInject();
      hud.updateHud();
    },
    triggerCoolant(side: 'both' | 'matter' | 'antimatter' = 'both') {
      sim.triggerCoolant(side);
      hud.updateHud();
    }
  };
}

bootstrap();
