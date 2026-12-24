export type EraId = 'stelliferous' | 'degenerate' | 'blackhole' | 'dark';

export type SpriteKey =
  | 'earth_sun'
  | 'milkomeda'
  | 'red_dwarf'
  | 'white_dwarf'
  | 'black_hole'
  | 'dark_photons';

export type GameScreen = 'title' | 'tutorial' | 'playing' | 'gameover';

export type ModalType =
  | null
  | 'calculator'
  | 'budget'
  | 'glossary'
  | 'concept'
  | 'story'
  | 'complete';

export interface EraSpec {
  id: EraId;
  index: number;
  name: string;
  shortName: string;
  startExp: number;
  endExp: number;
  minSensors: number;
  sensorName: string;
  accentColor: string;
  bgTop: string;
  bgBottom: string;
  nebulaTint: string;
  tagline: string;
  description: string;
  conceptId: string;
}

export interface MilestoneSpec {
  id: string;
  title: string;
  eraId: EraId;
  targetExp: number;
  tolerance: number;
  sprite: SpriteKey;
  clue: string;
  poeticSummary: string;
  plainExplanation: string;
  realWorldLink: string;
  hintTooEarly: string;
  hintTooLate: string;
  conceptTrigger?: string;
}

export interface ConceptNote {
  id: string;
  term: string;
  plainLanguage: string;
  everydayAnalogy: string;
  eraTag: string;
}

export interface TutorialStep {
  stepNumber: number;
  tag: string;
  title: string;
  body: string;
  cameraExp: number;
  zoomScale: number;
  focusSprite: SpriteKey;
  ctaLabel: string;
}

export interface BudgetAllocation {
  stelliferous: number;
  degenerate: number;
  blackhole: number;
  dark: number;
}

export interface SaveState {
  schemaVersion: number;
  placedIds: string[];
  seenConcepts: string[];
  budget: BudgetAllocation;
  score: number;
  tutorialDone: boolean;
  cameraExp: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  placedCount: number;
  totalMilestones: number;
  currentExponent: number;
  currentEra: EraId;
  zoom: number;
  activeModal: ModalType;
  tutorialStep: number;
  selectedMilestoneId: string | null;
  budget: BudgetAllocation;
  lives: number;
  player: { x: number; y: number; exponent: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(skipTutorial?: boolean): void;
  jumpToExponent(exp: number): void;
  openModal(modal: ModalType): void;
  placeMilestoneForTest(id: string, exp: number): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
