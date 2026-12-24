export type UniverseAge = 'infinite' | 'finite';
export type CosmicExpansion = 'static' | 'expanding';

export type SkyStateId =
  | 'infinite_static'
  | 'finite_static'
  | 'infinite_expanding'
  | 'finite_expanding';

export interface SkyVisualParams {
  zenithColor: number;
  midColor: number;
  horizonColor: number;
  blindingShellAlpha: number;
  milkyWayAlpha: number;
  afterglowAlpha: number;
  afterglowColor: number;
  starBrightness: number;
  starWarmth: number; // 0 = blue-white crisp, 0.5 = blazing gold, 1 = deep redshifted amber-red
  starCountFactor: number;
  horizonRimAlpha: number;
  horizonRimColor: number;
  windowGlowAlpha: number;
  shootingStarsActive: boolean;
}

export interface SkyStateInfo {
  id: SkyStateId;
  age: UniverseAge;
  expansion: CosmicExpansion;
  badgeName: string;
  badgeDotColor: string;
  solved: boolean;
  lightPercent: number;
  lightLabel: string;
  lightFillGradient: string;
  lightDesc: string;
  redshiftLabel: string;
  redshiftDesc: string;
  waveFrequency: number; // higher = shorter visible wave, lower = stretched microwave
  waveColor: string;
  ageCaption: string;
  expansionCaption: string;
  sightlineMessage: string;
  modalEyebrow: string;
  modalTitle: string;
  modalBody: string;
  vocabTerm: string;
  vocabDef: string;
  visual: SkyVisualParams;
}

export interface TourStep {
  id: string;
  targetSelector: string | null; // null = spotlight upper sky-dome
  title: string;
  body: string;
  nextLabel: string;
  advanceOnEvent?: 'age-changed' | 'expansion-changed';
}

export interface PersistedProgress {
  discovered: SkyStateId[];
  tourCompleted: boolean;
}

export interface GamePublicState {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  lives: number;
  player: { x: number; y: number };
  age: UniverseAge;
  expansion: CosmicExpansion;
  skyState: SkyStateId;
  paradoxSolved: boolean;
  discoveredCount: number;
  tourActive: boolean;
  tourStep: number;
  muted: boolean;
}

export interface GameHandle {
  state: GamePublicState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setAge(age: UniverseAge): void;
  setExpansion(expansion: CosmicExpansion): void;
  startExperience(): void;
  startTour(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
