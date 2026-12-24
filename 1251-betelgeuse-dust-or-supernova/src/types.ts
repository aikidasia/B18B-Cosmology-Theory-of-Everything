export type GameScreen = 'title' | 'playing' | 'summary';
export type EventDiagnosis = 'dust_ejection' | 'rogue_clump' | 'core_collapse';
export type BandView = 'visible' | 'infrared';

export interface TelemetryParams {
  /** Pulsation frequency in Hz (0.4 - 3.0) */
  pulsationFreq: number;
  /** Dust veil opacity percentage (0 - 100) */
  dustOpacity: number;
  /** Infrared-to-Visible light ratio (0.3 - 2.6) */
  irToVisRatio: number;
}

export interface ConceptPopup {
  id: string;
  kicker: string;
  title: string;
  body: string;
  realWorld: string;
}

export interface ObservationNight {
  id: number;
  dateLabel: string;
  title: string;
  brief: string;
  diagnosis: EventDiagnosis;
  /** Target waveform parameters the player is matching */
  target: TelemetryParams;
  /** Base visible brightness fraction (0.25 - 1.0) */
  visibleLevel: number;
  /** Base infrared brightness fraction (0.25 - 1.15) */
  infraredLevel: number;
  /** Pulsation amplitude (0.04 - 0.22) */
  pulsationAmp: number;
  /** Chaos/jitter factor for core-collapse instability */
  instability: number;
  /** Whether a rogue interstellar dust clump periodically transits during this night */
  hasRogueClump: boolean;
  /** True if the rogue clump IS the primary event (not a brief complication) */
  clumpIsPrimary: boolean;
  /** Strength of convective surface eruption (0 - 1) */
  eruptionStrength: number;
  /** Neutrino flux level (normal ~1, spike ~9) */
  neutrinoSpike: boolean;
  /** Observatory tool unlocked on this night */
  unlockedTool?: 'drift' | 'neutrino';
  /** Concept pop-up triggered automatically when starting this night */
  concept?: ConceptPopup;
  /** Explanation shown after player submits a diagnosis */
  correctExplanation: string;
  wrongExplanation: string;
  scienceTakeaway: string;
}

export interface TutorialStep {
  title: string;
  body: string;
  tip: string;
  highlightId: string | null;
}

export interface BadgeDef {
  id: 'photometry_ace' | 'dust_detective' | 'clump_spotter' | 'supergiant_specialist';
  icon: string;
  name: string;
  desc: string;
}

export interface SavedProfile {
  schemaVersion: number;
  bestScore: number;
  earnedBadges: string[];
  completedRuns: number;
}

export interface GameHandle {
  state: {
    screen: string;
    score: number;
    nightIndex: number;
    totalNights: number;
    dustSolved: number;
    lockPercent: number;
    tutorialActive: boolean;
    bandView: BandView;
    badges: string[];
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setSliders?(freq: number, opacity: number, irRatio: number): void;
  submitDiagnosis?(diag: EventDiagnosis): void;
  skipTutorial?(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
