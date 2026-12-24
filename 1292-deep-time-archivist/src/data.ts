import type {
  BudgetAllocation,
  ConceptNote,
  EraId,
  EraSpec,
  MilestoneSpec,
  TutorialStep,
} from './types';

export const TOTAL_SENSORS = 12;
export const MIN_TIMELINE_EXP = 8.2;
export const MAX_TIMELINE_EXP = 108;

export const DEFAULT_BUDGET: BudgetAllocation = {
  stelliferous: 4,
  degenerate: 3,
  blackhole: 3,
  dark: 2,
};

export const ERAS: EraSpec[] = [
  {
    id: 'stelliferous',
    index: 0,
    name: 'Stelliferous Era',
    shortName: 'I. Stelliferous',
    startExp: 6,
    endExp: 14,
    minSensors: 2,
    sensorName: 'Optical & Solar Telescopes',
    accentColor: '#f5ce78',
    bgTop: '#0d1538',
    bgBottom: '#1c2454',
    nebulaTint: 'rgba(245, 206, 120, 0.16)',
    tagline: '10^6 to 10^14 years — The Bright Age of Stars',
    description:
      'Our current era! Galaxies blaze with active starlight, planets orbit warm suns, and thrifty Red Dwarfs shine for trillions of years.',
    conceptId: 'stelliferous_era',
  },
  {
    id: 'degenerate',
    index: 1,
    name: 'Degenerate Era',
    shortName: 'II. Degenerate',
    startExp: 14,
    endExp: 40,
    minSensors: 3,
    sensorName: 'Infrared & Gravity Arrays',
    accentColor: '#f2a65a',
    bgTop: '#10102c',
    bgBottom: '#23173d',
    nebulaTint: 'rgba(242, 166, 90, 0.14)',
    tagline: '10^14 to 10^40 years — The Cooling Age of Embers',
    description:
      'No new stars are born. The cosmos is ruled by dense stellar remnants—white dwarfs, neutron stars, and brown dwarfs—slowly cooling in amber twilight.',
    conceptId: 'degenerate_matter',
  },
  {
    id: 'blackhole',
    index: 2,
    name: 'Black Hole Era',
    shortName: 'III. Black Hole',
    startExp: 40,
    endExp: 100,
    minSensors: 4,
    sensorName: 'Hawking Radiation Detectors',
    accentColor: '#b694ff',
    bgTop: '#0b0820',
    bgBottom: '#1b0f3a',
    nebulaTint: 'rgba(182, 148, 255, 0.16)',
    tagline: '10^40 to 10^100 years — The Slow Glow of Giants',
    description:
      'Ordinary matter has faded away. Black holes are the final grand landmarks of space, slowly shining and shrinking through quantum Hawking radiation.',
    conceptId: 'hawking_radiation',
  },
  {
    id: 'dark',
    index: 3,
    name: 'Dark Era',
    shortName: 'IV. Dark Era',
    startExp: 100,
    endExp: 112,
    minSensors: 3,
    sensorName: 'Quantum Field Listeners',
    accentColor: '#7be3f6',
    bgTop: '#050612',
    bgBottom: '#100c24',
    nebulaTint: 'rgba(123, 227, 246, 0.1)',
    tagline: '10^100+ years — Hushed Deep Time',
    description:
      'Even the largest black holes have evaporated. Vast, calm silence settles over deep time, inhabited only by stretched photons and lonely particles.',
    conceptId: 'dark_era',
  },
];

export const ERA_BY_ID: Record<EraId, EraSpec> = {
  stelliferous: ERAS[0],
  degenerate: ERAS[1],
  blackhole: ERAS[2],
  dark: ERAS[3],
};

