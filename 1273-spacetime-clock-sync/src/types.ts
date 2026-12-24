export type ScreenMode = 'title' | 'playing' | 'gameover' | 'victory';

export interface SatelliteConfig {
  id: string;
  label: string;
  orbitName: string;
  altitudeKm: number;
  speedKmh: number;
  orbitRadiusNorm: number; // 0.34 to 0.88 of max orbital radius
  orbitSpeedRad: number;
  initialAngle: number;
  grSpeedupUs: number; // positive µs/day (General Relativity)
  srSlowdownUs: number; // negative µs/day (Special Relativity)
  initialSliderUs: number;
}

export interface SatelliteState extends SatelliteConfig {
  angle: number;
  sliderUs: number;
  flareOffsetUs: number; // temporary perturbation during solar flare
  locked: boolean;
  lockCharge: number; // 0 to 1
  clockPhase: number;
  earthPhase: number;
  screenX: number;
  screenY: number;
}

export interface ConceptPopup {
  id: string;
  badge: string;
  title: string;
  body: string;
  formula?: string;
  tip?: string;
  visual?: 'equivalence' | 'relativity' | 'constellation' | 'flare';
  ctaLabel: string;
}

export interface GlossaryEntry {
  term: string;
  tag: string;
  plainDefinition: string;
  example: string;
}

export interface ShiftConfig {
  shiftNumber: number;
  title: string;
  subtitle: string;
  realWorldGoal: string;
  toleranceUs: number;
  durationSec: number;
  hasFlares: boolean;
  flareIntervalSec: number;
  flareDurationSec: number;
  flareMagnitudeUs: number;
  introPopups: ConceptPopup[];
  satellites: SatelliteConfig[];
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  highestShift: number;
  tutorialCompleted: boolean;
}

export interface SimState {
  screen: ScreenMode;
  shiftIndex: number;
  shiftNumber: number;
  score: number;
  highScore: number;
  lives: number; // 3 signal integrity shields
  integrity: number; // 0 to 100
  timeRemaining: number;
  elapsed: number;
  paused: boolean;
  activeSatIndex: number;
  satellites: SatelliteState[];
  // Solar flare & CRT scanline state
  flareActive: boolean;
  flareWarning: boolean;
  flareTimer: number;
  flareCooldown: number;
  flareIntensity: number; // 0 to 1
  scanlineIntensity: number; // 0.1 baseline to 1.0 during flare
  // Tutorial / Concept modals
  activePopupQueue: ConceptPopup[];
  tutorialStep: number; // 0 = done/inactive, 1..3 during Shift 1
  // Derived metrics
  avgDriftKm: number;
  activeDriftKm: number;
  lockedCount: number;
  totalSatellites: number;
  shiftCleared: boolean;
  shiftClearTimer: number;
  failReason: string;
  // Last audio event cues
  lastLockTime: number;
}

export interface GameHandleState {
  screen: ScreenMode;
  score: number;
  lives: number;
  shift: number;
  integrity: number;
  driftKm: number;
  lockedCount: number;
  totalSatellites: number;
  flareActive: boolean;
  tutorialStep: number;
  activeSatOffset: number;
  activeSatTarget: number;
  player: { x: number; y: number; offset: number };
}

export interface GameHandle {
  state: GameHandleState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setOffset(val: number): void;
  triggerFlare(): void;
  dismissPopups(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
