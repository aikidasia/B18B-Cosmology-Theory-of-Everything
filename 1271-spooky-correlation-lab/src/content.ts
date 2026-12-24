import { BriefingContent, BriefingId, GlossaryItem, TutorialStep } from './types';

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'Step 1: Meet the Entangled Twins',
    body: 'The glowing crystal in the center creates entangled photons — twin particles of light that stay linked even light-years apart. Click "Fire 1 Pair" to watch a pair travel to Detectors A and B!',
    hint: 'Click Fire 1 Pair below.'
  },
  {
    title: 'Step 2: Tilt the Polarizers to 22.5°',
    body: 'Each detector has a polarizer (like microscopic slotted sunglasses). Set Detector A to 0° and Detector B to 22.5° — the famous Clauser–Aspect–Zeilinger test angle!',
    hint: 'Set θA = 0° and θB = 22.5°.'
  },
  {
    title: 'Step 3: Beat the 75% Classical Limit!',
    body: 'If photons carried secret pre-agreed instructions, they could match at most 75% of the time at Δθ = 22.5°. Click "Fire 100 Pairs" and watch Quantum cos²(22.5°) surge past 75% to ~85%!',
    hint: 'Click Fire 100 Pairs to violate Bell’s Inequality.'
  },
  {
    title: 'Step 4: Can We Text Faster Than Light?',
    body: 'Amazing — you beat the classical limit! Now click "Causality Check" in the top bar to see why Alice still cannot send a faster-than-light message to Bob.',
    hint: 'Open Causality Check at the top.'
  }
];

export const BRIEFINGS: Record<BriefingId, BriefingContent> = {
  bell_violation: {
    id: 'bell_violation',
    kicker: 'Milestone Unlocked • Bell’s Inequality Violated',
    title: 'You Just Proved Reality Isn’t Running on Secret Scripts!',
    paragraphs: [
      'At a 22.5° angle gap, any “local hidden-variable” theory — where twin photons carry secret pre-agreed instructions from the emitter — hits a strict 75% ceiling.',
      'Your lab just measured ~85% matches, matching the quantum cos²(22.5°) curve! In 2022, physicists John Clauser, Alain Aspect, and Anton Zeilinger won the Nobel Prize in Physics for proving this in real labs.'
    ],
    realWorldTitle: 'Real-World Tech Link: Quantum Randomness',
    realWorldBody:
      'Because the outcomes are not secretly decided in advance, Bell-test experiments are used today as certified quantum random number generators (QRNGs) to protect banking keys and scientific simulations.'
  },
  causality_intact: {
    id: 'causality_intact',
    kicker: 'Milestone Unlocked • Causality Intact',
    title: 'Spooky Correlations — Zero Faster-Than-Light Texting',
    paragraphs: [
      'Even when Alice changes her polarizer angle light-years away, Bob’s own detector stream always looks like a 50/50 coin flip. There is no hidden pattern Bob can read by himself!',
      'The 85% spooky correlation only shows up later when Alice and Bob meet up (or text at normal light speed) to compare their notebooks side by side. Einstein’s cosmic speed limit stays 100% safe!'
    ],
    realWorldTitle: 'Real-World Tech Link: Quantum Cryptography (QKD)',
    realWorldBody:
      'Quantum Key Distribution (like the E91 protocol) uses entangled photons sent through fiber optics and satellites. If a hacker tries to peek at the photons, they break the Bell violation (>75%), instantly alerting Alice and Bob that the line is tapped!'
  },
  lab_mastery: {
    id: 'lab_mastery',
    kicker: 'Lab Mastery • Full Angle Sweep Complete',
    title: 'Quantum Foundations Experimentalist',
    paragraphs: [
      'You have tested multiple polarizer angle gaps across the full cos²(Δθ) curve — seeing 100% agreement at 0°, Bell-breaking 85.4% at 22.5°, 50% randomness at 45°, and opposite outcomes at 90°.',
      'Keep experimenting with any angle combination or replay the Causality Check to explore how quantum mechanics powers tomorrow’s technology.'
    ],
    realWorldTitle: 'Real-World Tech Link: The Quantum Internet',
    realWorldBody:
      'Engineers around the world are building quantum repeaters and orbiting entanglement satellites so cities can share entangled photons over thousands of kilometers for ultra-secure networks and linked quantum computers.'
  }
};

export const GLOSSARY_ITEMS: GlossaryItem[] = [
  {
    term: 'Entangled Photons',
    definition:
      'Two particles of light created together in a single quantum state. Even when separated by light-years, measuring one immediately correlates with the measurement of its twin.'
  },
  {
    term: 'Polarizer (Angle θ)',
    definition:
      'An optical filter with a directional axis — like microscopic slotted sunglasses. Each photon either passes straight through (+1 PASS) or gets deflected/blocked (-1 BLOCK).'
  },
  {
    term: 'Hidden Variables (Classical 75% Ceiling)',
    definition:
      'The everyday common-sense guess that twin photons carry secret pre-agreed instructions from birth. Physicist John Bell proved secret instructions can never beat 75% at the 22.5° test angle.'
  },
  {
    term: 'Bell’s Inequality Violation',
    definition:
      'When real quantum measurements follow cos²(Δθ) (hitting 85.4% at 22.5°), beating the 75% classical limit and proving nature is genuinely quantum.'
  },
  {
    term: 'Causality (No-FTL Messaging)',
    definition:
      'Because each detector’s individual output is always 50/50 random, neither side can control what the other sees — so information never travels faster than light.'
  },
  {
    term: 'Quantum Cryptography (QKD)',
    definition:
      'Real-world secure communication using entangled photons. Any eavesdropper disturbs the quantum correlation below the Bell threshold, exposing the spy immediately.'
  }
];
