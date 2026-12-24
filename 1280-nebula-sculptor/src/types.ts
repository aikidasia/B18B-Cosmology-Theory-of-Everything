export type NebulaTargetId = 'ring' | 'hourglass' | 'helix' | 'butterfly';

export type BrushId = 'sweep' | 'dipole' | 'toroidal' | 'stabilizer';

export type ToolId = 'emission_filter' | 'vector_mapper';

export type ElementType = 'oiii' | 'halpha' | 'nsii';

export type FilterMode = 'all' | 'oiii' | 'halpha' | 'nsii';

export type ScreenState = 'title' | 'playing' | 'gameover';

export interface GasParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  prevX: number;
  prevY: number;
  element: ElementType;
  size: number;
  alpha: number;
  phase: number;
  layerOffset: number; // -1 inner, 0 mid, +1 outer
}

export interface SpectrumOrb {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  element: ElementType;
  wavelength: string;
  label: string;
  radius: number;
  pulse: number;
  life: number;
  maxLife: number;
}

export interface SolarFlare {
  id: number;
  angle: number;
  width: number; // radians
  timer: number;
  warningDuration: number;
  activeDuration: number;
  state: 'warning' | 'active';
  deflected: boolean;
}

export interface GravityEddy {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  strength: number;
  spin: number;
  life: number;
  maxLife: number;
}

export interface CompanionStar {
  enabled: boolean;
  angle: number;
  orbitRadius: number; // normalized fraction of baseRadius
  angularSpeed: number;
  x: number;
  y: number;
}

export interface MagneticStorm {
  state: 'calm' | 'warning' | 'active';
  timer: number;
  cooldown: number;
  warningDuration: number;
  activeDuration: number;
}

export interface SweepTrailPoint {
  x: number;
  y: number;
  age: number;
  inverted: boolean;
  brush: BrushId;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  age: number;
  maxAge: number;
}

export interface StageConfig {
  id: NebulaTargetId;
  index: number;
  name: string;
  catalogName: string;
  morphology: string;
  targetResonance: number; // 0..100
  holdDuration: number; // seconds above threshold
  hasCompanionHint: boolean;
  hasFlares: boolean;
  hasEddies: boolean;
  hasStorms: boolean;
  summary: string;
  realWorldFact: string;
  rewardEnergy: number;
  targetRadiusAtAngle: (theta: number, baseScale: number, layerOffset?: number) => number;
}

export interface ConceptDefinition {
  id: string;
  kicker: string;
  title: string;
  body: string;
  realWorld: string;
}

export interface UpgradeDefinition {
  id: BrushId | ToolId;
  kind: 'brush' | 'tool';
  name: string;
  description: string;
  energyCost: number;
  oiiiCost: number;
  halphaCost: number;
  nsiiCost: number;
}

export interface SpectraCounts {
  oiii: number;
  halpha: number;
  nsii: number;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  unlockedBrushes: BrushId[];
  unlockedTools: ToolId[];
  completedStages: NebulaTargetId[];
  seenConcepts: string[];
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    stageIndex: number;
    stageName: string;
    resonance: number;
    energy: number;
    spectra: SpectraCounts;
    activeBrush: BrushId;
    companionEnabled: boolean;
    filterMode: FilterMode;
    stormActive: boolean;
    tutorialStep: number;
    paused: boolean;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startStage?(index: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
