export type ScreenMode = 'title' | 'playing';
export type LabMode = 'survey' | 'collision';

export interface GlobularCluster {
  id: string;
  /** Offset from galaxy center in kpc */
  xKpc: number;
  yKpc: number;
  /** Orbital angular velocity for gentle visual motion */
  orbitAngle: number;
  orbitRadiusKpc: number;
  orbitSpeed: number;
  /** True line-of-sight radial velocity relative to galaxy systemic velocity (km/s) */
  radialVelocityKmS: number;
  brightness: number;
  sampled: boolean;
  sampleAnim: number;
}

export interface GalaxyTarget {
  id: string;
  name: string;
  catalogTag: string;
  constellation: string;
  raDisplay: string;
  decDisplay: string;
  distanceMpc: number;
  effectiveRadiusKpc: number;
  /** Visible stellar mass in solar masses (e.g. 3e8) */
  stellarMassSolar: number;
  /** True underlying velocity dispersion sigma in km/s */
  trueSigmaKmS: number;
  /** Expected dark matter fraction (0 to 0.999) */
  trueDarkMatterFraction: number;
  anomalyType: 'dark-matter-giant' | 'dark-matter-free' | 'balanced';
  summary: string;
  k12Fact: string;
  /** Visual ellipse ellipticity & rotation */
  ellipticity: number;
  positionAngleRad: number;
  exposureBoosted: boolean;
  exposureLevel: number;
  weighed: boolean;
  clusters: GlobularCluster[];
}

export interface ConceptCard {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  analogy: string;
}

export interface GlossaryEntry {
  term: string;
  definition: string;
}

export interface RadarPing {
  xKpc: number;
  yKpc: number;
  age: number;
  maxAge: number;
  color: string;
  maxRadiusKpc: number;
}

export interface SimParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: 'dm' | 'gas' | 'relic';
  parentIndex: 0 | 1;
  size: number;
  alpha: number;
}

export interface CollisionState {
  running: boolean;
  completed: boolean;
  impactVelocityKmS: number;
  impactOffsetKpc: number;
  elapsedMyr: number;
  impactTriggered: boolean;
  shockFlash: number;
  haloA: { x: number; y: number; vx: number; vy: number };
  haloB: { x: number; y: number; vx: number; vy: number };
  coreA: { x: number; y: number; vx: number; vy: number };
  coreB: { x: number; y: number; vx: number; vy: number };
  relics: Array<{ x: number; y: number; radius: number; label: string; glow: number }>;
  particles: SimParticle[];
  haloSeparationKpc: number;
  relicDarkMatterPct: number;
  outcomeType: 'idle' | 'bullet-relic' | 'slow-merger' | 'grazing-flyby';
  outcomeText: string;
}

export interface SavedProgress {
  weighedIds: string[];
  collisionSuccess: boolean;
  seenConcepts: string[];
  tutorialComplete: boolean;
  score: number;
}

export interface GameHandle {
  state: {
    screen: ScreenMode;
    mode: LabMode;
    score: number;
    lives: number;
    targetId: string;
    sampledCount: number;
    measuredSigma: number | null;
    weighedCount: number;
    tutorialStep: number;
    collisionOutcome: string;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setMode(mode: LabMode): void;
  launchCollision(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
