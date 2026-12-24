import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { CosmicAudio } from './audio';
import { CosmicScene } from './CosmicScene';
import { HudController } from './HudController';
import type { GameSnapshot, PersistedProgress, ToolMode } from './types';

const SAVE_KEY = 'cosmic_center_illusion_progress_v1';

const DEFAULT_PROGRESS: PersistedProgress = {
  schemaVersion: 1,
  masterUnlocked: false,
  bestMeasurements: 0,
  visitedCoreIds: ['aurora'],
  muted: false,
};

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as any)?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite');
  const texturer = nodes?.getNode?.('TexturerTileSprite');
  if (!submitter || !texturer || texturer._hwRepeatPatched) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (this: any, ctx: any, go: any, el: any) {
    origRun.call(this, ctx, go, el);
    const f = this.frame;
    const glTex = f?.source?.glTexture;
    const hwRepeat =
      !go.isCropped &&
      glTex?.wrapS === Phaser.Textures.WrapMode.REPEAT &&
      glTex?.wrapT === Phaser.Textures.WrapMode.REPEAT &&
      f.u0 === 0 &&
      f.v0 === 1 &&
      f.u1 === 1 &&
      f.v1 === 0;
    submitter._renderOptions.wrapFrame = !hwRepeat;
    if (hwRepeat) {
      const q = this.uvMatrix.quad;
      q[1] = 1 - q[1];
      q[3] = 1 - q[3];
      q[5] = 1 - q[5];
      q[7] = 1 - q[7];
    }
  };
}

async function boot(): Promise<void> {
  // Ensure offline curated fonts are loaded before Phaser draws canvas labels
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const bus = new EventEmitter();
  const audio = new CosmicAudio();
  void audio.preload();

  const savedRaw = await loadState<PersistedProgress>(SAVE_KEY, DEFAULT_PROGRESS);
  const progress: PersistedProgress = {
    ...DEFAULT_PROGRESS,
    ...(savedRaw && typeof savedRaw === 'object' ? savedRaw : {}),
    visitedCoreIds: Array.isArray(savedRaw?.visitedCoreIds)
      ? savedRaw.visitedCoreIds
      : [...DEFAULT_PROGRESS.visitedCoreIds],
  };

  if (progress.muted) {
    audio.setMuted(true);
  }

  const scene = new CosmicScene(bus);
  const hud = new HudController(scene, audio, bus);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    backgroundColor: '#070b18',
    width: window.innerWidth,
    height: window.innerHeight,
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    callbacks: {
      postBoot: enableTileSpriteHardwareRepeat,
    },
    scene: [scene],
  });

  // Expose deterministic window.game handle for playtesting and inspection
  const handle = {
    state: {
      screen: 'title',
      score: 0,
      lives: 5,
      player: { x: 0, y: 0, seat: 'aurora' },
      scaleFactor: 1.0,
      hubbleRate: 70,
      visitedSeats: 1,
      measurements: 0,
      masterUnlocked: progress.masterUnlocked,
      sandboxActive: progress.masterUnlocked,
    },
    sim(seconds: number): void {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepSimulation(dt);
      }
    },
    pause(): void {
      scene.setExpanding(false);
    },
    resume(): void {
      scene.setExpanding(true);
    },
    selectSeat(galaxyId: string): void {
      scene.selectSeat(galaxyId);
    },
    setTool(mode: ToolMode): void {
      scene.setToolMode(mode);
    },
    measurePair(idA: string, idB: string): void {
      scene.measurePair(idA, idB);
    },
    setScale(a: number): void {
      scene.setScaleFactor(a, true);
    },
    startMission(): void {
      scene.startMission(false);
    },
  };
  window.game = handle;

  // Keep window.game.state and persistence synchronized
  let latestSnap: GameSnapshot | null = null;
  bus.on('state:update', (snap: GameSnapshot) => {
    latestSnap = snap;
    const seat = snap.galaxies.find((g) => g.id === snap.observerSeatId) ?? snap.galaxies[0];
    handle.state.screen = snap.screen === 'title' ? 'title' : 'playing';
    handle.state.score = snap.visitedCoreCount * 100 + snap.measurements.length * 50;
    handle.state.lives = snap.totalCoreCount;
    handle.state.player = { x: seat.u, y: seat.v, seat: seat.id };
    handle.state.scaleFactor = Number(snap.scaleFactor.toFixed(2));
    handle.state.hubbleRate = snap.hubbleRate;
    handle.state.visitedSeats = snap.visitedCoreCount;
    handle.state.measurements = snap.measurements.length;
    handle.state.masterUnlocked = snap.masterUnlocked;
    handle.state.sandboxActive = snap.sandboxActive;
  });

  bus.once('scene:ready', () => {
    scene.hydrateProgress(progress.masterUnlocked, progress.visitedCoreIds);
  });

  bus.on('master:unlocked', () => {
    const snap = scene.getSnapshot();
    const nextSave: PersistedProgress = {
      schemaVersion: 1,
      masterUnlocked: true,
      bestMeasurements: Math.max(progress.bestMeasurements, snap.measurements.length),
      visitedCoreIds: snap.galaxies.filter((g) => g.isCore && g.visited).map((g) => g.id),
      muted: audio.isMuted(),
    };
    void saveState(SAVE_KEY, nextSave);
  });

  registerAutoSave(
    () => {
      if (!latestSnap) return null;
      return {
        [SAVE_KEY]: {
          schemaVersion: 1,
          masterUnlocked: latestSnap.masterUnlocked,
          bestMeasurements: Math.max(progress.bestMeasurements, latestSnap.measurements.length),
          visitedCoreIds: latestSnap.galaxies.filter((g) => g.isCore && g.visited).map((g) => g.id),
          muted: audio.isMuted(),
        },
      };
    },
    { intervalMs: 12000 }
  );

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Keep reference so bundlers/TS don't flag hud unused
  void hud;
}

void boot();
