import * as THREE from 'three';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { SaveData } from './types';
import { ObservatoryAudio } from './audio';
import { IceArrayScene } from './scene/IceArrayScene';
import { ObservatorySimulation } from './game/Simulation';
import { HudController } from './ui/HudController';

const SAVE_KEY = 'antarctic_neutrino_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestShift: 1,
  calibrationDone: false,
  unlockedProfiles: [],
};

async function boot(): Promise<void> {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  if (!canvas) throw new Error('Missing #game-canvas');

  const audio = new ObservatoryAudio();
  const scene3d = new IceArrayScene(canvas);

  let hud!: HudController;
  const sim = new ObservatorySimulation(scene3d.domNodes, {
    onSfx: (key) => audio.play(key),
    onBanner: (text, tone, dur) => hud.showBanner(text, tone, dur),
    onMentorChange: (msg) => hud.showMentor(msg),
    onProfileUnlocked: (profile, isNew, nextShiftName) =>
      hud.openProfileUnlockModal(profile, isNew, nextShiftName),
    onSaveCheckpoint: (save) => {
      void saveState(SAVE_KEY, save);
    },
    onStateChange: () => syncAll(),
  });

  hud = new HudController({
    onStart: (skipCalibration) => {
      audio.unlockAndStartBgm();
      scene3d.setAutoRotate(false);
      sim.startNewSession(skipCalibration);
      syncAll();
    },
    onClassify: (choice) => {
      audio.unlockAndStartBgm();
      sim.classifySelected(choice);
      syncAll();
    },
    onToggleSlowMo: () => {
      sim.toggleSlowMo();
      syncAll();
    },
    onNextTrack: () => {
      sim.selectNextTrack();
      syncAll();
    },
    onResetCamera: () => scene3d.resetCamera(),
    onToggleMute: () => audio.toggleMute(),
    onRetry: () => {
      sim.retryCurrentShift();
      syncAll();
    },
    onPauseChange: (paused) => {
      if (sim.screen === 'playing') {
        sim.paused = paused;
      }
    },
    onUiClick: () => {
      audio.unlockAndStartBgm();
      audio.play('ui_click');
    },
  });

  scene3d.setCallbacks({
    onUserOrbit: () => {
      if (sim.screen === 'playing') {
        sim.notifyUserOrbited();
      }
    },
    onTrackClick: (trackId) => {
      audio.unlockAndStartBgm();
      if (sim.screen === 'playing' && !sim.paused) {
        sim.selectTrack(trackId);
        syncAll();
      }
    },
  });

  function syncAll(): void {
    const snap = sim.getSnapshot(scene3d.getOrbitAngle());
    const sel = sim.activeTracks.find((t) => t.id === sim.selectedTrackId) ?? null;
    hud.syncState(snap, sel);
    if (window.game) {
      window.game.state = snap;
    }
  }

  // Register deterministic window.game handle for playtesting & debugging
  window.game = {
    state: sim.getSnapshot(0),
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
        scene3d.updateVisuals(dt, sim.activeTracks, sim.selectedTrackId, sim.stormActive);
      }
      syncAll();
    },
    pause() {
      sim.paused = true;
    },
    resume() {
      sim.paused = false;
    },
    startGame(skipCalibration = false) {
      scene3d.setAutoRotate(false);
      sim.startNewSession(skipCalibration);
      syncAll();
    },
    selectFirstTrack() {
      if (sim.activeTracks.length === 0) return null;
      sim.selectTrack(sim.activeTracks[0].id);
      syncAll();
      return sim.activeTracks[0].id;
    },
    classifySelected(choice) {
      const res = sim.classifySelected(choice);
      syncAll();
      return res;
    },
    openCatalog() {
      hud.openCatalogModal(sim.unlockedProfiles);
    },
    closeModal() {
      hud.closeModal();
    },
  };

  // Keyboard shortcuts for desktop accessibility
  window.addEventListener('keydown', (e) => {
    if (sim.screen !== 'playing' || sim.paused) return;
    if (e.code === 'KeyF') {
      e.preventDefault();
      sim.classifySelected('muon');
      syncAll();
    } else if (e.code === 'KeyT') {
      e.preventDefault();
      sim.classifySelected('neutrino');
      syncAll();
    } else if (e.code === 'Space') {
      e.preventDefault();
      sim.toggleSlowMo();
      syncAll();
    } else if (e.code === 'Tab') {
      e.preventDefault();
      sim.selectNextTrack();
      syncAll();
    } else if (e.code === 'KeyR') {
      scene3d.resetCamera();
    }
  });

  // Pause & suspend audio cleanly on background tab
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      audio.suspend();
    } else {
      audio.resume();
    }
  });

  // Load saved progress, audio, 3D GLB assets, and warm up shaders in parallel
  const [saved] = await Promise.all([
    loadState<SaveData>(SAVE_KEY, DEFAULT_SAVE),
    audio.init(),
    scene3d.loadAssetsAndWarmup(),
    document.fonts?.ready ?? Promise.resolve(),
  ]);

  sim.hydrateSave({ ...DEFAULT_SAVE, ...saved });
  registerAutoSave(() => sim.buildSave(), { intervalMs: 12000, key: SAVE_KEY });

  hud.setReady(sim.calibrationDone, audio.isMuted());
  syncAll();

  // Main render & simulation loop with THREE.Timer
  const timer = new THREE.Timer();
  let hudTickAccum = 0;

  function animate(time: number): void {
    requestAnimationFrame(animate);
    timer.update(time);
    const dt = Math.min(timer.getDelta(), 0.05);

    sim.step(dt);
    scene3d.updateVisuals(dt, sim.activeTracks, sim.selectedTrackId, sim.stormActive);
    scene3d.render();

    // Update live timer bar at ~15 Hz during gameplay without DOM thrashing
    hudTickAccum += dt;
    if (hudTickAccum >= 0.066) {
      hudTickAccum = 0;
      syncAll();
    }
  }

  requestAnimationFrame(animate);
}

void boot();
