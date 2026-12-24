import type { MissionDef, RemnantId, RemnantInfo } from '../types';

export const MIN_MASS = 8;
export const MAX_MASS = 300;

export const REMNANT_ORDER: RemnantId[] = [
  'white_dwarf',
  'neutron_star',
  'black_hole',
  'pair_instability',
  'direct_collapse',
];

export const REMNANTS: Record<RemnantId, RemnantInfo> = {
  white_dwarf: {
    id: 'white_dwarf',
    name: 'White Dwarf',
    shortName: 'White Dwarf',
    minMass: 8,
    maxMass: 9.9,
    massRangeLabel: '8 – 9.9 M☉',
    colorHex: '#7ef9ff',
    colorInt: 0x7ef9ff,
    secondaryColorHex: '#c4b5fd',
    secondaryColorInt: 0xc4b5fd,
    spriteKey: 'remnant_white_dwarf',
    iconPath: 'assets/sprites/remnant_white_dwarf.png',
    sfxKey: 'sfx_white_dwarf',
    leavesRemnant: true,
    tagline: 'Gentle Planetary Nebula • Glowing Carbon-Oxygen Core',
    summary:
      'At the lower edge of massive stars, gravity is not strong enough to trigger a violent core collapse. Instead, the star sheds its outer gas layers into a glowing planetary nebula, leaving behind a hot, Earth-sized diamond-dense White Dwarf.',
    howItWorks: [
      'The star fuses hydrogen into helium, then helium into carbon and oxygen.',
      'Outer layers gently drift outward as a luminous teal-and-violet nebula shell.',
      'Quantum electron pressure halts gravity, leaving a glowing White Dwarf core.',
    ],
    realWorldLink:
      'Over 95% of stars in our Milky Way—including our own Sun in about 5 billion years—will end their lives as glowing White Dwarfs.',
    glossary: [
      {
        term: 'Solar Mass (M☉)',
        definition: 'A unit of mass equal to the mass of our Sun—about 333,000 times heavier than Earth.',
      },
      {
        term: 'Planetary Nebula',
        definition: 'A glowing shell of gas puffed off by an aging star (not actually a planet!).',
      },
    ],
  },
  neutron_star: {
    id: 'neutron_star',
    name: 'Neutron Star',
    shortName: 'Neutron Star',
    minMass: 10,
    maxMass: 19.9,
    massRangeLabel: '10 – 19.9 M☉',
    colorHex: '#38bdf8',
    colorInt: 0x38bdf8,
    secondaryColorHex: '#22d3ee',
    secondaryColorInt: 0x22d3ee,
    spriteKey: 'remnant_neutron_star',
    iconPath: 'assets/sprites/remnant_neutron_star.png',
    sfxKey: 'sfx_neutron_star',
    leavesRemnant: true,
    tagline: 'Core-Collapse Supernova • Ultra-Dense Spinning Pulsar',
    summary:
      'Between 10 and 19.9 solar masses, the star builds an iron core that can no longer generate energy. The core collapses in a fraction of a second, rebounding in a brilliant supernova while crushing protons and electrons into a city-sized Neutron Star!',
    howItWorks: [
      'Nuclear fusion stops at iron, causing outward thermal pressure to vanish instantly.',
      'Gravity crushes the core to nuclear density, sending a supersonic shockwave outward.',
      'A spinning, super-magnetized Neutron Star (often a pulsar) remains at the center.',
    ],
    realWorldLink:
      'A single teaspoon of Neutron Star material weighs about 4 billion tons on Earth! Astronomers detect spinning neutron stars as cosmic lighthouses called pulsars.',
    glossary: [
      {
        term: 'Supernova',
        definition: 'A titanic stellar explosion that can briefly outshine an entire galaxy.',
      },
      {
        term: 'Pulsar',
        definition: 'A rapidly spinning neutron star that sweeps beams of radiation across space.',
      },
    ],
  },
  black_hole: {
    id: 'black_hole',
    name: 'Core-Collapse Black Hole',
    shortName: 'Black Hole',
    minMass: 20,
    maxMass: 139.9,
    massRangeLabel: '20 – 139.9 M☉',
    colorHex: '#818cf8',
    colorInt: 0x818cf8,
    secondaryColorHex: '#a855f7',
    secondaryColorInt: 0xa855f7,
    spriteKey: 'remnant_black_hole',
    iconPath: 'assets/sprites/remnant_black_hole.png',
    sfxKey: 'sfx_black_hole',
    leavesRemnant: true,
    tagline: 'Massive Implosion • Event Horizon Remnant',
    summary:
      'Stars from 20 up to nearly 140 solar masses are so heavy that even neutron pressure cannot stop gravity. After a dramatic collapse, the core crushes down past its escape-velocity limit, forging a stellar-mass Black Hole.',
    howItWorks: [
      'The iron core collapses with unstoppable gravitational force.',
      'Not even tightly packed neutrons can hold back the crushing weight.',
      'Spacetime curves completely inward, forming an Event Horizon from which not even light escapes.',
    ],
    realWorldLink:
      'Observatories like LIGO detect ripples in spacetime (gravitational waves) when two stellar-mass black holes spiral together and merge.',
    glossary: [
      {
        term: 'Event Horizon',
        definition: 'The boundary around a black hole where gravity is so strong that nothing—not even light—can escape.',
      },
      {
        term: 'Gravitational Waves',
        definition: 'Tiny ripples in the fabric of space created by massive accelerating cosmic objects.',
      },
    ],
  },
  pair_instability: {
    id: 'pair_instability',
    name: 'Pair-Instability Supernova',
    shortName: 'Pair-Instability',
    minMass: 140,
    maxMass: 250,
    massRangeLabel: '140 – 250 M☉',
    colorHex: '#fbbf24',
    colorInt: 0xfbbf24,
    secondaryColorHex: '#fb923c',
    secondaryColorInt: 0xfb923c,
    spriteKey: 'remnant_pair_instability',
    iconPath: 'assets/sprites/remnant_pair_instability.png',
    sfxKey: 'sfx_pair_instability',
    leavesRemnant: false,
    tagline: 'COMPLETE OBLITERATION • ZERO REMNANT LEFT BEHIND!',
    summary:
      'Inside ultra-massive primordial stars (140–250 M☉), core gamma-ray photons grow so energetic they spontaneously convert into electron-positron pairs! Outward light pressure plummets, the core contracts, and runaway oxygen fusion blows the ENTIRE star to smithereens—leaving NOT EVEN A BLACK HOLE behind!',
    howItWorks: [
      'Core temperatures exceed 1 billion Kelvin; gamma-ray light supports the star against gravity.',
      'Photons spontaneously transform into matter-antimatter (electron + positron) pairs, stealing pressure.',
      'The core plunges inward, igniting explosive runaway oxygen fusion that vaporizes 100% of the star—ZERO remnant!',
    ],
    realWorldLink:
      'This exact "Pair-Instability Mass Gap" explains why gravitational-wave detectors see a mysterious gap in black hole sizes—and these cosmic titans seeded the early universe with heavy elements!',
    glossary: [
      {
        term: 'Electron-Positron Pairs',
        definition: 'A particle of matter (electron) and its antimatter twin (positron) created straight from high-energy gamma-ray light.',
      },
      {
        term: 'Runaway Oxygen Fusion',
        definition: 'An uncontrollable nuclear chain reaction where oxygen atoms fuse so fast the entire star detonates at once.',
      },
    ],
  },
  direct_collapse: {
    id: 'direct_collapse',
    name: 'Direct-Collapse Black Hole',
    shortName: 'Direct Collapse',
    minMass: 250.1,
    maxMass: 300,
    massRangeLabel: '250.1 – 300 M☉',
    colorHex: '#f43f5e',
    colorInt: 0xf43f5e,
    secondaryColorHex: '#d946ef',
    secondaryColorInt: 0xd946ef,
    spriteKey: 'remnant_direct_collapse',
    iconPath: 'assets/sprites/remnant_direct_collapse.png',
    sfxKey: 'sfx_direct_collapse',
    leavesRemnant: true,
    tagline: 'Too Massive to Explode • Instant Super-Heavy Black Hole',
    summary:
      'Above 250 solar masses, even runaway oxygen fusion cannot blow the star apart! High-energy photons actually tear heavy nuclei apart (photodisintegration), absorbing energy and letting gravity win instantly—collapsing the entire titan straight into a massive Black Hole.',
    howItWorks: [
      'Gravity is so colossal that pair-instability collapse cannot be reversed by fusion.',
      'Ultra-hot gamma rays shatter atomic nuclei instead of heating the star, draining pressure.',
      'The star swallows itself directly into a super-heavy Black Hole with almost no explosion.',
    ],
    realWorldLink:
      'Astrophysicists using the James Webb Space Telescope think direct-collapse titans in the early universe may have acted as the "seeds" that grew into supermassive black holes at the centers of galaxies.',
    glossary: [
      {
        term: 'Direct Collapse',
        definition: 'When a giant star collapses straight into a black hole without rebounding in a bright supernova.',
      },
      {
        term: 'Primordial Star',
        definition: 'One of the very first giant stars formed after the Big Bang, made almost entirely of hydrogen and helium.',
      },
    ],
  },
};

