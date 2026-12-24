import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { MissionId, SaveState } from './types';

const SAVE_KEY = 'starlight_lab_save_v1';
const VALID_MISSIONS = new Set<MissionId>(['wien', 'stefan', 'kepler', 'doppler']);

export const DEFAULT_SAVE: SaveState = {
  schemaVersion: 1,
  completedMissions: [],
  seenConcepts: [],
  tutorialDone: false,
  currentMissionIndex: 0,
};

function sanitizeMissionList(input: unknown): MissionId[] {
  if (!Array.isArray(input)) return [];
  const out: MissionId[] = [];
  for (const item of input) {
    if (typeof item === 'string' && VALID_MISSIONS.has(item as MissionId) && !out.includes(item as MissionId)) {
      out.push(item as MissionId);
    }
  }
  return out;
}

export async function loadLabSave(): Promise<SaveState> {
  const raw = await loadState<Partial<SaveState>>(SAVE_KEY, DEFAULT_SAVE);
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE);
  }
  const idx = Number.isFinite(raw.currentMissionIndex)
    ? Math.max(0, Math.min(3, Math.floor(raw.currentMissionIndex as number)))
    : 0;
  return {
    schemaVersion: 1,
    completedMissions: sanitizeMissionList(raw.completedMissions),
    seenConcepts: sanitizeMissionList(raw.seenConcepts),
    tutorialDone: Boolean(raw.tutorialDone),
    currentMissionIndex: idx,
  };
}

export async function persistLabSave(state: SaveState): Promise<void> {
  await saveState(SAVE_KEY, state);
}

export function bindLabAutoSave(getSnapshot: () => SaveState): () => void {
  return registerAutoSave(() => getSnapshot(), {
    intervalMs: 12000,
    key: SAVE_KEY,
  });
}
