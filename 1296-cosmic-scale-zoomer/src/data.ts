import type { ForceChallenge, Milestone, RegimeGuide, ScienceTool } from './types';

export const MIN_EXP = -35;
export const MAX_EXP = 26;

export const SPRITE_MANIFEST: Record<string, string> = {
  backdrop: 'assets/backgrounds/cosmic_backdrop.png',
  planck_foam: 'assets/sprites/planck_foam.png',
  proton_quarks: 'assets/sprites/proton_quarks.png',
  dna_helix: 'assets/sprites/dna_helix.png',
  human_explorer: 'assets/sprites/human_explorer.png',
  earth_planet: 'assets/sprites/earth_planet.png',
  milky_way: 'assets/sprites/milky_way.png',
  cosmic_web: 'assets/sprites/cosmic_web.png',
};

export const MILESTONES: Milestone[] = [
  {
    id: 'planck',
    name: 'Planck Length',
    exp: -35,
    displaySize: '1.6 × 10⁻³⁵ m',
    plainCompare: 'Smallest meaningful pixel of space-time itself',
    spriteKey: 'planck_foam',
    color: '#c084fc',
    regimeId: 'planck_regime',
    showOnRuler: true,
    shortLabel: 'Planck',
  },
  {
    id: 'quark_range',
    name: 'Quark & Weak Field',
    exp: -17.5,
    displaySize: '~10⁻¹⁸ m',
    plainCompare: 'Tiny zone where particles transform during radioactive decay',
    vectorType: 'quark_range',
    color: '#f472b6',
    regimeId: 'subatomic_regime',
  },
  {
    id: 'proton',
    name: 'Proton',
    exp: -15,
    displaySize: '1.7 × 10⁻¹⁵ m',
    plainCompare: 'Heart of an atom: 3 quarks bound tight by gluons',
    spriteKey: 'proton_quarks',
    color: '#fb7185',
    regimeId: 'subatomic_regime',
    showOnRuler: true,
    shortLabel: 'Proton',
  },
  {
    id: 'atom',
    name: 'Hydrogen Atom',
    exp: -10,
    displaySize: '1.0 × 10⁻¹⁰ m',
    plainCompare: 'A million times thinner than a single sheet of paper',
    vectorType: 'atom',
    color: '#38bdf8',
    regimeId: 'molecular_regime',
  },
  {
    id: 'dna',
    name: 'DNA Double Helix',
    exp: -8.6,
    displaySize: '2.5 × 10⁻⁹ m',
    plainCompare: 'Width of the twisted instruction code inside every living cell',
    spriteKey: 'dna_helix',
    color: '#22d3ee',
    regimeId: 'molecular_regime',
    showOnRuler: true,
    shortLabel: 'DNA',
  },
  {
    id: 'cell',
    name: 'Human Blood Cell',
    exp: -5.1,
    displaySize: '8 × 10⁻⁶ m',
    plainCompare: 'About one-tenth the width of a human hair',
    vectorType: 'cell',
    color: '#34d399',
    regimeId: 'molecular_regime',
  },
  {
    id: 'human',
    name: 'Human Explorer',
    exp: 0.2,
    displaySize: '1.7 × 10⁰ m',
    plainCompare: 'Our everyday world — about 1.7 meters tall',
    spriteKey: 'human_explorer',
    color: '#60a5fa',
    regimeId: 'human_regime',
    showOnRuler: true,
    shortLabel: 'Human',
  },
  {
    id: 'earth',
    name: 'Planet Earth',
    exp: 7.1,
    displaySize: '1.27 × 10⁷ m',
    plainCompare: '12,742 km wide — our home world held round by gravity',
    spriteKey: 'earth_planet',
    color: '#38bdf8',
    regimeId: 'planetary_regime',
    showOnRuler: true,
    shortLabel: 'Earth',
  },
  {
    id: 'solar_system',
    name: 'Inner Solar System',
    exp: 11.4,
    displaySize: '3 × 10¹¹ m',
    plainCompare: 'Earth’s orbital path sweeping around the Sun',
    vectorType: 'solar_system',
    color: '#fbbf24',
    regimeId: 'planetary_regime',
    showOnRuler: true,
    shortLabel: 'Solar Sys',
  },
  {
    id: 'oort_cloud',
    name: 'Oort Cloud',
    exp: 15.5,
    displaySize: '~3 × 10¹⁵ m',
    plainCompare: 'Giant icy shell of comets surrounding our Sun',
    vectorType: 'oort_cloud',
    color: '#67e8f9',
    regimeId: 'stellar_regime',
    showOnRuler: true,
    shortLabel: 'Oort',
  },
  {
    id: 'milky_way',
    name: 'Milky Way Galaxy',
    exp: 21.0,
    displaySize: '1.0 × 10²¹ m',
    plainCompare: '100,000 light-years across — over 100 billion stars',
    spriteKey: 'milky_way',
    color: '#a78bfa',
    regimeId: 'galactic_regime',
    showOnRuler: true,
    shortLabel: 'Milky Way',
  },
  {
    id: 'laniakea',
    name: 'Laniakea Supercluster',
    exp: 24.4,
    displaySize: '2.5 × 10²⁴ m',
    plainCompare: 'Home supercluster of 100,000 galaxies flowing like rivers',
    vectorType: 'laniakea',
    color: '#f59e0b',
    regimeId: 'cosmic_regime',
    showOnRuler: false,
    shortLabel: 'Laniakea',
  },
  {
    id: 'universe',
    name: 'Observable Universe',
    exp: 26.0,
    displaySize: '8.8 × 10²⁶ m',
    plainCompare: '93 billion light-years wide — everything light can reach us from',
    spriteKey: 'cosmic_web',
    color: '#e879f9',
    regimeId: 'cosmic_regime',
    showOnRuler: true,
    shortLabel: 'Universe',
  },
];

