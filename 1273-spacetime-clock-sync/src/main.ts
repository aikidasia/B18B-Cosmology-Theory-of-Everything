import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { OrbitalRenderer } from './renderer';
import { Simulation, type SfxEvent } from './simulation';
import type { GameHandle, SaveData } from './types';
import { GameUI } from './ui';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  highestShift: 1,
  tutorialCompleted: false,
};

const SAVE_KEY = 'spacetime_clock_sync_v1';

async function bootstrap(): Promise<void> {
  // Wait briefly for offline @font-face fonts so canvas text renders crisply
  if (document.fonts && document.fonts.ready) {
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 400))]);
  }

  // Load persistent progress via @pillowfort/web-kit/platform
  const rawSave = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
  const saveData: SaveData = {
    schemaVersion: 1,
    highScore: Number.isFinite(rawSave?.highScore) ? Number(rawSave.highScore) : 0,
    highestShift: Number.isFinite(rawSave?.highestShift)
      ? Math.max(1, Math.min(5, Number(rawSave.highestShift)))
      : 1,
    tutorialCompleted: Boolean(rawSave?.tutorialCompleted),
  };

  // Initialize audio manager (unlocks on first user gesture)
  const audio = createAudio({
    bgmVolume: 0.34,
    sfxVolume: 0.65,
    muteStorageKey: 'spacetime_clock_sync_muted',
  });

  let audioLoaded = false;
  let audioUnlocked = false;
  const loadAudioPromise = audio.load({
    bgm: 'assets/audio/orbital_bgm.mp3',
    tick: 'assets/audio/tick.wav',
    ui_click: 'assets/audio/ui_click.wav',
    lock: 'assets/audio/lock.wav',
    shift_clear: 'assets/audio/shift_clear.wav',
    flare_warn: 'assets/audio/flare_warn.wav',
    flare_static: 'assets/audio/flare_static.wav',
    drift_alert: 'assets/audio/drift_alert.wav',
  }).then(() => {
    audioLoaded = true;
    if (audioUnlocked) {
      audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  });
  void loadAudioPromise;

  const ensureAudioUnlocked = () => {
    if (!audioUnlocked) {
      audioUnlocked = true;
      void audio.unlock();
      if (audioLoaded) {
        audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
  };

  const playSfx = (sfx: SfxEvent) => {
    if (!audioUnlocked || !audioLoaded) return;
    const minGapMs = sfx === 'tick' ? 35 : 80;
    const vol = sfx === 'tick' ? 0.45 : sfx === 'flare_static' ? 0.55 : 0.7;
    audio.playSfx(sfx, { volume: vol, minGapMs });
  };

  const persistSave = (patch: Partial<SaveData>) => {
    if (patch.highScore !== undefined) saveData.highScore = Math.max(saveData.highScore, patch.highScore);
    if (patch.highestShift !== undefined) saveData.highestShift = Math.max(saveData.highestShift, patch.highestShift);
    if (patch.tutorialCompleted !== undefined) saveData.tutorialCompleted = patch.tutorialCompleted;
    void saveState(SAVE_KEY, saveData);
  };

  const sim = new Simulation(saveData, {
    onSfx: playSfx,
    onSave: persistSave,
  });

  const canvas = document.getElementById('orbital-canvas') as HTMLCanvasElement;
  const renderer = new OrbitalRenderer(canvas);

  const ui = new GameUI(sim, {
    onStartNew: () => {
      playSfx('ui_click');
      sim.startNewGame(0, false);
      ui.update();
    },
    onContinue: () => {
      playSfx('ui_click');
      sim.startNewGame(Math.max(0, saveData.highestShift - 1), true);
      ui.update();
    },
    onRetryShift: () => {
      sim.retryCurrentShift();
      ui.update();
    },
    onBackToTitle: () => {
      playSfx('ui_click');
      sim.state.screen = 'title';
      ui.configureTitleSave(saveData.highScore, saveData.highestShift);
      ui.update();
    },
    onToggleMute: () => {
      const muted = audio.toggleMute();
      return muted;
    },
    onUnlockAudio: ensureAudioUnlocked,
    onUiClick: () => playSfx('ui_click'),
  });

  ui.setMuteLabel(audio.isMuted());
  ui.configureTitleSave(saveData.highScore, saveData.highestShift);

  // Register periodic / tab-close auto-save
  const unsubscribeAutoSave = registerAutoSave(
    () => ({ [SAVE_KEY]: { ...saveData, highScore: Math.max(saveData.highScore, sim.state.highScore) } }),
    { intervalMs: 12000 },
  );

  // Allow clicking/tapping satellites directly on the canvas to select them
  canvas.addEventListener('pointerdown', (e) => {
    ensureAudioUnlocked();
    if (sim.state.screen !== 'playing' || sim.state.activePopupQueue.length > 0) return;
    const hitIdx = renderer.hitTestSatellite(e.clientX, e.clientY, sim);
    if (hitIdx !== -1) {
      sim.selectSatellite(hitIdx);
    }
  });

  // Keyboard controls
  window.addEventListener('keydown', (e) => {
    ensureAudioUnlocked();
    if (ui.isGlossaryOpen()) {
      if (e.key === 'Escape') {
        ui.setGlossaryOpen(false);
      }
      return;
    }

    if (sim.state.screen === 'title') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        sim.startNewGame(0, false);
      }
      return;
    }

    if (sim.state.screen !== 'playing') return;

    if (sim.state.activePopupQueue.length > 0) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        sim.dismissCurrentPopup();
      }
      return;
    }

    const step = e.shiftKey ? 5 : 1;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      sim.nudgeSlider(-step);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      sim.nudgeSlider(step);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      sim.tryManualLock();
    } else if (e.key === '1' || e.key === '2' || e.key === '3') {
      const idx = Number(e.key) - 1;
      sim.selectSatellite(idx);
    }
  });

  // Hardware gamepad polling (optional bonus)
  let gamepadRepeatTimer = 0;
  const pollGamepad = (dt: number) => {
    if (sim.state.screen !== 'playing' || sim.state.activePopupQueue.length > 0) return;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (!pad) return;
    gamepadRepeatTimer = Math.max(0, gamepadRepeatTimer - dt);
    const axisX = pad.axes[0] ?? 0;
    const dpadLeft = pad.buttons[14]?.pressed;
    const dpadRight = pad.buttons[15]?.pressed;
    if (gamepadRepeatTimer <= 0) {
      if (axisX < -0.35 || dpadLeft) {
        sim.nudgeSlider(-1);
        gamepadRepeatTimer = 0.09;
      } else if (axisX > 0.35 || dpadRight) {
        sim.nudgeSlider(1);
        gamepadRepeatTimer = 0.09;
      }
    }
    if (pad.buttons[0]?.pressed) {
      sim.tryManualLock();
    }
  };

  // Responsive resize
  const onResize = () => renderer.resize();
  window.addEventListener('resize', onResize);
  window.addEventListener('beforeunload', () => {
    unsubscribeAutoSave();
    window.removeEventListener('resize', onResize);
  });

  // Expose deterministic window.game handle for playtesting
  const handle: GameHandle = {
    get state() {
      const active = sim.getActiveSatellite();
      return {
        screen: sim.state.screen,
        score: sim.state.score,
        lives: sim.state.lives,
        shift: sim.state.shiftNumber,
        integrity: Math.round(sim.state.integrity),
        driftKm: Number(sim.state.activeDriftKm.toFixed(2)),
        lockedCount: sim.state.lockedCount,
        totalSatellites: sim.state.totalSatellites,
        flareActive: sim.state.flareActive,
        tutorialStep: sim.state.tutorialStep,
        activeSatOffset: active ? active.sliderUs : 0,
        activeSatTarget: active ? sim.getTargetUs(active) : 0,
        player: {
          x: active ? Math.round(active.screenX) : 0,
          y: active ? Math.round(active.screenY) : 0,
          offset: active ? active.sliderUs : 0,
        },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      renderer.render(sim);
      ui.update();
    },
    pause() {
      sim.state.paused = true;
    },
    resume() {
      sim.state.paused = false;
    },
    setOffset(val: number) {
      sim.setActiveSlider(val, false);
      ui.update();
    },
    triggerFlare() {
      sim.triggerSolarFlare();
      renderer.render(sim);
      ui.update();
    },
    dismissPopups() {
      sim.dismissAllPopups();
      ui.update();
    },
  };
  window.game = handle;

  // Main animation loop
  let lastTime = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    pollGamepad(dt);
    sim.step(dt);
    renderer.render(sim);
    ui.update();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

void bootstrap();
