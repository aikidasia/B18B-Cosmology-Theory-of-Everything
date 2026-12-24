export type ScreenState = 'title' | 'playing' | 'gameover';

export type ToolId = 'skyPlane' | 'wavefrontRuler' | 'beamingMeter';

export type ConceptId =
  | 'superluminal'
  | 'compression'
  | 'beaming'
  | 'peakAngle';

export interface RelativisticMetrics {
  beta: number;             // True speed v/c (< 1.0)
  thetaDeg: number;         // Viewing angle in degrees (10..90)
  thetaRad: number;         // Viewing angle in radians
  gamma: number;            // Lorentz factor 1 / sqrt(1 - beta^2)
  betaTransverse: number;   // True sideways speed beta * sin(theta)
  betaLineOfSight: number;  // True speed toward Earth beta * cos(theta)
  timeFactor: number;       // 1 - beta * cos(theta) = dt_obs / dt_emit
  compression: number;      // 1 / (1 - beta * cos(theta))
  betaApparent: number;     // Apparent sky speed (beta * sin(theta)) / (1 - beta * cos(theta))
  dopplerFactor: number;    // 1 / (gamma * (1 - beta * cos(theta)))
  brightnessBoost: number;  // dopplerFactor^3 (relativistic beaming boost)
  peakAngleDeg: number;     // arccos(beta) in degrees
  peakBetaApparent: number; // beta * gamma
  isSuperluminal: boolean;  // betaApparent > 1.0
}

export interface Wavefront {
  id: number;
  blobId: number;
  indexInBlob: number;
  originX: number;      // World coordinates (quasar = 0,0; Earth = earthX, 0)
  originY: number;
  emittedAt: number;    // Simulation time of emission
  radius: number;       // Expanding at c = 1.0 world unit / sim-sec
  arrivedAtEarth: boolean;
  arrivalTime: number | null;
  color: string;
}

export interface PlasmaBlob {
  id: number;
  x: number;
  y: number;
  vx: number;           // beta * cos(theta)
  vy: number;           // beta * sin(theta) (upward is +y in world coords)
  beta: number;
  thetaDeg: number;
  launchedAt: number;
  age: number;
  maxAge: number;
  emitTimer: number;
  emitCount: number;
  active: boolean;
  trail: Array<{ x: number; y: number }>;
  arrivedWavefronts: Array<{
    emitIndex: number;
    arrivalTime: number;
    skyY: number;
  }>;
  measuredBetaApp: number | null;
  evaluatedForMission: boolean;
}

export interface SkyBlip {
  y: number;
  time: number;
  alpha: number;
  blobId: number;
}

export interface MissionDef {
  id: number;
  code: string;
  title: string;
  objective: string;
  brief: string;
  requiredBeta?: number; // If specified, player should use this speed preset
  targetAngleRange?: [number, number];
  targetApparentRange?: [number, number];
  requireTrueSubluminalCheck?: boolean;
  unlockTool?: ToolId;
  unlockLabel: string;
  rewardPoints: number;
}

export interface ConceptCard {
  id: ConceptId;
  title: string;
  tag: string;
  summary: string;
  analogy: string;
  formulaLabel: string;
  formulaText: string;
}

export interface GlossaryItem {
  term: string;
  symbol?: string;
  plainDefinition: string;
  example: string;
}

export interface TutorialStep {
  id: number;
  title: string;
  instruction: string;
  hint: string;
}

export interface SaveData {
  schemaVersion: number;
  completedMissions: number[];
  unlockedTools: ToolId[];
  seenConcepts: ConceptId[];
  tutorialDone: boolean;
  score: number;
  bestApparent: number;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    thetaDeg: number;
    beta: number;
    apparentSpeed: number;
    compression: number;
    missionIndex: number;
    completedMissions: number[];
    tutorialStep: number;
    tutorialDone: boolean;
    activeBlobs: number;
    activeWavefronts: number;
    unlockedTools: ToolId[];
    player: { x: number; y: number; angleDeg: number; beta: number };
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startLab(): void;
  launchBlob(): void;
  setAngle(deg: number): void;
  setBeta(beta: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
