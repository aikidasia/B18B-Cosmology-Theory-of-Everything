import type * as THREE from 'three';

export type GameScreen = 'title' | 'playing' | 'gameover';

export type ParticleType = 'muon' | 'neutrino';

export type TutorialStep =
  | 'orbit'
  | 'muon_warmup'
  | 'neutrino_warmup'
  | 'done';

export interface ParticleEvent {
  id: number;
  type: ParticleType;
  start: THREE.Vector3;
  end: THREE.Vector3;
  /** Zenith angle in degrees: < 90° is downward (from sky), > 90° is upward (through Earth) */
  zenithDeg: number;
  energyTeV: number;
  domIndices: number[];
  age: number;
  maxLifetime: number;
  wavePhase: number;
  resolved: boolean;
  isCalibration?: boolean;
}

export interface CosmicProfile {
  id: string;
  title: string;
  classification: string;
  distance: string;
  energyRange: string;
  typicalZenith: string;
  summary: string;
  whyItMatters: string;
}

export interface GlossaryEntry {
  term: string;
  plainDefinition: string;
}

export interface ShiftConfig {
  shiftNumber: number;
  name: string;
  neutrinosNeeded: number;
  spawnIntervalSec: number;
  maxActiveTracks: number;
  neutrinoChance: number;
  trackLifetimeSec: number;
  hasStorms: boolean;
  profileUnlockId: string;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestShift: number;
  calibrationDone: boolean;
  unlockedProfiles: string[];
}

export interface MentorMessage {
  stepBadge: string;
  title: string;
  bodyHtml: string;
  highlightGold?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  highScore: number;
  lives: number;
  clarity: number;
  combo: number;
  shift: number;
  shiftName: string;
  neutrinosTaggedInShift: number;
  neutrinosNeededInShift: number;
  totalNeutrinosTagged: number;
  totalMuonsFiltered: number;
  tutorialStep: TutorialStep;
  stormActive: boolean;
  slowMo: boolean;
  selectedTrackId: number | null;
  activeTrackCount: number;
  unlockedProfiles: string[];
  player: {
    orbitAngle: number;
    selectedTrackId: number | null;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(skipCalibration?: boolean): void;
  selectFirstTrack(): number | null;
  classifySelected(choice: ParticleType): boolean;
  openCatalog(): void;
  closeModal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