export const MISSIONS: MissionDef[] = [
  {
    id: 1,
    title: 'Mission 1: Calibration Baseline',
    briefing: 'Chart the lower stellar thresholds! Trigger 1 White Dwarf and 1 Neutron Star while staying within your 30 M☉ Solar Mass Budget.',
    budget: 30,
    quotas: [
      { remnantId: 'white_dwarf', count: 1 },
      { remnantId: 'neutron_star', count: 1 },
    ],
    hint: 'Try dialing 8–9.9 M☉ for a White Dwarf and 10–19.9 M☉ for a Neutron Star.',
  },
  {
    id: 2,
    title: 'Mission 2: Across the Horizon',
    briefing: 'Compare a spinning Neutron Star with a Core-Collapse Black Hole. Stay within a tight 40 M☉ budget!',
    budget: 40,
    quotas: [
      { remnantId: 'neutron_star', count: 1 },
      { remnantId: 'black_hole', count: 1 },
    ],
    hint: 'Use ~10–12 M☉ for the Neutron Star so you have at least 20 M☉ left for the Black Hole!',
  },
  {
    id: 3,
    title: 'Mission 3: The Zero-Remnant Window',
    briefing: 'Find the elusive Pair-Instability zone where runaway oxygen fusion leaves ZERO remnant behind! Budget: 170 M☉.',
    budget: 170,
    quotas: [{ remnantId: 'pair_instability', count: 1 }],
    hint: 'Dial between 140 and 170 M☉ to enter the Pair-Instability threshold without exceeding your budget.',
  },
  {
    id: 4,
    title: 'Mission 4: Cosmic Alchemy Trio',
    briefing: 'Prove your mastery of mass budgeting: trigger 1 Pair-Instability Supernova, 1 Neutron Star, and 1 White Dwarf in just 175 M☉!',
    budget: 175,
    quotas: [
      { remnantId: 'pair_instability', count: 1 },
      { remnantId: 'neutron_star', count: 1 },
      { remnantId: 'white_dwarf', count: 1 },
    ],
    hint: 'Stay close to each threshold floor: ~142 M☉ + ~11 M☉ + ~8.5 M☉ = 161.5 M☉!',
  },
  {
    id: 5,
    title: 'Mission 5: Titan Spectrum Mastery',
    briefing: 'Contrast the two ultra-massive fates: 1 Pair-Instability Obliteration and 1 Direct-Collapse Black Hole within 415 M☉!',
    budget: 415,
    quotas: [
      { remnantId: 'pair_instability', count: 1 },
      { remnantId: 'direct_collapse', count: 1 },
    ],
    hint: 'Direct Collapse starts right above 250 M☉ (e.g., 255 M☉) and Pair-Instability starts at 140 M☉.',
  },
];

