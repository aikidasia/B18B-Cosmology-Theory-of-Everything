import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { SaveData } from './types';

const SAVE_KEY = 'quantum_slit_lab_save_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  score: 0,
  totalShotsLifetime: 0,
  unlockedBadges: [],
  unlockedEncyclopedia: ['duality'],
  completedMissions: [],
  predictions: {},
  seenConcepts: [],
  tutorialCompleted: false,
};

export async function loadLabSave(): Promise<SaveData> {
  try {
    const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
    if (!raw || typeof raw !== 'object') {
      return structuredClone(DEFAULT_SAVE);
    }
    return {
      schemaVersion: 1,
      score: Number.isFinite(raw.score) ? Number(raw.score) : 0,
      totalShotsLifetime: Number.isFinite(raw.totalShotsLifetime) ? Number(raw.totalShotsLifetime) : 0,
      unlockedBadges: Array.isArray(raw.unlockedBadges) ? [...raw.unlockedBadges] : [],
      unlockedEncyclopedia: Array.isArray(raw.unlockedEncyclopedia) && raw.unlockedEncyclopedia.length > 0
        ? Array.from(new Set(['duality', ...raw.unlockedEncyclopedia]))
        : ['duality'],
      completedMissions: Array.isArray(raw.completedMissions) ? [...raw.completedMissions] : [],
      predictions: raw.predictions && typeof raw.predictions === 'object' ? { ...raw.predictions } : {},
      seenConcepts: Array.isArray(raw.seenConcepts) ? [...raw.seenConcepts] : [],
      tutorialCompleted: Boolean(raw.tutorialCompleted),
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export async function persistLabSave(data: SaveData): Promise<void> {
  try {
    await saveState(SAVE_KEY, data);
  } catch {
    // Ignore storage quota / sandbox errors gracefully
  }
}

export function setupLabAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(
    () => ({ [SAVE_KEY]: getSnapshot() }),
    { intervalMs: 12000 },
  );
}
