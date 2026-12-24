import type { GlossaryTerm, PillarConfig, PillarId, TutorialStep } from './types';

export const PILLAR_ORDER: PillarId[] = ['exoplanet', 'blackhole', 'sirens', 'quantum'];

export const PILLARS: Record<PillarId, PillarConfig> = {
  exoplanet: {
    id: 'exoplanet',
    index: 0,
    name: 'Exoplanet Biosignatures',
    shortName: 'Exoplanet',
    subtitle: 'Earth-2.0 Atmosphere Spectroscopy',
    accentHex: '#10b981',
    accentRgb: '16, 185, 129',
    imagePath: 'assets/sprites/panel_exoplanet.png',
    metricLabel: 'SPECTRAL BANDS',
    metricUnit: 'O₂ / H₂O / CH₄',
    realWorldTool: 'James Webb Space Telescope (JWST) Transmission Spectrograph',
    conceptTitle: 'What Are Exoplanet Biosignatures?',
    conceptSummary:
      'A biosignature is a chemical clue in a distant planet’s air—like oxygen, water vapor, and methane appearing together—that hints living things might be present.',
    conceptAnalogy:
      'Think of starlight passing through a planet’s atmosphere like sunlight shining through stained glass: each gas leaves its own unique dark barcode in the rainbow of light.',
    conceptHowItWorks:
      'When an exoplanet crosses in front of its star, our spectrograph splits the starlight into wavelengths and checks for dips matching Oxygen (O₂), Water (H₂O), and Methane (CH₄).',
    calibrationHint:
      'Align the spectrograph wave spacing and phase to sharpen the atmospheric barcode!',
    entries: [
      {
        tier: 1,
        threshold: 25,
        title: 'Water Vapor Absorption Detected',
        finding: 'Confirmed liquid-compatible H₂O vapor bands at 1.4 and 1.9 microns.',
        evidence: 'Transit depth shows a temperate cloud deck around 288 K (15 °C).',
      },
      {
        tier: 2,
        threshold: 60,
        title: 'Oxygen + Methane Disequilibrium',
        finding: 'Both O₂ and CH₄ coexist in the upper atmosphere—normally they destroy each other.',
        evidence: 'Continuous biological replenishment is the leading scientific hypothesis.',
      },
      {
        tier: 3,
        threshold: 100,
        title: 'Earth-2.0 Biosignature Confirmed',
        finding: 'Full multi-band atmospheric profile compiled for Kepler-Astrum-4d.',
        evidence: 'Ozone shield, liquid water cycle, and active biosphere markers logged.',
      },
    ],
  },
  blackhole: {
    id: 'blackhole',
    index: 1,
    name: 'VLBI Black Hole Imaging',
    shortName: 'Black Hole',
    subtitle: 'Supermassive Interferometry Array',
    accentHex: '#f59e0b',
    accentRgb: '245, 158, 11',
    imagePath: 'assets/sprites/panel_blackhole.png',
    metricLabel: 'ARRAY BASELINE',
    metricUnit: '1.3 mm VLBI',
    realWorldTool: 'Event Horizon Telescope (EHT) Global Radio Array',
    conceptTitle: 'What Is VLBI Black Hole Imaging?',
    conceptSummary:
      'VLBI (Very Long Baseline Interferometry) links radio telescopes all across Earth—and in orbit—so they act together like one giant planet-sized camera.',
    conceptAnalogy:
      'Imagine trying to spot an orange on the Moon from your backyard. A single telescope is too small, so astronomers combine dishes worldwide using atomic clocks to zoom in.',
    conceptHowItWorks:
      'Superheated gas whips around a spinning black hole at near light speed. By matching the exact radio wave timing between dishes, we reconstruct the glowing photon ring.',
    calibrationHint:
      'Synchronize the radio dish phase and frequency so all array baselines focus into one crisp image!',
    entries: [
      {
        tier: 1,
        threshold: 25,
        title: 'Atomic Clock Fringe Lock',
        finding: 'Eight global radio observatories locked to picosecond timing accuracy.',
        evidence: 'First interferometric fringes detected from the galactic core.',
      },
      {
        tier: 2,
        threshold: 60,
        title: 'Relativistic Photon Ring Mapped',
        finding: 'Bright asymmetric crescent reveals plasma orbiting close to light speed.',
        evidence: 'Doppler beaming confirms clockwise spin at 82% of maximum Kerr spin.',
      },
      {
        tier: 3,
        threshold: 100,
        title: 'Event Horizon Shadow Synthesized',
        finding: 'Direct shadow diameter matches General Relativity to within 1.8%.',
        evidence: '6.5-billion-solar-mass supermassive black hole charted in the Atlas.',
      },
    ],
  },
  sirens: {
    id: 'sirens',
    index: 2,
    name: 'Standard Sirens',
    shortName: 'Std. Sirens',
    subtitle: 'Neutron-Star Merger Expansion Sync',
    accentHex: '#06b6d4',
    accentRgb: '6, 182, 212',
    imagePath: 'assets/sprites/panel_sirens.png',
    metricLabel: 'HUBBLE DRIFT',
    metricUnit: 'km/s/Mpc',
    realWorldTool: 'LIGO / Virgo / KAGRA Gravitational-Wave Observatories',
    conceptTitle: 'What Are Cosmic Standard Sirens?',
    conceptSummary:
      'When two ultra-dense neutron stars spiral together and collide, they send out ripples in spacetime called gravitational waves—like a cosmic siren whose volume tells us how far away it is.',
    conceptAnalogy:
      'Just like you can tell how far away an ambulance is by how loud its siren sounds, astronomers measure the loudness of gravitational waves to find exact cosmic distances.',
    conceptHowItWorks:
      'We pair the gravitational-wave distance with the galaxy’s light redshift (how stretched its light is) to measure how fast our entire universe is expanding!',
    calibrationHint:
      'Match the gravitational-wave chirp frequency and phase to lock onto the neutron-star merger!',
    entries: [
      {
        tier: 1,
        threshold: 25,
        title: 'Inspiral Chirp Waveform Captured',
        finding: 'Rising spacetime ripple frequency tracked across 1,400 final orbits.',
        evidence: 'Combined binary mass calculated at 2.74 solar masses.',
      },
      {
        tier: 2,
        threshold: 60,
        title: 'Kilonova Optical Counterpart Linked',
        finding: 'Telescopes pinpointed the glowing gold-forging explosion in NGC-4993.',
        evidence: 'Host galaxy redshift measured cleanly alongside gravitational distance.',
      },
      {
        tier: 3,
        threshold: 100,
        title: 'Cosmic Expansion Rate Calibrated',
        finding: 'Multi-messenger Hubble Constant narrowed with independent siren data.',
        evidence: 'Expansion timeline of the Observable Universe verified in the Atlas.',
      },
    ],
  },
  quantum: {
    id: 'quantum',
    index: 3,
    name: 'Quantum-Gravity Frontiers',
    shortName: 'Quantum',
    subtitle: 'Planck-Scale Spacetime Interference',
    accentHex: '#8b5cf6',
    accentRgb: '139, 92, 246',
    imagePath: 'assets/sprites/panel_quantum.png',
    metricLabel: 'PLANCK COHERENCE',
    metricUnit: '10⁻³⁵ m',
    realWorldTool: 'Gamma-Ray Space Telescopes & Quantum Laser Interferometers',
    conceptTitle: 'What Is Quantum Gravity?',
    conceptSummary:
      'Today, physics has two great rulebooks: General Relativity (for giant stars and gravity) and Quantum Mechanics (for tiny atoms). Quantum Gravity seeks one unified Theory of Everything.',
    conceptAnalogy:
      'From an airplane, the ocean looks completely smooth. Zoom in close, and it’s choppy foam. Scientists test whether empty space itself looks foamy at the tiniest Planck scale!',
    conceptHowItWorks:
      'By timing ultra-high-energy gamma rays from billions of light-years away and watching laser interference patterns, we look for tiny delays caused by quantum spacetime foam.',
    calibrationHint:
      'Stabilize the quantum wave interference pattern to isolate Planck-scale signals!',
    entries: [
      {
        tier: 1,
        threshold: 25,
        title: 'Gamma-Ray Burst Arrival Timed',
        finding: 'Photons from 8 billion light-years away compared across energy bands.',
        evidence: 'Speed of light holds steady down to trillionths of a second.',
      },
      {
        tier: 2,
        threshold: 60,
        title: 'Spacetime Foam Bounds Tightened',
        finding: 'Laser cavity interference filters out thermal and seismic noise.',
        evidence: 'New precision limits placed on microscopic spacetime granularity.',
      },
      {
        tier: 3,
        threshold: 100,
        title: 'Unified Horizon Model Compiled',
        finding: 'Quantum information & black-hole entropy datasets bridged into one framework.',
        evidence: 'Grand Capstone milestone complete: Frontier physics mapped in the Atlas.',
      },
    ],
  },
};

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    term: 'Multi-Messenger Astronomy',
    pillarId: 'general',
    simpleDef:
      'Studying the universe using multiple cosmic "senses" at once—visible light, radio waves, gamma rays, and gravitational waves.',
    realWorldExample: 'Combining LIGO ripples with space telescopes to watch two neutron stars collide.',
  },
  {
    term: 'Spectroscopy',
    pillarId: 'exoplanet',
    simpleDef:
      'Splitting light into a detailed rainbow so scientists can read the chemical "barcodes" of distant planets and stars.',
    realWorldExample: 'JWST analyzing starlight passing through an exoplanet’s atmosphere.',
  },
  {
    term: 'Biosignature',
    pillarId: 'exoplanet',
    simpleDef:
      'A scientific clue—such as oxygen paired with methane—that strongly points to living organisms.',
    realWorldExample: 'Earth’s own atmosphere has abundant oxygen and methane because of plants and microbes.',
  },
  {
    term: 'Interferometry (VLBI)',
    pillarId: 'blackhole',
    simpleDef:
      'Linking telescopes far apart around the globe so they combine signals and act like one super-sharp giant telescope.',
    realWorldExample: 'The Event Horizon Telescope capturing the first direct image of a black hole.',
  },
  {
    term: 'Event Horizon',
    pillarId: 'blackhole',
    simpleDef:
      'The invisible boundary around a black hole where gravity is so strong that not even light can escape.',
    realWorldExample: 'The dark central shadow inside the glowing orange ring of M87*.',
  },
  {
    term: 'Gravitational Waves',
    pillarId: 'sirens',
    simpleDef:
      'Invisible ripples in the fabric of space and time created when massive objects like neutron stars or black holes accelerate.',
    realWorldExample: 'First directly detected by LIGO in 2015, stretching lasers by less than a proton’s width.',
  },
  {
    term: 'Redshift',
    pillarId: 'sirens',
    simpleDef:
      'The stretching of light toward redder wavelengths as distant galaxies move away from us in an expanding universe.',
    realWorldExample: 'Astronomers use redshift to measure how fast galaxies are receding.',
  },
  {
    term: 'Standard Siren',
    pillarId: 'sirens',
    simpleDef:
      'A colliding pair of neutron stars whose gravitational-wave "volume" reveals its exact distance across space.',
    realWorldExample: 'Event GW170817 gave scientists a brand-new ruler for cosmic expansion.',
  },
  {
    term: 'Planck Scale',
    pillarId: 'quantum',
    simpleDef:
      'The unimaginably tiny distance (~10⁻³⁵ meters) where gravity and quantum physics collide—far smaller than an atom.',
    realWorldExample: 'If an atom were enlarged to the size of the whole universe, the Planck length would be like a tree.',
  },
  {
    term: 'Spacetime Foam',
    pillarId: 'quantum',
    simpleDef:
      'The hypothesis that empty space is not perfectly smooth at the smallest scales, but bubbles with tiny quantum fluctuations.',
    realWorldExample: 'Tested by watching whether high-energy gamma rays from distant galaxies arrive slightly delayed.',
  },
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'welcome',
    title: 'Welcome, Chief Cosmologist!',
    body: 'You command the Astrum Multi-Messenger Observatory. Your mission: keep all four deep-space consoles in sync to synthesize the Atlas of the Observable Universe (100%) before the Mission Timer runs out.',
    highlightSelector: '.hud-bar',
    actionLabel: 'Next: Meet the 4 Consoles',
  },
  {
    id: 'consoles',
    title: 'Four Synchronized Cosmic Consoles',
    body: 'Each screen tracks a real frontier of astronomy: Exoplanet Biosignatures, VLBI Black Hole Imaging, Standard Sirens, and Quantum Gravity. While In Sync, they automatically gather discovery data and fill your Atlas!',
    highlightSelector: '.console-grid',
    actionLabel: 'Next: Handle a Signal Drift',
  },
  {
    id: 'drift',
    title: 'Alert! A Console Has Drifted',
    body: 'Periodically, cosmic interference knocks a console out of sync—turning its border pulsing red and playing a warning chime. Click the flashing Exoplanet console (or its Calibrate button) to bring it back online!',
    highlightSelector: '[data-pillar="exoplanet"]',
    actionLabel: 'Calibrate Exoplanet Now',
    requireCalibration: true,
  },
];
