import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { SOURCE_SPECS } from './content';
import { CosmosRenderer } from './renderer';
import { ReionizationSimulation } from './simulation';
import type { SaveData, ScreenState, ToolId } from './types';
import { GameUI } from './ui';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  completedSectors: [],
  unlockedObservations: [],
  seenConcepts: [],
  tutorialCompleted: false,
  highScore: 0,
};

const SAVE_KEY = 'reionization_save_v1';

async function bootstrap(): Promise<void> {
  // Wait for local OFL fonts so canvas text uses Chakra Petch cleanly
  if (document.fonts?.ready) {
    try {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))]);
    } catch {
      // Proceed gracefully if font check fails
    }
  }

  const canvas = document.getElementById('cosmos-canvas') as HTMLCanvasElement | null;
  if (!canvas) throw new Error('Missing #cosmos-canvas');

  let screen: ScreenState = 'title';
  let paused = false;
  let audioUnlocked = false;
  let saveData: SaveData = structuredClone(DEFAULT_SAVE);

  const audio = createAudio({
    bgmVolume: 0.36,
    sfxVolume: 0.72,
    muteStorageKey: 'first_light_muted',
    defaultSfxMinGapMs: 55,
  });

  // Load audio assets in background
  const audioLoadPromise = audio.load({
    bgm: 'assets/audio/cosmic_ambient.mp3',
    ignite_star: 'assets/audio/sfx_ignite_star.wav',
    ignite_galaxy: 'assets/audio/sfx_ignite_galaxy.wav',
    ignite_quasar: 'assets/audio/sfx_ignite_quasar.wav',
    merge: 'assets/audio/sfx_bubble_merge.wav',
    scan: 'assets/audio/sfx_scan.wav',
    milestone: 'assets/audio/sfx_milestone.wav',
    click: 'assets/audio/sfx_ui_click.wav',
    error: 'assets/audio/sfx_error.wav',
  });

  const ensureAudioUnlocked = (): void => {
    if (audioUnlocked) return;
    audioUnlocked = true;
    audio.unlock();
    void audioLoadPromise.then(() => {
      audio.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 900 });
    });
  };

  const renderer = new CosmosRenderer(canvas);
  let ui!: GameUI;

  const persistProgress = (): void => {
    saveData = {
      schemaVersion: 1,
      completedSectors: Array.from(new Set(saveData.completedSectors)),
      unlockedObservations: sim.getUnlockedObservations(),
      seenConcepts: sim.getSeenConcepts(),
      tutorialCompleted: saveData.tutorialCompleted || !sim.tutorialActive,
      highScore: Math.max(saveData.highScore, sim.score),
    };
    void saveState(SAVE_KEY, saveData);
  };

  const sim = new ReionizationSimulation({
    onConceptTrigger: (conceptId) => {
      ui.queueConceptModal(conceptId);
      persistProgress();
    },
    onObservationUnlock: () => {
      ui.populateObservationLog(sim.getUnlockedObservations());
      ui.showToast('New Telescope Observation Logged!', 2.8);
      audio.playSfx('milestone', { volume: 0.55 });
      persistProgress();
    },
    onBubbleMerge: () => {
      audio.playSfx('merge', { volume: 0.65, jitter: 0.06 });
    },
    onSourceUnlock: (type) => {
      const spec = SOURCE_SPECS[type];
      ui.showToast(`Unlocked: ${spec.name}!`, 3.2);
      audio.playSfx('milestone', { volume: 0.7 });
    },
    onSectorComplete: () => {
      if (!saveData.completedSectors.includes(sim.sector.index)) {
        saveData.completedSectors.push(sim.sector.index);
      }
      saveData.tutorialCompleted = true;
      persistProgress();
      audio.playSfx('milestone', { volume: 0.85 });
      ui.showVictoryModal(sim);
    },
    onTutorialAdvance: (step) => {
      if (step === 3) {
        saveData.tutorialCompleted = true;
        persistProgress();
      }
    },
  });

  const startSector = (sectorIndex: number): void => {
    ensureAudioUnlocked();
    screen = 'playing';
    const runTutorial = sectorIndex === 0 && !saveData.tutorialCompleted;
    sim.loadSector(sectorIndex, runTutorial);
    ui.hideScanCard();
    ui.setScreen('playing');
    ui.populateObservationLog(sim.getUnlockedObservations());
    ui.updateHUD(sim, 0);
  };

  ui = new GameUI({
    onStartGame: (sectorIndex) => startSector(sectorIndex),
    onSelectTool: (tool) => {
      ensureAudioUnlocked();
      sim.selectedTool = tool;
      if (tool !== 'scanner') {
        ui.hideScanCard();
      }
    },
    onSkipTutorial: () => {
      sim.skipTutorial();
      saveData.tutorialCompleted = true;
      persistProgress();
    },
    onToggleMute: () => {
      ensureAudioUnlocked();
      const nextMuted = audio.toggleMute();
      ui.setMuted(nextMuted);
    },
    onSelectSector: (sectorIndex) => startSector(sectorIndex),
    onReplaySector: () => startSector(sim.sector.index),
    onModalStateChange: (open) => {
      paused = open;
      if (open) {
        ui.populateObservationLog(sim.getUnlockedObservations());
      }
    },
    onUiClick: () => {
      ensureAudioUnlocked();
      audio.playSfx('click', { volume: 0.55 });
    },
  });

  ui.setMuted(audio.isMuted());
  ui.setScreen('title');

  // Hydrate saved state safely
  try {
    const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
    if (raw && typeof raw === 'object') {
      saveData = {
        ...structuredClone(DEFAULT_SAVE),
        ...raw,
        completedSectors: Array.isArray(raw.completedSectors) ? raw.completedSectors : [],
        unlockedObservations: Array.isArray(raw.unlockedObservations)
          ? raw.unlockedObservations
          : [],
        seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts : [],
        tutorialCompleted: Boolean(raw.tutorialCompleted),
        highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
      };
      sim.hydrateProgress(saveData.seenConcepts, saveData.unlockedObservations);
      ui.populateObservationLog(saveData.unlockedObservations);
    }
  } catch {
    // Keep defaults
  }

  registerAutoSave(
    () => ({
      [SAVE_KEY]: {
        ...saveData,
        unlockedObservations: sim.getUnlockedObservations(),
        seenConcepts: sim.getSeenConcepts(),
        highScore: Math.max(saveData.highScore, sim.score),
      },
    }),
    { intervalMs: 12000 }
  );

  // Interaction on canvas (mouse + touch)
  const interactAtTile = (col: number, row: number): boolean => {
    if (screen !== 'playing' || paused) return false;
    ensureAudioUnlocked();

    if (sim.selectedTool === 'scanner') {
      const reading = sim.scanTile(col, row);
      if (reading) {
        audio.playSfx('scan', { volume: 0.72 });
        ui.renderScanCard(reading);
        return true;
      }
      return false;
    }

    const check = sim.canPlace(sim.selectedTool, col, row);
    if (!check.ok) {
      audio.playSfx('error', { volume: 0.5 });
      if (check.reason) ui.showToast(check.reason, 1.8);
      return false;
    }

    const placed = sim.placeSource(sim.selectedTool, col, row);
    if (placed) {
      if (sim.selectedTool === 'pop3') audio.playSfx('ignite_star', { volume: 0.72, jitter: 0.05 });
      else if (sim.selectedTool === 'dwarf') audio.playSfx('ignite_galaxy', { volume: 0.75, jitter: 0.04 });
      else audio.playSfx('ignite_quasar', { volume: 0.78, jitter: 0.03 });
      navigator.vibrate?.(12);
    }
    return placed;
  };

  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') {
      ui.setTouchMode(true);
      return;
    }
    if (screen !== 'playing' || paused) {
      renderer.hoveredTile = null;
      return;
    }
    renderer.hoveredTile = renderer.screenToTile(e.clientX, e.clientY, sim);
  });

  canvas.addEventListener('pointerleave', () => {
    renderer.hoveredTile = null;
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') ui.setTouchMode(true);
    ensureAudioUnlocked();
    if (screen !== 'playing' || paused) return;
    const hit = renderer.screenToTile(e.clientX, e.clientY, sim);
    if (!hit) return;
    renderer.hoveredTile = hit;
    interactAtTile(hit.col, hit.row);
  });

  // Keyboard shortcuts for desktop accessibility
  window.addEventListener('keydown', (e) => {
    if (screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      startSector(0);
      return;
    }
    if (screen !== 'playing') return;
    if (e.key === 'Escape' && ui.isModalOpen()) {
      ui.closeCurrentModal();
      return;
    }
    if (ui.isModalOpen()) return;
    if (e.key === '1') sim.selectedTool = 'pop3';
    else if (e.key === '2' && sim.unlockedSources.has('dwarf')) sim.selectedTool = 'dwarf';
    else if (e.key === '3' && sim.unlockedSources.has('quasar')) sim.selectedTool = 'quasar';
    else if (e.key.toLowerCase() === 's') sim.selectedTool = 'scanner';
    else if (e.key.toLowerCase() === 'g') ui.openGlossary();
    else if (e.key.toLowerCase() === 'l') ui.openObservationLog(sim.getUnlockedObservations());
    else if (e.key.toLowerCase() === 'm') {
      ensureAudioUnlocked();
      ui.setMuted(audio.toggleMute());
    }
  });

  // Hardware gamepad cursor navigation & placement support
  let gpCursor = { col: 0, row: 0 };
  let gpCooldown = 0;
  let gpPrevA = false;
  const pollGamepad = (dt: number): void => {
    if (screen !== 'playing' || paused) return;
    const pads = navigator.getGamepads?.();
    const gp = pads?.[0];
    if (!gp) return;
    gpCooldown = Math.max(0, gpCooldown - dt);
    const ax = gp.axes[0] ?? 0;
    const ay = gp.axes[1] ?? 0;
    if (gpCooldown <= 0 && (Math.abs(ax) > 0.45 || Math.abs(ay) > 0.45)) {
      gpCursor.col = Math.max(0, Math.min(sim.sector.cols - 1, gpCursor.col + Math.sign(ax)));
      gpCursor.row = Math.max(0, Math.min(sim.sector.rows - 1, gpCursor.row + Math.sign(ay)));
      renderer.hoveredTile = { ...gpCursor };
      gpCooldown = 0.18;
    }
    const pressedA = Boolean(gp.buttons[0]?.pressed);
    if (pressedA && !gpPrevA) {
      interactAtTile(gpCursor.col, gpCursor.row);
    }
    gpPrevA = pressedA;
  };

  window.addEventListener('resize', () => renderer.resize());

  // Deterministic window.game handle for playtesting & state inspection
  const syncWindowState = (): void => {
    if (!window.game) return;
    window.game.state = {
      screen,
      score: sim.score,
      lives: 1,
      player: {
        sectorIndex: sim.sector.index,
        energy: Math.round(sim.energy * 10) / 10,
        selectedTool: sim.selectedTool,
        sourcesPlaced: sim.sources.length,
      },
      transparency: Math.round(sim.transparency * 10) / 10,
      epochMyr: Math.round(sim.epochMyr),
      redshift: Number(sim.redshift.toFixed(1)),
      tutorialStep: sim.tutorialStep,
      tutorialActive: sim.tutorialActive,
      unlockedSources: Array.from(sim.unlockedSources),
      sectorComplete: sim.sectorComplete,
    };
  };

  window.game = {
    state: {
      screen: 'title',
      score: 0,
      lives: 1,
      player: { sectorIndex: 0, energy: 75, selectedTool: 'pop3', sourcesPlaced: 0 },
      transparency: 0,
      epochMyr: 150,
      redshift: 25,
      tutorialStep: 0,
      tutorialActive: false,
      unlockedSources: ['pop3'],
      sectorComplete: false,
    },
    sim: (seconds: number) => {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        if (screen === 'title') sim.updateAmbient(dt);
        else sim.step(dt);
      }
      ui.updateHUD(sim, dt);
      renderer.render(sim, screen, dt);
      syncWindowState();
    },
    pause: () => {
      paused = true;
    },
    resume: () => {
      paused = false;
    },
    startGame: (sectorIndex = 0) => {
      startSector(sectorIndex);
      syncWindowState();
    },
    placeAt: (col: number, row: number) => {
      const ok = interactAtTile(col, row);
      syncWindowState();
      return ok;
    },
    selectTool: (tool: ToolId) => {
      sim.selectedTool = tool;
      syncWindowState();
    },
  };

  // Main animation loop
  let lastTs = performance.now();
  const loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;

    if (screen === 'title') {
      sim.updateAmbient(dt);
    } else if (!paused) {
      pollGamepad(dt);
      sim.step(dt);
    }

    if (screen === 'playing') {
      ui.updateHUD(sim, dt);
    }
    renderer.render(sim, screen, dt);
    syncWindowState();
    requestAnimationFrame(loop);
  };

  requestAnimationFrame(loop);
}

void bootstrap();
