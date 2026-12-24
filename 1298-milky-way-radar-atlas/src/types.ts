export type GameScreen = 'title' | 'playing' | 'complete';

export type ViewMode = 'dual' | 'topdown' | 'edgeon';

export type TargetView = 'topdown' | 'edgeon';

export type TargetTool = 'radar' | 'parallax' | 'radio21cm' | 'gamma';

export interface TargetNode {
  id: string;
  name: string;
  shortName: string;
  view: TargetView;
  /** Galactic X in light-years (Top-Down: +right, Edge-On: +right along disk) */
  xLy: number;
  /** Galactic Y in light-years (Top-Down: +down toward Sun at +26000; Edge-On: +down below plane, -up above plane) */
  yLy: number;
  /** Tolerance radius in light-years for accurate plotting */
  toleranceLy: number;
  missionIndex: number;
  tool: TargetTool;
  color: string;
  requiresDustClear?: boolean;
  hint: string;
  discoveredFact: string;
  glossaryIds: string[];
}

export interface MissionDef {
  index: number;
  code: string;
  title: string;
  subtitle: string;
  recommendedView: ViewMode;
  targetIds: string[];
  requiresTuner?: boolean;
  requiresOrbitTrace?: boolean;
  introWizard: WizardCard;
  completionNote: string;
}

export interface WizardCard {
  id: string;
  badge: string;
  title: string;
  body: string;
  realWorldNote: string;
  glossaryIds: string[];
  actionLabel: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  category: 'Structure' | 'Tool' | 'Physics' | 'Motion';
  plainDefinition: string;
  everydayAnalogy: string;
  realWorldTool: string;
}

export interface DustStormState {
  active: boolean;
  cleared: boolean;
  /** Current frequency in MHz (range 1380 - 1460, target 1420.4) */
  frequencyMHz: number;
  /** Target 21-cm neutral hydrogen frequency */
  targetFreqMHz: number;
  /** Current noise filter gain (0 - 100, target 68) */
  filterGain: number;
  targetGain: number;
  /** 0..1 signal clarity */
  lockQuality: number;
  /** Seconds held above lock threshold */
  lockHoldSec: number;
}

export interface OrbitState {
  enabled: boolean;
  playing: boolean;
  /** 0 to 230 million years */
  myr: number;
  /** Whether the player has traced at least one full galactic year */
  tracedFullOrbit: boolean;
  maxTracedMyr: number;
}

export interface SavedAtlasProgress {
  schemaVersion: number;
  highestMission: number;
  score: number;
  plottedIds: string[];
  dustCleared: boolean;
  orbitTraced: boolean;
}

export interface AtlasState {
  screen: GameScreen;
  score: number;
  lives: number;
  missionIndex: number;
  viewMode: ViewMode;
  plottedIds: string[];
  tutorialStep: number;
  tutorialActive: boolean;
  activeWizard: WizardCard | null;
  tunerOpen: boolean;
  glossaryOpen: boolean;
  highlightedTermId: string | null;
  dustStorm: DustStormState;
  orbit: OrbitState;
  radarAngle: number;
  time: number;
  muted: boolean;
  feedbackText: string;
  feedbackKind: 'info' | 'success' | 'warn';
  feedbackTimer: number;
  player: {
    x: number;
    y: number;
    missionsCompleted: number;
    targetsPlotted: number;
  };
}

export interface GameHandle {
  state: AtlasState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setViewMode(mode: ViewMode): void;
  plotTargetById(id: string): boolean;
  tuneRadio(freqMHz: number, gain: number): void;
  setOrbitMyr(myr: number): void;
  startMissionPlay(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
