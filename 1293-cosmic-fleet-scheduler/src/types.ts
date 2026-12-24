export type ObservatoryId = 'rubin' | 'hubble' | 'jwst' | 'chandra' | 'roman' | 'lisa';

export type ObservatoryStatus = 'idle' | 'observing' | 'blinded' | 'repairing';

export type ScreenState = 'title' | 'playing' | 'gameover';

export type ScienceConceptId =
  | 'multi_messenger'
  | 'solar_flare'
  | 'symposium'
  | 'gravitational_waves';

export interface ObservatoryConfig {
  id: ObservatoryId;
  name: string;
  shortName: string;
  wavelengthLabel: string;
  signalShort: string;
  colorHex: string;
  colorInt: number;
  spriteKey: string;
  vulnerableToFlare: boolean;
  plainDescription: string;
  realWorldFact: string;
  hubAngleDeg: number;
}

export interface ObservatoryRuntime {
  id: ObservatoryId;
  status: ObservatoryStatus;
  activeAlertId: string | null;
  activeMysteryId: string | null;
  progress: number; // 0..1
  duration: number;
  repairProgress: number; // 0..1
  repairDuration: number;
}

export interface MysteryStepTemplate {
  observatory: ObservatoryId;
  alertTitle: string;
  clueText: string;
  hourCost: number;
  scanSeconds: number;
}

export interface MysteryTemplate {
  id: string;
  name: string;
  category: string;
  rewardHours: number;
  rewardScore: number;
  steps: MysteryStepTemplate[];
  discoverySummary: string;
}

export interface CosmicAlert {
  id: string;
  mysteryInstanceId: string;
  mysteryTemplateId: string;
  mysteryName: string;
  stepIndex: number;
  totalSteps: number;
  targetObservatory: ObservatoryId;
  alertTitle: string;
  clueText: string;
  hourCost: number;
  scanSeconds: number;
  timeRemaining: number;
  maxTime: number;
  isChainFollowUp: boolean;
  previousObservatory: ObservatoryId | null;
  assigned: boolean;
}

export interface ActiveMystery {
  instanceId: string;
  templateId: string;
  name: string;
  totalSteps: number;
  completedSteps: number;
  linkedObservatories: ObservatoryId[];
  rewardHours: number;
  rewardScore: number;
}

export interface ScienceConceptCard {
  id: ScienceConceptId;
  eyebrow: string;
  title: string;
  body: string;
  realWorld: string;
}

export interface TutorialState {
  active: boolean;
  step: number; // 1 = select alert, 2 = route to Rubin, 3 = complete chain link, 4 = done
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  highScore: number;
  hours: number;
  maxHours: number;
  mysteriesSolved: number;
  chainsCompleted: number;
  symposiumProgress: number; // 0..3
  symposiumActive: boolean;
  symposiumTimeLeft: number;
  rank: string;
  selectedAlertId: string | null;
  flareWarningTime: number;
  paused: boolean;
  tutorial: TutorialState;
  lives: number;
  player: {
    hours: number;
    score: number;
    mysteriesSolved: number;
  };
}

export interface SavedProfile {
  schemaVersion: number;
  highScore: number;
  bestMysteries: number;
  tutorialCompleted: boolean;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(skipTutorial?: boolean): void;
  selectAlert(alertId: string | null): void;
  routeSelectedTo(obsId: ObservatoryId): boolean;
  repairObservatory(obsId: ObservatoryId): boolean;
  dismissConcept(): void;
  triggerTestFlare(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
