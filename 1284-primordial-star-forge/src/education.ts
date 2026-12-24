import { EpochConfig, GlossaryEntry, TutorialStep, WizardContent } from './types';

export const EPOCHS: EpochConfig[] = [
  {
    id: 0,
    code: 'EPOCH I',
    name: 'Cosmic Dawn',
    ageLabel: '13.6 Billion Years Ago',
    maxMetallicityZ: 0.0,
    targetMinZ: 0.0,
    targetMaxMassSolar: 250,
    requireScan: false,
    requireHabitable: false,
    objectiveSummary:
      'Ignite a pristine Z = 0 Population III Blue Titan (~200 M☉), then Seed the nebula via Supernova to forge the first heavy elements.',
    wizardId: 'epoch_1',
  },
  {
    id: 1,
    code: 'EPOCH II',
    name: 'First Carbon & Oxygen',
    ageLabel: '13.4 Billion Years Ago',
    maxMetallicityZ: 0.0045,
    targetMinZ: 0.002,
    targetMaxMassSolar: 65,
    requireScan: false,
    requireHabitable: false,
    objectiveSummary:
      'Raise Metallicity (Z >= 0.0020) to cool the cloud below 90 K, forge a smaller Population II star, and Seed more heavy elements.',
    wizardId: 'epoch_2',
  },
  {
    id: 2,
    code: 'EPOCH III',
    name: 'Dust-Cooled Nurseries',
    ageLabel: '11.0 Billion Years Ago',
    maxMetallicityZ: 0.011,
    targetMinZ: 0.007,
    targetMaxMassSolar: 12,
    requireScan: true,
    requireHabitable: false,
    objectiveSummary:
      'Raise Metallicity (Z >= 0.0070) to drop star mass below 12 M☉, run a Habitable Zone Scan, then Seed the cosmos to reach Solar Metallicity.',
    wizardId: 'epoch_3',
  },
  {
    id: 3,
    code: 'EPOCH IV',
    name: 'Solar Birth & Living Worlds',
    ageLabel: '4.6 Billion Years Ago',
    maxMetallicityZ: 0.02,
    targetMinZ: 0.014,
    targetMaxMassSolar: 1.5,
    requireScan: true,
    requireHabitable: true,
    objectiveSummary:
      'Set Solar Metallicity (Z >= 0.0140) and balanced H/He (~71% H) to forge a long-lived Sun-like star (~1.0 M☉) and confirm a Habitable Zone!',
    wizardId: 'epoch_4',
  },
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'observe_z0',
    stepNumber: 1,
    title: 'Step 1 of 4: Pristine Metal-Free Gas',
    instruction:
      'Right now Metallicity is Z = 0.0000—only Hydrogen and Helium exist! Notice the hot Cloud Temp (~310 K) and giant Predicted Mass (~200 M☉). Adjust the H/He Ratio slider to tune the primordial mix.',
    highlightSelector: '#hydrogen-slider',
  },
  {
    id: 'ignite_pop3',
    stepNumber: 2,
    title: 'Step 2 of 4: Ignite a Blue Titan',
    instruction:
      'Your gas cloud is primed! Press IGNITE STAR to collapse this hot primordial nebula into one of the universe’s very first 200-solar-mass Population III Blue Titans.',
    highlightSelector: '#btn-ignite',
  },
  {
    id: 'seed_supernova',
    stepNumber: 3,
    title: 'Step 3 of 4: Seed the Cosmos',
    instruction:
      'Blinding blue titans live fast and die young (~2 Myr)! Press SEED NEBULA (or wait for its lifecycle bar) to trigger a Supernova and scatter the universe’s very first Carbon and Oxygen dust.',
    highlightSelector: '#btn-seed',
  },
  {
    id: 'advance_epoch',
    stepNumber: 4,
    title: 'Step 4 of 4: Watch Star Mass Drop!',
    instruction:
      'Awesome! You unlocked Carbon & Oxygen dust! Drag the Metallicity (Z) slider right to see Cooling Efficiency soar and Star Mass plunge toward cozy Sun-like stars.',
    highlightSelector: '#metallicity-slider',
  },
];

