export type ScreenState = 'title' | 'playing' | 'gameover';

export type SourceType = 'pop3' | 'dwarf' | 'quasar';

export type ToolId = SourceType | 'scanner';

export type TileTerrain = 'normal' | 'dense' | 'filament';

export interface TileData {
  col: number;
  row: number;
  terrain: TileTerrain;
  initialNeutralH: number; // 0.7 to 1.35
  neutralH: number; // 0.0 (transparent) to initialNeutralH (opaque fog)
  uvFlux: number; // instantaneous UV flux from nearby sources
  overlapCount: number; // how many bubbles cover this tile
  scanned: boolean;
  sourceId: number | null;
}

export interface LightSource {
  id: number;
  type: SourceType;
  col: number;
  row: number;
  age: number; // seconds since placement
  currentRadius: number; // in grid tiles
  targetRadius: number; // in grid tiles
  energyRate: number;
  uvPower: number;
  jetAngle: number; // used by Quasar Beacon
  mergedWith: number[]; // IDs of overlapping sources
}

export interface SourceSpec {
  id: SourceType;
  name: string;
  shortName: string;
  cost: number;
  targetRadius: number;
  expandSpeed: number; // tiles per second
  uvPower: number;
  energyRate: number;
  accentColor: string;
  tagline: string;
  unlockHint: string;
}

export interface SectorConfig {
  index: number;
  id: string;
  name: string;
  subtitle: string;
  cols: number;
  rows: number;
  startingEnergy: number;
  passiveEnergyRate: number;
  seed: number;
  denseCount: number;
  filamentCount: number;
  unlockAllAtStart: boolean;
  completionFact: string;
}

export interface TutorialStep {
  id: string;
  title: string;
  body: string;
  touchBody: string;
  actionHint: string;
}

export interface ConceptEntry {
  id: string;
  badge: string;
  title: string;
  plainLanguage: string;
  realSpaceFact: string;
}

export interface GlossaryEntry {
  term: string;
  shortTag: string;
  definition: string;
}

export interface ObservationEntry {
  id: string;
  title: string;
  instrument: string;
  epochLabel: string;
  summary: string;
  unlockHint: string;
}

export interface ScanReading {
  col: number;
  row: number;
  terrain: TileTerrain;
  neutralPercent: number;
  ionizedPercent: number;
  uvFluxDisplay: string;
  redshift: number;
  epochMyr: number;
  lymanTransmission: number; // 0..1
  hasSource: SourceType | null;
  inOverlap: boolean;
}

export interface FloatingFX {
  x: number; // grid col (float)
  y: number; // grid row (float)
  text: string;
  color: string;
  age: number;
  duration: number;
}

export interface SaveData {
  schemaVersion: number;
  completedSectors: number[];
  unlockedObservations: string[];
  seenConcepts: string[];
  tutorialCompleted: boolean;
  highScore: number;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    player: {
      sectorIndex: number;
      energy: number;
      selectedTool: ToolId;
      sourcesPlaced: number;
    };
    transparency: number;
    epochMyr: number;
    redshift: number;
    tutorialStep: number;
    tutorialActive: boolean;
    unlockedSources: SourceType[];
    sectorComplete: boolean;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(sectorIndex?: number): void;
  placeAt(col: number, row: number): boolean;
  selectTool(tool: ToolId): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
