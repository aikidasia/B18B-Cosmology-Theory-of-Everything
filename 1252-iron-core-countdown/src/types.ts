export type GameScreen = 'title' | 'playing' | 'gameover';

export type SimPhase =
  | 'title'
  | 'fusion'
  | 'iron_bounce'
  | 'neutrino_wave'
  | 'gravity_harvest'
  | 'victory'
  | 'failed';

export interface ShellDef {
  id: string;
  symbol: string;
  name: string;
  reaction: string;
  realTimescale: string;
  durationSec: number;
  tempLabel: string;
  colorHex: string;
  colorNum: number;
  glowHex: string;
  radiusRatio: number; // Relative to max star radius (outermost = 1.0 -> inner = 0.22)
  gravityPull: number; // Base inward pull per second
  turbulence: number; // Oscillation intensity
  sweetSpotHalfWidth: number; // Half-width around 0.50 (e.g. 0.16)
  noteId?: string;
}

export interface ConceptNote {
  id: string;
  tag: string;
  title: string;
  body: string;
  fact: string;
}

export interface TooltipDef {
  id: string;
  title: string;
  body: string;
}

export interface SurgeEvent {
  active: boolean;
  type: 'gravity_spike' | 'thermal_flare';
  label: string;
  force: number;
  timeLeft: number;
}

export interface SupernovaSummary {
  won: boolean;
  grade: 'S' | 'A' | 'B' | 'C' | 'F';
  title: string;
  message: string;
  yieldFoe: number;
  bounceRating: 'PERFECT' | 'GREAT' | 'GOOD' | 'MISSED' | 'N/A';
  particlesReclaimed: number;
  score: number;
  elementsForged: string[];
  realWorldFact: string;
  isNewBest: boolean;
}

export interface HudSnapshot {
  screen: GameScreen;
  phase: SimPhase;
  paused: boolean;
  shellIndex: number;
  shell: ShellDef;
  countdown: number;
  shellProgress: number; // 0..1
  canIgniteNext: boolean;
  equilibrium: number; // 0 (crushed by gravity) .. 1 (blown apart by heat), 0.5 = balanced
  sweetSpotHalf: number;
  inSweetSpot: boolean;
  stability: number; // 0..100
  score: number;
  yieldFoe: number;
  ironTimerMs: number; // 200 -> 0 during iron collapse
  bounceRingProgress: number; // 0..1
  bounceInWindow: boolean;
  neutrinoCharge: number; // 0..1
  gravityCharges: number;
  gravityReversing: boolean;
  particlesReclaimed: number;
  bannerText: string;
  bannerTone: 'warn' | 'info' | '';
  summary: SupernovaSummary | null;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestYieldFoe: number;
  runsCompleted: number;
  tutorialSeen: boolean;
  autoNotes: boolean;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    phase: SimPhase;
    score: number;
    lives: number;
    shellIndex: number;
    stability: number;
    equilibrium: number;
    countdown: number;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startMission(skipTutorial?: boolean): void;
  skipToIron(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
