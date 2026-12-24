export type ScreenState = 'title' | 'playing' | 'sandbox';
export type ToolMode = 'seat' | 'ruler' | 'add_galaxy';
export type MascotExpression = 'welcome' | 'eureka' | 'proud';

export interface GalaxyNode {
  id: string;
  name: string;
  shortName: string;
  spriteKey: string;
  colorHex: string;
  colorInt: number;
  /** Comoving grid coordinates (in comoving Mly / 100 units, i.e., 1 unit = 100 Mly at a=1) */
  u: number;
  v: number;
  isCore: boolean;
  visited: boolean;
  rotationSpeed: number;
}

export interface MeasurementRecord {
  id: number;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  observerSeatId: string;
  observerColorHex: string;
  scaleAtMeasure: number;
  /** Physical distance in Millions of Light-Years (Mly) */
  distanceMly: number;
  /** Physical distance in Megaparsecs (Mpc) */
  distanceMpc: number;
  /** Recession speed in km/s */
  speedKmS: number;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  plain: string;
  analogy: string;
}

export interface MascotCardContent {
  id: string;
  stepBadge: string;
  title: string;
  text: string;
  goal: string;
  expression: MascotExpression;
  terms: string[];
  actionLabel: string;
}

export interface PersistedProgress {
  schemaVersion: number;
  masterUnlocked: boolean;
  bestMeasurements: number;
  visitedCoreIds: string[];
  muted: boolean;
}

export interface GameSnapshot {
  screen: ScreenState;
  scaleFactor: number;
  hubbleRate: number;
  isExpanding: boolean;
  showArrows: boolean;
  toolMode: ToolMode;
  observerSeatId: string;
  rulerFirstId: string | null;
  galaxies: GalaxyNode[];
  measurements: MeasurementRecord[];
  visitedCoreCount: number;
  totalCoreCount: number;
  masterUnlocked: boolean;
  sandboxActive: boolean;
  tutorialStep: number;
}

export interface GameHandle {
  state: {
    screen: string;
    score: number;
    lives: number;
    player: { x: number; y: number; seat: string };
    scaleFactor: number;
    hubbleRate: number;
    visitedSeats: number;
    measurements: number;
    masterUnlocked: boolean;
    sandboxActive: boolean;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectSeat(galaxyId: string): void;
  setTool(mode: ToolMode): void;
  measurePair(idA: string, idB: string): void;
  setScale(a: number): void;
  startMission(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
