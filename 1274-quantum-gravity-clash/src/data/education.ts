import type { ConceptEntry, ConceptId, TutorialStep } from '../types';

export const CONCEPTS: Record<ConceptId, ConceptEntry> = {
  smooth_vs_quantum: {
    id: 'smooth_vs_quantum',
    tag: 'CORE MYSTERY',
    term: 'General Relativity vs. Quantum Mechanics',
    title: 'Smooth Fabric vs. Jittery Packets',
    plainDefinition:
      'General Relativity treats space and time like a silky-smooth stretchy trampoline bent by gravity. Quantum Mechanics treats tiny particles like jittery, leaping packets of probability. Inside a black hole core, both rules collide and produce impossible infinities!',
    realWorldConnection:
      'GPS satellites already use General Relativity for time precision and Quantum Mechanics for atomic clocks—scientists are searching for one unified "Theory of Everything" that connects both.',
  },
  spin_networks: {
    id: 'spin_networks',
    tag: 'THEORY 1 · LQG',
    term: 'Loop Quantum Gravity & Spin Networks',
    title: 'Pixels of Spacetime',
    plainDefinition:
      'Loop Quantum Gravity (LQG) suggests space is not infinitely smooth—zoom in far enough and it is made of tiny indivisible building blocks connected in a geometric web called a Spin Network. Because space has a minimum pixel size, gravity can never crush down to an infinite point!',
    realWorldConnection:
      'Astrophysicists study gamma-ray bursts from distant galaxies using space telescopes to check if ultra-high-energy light travels slightly differently across "pixelated" spacetime.',
  },
  vibrating_strings: {
    id: 'vibrating_strings',
    tag: 'THEORY 2 · STRING THEORY',
    term: 'String Theory (1D Vibrating Strings)',
    title: 'Cosmic Musical Harmonics',
    plainDefinition:
      'String Theory replaces zero-size point particles with unimaginably tiny vibrating 1D loops of energy—like microscopic guitar strings. Different vibration frequencies (harmonics) create different particles, including the graviton, smoothing out violent black-hole infinities.',
    realWorldConnection:
      'Physicists at particle colliders like CERN\'s Large Hadron Collider search for tiny signatures of extra dimensions and partner particles predicted by string models.',
  },
  probability_waves: {
    id: 'probability_waves',
    tag: 'QUANTUM HAZARD',
    term: 'Quantum Probability Waves',
    title: 'Rolling Quantum Tides',
    plainDefinition:
      'At subatomic scales, particles act like spreading ripples of probability—describing where something is likely to be found. Strong probability tides can scramble unshielded quantum links! Jump over them or complete a Spin Network cluster to shield your nodes.',
    realWorldConnection:
      'Quantum engineers use error-correcting lattices in real quantum computers to protect delicate qubits from environmental wave noise—just like your Spin-Foam Shields!',
  },
  planck_length: {
    id: 'planck_length',
    tag: 'EXTREME SCALE',
    term: 'Planck Length (1.6 × 10⁻³⁵ m)',
    title: 'Entering the Quantum Foam',
    plainDefinition:
      'You have zoomed down to the Planck Length: 0.000000000000000000000000000000000016 meters! That is trillions of trillions of times smaller than a proton. Here, smooth spacetime boils into glowing geometric "quantum foam."',
    realWorldConnection:
      'Calculating the Planck Length combines three universal constants: the speed of light (c), Newton\'s gravity constant (G), and Planck\'s quantum constant (ħ).',
  },
  real_world_experiments: {
    id: 'real_world_experiments',
    tag: 'REAL-WORLD LABS',
    term: 'Testing Quantum Gravity',
    title: 'How Scientists Test Black Hole Physics',
    plainDefinition:
      'We cannot fly a spaceship into a black hole core, so scientists test candidate theories using clever Earth-sized tools: laser interferometers that hear black hole mergers, global radio telescopes that photograph event horizons, and supercomputer simulations.',
    realWorldConnection:
      'LIGO detects ripples in spacetime smaller than 1/10,000th of a proton\'s width, while the Event Horizon Telescope links radio dishes across Earth to image black hole shadows.',
  },
};

export const GLOSSARY_ORDER: ConceptId[] = [
  'smooth_vs_quantum',
  'planck_length',
  'spin_networks',
  'vibrating_strings',
  'probability_waves',
  'real_world_experiments',
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'move',
    desktopText: 'Move right with A/D or Arrow keys and press Space to jump across the spacetime grid.',
    touchText: 'Hold ◀ / ▶ to move right and tap JUMP to leap across the spacetime grid.',
  },
  {
    id: 'lqg',
    desktopText: 'Mode 1 (LQG) is active! Approach a cyan Spin Node and press E (or click it) to connect spacetime pixels.',
    touchText: 'LQG mode is active! Move near a cyan Spin Node and tap LINK (or tap the node) to connect pixels.',
  },
  {
    id: 'string',
    desktopText: 'Press 2 to switch to String Theory! Approach the amber Infinity Rift and press E (or click) to tune its 1D string harmonic.',
    touchText: 'Tap LQG⇄STR to switch to String Theory! Approach the amber Infinity Rift and tap TUNE (or tap it).',
  },
  {
    id: 'core',
    desktopText: 'Great work! Collect floating Golden Equations to unlock higher harmonics, dodge purple Probability Waves, and tame the Planck Core ahead!',
    touchText: 'Awesome! Collect Golden Equations to unlock harmonics, jump over Probability Waves, and tame the Planck Core ahead!',
  },
];

export interface ZoneInfo {
  index: number;
  startX: number;
  name: string;
  scaleLabel: string;
}

export const ZONES: ZoneInfo[] = [
  { index: 0, startX: 0, name: 'EVENT HORIZON RIM', scaleLabel: '10⁴ m' },
  { index: 1, startX: 1100, name: 'CURVATURE WELL', scaleLabel: '10⁻¹⁵ m' },
  { index: 2, startX: 2250, name: 'HARMONIC FRONTIER', scaleLabel: '10⁻²⁸ m' },
  { index: 3, startX: 3350, name: 'PLANCK FOAM CORE', scaleLabel: '1.6×10⁻³⁵ m' },
];