export const FORCE_CHALLENGES: ForceChallenge[] = [
  {
    id: 'planck_foam',
    name: 'Quantum Spacetime',
    shortName: 'Planck Foam',
    icon: '⚛',
    color: '#c084fc',
    minExp: -35,
    maxExp: -28,
    idealExp: -35,
    clue: 'Where space and time themselves ripple like frothy foam at the tiniest possible distance.',
    plainTerm: 'Quantum Gravity — where Einstein’s gravity and quantum physics collide.',
    discoveryFact:
      'At 10⁻³⁵ m (the Planck Length), smooth space breaks down into turbulent quantum fluctuations. No microscope on Earth can peek this deep yet!',
    realWorldLink:
      'Theoretical physicists use math and cosmic background clues to search for a unified theory of quantum gravity.',
  },
  {
    id: 'weak_nuclear',
    name: 'Weak Nuclear Force',
    shortName: 'Weak Force',
    icon: '☢',
    color: '#f472b6',
    minExp: -20,
    maxExp: -16.2,
    idealExp: -17.5,
    clue: 'Ultra-short-range force inside particles that turns neutrons into protons and helps power the Sun.',
    plainTerm: 'Particle Transformer — swaps quark flavors during radioactive beta decay.',
    discoveryFact:
      'The Weak Nuclear Force only reaches ~10⁻¹⁸ m, yet without it, hydrogen in the Sun could never fuse into helium to warm Earth!',
    realWorldLink:
      'Used in carbon-14 dating of fossils and medical PET scans that image inside the human body.',
    unlocksToolId: 'collider',
  },
  {
    id: 'strong_nuclear',
    name: 'Strong Nuclear Force',
    shortName: 'Strong Force',
    icon: '❖',
    color: '#fb7185',
    minExp: -16.2,
    maxExp: -13.0,
    idealExp: -15,
    clue: 'Nature’s mightiest glue — locks quarks inside protons and holds atomic nuclei together.',
    plainTerm: 'Atomic Glue — 100× stronger than electricity, but only across a proton’s width.',
    discoveryFact:
      'Protons carry positive charge and want to push apart. The Strong Force overpowers that push at 10⁻¹⁵ m, keeping every atom in your body intact!',
    realWorldLink:
      'Particle colliders smash protons at near-light speed to study the quarks and gluons bound by the Strong Force.',
    unlocksToolId: 'collider',
  },
  {
    id: 'electromagnetic',
    name: 'Electromagnetic Force',
    shortName: 'Electromag.',
    icon: '⚡',
    color: '#22d3ee',
    minExp: -11.5,
    maxExp: 2.5,
    idealExp: -8.6,
    clue: 'Shapes atoms, zips DNA together, makes magnets stick, and lets light reach your eyes.',
    plainTerm: 'Force of Light & Chemistry — attracts opposite charges and powers electronics.',
    discoveryFact:
      'From 10⁻¹⁰ m atoms and 10⁻⁹ m DNA up to everyday 10⁰ m humans, Electromagnetism drives chemistry, sunlight, friction, and every smartphone!',
    realWorldLink:
      'Electron microscopes steer beams of electrons with magnetic lenses to photograph viruses and DNA.',
    unlocksToolId: 'electron',
  },
  {
    id: 'gravity',
    name: 'Gravity',
    shortName: 'Gravity',
    icon: '🪐',
    color: '#fbbf24',
    minExp: 5.5,
    maxExp: 22.8,
    idealExp: 11.4,
    clue: 'Pulls planets into spheres, keeps Earth orbiting the Sun, and spins billions of stars in galaxies.',
    plainTerm: 'Cosmic Architect — every bit of mass gently pulls on every other mass.',
    discoveryFact:
      'Gravity is actually the weakest force per atom, but because it only attracts and never cancels out, it commands planets (10⁷ m), solar systems (10¹¹ m), and the Milky Way (10²¹ m)!',
    realWorldLink:
      'Astronomers pair optical telescopes and radio interferometers to track orbits, exoplanets, and black holes.',
    unlocksToolId: 'radio',
  },
  {
    id: 'dark_energy',
    name: 'Dark Energy',
    shortName: 'Dark Energy',
    icon: '✦',
    color: '#e879f9',
    minExp: 23.0,
    maxExp: 26.0,
    idealExp: 25.5,
    clue: 'Mysterious cosmic push stretching empty space itself and speeding up the expansion of the universe.',
    plainTerm: 'Cosmic Accelerator — pushes superclusters apart across billions of light-years.',
    discoveryFact:
      'Beyond 10²³ m, across Laniakea (10²⁴ m) and the Observable Universe (10²⁶ m), Dark Energy outweighs gravity and accelerates cosmic expansion!',
    realWorldLink:
      'Deep-sky space observatories map millions of distant galaxies to measure how fast space is stretching.',
    unlocksToolId: 'cosmic_survey',
  },
];

