export type GameScreen = 'title' | 'playing' | 'gameover';

export type ConceptId =
  | 'first_drift'
  | 'first_standoff'
  | 'first_starquake'
  | 'first_log';

export interface Breakthrough {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  summary: string;
  realWorld: string;
  signalFreq: number;
  signalDM: number;
  driftSpeed: number;
  driftRange: number;
  dmDriftRange: number;
}

export interface GlossaryTerm {
  term: string;
  shortTag: string;
  definition: string;
  analogy: string;
}

export interface TutorialStep {
  kicker: string;
  title: string;
  body: string;
  callout: string;
  highlightTarget?: 'magnetar' | 'sliders' | 'dump';
}

export interface ConceptExplanation {
  id: ConceptId;
  kicker: string;
  title: string;
  body: string;
  callout: string;
  theme: 'cyan' | 'violet' | 'magenta';
}

export interface WaterfallSlice {
  time: number;
  targetFreq: number;
  targetDM: number;
  intensity: number;
  flare: boolean;
}

export interface CrustSpark {
  angle: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  unlockedBreakthroughIds: string[];
  seenConcepts: ConceptId[];
  tutorialCompleted: boolean;
}

export interface SimState {
  screen: GameScreen;
  paused: boolean;
  time: number;
  score: number;
  highScore: number;
  lives: number;
  maxLives: number;
  signalsDecoded: number;
  currentStageIndex: number;

  // Player controls
  playerFreq: number;      // 400..1400 MHz
  playerDM: number;        // 100..900 pc/cm^3
  standoffKm: number;      // 500..5000 km

  // Target FRB signal
  targetFreq: number;
  targetDM: number;
  baseTargetFreq: number;
  baseTargetDM: number;
  driftPhase: number;
  driftActive: boolean;

  // Lock & decode telemetry
  freqMatch: number;       // 0..1
  dmMatch: number;         // 0..1
  lockQuality: number;     // 0..1
  isLocked: boolean;
  decodeProgress: number;  // 0..100
  signalClarity: number;   // 0.5..1.4
  localGauss: number;      // e.g. 1e11 .. 4e14
  standoffZone: 'SAFE' | 'OPTIMAL' | 'WARP RISK';

  // Starquake & overload
  starquakeActive: boolean;
  starquakeTimer: number;
  nextStarquakeIn: number;
  overloadLevel: number;   // 0..100
  flareFlash: number;      // 0..1
  dumpWave: number;        // 0..1
  breakthroughFlash: number; // 0..1
  magnetarAngle: number;
  fluxTwist: number;

  // Visual buffers
  waterfall: WaterfallSlice[];
  sparks: CrustSpark[];

  // Educational progress
  unlockedBreakthroughIds: string[];
  seenConcepts: ConceptId[];
  hasUnreadLog: boolean;
  tutorialActive: boolean;
  tutorialStep: number;
  activeConcept: ConceptId | null;
  victoryShown: boolean;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    player: {
      freq: number;
      dm: number;
      standoffKm: number;
      lockQuality: number;
      decodeProgress: number;
    };
    overloadLevel: number;
    starquakeActive: boolean;
    breakthroughsUnlocked: number;
    paused: boolean;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  triggerStarquake(): void;
  powerDump(): void;
  setControls(freq: number, dm: number, standoffKm?: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
