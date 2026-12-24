import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { SaveData } from '../types';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestYieldFoe: 0,
  runsCompleted: 0,
  tutorialSeen: false,
  autoNotes: true,
};

const SAVE_KEY = 'iron_core_profile_v1';

export class GameStorage {
  public data: SaveData = { ...DEFAULT_SAVE };
  private unsubAutoSave: (() => void) | null = null;

  public async hydrate(): Promise<SaveData> {
    const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
    this.data = {
      ...DEFAULT_SAVE,
      ...(raw && typeof raw === 'object' ? raw : {}),
      highScore: Number.isFinite(raw?.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
      bestYieldFoe: Number.isFinite(raw?.bestYieldFoe) ? Math.max(0, Number(raw.bestYieldFoe)) : 0,
      runsCompleted: Number.isFinite(raw?.runsCompleted) ? Math.max(0, Number(raw.runsCompleted)) : 0,
      tutorialSeen: Boolean(raw?.tutorialSeen),
      autoNotes: typeof raw?.autoNotes === 'boolean' ? raw.autoNotes : true,
    };
    return this.data;
  }

  public startAutoSave(): void {
    if (this.unsubAutoSave) return;
    this.unsubAutoSave = registerAutoSave(() => ({ [SAVE_KEY]: this.data }), {
      intervalMs: 15000,
    });
  }

  public async saveNow(): Promise<void> {
    await saveState(SAVE_KEY, this.data);
  }

  public dispose(): void {
    if (this.unsubAutoSave) {
      this.unsubAutoSave();
      this.unsubAutoSave = null;
    }
  }
}
