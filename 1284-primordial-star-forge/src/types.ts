export type GameScreen = 'title' | 'playing' | 'gameover';

export type StarPhase = 'nebula' | 'collapsing' | 'star' | 'supernova';

export interface StarMetrics {
  metallicity: number;        // Z: 0.0000 to 0.0200
  hydrogenRatio: number;      // 0.60 to 0.85
  heliumRatio: number;        // derived: 1 - H - Z
  coolingEfficiency: number;  // 0 to 100 (%)
  cloudTempK: number;         // ~12 K to 340 K
  starMassSolar: number;      // ~0.7 to 220 M_sun
  surfaceTempK: number;       // ~4800 K to 48000 K
  lifespanMyr: number;        // ~2.1 Myr to 12000 Myr
  spectralClass: string;      // e.g. "Pop III O-Hypergiant", "G2V Sun-Like"
  populationLabel: string;    // "Population III", "Population II", "Population I"
  coreColorHex: number;       // 0x...
  glowColorHex: number;       // 0x...
  coreColorCss: string;       // "#..."
  seedingYieldZ: number;      // ΔZ gained upon supernova seeding
  rockyPlanetPotential: number; // 0 to 100 (%)
  ratioOptimalDelta: number;  // 0 = perfect, higher = less stable
}

export interface ExoplanetCandidate {
  name: string;
  orbitAu: number;
  tempC: number;
  type: 'Scorched Rock' | 'Temperate Rocky' | 'Frozen World' | 'Gas Giant';
  inHabitableZone: boolean;
  orbitRadiusNorm: number; // 0.32 to 0.92 of visual orbit radius
  angle: number;
  speed: number;
}

export interface HabitableScanResult {
  innerAu: number;
  outerAu: number;
  tempStabilityPct: number;
  rockyPlanetChancePct: number;
  verdict: string;
  isHabitable: boolean;
  planets: ExoplanetCandidate[];
}

export interface ShockwaveState {
  active: boolean;
  progress: number;       // 0 (edge) -> 1 (hits cloud)
  intensity: number;      // 0.5 to 1.0
  angle: number;          // incoming direction radians
  cooldown: number;       // seconds until next wave
  warningAnnounced: boolean;
}

export interface EpochConfig {
  id: number;
  code: string;
  name: string;
  ageLabel: string;
  maxMetallicityZ: number;
  targetMinZ: number;
  targetMaxMassSolar: number;
  requireScan: boolean;
  requireHabitable: boolean;
  objectiveSummary: string;
  wizardId: string;
}

export interface GlossaryEntry {
  id: string;
  term: string;
  shortTag: string;
  definition: string;
  analogy: string;
}

export interface WizardContent {
  id: string;
  badge: string;
  title: string;
  lead: string;
  bullets: string[];
  realWorldNote: string;
  ctaLabel: string;
}

export interface TutorialStep {
  id: string;
  stepNumber: number;
  title: string;
  instruction: string;
  highlightSelector?: string;
}

export interface SaveData {
  schemaVersion: number;
  highestEpoch: number;
  unlockedMaxZ: number;
  starsForged: number;
  habitableWorldsFound: number;
  bestScore: number;
  seenWizards: string[];
  tutorialCompleted: boolean;
}

export interface SimulationSnapshot {
  screen: GameScreen;
  phase: StarPhase;
  epochIndex: number;
  sandboxMode: boolean;
  score: number;
  starsForged: number;
  habitableWorldsFound: number;
  metallicity: number;
  unlockedMaxZ: number;
  hydrogenRatio: number;
  cloudStability: number;      // 0 to 100
  starAgeFraction: number;     // 0 to 1
  shockwave: ShockwaveState;
  metrics: StarMetrics;
  scanResult: HabitableScanResult | null;
  scanProgress: number;        // 0 to 1 while scanning
  scanning: boolean;
  tutorialStepIndex: number;   // -1 when inactive/done
  activeWizardId: string | null;
  shockwavesCountered: number;
  muted: boolean;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    player: {
      epoch: number;
      metallicity: number;
      hydrogenRatio: number;
      phase: StarPhase;
      cloudStability: number;
      starMassSolar: number;
    };
    epochIndex: number;
    starsForged: number;
    habitableWorldsFound: number;
    shockwaveActive: boolean;
    tutorialStep: number;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame?: () => void;
  ignite?: () => void;
  stabilize?: () => void;
  scan?: () => void;
  seed?: () => void;
  setMetallicity?: (z: number) => void;
  setHydrogenRatio?: (h: number) => void;
  dismissModal?: () => void;
  triggerShockwave?: () => void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
