import { loadState, saveState, deleteState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { SaveData } from './types';

export const SAVE_KEY = 'cosmic_inspector_save_v1';
export const HIGH_SCORE_KEY = 'cosmic_inspector_best_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  bestScore: 0,
  bestAccuracy: 0,
  completedRuns: 0,
  unlockedTermIds: [],
  currentCaseIndex: 0,
  results: [],
  score: 0,
  tutorialSeen: false,
};

export async function loadInspectorSave(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData> | null>(SAVE_KEY, null);
  const best = await loadState<{ bestScore?: number; bestAccuracy?: number; completedRuns?: number } | null>(
    HIGH_SCORE_KEY,
    null
  );

  const merged: SaveData = {
    ...DEFAULT_SAVE,
    ...(raw && typeof raw === 'object' ? raw : {}),
    bestScore: Number.isFinite(best?.bestScore)
      ? Math.max(Number(best?.bestScore), Number.isFinite(raw?.bestScore) ? Number(raw?.bestScore) : 0)
      : Number.isFinite(raw?.bestScore)
        ? Number(raw?.bestScore)
        : 0,
    bestAccuracy: Number.isFinite(best?.bestAccuracy)
      ? Math.max(Number(best?.bestAccuracy), Number.isFinite(raw?.bestAccuracy) ? Number(raw?.bestAccuracy) : 0)
      : Number.isFinite(raw?.bestAccuracy)
        ? Number(raw?.bestAccuracy)
        : 0,
    completedRuns: Number.isFinite(best?.completedRuns)
      ? Number(best?.completedRuns)
      : Number.isFinite(raw?.completedRuns)
        ? Number(raw?.completedRuns)
        : 0,
    currentCaseIndex: Number.isFinite(raw?.currentCaseIndex)
      ? Math.max(0, Math.min(11, Math.floor(Number(raw?.currentCaseIndex))))
      : 0,
    score: Number.isFinite(raw?.score) ? Math.max(0, Math.floor(Number(raw?.score))) : 0,
    unlockedTermIds: Array.isArray(raw?.unlockedTermIds) ? raw.unlockedTermIds.filter((x) => typeof x === 'string') : [],
    results: Array.isArray(raw?.results) ? raw.results : [],
    tutorialSeen: Boolean(raw?.tutorialSeen),
  };

  return merged;
}

export async function saveInspectorProgress(data: SaveData): Promise<void> {
  await saveState(SAVE_KEY, data);
  await saveState(HIGH_SCORE_KEY, {
    bestScore: data.bestScore,
    bestAccuracy: data.bestAccuracy,
    completedRuns: data.completedRuns,
  });
}

export async function clearActiveRun(data: SaveData): Promise<void> {
  await deleteState(SAVE_KEY);
  await saveState(HIGH_SCORE_KEY, {
    bestScore: data.bestScore,
    bestAccuracy: data.bestAccuracy,
    completedRuns: data.completedRuns,
  });
}

export function bindInspectorAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(
    () => {
      const snap = getSnapshot();
      return {
        [SAVE_KEY]: snap,
        [HIGH_SCORE_KEY]: {
          bestScore: snap.bestScore,
          bestAccuracy: snap.bestAccuracy,
          completedRuns: snap.completedRuns,
        },
      };
    },
    { intervalMs: 12000 }
  );
}
