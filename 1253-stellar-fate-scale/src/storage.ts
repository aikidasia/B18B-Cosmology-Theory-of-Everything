import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { REMNANT_ORDER } from './data/astrophysics';
import type { RemnantId, SaveData } from './types';

const SAVE_KEY = 'stellar_fate_save_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  discovered: [],
  completedMissions: [],
  tutorialSeen: false,
  highScore: 0,
  currentMissionIndex: 0,
};

function sanitizeSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_SAVE,
      discovered: [],
      completedMissions: [],
    };
  }
  const r = raw as Partial<SaveData>;
  const validRemnants = new Set<string>(REMNANT_ORDER);
  const discovered = Array.isArray(r.discovered)
    ? (r.discovered.filter((id): id is RemnantId => typeof id === 'string' && validRemnants.has(id)))
    : [];
  const completedMissions = Array.isArray(r.completedMissions)
    ? r.completedMissions.filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
    : [];
  return {
    schemaVersion: 1,
    discovered: Array.from(new Set(discovered)),
    completedMissions: Array.from(new Set(completedMissions)),
    tutorialSeen: Boolean(r.tutorialSeen),
    highScore: typeof r.highScore === 'number' && Number.isFinite(r.highScore) ? Math.max(0, r.highScore) : 0,
    currentMissionIndex:
      typeof r.currentMissionIndex === 'number' && Number.isFinite(r.currentMissionIndex)
        ? Math.max(0, Math.min(4, Math.floor(r.currentMissionIndex)))
        : 0,
  };
}

export async function loadPlayerProgress(): Promise<SaveData> {
  try {
    const raw = await loadState<SaveData>(SAVE_KEY, DEFAULT_SAVE);
    return sanitizeSave(raw);
  } catch {
    return sanitizeSave(null);
  }
}

export async function savePlayerProgress(data: SaveData): Promise<void> {
  try {
    await saveState(SAVE_KEY, data);
  } catch {
    // Graceful no-op if storage unavailable
  }
}

export function bindAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(() => ({ [SAVE_KEY]: getSnapshot() }), { intervalMs: 12000 });
}
