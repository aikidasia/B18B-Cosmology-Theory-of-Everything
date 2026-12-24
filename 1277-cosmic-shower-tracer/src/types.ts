export type ScreenMode = 'title' | 'playing' | 'gameover';

export type ConceptId =
  | 'air_shower'
  | 'timing_pips'
  | 'energy_calc'
  | 'noise_filter'
  | 'sensor_drift'
  | 'omg_particle';

export interface GalaxySource {
  id: string;
  name: string;
  shortName: string;
  /** Compass angle in radians where 0 = East, -PI/2 = North, PI/2 = South */
  angleRad: number;
  distanceMly: number;
  colorHex: string;
  colorNum: number;
  fact: string;
}

export type StationKind = 'idle' | 'signal' | 'noise' | 'drift';

export interface StationState {
  index: number;
  col: number;
  row: number;
  /** Normalized grid coordinates in [-1, 1] */
  nx: number;
  ny: number;
  kind: StationKind;
  /** Arrival offset in nanoseconds relative to earliest hit (0 ns) */
  timingNs: number;
  /** Signal strength 0..1 */
  intensity: number;
  /** Whether a noise station has been filtered out by the player */
  filtered: boolean;
  /** Whether a drifting station has been re-zeroed by the player */
  calibrated: boolean;
  /** Artificial clock drift error before calibration (ns) */
  driftOffsetNs: number;
}

export interface ShowerEvent {
  id: string;
  shiftNumber: number;
  eventInShift: number;
  eventsInShift: number;
  isOmgEvent: boolean;
  source: GalaxySource;
  /** True arrival angle in radians pointing FROM array center BACK to source galaxy */
  trueSourceAngleRad: number;
  /** Shower core in normalized [-0.45, 0.45] coordinates */
  coreNx: number;
  coreNy: number;
  /** True primary proton energy exponent log10(E / eV) in [18.0, 20.5] */
  trueEnergyLog: number;
  /** Computed observable clues */
  signalStationCount: number;
  cascadeSpreadKm: number;
  cherenkovIntensityPct: number;
  noiseCount: number;
  driftCount: number;
  stations: StationState[];
}

export interface ShiftConfig {
  shiftNumber: number;
  title: string;
  subtitle: string;
  eventsCount: number;
  noiseRange: [number, number];
  driftRange: [number, number];
  energyRange: [number, number];
  introConcept?: ConceptId;
  includesOmgFinale?: boolean;
}

export interface EventReport {
  eventId: string;
  sourceName: string;
  selectedSourceName: string;
  sourceMatched: boolean;
  angleErrorDeg: number;
  energyAccuracyPct: number;
  trueEnergyLog: number;
  guessedEnergyLog: number;
  noiseCleared: number;
  noiseTotal: number;
  driftCalibrated: number;
  driftTotal: number;
  pointsEarned: number;
  fact: string;
  isOmgEvent: boolean;
}

export interface SaveProfile {
  schemaVersion: number;
  highScore: number;
  totalSourcesTraced: number;
  highestShiftCleared: number;
  tutorialSeen: boolean;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  lives: number;
  shift: number;
  eventIndex: number;
  streak: number;
  aimAngleRad: number | null;
  selectedSourceId: string | null;
  energyLog: number;
  remainingNoise: number;
  remainingDrift: number;
  modalOpen: boolean;
  player: {
    shift: number;
    score: number;
    streak: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  dismissModal(): void;
  selectSource(sourceId: string): void;
  setEnergyLog(logVal: number): void;
  submitReconstruction(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
