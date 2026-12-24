export type StarTypeId = 'red_dwarf' | 'sun_like' | 'blue_giant';

export interface StarTypeSpec {
  id: StarTypeId;
  name: string;
  massSolar: number;
  radiusSolar: number;
  colorCore: string;
  colorGlow: string;
  colorRibbon: string;
  description: string;
}

export interface ObservatoryCase {
  id: string;
  index: number;
  title: string;
  galaxyName: string;
  trueMassMillionSolar: number;
  defaultStar: StarTypeId;
  defaultApproachRatio: number; // Rp / Rt_sun_ref
  briefing: string;
  solvedSummary: string;
  hint: string;
}

export type SimPhase =
  | 'ready'
  | 'approaching'
  | 'shredding'
  | 'flaring'
  | 'slingshot'
  | 'swallowed';

export type ConceptId =
  | 'tidal_radius'
  | 'unbound_bound'
  | 'self_intersection'
  | 't53_decay'
  | 'hills_limit';

export interface ConceptNote {
  id: ConceptId;
  title: string;
  body: string;
}

export interface GlossaryEntry {
  term: string;
  definition: string;
}

export interface DebrisParticle {
  id: number;
  /** Fraction along the star at disruption: -1 (innermost bound) to +1 (outermost unbound) */
  streamFrac: number;
  bound: boolean;
  /** Current position in world AU-like units relative to BH at (0,0) */
  x: number;
  y: number;
  /** Orbital parameters for smooth visual physics */
  angle: number;
  radius: number;
  angularSpeed: number;
  eccentricity: number;
  semiMajor: number;
  escapeAngle: number;
  escapeSpeed: number;
  fallbackMonths: number;
  /** Whether this bound parcel has returned and entered the accretion disk */
  inDisk: boolean;
  diskRadius: number;
  diskAngle: number;
  diskSpeed: number;
  heat: number; // 0..1 (0 = warm gold, 1 = electric cyan/white shock)
  size: number;
  alpha: number;
}

export interface LightCurvePoint {
  month: number;
  flux: number; // normalized flux (0..10+)
  observedFlux: number; // with slight telescope noise
}

export interface SaveData {
  schemaVersion: number;
  solvedCaseIds: string[];
  seenConcepts: ConceptId[];
  tutorialDone: boolean;
  currentCaseIndex: number;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    score: number;
    lives: number;
    phase: SimPhase;
    caseIndex: number;
    solvedCount: number;
    simMonths: number;
    flareActive: boolean;
    player: {
      starType: StarTypeId;
      approachRatio: number;
      estimatedMass: number;
      matchPercent: number;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  launchStar(): void;
  selectCase(index: number): void;
  setApproach(ratio: number): void;
  setStarType(id: StarTypeId): void;
  setMassEstimate(massMillionSolar: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