export const SCIENCE_TOOLS: ScienceTool[] = [
  {
    id: 'optical',
    name: 'Optical Telescope & Magnifier',
    shortName: 'Optical',
    icon: '🔭',
    scaleRange: '10⁻⁶ m → 10²¹ m',
    unlockRequirement: 'Unlocked at Start',
    description:
      'Collects visible light with glass lenses and mirrors to inspect cells, planets, and distant stars.',
    workflowTip: 'Active by default — clean visible-light view of the cosmic ruler.',
    accentColor: '#38bdf8',
  },
  {
    id: 'collider',
    name: 'Particle Accelerator',
    shortName: 'Collider',
    icon: '⚛',
    scaleRange: '10⁻¹⁸ m → 10⁻¹⁴ m',
    unlockRequirement: 'Lock Strong or Weak Nuclear Force',
    description:
      'Speeds up subatomic particles inside giant underground rings to reveal quarks and nuclear forces.',
    workflowTip: 'Adds high-energy subatomic collision grid & energy readouts.',
    accentColor: '#fb7185',
  },
  {
    id: 'electron',
    name: 'Electron Microscope',
    shortName: 'Electron',
    icon: '🔬',
    scaleRange: '10⁻¹⁰ m → 10⁻⁶ m',
    unlockRequirement: 'Lock Electromagnetic Force',
    description:
      'Uses beams of electrons instead of light to resolve DNA strands, viruses, and crystal lattices.',
    workflowTip: 'Activates crisp cyan nanometer scan-lines and atomic scale crosshair.',
    accentColor: '#22d3ee',
  },
  {
    id: 'radio',
    name: 'Radio Interferometer Array',
    shortName: 'Radio Array',
    icon: '📡',
    scaleRange: '10¹¹ m → 10²² m',
    unlockRequirement: 'Lock Gravity',
    description:
      'Links dish antennas across continents to act like one Earth-sized telescope mapping galaxies.',
    workflowTip: 'Activates golden orbital sweep arcs and radio frequency telemetry.',
    accentColor: '#fbbf24',
  },
  {
    id: 'cosmic_survey',
    name: 'Deep-Space Cosmic Survey',
    shortName: 'Cosmic Web',
    icon: '🛰',
    scaleRange: '10²³ m → 10²⁶ m',
    unlockRequirement: 'Lock Dark Energy',
    description:
      'Space-based infrared and microwave observatories charting galaxy superclusters and cosmic expansion.',
    workflowTip: 'Highlights large-scale filament telemetry and redshift contour rings.',
    accentColor: '#e879f9',
  },
];

