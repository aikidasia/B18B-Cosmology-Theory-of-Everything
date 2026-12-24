export type ParticleType = 'electron' | 'photon' | 'atom';

export type ScreenState = 'title' | 'playing' | 'gameover';

export interface SimParams {
  particleType: ParticleType;
  /** Relative momentum/speed factor (0.4 .. 2.4). Higher = shorter de Broglie wavelength. */
  momentumScale: number;
  /** Slit width a in micrometers (0.5 .. 2.0) */
  slitWidth: number;
  /** Slit separation d in micrometers (0.6 .. 2.2) */
  slitSeparation: number;
  /** Base wavelength multiplier (0.5 .. 2.0) */
  wavelengthScale: number;
  /** Which-slit detector active -> collapses wave interference into 2 bands */
  detectorOn: boolean;
  /** Show theoretical probability curve overlay on histogram */
  showTheoryCurve: boolean;
  /** Continuous firing stream active */
  streaming: boolean;
}

export interface ActiveParticle {
  id: number;
  /** Normalized progress along bench x: 0 (emitter nozzle) -> 0.5 (slits) -> 1.0 (screen) */
  progress: number;
  /** Target normalized Y on detection screen in [-1, 1] */
  targetY: number;
  /** Chosen slit index (0 = top, 1 = bottom) for visual path when detector is ON */
  slitIndex: 0 | 1;
  /** Whether detector was ON when this particle was fired */
  collapsed: boolean;
  /** Visual speed in progress/sec */
  speed: number;
  /** Particle type at emission */
  type: ParticleType;
  /** Slight vertical jitter during travel before slit */
  preSlitOffset: number;
}

export interface ScreenHit {
  /** Normalized Y on detection screen in [-1, 1] */
  y: number;
  /** Subtle horizontal scatter inside the phosphor strip in [-1, 1] */
  xJitter: number;
  /** Whether this hit occurred with detector ON */
  collapsed: boolean;
  /** Particle type */
  type: ParticleType;
  /** Age in seconds for fresh impact glow */
  age: number;
}

export interface WaveRipple {
  /** Origin X in bench normalized space (0 = emitter, 0.5 = slits) */
  originX: number;
  /** Origin Y in normalized screen space */
  originY: number;
  /** Radius in normalized bench width */
  radius: number;
  /** Alpha 0..1 */
  alpha: number;
  /** Color theme */
  collapsed: boolean;
}

export interface EncyclopediaEntry {
  id: string;
  title: string;
  shortDef: string;
  explanation: string;
  realWorld: string;
  defaultUnlocked?: boolean;
}

export interface LabBadge {
  id: string;
  name: string;
  icon: string;
  description: string;
  points: number;
}

export interface LabMission {
  id: string;
  title: string;
  goalText: string;
  predictionQuestion: string;
  predictionOptions: { id: string; label: string; correct: boolean }[];
  badgeId: string;
  encyclopediaIds: string[];
  points: number;
}

export interface WizardStep {
  id: string;
  title: string;
  body: string;
  hint: string;
  highlightSelector: string | null;
}

export interface SaveData {
  schemaVersion: number;
  score: number;
  totalShotsLifetime: number;
  unlockedBadges: string[];
  unlockedEncyclopedia: string[];
  completedMissions: string[];
  predictions: Record<string, string>;
  seenConcepts: string[];
  tutorialCompleted: boolean;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    shots: number;
    detectorOn: boolean;
    particleType: ParticleType;
    effectiveLambdaNm: number;
    badgesUnlocked: number;
    missionsCompleted: number;
    tutorialStep: number;
    streaming: boolean;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  fireBurst(count?: number): void;
  setDetector(on: boolean): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
