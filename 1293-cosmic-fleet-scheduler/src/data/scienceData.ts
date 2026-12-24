import type {
  MysteryTemplate,
  ObservatoryConfig,
  ObservatoryId,
  ScienceConceptCard,
  ScienceConceptId,
} from '../types';

export const OBSERVATORIES: ObservatoryConfig[] = [
  {
    id: 'rubin',
    name: 'Vera Rubin',
    shortName: 'RUBIN',
    wavelengthLabel: 'Wide-Field Optical',
    signalShort: 'Sky Survey',
    colorHex: '#38bdf8',
    colorInt: 0x38bdf8,
    spriteKey: 'obs_rubin',
    vulnerableToFlare: true,
    plainDescription:
      'A giant wide-angle ground telescope in Chile that photographs the entire visible southern sky every few nights, spotting millions of sudden changes.',
    realWorldFact:
      'Vera C. Rubin Observatory triggers up to 10 million nightly cosmic alerts so other telescopes know where to look.',
    hubAngleDeg: -90,
  },
  {
    id: 'hubble',
    name: 'Hubble',
    shortName: 'HUBBLE',
    wavelengthLabel: 'Optical & UV',
    signalShort: 'Sharp Optical/UV',
    colorHex: '#818cf8',
    colorInt: 0x818cf8,
    spriteKey: 'obs_hubble',
    vulnerableToFlare: true,
    plainDescription:
      'Orbits above Earth’s blurry atmosphere to capture razor-sharp visible and ultraviolet snapshots of nebulae, galaxies, and star explosions.',
    realWorldFact:
      'Hubble has orbited Earth for over 30 years, taking more than 1.6 million observations.',
    hubAngleDeg: -30,
  },
  {
    id: 'jwst',
    name: 'JWST',
    shortName: 'JWST',
    wavelengthLabel: 'Deep Infrared',
    signalShort: 'Infrared Spectra',
    colorHex: '#fbbf24',
    colorInt: 0xfbbf24,
    spriteKey: 'obs_jwst',
    vulnerableToFlare: true,
    plainDescription:
      'Uses a giant golden mirror and sunshield to sense faint heat (infrared light), peering straight through cosmic dust to study baby galaxies and exoplanets.',
    realWorldFact:
      'The James Webb Space Telescope sits 1.5 million km from Earth so its sunshield keeps its sensors super cold.',
    hubAngleDeg: 30,
  },
  {
    id: 'chandra',
    name: 'Chandra',
    shortName: 'CHANDRA',
    wavelengthLabel: 'High-Energy X-Ray',
    signalShort: 'X-Ray Gas',
    colorHex: '#c084fc',
    colorInt: 0xc084fc,
    spriteKey: 'obs_chandra',
    vulnerableToFlare: false,
    plainDescription:
      'Detects invisible high-energy X-rays from superheated gas swirling around black holes, neutron stars, and exploding stars. Immune to optical solar blinding!',
    realWorldFact:
      'Chandra’s barrel-shaped mirrors gently skim X-rays like skipping stones across a pond.',
    hubAngleDeg: 90,
  },
  {
    id: 'roman',
    name: 'Roman',
    shortName: 'ROMAN',
    wavelengthLabel: 'Wide-Field Infrared',
    signalShort: 'Dark Energy Grid',
    colorHex: '#fb923c',
    colorInt: 0xfb923c,
    spriteKey: 'obs_roman',
    vulnerableToFlare: true,
    plainDescription:
      'Has Hubble’s sharpness with a view 100× wider in infrared, mapping billions of galaxies and gravitational lenses to investigate mysterious dark energy.',
    realWorldFact:
      'The Nancy Grace Roman Space Telescope will survey huge swaths of sky to measure how fast the universe is expanding.',
    hubAngleDeg: 150,
  },
  {
    id: 'lisa',
    name: 'LISA',
    shortName: 'LISA',
    wavelengthLabel: 'Gravitational Waves',
    signalShort: 'Gravity Ripples',
    colorHex: '#34d399',
    colorInt: 0x34d399,
    spriteKey: 'obs_lisa',
    vulnerableToFlare: false,
    plainDescription:
      'Three spacecraft flying in a million-kilometer laser triangle that listens to ripples in space itself from colliding supermassive black holes. Immune to solar flares!',
    realWorldFact:
      'LISA (Laser Interferometer Space Antenna) detects spacetime ripples even when colliding black holes emit zero light.',
    hubAngleDeg: -150,
  },
];

