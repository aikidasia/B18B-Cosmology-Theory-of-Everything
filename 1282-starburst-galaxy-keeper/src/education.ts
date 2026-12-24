import { ConceptEntry, ConceptId, EraId, PrologueStep } from './types';

export const ERA_LABELS: Record<EraId, { name: string; subtitle: string }> = {
  prologue: {
    name: 'Era I · Guided Prologue',
    subtitle: 'Learning Galactic Gas & Starbirth Loops',
  },
  tidal_graze: {
    name: 'Era II · First Tidal Graze',
    subtitle: 'Companion Galaxy M81 Approaches',
  },
  peak_starburst: {
    name: 'Era III · 10× Starburst Boom',
    subtitle: 'Balancing Runaway Starbirth & Superwinds',
  },
  equilibrium: {
    name: 'Era IV · Superwind Equilibrium',
    subtitle: 'Holding Cosmic Balance to 1.00 Gyr',
  },
  endless: {
    name: 'Endless Observatory Mode',
    subtitle: 'Long-Term Galactic Ecology Simulation',
  },
};

export const PROLOGUE_STEPS: PrologueStep[] = [
  {
    id: 0,
    title: 'Step 1 of 4 · Tune Cosmic Gas Inflow',
    instructionDesktop:
      'Use the Gas Inflow slider (or W / S keys) to bring Gas Pressure into the healthy green zone (40–65%).',
    instructionTouch:
      'Drag the Gas Inflow slider at the bottom to raise Gas Pressure into the healthy green zone (40–65%).',
    highlightControl: 'inflow',
    conceptToUnlock: 'gas_inflow',
  },
  {
    id: 1,
    title: 'Step 2 of 4 · Ignite a Stellar Nursery',
    instructionDesktop:
      'Click "Ignite Nursery" (or press SPACE) to compress dense gas clouds into newborn blue-white stars!',
    instructionTouch:
      'Tap "Ignite Nursery" (or tap a bright gas pocket in the galaxy) to birth newborn blue-white stars!',
    highlightControl: 'nursery',
    conceptToUnlock: 'stellar_nursery',
  },
  {
    id: 2,
    title: 'Step 3 of 4 · Sweep with the Magnetic Sifter',
    instructionDesktop:
      'Click and drag directly across the glowing galaxy disk to drain rogue gas safely into deep space.',
    instructionTouch:
      'Touch and drag directly across the glowing galaxy disk to drain rogue gas safely into deep space.',
    highlightControl: 'sifter',
    conceptToUnlock: 'magnetic_sifter',
  },
  {
    id: 3,
    title: 'Step 4 of 4 · Switch Telescope Spectrum',
    instructionDesktop:
      'Switch between Visible, Infrared, and X-Ray / H-α views (top bar or keys 1–3) like a real astrophysicist.',
    instructionTouch:
      'Tap Infrared or X-Ray / H-α in the top Observatory bar to reveal hidden dust and superwind plasma.',
    highlightControl: 'spectrum',
    conceptToUnlock: 'spectrum_view',
  },
];

