import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { SaveData } from './types';

const SAVE_KEY = 'pulsar_nav_save_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  completedWaypoints: [],
  completedPtaMissions: [],
  seenConcepts: [],
  tutorialCompleted: false,
};

export async function loadNavigatorSave(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData> | null>(SAVE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_SAVE,
      completedWaypoints: [],
      completedPtaMissions: [],
      seenConcepts: [],
    };
  }
  return {
    schemaVersion: 1,
    highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
    completedWaypoints: Array.isArray(raw.completedWaypoints)
      ? raw.completedWaypoints.filter((n) => Number.isFinite(n))
      : [],
    completedPtaMissions: Array.isArray(raw.completedPtaMissions)
      ? raw.completedPtaMissions.filter((n) => Number.isFinite(n))
      : [],
    seenConcepts: Array.isArray(raw.seenConcepts)
      ? raw.seenConcepts.filter((s): s is string => typeof s === 'string')
      : [],
    tutorialCompleted: Boolean(raw.tutorialCompleted),
  };
}

export async function saveNavigatorProgress(data: SaveData): Promise<void> {
  await saveState(SAVE_KEY, data);
}

export function bindNavigatorAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(
    () => ({
      [SAVE_KEY]: getSnapshot(),
      high_score: getSnapshot().highScore,
    }),
    { intervalMs: 12000 },
  );
}
