import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { ConceptId, SaveData } from '../types';

const STORAGE_KEY = 'qgc_lifetime_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestStability: 0,
  discoveredConcepts: ['smooth_vs_quantum'],
  completedRuns: 0,
};

let cachedSave: SaveData = { ...DEFAULT_SAVE, discoveredConcepts: [...DEFAULT_SAVE.discoveredConcepts] };

export async function initStorage(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData>>(STORAGE_KEY, DEFAULT_SAVE);
  const discovered = Array.isArray(raw?.discoveredConcepts)
    ? (raw.discoveredConcepts.filter((c): c is ConceptId => typeof c === 'string') as ConceptId[])
    : [...DEFAULT_SAVE.discoveredConcepts];

  cachedSave = {
    schemaVersion: 1,
    highScore: Number.isFinite(raw?.highScore) ? Number(raw.highScore) : 0,
    bestStability: Number.isFinite(raw?.bestStability) ? Number(raw.bestStability) : 0,
    discoveredConcepts: discovered.length > 0 ? discovered : ['smooth_vs_quantum'],
    completedRuns: Number.isFinite(raw?.completedRuns) ? Number(raw.completedRuns) : 0,
  };
  return cachedSave;
}

export function getSaveData(): SaveData {
  return cachedSave;
}

export function markConceptDiscovered(id: ConceptId): void {
  if (!cachedSave.discoveredConcepts.includes(id)) {
    cachedSave.discoveredConcepts.push(id);
    void saveState(STORAGE_KEY, cachedSave);
  }
}

export function recordRunResult(score: number, stability: number, victory: boolean): void {
  cachedSave.highScore = Math.max(cachedSave.highScore, Math.round(score));
  cachedSave.bestStability = Math.max(cachedSave.bestStability, Math.round(stability));
  if (victory) {
    cachedSave.completedRuns += 1;
  }
  void saveState(STORAGE_KEY, cachedSave);
}

export function attachAutoSave(): () => void {
  return registerAutoSave(() => ({ [STORAGE_KEY]: cachedSave }), { intervalMs: 12000 });
}
