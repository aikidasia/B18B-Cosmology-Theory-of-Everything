export type BitKind = 'amber' | 'magenta' | 'cyan' | 'violet';

export type SimPhase = 'early' | 'page_time' | 'late';

export type ScreenMode = 'title' | 'playing' | 'gameover';

export interface BitMetadata {
  kind: BitKind;
  name: string;
  symbol: string;
  colorHex: string;
  colorNum: number;
  textureKey: string;
}

export interface GridTile {
  id: number;
  row: number;
  col: number;
  /** Distance from grid center in tile units */
  distFromCenter: number;
  active: boolean;
  bitKind: BitKind | null;
  bitId: number | null;
  imprintedAt: number;
  recovered: boolean;
  recoveredAt: number;
  pulseEnergy: number;
  warningPulse: number;
}

export interface FallingBit {
  id: number;
  kind: BitKind;
  targetTileId: number;
  startX: number;
  startY: number;
  progress: number; // 0..1
  duration: number;
}

export interface HawkingPhoton {
  id: number;
  correlated: boolean;
  bitKind: BitKind | null;
  /** Angle around the horizon center (radians) */
  angle: number;
  /** Radial distance normalized to gridHalfSize (1.05 .. 1.68) */
  orbitNorm: number;
  angularSpeed: number;
  radialSpeed: number;
  age: number;
  maxAge: number;
  logged: boolean;
  /** Screen coordinates updated during render for accurate hit testing */
  screenX: number;
  screenY: number;
}

export interface PulseRipple {
  x: number;
  y: number;
  colorNum: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export interface EnergyBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  colorNum: number;
  life: number;
  maxLife: number;
}

export interface FloatingCallout {
  x: number;
  y: number;
  text: string;
  colorHex: string;
  life: number;
  maxLife: number;
}

export interface PageCurveSample {
  t: number;
  classicalS: number;
  playerS: number;
  idealS: number;
}

export interface SimSnapshot {
  screen: ScreenMode;
  phase: SimPhase;
  evaporationT: number; // 0..1
  horizonRadiusNorm: number; // 1.0 down to 0.45
  totalBits: number;
  bitsImprinted: number;
  bitsRecovered: number;
  earlyPhotonsLogged: number;
  score: number;
  streak: number;
  attempts: number;
  hits: number;
  accuracy: number;
  currentEntropy: number;
  classicalEntropy: number;
  selectedPhotonId: number | null;
  selectedTileId: number | null;
  victory: boolean;
  paused: boolean;
}

export interface GameHandle {
  state: {
    screen: ScreenMode;
    score: number;
    lives: number;
    phase: SimPhase;
    evaporationT: number;
    bitsRecovered: number;
    totalBits: number;
    accuracy: number;
    currentEntropy: number;
    paused: boolean;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startSimulation(): void;
  restart(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
