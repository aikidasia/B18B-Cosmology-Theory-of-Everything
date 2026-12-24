export type GameScreen = 'title' | 'playing' | 'gameover' | 'victory';

export interface ExplanationCard {
  id: string;
  tag: string;
  title: string;
  body: string;
  callout: string;
}

export interface GlossaryEntry {
  term: string;
  badge: string;
  definition: string;
}

export interface TutorialStep {
  id: string;
  label: string;
  desktopText: string;
  touchText: string;
}

export interface EpochConfig {
  index: number;
  code: string;
  name: string;
  timeStamp: string;
  cpUnlocked: boolean;
  targetProgress: number;
  turbulenceStrength: number;
  heatRate: number;
  targetBaryons: number;
  explanationId: string;
  victorySummary: string;
  isSandbox?: boolean;
}

export interface SimEventCallbacks {
  onAnnihilation: (intensity: number) => void;
  onBaryonBorn: (count: number, quality: 'perfect' | 'good') => void;
  onCpInject: (success: boolean, reason?: string) => void;
  onCoolant: (side: 'both' | 'matter' | 'antimatter') => void;
  onThermalWarning: (side: 'matter' | 'antimatter') => void;
  onTutorialAdvance: (stepIndex: number) => void;
  onEpochComplete: (epoch: EpochConfig) => void;
  onGameOver: (reason: string) => void;
}

export interface SaveData {
  schemaVersion: number;
  bestScore: number;
  highestEpoch: number;
  skipBriefings: boolean;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    epoch: number;
    epochName: string;
    baryonsSaved: number;
    photonsCreated: number;
    stability: number;
    beamAngle: number;
    matterTemp: number;
    antimatterTemp: number;
    ratioProgress: number;
    tutorialStep: number;
    paused: boolean;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startEpoch(index: number): void;
  triggerCpInject(): void;
  triggerCoolant(side?: 'both' | 'matter' | 'antimatter'): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
