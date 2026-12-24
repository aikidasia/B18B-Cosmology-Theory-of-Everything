import Phaser from 'phaser';
import {
  loadState,
  registerAutoSave,
  saveState,
} from '@pillowfort/web-kit/platform';
import type { SaveData } from './types';
import { MOLECULE_MAP } from './data/molecules';
import { NebulaLabScene } from './scenes/NebulaLabScene';
import { LabSoundscape } from './audio/soundscape';
import { LabUI } from './ui/LabUI';

const SAVE_KEY = 'nebula_molecule_lab_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  catalogedIds: [],
  seenConcepts: [],
  tutorialDone: false,
  muted: false,
  score: 0,
};

async function hydrateSave(): Promise<SaveData> {
  try {
    const raw = await loadState<Partial<SaveData> | null>(SAVE_KEY, null);
    if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_SAVE);
    const validIds = Array.isArray(raw.catalogedIds)
      ? raw.catalogedIds.filter((id): id is string => typeof id === 'string' && Boolean(MOLECULE_MAP[id]))
      : [];
    const validConcepts = Array.isArray(raw.seenConcepts)
      ? raw.seenConcepts.filter((c): c is string => typeof c === 'string')
      : [];
    return {
      schemaVersion: 1,
      catalogedIds: Array.from(new Set(validIds)),
      seenConcepts: Array.from(new Set(validConcepts)),
      tutorialDone: Boolean(raw.tutorialDone),
      muted: Boolean(raw.muted),
      score: Number.isFinite(raw.score) ? Number(raw.score) : validIds.length * 100,
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

async function boot(): Promise<void> {
  // Ensure offline fonts are ready before rendering canvas text
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font load rejections
    }
  }

  const saveData = await hydrateSave();
  const sound = new LabSoundscape(saveData.muted);
  void sound.preload();

  const labScene = new NebulaLabScene();
  let ui: LabUI | null = null;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-canvas-host',
    backgroundColor: '#120824',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      powerPreference: 'default',
    },
    scene: [labScene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  labScene.setReadyCallback(() => {
    if (!ui) {
      ui = new LabUI(labScene, sound, saveData, {
        onSaveRequested: (nextSave) => {
          void saveState(SAVE_KEY, nextSave);
        },
      });
    }
    ui.enableStartButton();
  });

  // Auto-save on tab close / periodic checkpoints
  registerAutoSave(() => ({ [SAVE_KEY]: saveData }), {
    intervalMs: 12000,
  });

  // Expose deterministic window.game handle for playtesting and inspection
  window.game = {
    get state() {
      if (ui) return ui.getStateSnapshot();
      return {
        screen: 'title' as const,
        score: saveData.score,
        lives: 99,
        catalogedCount: saveData.catalogedIds.length,
        totalMolecules: 21,
        seedingPercent: Math.round((saveData.catalogedIds.length / 21) * 100),
        currentTier: 1,
        currentMoleculeId: null,
        selectedCandidateId: null,
        tutorialActive: false,
        player: {
          rank: 'Nebula Observer',
          catalogedCount: saveData.catalogedIds.length,
        },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        labScene.stepSim(dt);
      }
    },
    pause() {
      labScene.setPaused(true);
    },
    resume() {
      labScene.setPaused(false);
    },
    startGame() {
      ui?.startGame();
    },
    selectCandidate(id: string) {
      ui?.selectCandidate(id);
    },
    submitMatch() {
      return ui ? ui.submitMatch() : false;
    },
    triggerHint() {
      ui?.triggerHint();
    },
    skipTutorial() {
      ui?.finishTutorial();
    },
    dismissPopup() {
      ui?.dismissConceptPopup();
    },
  };
}

void boot();
