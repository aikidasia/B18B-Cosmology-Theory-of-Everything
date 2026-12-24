export type PhenomenonType =
  | 'arc'
  | 'ring'
  | 'cross'
  | 'star'
  | 'supernova'
  | 'twin';

export interface VocabTerm {
  term: string;
  definition: string;
}

export interface ClusterConfig {
  id: string;
  label: string;
  x: number; // Normalized observatory space [-0.85, 0.85]
  y: number;
  mass: number; // 0.25 .. 1.25 (maps to Einstein radius)
  ellipticity: number; // 0.0 .. 0.45 (quadrupole shear)
  angle: number; // radians
  sprite: 'golden' | 'elliptical';
}

export interface SourceConfig {
  x: number;
  y: number;
  radius: number;
  color: [number, number, number];
  kind: 'galaxy' | 'quasar' | 'ancient_star' | 'supernova';
}

export interface MissionConcept {
  eyebrow: string;
  title: string;
  explanation: string;
  vocab: VocabTerm[];
}

export interface MissionJournal {
  realWorldTarget: string;
  distanceLabel: string;
  summary: string;
  telescopeFact: string;
}

export interface MissionConfig {
  id: string;
  index: number;
  title: string;
  shortTitle: string;
  phenomenon: PhenomenonType;
  distanceLabel: string;
  objective: string;
  isTutorial?: boolean;
  unlockEllipticity?: boolean;
  unlockCriticalCurve?: boolean;
  showTimeDelays?: boolean;
  source: SourceConfig;
  initialClusters: ClusterConfig[];
  // Target alignment parameters used for focus scoring and guidance
  target: {
    idealOffsetMin: number;
    idealOffsetMax: number;
    idealMassMin: number;
    idealMassMax: number;
    idealEllipticityMin?: number;
    idealEllipticityMax?: number;
    criticalCurveMode?: boolean;
    twinMode?: boolean;
    maxMagnification: number;
  };
  concept: MissionConcept;
  journal: MissionJournal;
}

export interface SavedProgress {
  schemaVersion: number;
  completedIds: string[];
  bestMagnifications: Record<string, number>;
  currentMissionIndex: number;
  seenConcepts: string[];
}

export interface ObservatoryMetrics {
  focus: number; // 0..1
  magnification: number; // 1..2500+
  hint: string;
  isLocked: boolean;
  lockProgress: number; // 0..1 hold progress before celebration triggers
}

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    missionIndex: number;
    missionId: string;
    focus: number;
    magnification: number;
    completedCount: number;
    tutorialStep: number;
    modalOpen: string | null;
    player: { x: number; y: number; mass: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectMission(index: number): void;
  snapToFocus(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
