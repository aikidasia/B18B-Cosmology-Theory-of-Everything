export type RungId = 1 | 2 | 3 | 4 | 5 | 6;

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface RungDefinition {
  id: RungId;
  shortName: string;
  name: string;
  subtitle: string;
  color: string;
  glowColor: string;
  /** Logarithmic distance range in light-years (log10(ly)) */
  minLogLy: number;
  maxLogLy: number;
  /** Human-readable range label */
  scaleLabel: string;
  /** Real-world observatory/instrument */
  realWorldTool: string;
  /** Plain-language 1-line summary */
  quickRule: string;
  /** Detailed K-12 friendly explanation for the auto-triggered wizard */
  wizardSummary: string;
  /** How this rung connects to the previous rung */
  interlockNote: string;
  /** Accessible vocabulary term introduced by this rung */
  vocabTerm: string;
  vocabDefinition: string;
  /** Sprite icon path */
  iconPath: string;
}

export interface CosmicTarget {
  id: string;
  name: string;
  categoryLabel: string;
  iconKey: string;
  /** Primary valid rung */
  validRung: RungId;
  /** Optional second rung if this target is an overlapping Anchor Bridge */
  bridgeRung?: RungId;
  /** True log10(distance in light-years) */
  trueLogLy: number;
  /** Acceptable log10 tolerance window around trueLogLy for slider placement */
  sliderToleranceLog: number;
  /** Human-friendly distance string revealed after calibration */
  distanceText: string;
  /** Plain-language description of the object */
  description: string;
  /** 2-3 observable metrologist clues */
  clues: string[];
  /** Friendly explanation shown when calibrated accurately */
  successInsight: string;
  /** Specific plain-language hint if player picks a too-close rung */
  tooCloseHint: string;
  /** Specific plain-language hint if player picks a too-far rung */
  tooFarHint: string;
  /** Is this target an overlapping Anchor Bridge that tightens calibration between two rungs? */
  isAnchor: boolean;
  /** Real-world astronomy workflow note */
  workflowNote: string;
}

export interface CalibrationRecord {
  targetId: string;
  targetName: string;
  rungId: RungId;
  bridgeRung?: RungId;
  isAnchor: boolean;
  attempts: number;
  errorDelta: number;
  distanceText: string;
}

export interface GlossaryTerm {
  term: string;
  rungId?: RungId;
  plainDefinition: string;
  example: string;
}

export interface TutorialStep {
  badge: string;
  title: string;
  body: string;
  highlight: 'ladder' | 'slider' | 'anchor';
}

export interface ErrorCascadeWave {
  fromRung: RungId;
  progress: number; // 0 to 1
  intensity: number;
  message: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface PersistentStats {
  bestScore: number;
  lowestUncertainty: number;
  completions: number;
  tutorialSeen: boolean;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  targetIndex: number;
  totalTargets: number;
  currentRungUnlocked: RungId;
  sliderLogLy: number;
  selectedRung: RungId;
  cascadeUncertainty: number;
  anchorsBridged: number;
  totalAnchors: number;
  streak: number;
  modalOpen: 'none' | 'tutorial' | 'wizard' | 'glossary';
  player: {
    x: number;
    y: number;
    rung: RungId;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectSliderLog(logLy: number, rung?: RungId): void;
  lockCalibration(): void;
  dismissModal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