export const REGIME_GUIDES: RegimeGuide[] = [
  {
    id: 'planck_regime',
    title: 'The Planck Frontier (10⁻³⁵ m)',
    minExp: -35,
    maxExp: -24,
    accentColor: '#c084fc',
    vocabTerm: 'Order of Magnitude',
    vocabDef:
      'Each step of 1 in the exponent means 10 times bigger (or smaller). Moving from 10⁰ to 10⁻³⁵ shrinks by 35 powers of ten!',
    summary:
      'You have reached the ultimate basement of size. Here, space itself may be grainy like digital pixels.',
  },
  {
    id: 'subatomic_regime',
    title: 'Subatomic Realm (10⁻¹⁸ m – 10⁻¹³ m)',
    minExp: -23.99,
    maxExp: -12.5,
    accentColor: '#fb7185',
    vocabTerm: 'Quarks & Gluons',
    vocabDef:
      'Tiny building blocks inside protons and neutrons, stitched together by the Strong Nuclear Force.',
    summary:
      'Atoms are mostly empty space — their dense nucleus sits down here, 100,000 times smaller than the whole atom!',
  },
  {
    id: 'molecular_regime',
    title: 'Atoms & Molecules (10⁻¹¹ m – 10⁻⁴ m)',
    minExp: -12.49,
    maxExp: -3.5,
    accentColor: '#22d3ee',
    vocabTerm: 'Nanometer (10⁻⁹ m)',
    vocabDef:
      'One billionth of a meter — about the width of a DNA strand or a tiny computer transistor.',
    summary:
      'Electric charges attract and bond atoms into water, crystals, DNA, and living cells.',
  },
  {
    id: 'human_regime',
    title: 'Everyday Human Scale (10⁻³ m – 10⁴ m)',
    minExp: -3.49,
    maxExp: 4.5,
    accentColor: '#60a5fa',
    vocabTerm: 'Meter (10⁰ m)',
    vocabDef:
      'Our everyday measuring stick — roughly the length of a guitar or one big stride.',
    summary:
      'Right near the middle of the cosmic ruler! Here we feel Earth’s gravity while electromagnetic bonds keep floors solid beneath our feet.',
  },
  {
    id: 'planetary_regime',
    title: 'Worlds & Orbits (10⁵ m – 10¹⁴ m)',
    minExp: 4.51,
    maxExp: 14.5,
    accentColor: '#fbbf24',
    vocabTerm: 'Astronomical Unit (AU)',
    vocabDef:
      'The average distance from Earth to the Sun — about 150 million kilometers (1.5 × 10¹¹ m).',
    summary:
      'Gravity pulls rocky worlds into spheres and keeps planets sweeping smoothly around stars.',
  },
  {
    id: 'galactic_regime',
    title: 'Stars & Galaxies (10¹⁵ m – 10²² m)',
    minExp: 14.51,
    maxExp: 22.8,
    accentColor: '#a78bfa',
    vocabTerm: 'Light-Year (~10¹⁶ m)',
    vocabDef:
      'The distance a beam of light travels in one whole year — nearly 9.5 trillion kilometers!',
    summary:
      'From the icy Oort Cloud out to the swirling Milky Way, gravity binds hundreds of billions of stars together.',
  },
  {
    id: 'cosmic_regime',
    title: 'The Cosmic Web (10²³ m – 10²⁶ m)',
    minExp: 22.81,
    maxExp: 26.5,
    accentColor: '#e879f9',
    vocabTerm: 'Observable Universe',
    vocabDef:
      'The farthest region of space whose light has had enough time (13.8 billion years) to reach Earth.',
    summary:
      'Galaxies cluster into Laniakea and giant cosmic filaments while Dark Energy stretches the voids between them.',
  },
];

export function formatSciExponent(exp: number): string {
  const rounded = Math.round(exp * 10) / 10;
  const isWhole = Math.abs(rounded - Math.round(rounded)) < 0.05;
  const str = isWhole ? String(Math.round(rounded)) : rounded.toFixed(1);
  return str;
}

export function getRegimeForExp(exp: number): RegimeGuide {
  for (const r of REGIME_GUIDES) {
    if (exp >= r.minExp && exp <= r.maxExp) return r;
  }
  return exp < 0 ? REGIME_GUIDES[0] : REGIME_GUIDES[REGIME_GUIDES.length - 1];
}

export function getNearestMilestone(exp: number): Milestone {
  let best = MILESTONES[0];
  let bestDist = Math.abs(exp - best.exp);
  for (const m of MILESTONES) {
    const d = Math.abs(exp - m.exp);
    if (d < bestDist) {
      best = m;
      bestDist = d;
    }
  }
  return best;
}
