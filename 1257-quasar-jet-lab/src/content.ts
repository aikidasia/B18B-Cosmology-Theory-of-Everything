import type { ConceptDef, ConceptId, GlossaryEntry, MissionDef, TutorialStepDef } from './types';

export const RANKS = [
  { name: 'Observatory Intern', minScore: 0 },
  { name: 'Junior Astrophysicist', minScore: 250 },
  { name: 'AGN Specialist', minScore: 650 },
  { name: 'Relativistic Jet Director', minScore: 1200 },
  { name: 'Quasar Master', minScore: 2000 },
];

export const ANGLE_PRESETS = {
  blazar: 5,
  quasar: 52,
  seyfert: 84,
} as const;

export const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    title: '1. Feed the Accretion Disk',
    body: 'Raise Gas Inflow to ~65–80% so spiraling superheated plasma glows golden near the Eddington sweet spot.',
    check: (s) => s.gasInflow >= 58 && s.gasInflow <= 88,
  },
  {
    title: '2. Twist the Magnetic Field',
    body: 'Adjust Magnetic Field Twist into the ~60–78% collimation band to focus the twin violet plasma jets.',
    check: (s) => s.jetAlignment >= 72 && s.hazard === 'none' && s.magneticTwist >= 52,
  },
  {
    title: '3. Launch Relativistic Jets!',
    body: 'Hold steady until Jet Charge reaches 75%+, then press LAUNCH JET (or Space) to blast plasma across the galaxy!',
    check: (s) => s.jetsLaunched >= 1,
  },
  {
    title: '4. Explore AGN Unification',
    body: 'Switch Viewing Angle to Blazar (5°) and Seyfert (84°) to see how one black hole looks like three cosmic objects!',
    check: (s) => s.anglesObserved.length >= 3,
  },
];

export const MISSIONS: MissionDef[] = [
  {
    id: 'first_jet',
    title: 'Ignite Twin Relativistic Jets',
    description: 'Balance inflow & magnetic twist to launch your first collimated jet.',
    reward: 150,
    check: (s) => s.jetsLaunched >= 1,
  },
  {
    id: 'unification_survey',
    title: 'AGN Unification Survey',
    description: 'Observe the same AGN from Blazar, Quasar, and Seyfert angles.',
    reward: 200,
    check: (s) => s.anglesObserved.length >= 3,
  },
  {
    id: 'galaxy_feedback',
    title: 'Regulate Host Galaxy Stars',
    description: 'Launch jets to fill Galaxy Feedback to 100% and balance star formation.',
    reward: 250,
    check: (s) => s.galaxyFeedbackCount >= 1,
  },
  {
    id: 'eddington_mastery',
    title: 'TON 618 Power Output',
    description: 'Launch 4 relativistic jets while maintaining high efficiency.',
    reward: 350,
    check: (s) => s.jetsLaunched >= 4,
  },
  {
    id: 'cosmic_feedback_loop',
    title: 'Cosmic Feedback Architect',
    description: 'Trigger 3 Galaxy Feedback pulses to shape an entire host galaxy.',
    reward: 500,
    check: (s) => s.galaxyFeedbackCount >= 3,
  },
];

