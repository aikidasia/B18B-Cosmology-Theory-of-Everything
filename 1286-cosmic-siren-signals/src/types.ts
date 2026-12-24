export type ScreenState = 'title' | 'playing' | 'gameover';

export type MissionPhase = 'align_wave' | 'calibrate_redshift' | 'kilonova_burst';

export interface CosmicEvent {
  id: string;
  code: string;
  title: string;
  hostGalaxy: string;
  constellation: string;
  dateLabel: string;
  /** True luminosity distance in Megaparsecs (Mpc) */
  distanceMpc: number;
  /** True cosmological redshift z */
  redshiftZ: number;
  /** Gravitational-wave chirp relative amplitude (0.28..1.0) */
  chirpAmplitude: number;
  /** Expected Fermi gamma-ray arrival delay after merger in seconds (e.g. 1.7s) */
  gammaDelaySec: number;
  /** Normalized target X position on oscilloscope (0.58..0.72) */
  targetTimeNorm: number;
  /** Normalized target amplitude gain (0.25..0.95) */
  targetAmpNorm: number;
  /** Whether vertical amplitude tuning is required on this event */
  requiresAmplitudeMatch: boolean;
  /** Seismic background noise level (0..0.35) */
  noiseLevel: number;
  /** Concept ID to pop up automatically when starting this event (optional) */
  introConceptId?: string;
  /** Short flavor note shown on Kilonova confirmation */
  scienceNote: string;
  /** Sky coordinates normalized (0..1) inside top sky viewport */
  skyPos: { x: number; y: number };
}

export interface ConceptCard {
  id: string;
  tag: string;
  title: string;
  body: string;
  analogy: string;
}

export interface EventMeasurement {
  eventId: string;
  code: string;
  distanceMpc: number;
  redshiftZ: number;
  velocityKmS: number;
  h0Measured: number;
  waveAccuracy: number;
  redshiftAccuracy: number;
  combinedAccuracy: number;
  pointsEarned: number;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  completedEvents: string[];
  seenConcepts: string[];
}

export interface GamePublicState {
  screen: ScreenState;
  score: number;
  highScore: number;
  lives: number;
  level: number;
  totalLevels: number;
  eventCode: string;
  phase: MissionPhase;
  coherence: number;
  h0Estimate: number | null;
  eventsCompleted: number;
  isRewinding: boolean;
  player: {
    dragX: number;
    dragY: number;
    redshiftSlider: number;
  };
}

export interface GameHandle {
  state: GamePublicState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startNewRun(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
