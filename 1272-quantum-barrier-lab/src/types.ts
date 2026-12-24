export type ScreenState = 'title' | 'playing' | 'gameover' | 'victory';
export type LabMode = 'stellar' | 'microchip';

export type ConceptId =
  | 'heisenberg'
  | 'tunneling'
  | 'fusion'
  | 'thermal_surge'
  | 'microchip_stm';

export interface QuantumParams {
  /** Barrier thickness normalized 0.15 .. 1.0 */
  barrierThickness: number;
  /** Particle energy normalized 0.18 .. 0.90 (barrier height V0 = 1.0) */
  particleEnergy: number;
  /** Position confinement Δx normalized 0.18 .. 1.0 (smaller = tighter pin, wider Δp) */
  positionDeltaX: number;
}

export interface LabTelemetry {
  screen: ScreenState;
  mode: LabMode;
  score: number;
  containment: number; // 0 .. 100
  output: number; // 0 .. 100
  strain: number; // 0 .. 100
  tunnelProbability: number; // 0 .. 1
  momentumSpread: number; // Δp derived from Δx
  surgeActive: boolean;
  strayCount: number;
  autoPulse: boolean;
  microchipUnlocked: boolean;
  tunneledCount: number;
  packetsCollected: number;
  tutorialStep: number; // 0..3 active, -1 complete/skipped
  params: QuantumParams;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    mode: LabMode;
    containment: number;
    output: number;
    strain: number;
    tunnelProbability: number;
    surgeActive: boolean;
    strayCount: number;
    player: { x: number; y: number };
    params: QuantumParams;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  launchWave(): void;
  triggerThermalSurge(): void;
  setMode(mode: LabMode): void;
  setParams(partial: Partial<QuantumParams>): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