export function clampMass(mass: number): number {
  const clamped = Math.max(MIN_MASS, Math.min(MAX_MASS, mass));
  return Math.round(clamped * 10) / 10;
}

export function getRemnantForMass(mass: number): RemnantInfo {
  const m = clampMass(mass);
  if (m < 10) return REMNANTS.white_dwarf;
  if (m < 20) return REMNANTS.neutron_star;
  if (m < 140) return REMNANTS.black_hole;
  if (m <= 250) return REMNANTS.pair_instability;
  return REMNANTS.direct_collapse;
}

export interface StarVisualProfile {
  coreColor: number;
  glowColor: number;
  radiusPx: number;
  tempMK: number; // Core temperature in Million Kelvin
  pressureRatio: number; // 0..1 where 0.5 is balanced; <0.5 gravity wins; >0.5 thermal pressure surges
  instability: number; // 0..1 visual tremor intensity (peaks in Pair-Instability 140-250)
  balanceLabel: string;
}

export function getStarVisualProfile(mass: number): StarVisualProfile {
  const m = clampMass(mass);
  const norm = (m - MIN_MASS) / (MAX_MASS - MIN_MASS);
  const radiusPx = 26 + Math.pow(norm, 0.55) * 34; // 26px to 60px

  if (m < 10) {
    return {
      coreColor: 0xe0f7ff,
      glowColor: 0x7ef9ff,
      radiusPx,
      tempMK: Math.round(180 + (m - 8) * 60),
      pressureRatio: 0.54,
      instability: 0.08,
      balanceLabel: 'Thermal Pressure Holds',
    };
  }
  if (m < 20) {
    return {
      coreColor: 0xd8f3ff,
      glowColor: 0x38bdf8,
      radiusPx,
      tempMK: Math.round(450 + (m - 10) * 35),
      pressureRatio: 0.42,
      instability: 0.25,
      balanceLabel: 'Iron Core Compression',
    };
  }
  if (m < 140) {
    return {
      coreColor: 0xddd6fe,
      glowColor: 0x818cf8,
      radiusPx,
      tempMK: Math.round(800 + ((m - 20) / 120) * 350),
      pressureRatio: 0.28,
      instability: 0.42,
      balanceLabel: 'Gravity Overwhelms Core',
    };
  }
  if (m <= 250) {
    return {
      coreColor: 0xfff7d6,
      glowColor: 0xfbbf24,
      radiusPx,
      tempMK: Math.round(1250 + ((m - 140) / 110) * 850),
      pressureRatio: 0.14,
      instability: 0.92,
      balanceLabel: 'PAIR-INSTABILITY CRITICAL!',
    };
  }
  return {
    coreColor: 0xffe4e6,
    glowColor: 0xf43f5e,
    radiusPx,
    tempMK: Math.round(2200 + ((m - 250) / 50) * 600),
    pressureRatio: 0.06,
    instability: 0.65,
    balanceLabel: 'Total Gravitational Collapse',
  };
}
