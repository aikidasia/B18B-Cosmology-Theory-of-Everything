export type MultiverseModelId = 'horizon' | 'inflation' | 'manyworlds' | 'landscape';

export type TestabilityRating = 'proven' | 'testable' | 'speculative';

export type GrantAction = 'fund_observation' | 'request_revision' | 'archive_philosophy';

export type VisualizerMode = 'cmb_map' | 'horizon_cone' | 'quantum_branch' | 'landscape_manifold';

export type GameScreen = 'title' | 'playing' | 'gameover' | 'victory';

export interface GlossaryEntry {
  term: string;
  shortDef: string;
  analogy: string;
  category: 'physics' | 'multiverse' | 'method';
}

export interface ModelInfo {
  id: MultiverseModelId;
  name: string;
  shortName: string;
  badgeUrl: string;
  badgeFrame: number;
  tagline: string;
  mechanism: string;
  typicalTestability: string;
  accentColor: string;
}

export interface AnomalyTarget {
  id: string;
  /** Normalized position in visualizer viewport (-0.75..0.75) */
  nx: number;
  ny: number;
  /** Visual radius factor */
  radius: number;
  label: string;
  isTrueSignature: boolean;
  clueText: string;
}

export interface PeerReviewItem {
  id: string;
  label: string;
  detail: string;
  shouldCheck: boolean;
}

export interface CaseDossier {
  id: string;
  caseNumber: string;
  title: string;
  tierRequired: 1 | 2 | 3;
  sourceLab: string;
  summaryMarkup: string;
  evidenceBullets: string[];
  visualizerMode: VisualizerMode;
  anomalies: AnomalyTarget[];
  /** Number of true anomaly signatures player can tag for bonus clarity/rigor */
  requiresScanTag: boolean;
  correctModel: MultiverseModelId;
  correctTestability: TestabilityRating;
  peerReviewChecklist?: PeerReviewItem[];
  correctGrantAction?: GrantAction;
  grantRewardK: number;
  wizardTrigger?: string;
  explanationCorrect: string;
  explanationWrong: string;
}

export interface WizardTopic {
  id: string;
  badge: string;
  title: string;
  body: string;
  keyTakeaway: string;
}

export interface InstrumentSliderState {
  id: 'cmb' | 'vacuum' | 'decoherence';
  name: string;
  shortLabel: string;
  tooltipTerm: string;
  value: number; // 0..100
  targetMin: number;
  targetMax: number;
  driftPhase: number;
  driftSpeed: number;
  driftAmplitude: number;
  unlockedAtTier: 1 | 2 | 3;
  inZone: boolean;
}

export interface SaveData {
  schemaVersion: number;
  bestFundingK: number;
  casesCompletedTotal: number;
  highestTierUnlocked: 1 | 2 | 3;
  tutorialDone: boolean;
  muted: boolean;
}

export interface ViewportRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number; // Grant funding in $k
    fundingK: number;
    rigor: number;
    tier: 1 | 2 | 3;
    caseIndex: number;
    casesSolved: number;
    signalClarity: number;
    tutorialStep: number;
    tutorialActive: boolean;
    taggedAnomalies: number;
    lives: number;
    player: {
      role: string;
      tierName: string;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(skipTutorial?: boolean): void;
  setSliderValue(id: 'cmb' | 'vacuum' | 'decoherence', value: number): void;
  openGlossary(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
