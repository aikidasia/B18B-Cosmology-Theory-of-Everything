import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { gameAudio } from './audio';
import { ObservatoryScene } from './scenes/ObservatoryScene';
import { HudController } from './ui/HudController';
import type { SaveProfile } from './types';

const DEFAULT_PROFILE: SaveProfile = {
  schemaVersion: 1,
  highScore: 0,
  totalSourcesTraced: 0,
  highestShiftCleared: 0,
  tutorialSeen: false
};

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as {
    renderNodes?: { getNode?: (name: string) => Record<string, unknown> | undefined };
  })?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite') as
    | { _renderOptions: { wrapFrame: boolean } }
    | undefined;
  const texturer = nodes?.getNode?.('TexturerTileSprite') as
    | {
        _hwRepeatPatched?: boolean;
        run: (ctx: unknown, go: { isCropped?: boolean }, el: unknown) => void;
        frame?: {
          u0: number;
          v0: number;
          u1: number;
          v1: number;
          source?: { glTexture?: { wrapS?: number; wrapT?: number } };
        };
        uvMatrix: { quad: number[] };
      }
    | undefined;
  if (!submitter || !texturer || texturer._hwRepeatPatched) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (ctx, go, el) {
    origRun.call(this, ctx, go, el);
    const f = this.frame;
    const glTex = f?.source?.glTexture;
    const hwRepeat =
      !go.isCropped &&
      glTex?.wrapS === Phaser.Textures.WrapMode.REPEAT &&
      glTex?.wrapT === Phaser.Textures.WrapMode.REPEAT &&
      f?.u0 === 0 &&
      f?.v0 === 1 &&
      f?.u1 === 1 &&
      f?.v1 === 0;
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

async function hydrateProfile(): Promise<SaveProfile> {
  const raw = await loadState<Partial<SaveProfile>>('cosmic_shower_profile', DEFAULT_PROFILE);
  return {
    schemaVersion: 1,
    highScore: Number.isFinite(raw?.highScore) ? Number(raw.highScore) : 0,
    totalSourcesTraced: Number.isFinite(raw?.totalSourcesTraced) ? Number(raw.totalSourcesTraced) : 0,
    highestShiftCleared: Number.isFinite(raw?.highestShiftCleared) ? Number(raw.highestShiftCleared) : 0,
    tutorialSeen: Boolean(raw?.tutorialSeen)
  };
}

async function bootstrap(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Proceed even if fonts.ready rejects
  }

  const profile = await hydrateProfile();
  const hud = new HudController();
  hud.setMuteIcon(gameAudio.isMuted());

  // Kick off audio asset preloading in background
  void gameAudio.preload();

  const scene = new ObservatoryScene();
  scene.configure(hud, profile, (score, sourcesTracedDelta, shiftCleared, tutorialSeen) => {
    let dirty = false;
    if (score > profile.highScore) {
      profile.highScore = score;
      dirty = true;
    }
    if (sourcesTracedDelta > 0) {
      profile.totalSourcesTraced += sourcesTracedDelta;
      dirty = true;
    }
    if (shiftCleared > profile.highestShiftCleared) {
      profile.highestShiftCleared = shiftCleared;
      dirty = true;
    }
    if (tutorialSeen && !profile.tutorialSeen) {
      profile.tutorialSeen = true;
      dirty = true;
    }
    if (dirty) {
      hud.setProfileStats(profile);
      void saveState('cosmic_shower_profile', profile);
    }
  });

  // Wire HUD -> Scene events
  hud.on('uiClick', () => {
    gameAudio.playSfx('ui_click', { volume: 0.6 });
  });

  hud.on('muteToggled', () => {
    const muted = gameAudio.toggleMute();
    hud.setMuteIcon(muted);
  });

  hud.on('startRequested', (tutorialEnabled) => {
    scene.startNewRun(tutorialEnabled);
  });

  hud.on('energyChanged', (energyLog) => {
    scene.setEnergyLog(energyLog);
  });

  hud.on('traceRequested', () => {
    scene.submitReconstruction();
  });

  hud.on('replayFlashRequested', () => {
    scene.replayCurrentFlash();
  });

  hud.on('nextEventRequested', () => {
    scene.advanceAfterReport();
  });

  hud.on('nextShiftRequested', () => {
    scene.startNextShift();
  });

  hud.on('restartRequested', () => {
    scene.startNewRun(false);
  });

  hud.on('modalStateChanged', (open) => {
    scene.setModalOpen(open);
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#060b18',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR'
    },
    callbacks: {
      postBoot: (g) => {
        enableTileSpriteHardwareRepeat(g);
        g.canvas?.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
        });
      }
    },
    scene: [scene]
  });

  registerAutoSave(
    () => ({ cosmic_shower_profile: profile }),
    { intervalMs: 12000 }
  );

  // Expose deterministic window.game handle
  window.game = {
    get state() {
      return scene.getStateSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepSimulation(dt);
      }
    },
    pause() {
      game.scene.pause('ObservatoryScene');
    },
    resume() {
      game.scene.resume('ObservatoryScene');
    },
    startGame() {
      scene.startNewRun(false);
    },
    dismissModal() {
      hud.dismissActiveModal();
    },
    selectSource(sourceId: string) {
      scene.selectGalaxyById(sourceId);
    },
    setEnergyLog(logVal: number) {
      hud.setEnergyValue(logVal, true);
    },
    submitReconstruction() {
      scene.submitReconstruction();
    }
  };
}

void bootstrap();
