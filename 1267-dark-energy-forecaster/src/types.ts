export type ScreenState = 'title' | 'playing' | 'gameover';

export type DatasetMode = '1998' | 'desi';

export type HazeLevel = 'clear' | 'moderate' | 'heavy';

export interface CosmologyParams {
  omegaM: number;       // Matter density (0.0 to 1.2)
  omegaL: number;       // Dark Energy density (0.0 to 1.2)
  w: number;            // Dark Energy equation of state (-1.5 to -0.4; -1.0 = constant)
}

export interface Supernova {
  id: number;
  name: string;
  z: number;            // Redshift (0.01 to 1.2)
  muRaw: number;        // Observed distance modulus before haze calibration (1998 dataset)
  muClean: number;      // Calibrated distance modulus (1998 dataset)
  muDesiRaw: number;    // Observed distance modulus (DESI evolving-w dataset)
  muDesiClean: number;  // Calibrated distance modulus (DESI evolving-w dataset)
  sigmaRaw: number;     // Raw uncertainty (mag)
  sigmaClean: number;   // Calibrated uncertainty (mag)
  hazeLevel: HazeLevel;
  isOutlier: boolean;   // Severe cosmic dust/lensing outlier
  hostGalaxy: string;
  telescope: string;
  note: string;         // Accessible K-12 + real science note
  // Mutable runtime state
  calibrated: boolean;
  excluded: boolean;
  inspected: boolean;
  calibAnim: number;    // 0 -> 1 interpolation for smooth error-bar tightening
}

export interface FitMetrics {
  chi2: number;
  chi2Reduced: number;
  fitScore: number;     // 0 to 100
  activeCount: number;
  calibratedCount: number;
  hazeRemaining: number;
  outliersExcluded: number;
  meanHighZResidual: number; // Average (obs - model) for z > 0.5
  verdict: 'poor' | 'close' | 'excellent';
  verdictLabel: string;
}

export type ConceptId =
  | 'redshift'
  | 'standard_candle'
  | 'haze_errors'
  | 'dark_energy'
  | 'equation_of_state'
  | 'residuals';

export interface ConceptEntry {
  id: ConceptId;
  term: string;
  subtitle: string;
  plainEnglish: string;
  realWorld: string;
  accent: 'emerald' | 'amber' | 'crimson';
}

export interface TutorialStep {
  id: string;
  targetSelector: string; // CSS selector or 'canvas-axes' | 'canvas-points' | 'canvas-residuals'
  title: string;
  body: string;
  tip: string;
}

export interface MissionDef {
  stage: number;        // 1, 2, 3
  title: string;
  shortGoal: string;
  description: string;
  rewardTitle: string;
  rewardSummary: string;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  lives: number;
  player: {
    rank: string;
    inspectedCount: number;
    calibratedCount: number;
  };
  missionStage: number;
  missionCompleted: number;
  datasetMode: DatasetMode;
  params: CosmologyParams;
  fitScore: number;
  chi2Reduced: number;
  tutorialActive: boolean;
  tutorialStep: number;
  selectedId: number | null;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startMission(): void;
  setParams(omegaM: number, omegaL: number, w?: number): void;
  calibrateAllHaze(): void;
  selectSupernova(id: number | null): void;
  switchDataset(mode: DatasetMode): void;
  skipTutorial(): void;
  completeReport(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
