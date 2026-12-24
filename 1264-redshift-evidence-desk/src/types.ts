export type ScreenState = 'title' | 'desk' | 'case' | 'summary';

export type ModelId = 'standard' | 'bursty' | 'top_heavy' | 'dust_free' | 'agn';

export interface PhysicsModel {
  id: ModelId;
  name: string;
  shortName: string;
  unlockCaseIndex: number; // 0-based index of first case where this model is available
  tagline: string;
  plainExplanation: string;
  color: string;
  badge: string;
  conceptId?: string;
}

export interface VerdictOption {
  id: string;
  label: string;
  tag: 'CLICKBAIT' | 'REFINEMENT' | 'MISIDENTIFIED';
  isCorrect: boolean;
  feedback: string;
}

export interface EmissionFeature {
  restWavelengthUm: number; // e.g. 0.1549 for C IV, 0.1909 for C III], 0.4861 for H-beta
  strength: number;
  widthUm: number;
  label: string;
}

export interface GalaxyCase {
  id: string;
  index: number;
  code: string;
  title: string;
  subtitle: string;
  thumbnail: string;
  cosmicAgeMyr: number; // Millions of years after Big Bang
  trueRedshift: number;
  redshiftTolerance: number;
  redshiftMin: number;
  redshiftMax: number;
  initialSliderZ: number;
  clickbaitHeadline: string;
  jwstObservation: string;
  requiredModels: ModelId[];
  // Spectrum shape parameters
  baseFlux: number;
  uvSlope: number; // Negative = bluer/steeper UV
  dustFactor: number; // 0 = dust-free, 1 = dusty
  agnFeature?: EmissionFeature;
  impostorZ?: number; // Optional low-z dusty impostor hint
  newConceptIds: string[]; // Concept pop-ups triggered when entering this case
  verdictOptions: VerdictOption[];
  takeaway: string;
}

export interface ConceptPopup {
  id: string;
  title: string;
  category: string;
  summary: string;
  analogy: string;
  whyItMatters: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  category: 'COSMOLOGY' | 'SPECTROSCOPY' | 'GALAXY PHYSICS';
  simpleDef: string;
  analogy: string;
}

export interface TutorialStep {
  step: number;
  title: string;
  body: string;
  targetSelector: string;
}

export interface SaveData {
  schemaVersion: number;
  solvedCaseIds: string[];
  score: number;
  seenConcepts: string[];
  tutorialCompleted: boolean;
  caseAttempts: Record<string, number>;
}

export interface ModelFitResult {
  fitPercent: number;
  chiSq: number;
  isMatch: boolean;
  diagnostic: string;
  observedPoints: { wl: number; flux: number; err: number }[];
  modelPoints: { wl: number; flux: number }[];
  lymanBreakObservedUm: number;
  lymanBreakSliderUm: number;
}

export interface GameHandle {
  state: {
    screen: string;
    score: number;
    lives: number;
    player: {
      rank: string;
      solvedCount: number;
      totalCases: number;
      activeCaseId: string | null;
      sliderZ: number;
      redshiftVerified: boolean;
      modelFitPercent: number;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
