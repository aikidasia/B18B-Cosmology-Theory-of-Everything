export type ScreenState = 'title' | 'playing' | 'gameover';

export type InstrumentMode =
  | 'optical'
  | 'collider'
  | 'electron'
  | 'radio'
  | 'cosmic_survey';

export interface Milestone {
  id: string;
  name: string;
  exp: number; // log10(meters), from -35 to 26
  displaySize: string; // e.g., "1.6 × 10⁻³⁵ m"
  plainCompare: string; // K-12 friendly comparison
  spriteKey?: string; // key into loaded raster sprite map
  vectorType?:
    | 'quark_range'
    | 'atom'
    | 'cell'
    | 'solar_system'
    | 'oort_cloud'
    | 'laniakea';
  color: string;
  regimeId: string;
  showOnRuler?: boolean;
  shortLabel?: string;
}

export interface ForceChallenge {
  id: string;
  name: string;
  shortName: string;
  icon: string;
  color: string;
  minExp: number;
  maxExp: number;
  idealExp: number;
  clue: string; // Mystery prompt shown before locking
  plainTerm: string; // Accessible K-12 vocabulary summary
  discoveryFact: string; // Celebratory explanation after locking
  realWorldLink: string; // How humans use or observe this force
  unlocksToolId?: InstrumentMode;
}

export interface ScienceTool {
  id: InstrumentMode;
  name: string;
  shortName: string;
  icon: string;
  scaleRange: string;
  unlockRequirement: string;
  description: string;
  workflowTip: string;
  accentColor: string;
}

export interface RegimeGuide {
  id: string;
  title: string;
  minExp: number;
  maxExp: number;
  accentColor: string;
  vocabTerm: string;
  vocabDef: string;
  summary: string;
}

export interface QuantumRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
  isAmber: boolean;
}

export interface SparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface SaveData {
  schemaVersion: number;
  bestScore: number;
  lockedForceIds: string[];
  unlockedToolIds: InstrumentMode[];
  seenGuideIds: string[];
  tutorialCompleted: boolean;
  lastExp: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  lives: number;
  streak: number;
  currentExp: number;
  targetExp: number;
  lockedCount: number;
  totalForces: number;
  lockedForceIds: string[];
  unlockedToolIds: InstrumentMode[];
  activeTool: InstrumentMode;
  selectedForceId: string | null;
  tutorialStep: number; // -1 when inactive, 0..2 when active
  player: {
    exp: number;
    regime: string;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setScale(exp: number): void;
  tryMatchForce(forceId: string): boolean;
  startMission(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
