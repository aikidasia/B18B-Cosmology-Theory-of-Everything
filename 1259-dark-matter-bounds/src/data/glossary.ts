import type { GlossaryEntry, MissionStepDef, TutorialStep } from '../types';

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    badge: 'STEP 1 OF 3 • BRIEFING',
    title: 'Welcome, Dark-Matter Theorist!',
    body: 'Most black holes form when giant stars die. But Primordial Black Holes (PBHs) could have formed in the very first second after the Big Bang—from ultra-dense ripples in early cosmic plasma! They could be as light as an asteroid or as heavy as a star.',
    highlightTarget: 'none',
  },
  {
    badge: 'STEP 2 OF 3 • THE PLOT',
    title: 'How to Read the Exclusion Plot',
    body: 'The horizontal axis shows Black Hole Mass on a powers-of-ten scale (each step is 10× heavier, from Mount Everest to the Sun). The vertical axis shows f_PBH—what percent of all Dark Matter those black holes could make up. The top line (10⁰ = 100%) means they explain ALL Dark Matter!',
    highlightTarget: 'plot',
  },
  {
    badge: 'STEP 3 OF 3 • YOUR AUDIT',
    title: 'Overlay Real Data to Find What’s Left',
    body: 'Toggle real telescope limits on the right panel to shade out impossible black hole masses. Anything shaded is RULED OUT by real observations. Your goal: isolate the narrow unshaded asteroid-mass window and place a probe inside it!',
    highlightTarget: 'constraints',
  },
];

export const MISSION_STEPS: MissionStepDef[] = [
  {
    step: 1,
    title: 'Rule Out Evaporating Black Holes',
    instruction: 'Enable the Hawking Radiation overlay to shade out tiny black holes (< 10¹⁷ g).',
    touchInstruction: 'Tap Hawking Radiation below to rule out tiny black holes (< 10¹⁷ g).',
    targetConstraint: 'hawking',
    hint: 'Click the coral "Hawking Radiation" card to apply Fermi/INTEGRAL gamma-ray limits.',
  },
  {
    step: 2,
    title: 'Rule Out Star-Blinking Giants',
    instruction: 'Enable Microlensing Surveys to shade out Moon-to-Sun mass black holes (10²³–10³⁴ g).',
    touchInstruction: 'Tap Microlensing Surveys to rule out Moon-to-Sun masses (10²³–10³⁴ g).',
    targetConstraint: 'microlensing',
    hint: 'Click the cyan "Microlensing Surveys" card to overlay Subaru HSC & OGLE star-blink limits.',
  },
  {
    step: 3,
    title: 'Rule Out Early-Universe Distortions',
    instruction: 'Enable CMB Distortions to shade out super-heavy black holes (> 10³⁴ g).',
    touchInstruction: 'Tap CMB Distortions to rule out giant black holes (> 10³⁴ g).',
    targetConstraint: 'cmb',
    hint: 'Click the amber "CMB Distortions" card to apply Planck satellite limits.',
  },
  {
    step: 4,
    title: 'Pinpoint the Viable Window',
    instruction: 'Click inside the unshaded emerald Asteroid-Mass Window near 100% Dark Matter, then submit your audit.',
    touchInstruction: 'Tap inside the glowing emerald Asteroid-Mass Window near 100% DM, then tap Submit.',
    hint: 'Look between 10¹⁷ g and 10²³ g near the top line (f_PBH = 100%)—that’s the open asteroid-mass window!',
  },
];

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Primordial Black Hole (PBH)',
    category: 'Core Concept',
    plainDefinition:
      'A hypothetical black hole formed in the first fraction of a second after the Big Bang—before any stars existed—when extra-dense pockets of hot plasma collapsed under their own gravity.',
    funFact: 'Unlike star-born black holes, PBHs can be as light as a mountain or an asteroid!',
  },
  {
    term: 'Dark Matter',
    category: 'Core Concept',
    plainDefinition:
      'Invisible matter that makes up about 85% of all matter in the universe. We can’t see it with light, but we know it’s there because its gravity holds galaxies together.',
    funFact: 'Scientists still don’t know if Dark Matter is made of tiny new particles, PBHs, or something else.',
  },
  {
    term: 'Dark Matter Fraction (f_PBH)',
    category: 'Plot Reading',
    plainDefinition:
      'The fraction of the universe’s total Dark Matter that could be made of Primordial Black Holes. f_PBH = 1 means 100% of Dark Matter; 0.01 means just 1%.',
    funFact: 'To solve the Dark Matter mystery completely, a mass window needs to stay open all the way up to f_PBH = 1!',
  },
  {
    term: 'Exclusion Plot',
    category: 'Plot Reading',
    plainDefinition:
      'A scientific map where shaded regions show hypotheses that real telescope measurements have already proven impossible, leaving white/unshaded regions still worth investigating.',
    funFact: 'Physicists use exclusion plots every day to narrow down where new discoveries could be hiding.',
  },
  {
    term: 'Logarithmic Scale (10¹⁴ to 10³⁶)',
    category: 'Plot Reading',
    plainDefinition:
      'A compressed number line where every step multiplies by 10 instead of adding 1. That lets us compare a mountain (10¹⁵ g) and the Sun (10³³ g) on the exact same chart!',
    funFact: 'Moving just 3 ticks right means 1,000 times more mass!',
  },
  {
    term: 'Hawking Radiation',
    category: 'Telescope Survey',
    plainDefinition:
      'Quantum energy that slowly leaks out of black holes. Smaller black holes leak faster and hotter—emitting gamma rays until they completely evaporate.',
    funFact: 'A 10¹⁵ g black hole would finish evaporating right around the current age of the universe.',
  },
  {
    term: 'Gravitational Microlensing',
    category: 'Telescope Survey',
    plainDefinition:
      'A magnifying-glass effect caused by gravity: if an invisible black hole passes in front of a distant star, it bends the starlight and makes the star briefly look brighter.',
    funFact: 'Telescopes like Subaru HSC take rapid-fire photos of millions of stars in Andromeda looking for these brief blinks.',
  },
  {
    term: 'Cosmic Microwave Background (CMB)',
    category: 'Telescope Survey',
    plainDefinition:
      'The oldest light in the universe—a faint, ultra-uniform microwave glow left over from when the universe was just 380,000 years old.',
    funFact: 'Heavy PBHs pulling in early gas would leave telltale heat scars in the CMB that the Planck satellite didn’t find.',
  },
  {
    term: 'Schwarzschild Radius',
    category: 'Core Concept',
    plainDefinition:
      'The physical size (radius) of a black hole’s event horizon—the boundary beyond which even light cannot escape.',
    funFact: 'An asteroid-mass PBH (10²⁰ g) has a Schwarzschild radius smaller than a single hydrogen atom!',
  },
];