export const WIZARDS: Record<string, WizardContent> = {
  epoch_1: {
    id: 'epoch_1',
    badge: 'EPOCH I · 13.6 BILLION YEARS AGO',
    title: 'Welcome to Cosmic Dawn!',
    lead: 'Just after the Big Bang, the universe had ZERO carbon, oxygen, or iron—only pure Hydrogen and Helium gas.',
    bullets: [
      'Without heavy-element dust to radiate heat away, gas clouds stayed hot (~300 K) and could only collapse into gigantic ~200-solar-mass Population III Blue Titans.',
      'These monster stars shine millions of times brighter than our Sun—but burn out in just 2–3 million years!',
      'Your mission: forge the first Blue Titan, detonate it as a Supernova, and seed the universe with heavy elements.',
    ],
    realWorldNote:
      'Astrophysics Connection: Telescopes like JWST search the farthest galaxies for the ultraviolet glow of these metal-free Population III stars.',
    ctaLabel: 'Start Lab Mission',
  },
  shockwave: {
    id: 'shockwave',
    badge: 'COSMIC HAZARD ALERT',
    title: 'Shockwave Disruption Incoming!',
    lead: 'Electric-blue ripple distortions announce a supersonic cosmic shockwave from nearby exploding stars.',
    bullets: [
      'If a shockwave slams into an unignited gas cloud, it scatters your primordial gas and drops Cloud Stability.',
      'Click STABILIZE (or tap the nebula / press Space) to emit a gravitational containment pulse and calm the cloud.',
      'You can also time your IGNITE STAR right before impact to lock the gas into a newborn star!',
    ],
    realWorldNote:
      'Real Space Physics: Supernova shockwaves can either blow apart fragile gas clouds or compress them into new bursts of star formation.',
    ctaLabel: 'Stabilize Cloud',
  },
  epoch_2: {
    id: 'epoch_2',
    badge: 'EPOCH II · FIRST HEAVY ELEMENTS',
    title: 'Carbon & Oxygen Cooling Unlocked!',
    lead: 'Your Population III Supernova forged the universe’s very first Carbon, Oxygen, and Silicon atoms!',
    bullets: [
      'Astronomers call any element heavier than Hydrogen and Helium a "metal" (measured by Metallicity Z).',
      'Even a tiny pinch of Z = 0.0020 acts like millions of microscopic space radiators, cooling the gas cloud rapidly.',
      'Cooler gas fragments into smaller clumps—watch Predicted Star Mass drop dramatically as you slide Metallicity upward!',
    ],
    realWorldNote:
      'Real-World Lab Skill: Scientists measure a star’s Metallicity using spectroscopy—splitting starlight into a rainbow to read chemical fingerprints.',
    ctaLabel: 'Explore Cooling',
  },
  epoch_3: {
    id: 'epoch_3',
    badge: 'EPOCH III · NEW TOOL UNLOCKED',
    title: 'Habitable Zone Scanner Online!',
    lead: 'With richer cosmic dust (up to Z = 0.0110), stars shrink down to manageable sizes and rocky dust disks begin to form.',
    bullets: [
      'You have unlocked the SCAN HABITABLE ZONE tool—modeled on real exoplanet observatory workflows!',
      'After igniting a star, press SCAN HABITABLE ZONE to measure orbital temperature stability and rocky planet potential.',
      'Watch how massive stars push their Habitable Zone far outward and die too soon, while smaller stars create gentle, stable orbits.',
    ],
    realWorldNote:
      'Real-World Workflow: Exoplanet astronomers calculate the "Goldilocks Zone" where liquid water can exist on a rocky planet’s surface.',
    ctaLabel: 'Activate Scanner',
  },
  epoch_4: {
    id: 'epoch_4',
    badge: 'EPOCH IV · SOLAR METALLICITY (Z = 0.02)',
    title: 'Forge a Sun-Like Star!',
    lead: 'Billions of years of supernovae have enriched the galaxy to Solar Metallicity (Z = 0.014 – 0.020).',
    bullets: [
      'Slide Metallicity up near Z = 0.018–0.020 and tune Hydrogen near ~71–75% to cool the nebula down to ~15 K.',
      'Ignite a cozy ~1.0-solar-mass G-type star that burns calmly for 10 Billion Years!',
      'Run a Habitable Zone Scan to confirm stable temperatures and rocky planet potential for living worlds.',
    ],
    realWorldNote:
      'Our Own Story: Every carbon atom in your body and iron atom in your blood was forged inside ancient stars just like the ones you seeded!',
    ctaLabel: 'Forge Our Sun',
  },
  mission_complete: {
    id: 'mission_complete',
    badge: 'COSMIC DAWN COMPLETE!',
    title: 'A Living Star System Is Born!',
    lead: 'You guided the universe from blinding 200-solar-mass metal-free Blue Titans all the way to a cozy, long-lived Sun-like star with a stable Habitable Zone!',
    bullets: [
      'You witnessed how heavy-element cooling (Z = 0 -> Z = 0.02) transforms giant short-lived stars into planet-hosting suns.',
      'Free Lab Sandbox Mode is now unlocked: slide Metallicity and H/He freely anywhere from Z = 0.0000 to Z = 0.0200 and scan any star type!',
    ],
    realWorldNote:
      'Keep Exploring: Compare a Z = 0 Blue Titan scan against a Z = 0.02 Sun-like star scan to see the difference in lifespan and planetary stability.',
    ctaLabel: 'Enter Free Sandbox',
  },
};

