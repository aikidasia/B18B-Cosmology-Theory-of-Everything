import type {
  ConceptEntry,
  GlossaryEntry,
  ObservationEntry,
  SectorConfig,
  SourceSpec,
  SourceType,
  TutorialStep,
} from './types';

export const SOURCE_SPECS: Record<SourceType, SourceSpec> = {
  pop3: {
    id: 'pop3',
    name: 'Pop III Star Nursery',
    shortName: 'Star Nursery',
    cost: 25,
    targetRadius: 2.15,
    expandSpeed: 1.05,
    uvPower: 0.42,
    energyRate: 2.6,
    accentColor: '#56e0ff',
    tagline: 'Fast burst of first-generation giant stars.',
    unlockHint: 'Available from the Cosmic Dark Ages',
  },
  dwarf: {
    id: 'dwarf',
    name: 'Early Dwarf Galaxy',
    shortName: 'Dwarf Galaxy',
    cost: 55,
    targetRadius: 3.15,
    expandSpeed: 0.72,
    uvPower: 0.48,
    energyRate: 5.5,
    accentColor: '#4895ff',
    tagline: 'Millions of young stars emitting steady UV light.',
    unlockHint: 'Unlocks at 16% Transparency (or 2 Star Nurseries)',
  },
  quasar: {
    id: 'quasar',
    name: 'Quasar Beacon',
    shortName: 'Quasar Beacon',
    cost: 105,
    targetRadius: 4.3,
    expandSpeed: 0.85,
    uvPower: 0.78,
    energyRate: 9.5,
    accentColor: '#b58cff',
    tagline: 'Supermassive black hole jets piercing dense fog.',
    unlockHint: 'Unlocks at 45% Transparency',
  },
};

export const SECTORS: SectorConfig[] = [
  {
    index: 0,
    id: 'first_dawn',
    name: 'Sector I: First Dawn',
    subtitle: 'Ignite the first stars and merge your opening ionization bubbles.',
    cols: 10,
    rows: 7,
    startingEnergy: 75,
    passiveEnergyRate: 2.4,
    seed: 104729,
    denseCount: 5,
    filamentCount: 6,
    unlockAllAtStart: false,
    completionFact:
      'Around 150–400 million years after the Big Bang, the first Population III stars and tiny dwarf galaxies carved out glowing bubbles of transparent space across the dark cosmos.',
  },
  {
    index: 1,
    id: 'filament_web',
    name: 'Sector II: Cosmic Web',
    subtitle: 'Break through thick neutral hydrogen clouds along primordial gas filaments.',
    cols: 12,
    rows: 8,
    startingEnergy: 85,
    passiveEnergyRate: 2.2,
    seed: 229403,
    denseCount: 11,
    filamentCount: 9,
    unlockAllAtStart: true,
    completionFact:
      'Gravity pulled hydrogen gas into giant cosmic filaments. Galaxies clustered along these webs, causing their ionization bubbles to overlap and merge rapidly—a phase called percolation.',
  },
  {
    index: 2,
    id: 'cosmic_reionization',
    name: 'Sector III: Dawn of Starlight',
    subtitle: 'Clear the final dense fog pockets with Quasar Beacons to make the universe transparent.',
    cols: 14,
    rows: 9,
    startingEnergy: 95,
    passiveEnergyRate: 2.0,
    seed: 391847,
    denseCount: 17,
    filamentCount: 12,
    unlockAllAtStart: true,
    completionFact:
      'By 1 billion years after the Big Bang, almost all neutral hydrogen between galaxies was ionized. Starlight could finally travel billions of light-years unhindered to reach our telescopes today!',
  },
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'place_first',
    title: 'Step 1 of 4: Ignite First Light',
    body: 'The universe is trapped in opaque Neutral Hydrogen fog. Click the highlighted tile to ignite your first Pop III Star Nursery.',
    touchBody:
      'The universe is trapped in opaque Neutral Hydrogen fog. Tap the highlighted tile to ignite your first Pop III Star Nursery.',
    actionHint: 'Place a Star Nursery on the glowing tile',
  },
  {
    id: 'merge_bubbles',
    title: 'Step 2 of 4: Merge Ionization Bubbles',
    body: 'Watch the sapphire bubble clear the fog! Now click the second highlighted tile nearby so the two bubbles overlap and trigger a Percolation Boost.',
    touchBody:
      'Watch the sapphire bubble clear the fog! Now tap the second highlighted tile nearby so the two bubbles overlap and trigger a Percolation Boost.',
    actionHint: 'Place a second Star Nursery to merge bubbles',
  },
  {
    id: 'use_scanner',
    title: 'Step 3 of 4: Use the Spectrometer',
    body: 'Real astrophysicists measure fog density and Redshift with a Spectrometer. Select the Spectrometer tool below and click any tile to inspect it.',
    touchBody:
      'Real astrophysicists measure fog density and Redshift with a Spectrometer. Tap Spectrometer below, then tap any tile to inspect it.',
    actionHint: 'Select Spectrometer and scan a tile',
  },
  {
    id: 'finish_era',
    title: 'Step 4 of 4: Lift the Cosmic Fog',
    body: 'Great work! Keep igniting Star Nurseries, Early Dwarf Galaxies, and Quasar Beacons until Universe Transparency reaches 100%.',
    touchBody:
      'Great work! Keep igniting Star Nurseries, Early Dwarf Galaxies, and Quasar Beacons until Universe Transparency reaches 100%.',
    actionHint: 'Reach 100% Transparency to complete the era',
  },
];