export const CONCEPT_POPUPS: Record<ConceptId, ConceptDef> = {
  eddington_limit: {
    id: 'eddington_limit',
    eyebrow: 'ASTROPHYSICS CONCEPT',
    title: 'The Eddington Luminosity Limit',
    body: 'As gas spirals into a supermassive black hole, friction heats it so fiercely that up to 40% of its mass turns directly into light—50 times more efficient than nuclear fusion inside stars! The Eddington Limit is the maximum brightness where outward light pressure balances inward gravity.',
    whyItMatters: 'Keep luminosity between 65% and 95% of the Eddington Limit for maximum jet power without blowing your fuel away.',
    realWorldTool: 'Real-World Tool: Chandra X-ray Observatory measures high-energy accretion glow from quasars billions of light-years away.',
  },
  radiation_spike: {
    id: 'radiation_spike',
    eyebrow: 'HAZARD DETECTED',
    title: 'Radiation Pressure Blowout!',
    body: 'Your accretion disk grew brighter than 100% of the Eddington Limit! Light itself carries momentum—when radiation pressure overwhelms gravity, a blinding wind blasts infalling gas away and temporarily starves the black hole.',
    whyItMatters: 'Lower Gas Inflow below 75% to let gravity pull fresh golden plasma back into a stable orbit.',
    realWorldTool: 'Real-World Tool: Astronomers detect these "quasar winds" using ultraviolet spectrographs on the Hubble Space Telescope.',
  },
  magnetic_shear: {
    id: 'magnetic_shear',
    eyebrow: 'HAZARD DETECTED',
    title: 'Magnetic Shear Instability!',
    body: 'A spinning black hole twists magnetic field lines into tight cosmic springs that funnel plasma into twin jets. If you over-twist or misalign the field, magnetic shear kinks and snaps the lines, wobbling the jets off-target.',
    whyItMatters: 'Ease Magnetic Field Twist back toward the middle-high sweet spot (~60–78%) to restore crisp jet collimation.',
    realWorldTool: 'Real-World Tool: The Event Horizon Telescope (EHT) maps polarized light to trace twisted magnetic fields right next to black holes.',
  },
  blazar_view: {
    id: 'blazar_view',
    eyebrow: 'AGN UNIFICATION • 5° VIEW',
    title: 'Blazar: Looking Down the Barrel',
    body: 'You are viewing the exact same black hole almost straight down its blazing-violet relativistic jet! Because plasma races toward Earth at ~99.9% the speed of light, Einstein’s relativistic beaming makes the jet appear wildly brighter and rapidly flickering.',
    whyItMatters: 'Blazars can outshine entire trillion-star galaxies because their light is focused directly at our telescopes like a cosmic lighthouse.',
    realWorldTool: 'Real-World Tool: NASA’s Fermi Gamma-ray Space Telescope tracks blazing gamma-ray flares from blazars across the universe.',
  },
  seyfert_view: {
    id: 'seyfert_view',
    eyebrow: 'AGN UNIFICATION • 84° VIEW',
    title: 'Seyfert: Edge-On Through the Dusty Torus',
    body: 'From the side, a thick, donut-shaped cloud of cosmic dust and gas—the molecular torus—partially hides the bright central accretion disk and jet base. Only the outer glowing plasma cones and distant jet lobes peek above and below the dust.',
    whyItMatters: 'Quasars, Blazars, and Seyfert galaxies are not different monsters—they are the same Active Galactic Nucleus viewed from different angles!',
    realWorldTool: 'Real-World Tool: The James Webb Space Telescope (JWST) uses infrared vision to peer right through these dusty molecular tori.',
  },
  galaxy_feedback: {
    id: 'galaxy_feedback',
    eyebrow: 'COSMIC MILESTONE',
    title: 'Galaxy Feedback & Star Formation',
    body: 'Your twin relativistic jets just pumped energy millions of light-years into the surrounding host galaxy! By gently heating cold intergalactic gas clouds, a feeding black hole prevents runaway star-formation crashes and regulates how galaxies grow.',
    whyItMatters: 'Even though a supermassive black hole is tiny compared to its galaxy, its jets act like a cosmic thermostat for hundreds of billions of stars.',
    realWorldTool: 'Real-World Tool: Radio arrays like the Very Large Array (VLA) map giant violet-coded radio lobes carving cavities in galaxy clusters.',
  },
};

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Supermassive Black Hole (SMBH)',
    definition: 'A gravitational giant weighing millions to tens of billions of Suns (like TON 618 at ~66 billion solar masses) sitting at the heart of a galaxy. Its event horizon emits no light of its own.',
    realTool: 'Event Horizon Telescope (EHT)',
  },
  {
    term: 'Accretion Disk (40% Efficiency)',
    definition: 'A swirling, superheated disk of gas spiraling toward a black hole. Friction converts up to 40% of infalling mass into pure light—over 50× more efficient than nuclear fusion in stars (0.7%).',
    realTool: 'Chandra X-ray Observatory',
  },
  {
    term: 'Eddington Luminosity Limit',
    definition: 'The brightness ceiling where outward pressure from light balances inward gravitational pull. Exceeding 100% triggers radiation pressure winds that blow fuel away.',
    realTool: 'Hubble Space Telescope Spectrograph',
  },
  {
    term: 'Relativistic Jets',
    definition: 'Twin narrow beams of ionized plasma accelerated by twisted magnetic fields to nearly the speed of light, stretching millions of light-years beyond the host galaxy.',
    realTool: 'Very Large Array (VLA) Radio Telescopes',
  },
  {
    term: 'Magnetic Collimation & Shear',
    definition: 'Spinning spacetime winds magnetic field lines into a tight helix that focuses plasma into jets. Over-twisting causes magnetic shear kinks that destabilize the beam.',
    realTool: 'EHT Polarimetric Imaging',
  },
  {
    term: 'AGN Unification (Blazar / Quasar / Seyfert)',
    definition: 'One unified model explaining why Active Galactic Nuclei look so different from Earth: head-on = Blazar, angled = Quasar, edge-on through dust = Seyfert.',
    realTool: 'Fermi Gamma-ray & JWST Infrared',
  },
  {
    term: 'Dusty Molecular Torus',
    definition: 'A thick, warm donut of cosmic dust and molecular gas orbiting outside the accretion disk that blocks our direct view of the core when seen edge-on.',
    realTool: 'James Webb Space Telescope (JWST)',
  },
  {
    term: 'Galaxy Feedback',
    definition: 'Energy and winds from black hole jets heating surrounding gas clouds across the host galaxy, acting as a thermostat that regulates new star formation.',
    realTool: 'ALMA & Chandra Cluster Surveys',
  },
];