export const MILESTONES: MilestoneSpec[] = [
  // --- ERA I: STELLIFEROUS (10^6 - 10^14) ---
  {
    id: 'earth_oceans_boil',
    title: "Earth's Oceans Boil",
    eraId: 'stelliferous',
    targetExp: 9.0,
    tolerance: 1.15,
    sprite: 'earth_sun',
    clue: 'About 1 billion (10^9) years from now, our aging Sun grows 10% brighter.',
    poeticSummary:
      'Long before the Sun becomes a giant, its steady golden warmth lifts Earth’s blue seas into a silver veil of steam.',
    plainExplanation:
      'As our Sun fuses hydrogen into helium, its core grows denser and hotter. In roughly 1 billion (10^9) years, extra sunlight will heat Earth enough to evaporate its oceans.',
    realWorldLink:
      'Climate scientists use the same energy-balance math to study how small changes in sunlight or greenhouse gases shift planetary temperatures.',
    hintTooEarly: 'Move slightly right—this happens around 1 billion (10^9) years from now!',
    hintTooLate:
      'Too far ahead! Earth’s oceans boil long before the Sun dies—look near 1 billion (10^9) years.',
    conceptTrigger: 'logarithmic_scale',
  },
  {
    id: 'milkomeda_merger',
    title: 'Milkomeda Merger',
    eraId: 'stelliferous',
    targetExp: 9.65,
    tolerance: 1.15,
    sprite: 'milkomeda',
    clue: 'Around 4.5 billion years (~10^9.6), the Milky Way and Andromeda unite.',
    poeticSummary:
      'Two spiral cities of starlight waltz across the dark, weaving their arms into one radiant elliptical galaxy.',
    plainExplanation:
      'Gravity is pulling our Milky Way and the neighboring Andromeda galaxy together. In about 4.5 billion years (between 10^9 and 10^10), they will merge into “Milkomeda”—yet stars are so far apart that almost none will collide!',
    realWorldLink:
      'Astronomers measure galactic motion with Doppler shifts—the same wave effect that changes a passing siren’s pitch.',
    hintTooEarly: 'Scroll a bit farther right—this galactic dance happens around 4.5 billion years (~10^9.7).',
    hintTooLate:
      'Earlier than that! Milkomeda forms before our Sun finishes its life—look between 10^9 and 10^10.',
  },
  {
    id: 'sun_white_dwarf',
    title: 'Sun Becomes a White Dwarf',
    eraId: 'stelliferous',
    targetExp: 10.0,
    tolerance: 1.15,
    sprite: 'white_dwarf',
    clue: 'Our Sun’s total lifespan is about 10 billion (10^10) years.',
    poeticSummary:
      'After blossoming into a red giant, our Sun exhales a glowing nebula and settles into a diamond-bright ember.',
    plainExplanation:
      'Medium-sized stars like our Sun burn through their core hydrogen in about 10 billion (10^10) years. Without nuclear fusion, the Sun shrinks into an Earth-sized, super-dense White Dwarf.',
    realWorldLink:
      'Use the Cosmic Calculator to compare our 1.0 M☉ Sun with smaller and larger stars!',
    hintTooEarly: 'Try further right—a Sun-like star shines for about 10 billion (10^10) years.',
    hintTooLate:
      'Closer to the start! Our Sun lives about 10^10 years—much shorter than tiny Red Dwarfs.',
    conceptTrigger: 'cosmic_calculator',
  },
  {
    id: 'red_dwarf_longevity',
    title: 'Red Dwarfs Outlast Sun 1,000×',
    eraId: 'stelliferous',
    targetExp: 13.0,
    tolerance: 1.4,
    sprite: 'red_dwarf',
    clue: '1,000× longer than our Sun (10^10) adds +3 to the exponent!',
    poeticSummary:
      'While giant suns spend their youth in a flash, humble Red Dwarfs guard their crimson hearth for ten trillion years.',
    plainExplanation:
      'Red Dwarfs are small, cool stars that sip hydrogen fuel slowly and stir all of it through their core. Because 1,000 = 10^3, multiplying our Sun’s 10^10-year life by 1,000 reaches 10^13 (10 trillion) years!',
    realWorldLink:
      'This is a real exponent law from math class: 10^10 × 10^3 = 10^(10+3) = 10^13!',
    hintTooEarly:
      'Red Dwarfs burn fuel much slower than our Sun! Try multiplying 10^10 by 1,000 (add +3 to the exponent → 10^13).',
    hintTooLate:
      'A bit too far! 1,000× our Sun’s 10^10 lifespan is 10^13 years—still inside the Stelliferous Era.',
    conceptTrigger: 'red_dwarf',
  },

  // --- ERA II: DEGENERATE (10^14 - 10^40) ---
  {
    id: 'last_red_dwarf_fades',
    title: 'Last Red Dwarf Embers Fade',
    eraId: 'degenerate',
    targetExp: 14.2,
    tolerance: 1.8,
    sprite: 'red_dwarf',
    clue: 'Near 10^14 years (100 trillion), the final starlight dims and the Degenerate Era begins.',
    poeticSummary:
      'One by one the last ruby lanterns flicker out, leaving the universe in the quiet glow of cooling embers.',
    plainExplanation:
      'By around 10^14 (100 trillion) years, galaxies run out of fresh hydrogen gas to make new stars, and the final Red Dwarfs cool into quiet remnants. This marks the gate into the Degenerate Era.',
    realWorldLink:
      'Just like a fireplace after the logs finish burning, heat doesn’t vanish instantly—the coals glow for a long time.',
    hintTooEarly: 'Look right at the border between the Stelliferous and Degenerate Eras (around 10^14).',
    hintTooLate: 'Much earlier in the Degenerate Era! The last Red Dwarfs fade right around 10^14 years.',
    conceptTrigger: 'degenerate_matter',
  },
  {
    id: 'galaxies_evaporate',
    title: 'Galaxies Evaporate',
    eraId: 'degenerate',
    targetExp: 19.0,
    tolerance: 3.0,
    sprite: 'milkomeda',
    clue: 'Around 10^19 years, gravity slingshots most dead stars out of their galaxies.',
    poeticSummary:
      'Like dandelion seeds on a slow cosmic breeze, ancient stellar remnants drift away from their home galaxies.',
    plainExplanation:
      'Over 10^19 (ten quintillion) years, close gravitational passes act like cosmic slingshots. About 90% of stellar remnants are flung into empty space, while the remaining 10% spiral into central black holes.',
    realWorldLink:
      'Space probes like Voyager used the same gravity-assist slingshot trick around Jupiter and Saturn to speed up!',
    hintTooEarly: 'Scroll deeper into the Degenerate Era—galaxies take roughly 10^19 years to evaporate.',
    hintTooLate: 'Earlier in the Degenerate Era! Look around 10^19 years, well before white dwarfs go dark.',
  },
  {
    id: 'white_dwarfs_cool',
    title: 'White Dwarfs Cool Dark',
    eraId: 'degenerate',
    targetExp: 25.0,
    tolerance: 4.0,
    sprite: 'white_dwarf',
    clue: 'Around 10^25 years, white dwarfs radiate their last warmth and become cold Black Dwarfs.',
    poeticSummary:
      'The crystal hearts of dead suns finally cool to the temperature of deep space, turning invisible in the indigo dark.',
    plainExplanation:
      'Because white dwarfs are tiny and trapped in the vacuum of space, they lose heat extraordinarily slowly. By ~10^25 years, they finish cooling into cold, dark “Black Dwarfs.”',
    realWorldLink:
      'A thermos bottle keeps soup warm using a vacuum layer—space is the ultimate vacuum thermos!',
    hintTooEarly: 'White dwarfs hold heat for a staggering time—scroll further into the Degenerate Era (near 10^25).',
    hintTooLate: 'Before the proton-decay horizon! Look near the middle of the Degenerate Era (~10^25).',
  },
  {
    id: 'proton_decay_horizon',
    title: 'Proton Decay Horizon',
    eraId: 'degenerate',
    targetExp: 36.0,
    tolerance: 4.5,
    sprite: 'white_dwarf',
    clue: 'Near 10^36–10^40 years, physicists predict protons themselves may slowly dissolve.',
    poeticSummary:
      'At the far shore of the Degenerate Era, even the building blocks of atoms gently unwind into faint rays of light.',
    plainExplanation:
      'Some grand physics theories predict that protons—the core particles of atoms—aren’t immortal and may decay after ~10^36 to 10^40 years, gently dissolving cold planets and black dwarfs into radiation.',
    realWorldLink:
      'Underground water tanks on Earth right now watch trillions of trillions of protons to test if even one decays!',
    hintTooEarly: 'Scroll near the end of the Degenerate Era (around 10^36), right before the Black Hole Era.',
    hintTooLate: 'Just before the Black Hole Era begins at 10^40! Look around 10^36.',
  },

  // --- ERA III: BLACK HOLE (10^40 - 10^100) ---
  {
    id: 'black_holes_reign',
    title: 'Black Holes Reign Alone',
    eraId: 'blackhole',
    targetExp: 45.0,
    tolerance: 5.5,
    sprite: 'black_hole',
    clue: 'After 10^40 years, black holes are the only grand cosmic structures left.',
    poeticSummary:
      'With every star cooled and every atom unwound, solemn black holes inherit the vast violet cathedral of space.',
    plainExplanation:
      'Once ordinary matter has faded past 10^40 years, black holes become the sole heavy landmarks in the universe. Yet even they are not truly eternal.',
    realWorldLink:
      'Astronomers photographed real black hole shadows using an Earth-sized network of radio telescopes!',
    hintTooEarly: 'Cross the 10^40 gate into the Black Hole Era (look around 10^45).',
    hintTooLate: 'Near the beginning of the Black Hole Era! Look around 10^45 years.',
    conceptTrigger: 'hawking_radiation',
  },
  {
    id: 'stellar_bh_evaporate',
    title: 'Stellar Black Holes Evaporate',
    eraId: 'blackhole',
    targetExp: 67.0,
    tolerance: 6.0,
    sprite: 'black_hole',
    clue: 'Around 10^67 years, star-sized black holes finish shining away via Hawking radiation.',
    poeticSummary:
      'Particle by quantum particle, a black hole the mass of a sun whispers away its mass and ends in a bright final sigh.',
    plainExplanation:
      'Quantum physics allows black holes to slowly leak tiny particles called Hawking radiation. A stellar-mass black hole takes about 10^67 years to evaporate completely!',
    realWorldLink:
      'Smaller black holes actually evaporate faster than giant ones—the exact opposite of how stars behave!',
    hintTooEarly: 'Scroll toward the middle of the Black Hole Era—stellar black holes last about 10^67 years.',
    hintTooLate: 'Earlier than supermassive black holes! Stellar-sized black holes vanish around 10^67 years.',
  },
  {
    id: 'supermassive_bh_vanish',
    title: 'Supermassive Black Holes Vanish',
    eraId: 'blackhole',
    targetExp: 98.0,
    tolerance: 5.5,
    sprite: 'black_hole',
    clue: 'Near 10^99–10^100 (a Googol!) years, the largest galactic black holes finally evaporate.',
    poeticSummary:
      'At the threshold of a Googol years, the last titans of gravity dissolve into a soft bloom of ancient light.',
    plainExplanation:
      'Giant black holes at the centers of galaxies hold billions of suns of mass. Through Hawking radiation, they take nearly 10^100 (a Googol!) years to completely evaporate.',
    realWorldLink:
      'A Googol (1 followed by 100 zeros) is vastly larger than the total number of atoms in the entire observable universe (~10^80)!',
    hintTooEarly: 'Keep scrolling all the way near 10^100 (a Googol years) at the end of the Black Hole Era!',
    hintTooLate: 'Right before the 10^100 gate into the Dark Era! Look around 10^98–10^100.',
  },

  // --- ERA IV: DARK ERA (10^100+) ---
  {
    id: 'dark_era_silence',
    title: 'Silence of the Dark Era',
    eraId: 'dark',
    targetExp: 103.5,
    tolerance: 4.5,
    sprite: 'dark_photons',
    clue: 'Beyond 10^100 years, only stray stretched photons and lonely particles drift across deep time.',
    poeticSummary:
      'No suns, no worlds, no black holes—only hushed waves of ancient light gliding serenely through endless violet space.',
    plainExplanation:
      'After 10^100 years, the cosmos enters the Dark Era. With all black holes evaporated, the universe is an unimaginably vast, peaceful ocean of faint photons and tiny leptons like electrons.',
    realWorldLink:
      'Charting deep time reminds us how precious and bright our young Stelliferous Era truly is!',
    hintTooEarly: 'Cross past 10^100 (a Googol years) into the final Dark Era!',
    hintTooLate: 'Place it right inside the Dark Era band past 10^100 years.',
    conceptTrigger: 'dark_era',
  },
];