export const CONCEPTS: Record<string, ConceptEntry> = {
  neutral_hydrogen: {
    id: 'neutral_hydrogen',
    badge: 'Cosmology Concept',
    title: 'Neutral Hydrogen Fog (H I)',
    plainLanguage:
      'After the Big Bang cooled down, protons and electrons paired up into neutral hydrogen atoms. Like thick mist on a foggy night, neutral hydrogen absorbs ultraviolet starlight—plunging the young universe into the Cosmic Dark Ages.',
    realSpaceFact:
      'The Cosmic Dark Ages lasted roughly 150 million years before the very first stars switched on!',
  },
  bubble_merge: {
    id: 'bubble_merge',
    badge: 'Reionization Physics',
    title: 'Ionization Bubble Merging',
    plainLanguage:
      'High-energy ultraviolet (UV) light knocks electrons off hydrogen atoms—turning opaque fog into crystal-clear ionized gas. When two bubbles overlap, their UV light combines and clears the fog 45% faster!',
    realSpaceFact:
      'Astrophysicists call this phase "percolation"—like bubbles in simmering water joining together until the whole universe becomes transparent.',
  },
  dwarf_galaxy: {
    id: 'dwarf_galaxy',
    badge: 'New Light Source Unlocked',
    title: 'Early Dwarf Galaxy',
    plainLanguage:
      'Unlike single giant stars that burn out quickly, Early Dwarf Galaxies pack millions of young stars together. They carve out wider, steady ionization bubbles and generate more Cosmic Energy over time.',
    realSpaceFact:
      'Modern infrared space telescopes have spotted tiny galaxies from just 300 million years after the Big Bang—likely the main engines of cosmic reionization!',
  },
  quasar_beacon: {
    id: 'quasar_beacon',
    badge: 'New Light Source Unlocked',
    title: 'Quasar Beacon',
    plainLanguage:
      'A Quasar is a supermassive black hole actively swallowing swirling gas at the heart of a young galaxy. It blasts blazing ultraviolet and X-ray jets that rapidly pierce even the thickest Dense Hydrogen Clouds!',
    realSpaceFact:
      'Quasars are among the brightest objects in the entire cosmos, acting like distant lighthouses that let astronomers measure ancient fog along their sightlines.',
  },
  spectrometer_redshift: {
    id: 'spectrometer_redshift',
    badge: 'Astrophysics Instrument',
    title: 'Spectrometer & Redshift (z)',
    plainLanguage:
      'A Spectrometer splits starlight into a rainbow of wavelengths. Because space is expanding, light from the early universe stretches toward redder wavelengths—a shift astronomers measure with the number "z" (Redshift).',
    realSpaceFact:
      'Higher Redshift (z) means looking farther back in time! Reionization happened mostly between z = 15 and z = 6.',
  },
};

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Cosmic Dark Ages',
    shortTag: 'Era (~380K – 150M yrs)',
    definition:
      'The pitch-black era after the Cosmic Microwave Background glow faded and before the first stars ignited. The universe was filled with cold, opaque neutral hydrogen gas.',
  },
  {
    term: 'Neutral Hydrogen (H I)',
    shortTag: 'Opaque Gas',
    definition:
      'Hydrogen atoms that still have their electron attached. Neutral hydrogen easily absorbs ultraviolet light, acting like a dense cosmic fog.',
  },
  {
    term: 'Ionization',
    shortTag: 'Physics Process',
    definition:
      'When energetic ultraviolet light knocks an electron away from an atom. Ionized hydrogen (H II) lets starlight pass straight through, making space transparent.',
  },
  {
    term: 'Reionization',
    shortTag: 'Cosmic Milestone',
    definition:
      'The universe-wide transformation (150M to 1 billion years after the Big Bang) when the first stars, dwarf galaxies, and quasars ionized the neutral fog forever.',
  },
  {
    term: 'Population III Stars',
    shortTag: 'First Stars',
    definition:
      'The very first generation of stars—massive, blazing-hot giants made purely of primordial hydrogen and helium. They lived fast and sparked the first ionization bubbles.',
  },
  {
    term: 'Early Dwarf Galaxy',
    shortTag: 'UV Engine',
    definition:
      'A compact, star-forming early galaxy containing millions of bright young stars. Together, dwarf galaxies supplied most of the UV photons that cleared the universe.',
  },
  {
    term: 'Quasar',
    shortTag: 'Black Hole Beacon',
    definition:
      'An intensely bright galactic core powered by a feeding supermassive black hole, firing powerful jets of radiation across vast stretches of space.',
  },
  {
    term: 'Redshift (z)',
    shortTag: 'Cosmic Clock',
    definition:
      'The stretching of light wavelengths as the universe expands. Astronomers use Redshift (z) like a time machine—larger z means older, more distant light.',
  },
  {
    term: 'Spectrometer',
    shortTag: 'Science Tool',
    definition:
      'An instrument attached to telescopes that separates light into wavelengths, revealing what gases are present and how much neutral hydrogen fog lies in the way.',
  },
  {
    term: 'Cosmic Microwave Background',
    shortTag: 'CMB Glow',
    definition:
      'The faint afterglow of the hot early universe released 380,000 years after the Big Bang—right before space cooled into the Cosmic Dark Ages.',
  },
];

