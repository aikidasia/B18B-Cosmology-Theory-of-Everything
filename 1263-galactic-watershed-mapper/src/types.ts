export type ScreenState = 'title' | 'playing' | 'sector_complete' | 'gameover';

export type ToolMode = 'draw' | 'erase' | 'probe';

export type BasinId = 'laniakea' | 'perseus' | 'void';

export interface Vec2 {
  x: number;
  y: number;
}

export interface GravityNode {
  id: string;
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  /** Positive = attractor (pulls galaxies), Negative = repeller/void (pushes galaxies). */
  strength: number;
  /** Softening radius in world units to avoid singularities. */
  softening: number;
  /** Falloff exponent (typically 1.15 - 1.45 in 2D projection). */
  falloff: number;
  basin: BasinId;
  radiusVis: number;
}

export interface LevelConfig {
  id: number;
  code: string;
  name: string;
  subtitle: string;
  objective: string;
  targetAccuracy: number;
  /** Whether Hubble flow toggle is unlocked in this sector. */
  hubbleUnlocked: boolean;
  /** Initial state of "Subtract Hubble Flow" when entering this sector. */
  initialHubbleSubtracted: boolean;
  /** Strength of Hubble radial expansion when not subtracted. */
  hubbleStrength: number;
  /** Whether Velocity Probe tool is unlocked in this sector. */
  probeUnlocked: boolean;
  /** Milky Way position in normalized world space [-1, 1] x [-0.6, 0.6]. */
  milkyWay: Vec2;
  /** Optional subtle background vector pull (e.g., distant Shapley Supercluster). */
  ambientFlow?: Vec2;
  /** Gravitational attractors and repellers defining the peculiar velocity field. */
  nodes: GravityNode[];
  /** Glossary term IDs unlocked upon entering this sector. */
  unlocksConcepts: string[];
  /** Primary concept ID to pop up automatically when starting this sector (after tutorial on L1). */
  introConceptId?: string;
  /** Educational takeaway shown on Sector Complete screen. */
  completionFact: string;
}

export interface GlossaryEntry {
  id: string;
  term: string;
  shortTag: string;
  accent: 'gold' | 'cyan' | 'violet';
  summary: string;
  analogy: string;
  realWorld: string;
  unlockSector: number;
}

export interface Streamline {
  points: Vec2[];
  basin: BasinId;
  /** Average speed in km/s along this streamline. */
  avgSpeed: number;
  /** Weight for visual prominence (1 = core feather plume, 0.45 = outer filament). */
  prominence: number;
  phase: number;
}

export interface GalaxyParticle {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  basin: BasinId;
  age: number;
  maxAge: number;
  size: number;
  brightness: number;
}

export interface Stroke {
  id: number;
  points: Vec2[];
}

export interface ValidationResult {
  accuracy: number;
  coverage: number;
  precision: number;
  passed: boolean;
  strokeLength: number;
  /** Sampled true watershed divide points that were NOT covered by the player's boundary. */
  missedPoints: Vec2[];
  /** Per-stroke-point boolean indicating whether that segment lies close to the true divide. */
  matchedStrokeMask: boolean[][];
  hintMessage: string;
}

export interface ProbeReading {
  worldPos: Vec2;
  vx: number;
  vy: number;
  speedKmS: number;
  angleDeg: number;
  basin: BasinId;
  hubbleActive: boolean;
}

export interface TutorialStep {
  id: number;
  badge: string;
  title: string;
  body: string;
  actionHint: string;
  requiresStroke?: boolean;
  highlightElement?: string;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  lives: number;
  levelIndex: number;
  levelName: string;
  accuracy: number;
  targetAccuracy: number;
  tool: ToolMode;
  hubbleSubtracted: boolean;
  hubbleUnlocked: boolean;
  probeUnlocked: boolean;
  strokeCount: number;
  tutorialStep: number;
  tutorialActive: boolean;
  completedLevels: number[];
  muted: boolean;
  player: { x: number; y: number; tool: ToolMode };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  loadLevel(index: number): void;
  setTool(tool: ToolMode): void;
  toggleHubble(): void;
  validateMap(): ValidationResult;
  clearStrokes(): void;
  skipTutorial(): void;
  getDividePoints(): Vec2[];
  addStroke(points: Vec2[]): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
