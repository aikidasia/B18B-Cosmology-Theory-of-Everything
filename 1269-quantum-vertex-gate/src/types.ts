export type ParticleFamily = 'quark' | 'lepton' | 'boson' | 'higgs' | 'composite';

export type ColorCharge = 'red' | 'green' | 'blue' | 'antired' | 'none';

export type ParticleId =
  | 'u'
  | 'd'
  | 'c'
  | 's'
  | 't'
  | 'b'
  | 'e-'
  | 've'
  | 'mu-'
  | 'vmu'
  | 'tau-'
  | 'vtau'
  | 'g'
  | 'gamma'
  | 'W-'
  | 'Z0'
  | 'H0'
  // Antiparticles & Composites used in recipes
  | 've_bar'
  | 't_bar'
  | 'W+'
  | 'p+'
  | 'n0';

export interface ParticleDef {
  id: ParticleId;
  symbol: string;
  name: string;
  family: ParticleFamily;
  /** Electric charge in units of e/3 (e.g. +2/3 => 2, -1/3 => -1, -1 => -3, +1 => 3, 0 => 0) */
  chargeThirds: number;
  chargeLabel: string;
  leptonNumber: number; // +1 for lepton, -1 for antilepton, 0 otherwise
  hasColor: boolean;
  massLabel: string;
  spinLabel: string;
  /** Standard Model periodic table grid placement (row 0-3, col 0-4) if fundamental */
  tablePos?: { row: number; col: number };
  /** Plain-language K-12 explanation */
  summary: string;
  realWorld: string;
  /** Unlock stage (1-based) */
  unlockStage: number;
}

export interface ConveyorTile {
  uid: number;
  particleId: ParticleId;
  colorCharge: ColorCharge;
  /** Normalized progress along conveyor track [0..1] */
  progress: number;
  /** Screen position computed by renderer */
  x: number;
  y: number;
  /** Visual scale/pulse */
  scale: number;
  pulse: number;
  /** If true, this tile is currently being dragged by pointer */
  dragging: boolean;
}

export type SlotRole = 'quark' | 'nucleon' | 'lepton' | 'boson' | 'any' | 'decay_out';

export interface VertexSlotDef {
  id: string;
  label: string;
  role: SlotRole;
  /** Relative normalized position inside vertex chamber (-1..1) */
  rx: number;
  ry: number;
  /** Optional hint symbol shown dimly in Stage 1 tutorial */
  hintSymbol?: string;
}

export interface VertexSlotState {
  def: VertexSlotDef;
  tile: {
    particleId: ParticleId;
    colorCharge: ColorCharge;
  } | null;
  highlight: number; // 0..1 glow
  errorFlash: number; // 0..1 amber/coral flash
}

export type DiagramKind =
  | 'baryon_3q'
  | 'atom_em'
  | 'beta_decay'
  | 'weak_neutral'
  | 'higgs_coupling';

export interface VertexRecipe {
  id: string;
  title: string;
  subtitle: string;
  diagramKind: DiagramKind;
  /** Fixed incoming particle shown on left of decay diagrams (e.g. Neutron n0) */
  incomingFixed?: {
    particleId: ParticleId;
    label: string;
  };
  slots: VertexSlotDef[];
  /** Expected total electric charge in e/3 */
  targetChargeThirds: number;
  targetChargeLabel: string;
  /** Expected total lepton number */
  targetLeptonNumber: number;
  /** Whether quark slots must be R+G+B neutral (or color+anticolor) */
  requireColorNeutral: 'rgb' | 'pair' | 'none';
  /** Required mediator boson particleId */
  requiredBoson: ParticleId;
  /** Required multiset of non-boson particleIds (if strict) */
  requiredMatterIds: ParticleId[];
  /** Result badge shown on completion */
  resultSymbol: string;
  resultName: string;
  massGainU: number;
  scoreReward: number;
  detectorNote: string;
}

export interface WizardSlide {
  badge: string;
  title: string;
  body: string;
  formula?: string;
  realWorld?: string;
}

export interface StageDef {
  id: number;
  name: string;
  shortTitle: string;
  milestoneLabel: string;
  milestoneMassU: number;
  unlocks: ParticleId[];
  recipes: VertexRecipe[];
  /** Number of vertices to complete to clear the stage */
  targetCompletions: number;
  /** Conveyor speed in progress/sec */
  conveyorSpeed: number;
  /** Spawn interval in seconds */
  spawnInterval: number;
  /** Weighted pool of particles spawned on conveyor */
  spawnPool: { particleId: ParticleId; weight: number }[];
  introWizard: WizardSlide[];
  clearWizard: WizardSlide;
  isTutorial?: boolean;
}

export interface ConservationViolation {
  law: 'charge' | 'color' | 'lepton' | 'boson' | 'composition';
  headline: string;
  explanation: string;
  fixHint: string;
  badSlotIndices: number[];
}

export interface ConservationCheck {
  valid: boolean;
  chargeThirds: number;
  chargeOk: boolean;
  colorOk: boolean;
  leptonNumber: number;
  leptonOk: boolean;
  bosonOk: boolean;
  violation: ConservationViolation | null;
}

export interface CuratorLogEntry {
  id: number;
  stageId: number;
  resultSymbol: string;
  resultName: string;
  detectorNote: string;
  massGainU: number;
}

export interface SaveData {
  schemaVersion: number;
  highestStage: number;
  totalScore: number;
  totalMassU: number;
  unlockedParticles: ParticleId[];
  completedVertices: number;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'stage_clear' | 'gameover';
    score: number;
    lives: number;
    stage: number;
    stageProgress: number;
    stageTarget: number;
    massU: number;
    paused: boolean;
    conservationPause: boolean;
    gateDivert: boolean;
    wizardOpen: boolean;
    glossaryOpen: boolean;
    logOpen: boolean;
    activeRecipe: string;
    conveyorCount: number;
    filledSlots: number;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectStage(stageId: number): void;
  routeTileToSlot(tileUid: number, slotIndex?: number): boolean;
  clearSlots(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
