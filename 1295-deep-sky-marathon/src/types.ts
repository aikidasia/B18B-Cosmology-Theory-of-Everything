export type MessierType =
  | 'galaxy'
  | 'nebula'
  | 'open_cluster'
  | 'globular_cluster'
  | 'remnant';

export type SketchStyle =
  | 'spiral_grand'
  | 'spiral_tilted'
  | 'spiral_edge'
  | 'spiral_barred'
  | 'elliptical'
  | 'interacting_pair'
  | 'diffuse_orion'
  | 'diffuse_wisps'
  | 'trifid_lanes'
  | 'ring_nebula'
  | 'dumbbell_nebula'
  | 'crab_filaments'
  | 'owl_nebula'
  | 'globular_dense'
  | 'globular_loose'
  | 'open_pleiades'
  | 'open_rich'
  | 'open_sparse'
  | 'double_star';

export interface MessierObject {
  id: number;
  code: string; // e.g. "M31"
  name: string;
  constellation: string;
  constellationCode: string;
  ra: number; // hours 0..24
  dec: number; // degrees -90..+90
  mag: number;
  type: MessierType;
  sketchStyle: SketchStyle;
  sizeArcmin: number;
  marathonOrder: number;
  fact: string;
  eyepieceHint: string;
}

export interface SkyCoords {
  alt: number; // degrees -90..90
  az: number; // degrees 0..360 (0=N, 90=E, 180=S, 270=W)
  hourAngle: number; // hours -12..+12 (>0 means west of meridian / setting)
}

export type ObjectStatus = 'unlogged' | 'logged' | 'missed';

export type ConceptId =
  | 'coordinates'
  | 'horizon'
  | 'goto'
  | 'classification'
  | 'focus';

export interface ConceptInfo {
  id: ConceptId;
  title: string;
  badge: string;
  body: string;
  realWorldTip: string;
}

export interface TypeMetadata {
  id: MessierType;
  label: string;
  shortLabel: string;
  keyHint: string;
  summary: string;
  visualClue: string;
  color: string;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestLogged: number;
  grandAstronomerUnlocked: boolean;
  tutorialCompleted: boolean;
  seenConcepts: ConceptId[];
  muted: boolean;
}

export type ScreenState = 'title' | 'playing' | 'gameover';

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  lives: number;
  loggedCount: number;
  missedCount: number;
  totalObjects: number;
  remainingSeconds: number;
  nightProgress: number; // 0 (dusk) to 1 (dawn)
  lstHours: number;
  lockedId: number | null;
  tutorialStep: number; // 0..4, -1 when inactive
  focusValue: number; // 0..100 (50 is sharp)
  slewMode: 'fast' | 'fine';
  paused: boolean;
  player: {
    x: number;
    y: number;
    az: number;
    alt: number;
    ra: number;
    dec: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  slewToMessier?(id: number): void;
  classifyLocked?(type: MessierType): void;
  startMarathon?(skipTutorial?: boolean): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