export const CONCEPTS: ConceptNote[] = [
  {
    id: 'logarithmic_scale',
    term: 'Logarithmic Scale (10^n)',
    plainLanguage:
      'Instead of counting 1, 2, 3, a logarithmic scale multiplies by 10 at every step! Moving from 10^9 to 10^10 multiplies time by 10×. Moving by +3 steps multiplies time by 1,000×.',
    everydayAnalogy:
      'Think of it like zooming out on a map: each click zooms 10 times wider—from your street, to your city, to the whole planet!',
    eraTag: 'Core Tool',
  },
  {
    id: 'stelliferous_era',
    term: 'Stelliferous Era',
    plainLanguage:
      '“Stelliferous” simply means “filled with stars.” This is the bright chapter we live in right now, lasting from 1 million (10^6) to 100 trillion (10^14) years.',
    everydayAnalogy:
      'If the universe’s story were a bonfire, the Stelliferous Era is the lively evening when the flames are dancing high.',
    eraTag: 'Era I',
  },
  {
    id: 'red_dwarf',
    term: 'Red Dwarf Star',
    plainLanguage:
      'The smallest, coolest, and most common stars in the universe. Because they burn their hydrogen fuel slowly and gently, they outlast our Sun by up to 1,000 times!',
    everydayAnalogy:
      'A giant blue star is like a race car burning all its fuel in minutes; a Red Dwarf is a tiny bicycle gliding for thousands of miles.',
    eraTag: 'Era I',
  },
  {
    id: 'cosmic_calculator',
    term: 'Cosmic Calculator',
    plainLanguage:
      'Real astrophysicists use scaling laws to predict a star’s lifespan from its mass. Open the Calculator anytime to test how mass changes a star’s lifetime or to translate huge 10^n numbers!',
    everydayAnalogy:
      'It’s your archivist’s slide rule—turning mysterious powers of ten into clear, everyday comparisons.',
    eraTag: 'Archivist Tool',
  },
  {
    id: 'observatory_budget',
    term: 'Observatory Sensor Budget',
    plainLanguage:
      'Real space agencies have limited funding and instruments, so scientists must balance sensors across different cosmic wavelengths. Allocate your 12 sensors in the Budget tool to unlock deeper eras and boost Scan Clarity!',
    everydayAnalogy:
      'Just like planning a family trip budget, assigning extra sensors to an era gives clearer hints, while spreading them lets you explore further.',
    eraTag: 'Archivist Tool',
  },
  {
    id: 'degenerate_matter',
    term: 'Degenerate Matter',
    plainLanguage:
      'When medium stars die, gravity squishes their leftover cores into White Dwarfs so tightly packed that a single teaspoon would weigh as much as an elephant!',
    everydayAnalogy:
      'Imagine squeezing a whole fluffy pillow down to the size of a marble—that super-packed state is degenerate matter.',
    eraTag: 'Era II',
  },
  {
    id: 'hawking_radiation',
    term: 'Hawking Radiation',
    plainLanguage:
      'Physicist Stephen Hawking discovered that quantum fluctuations near a black hole’s edge let tiny particles escape. Over mind-boggling eras, this slow glow causes black holes to shrink and evaporate.',
    everydayAnalogy:
      'Like a giant iceberg slowly misting away molecule by molecule in cool air, even black holes eventually vanish.',
    eraTag: 'Era III',
  },
  {
    id: 'dark_era',
    term: 'The Dark Era (10^100+)',
    plainLanguage:
      'Beyond a Googol (10^100) years, after every star has cooled and every black hole has evaporated, space holds only faint stretched waves of light (photons) and lonely particles.',
    everydayAnalogy:
      'Like the quiet hush of a concert hall long after the final violin note fades into the rafters.',
    eraTag: 'Era IV',
  },
];

