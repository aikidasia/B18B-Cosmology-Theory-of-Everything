import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { ObservatoryAudio } from './audio';
import { FILTER_ORDER, TARGET_SHELLS, TUTORIAL_STEPS } from './education';
import { ObservatoryRenderer } from './renderer';
import { BinarySimulation } from './sim';
import type { GameHandle, SavedProgress, WavelengthFilter } from './types';
import { ObservatoryUI } from './ui';

const SAVE_KEY = 'cosmic_dust_pinwheel_progress';

const DEFAULT_SAVE: SavedProgress = {
  schemaVersion: 1,
  bestShells: 0,
  totalShellsEver: 0,
  completedJWST: false,
  tutorialDone: false,
};

async function bootstrap(): Promise<void> {
  // Wait for curated offline OFL fonts so canvas typography renders crisply
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const canvas = document.getElementById('sim-canvas') as HTMLCanvasElement | null;
  if (!canvas) throw new Error('Missing #sim-canvas');

  const renderer = new ObservatoryRenderer(canvas);
  const audio = new ObservatoryAudio();

  let savedProgress: SavedProgress = { ...DEFAULT_SAVE };
  let spaceHeld = false;
  let pointerCanvasHeld = false;
  let buttonHeld = false;
  let gamepadHeld = false;

  const updateHoldState = () => {
    sim.setHolding(spaceHeld || pointerCanvasHeld || buttonHeld || gamepadHeld);
  };

  const persistProgress = () => {
    savedProgress.bestShells = Math.max(savedProgress.bestShells, sim.shellsForged);
    void saveState(SAVE_KEY, savedProgress);
  };

  const sim = new BinarySimulation({
    onShellForged: (shellNumber, quality, isPerfect) => {
      audio.playShellForged(shellNumber, quality);
      if (navigator.vibrate) {
        navigator.vibrate(isPerfect ? [18, 25, 22] : 15);
      }

      savedProgress.totalShellsEver += 1;
      savedProgress.bestShells = Math.max(savedProgress.bestShells, shellNumber);

      // Advance hands-on tutorial step automatically when first shell is forged!
      if (sim.tutorialActive && sim.tutorialStep === 2) {
        sim.tutorialStep = 3;
        ui.showBanner('Carbon Dust Shell #1 Forged! Watch it expand!', 3000);
      } else {
        const qualityTag = isPerfect ? 'PERFECT ALIGNMENT!' : `${Math.round(quality * 100)}% Alignment`;
        ui.showBanner(`Shell #${shellNumber} Forged — ${qualityTag}`, 2300);
      }

      // Trigger accessible concept pop-ups at natural educational moments
      if (shellNumber === 2) {
        ui.triggerConceptPopup('dust-shell', sim.tutorialActive);
      } else if (shellNumber === 5) {
        ui.triggerConceptPopup('diffraction-spikes', sim.tutorialActive);
      } else if (shellNumber === 10) {
        ui.triggerConceptPopup('radiation-pressure', sim.tutorialActive);
      }

      persistProgress();
    },
    onToolUnlocked: (tool) => {
      audio.playToolUnlock();
      if (tool === 'filter') {
        ui.showBanner('UNLOCKED: Infrared Wavelength Filter (Try MIRI vs Optical!)', 3600);
        ui.triggerConceptPopup('mid-infrared', sim.tutorialActive);
      } else if (tool === 'telemetry') {
        ui.showBanner('UNLOCKED: Live Wind Telemetry & Shock Readout!', 3400);
        ui.triggerConceptPopup('shock-zone', sim.tutorialActive);
      } else if (tool === 'tracker') {
        ui.showBanner('UNLOCKED: Dust Expansion Tracker (Cosmic Tree Rings!)', 3400);
      }
    },
    onMilestoneReached: () => {
      audio.playMilestoneFanfare();
      savedProgress.completedJWST = true;
      savedProgress.bestShells = Math.max(savedProgress.bestShells, TARGET_SHELLS);
      persistProgress();
      const snap = sim.getSnapshot();
      ui.showJwstModal(snap.avgQuality);
    },
    onPeriastronEntered: () => {
      if (sim.shellsForged === 0 && !sim.tutorialActive) {
        ui.triggerConceptPopup('periastron', false);
      }
    },
    onMissedWindow: () => {
      ui.showBanner('Periastron passed — hold inside the golden arc on the next orbit!', 2400);
    },
  });

  const ui = new ObservatoryUI({
    onStart: () => {
      audio.unlock();
      sim.startNewGame(!savedProgress.tutorialDone);
      ui.updateMuteLabel(audio.isMuted());
      ui.sync(sim, sim.getSnapshot());
    },
    onRestart: () => {
      audio.unlock();
      sim.startNewGame(false);
      ui.showBanner('New WR 140 Orbit Initialized', 1800);
      ui.sync(sim, sim.getSnapshot());
    },
    onToggleMute: () => {
      return audio.toggleMute();
    },
    onSetSpeed: (mult) => {
      audio.unlock();
      sim.setSpeed(mult);
    },
    onForgeHoldChange: (holding) => {
      audio.unlock();
      buttonHeld = holding;
      updateHoldState();
    },
    onCycleFilter: () => {
      const idx = FILTER_ORDER.indexOf(sim.filter);
      const next: WavelengthFilter = FILTER_ORDER[(idx + 1) % FILTER_ORDER.length];
      sim.filter = next;
      return next;
    },
    onToggleTelemetry: () => {
      sim.telemetryEnabled = !sim.telemetryEnabled;
    },
    onToggleTracker: () => {
      sim.trackerEnabled = !sim.trackerEnabled;
    },
    onTutorialNext: () => {
      sim.tutorialStep += 1;
      if (sim.tutorialStep >= TUTORIAL_STEPS.length) {
        sim.tutorialActive = false;
        savedProgress.tutorialDone = true;
        persistProgress();
        ui.showBanner('Tutorial complete! Forge all 17 carbon dust shells!', 2800);
      }
    },
    onTutorialSkip: () => {
      sim.tutorialActive = false;
      savedProgress.tutorialDone = true;
      persistProgress();
    },
    onEnterSandbox: () => {
      sim.sandboxMode = true;
      sim.screen = 'playing';
      sim.paused = false;
      if (sim.speedMultiplier === 0) sim.speedMultiplier = 1;
      ui.showBanner('Sandbox Mode Active — Keep forging & exploring JWST filters!', 3000);
    },
    onUiClick: () => {
      audio.unlock();
      audio.playUiClick();
    },
  });

  // Load saved lifetime progress asynchronously
  void loadState<SavedProgress>(SAVE_KEY, DEFAULT_SAVE).then((loaded) => {
    if (loaded && typeof loaded === 'object') {
      savedProgress = {
        ...DEFAULT_SAVE,
        ...loaded,
        bestShells: Number.isFinite(loaded.bestShells) ? loaded.bestShells : 0,
        totalShellsEver: Number.isFinite(loaded.totalShellsEver) ? loaded.totalShellsEver : 0,
      };
      ui.setSavedRecord(savedProgress);
    }
  });

  registerAutoSave(() => ({ [SAVE_KEY]: savedProgress }), { intervalMs: 12000 });

  // Direct canvas pointer interaction: press & hold anywhere on the canvas to focus the shock zone
  canvas.addEventListener('pointerdown', (e) => {
    if (sim.screen !== 'playing') return;
    e.preventDefault();
    audio.unlock();
    pointerCanvasHeld = true;
    updateHoldState();
  });
  window.addEventListener('pointerup', () => {
    if (pointerCanvasHeld) {
      pointerCanvasHeld = false;
      updateHoldState();
    }
  });
  window.addEventListener('pointercancel', () => {
    if (pointerCanvasHeld) {
      pointerCanvasHeld = false;
      updateHoldState();
    }
  });

  // Keyboard controls (Space to hold/focus shock, 1/2/3/P for speed, G for glossary, M for mute)
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'Space') {
      if (sim.screen === 'playing') {
        e.preventDefault();
        audio.unlock();
        spaceHeld = true;
        updateHoldState();
      } else if (sim.screen === 'title') {
        e.preventDefault();
        audio.unlock();
        sim.startNewGame(!savedProgress.tutorialDone);
        ui.updateMuteLabel(audio.isMuted());
      }
    } else if (sim.screen === 'playing') {
      if (e.key === '1') sim.setSpeed(1);
      else if (e.key === '2') sim.setSpeed(2);
      else if (e.key === '3' || e.key === '4') sim.setSpeed(4);
      else if (e.key === 'p' || e.key === 'P') sim.setSpeed(sim.paused ? 1 : 0);
      else if (e.key === 'g' || e.key === 'G') ui.openGlossary();
      else if (e.key === 'm' || e.key === 'M') ui.updateMuteLabel(audio.toggleMute());
      else if (e.key === 'Escape') ui.closeGlossary();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      spaceHeld = false;
      updateHoldState();
    }
  });

  // Responsive viewport resize
  const onResize = () => renderer.resize();
  window.addEventListener('resize', onResize);

  // Hardware Gamepad polling
  const pollGamepad = () => {
    if (!navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    let anyPressed = false;
    for (const pad of pads) {
      if (!pad) continue;
      if (pad.buttons[0]?.pressed || pad.buttons[7]?.pressed) {
        anyPressed = true;
      }
    }
    if (anyPressed !== gamepadHeld) {
      gamepadHeld = anyPressed;
      updateHoldState();
    }
  };

  // Expose deterministic window.game handle for playtesting and inspection
  const gameHandle: GameHandle = {
    get state() {
      return sim.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      renderer.render(sim);
      ui.sync(sim, sim.getSnapshot());
    },
    pause() {
      sim.setSpeed(0);
      ui.sync(sim, sim.getSnapshot());
    },
    resume() {
      sim.setSpeed(1);
      ui.sync(sim, sim.getSnapshot());
    },
    start() {
      sim.startNewGame(!savedProgress.tutorialDone);
      ui.sync(sim, sim.getSnapshot());
    },
    forgeNow() {
      sim.igniteCarbonDustShell();
      renderer.render(sim);
      ui.sync(sim, sim.getSnapshot());
    },
    setSpeed(mult: number) {
      sim.setSpeed(mult);
      ui.sync(sim, sim.getSnapshot());
    },
    setFilter(filter: WavelengthFilter) {
      sim.filter = filter;
      renderer.render(sim);
      ui.sync(sim, sim.getSnapshot());
    },
    skipTutorial() {
      sim.tutorialActive = false;
      ui.sync(sim, sim.getSnapshot());
    },
    openGlossary() {
      ui.openGlossary();
    },
  };
  window.game = gameHandle;

  // Main animation loop
  let lastTime = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    pollGamepad();
    sim.step(dt);
    audio.updateContinuous(
      sim.periastronProximity,
      sim.shockCharge,
      sim.holdingShock,
      sim.screen === 'playing' && !sim.paused,
    );
    renderer.render(sim);
    ui.sync(sim, sim.getSnapshot());

    requestAnimationFrame(loop);
  };

  ui.updateMuteLabel(audio.isMuted());
  renderer.render(sim);
  ui.sync(sim, sim.getSnapshot());
  requestAnimationFrame(loop);
}

void bootstrap();
