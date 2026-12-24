export type ScreenState = 'title' | 'playing' | 'gameover';

export type ZoneType = 'SAFE_SPACE' | 'ISCO_ZONE' | 'ERGOSPHERE' | 'EVENT_HORIZON';

export type OrbitMode = 'corotating' | 'counterrotating';

export type ConceptId =
  | 'frame_dragging'
  | 'isco'
  | 'ergosphere'
  | 'penrose_process'
  | 'event_horizon';

export interface TelemetrySnapshot {
  zone: ZoneType;
  zoneLabel: string;
  energy: number;
  angularMomentum: number;
  spin: number;
  radiusRg: number;
  rHorizon: number;
  rErgosphere: number;
  rIscoPro: number;
  rIscoRetro: number;
  orbitMode: OrbitMode;
  hasBallast: boolean;
  canPenroseSplit: boolean;
  penroseBoosted: boolean;
  score: number;
  missionIndex: number;
  missionCount: number;
  missionTitle: string;
  missionDesc: string;
  missionProgressText: string;
  isCounterUnstable: boolean;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestEnergy: number;
  missionsCompleted: number;
  seenConcepts: ConceptId[];
  tutorialDone: boolean;
}

export interface GameEvents {
  'game:start': () => void;
  'game:telemetry': (snapshot: TelemetrySnapshot) => void;
  'game:concept': (conceptId: ConceptId) => void;
  'game:banner': (text: string, durationMs?: number) => void;
  'game:missionComplete': (missionIndex: number, title: string, nextTitle: string | null) => void;
  'game:horizonReset': () => void;
  'ui:launchOrbit': (mode: OrbitMode) => void;
  'ui:resetOrbit': () => void;
  'ui:setSpin': (spin: number) => void;
  'ui:triggerPenrose': () => void;
  'ui:modalOpen': (open: boolean) => void;
  'ui:toggleMute': () => void;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    zone: ZoneType;
    energy: number;
    spin: number;
    missionIndex: number;
    modalOpen: boolean;
    player: { x: number; y: number; vx: number; vy: number; r: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  launchOrbit(mode: OrbitMode): void;
  triggerPenrose(): boolean;
  dismissModal(): void;
  setSpin(spin: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
