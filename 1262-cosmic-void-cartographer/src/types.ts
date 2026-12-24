export type ToolMode = 'spectrograph' | 'filament' | 'void' | 'pan';

export type ScreenMode = 'title' | 'playing' | 'gameover';

export interface GalaxyNode {
  id: string;
  name: string;
  x: number; // Mly relative to sector center (-420 to +420)
  y: number; // Mly relative to sector center (-420 to +420)
  zMly: number; // Distance in Million Light-Years
  redshift: number; // z = H0 * d / c (~ z = dMly / 14000)
  velocityKms: number; // v = c * z
  massClass: 'cluster' | 'galaxy' | 'dwarf';
  isAnchor: boolean;
  spectrumType: 'spiral' | 'elliptical' | 'quasar';
  scanned: boolean;
  brightness: number; // 0.4 - 1.2
  hueShift: number; // slight violet/cyan variation
}

export interface TargetFilament {
  id: string;
  name: string;
  nodeA: string;
  nodeB: string;
  sliceCenterMly: number;
  traced: boolean;
  points: number;
}

export interface TargetVoid {
  id: string;
  name: string;
  x: number;
  y: number;
  zMly: number;
  radiusMly: number;
  targetUnderdensity: number; // e.g., 85 means >= 85% emptier than cosmic average
  mapped: boolean;
  mappedRadiusMly?: number;
  points: number;
  funFact: string;
}

export interface PlacedVoidProbe {
  id: string;
  x: number;
  y: number;
  zMly: number;
  radiusMly: number;
  underdensityPct: number;
  matchedVoidId: string | null;
  name: string;
}

export interface SectorDefinition {
  id: string;
  index: number;
  shortTitle: string;
  title: string;
  subtitle: string;
  minMly: number;
  maxMly: number;
  defaultSliceMly: number;
  sliceThicknessMly: number;
  introWizardId: string;
  completionTakeaway: string;
  completionFact: string;
  spectrographGoal: number;
  hasDarkEnergyToggle?: boolean;
  galaxies: GalaxyNode[];
  targetFilaments: TargetFilament[];
  targetVoids: TargetVoid[];
}

export type DiagramKind =
  | 'radar'
  | 'redshift'
  | 'filament'
  | 'void'
  | 'wall'
  | 'dark_energy';

export interface WizardPage {
  heading: string;
  body: string;
  analogy: string;
  diagram: DiagramKind;
}

export interface ConceptWizard {
  id: string;
  badge: string;
  pages: WizardPage[];
}

export interface GlossaryTerm {
  term: string;
  definition: string;
  analogy: string;
}

export interface SavedProgress {
  schemaVersion: number;
  points: number;
  unlockedSectorIndex: number;
  seenWizards: string[];
  tutorialComplete: boolean;
  completedSectors: string[];
}

export interface GameHandle {
  state: {
    screen: ScreenMode;
    score: number;
    lives: number;
    sectorIndex: number;
    sectorId: string;
    sliceMly: number;
    tool: ToolMode;
    progressPct: number;
    rank: string;
    tutorialStep: number;
    wizardOpen: boolean;
    player: { x: number; y: number; zMly: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startSurvey(): void;
  selectTool(tool: ToolMode): void;
  setSliceMly(mly: number): void;
  selectSector(index: number): void;
  dismissWizard(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
