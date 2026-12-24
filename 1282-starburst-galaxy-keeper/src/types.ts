export type ScreenState = 'title' | 'playing' | 'gameover' | 'victory';

export type SpectrumMode = 'visible' | 'infrared' | 'xray';

export type EraId = 'prologue' | 'tidal_graze' | 'peak_starburst' | 'equilibrium' | 'endless';

export type ConceptId =
  | 'gas_inflow'
  | 'stellar_nursery'
  | 'magnetic_sifter'
  | 'spectrum_view'
  | 'tidal_gravity'
  | 'starburst'
  | 'supernova_feedback'
  | 'bipolar_superwind'
  | 'quenching'
  | 'equilibrium';

export interface ConceptEntry {
  id: ConceptId;
  title: string;
  tag: string;
  summary: string;
  realWorld: string;
  tip: string;
  accent: string;
}

export interface PrologueStep {
  id: number;
  title: string;
  instructionDesktop: string;
  instructionTouch: string;
  highlightControl: 'inflow' | 'nursery' | 'sifter' | 'spectrum' | null;
  conceptToUnlock?: ConceptId;
}

export interface GasPocket {
  id: number;
  /** Normalized offset along the galaxy disk (-1 to +1) */
  diskX: number;
  /** Normalized vertical offset inside the disk (-1 to +1) */
  diskY: number;
  /** Gas mass contained (0..100) */
  amount: number;
  /** Maximum gas mass for visual sizing */
  maxAmount: number;
  /** Whether it's a dense high-pressure rogue pocket */
  rogue: boolean;
  /** Pulse phase in radians */
  phase: number;
}

export interface NurseryBurst {
  id: number;
  diskX: number;
  diskY: number;
  age: number;
  duration: number;
  intensity: number;
}

export interface TelemetryData {
  bandpassLabel: string;
  wavelength: string;
  observatoryRef: string;
  sfrSolarMassPerYr: number;
  coreTempMK: number;
  windVelocityKmS: number;
  gasReserveBillionM: number;
}

export interface SimState {
  screen: ScreenState;
  paused: boolean;
  simSpeed: 1 | 2;
  spectrum: SpectrumMode;
  era: EraId;
  /** Cosmic time in Millions of Years (0 .. 1000 Myr = 1.00 Gyr, then endless) */
  myr: number;
  targetMyr: number;
  /** Core simulation gauges (0..100) */
  gasInflow: number;
  gasPressure: number;
  starburstRate: number;
  supernovaFeedback: number;
  stability: number;
  /** Derived & progression stats */
  score: number;
  highScore: number;
  starsBornMillions: number;
  blowoutCount: number;
  siftedGasTotal: number;
  nurseriesTriggered: number;
  /** Active cosmic phenomena */
  tidalIntensity: number; // 0..1 when companion galaxy M81 grazes close
  tidalOrbitPhase: number; // 0..1 position of M81 along its flyby arc
  blowoutTimer: number; // >0 while a supernova blowout is erupting
  quenchedTimer: number; // >0 while galaxy is quenched after blowout
  nurseryCooldown: number; // seconds until Ignite Nursery button ready
  /** Magnetic sifter active state */
  sifterActive: boolean;
  sifterDiskX: number; // -1..1
  sifterDiskY: number; // -1..1
  /** Guided prologue progress (0..3 during prologue, 4 = complete) */
  prologueStep: number;
  prologueProgress: number; // 0..1 within current step
  /** Active educational popup concept (pauses sim while open) */
  activeConcept: ConceptId | null;
  unlockedConcepts: ConceptId[];
  /** Live interactive entities */
  gasPockets: GasPocket[];
  nurseryBursts: NurseryBurst[];
  /** Real-world astronomy telemetry */
  telemetry: TelemetryData;
  /** Status banner message */
  alertMessage: string;
  alertLevel: 'info' | 'warn' | 'danger';
  /** End reason for game over */
  endReason: string;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    myr: number;
    gasPressure: number;
    starburstRate: number;
    supernovaFeedback: number;
    stability: number;
    spectrum: SpectrumMode;
    prologueStep: number;
    paused: boolean;
    player: {
      gasInflow: number;
      sifterActive: boolean;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  restart(): void;
  setSpectrum(mode: SpectrumMode): void;
  setGasInflow(val: number): void;
  triggerNursery(): boolean;
  dismissConcept(): void;
  skipPrologue(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