export const OBSERVATORY_MAP: Record<ObservatoryId, ObservatoryConfig> =
  OBSERVATORIES.reduce((acc, obs) => {
    acc[obs.id] = obs;
    return acc;
  }, {} as Record<ObservatoryId, ObservatoryConfig>);

export const MYSTERY_TEMPLATES: MysteryTemplate[] = [
  {
    id: 'supernova_flash',
    name: 'Supernova Shockwave',
    category: 'Exploding Star',
    rewardHours: 11,
    rewardScore: 300,
    discoverySummary: 'Tracked a massive star explosion from initial optical flash to glowing ultraviolet debris.',
    steps: [
      {
        observatory: 'rubin',
        alertTitle: 'Sudden Brightening in Distant Galaxy',
        clueText: 'Wide-field sky patrol spotted a brand-new point of visible light.',
        hourCost: 3,
        scanSeconds: 3.0,
      },
      {
        observatory: 'hubble',
        alertTitle: 'UV Shockwave Zoom-In',
        clueText: 'Follow up with sharp optical & UV imaging to measure the expanding shell.',
        hourCost: 4,
        scanSeconds: 3.4,
      },
    ],
  },
  {
    id: 'black_hole_merger',
    name: 'Supermassive Black-Hole Merger',
    category: 'Multi-Messenger Giant',
    rewardHours: 15,
    rewardScore: 520,
    discoverySummary: 'Heard two giant black holes collide in gravity waves, then saw their hot X-ray gas and dusty infrared glow!',
    steps: [
      {
        observatory: 'lisa',
        alertTitle: 'Spacetime Chirp Detected',
        clueText: 'Low-frequency gravitational-wave ripples from two spiraling black holes.',
        hourCost: 3,
        scanSeconds: 3.2,
      },
      {
        observatory: 'chandra',
        alertTitle: 'Superheated X-Ray Disk',
        clueText: 'Map million-degree X-ray plasma swirling around the merger site.',
        hourCost: 4,
        scanSeconds: 3.5,
      },
      {
        observatory: 'jwst',
        alertTitle: 'Infrared Dust Spectrum',
        clueText: 'Peer through thick host-galaxy dust to measure the merged core.',
        hourCost: 4,
        scanSeconds: 3.8,
      },
    ],
  },
  {
    id: 'kilonova_gold',
    name: 'Kilonova Gold Forge',
    category: 'Neutron Star Collision',
    rewardHours: 14,
    rewardScore: 480,
    discoverySummary: 'Caught two neutron stars colliding and forging heavy elements like gold and platinum!',
    steps: [
      {
        observatory: 'lisa',
        alertTitle: 'Gravity-Wave Spiral Signal',
        clueText: 'Dense neutron stars racing together send ripples across space.',
        hourCost: 3,
        scanSeconds: 3.1,
      },
      {
        observatory: 'rubin',
        alertTitle: 'Rapid Sky Pinpoint',
        clueText: 'Sweep the wide sky region to pinpoint the fading optical flash.',
        hourCost: 3,
        scanSeconds: 3.0,
      },
      {
        observatory: 'jwst',
        alertTitle: 'Heavy-Element Infrared Glow',
        clueText: 'Analyze infrared spectra to confirm freshly forged gold atoms.',
        hourCost: 4,
        scanSeconds: 3.6,
      },
    ],
  },
  {
    id: 'dark_energy_lens',
    name: 'Dark-Energy Lensing Web',
    category: 'Cosmic Expansion',
    rewardHours: 14,
    rewardScore: 460,
    discoverySummary: 'Mapped how invisible dark matter bends distant starlight and measured cosmic expansion.',
    steps: [
      {
        observatory: 'roman',
        alertTitle: 'Wide-Field Galaxy Arc Grid',
        clueText: 'Wide infrared survey finds warped galaxy arcs bent by gravity.',
        hourCost: 3,
        scanSeconds: 3.2,
      },
      {
        observatory: 'hubble',
        alertTitle: 'High-Res Einstein Ring',
        clueText: 'Capture crisp visible-light detail of the gravitational lens.',
        hourCost: 4,
        scanSeconds: 3.4,
      },
      {
        observatory: 'jwst',
        alertTitle: 'Deep Redshift Spectrum',
        clueText: 'Measure the exact infrared distance of the background galaxy.',
        hourCost: 4,
        scanSeconds: 3.6,
      },
    ],
  },
  {
    id: 'quasar_jet',
    name: 'Blazing Quasar Jet',
    category: 'Active Galaxy Core',
    rewardHours: 13,
    rewardScore: 440,
    discoverySummary: 'Captured a relativistic jet blasting out of a feeding supermassive black hole.',
    steps: [
      {
        observatory: 'chandra',
        alertTitle: 'X-Ray Flare Spike',
        clueText: 'Intense high-energy X-rays erupt from a distant galaxy nucleus.',
        hourCost: 4,
        scanSeconds: 3.3,
      },
      {
        observatory: 'rubin',
        alertTitle: 'Nightly Optical Flare Check',
        clueText: 'Compare against nightly sky snapshots to track brightness.',
        hourCost: 3,
        scanSeconds: 2.9,
      },
      {
        observatory: 'hubble',
        alertTitle: 'UV Jet Structure Map',
        clueText: 'Resolve fine knots inside the glowing ultraviolet particle jet.',
        hourCost: 4,
        scanSeconds: 3.4,
      },
    ],
  },
  {
    id: 'rogue_exoplanet',
    name: 'Rogue Exoplanet Microlens',
    category: 'Free-Floating World',
    rewardHours: 11,
    rewardScore: 340,
    discoverySummary: 'Spotted a wandering planet drifting between stars without a sun of its own!',
    steps: [
      {
        observatory: 'roman',
        alertTitle: 'Brief Starlight Magnification',
        clueText: 'Wide infrared grid catches a passing planet briefly magnifying a star.',
        hourCost: 3,
        scanSeconds: 3.1,
      },
      {
        observatory: 'jwst',
        alertTitle: 'Cold-World Infrared Check',
        clueText: 'Detect faint thermal infrared glow from the drifting planet’s clouds.',
        hourCost: 4,
        scanSeconds: 3.5,
      },
    ],
  },
  {
    id: 'tidal_disruption',
    name: 'Star Torn by Black Hole',
    category: 'Tidal Disruption Event',
    rewardHours: 14,
    rewardScore: 470,
    discoverySummary: 'Witnessed a wandering star stretched into glowing ribbons as it grazed a giant black hole.',
    steps: [
      {
        observatory: 'rubin',
        alertTitle: 'Core Flash in Quiet Galaxy',
        clueText: 'Wide-field optical survey catches a sudden bright flash at a galaxy center.',
        hourCost: 3,
        scanSeconds: 3.0,
      },
      {
        observatory: 'chandra',
        alertTitle: 'Hot Accretion X-Rays',
        clueText: 'Confirm X-ray emission from superheated star debris spiraling inward.',
        hourCost: 4,
        scanSeconds: 3.5,
      },
      {
        observatory: 'jwst',
        alertTitle: 'Dust Echo in Infrared',
        clueText: 'Measure warm surrounding dust lit up by the flare.',
        hourCost: 4,
        scanSeconds: 3.6,
      },
    ],
  },
  {
    id: 'white_dwarf_hum',
    name: 'Binary White-Dwarf Hum',
    category: 'Stellar Remnants',
    rewardHours: 11,
    rewardScore: 350,
    discoverySummary: 'Paired gravitational waves with X-rays to weigh two ultra-dense white dwarf stars orbiting in minutes.',
    steps: [
      {
        observatory: 'lisa',
        alertTitle: 'Steady Gravity-Wave Hum',
        clueText: 'Continuous spacetime ripples from two compact stars whipping around each other.',
        hourCost: 3,
        scanSeconds: 3.2,
      },
      {
        observatory: 'chandra',
        alertTitle: 'X-Ray Mass Transfer',
        clueText: 'Hot X-ray glow shows gas siphoning between the twin stars.',
        hourCost: 4,
        scanSeconds: 3.4,
      },
    ],
  },
];

