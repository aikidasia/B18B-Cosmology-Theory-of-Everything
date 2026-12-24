export type GameScreen = 'title' | 'tutorial' | 'playing' | 'milestone' | 'summary';

export interface DensityWave {
  id: number;
  /** World X offset relative to photon (positive = ahead/right, 0 = at photon, negative = passed) */
  relX: number;
  /** Approach speed in pixels per second */
  speed: number;
  /** Wave amplitude for visual ripple */
  amplitude: number;
  /** Visual hue/intensity variant */
  intensity: number;
  /** Whether the player has already interacted with this wave */
  state: 'approaching' | 'boosted' | 'missed';
  /** Whether this is the interactive tutorial practice wave */
  isTutorial?: boolean;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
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

export interface FloatingCue {
  x: number;
  y: number;
  vy: number;
  text: string;
  subtext?: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface MetricMarker {
  /** Progress value p in [0, 1] when this marker was passed by the photon */
  p: number;
  /** Light-travel time label in Gyr */
  gyr: number;
  /** Optional epoch name shown on major markers */
  label?: string;
}

export interface MilestoneDef {
  id: string;
  triggerProgress: number;
  badge: string;
  title: string;
  body: string;
  realWorld: string;
}

export interface CosmologyMetrics {
  progress: number;
  lightTravelGyr: number;
  comovingGly: number;
  stretchRatio: number;
  scaleFactor: number;
  epochName: string;
}

export interface SaveData {
  bestScore: number;
  completedRuns: number;
}

export interface GameHandle {
  state: {
    screen: string;
    score: number;
    lives: number;
    player: {
      x: number;
      y: number;
      progress: number;
      speed: number;
      boostTimer: number;
    };
    lightTravelGyr: number;
    comovingGly: number;
    stretchRatio: number;
    streak: number;
    wavesBoosted: number;
    wavesTotal: number;
    tutorialStep: number;
    activeMilestoneId: string | null;
    muted: boolean;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  triggerBoost(): void;
  skipTutorial(): void;
  dismissMilestone(): void;
  setProgressForTest?(p: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
