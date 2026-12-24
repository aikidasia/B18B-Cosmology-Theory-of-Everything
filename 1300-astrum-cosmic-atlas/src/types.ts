export type PillarId = 'exoplanet' | 'blackhole' | 'sirens' | 'quantum';

export type ScreenState = 'title' | 'playing' | 'gameover';

export type ConsoleStatus = 'sync' | 'drifting' | 'complete';

export interface AtlasEntry {
  tier: 1 | 2 | 3;
  threshold: number; // Progress % required (25, 60, 100)
  title: string;
  finding: string;
  evidence: string;
}

export interface PillarConfig {
  id: PillarId;
  index: number;
  name: string;
  shortName: string;
  subtitle: string;
  accentHex: string;
  accentRgb: string;
  imagePath: string;
  metricLabel: string;
  metricUnit: string;
  realWorldTool: string;
  conceptTitle: string;
  conceptSummary: string;
  conceptAnalogy: string;
  conceptHowItWorks: string;
  calibrationHint: string;
  entries: AtlasEntry[];
}

export interface PillarState {
  id: PillarId;
  progress: number; // 0..100
  status: ConsoleStatus;
  driftTime: number; // seconds spent drifting
  calibrationsCompleted: number;
  unlockedTier: number; // 0..3
  conceptSeen: boolean;
  lastLockFlash: number; // countdown seconds for visual lock-in flash
}

export interface CalibrationSession {
  pillarId: PillarId;
  targetFreq: number; // 1.2 .. 4.2
  targetPhase: number; // 0 .. 100 (maps to 0..2PI)
  playerFreq: number;
  playerPhase: number;
  matchPercent: number; // 0..100
  lockHoldTime: number; // seconds held above threshold
  locked: boolean;
  lockAnimTimer: number; // brief celebratory pause before closing
  isTutorial: boolean;
  singleAxis: boolean; // first tutorial calibration simplifies phase or freq
}

export interface GlossaryTerm {
  term: string;
  pillarId: PillarId | 'general';
  simpleDef: string;
  realWorldExample: string;
}

export interface TutorialStep {
  id: string;
  title: string;
  body: string;
  highlightSelector: string | null;
  actionLabel: string;
  requireCalibration?: boolean;
}

export interface SavedStats {
  missionsCompleted: number;
  bestTimeRemaining: number;
  totalCalibrations: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  synthesis: number; // 0..100
  timeRemaining: number;
  totalMissionTime: number;
  paused: boolean;
  pauseReason: string | null;
  won: boolean;
  calibrationsCompleted: number;
  driftingCount: number;
  activeCalibration: PillarId | null;
  tutorialActive: boolean;
  tutorialStepIndex: number;
  conceptModalPillar: PillarId | null;
  atlasOpen: boolean;
  muted: boolean;
  pillars: Record<PillarId, {
    progress: number;
    status: ConsoleStatus;
    unlockedTier: number;
    calibrationsCompleted: number;
  }>;
  player: {
    x: number;
    y: number;
    role: string;
  };
  lives: number;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startMission(skipTutorial?: boolean): void;
  triggerDrift(pillarId: PillarId): void;
  openCalibration(pillarId: PillarId): void;
  autoLockCalibration(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
