export type VerdictType = 'spot_on' | 'creative' | 'broken';

export type ScientistId = 'vega' | 'nova';

export interface GlossaryTerm {
  id: string;
  term: string;
  shortLabel: string;
  simpleDefinition: string;
  everydayAnalogy: string;
  realWorldFact: string;
  icon: string;
}

export interface TelemetryReadout {
  label: string;
  value: string;
  unit?: string;
  status: 'normal' | 'warning' | 'alert';
}

export interface MovieSceneCase {
  id: number;
  caseCode: string;
  filmTitle: string;
  sceneTitle: string;
  releaseTag: string;
  imageKey: string;
  imagePath: string;
  synopsis: string;
  evidenceClues: string[];
  telemetry: TelemetryReadout[];
  correctVerdict: VerdictType;
  newTermIds: string[];
  allTermIds: string[];
  leadScientist: ScientistId;
  correctFeedback: string;
  gentleCorrection: string;
  realWorldSummaryFact: string;
  consultantToolUnlock?: {
    name: string;
    description: string;
  };
}

export interface CaseResult {
  caseId: number;
  firstTryCorrect: boolean;
  finalVerdict: VerdictType;
  attempts: number;
  pointsEarned: number;
}

export interface SaveData {
  schemaVersion: number;
  bestScore: number;
  bestAccuracy: number;
  completedRuns: number;
  unlockedTermIds: string[];
  currentCaseIndex: number;
  results: CaseResult[];
  score: number;
  tutorialSeen: boolean;
}

export type GameScreen = 'title' | 'tutorial' | 'playing' | 'diploma';

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    caseIndex: number;
    totalCases: number;
    currentCaseId: number;
    currentFilm: string;
    rank: string;
    accuracy: number;
    stampedCurrent: boolean;
    activeModal: string | null;
    player: { x: number; y: number; rank: string };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  skipTutorial(): void;
  submitStamp(verdict: VerdictType): void;
  nextCase(): void;
  openGlossary(): void;
  closeModal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
