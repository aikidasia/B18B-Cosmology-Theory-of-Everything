export type CandidateId = 'wimps' | 'axions' | 'pbh' | 'mond';

export type ExhibitId = 'rotation' | 'cmb' | 'bullet';

export type ScoreRating = 0 | 1 | 2 | 3; // 0 = unscored, 1 = Weak, 2 = Partial, 3 = Strong

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface CandidateInfo {
  id: CandidateId;
  name: string;
  shortName: string;
  tagline: string;
  plainSummary: string;
  realWorldNote: string;
  spritePath: string;
  accentColor: string;
}

export interface ExhibitData {
  id: ExhibitId;
  code: string;
  title: string;
  instrument: string;
  summary: string;
  introTitle: string;
  introBody: string;
  introKeyClue: string;
  glossaryKeys: string[];
  candidateClues: Record<CandidateId, string>;
  truthRatings: Record<CandidateId, 1 | 2 | 3>;
}

export interface GlossaryTerm {
  key: string;
  term: string;
  plainDefinition: string;
  everydayAnalogy: string;
}

export interface DataLeakEvent {
  id: string;
  title: string;
  source: string;
  claim: string;
  correctAction: 'debunk' | 'reclassify';
  explanation: string;
  durationSec: number;
}

export interface TutorialStep {
  stepNumber: number;
  title: string;
  body: string;
  tip: string;
}

export interface ActiveLeakState {
  event: DataLeakEvent;
  remainingSec: number;
}

export interface ExhibitControlsState {
  // Exhibit A: Rotation curve
  radiusKpc: number;
  selectedCurve: CandidateId | 'all';
  // Exhibit B: CMB Acoustic Peaks
  multipolePeak: 1 | 2 | 3;
  cmbCompare: 'cdm' | 'mond';
  // Exhibit C: Bullet Cluster
  xrayOpacity: number;
  lensingOpacity: number;
  scanXPercent: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  targetThreshold: number;
  currentExhibit: ExhibitId;
  completedExhibits: ExhibitId[];
  leaksResolved: number;
  leaksMissed: number;
  passedCase: boolean | null;
  player: {
    credibility: number;
    exhibitsLocked: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  triggerLeakNow?: () => void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
