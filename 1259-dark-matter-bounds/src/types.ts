export type ConstraintId = 'hawking' | 'microlensing' | 'cmb';

export type ScreenMode = 'title' | 'playing' | 'gameover';

export interface LogPoint {
  logM: number; // log10(mass in grams), 14..36
  logF: number; // log10(f_PBH), -4..0
}

export interface ConstraintDef {
  id: ConstraintId;
  name: string;
  shortName: string;
  surveyLabel: string;
  color: string;
  fillRgba: string;
  hatchRgba: string;
  massRangeLabel: string;
  summary: string;
  popupTitle: string;
  popupBody: string;
  realWorldNote: string;
  points: LogPoint[];
}

export interface MassAnchor {
  logM: number;
  label: string;
  shortLabel: string;
  detail: string;
}

export interface GlossaryEntry {
  term: string;
  category: 'Core Concept' | 'Telescope Survey' | 'Plot Reading';
  plainDefinition: string;
  funFact: string;
}

export interface TutorialStep {
  title: string;
  badge: string;
  body: string;
  highlightTarget?: 'plot' | 'constraints' | 'mission' | 'none';
}

export interface MissionStepDef {
  step: number;
  title: string;
  instruction: string;
  touchInstruction: string;
  targetConstraint?: ConstraintId;
  hint: string;
}

export interface ProbePoint {
  logM: number;
  logF: number;
  viable: boolean;
  ruledOutBy: ConstraintId[];
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  lives: number;
  player: {
    x: number;
    y: number;
    logM: number;
    logF: number;
  };
  missionStep: number;
  activeConstraints: ConstraintId[];
  probePlaced: boolean;
  probeViable: boolean;
  tutorialActive: boolean;
  freeExplore: boolean;
  probesAttempted: number;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startAudit(): void;
  toggleConstraint(id: ConstraintId): void;
  probeAt(logM: number, logF: number): void;
  submitAudit(): void;
  resetAudit(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