export const CONCEPT_BY_ID: Record<string, ConceptNote> = Object.fromEntries(
  CONCEPTS.map((c) => [c.id, c]),
);

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    stepNumber: 1,
    tag: 'Solar System Zoom • Step 1 of 4',
    title: 'Welcome, Deep-Time Archivist',
    body: 'Right now, our brilliant star-filled cosmos is only 13.8 billion years old—just a newborn! Here at home, Earth orbits our warm golden Sun in the early Stelliferous Era.',
    cameraExp: 9.0,
    zoomScale: 2.2,
    focusSprite: 'earth_sun',
    ctaLabel: 'Zoom Out to Galaxies →',
  },
  {
    stepNumber: 2,
    tag: 'Solar System Zoom • Step 2 of 4',
    title: 'From Suns to Colliding Galaxies',
    body: 'As we pull back to galactic scale, ordinary calendars break down. Billions become trillions, and trillions stretch toward a Googol (10^100) years—so archivists use a logarithmic 10^n timeline.',
    cameraExp: 10.2,
    zoomScale: 1.5,
    focusSprite: 'milkomeda',
    ctaLabel: 'Learn the 10^n Ruler →',
  },
  {
    stepNumber: 3,
    tag: 'Solar System Zoom • Step 3 of 4',
    title: 'How to Read 10^n Exponents',
    body: 'Every +1 step along this timeline multiplies time by 10! That means 10^10 is 10× longer than 10^9, and 10^13 (a Red Dwarf’s life) is 1,000× longer than our Sun’s 10^10-year life.',
    cameraExp: 13.0,
    zoomScale: 1.15,
    focusSprite: 'red_dwarf',
    ctaLabel: 'Meet Your Archivist Tools →',
  },
  {
    stepNumber: 4,
    tag: 'Solar System Zoom • Step 4 of 4',
    title: 'Chart the Four Grand Eras',
    body: 'Drag any milestone card from the tray (or tap a card, then tap the glowing timeline) to place it at the right 10^n exponent. Use the Cosmic Calculator and Observatory Budget anytime to unlock deeper eras!',
    cameraExp: 11.5,
    zoomScale: 1.0,
    focusSprite: 'black_hole',
    ctaLabel: 'Start Archiving →',
  },
];

