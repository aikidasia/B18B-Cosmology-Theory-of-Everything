export type GameScreen = 'title' | 'playing' | 'gameover';

export type TargetId = 'm87' | 'sgra';

export type ConceptId =
  | 'welcome'
  | 'vlbi'
  | 'earth_rotation'
  | 'phase_noise'
  | 'spectral_filter'
  | 'baseline_stitching'
  | 'doppler_beaming'
  | 'sgra_flicker';

export interface Observatory {
  id: string;
  code: string;
  name: string;
  location: string;
  elevationM: number;
  lat: number; // degrees (-90 to 90)
  lon: number; // degrees (-180 to 180)
  shortPairId?: string;
  description: string;
}

export interface ProjectedObservatory {
  obs: Observatory;
  x: number;
  y: number;
  z: number; // > 0 means front-facing hemisphere
  visible: boolean;
}

export interface BaselineLink {
  id: string;
  a: string;
  b: string;
  isShortPair: boolean;
  stitched: boolean;
  lengthKm: number;
}

export interface UVPoint {
  u: number; // -1 to 1
  v: number; // -1 to 1
  stitched: boolean;
}

export interface ConceptCard {
  id: ConceptId;
  badge: string;
  title: string;
  summary: string;
  analogy: string;
  actionHint: string;
}

export interface TargetConfig {
  id: TargetId;
  name: string;
  subtitle: string;
  distanceLabel: string;
  massLabel: string;
  targetCoverage: number; // 0-100
  targetClarity: number; // 0-100
  requiredStitches: number;
  ringTiltRad: number;
  dopplerAngleRad: number;
  flickerSpeed: number; // 0 for steady M87*, > 0 for fast-flickering Sgr A*
  scatteringStrength: number; // 0 for M87*, > 0 for Sgr A*
  baseOptimalFreq: number; // GHz (e.g. 230 or 310)
  freqDriftRange: number; // GHz
  freqDriftSpeed: number;
  baseNoiseLevel: number;
  facts: Array<{ label: string; text: string }>;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  completedTargets: TargetId[];
  seenConcepts: ConceptId[];
  muted: boolean;
}

export interface TutorialState {
  active: boolean;
  step: number; // 0: link first baseline, 1: rotate Earth, 2: tune spectral filter, 3: stitch baseline, 4: complete
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    targetId: TargetId;
    uvCoverage: number;
    signalClarity: number;
    phaseNoise: number;
    linkCount: number;
    stitchedCount: number;
    tunedFreq: number;
    optimalFreq: number;
    earthAngleDeg: number;
    focusLocked: boolean;
    tutorialStep: number;
    player: {
      selectedObs: string | null;
      tunedFreq: number;
      spinSpeed: number;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectTarget(id: TargetId): void;
  startGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