export const GLOSSARY: GlossaryEntry[] = [
  {
    id: 'metallicity',
    term: 'Metallicity (Z)',
    shortTag: 'Heavy-Element Fraction',
    definition:
      'The fraction of a gas cloud or star made of elements heavier than Hydrogen and Helium—such as Carbon, Oxygen, Silicon, and Iron.',
    analogy:
      'Think of metals like tiny cooling fins in space: even a pinch (Z = 0.02, or 2%) lets a hot gas cloud shed heat and form cozy Sun-sized stars!',
  },
  {
    id: 'population_iii',
    term: 'Population III Stars',
    shortTag: 'First-Generation Titans',
    definition:
      'The very first stars born ~13.6 billion years ago from pure Hydrogen and Helium (Z = 0). They were 100–300 times heavier than our Sun and blazed electric white-blue.',
    analogy:
      'Like giant cosmic bonfires that burn super bright and hot, they ran out of fuel in just a few million years and exploded to seed the universe.',
  },
  {
    id: 'cooling_efficiency',
    term: 'Cooling Efficiency',
    shortTag: 'Heat Radiation Rate',
    definition:
      'How quickly a collapsing gas cloud can radiate away heat into space. Cooler clouds have less outward gas pressure, so gravity can break them into smaller stars.',
    analogy:
      'A hot balloon pushes outward and resists squeezing; cool the air inside and it shrinks easily into small, dense pockets.',
  },
  {
    id: 'hydrogen_helium',
    term: 'Hydrogen / Helium Ratio',
    shortTag: 'Primordial Fuel Mix',
    definition:
      'The Big Bang created roughly 75% Hydrogen and 25% Helium by mass. Stars fuse Hydrogen into Helium in their cores to shine.',
    analogy:
      'Hydrogen is a star’s main fuel tank—keeping the H/He balance near cosmic ratios keeps the nebula calm and stable during collapse.',
  },
  {
    id: 'supernova',
    term: 'Supernova',
    shortTag: 'Element-Seeding Explosion',
    definition:
      'The titanic explosion at the end of a massive star’s life. Its extreme heat fuses and blasts Carbon, Oxygen, and Iron across the galaxy.',
    analogy:
      'A cosmic dandelion puff that scatters the chemical seeds needed to build future planets, oceans, and people.',
  },
  {
    id: 'shockwave',
    term: 'Cosmic Shockwave',
    shortTag: 'Supersonic Pressure Ripple',
    definition:
      'A fast-moving ripple of energy and gas sweeping through space from nearby supernovae or galaxy collisions.',
    analogy:
      'Like a speedboat wake hitting a floating raft—without stabilization, it can scatter loose nebula gas before a star ignites.',
  },
  {
    id: 'habitable_zone',
    term: 'Habitable Zone',
    shortTag: 'Goldilocks Orbit',
    definition:
      'The orbital distance around a star where temperatures are neither boiling hot nor frozen solid, allowing liquid water on a rocky planet.',
    analogy:
      'Just like sitting at the right distance from a campfire—too close and you scorch, too far and you freeze!',
  },
  {
    id: 'solar_mass',
    term: 'Solar Mass (M☉)',
    shortTag: 'Cosmic Weight Unit',
    definition:
      'A standard astronomy unit equal to the mass of our own Sun (1.0 M☉). A 200 M☉ Blue Titan weighs as much as 200 Suns combined!',
    analogy:
      'Instead of writing 30 zeros in kilograms, astronomers measure other stars by comparing them directly to our Sun.',
  },
  {
    id: 'nuclear_fusion',
    term: 'Nuclear Fusion',
    shortTag: 'Star-Powering Engine',
    definition:
      'When gravity squeezes a star’s core so tightly that Hydrogen atoms merge into Helium, releasing tremendous light and heat.',
    analogy:
      'The engine that turns a dark, cold cloud of gas into a shining star.',
  },
];

export function getGlossaryEntry(id: string): GlossaryEntry | undefined {
  return GLOSSARY.find((g) => g.id === id);
}