export const CONCEPT_CARDS: Record<ScienceConceptId, ScienceConceptCard> = {
  multi_messenger: {
    id: 'multi_messenger',
    eyebrow: 'Concept Unlocked · Multi-Messenger Astronomy',
    title: 'Teaming Up Across Light & Gravity!',
    body: 'Each telescope sees only one slice of the universe—like visible light, heat (infrared), X-rays, or gravity ripples. When you link follow-up alerts from the same cosmic event across different observatories, you complete a Multi-Messenger Chain and earn bonus Observation Hours back!',
    realWorld:
      'In real astronomy, Vera Rubin sends rapid sky alerts within 60 seconds so telescopes like Hubble, JWST, and Chandra can swivel and solve cosmic mysteries together.',
  },
  solar_flare: {
    id: 'solar_flare',
    eyebrow: 'Space Weather Alert · Solar Flare',
    title: 'Why Solar Flares Blind Optical & IR Sensors',
    body: 'A Solar Flare blasts bright light and charged particles from the Sun. Sensitive optical and infrared telescopes (Vera Rubin, Hubble, JWST, Roman) must close shutters and enter safe mode until you route them through the Backup-Power Maintenance Queue (costs 4 hours). Meanwhile, Chandra (X-ray) and LISA (gravitational waves) keep running!',
    realWorld:
      'Real mission schedulers monitor space-weather forecasts daily to protect delicate mirrors and detectors during solar storms.',
  },
  symposium: {
    id: 'symposium',
    eyebrow: 'Milestone · Global Science Symposium',
    title: 'Global Symposium Bonus Active!',
    body: 'You solved 3 cosmic mysteries! Scientists across the Consortium are sharing data and calibrating every observatory. For the next 18 seconds, all six observatories collect data and complete repairs at 2× speed, plus you earned +6 bonus Observation Hours!',
    realWorld:
      'International astronomy symposia unite ground and space teams so breakthroughs from one mission speed up discoveries across the entire fleet.',
  },
  gravitational_waves: {
    id: 'gravitational_waves',
    eyebrow: 'Concept Unlocked · Gravitational Waves',
    title: 'Listening to Ripples in Space with LISA',
    body: 'Massive objects like colliding black holes stretch and squeeze the fabric of space itself, creating invisible Gravitational Waves. LISA uses laser beams between three spacecraft to measure these tiny ripples—even when no light escapes!',
    realWorld:
      'Because gravity passes straight through dust clouds and stars, LISA acts like cosmic ears that alert light-based telescopes where to look next.',
  },
};

export function getConsortiumRank(mysteriesSolved: number): string {
  if (mysteriesSolved >= 12) return 'Chief Consortium Astrophysicist';
  if (mysteriesSolved >= 8) return 'Deep-Space Director';
  if (mysteriesSolved >= 5) return 'Multi-Messenger Lead';
  if (mysteriesSolved >= 2) return 'Orbital Coordinator';
  return 'Junior Scheduler';
}
