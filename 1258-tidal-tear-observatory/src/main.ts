import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { SoundEngine } from './audio/soundEngine';
import { LightCurveChart } from './render/lightCurveChart';
import { ObservatoryRenderer } from './render/observatoryRenderer';
import { TdeSimulation } from './sim/tdeSimulation';
import { ConceptId, SaveData, StarTypeId } from './types';
import { HudController } from './ui/hudController';

const SAVE_KEY = 'tidal_tear_observatory_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  solvedCaseIds: [],
  seenConcepts: [],
  tutorialDone: false,
  currentCaseIndex: 0,
};

function hydrateSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SAVE, solvedCaseIds: [], seenConcepts: [] };
  }
  const obj = raw as Partial<SaveData>;
  return {
    schemaVersion: 1,
    solvedCaseIds: Array.isArray(obj.solvedCaseIds)
      ? obj.solvedCaseIds.filter((s): s is string => typeof s === 'string')
      : [],
    seenConcepts: Array.isArray(obj.seenConcepts)
      ? obj.seenConcepts.filter((s): s is ConceptId => typeof s === 'string')
      : [],
    tutorialDone: Boolean(obj.tutorialDone),
    currentCaseIndex: Number.isFinite(obj.currentCaseIndex) ? Number(obj.currentCaseIndex) : 0,
  };
}

async function bootstrap(): Promise<void> {
  const simCanvas = document.getElementById('sim-canvas') as HTMLCanvasElement;
  const chartCanvas = document.getElementById('chart-canvas') as HTMLCanvasElement;
  if (!simCanvas || !chartCanvas) {
    throw new Error('Missing required canvas elements');
  }

  // Load fonts in background without stalling boot
  if (document.fonts?.ready) {
    document.fonts.ready.catch(() => undefined);
  }

  const loadedRaw = await loadState<SaveData>(SAVE_KEY, DEFAULT_SAVE);
  const saveData = hydrateSave(loadedRaw);

  const sound = new SoundEngine();
  sound.preload().catch(() => undefined);

  const renderer = new ObservatoryRenderer(simCanvas);
  const chart = new LightCurveChart(chartCanvas);

  let hud: HudController | null = null;

  const sim = new TdeSimulation({
    onPhaseChange: (phase) => hud?.onPhaseChange(phase),
    onConceptTrigger: (concept) => hud?.triggerConcept(concept),
    onToast: (msg) => hud?.showToast(msg),
  });

  const persist = () => {
    saveState(SAVE_KEY, saveData).catch(() => undefined);
  };

  hud = new HudController(sim, renderer, sound, saveData, {
    onStartGame: () => {
      renderer.resize();
      chart.resize();
    },
    onSaveRequested: persist,
  });

  // Start live animated TDE demo behind the Title Screen
  sim.startTitleDemo();

  // Periodic & tab-close autosave
  registerAutoSave(() => ({ [SAVE_KEY]: saveData }), { intervalMs: 12000, key: SAVE_KEY });

  // Resize handling
  const onResize = () => {
    renderer.resize();
    chart.resize();
  };
  window.addEventListener('resize', onResize);

  // Main animation loop
  let paused = false;
  let lastTs = performance.now();
  let hudAccum = 0;

  const updateGameHandle = () => {
    if (!window.game || !hud) return;
    window.game.state = {
      screen: hud.screen,
      score: saveData.solvedCaseIds.length * 100,
      lives: 3,
      phase: sim.phase,
      caseIndex: sim.currentCase.index,
      solvedCount: saveData.solvedCaseIds.length,
      simMonths: Number(sim.simMonths.toFixed(2)),
      flareActive: sim.phase === 'flaring',
      player: {
        starType: sim.starTypeId,
        approachRatio: Number(sim.approachRatio.toFixed(2)),
        estimatedMass: Number(hud.estimatedMass.toFixed(1)),
        matchPercent: hud.currentFitPercent,
      },
    };
  };

  const stepFixed = (dt: number) => {
    sim.step(dt, hud?.screen === 'title');
    hudAccum += dt;
    if (hudAccum >= 0.08) {
      hud?.tick(hudAccum);
      hudAccum = 0;
    }
    updateGameHandle();
  };

  const renderFrame = () => {
    renderer.render(sim, hud?.screen === 'title');
    if (hud?.screen === 'playing') {
      chart.render(sim, hud.estimatedMass);
    }
  };

  const loop = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;
    if (!paused) {
      stepFixed(dt);
    }
    renderFrame();
    requestAnimationFrame(loop);
  };

  // Expose deterministic window.game handle for testing & inspection
  window.game = {
    state: {
      screen: 'title',
      score: 0,
      lives: 3,
      phase: sim.phase,
      caseIndex: sim.currentCase.index,
      solvedCount: saveData.solvedCaseIds.length,
      simMonths: 0,
      flareActive: false,
      player: {
        starType: sim.starTypeId,
        approachRatio: sim.approachRatio,
        estimatedMass: hud.estimatedMass,
        matchPercent: 0,
      },
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        stepFixed(dt);
      }
      renderFrame();
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
      lastTs = performance.now();
    },
    startGame() {
      hud?.enterObservatory();
      updateGameHandle();
      renderFrame();
    },
    launchStar() {
      sim.launch();
      hud?.syncControlsFromSim();
      updateGameHandle();
      renderFrame();
    },
    selectCase(index: number) {
      hud?.selectCase(index);
      updateGameHandle();
      renderFrame();
    },
    setApproach(ratio: number) {
      sim.setApproachRatio(ratio);
      hud?.syncControlsFromSim();
      updateGameHandle();
      renderFrame();
    },
    setStarType(id: StarTypeId) {
      sim.setStarType(id);
      hud?.syncControlsFromSim();
      updateGameHandle();
      renderFrame();
    },
    setMassEstimate(massMillionSolar: number) {
      if (hud) {
        hud.estimatedMass = Math.max(1, Math.min(32, massMillionSolar));
        const slider = document.getElementById('slider-mass') as HTMLInputElement | null;
        if (slider) slider.value = hud.estimatedMass.toFixed(1);
        hud.syncEstimatorReadout();
      }
      updateGameHandle();
      renderFrame();
    },
  };

  updateGameHandle();
  renderFrame();
  requestAnimationFrame(loop);
}

bootstrap().catch((err) => {
  console.error('Failed to bootstrap Tidal Tear Observatory:', err);
});
