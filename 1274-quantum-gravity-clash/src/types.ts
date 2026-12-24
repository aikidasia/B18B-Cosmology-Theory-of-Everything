export type TheoryMode = 'lqg' | 'string';

export type ScreenMode = 'title' | 'playing' | 'gameover' | 'victory';

export type ConceptId =
  | 'smooth_vs_quantum'
  | 'spin_networks'
  | 'vibrating_strings'
  | 'probability_waves'
  | 'planck_length'
  | 'real_world_experiments';

export interface ConceptEntry {
  id: ConceptId;
  tag: string;
  title: string;
  plainDefinition: string;
  realWorldConnection: string;
  term: string;
}

export interface TutorialStep {
  id: string;
  desktopText: string;
  touchText: string;
}

export interface SpinNodeDef {
  id: string;
  clusterId: string;
  x: number;
  y: number;
}

export interface StringRiftDef {
  id: string;
  x: number;
  y: number;
  targetHarmonic: 1 | 2 | 3;
  label: string;
}

export interface EquationDef {
  id: string;
  x: number;
  y: number;
  formula: string;
  unlockTitle: string;
  workflowName: string;
  insight: string;
}

export interface PlatformDef {
  x: number;
  y: number;
  width: number;
  zone: number;
}

export interface WispDef {
  id: string;
  x: number;
  y: number;
  patrolWidth: number;
  speed: number;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestStability: number;
  discoveredConcepts: ConceptId[];
  completedRuns: number;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  lives: number;
  stability: number;
  balance: number; // -100 (Smooth Relativity) to +100 (Quantum Foam), 0 = balanced
  theoryMode: TheoryMode;
  equationsCollected: number;
  totalEquations: number;
  maxHarmonicUnlocked: number;
  zoneIndex: number;
  scaleLabel: string;
  tutorialStep: number;
  singularityTamed: boolean;
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    onGround: boolean;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  setTheory(mode: TheoryMode): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
