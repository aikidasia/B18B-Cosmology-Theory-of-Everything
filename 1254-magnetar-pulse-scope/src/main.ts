import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { ScopeAudio } from './audio';
import { TUTORIAL_STEPS } from './education';
import { ScopeRenderer } from './renderer';
import { MagnetarSimulation } from './simulation';
import { SaveData } from './types';
import { ScopeUI } from './ui';

const SAVE_KEY = 'magnetar_pulse_scope_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  unlockedBreakthroughIds: [],
  seenConcepts: [],
  tutorialCompleted: false,
};

async function bootstrap(): Promise<void> {
  // Wait briefly for offline OFL fonts so canvas text renders crisp
  if (document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 600)),
    ]);
  }

  const rawSaved = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
  const saved: SaveData = {
    ...DEFAULT_SAVE,
    ...(rawSaved && typeof rawSaved === 'object' ? rawSaved : {}),
    highScore: Number.isFinite(rawSaved?.highScore) ? (rawSaved.highScore as number) : 0,
    unlockedBreakthroughIds: Array.isArray(rawSaved?.unlockedBreakthroughIds)
      ? rawSaved.unlockedBreakthroughIds
      : [],
    seenConcepts: Array.isArray(rawSaved?.seenConcepts) ? rawSaved.seenConcepts : [],
    tutorialCompleted: Boolean(rawSaved?.tutorialCompleted),
  };

  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const renderer = new ScopeRenderer(canvas);
  const audio = new ScopeAudio();
  const sim = new MagnetarSimulation(saved);

  // Preload BGM in background
  void audio.preload();

  let tutorialCompleted = saved.tutorialCompleted;

  const buildSavePayload = (): SaveData => ({
    schemaVersion: 1,
    highScore: sim.state.highScore,
    unlockedBreakthroughIds: [...sim.state.unlockedBreakthroughIds],
    seenConcepts: [...sim.state.seenConcepts],
    tutorialCompleted,
  });

  const persistProgress = () => {
    void saveState(SAVE_KEY, buildSavePayload());
  };

  const ui = new ScopeUI({
    onStart: () => {
      audio.unlockAndStartBgm();
      sim.startNewRun(!tutorialCompleted);
      ui.sync(sim.state);
      handleResize();
    },
    onFreqChange: (val) => {
      audio.unlockAndStartBgm();
      sim.setPlayerFreq(val);
    },
    onDMChange: (val) => {
      audio.unlockAndStartBgm();
      sim.setPlayerDM(val);
    },
    onStandoffChange: (val) => {
      audio.unlockAndStartBgm();
      sim.setStandoffKm(val);
    },
    onPowerDump: () => {
      audio.unlockAndStartBgm();
      sim.triggerPowerDump();
    },
    onToggleMute: () => audio.toggleMute(),
    onTutorialNext: () => {
      if (sim.state.tutorialStep < TUTORIAL_STEPS.length - 1) {
        sim.state.tutorialStep += 1;
      } else {
        sim.state.tutorialActive = false;
        tutorialCompleted = true;
        if (!sim.state.activeConcept && !ui.isLogOpen()) {
          sim.state.paused = false;
        }
        persistProgress();
      }
      ui.sync(sim.state);
    },
    onTutorialSkip: () => {
      sim.state.tutorialActive = false;
      tutorialCompleted = true;
      if (!sim.state.activeConcept && !ui.isLogOpen()) {
        sim.state.paused = false;
      }
      persistProgress();
      ui.sync(sim.state);
    },
    onTutorialReplay: () => {
      if (sim.state.screen !== 'playing') return;
      sim.state.tutorialActive = true;
      sim.state.tutorialStep = 0;
      ui.sync(sim.state);
    },
    onConceptDismiss: () => {
      ui.hideConceptPopup();
      sim.dismissConcept();
      persistProgress();
    },
    onLogToggle: (open) => {
      if (open) {
        sim.state.hasUnreadLog = false;
        if (sim.state.screen === 'playing') sim.state.paused = true;
      } else if (
        sim.state.screen === 'playing' &&
        !sim.state.tutorialActive &&
        !sim.state.activeConcept
      ) {
        sim.state.paused = false;
      }
      ui.sync(sim.state);
    },
    onRestart: () => {
      audio.unlockAndStartBgm();
      sim.startNewRun(false);
      ui.sync(sim.state);
      handleResize();
    },
    onContinueEndless: () => {
      sim.state.paused = false;
      ui.showBanner('ENDLESS DEEP-SPACE MONITORING ACTIVE', false);
      ui.sync(sim.state);
    },
    onUiClick: () => {
      audio.unlockAndStartBgm();
      audio.playUiClick();
    },
  });

  ui.updateMuteLabel(audio.isMuted());

  // Wire simulation events to audio, UI, and storage
  sim.on('lockAcquired', () => {
    audio.playLockChime();
  });

  sim.on('starquakeStart', () => {
    audio.playStarquakeAlarm();
    navigator.vibrate?.([35, 30, 50]);
  });

  sim.on('powerDump', () => {
    audio.playPowerDump();
    navigator.vibrate?.(20);
  });

  sim.on('overloadTrip', () => {
    audio.playOverloadFail();
    navigator.vibrate?.([60, 40, 80]);
  });

  sim.on('breakthroughUnlocked', () => {
    audio.playBreakthrough();
    navigator.vibrate?.([20, 20, 40]);
    persistProgress();
  });

  sim.on('conceptTrigger', (id) => {
    ui.showConceptPopup(id);
    persistProgress();
  });

  sim.on('banner', (text, danger) => {
    ui.showBanner(text, Boolean(danger));
  });

  sim.on('victory', () => {
    persistProgress();
    ui.showEndModal('victory', sim.state);
  });

  sim.on('gameover', () => {
    persistProgress();
    ui.showEndModal('gameover', sim.state);
  });

  // Periodic & tab-close auto-save
  registerAutoSave(() => ({ [SAVE_KEY]: buildSavePayload() }), {
    intervalMs: 12000,
    key: SAVE_KEY,
  });

  // Responsive layout resize
  const handleResize = () => {
    const insets = ui.getLayoutInsets();
    renderer.resize(insets.top, insets.bottom);
  };
  window.addEventListener('resize', handleResize);
  handleResize();

  // Keyboard shortcuts
  const keysDown = new Set<string>();
  window.addEventListener('keydown', (e) => {
    keysDown.add(e.code);

    if (e.code === 'Space') {
      if (sim.state.screen === 'playing' && !sim.state.paused) {
        e.preventDefault();
        audio.unlockAndStartBgm();
        sim.triggerPowerDump();
      }
    } else if (e.code === 'KeyM') {
      const muted = audio.toggleMute();
      ui.updateMuteLabel(muted);
    } else if (e.code === 'KeyL' && sim.state.screen === 'playing') {
      if (ui.isLogOpen()) ui.closeLog();
      else ui.openLog('breakthroughs');
    } else if (e.code === 'Escape' && ui.isLogOpen()) {
      ui.closeLog();
    }
  });

  window.addEventListener('keyup', (e) => {
    keysDown.delete(e.code);
  });

  // Poll continuous keyboard & hardware gamepad adjustments
  let prevGamepadDump = false;
  const pollContinuousInputs = (dt: number) => {
    if (sim.state.screen !== 'playing' || sim.state.paused) return;

    let dFreq = 0;
    let dDM = 0;
    let dStand = 0;

    if (keysDown.has('ArrowRight') || keysDown.has('KeyD')) dFreq += 1;
    if (keysDown.has('ArrowLeft') || keysDown.has('KeyA')) dFreq -= 1;
    if (keysDown.has('ArrowUp') || keysDown.has('KeyW')) dDM += 1;
    if (keysDown.has('ArrowDown') || keysDown.has('KeyS')) dDM -= 1;
    if (keysDown.has('KeyE')) dStand += 1;
    if (keysDown.has('KeyQ')) dStand -= 1;

    // Hardware gamepad support
    const pads = navigator.getGamepads?.();
    if (pads) {
      for (const gp of pads) {
        if (!gp) continue;
        if (Math.abs(gp.axes[0] ?? 0) > 0.18) dFreq += gp.axes[0];
        if (Math.abs(gp.axes[1] ?? 0) > 0.18) dDM -= gp.axes[1];
        if (Math.abs(gp.axes[2] ?? 0) > 0.25) dStand += gp.axes[2];
        const dumpPressed = Boolean(gp.buttons[0]?.pressed || gp.buttons[2]?.pressed);
        if (dumpPressed && !prevGamepadDump) {
          audio.unlockAndStartBgm();
          sim.triggerPowerDump();
        }
        prevGamepadDump = dumpPressed;
      }
    }

    if (dFreq !== 0) sim.setPlayerFreq(sim.state.playerFreq + dFreq * 360 * dt);
    if (dDM !== 0) sim.setPlayerDM(sim.state.playerDM + dDM * 320 * dt);
    if (dStand !== 0) sim.setStandoffKm(sim.state.standoffKm + dStand * 1400 * dt);
  };

  // Expose deterministic window.game handle for playtesting & inspection
  const syncWindowHandle = () => {
    const s = sim.state;
    window.game = {
      state: {
        screen: s.screen,
        score: s.score,
        lives: s.lives,
        player: {
          freq: Math.round(s.playerFreq),
          dm: Math.round(s.playerDM),
          standoffKm: Math.round(s.standoffKm),
          lockQuality: Number(s.lockQuality.toFixed(3)),
          decodeProgress: Number(s.decodeProgress.toFixed(1)),
        },
        overloadLevel: Number(s.overloadLevel.toFixed(1)),
        starquakeActive: s.starquakeActive,
        breakthroughsUnlocked: s.unlockedBreakthroughIds.length,
        paused: s.paused,
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(stepDt);
        }
        ui.sync(sim.state);
        renderer.render(sim.state);
        syncWindowHandle();
      },
      pause() {
        sim.state.paused = true;
        ui.sync(sim.state);
      },
      resume() {
        sim.state.paused = false;
        ui.sync(sim.state);
      },
      triggerStarquake() {
        sim.triggerStarquake();
        ui.sync(sim.state);
      },
      powerDump() {
        sim.triggerPowerDump();
        ui.sync(sim.state);
      },
      setControls(freq: number, dm: number, standoffKm?: number) {
        sim.setPlayerFreq(freq);
        sim.setPlayerDM(dm);
        if (typeof standoffKm === 'number') sim.setStandoffKm(standoffKm);
        ui.sync(sim.state);
      },
    };
  };

  syncWindowHandle();
  ui.sync(sim.state);
  renderer.render(sim.state);

  // Main 60Hz animation loop
  let lastTime = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    pollContinuousInputs(dt);
    sim.step(dt);
    audio.updateContinuous(
      sim.state.screen === 'playing' && !sim.state.paused,
      sim.state.lockQuality,
      sim.state.overloadLevel,
      sim.state.time
    );
    ui.sync(sim.state);
    renderer.render(sim.state);
    syncWindowHandle();

    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

void bootstrap();
