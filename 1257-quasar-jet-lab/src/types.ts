export type ScreenState = 'title' | 'playing' | 'gameover';

export type ViewingMode = 'blazar' | 'quasar' | 'seyfert';

export type HazardType = 'none' | 'radiation_spike' | 'magnetic_shear';

export type ConceptId =
  | 'eddington_limit'
  | 'radiation_spike'
  | 'magnetic_shear'
  | 'blazar_view'
  | 'seyfert_view'
  | 'galaxy_feedback';

export interface SimState {
  screen: ScreenState;
  score: number;
  highScore: number;
  lives: number;
  gasInflow: number;        // 0..100
  magneticTwist: number;    // 0..100
  viewingAngle: number;     // 0 (Blazar) .. 90 (Seyfert)
  targetViewingAngle: number;
  viewingMode: ViewingMode;
  diskMass: number;         // 0..100
  luminosityPct: number;    // 0..145 (% of Eddington Limit)
  massConversionPct: number;// 0..40 (% mass converted to light)
  jetCharge: number;        // 0..100
  jetActiveTimer: number;   // seconds remaining of active relativistic burst
  jetPower: number;         // 0..1 normalized visual beam intensity
  jetAlignment: number;     // 0..100%
  shearWobble: number;      // 0..1 visual wobble amplitude
  hazard: HazardType;
  radiationPressureTimer: number;
  shearStressTimer: number;
  feedbackProgress: number; // 0..100 toward next Galaxy Feedback pulse
  galaxyFeedbackCount: number;
  jetsLaunched: number;
  rankIndex: number;
  activeMissionIndex: number;
  completedMissions: string[];
  anglesObserved: ViewingMode[];
  recoveredFromSpike: boolean;
  tutorialActive: boolean;
  tutorialStep: number;     // 0..3
  autoPopupsEnabled: boolean;
  seenConcepts: ConceptId[];
  paused: boolean;
  player: {
    inflow: number;
    twist: number;
    viewingMode: ViewingMode;
    rank: string;
  };
}

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  reward: number;
  check: (s: SimState) => boolean;
}

export interface TutorialStepDef {
  title: string;
  body: string;
  check: (s: SimState) => boolean;
}

export interface ConceptDef {
  id: ConceptId;
  eyebrow: string;
  title: string;
  body: string;
  whyItMatters: string;
  realWorldTool: string;
}

export interface GlossaryEntry {
  term: string;
  definition: string;
  realTool: string;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  seenConcepts: ConceptId[];
  tutorialCompleted: boolean;
  autoPopupsEnabled: boolean;
  muted: boolean;
}

export interface GameHandle {
  state: SimState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(skipTutorial?: boolean): void;
  setControls(inflow?: number, twist?: number): void;
  setViewingMode(mode: ViewingMode): void;
  launchJet(): boolean;
  dismissModals(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
