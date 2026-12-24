import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { SavedProgress } from '../types';

const STORAGE_KEY = 'cosmic_lens_progress_v1';

export const DEFAULT_PROGRESS: SavedProgress = {
  schemaVersion: 1,
  completedIds: [],
  bestMagnifications: {},
  currentMissionIndex: 0,
  seenConcepts: [],
};

export async function loadObservatoryProgress(): Promise<SavedProgress> {
  const raw = await loadState<Partial<SavedProgress> | null>(STORAGE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_PROGRESS,
      completedIds: [],
      bestMagnifications: {},
      seenConcepts: [],
    };
  }
  return {
    schemaVersion: 1,
    completedIds: Array.isArray(raw.completedIds)
      ? raw.completedIds.filter((x): x is string => typeof x === 'string')
      : [],
    bestMagnifications:
      raw.bestMagnifications && typeof raw.bestMagnifications === 'object'
        ? { ...raw.bestMagnifications }
        : {},
    currentMissionIndex: Number.isFinite(raw.currentMissionIndex)
      ? Math.max(0, Math.floor(raw.currentMissionIndex as number))
      : 0,
    seenConcepts: Array.isArray(raw.seenConcepts)
      ? raw.seenConcepts.filter((x): x is string => typeof x === 'string')
      : [],
  };
}

export async function saveObservatoryProgress(
  progress: SavedProgress
): Promise<void> {
  await saveState(STORAGE_KEY, progress);
}

export function bindObservatoryAutoSave(
  getProgress: () => SavedProgress
): () => void {
  return registerAutoSave(() => getProgress(), {
    intervalMs: 12000,
    key: STORAGE_KEY,
  });
}
