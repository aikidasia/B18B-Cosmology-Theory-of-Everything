export type ElementSymbol = 'H' | 'C' | 'O' | 'N';

export interface AtomNode {
  x: number; // normalized [-1, 1]
  y: number; // normalized [-1, 1]
  el: ElementSymbol;
}

export interface BondEdge {
  a: number; // index into atoms
  b: number; // index into atoms
  order?: 1 | 2 | 3; // single, double, triple
  aromatic?: boolean;
}

export interface SpectralPeak {
  freq: number;      // GHz (within 80..360 GHz millimeter-wave band)
  intensity: number; // 0.15 .. 1.0
  label: string;     // e.g. "J=1→0"
}

export interface MoleculeDef {
  id: string;
  name: string;
  formula: string;
  tier: 1 | 2 | 3;
  tierLabel: string;
  category: string;
  diskColor: string;
  diskColorHex: number;
  peaks: SpectralPeak[];
  atoms: AtomNode[];
  bonds: BondEdge[];
  isBuckyball?: boolean;
  plainSummary: string;
  realWorldLink: string;
  hintClue: string;
  terms: string[];
}

export interface GlossaryTerm {
  id: string;
  term: string;
  pronunciation?: string;
  shortDef: string;
  example: string;
}

export interface TutorialStep {
  title: string;
  badge: string;
  body: string;
  highlightTarget?: 'spectrum' | 'candidates' | 'disk' | 'none';
}

export interface ConceptPopup {
  id: string;
  badge: string;
  title: string;
  body: string;
  realWorldFact: string;
  terms: string[];
}

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface SaveData {
  schemaVersion: number;
  catalogedIds: string[];
  seenConcepts: string[];
  tutorialDone: boolean;
  muted: boolean;
  score: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  catalogedCount: number;
  totalMolecules: number;
  seedingPercent: number;
  currentTier: number;
  currentMoleculeId: string | null;
  selectedCandidateId: string | null;
  tutorialActive: boolean;
  player: {
    rank: string;
    catalogedCount: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectCandidate(id: string): void;
  submitMatch(): boolean;
  triggerHint(): void;
  skipTutorial(): void;
  dismissPopup(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
