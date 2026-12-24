export type MysteryId =
  | 'dark_matter'
  | 'dark_energy'
  | 'hubble_tension'
  | 'quantum_gravity'
  | 'consciousness';

export type FacilityId = 'collider' | 'xenon' | 'lisa' | 'telescope';

export type PolicyId = 'none' | 'peer_audit' | 'public_showcase' | 'symposium';

export type ScreenState = 'title' | 'playing' | 'gameover' | 'victory';

export interface MysteryDef {
  id: MysteryId;
  name: string;
  shortName: string;
  color: string;
  tagline: string;
  plainExplanation: string;
  realWorldNote: string;
  glossaryTerms: string[];
  synergies: { target: MysteryId; reason: string }[];
  /** Normalized position around the observatory ring (angle in radians) */
  angleRad: number;
}

export interface FacilityDef {
  id: FacilityId;
  name: string;
  shortName: string;
  spritePath: string;
  tierCosts: [number, number, number, number]; // Tier 0, 1, 2, 3 in $B
  baseRiskPct: number; // Chance of calibration delay
  breakthroughPct: number; // Chance of bonus breakthrough surge
  targets: { mystery: MysteryId; baseGain: number }[];
  plainDescription: string;
  peerReviewNote: string;
  glossaryTerms: string[];
}

export interface PolicyDef {
  id: PolicyId;
  name: string;
  shortName: string;
  cost: number;
  unlockCycle: number;
  summary: string;
  realWorldWorkflow: string;
}

export interface GlossaryEntry {
  key: string;
  term: string;
  plainDef: string;
  example: string;
}

export interface TutorialStep {
  title: string;
  text: string;
}

export interface ConceptBriefing {
  id: string;
  kicker: string;
  title: string;
  paragraphs: string[];
  realWorldTip: string;
}

export interface CycleReportEntry {
  kind: 'good' | 'warn' | 'synergy' | 'neutral';
  text: string;
}

export interface CycleSummary {
  cycleCompleted: number;
  yearStart: number;
  yearEnd: number;
  entries: CycleReportEntry[];
  trustDelta: number;
  newlySolved: MysteryId[];
  newSynergies: string[];
  hadShortfall: boolean;
  realWorldReflection: string;
}

export interface GameStateData {
  schemaVersion: number;
  screen: ScreenState;
  cycle: number; // 1..10
  maxCycles: number;
  startYear: number;
  publicTrust: number; // 0..100
  budgetTotal: number; // $B available this cycle
  allocations: Record<FacilityId, number>; // 0..3
  unfundedStreak: Record<FacilityId, number>;
  selectedPolicy: PolicyId;
  progress: Record<MysteryId, number>; // 0..100
  seenBriefings: string[];
  tutorialActive: boolean;
  tutorialStep: number;
  score: number;
  breakthroughCount: number;
  shortfallCount: number;
}

export interface LifetimeRecord {
  bestScore: number;
  victories: number;
  fastestCycles: number | null;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    cycle: number;
    publicTrust: number;
    solvedCount: number;
    budgetRemaining: number;
    tutorialActive: boolean;
    player: { role: string; trust: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  advanceCycleForTest?(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