export const CONCEPTS: Record<ConceptId, ConceptEntry> = {
  gas_inflow: {
    id: 'gas_inflow',
    title: 'Cosmic Gas Inflow',
    tag: 'FUEL FOR STARS',
    summary:
      'Galaxies are like giant living ecosystems powered by cold hydrogen gas. Fresh gas flows into the galaxy disk and builds up Gas Pressure at the core.',
    realWorld:
      'Astronomers measure cold molecular hydrogen (H₂) flowing into galaxies using radio telescopes. Without fresh gas, a galaxy runs out of fuel to make new stars!',
    tip: 'Keep Gas Pressure near 40–68% for steady starbirth. Above 85%, pressure becomes explosive!',
    accent: '#38bdf8',
  },
  stellar_nursery: {
    id: 'stellar_nursery',
    title: 'Stellar Nursery',
    tag: 'STARBIRTH',
    summary:
      'When dense clouds of gas collapse under gravity, they ignite into a Stellar Nursery—a blazing cluster of hundreds of newborn blue-white stars.',
    realWorld:
      'The Cigar Galaxy (M82) contains super star clusters over 100 times more massive than normal clusters in our Milky Way.',
    tip: 'Igniting nurseries converts excess gas into Starburst Rate and Score—but massive stars also live fast and soon trigger Supernova Feedback!',
    accent: '#60a5fa',
  },
  magnetic_sifter: {
    id: 'magnetic_sifter',
    title: 'Magnetic Sifter',
    tag: 'CONTAINMENT TOOL',
    summary:
      'Your orbital Magnetic Sifter channels rogue gas pockets safely out of the galactic core and into deep space before pressure peaks.',
    realWorld:
      'In real galaxies, magnetic fields thread through ionized gas clouds, guiding how plasma moves and escapes along galactic halos.',
    tip: 'Click or touch and drag across bright gas pockets in the disk whenever Gas Pressure climbs too high!',
    accent: '#2dd4bf',
  },
  spectrum_view: {
    id: 'spectrum_view',
    title: 'Multi-Wavelength Astronomy',
    tag: 'REAL OBSERVATORY',
    summary:
      'Real astronomers look beyond Visible light! Infrared sees through thick dust to spot warm gas clouds, while X-Ray & H-α reveal million-degree superwind plasma.',
    realWorld:
      'NASA combined Hubble (Visible), Spitzer/Webb (Infrared), and Chandra (X-Ray) images of M82 to map its full starburst engine.',
    tip: 'Use Infrared to spot hidden rogue gas pockets clearly, and X-Ray / H-α to monitor Supernova Feedback shockwaves.',
    accent: '#a78bfa',
  },
  tidal_gravity: {
    id: 'tidal_gravity',
    title: 'Tidal Gravity Surge (M81 Flyby)',
    tag: 'COSMIC ENCOUNTER',
    summary:
      'When nearby spiral galaxy M81 swings past, its gravity tugs on our galaxy’s gas—slamming clouds inward and causing a sudden surge in Gas Pressure!',
    realWorld:
      'Roughly 100 million years ago, a close flyby by M81 triggered M82’s real-life starburst explosion—making it form stars 10× faster than the Milky Way.',
    tip: 'Lower Gas Inflow and sweep with the Magnetic Sifter while M81 is passing close!',
    accent: '#fbbf24',
  },
  starburst: {
    id: 'starburst',
    title: '10× Starburst Boom',
    tag: 'EXTREME STARBIRTH',
    summary:
      'A Starburst happens when a galaxy forms new stars at 10 times its normal pace! The disk blazes with sapphire-blue OB star clusters.',
    realWorld:
      'While the Milky Way makes ~1–2 Sun-sized stars per year, M82’s core churns out roughly 10 solar masses of new stars every single year.',
    tip: 'High Starburst Rate earns huge Ecosystem Score—just watch Supernova Feedback so it does not boil over!',
    accent: '#38bdf8',
  },
  supernova_feedback: {
    id: 'supernova_feedback',
    title: 'Supernova Feedback',
    tag: 'SELF-REGULATION',
    summary:
      'Giant newborn stars burn bright and die young in fiery Supernova explosions. Overlapping shockwaves heat the core and push back against incoming gas.',
    realWorld:
      'In M82’s starburst core, a massive star explodes as a supernova roughly once every 10 to 30 years!',
    tip: 'Moderate Supernova Feedback is healthy, but if Gas Pressure or Feedback hits critical levels, a Blowout erupts!',
    accent: '#fb923c',
  },
  bipolar_superwind: {
    id: 'bipolar_superwind',
    title: 'Crimson Bipolar Superwinds',
    tag: 'GALACTIC FOUNTAIN',
    summary:
      'When gas pressure overloads, overlapping supernovae blow giant crimson gas fountains straight out the top and bottom of the galaxy disk at millions of miles per hour!',
    realWorld:
      'M82’s iconic red H-alpha plumes stretch over 20,000 light-years above and below its disk—visible as glowing crimson hydrogen filaments.',
    tip: 'Sift rogue gas and dial down Gas Inflow immediately to calm the crimson core glare and save Ecosystem Stability.',
    accent: '#f43f5e',
  },
  quenching: {
    id: 'quenching',
    title: 'Starbirth Quenching',
    tag: 'ECOSYSTEM SHUTDOWN',
    summary:
      'After a massive Supernova Blowout blasts away the core’s gas, the galaxy is temporarily "quenched"—too empty and turbulent to birth new stars.',
    realWorld:
      'Galactic superwinds are nature’s thermostat: by blowing gas out into intergalactic space, starburst galaxies eventually shut down their own star formation.',
    tip: 'During Quenching, raise Gas Inflow gently so fresh hydrogen can refill the disk and restart the cycle!',
    accent: '#e879f9',
  },
  equilibrium: {
    id: 'equilibrium',
    title: 'Cosmic Ecosystem Balance',
    tag: '1.00 BILLION YEARS',
    summary:
      'By balancing gas inflow, stellar nurseries, and supernova winds, you kept the galaxy thriving across a full billion years of cosmic evolution!',
    realWorld:
      'Astrophysicists call this the "baryon cycle"—the grand recycling loop of gas, stars, and superwinds that shapes every galaxy in the universe.',
    tip: 'You can keep exploring in Endless Observatory Mode or start a fresh simulation anytime.',
    accent: '#34d399',
  },
};
