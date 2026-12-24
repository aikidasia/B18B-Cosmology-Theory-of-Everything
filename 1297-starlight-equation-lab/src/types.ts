export type MissionId = 'wien' | 'stefan' | 'kepler' | 'doppler';

export interface GlossaryItem {
  term: string;
  definition: string;
}

export interface DataChipDef {
  id: string;
  label: string;
  valueText: string;
  numericValue: number;
  unit: string;
  isConstant?: boolean;
  /** Optional normalized (0..1) position on the interactive plot canvas */
  plotAnchor?: { x: number; y: number };
  plotHint: string;
}

export interface EquationSlotDef {
  id: string;
  symbol: string;
  placeholder: string;
  expectedChipId: string;
  wrongTip: string;
}

export type FormulaNode =
  | { kind: 'text'; text: string }
  | { kind: 'slot'; slotId: string }
  | { kind: 'power'; slotId: string; exponent: string }
  | { kind: 'fraction'; num: FormulaNode[]; den: FormulaNode[] };

export interface MissionDef {
  id: MissionId;
  index: number;
  shortTitle: string;
  lawName: string;
  accentColor: string;
  targetName: string;
  plotTitle: string;
  goalLabel: string;
  prompt: string;
  symbolicFormula: string;
  formulaLayout: FormulaNode[];
  slots: EquationSlotDef[];
  chips: DataChipDef[];
  resultValueText: string;
  resultMathSteps: string;
  resultInsight: string;
  stampName: string;
  stampPath: string;
  conceptEyebrow: string;
  conceptTitle: string;
  conceptBody: string;
  glossary: GlossaryItem[];
}

export interface SaveState {
  schemaVersion: number;
  completedMissions: MissionId[];
  seenConcepts: MissionId[];
  tutorialDone: boolean;
  currentMissionIndex: number;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  lives: number;
  player: {
    rank: string;
    stampsEarned: number;
    currentMission: MissionId;
  };
  missionIndex: number;
  completedMissions: MissionId[];
  filledSlots: Record<string, string | null>;
  conceptModalOpen: boolean;
  passportModalOpen: boolean;
  tutorialStep: number;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectMission(index: number): void;
  openPassport(): void;
  autoSolveCurrent(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
