export type StageId = 'tutorial' | 'gas' | 'ice' | 'stars';

export type ScreenMode = 'title' | 'playing' | 'gameover';

export type ParticleKind = 'coral' | 'mint' | 'sky' | 'lavender' | 'gold';

export interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  kind: ParticleKind;
  color: string;
  anchorX: number;
  anchorY: number;
  trail: Array<{ x: number; y: number }>;
}

export interface MentorCard {
  id: string;
  tag: string;
  title: string;
  body: string;
  realWorldLabel: string;
  realWorldText: string;
}

export interface StageConfig {
  id: StageId;
  index: number;
  shortTitle: string;
  fullTitle: string;
  dotColor: string;
  realWorldBadge: string;
  objectiveText: string;
  speedLabel: string;
  orderLabel: string;
  targetEntropy: number; // Entropy must stay <= this value to build stability
  thermalDriftStrength: number; // Continuous pressure pushing disorder
  holdDuration: number; // Seconds in target zone to achieve Crystalline Bloom
  defaultSpeed: number;
  defaultOrder: number;
  introMentor: MentorCard;
  clearTitle: string;
  clearBody: string;
  clearTakeaway: string;
  discoveryTitle: string;
  discoveryDesc: string;
}

export interface GlossaryTerm {
  term: string;
  definition: string;
}

export interface TouchRipple {
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

export interface EntropySample {
  value: number;
  reversed: boolean;
}

export interface GameSaveData {
  schemaVersion: number;
  completedStages: StageId[];
  bestScore: number;
  lastStageIndex: number;
}

export interface GameHandle {
  state: {
    screen: ScreenMode;
    score: number;
    lives: number;
    stageId: StageId;
    stageIndex: number;
    tutorialStep: number;
    entropy: number;
    targetEntropy: number;
    stability: number;
    bloomProgress: number;
    reversed: boolean;
    speedControl: number;
    orderWeight: number;
    mentorOpen: boolean;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startStage?(index: number): void;
  dismissModal?(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
