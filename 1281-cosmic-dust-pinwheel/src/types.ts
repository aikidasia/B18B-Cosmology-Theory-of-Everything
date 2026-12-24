export type GameScreen = 'title' | 'playing' | 'milestone';

export type WavelengthFilter = 'miri' | 'nircam' | 'thermal' | 'optical';

export interface DustShell {
  id: number;
  /** Radius in normalized world units (1.0 = edge of main view) */
  radius: number;
  /** Expansion rate per orbital year in world units */
  expansionRate: number;
  /** Forging alignment quality (0.55..1.0) */
  quality: number;
  /** Age in simulated years */
  ageYears: number;
  /** Slight angle offset for organic realism */
  angleOffset: number;
  /** Initial flash glow timer (1 -> 0) */
  flash: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  hueShift: number;
  kind: 'dust' | 'wind' | 'spark';
}

export interface GlossaryTerm {
  id: string;
  term: string;
  shortDef: string;
  funFact: string;
}

export interface TutorialStep {
  id: string;
  title: string;
  body: string;
  hint: string;
  requiresForge?: boolean;
}

export interface UnlockedTools {
  filter: boolean;
  telemetry: boolean;
  tracker: boolean;
}

export interface SavedProgress {
  schemaVersion: number;
  bestShells: number;
  totalShellsEver: number;
  completedJWST: boolean;
  tutorialDone: boolean;
}

export interface SimSnapshot {
  screen: GameScreen;
  score: number;
  shellsForged: number;
  targetShells: number;
  orbitalYear: number;
  orbitCount: number;
  phaseLabel: string;
  periastronProximity: number;
  inPeriastronWindow: boolean;
  shockCharge: number;
  forgedThisOrbit: boolean;
  speedMultiplier: number;
  filter: WavelengthFilter;
  trackerEnabled: boolean;
  telemetryEnabled: boolean;
  sandboxMode: boolean;
  tutorialActive: boolean;
  tutorialStep: number;
  unlockedTools: UnlockedTools;
  avgQuality: number;
  separationAU: number;
  shockTempMK: number;
  wrWindKms: number;
  oWindKms: number;
  dustSpeedKms: number;
  player: { x: number; y: number; holding: boolean };
}

export interface GameHandle {
  state: SimSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  forgeNow(): void;
  setSpeed(mult: number): void;
  setFilter(filter: WavelengthFilter): void;
  skipTutorial(): void;
  openGlossary(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
