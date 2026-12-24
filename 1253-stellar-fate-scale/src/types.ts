export type RemnantId =
  | 'white_dwarf'
  | 'neutron_star'
  | 'black_hole'
  | 'pair_instability'
  | 'direct_collapse';

export type GameScreen = 'title' | 'playing' | 'gameover';

export type GameMode = 'mission' | 'sandbox';

export interface GlossaryTerm {
  term: string;
  definition: string;
}

export interface RemnantInfo {
  id: RemnantId;
  name: string;
  shortName: string;
  minMass: number;
  maxMass: number;
  massRangeLabel: string;
  colorHex: string;
  colorInt: number;
  secondaryColorHex: string;
  secondaryColorInt: number;
  spriteKey: string;
  iconPath: string;
  sfxKey: string;
  leavesRemnant: boolean;
  tagline: string;
  summary: string;
  howItWorks: string[];
  realWorldLink: string;
  glossary: GlossaryTerm[];
}

export interface MissionQuota {
  remnantId: RemnantId;
  count: number;
}

export interface MissionDef {
  id: number;
  title: string;
  briefing: string;
  budget: number;
  quotas: MissionQuota[];
  hint: string;
}

export interface SaveData {
  schemaVersion: number;
  discovered: RemnantId[];
  completedMissions: number[];
  tutorialSeen: boolean;
  highScore: number;
  currentMissionIndex: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  mode: GameMode;
  score: number;
  lives: number;
  mass: number;
  missionIndex: number;
  budgetRemaining: number;
  budgetTotal: number;
  isSimulating: boolean;
  discoveredCount: number;
  lastRemnant: RemnantId | null;
  player: {
    mass: number;
    remnant: RemnantId;
    tiltAngle: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setMass(mass: number): void;
  ignite(): void;
  startGame(mode?: GameMode): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
