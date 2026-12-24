export type GameScreen = 'title' | 'playing' | 'gameover';
export type GameMode = 'gps' | 'pta';

export interface GlossaryTerm {
  id: string;
  term: string;
  shortDef: string;
  kidFriendlyAnalogy: string;
  realWorldFact: string;
}

export interface ConceptBrief {
  id: string;
  badge: string;
  title: string;
  summary: string;
  realWorldConnection: string;
  keyTermIds: string[];
}

export interface PulsarBeaconData {
  id: string;
  catalogName: string;
  spinHz: number;
  distanceLy: number;
  /** Normalized radar coordinates in [-1, 1] */
  x: number;
  y: number;
  z: number;
  /** True phase target [0, 1) for timing lock */
  targetPhase: number;
  /** Current sweep phase [0, 1) */
  phase: number;
  /** Sweep speed in cycles/sec */
  sweepSpeed: number;
  locked: boolean;
  lockError: number;
}

export interface GpsWaypoint {
  index: number;
  name: string;
  sector: string;
  distanceLabel: string;
  objective: string;
  /** True 3D spacecraft position in normalized radar space [-0.55, 0.55] */
  trueX: number;
  trueY: number;
  /** True Galactic Z-altitude in light-years [-100, 100] */
  trueZ: number;
  /** Timing lock window half-width (larger = easier) */
  lockWindow: number;
  /** Fix tolerance in normalized distance */
  fixToleranceXY: number;
  fixToleranceZ: number;
  beacons: Array<{
    catalogName: string;
    spinHz: number;
    distanceLy: number;
    x: number;
    y: number;
    z: number;
    sweepSpeed: number;
  }>;
  conceptBriefId?: string;
}

export interface PtaPulsar {
  id: number;
  catalogName: string;
  /** Sky projection normalized [-1, 1] */
  x: number;
  y: number;
  spinHz: number;
  /** Base random noise phase & amplitude */
  noisePhase: number;
  noiseFreq: number;
  noiseAmp: number;
  /** Computed live timing residual in nanoseconds */
  residualNs: number;
  /** Correlation strength [0, 1] with the hidden SMBH gravitational wave */
  gwStrength: number;
  /** Quadrupolar sign (+1 stretch / -1 squeeze) */
  quadSign: number;
}

export interface PtaMission {
  index: number;
  name: string;
  sourceName: string;
  distanceMly: number;
  massBillionSuns: number;
  orbitalPeriodYears: number;
  /** Target wave frequency in nanohertz [2..16] */
  targetFreqNhz: number;
  /** Source position on normalized sky map [-0.65, 0.65] */
  sourceX: number;
  sourceY: number;
  /** Quadrupole orientation angle in radians */
  polarAngle: number;
  discoveryNote: string;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  completedWaypoints: number[];
  completedPtaMissions: number[];
  seenConcepts: string[];
  tutorialCompleted: boolean;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  mode: GameMode;
  score: number;
  lives: number;
  rank: string;
  waypointIndex: number;
  ptaIndex: number;
  lockedBeacons: number;
  totalBeacons: number;
  fixReady: boolean;
  warping: boolean;
  gwDetected: boolean;
  tutorialStep: number;
  activeConceptId: string | null;
  player: {
    x: number;
    y: number;
    z: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startMission(mode?: GameMode): void;
  switchMode(mode: GameMode): void;
  dismissModal(): void;
  lockSelectedBeacon(): void;
  triggerWarp(): void;
  lockGwSignature(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
