import { BitKind, BitMetadata, SimPhase } from '../types';

export const BIT_METADATA: Record<BitKind, BitMetadata> = {
  amber: {
    kind: 'amber',
    name: 'Spin-Up Bit',
    symbol: '↑',
    colorHex: '#ffb703',
    colorNum: 0xffb703,
    textureKey: 'bit_amber',
  },
  magenta: {
    kind: 'magenta',
    name: 'Spin-Down Bit',
    symbol: '↓',
    colorHex: '#ff006e',
    colorNum: 0xff006e,
    textureKey: 'bit_magenta',
  },
  cyan: {
    kind: 'cyan',
    name: 'Phase-Plus Bit',
    symbol: '+',
    colorHex: '#00f0ff',
    colorNum: 0x00f0ff,
    textureKey: 'bit_cyan',
  },
  violet: {
    kind: 'violet',
    name: 'Phase-Minus Bit',
    symbol: '−',
    colorHex: '#a855f7',
    colorNum: 0xa855f7,
    textureKey: 'bit_violet',
  },
};

export const BIT_KINDS: BitKind[] = ['amber', 'magenta', 'cyan', 'violet'];

export interface TutorialStep {
  title: string;
  bodyDesktop: string;
  bodyTouch: string;
  highlight: 'grid' | 'curve' | 'photons';
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: '1. The 2D Holographic Horizon',
    bodyDesktop:
      'Watch glowing 3D quantum information bits fall into the black hole and imprint onto this 2D holographic grid. According to the Holographic Principle, every bit is encoded right on the boundary surface!',
    bodyTouch:
      'Watch glowing 3D quantum information bits fall into the black hole and imprint onto this 2D holographic grid. Every bit is encoded right on the boundary surface!',
    highlight: 'grid',
  },
  {
    title: '2. Tracking the Page Curve',
    bodyDesktop:
      'The glowing graph tracks Entanglement Entropy (S) over evaporation time. Classical physics predicted entropy rises forever (dashed line)—losing information. The quantum Page Curve peaks at Page Time, then falls back to zero!',
    bodyTouch:
      'The glowing graph tracks Entanglement Entropy (S) over time. Classical physics predicted entropy rises forever (dashed line). The quantum Page Curve peaks at Page Time, then falls back to zero!',
    highlight: 'curve',
  },
  {
    title: '3. Log & Link Hawking Photons',
    bodyDesktop:
      'In Early Evaporation, click random (?) Hawking photons to log rising entropy. After Page Time, late photons carry matching color/symbol correlations—click a photon and its matching grid bit before the shrinking horizon fades!',
    bodyTouch:
      'In Early Evaporation, tap random (?) Hawking photons to log rising entropy. After Page Time, late photons carry matching color/symbol correlations—tap a photon and its matching grid bit before the horizon shrinks!',
    highlight: 'photons',
  },
];

export interface PhasePopupContent {
  kicker: string;
  title: string;
  body: string;
  callout: string;
}

export const PHASE_POPUPS: Record<Exclude<SimPhase, 'early'>, PhasePopupContent> = {
  page_time: {
    kicker: 'Phase Transition • Page Time Reached',
    title: 'Entropy Peaks — Correlations Emerge!',
    body: 'Half of the black hole’s initial entropy has now radiated away. At this turning point—called Page Time—the black hole can no longer hide new entanglement inside. Newly emitted Hawking photons now carry subtle quantum correlations tied to earlier radiation!',
    callout:
      'New Objective: Select a glowing color-coded Hawking photon orbiting the rim, then select its matching imprinted bit (↑, ↓, +, or −) on the 2D grid to recover it and pull the Page Curve downward!',
  },
  late: {
    kicker: 'Final Stage • Late Evaporation',
    title: 'The Horizon Shrinks — Decode Faster!',
    body: 'As the black hole loses mass, its 2D Event Horizon boundary contracts inward and radiates Hawking photons faster. Every late photon you link with its matching imprinted bit recovers quantum information and drives Entanglement Entropy back toward zero.',
    callout:
      'Watch the glowing cyan Page Curve diverge from the classical dashed line! Recover at least 12 of 16 bits before evaporation reaches 100% to confirm information preservation.',
  },
};

export interface GlossaryEntry {
  term: string;
  definition: string;
}

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Event Horizon',
    definition:
      'The invisible boundary around a black hole where gravity becomes so strong that nothing—not even light—can escape directly. In our simulation, it is the shrinking glowing cyan ring.',
  },
  {
    term: 'Black Hole Information Paradox',
    definition:
      'A famous puzzle in physics: quantum mechanics says information about what fell into a black hole can never be truly erased, yet early calculations suggested Hawking radiation was completely random.',
  },
  {
    term: 'Hawking Radiation',
    definition:
      'Faint quantum particles (like photons) slowly emitted near a black hole’s event horizon, causing the black hole to lose energy and gradually evaporate over cosmic time.',
  },
  {
    term: 'Entanglement Entropy (S)',
    definition:
      'A measure of how much quantum information is shared (or hidden) between the escaping Hawking radiation and the remaining black hole interior.',
  },
  {
    term: 'Page Curve & Page Time',
    definition:
      'Physicist Don Page showed that if information is preserved, entanglement entropy rises during early evaporation, peaks at the halfway mark (Page Time), and then drops all the way back to zero as the black hole finishes evaporating.',
  },
  {
    term: 'Holographic Principle',
    definition:
      'The mind-bending idea that all the 3D information inside a region of space—including a black hole—can be completely encoded on its 2D outer boundary surface, just like a 2D hologram stores a 3D image.',
  },
  {
    term: 'Quantum Correlation',
    definition:
      'Subtle hidden links between particles emitted at different times. Individually, each late Hawking photon looks noisy, but together their correlations reconstruct every bit that fell in.',
  },
];