export function getEraForExponent(exp: number): EraSpec {
  for (let i = ERAS.length - 1; i >= 0; i--) {
    if (exp >= ERAS[i].startExp) {
      return ERAS[i];
    }
  }
  return ERAS[0];
}

export function formatExponentHuman(exp: number): {
  notation: string;
  name: string;
  comparison: string;
} {
  const rounded = Math.round(exp * 10) / 10;
  const n = Math.floor(exp);
  const notation = `10^${rounded.toFixed(1)}`;
  if (n < 6) {
    return {
      notation,
      name: `${Math.round(Math.pow(10, exp)).toLocaleString()} years`,
      comparison: 'Human history & geological eras on Earth.',
    };
  }
  if (n < 9) {
    return {
      notation,
      name: 'Millions of years',
      comparison: 'Massive blue supergiant stars live and explode in supernova flashes.',
    };
  }
  if (n < 12) {
    return {
      notation,
      name: 'Billions of years',
      comparison: 'Our universe is ~13.8 billion (10^10.1) years old; our Sun lives ~10^10 years.',
    };
  }
  if (n < 15) {
    return {
      notation,
      name: 'Trillions of years',
      comparison: 'Thrifty Red Dwarfs outlast our Sun by up to 1,000× (10^13 years)!',
    };
  }
  if (n < 21) {
    return {
      notation,
      name: 'Quadrillions to Quintillions of years',
      comparison: 'New star birth has ceased; galaxies slowly scatter their remnant stars.',
    };
  }
  if (n < 36) {
    return {
      notation,
      name: 'Sextillions to Decillions of years',
      comparison: 'White dwarfs cool into cold Black Dwarfs across quiet amber space.',
    };
  }
  if (n < 40) {
    return {
      notation,
      name: 'Undecillions of years',
      comparison: 'The Proton Decay horizon—ordinary atomic matter may slowly unwind.',
    };
  }
  if (n < 70) {
    return {
      notation,
      name: 'Quindecillions to Vigintillions of years',
      comparison: 'Black holes reign alone; star-sized black holes evaporate near 10^67.',
    };
  }
  if (n < 100) {
    return {
      notation,
      name: 'Approaching a Googol years',
      comparison: '10^80 is the number of atoms in the observable universe; giant black holes outlast that!',
    };
  }
  return {
    notation,
    name: 'A Googol (10^100) years & beyond',
    comparison: 'The quiet Dark Era—even supermassive black holes have vanished into gentle light.',
  };
}
