export type ScreenState = 'title' | 'playing' | 'gameover';

export type PhotonOutcome = 1 | -1;

export interface PairResult {
  a: PhotonOutcome;
  b: PhotonOutcome;
  matched: boolean;
  thetaA: number;
  thetaB: number;
  deltaDeg: number;
}

export interface TrialStats {
  trials: number;
  matches: number;
  aPass: number;
  bPass: number;
  recentA: PhotonOutcome[];
  recentB: PhotonOutcome[];
  lastPair: PairResult | null;
}

export type BriefingId = 'bell_violation' | 'causality_intact' | 'lab_mastery';

export interface BriefingContent {
  id: BriefingId;
  kicker: string;
  title: string;
  paragraphs: string[];
  realWorldTitle: string;
  realWorldBody: string;
}

export interface TutorialStep {
  title: string;
  body: string;
  hint: string;
}

export interface GlossaryItem {
  term: string;
  definition: string;
}

export interface LabState {
  screen: ScreenState;
  score: number;
  lives: number;
  player: {
    thetaA: number;
    thetaB: number;
    deltaDeg: number;
  };
  trials: number;
  matches: number;
  measuredPct: number;
  quantumPct: number;
  classicalPct: number;
  bellViolated: boolean;
  milestones: {
    bellViolation: boolean;
    causalityChecked: boolean;
    anglesTestedCount: number;
  };
  tutorialStep: number;
  tutorialActive: boolean;
  activeModal: 'none' | 'causality' | 'briefing' | 'glossary';
}

export interface GameHandle {
  state: LabState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setAngles(thetaA: number, thetaB: number): void;
  fireSingle(): void;
  fireBatch(count?: number): void;
  openCausality(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
