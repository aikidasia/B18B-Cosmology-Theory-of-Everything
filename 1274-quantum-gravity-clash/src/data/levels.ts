import type { EquationDef, PlatformDef, SpinNodeDef, StringRiftDef, WispDef } from '../types';

export const WORLD_WIDTH = 4480;
export const WORLD_HEIGHT = 760;
export const GROUND_Y = 640;

export const PLATFORMS: PlatformDef[] = [
  // Main continuous lower floor bridges across all 4 zones with small exciting gaps
  { x: 0, y: GROUND_Y, width: 980, zone: 0 },
  { x: 1060, y: GROUND_Y, width: 1060, zone: 1 },
  { x: 2200, y: GROUND_Y, width: 1040, zone: 2 },
  { x: 3320, y: GROUND_Y, width: 1160, zone: 3 },

  // Elevated spacetime bridges for vertical exploration, equation pickups, and dodging probability waves
  // Zone 0: Event Horizon Rim (Tutorial)
  { x: 360, y: 500, width: 240, zone: 0 },
  { x: 740, y: 450, width: 250, zone: 0 },

  // Zone 1: Curvature Well (Spin Networks & Equations)
  { x: 1180, y: 495, width: 260, zone: 1 },
  { x: 1520, y: 390, width: 270, zone: 1 },
  { x: 1870, y: 485, width: 250, zone: 1 },

  // Zone 2: Harmonic Frontier (String Theory Harmonics & Probability Waves)
  { x: 2340, y: 490, width: 260, zone: 2 },
  { x: 2680, y: 380, width: 280, zone: 2 },
  { x: 3020, y: 480, width: 250, zone: 2 },

  // Zone 3: Planck Core (Singularity Finale Arena)
  { x: 3440, y: 490, width: 240, zone: 3 },
  { x: 3760, y: 390, width: 260, zone: 3 },
  { x: 4080, y: 490, width: 240, zone: 3 },
];

// Loop Quantum Gravity: Spin Network node clusters (link nodes in each cluster to form shielded lattices!)
export const SPIN_NODES: SpinNodeDef[] = [
  // Cluster A (Tutorial Zone 0)
  { id: 'n_a1', clusterId: 'cluster_a', x: 440, y: 435 },
  { id: 'n_a2', clusterId: 'cluster_a', x: 560, y: 435 },

  // Cluster B (Zone 1 — triangle lattice)
  { id: 'n_b1', clusterId: 'cluster_b', x: 1240, y: 430 },
  { id: 'n_b2', clusterId: 'cluster_b', x: 1380, y: 430 },
  { id: 'n_b3', clusterId: 'cluster_b', x: 1310, y: 575 },

  // Cluster C (Zone 1->2 transition)
  { id: 'n_c1', clusterId: 'cluster_c', x: 1930, y: 420 },
  { id: 'n_c2', clusterId: 'cluster_c', x: 2060, y: 420 },
  { id: 'n_c3', clusterId: 'cluster_c', x: 1995, y: 575 },

  // Cluster D (Zone 2 — shielded quantum bridge)
  { id: 'n_d1', clusterId: 'cluster_d', x: 2740, y: 315 },
  { id: 'n_d2', clusterId: 'cluster_d', x: 2890, y: 315 },
  { id: 'n_d3', clusterId: 'cluster_d', x: 2815, y: 575 },

  // Cluster E (Zone 3 — Planck Core Stabilizer Ring!)
  { id: 'n_core_1', clusterId: 'cluster_core', x: 3560, y: 425 },
  { id: 'n_core_2', clusterId: 'cluster_core', x: 3890, y: 325 },
  { id: 'n_core_3', clusterId: 'cluster_core', x: 4200, y: 425 },
];

// String Theory: Vibrating 1D String Infinity Rifts to tune
export const STRING_RIFTS: StringRiftDef[] = [
  { id: 'r_tut', x: 850, y: 380, targetHarmonic: 1, label: '1st Harmonic Rift' },
  { id: 'r_z1', x: 1650, y: 320, targetHarmonic: 2, label: '2nd Harmonic Rift' },
  { id: 'r_z2a', x: 2470, y: 420, targetHarmonic: 2, label: 'Curvature String' },
  { id: 'r_z2b', x: 3140, y: 410, targetHarmonic: 3, label: '3rd Harmonic Rift' },
  { id: 'r_core', x: 3890, y: 530, targetHarmonic: 3, label: 'Core Graviton String' },
];

// Floating Quantum Equations (unlocking harmonic tiers & real-world physics tools)
export const EQUATIONS: EquationDef[] = [
  {
    id: 'eq_planck',
    x: 480,
    y: 575,
    formula: 'ℓₚ = √(ħG/c³)',
    unlockTitle: 'Planck Scale Caliper',
    workflowName: 'Dimensional Analysis',
    insight: 'Combines gravity (G), relativity (c), and quantum mechanics (ħ) to define the smallest meaningful length.',
  },
  {
    id: 'eq_einstein',
    x: 1290,
    y: 345,
    formula: 'Gμν = 8πTμν',
    unlockTitle: '2nd String Harmonic Unlocked',
    workflowName: 'Event Horizon Telescope Imaging',
    insight: 'Einstein\'s Field Equation describes how matter and energy curve smooth spacetime.',
  },
  {
    id: 'eq_schrodinger',
    x: 1655,
    y: 565,
    formula: 'iħ ∂ψ/∂t = Ĥψ',
    unlockTitle: 'LQG Spin-Foam Shield+',
    workflowName: 'Quantum Wavefunction Modeling',
    insight: 'Schrödinger\'s Equation predicts how quantum probability waves ripple and evolve over time.',
  },
  {
    id: 'eq_ligo',
    x: 2465,
    y: 565,
    formula: 'h = ΔL / L',
    unlockTitle: 'Wave Early-Warning Radar',
    workflowName: 'LIGO Laser Interferometry',
    insight: 'Measures tiny spacetime ripples from colliding black holes using 4-kilometer laser arms.',
  },
  {
    id: 'eq_string',
    x: 2815,
    y: 265,
    formula: 'E = n · h · f',
    unlockTitle: '3rd String Harmonic Unlocked',
    workflowName: 'Particle Collider Spectroscopy',
    insight: 'Higher vibrational frequencies (overtones) allow 1D strings to tame high-energy graviton infinities.',
  },
  {
    id: 'eq_hawking',
    x: 3560,
    y: 565,
    formula: 'S = k·A / 4ℓₚ²',
    unlockTitle: 'Singularity Resonance Stabilizer',
    workflowName: 'Black Hole Thermodynamics',
    insight: 'Bekenstein-Hawking Entropy links a black hole\'s surface area directly to discrete Planck-scale pixels!',
  },
];

// Hovering Quantum Probability Anomaly Wisps
export const WISPS: WispDef[] = [
  { id: 'w1', x: 1580, y: 540, patrolWidth: 220, speed: 95 },
  { id: 'w2', x: 2540, y: 360, patrolWidth: 260, speed: 115 },
  { id: 'w3', x: 3120, y: 550, patrolWidth: 240, speed: 125 },
  { id: 'w4', x: 3740, y: 470, patrolWidth: 260, speed: 130 },
];

export const SINGULARITY_CORE_POS = { x: 3890, y: 525 };