export const OBSERVATION_LOG_ENTRIES: ObservationEntry[] = [
  {
    id: 'obs_first_star',
    title: 'First Light Detected',
    instrument: 'Deep-Field Infrared Imager',
    epochLabel: 'z ≈ 20 (180M yrs)',
    summary:
      'Primordial Population III stars ignite inside dark-matter halos, carving the earliest pockets of transparent ionized hydrogen.',
    unlockHint: 'Ignite your first Pop III Star Nursery',
  },
  {
    id: 'obs_percolation',
    title: 'Ionized Bubble Percolation',
    instrument: '21-cm Radio Interferometer Array',
    epochLabel: 'z ≈ 12 (370M yrs)',
    summary:
      'Radio astronomers track the faint 21-cm hum of neutral hydrogen. Gaps in that signal show expanding ionized bubbles overlapping and merging!',
    unlockHint: 'Overlap two ionization bubbles',
  },
  {
    id: 'obs_spectrometer',
    title: 'Lyman-Alpha Absorption Trough',
    instrument: 'Near-Infrared Spectrograph',
    epochLabel: 'z ≈ 10 (480M yrs)',
    summary:
      'By splitting distant starlight into a spectrum, scientists spot missing ultraviolet wavelengths—proof that neutral hydrogen fog still surrounds young galaxies.',
    unlockHint: 'Scan any cosmic tile with the Spectrometer',
  },
  {
    id: 'obs_dwarf_galaxy',
    title: 'Ultra-Faint Dwarf Galaxies',
    instrument: 'Space Infrared Observatory',
    epochLabel: 'z ≈ 9 (550M yrs)',
    summary:
      'Deep-space exposures reveal swarms of tiny, energetic dwarf galaxies. Their steady ultraviolet output does the heavy lifting of cosmic reionization.',
    unlockHint: 'Place an Early Dwarf Galaxy',
  },
  {
    id: 'obs_quasar',
    title: 'Distant Quasar Sightline',
    instrument: 'Optical / IR Quasar Survey',
    epochLabel: 'z ≈ 7 (770M yrs)',
    summary:
      'Blazing light from an ancient supermassive black hole pierces dense hydrogen clouds, illuminating the final patches of cosmic fog.',
    unlockHint: 'Place a Quasar Beacon',
  },
  {
    id: 'obs_transparent',
    title: 'Dawn of Starlight',
    instrument: 'All-Sky Cosmology Archive',
    epochLabel: 'z ≈ 5.5 (1.0B yrs)',
    summary:
      'Reionization is complete! With the neutral hydrogen fog lifted, starlight and galaxy clusters shine freely across billions of light-years.',
    unlockHint: 'Reach 100% Universe Transparency in any sector',
  },
];
