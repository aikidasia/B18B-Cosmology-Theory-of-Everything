import { ConceptEntry, ConceptId, MissionDef, TutorialStep } from './types';

export const CONCEPTS: Record<ConceptId, ConceptEntry> = {
  redshift: {
    id: 'redshift',
    term: 'Redshift (z)',
    subtitle: 'How stretched the starlight is',
    plainEnglish:
      'As space expands, light traveling from distant galaxies gets stretched into longer, redder wavelengths—like how a siren sounds lower as an ambulance drives away. Higher z means farther away and further back in time!',
    realWorld:
      'Astronomers measure z by splitting starlight into a rainbow spectrum and checking how far known chemical lines have shifted toward red.',
    accent: 'emerald',
  },
  standard_candle: {
    id: 'standard_candle',
    term: 'Type Ia Supernova (“Standard Candle”)',
    subtitle: 'A cosmic lightbulb with known brightness',
    plainEnglish:
      'When a white dwarf star hits an exact mass limit and explodes, it always shines with nearly the same true brightness. If one looks dimmer (higher μ), we know it MUST be farther away!',
    realWorld:
      'In 1998, two competing teams used these exploding stars as cosmic yardsticks—and were shocked to find distant ones 20–25% dimmer than gravity predicted.',
    accent: 'emerald',
  },
  haze_errors: {
    id: 'haze_errors',
    term: 'Atmospheric Haze & Error Bars (±σ)',
    subtitle: 'Measuring how certain each data point is',
    plainEnglish:
      'Vertical error bars show the “uncertainty range” of a measurement. Earth’s atmosphere and cosmic dust blur faint starlight, making bars tall. Calibration corrects for haze; extreme dust outliers should be excluded!',
    realWorld:
      'Real observatories shoot laser guide stars and compare multiple color filters to subtract atmospheric haze and interstellar dust.',
    accent: 'crimson',
  },
  dark_energy: {
    id: 'dark_energy',
    term: 'Dark Energy (ΩΛ ≈ 68–70%)',
    subtitle: 'The mysterious push accelerating space',
    plainEnglish:
      'Gravity acts like a brake, pulling galaxies together. Yet distant supernovae are farther away than a braking universe allows! Something unseen—Dark Energy—makes up ~68% of the universe and speeds expansion up.',
    realWorld:
      'Raising ΩΛ bends the Hubble curve upward at high redshift, matching the faint distant supernovae that earned the 2011 Nobel Prize in Physics.',
    accent: 'emerald',
  },
  equation_of_state: {
    id: 'equation_of_state',
    term: 'Equation of State (w) & DESI Hints',
    subtitle: 'Is Dark Energy constant or changing?',
    plainEnglish:
      'The number w describes how Dark Energy behaves as space grows. If w = -1.00, it is a rock-solid constant. Recent DESI sky-survey hints suggest w might be slightly above -1 (around -0.82), meaning Dark Energy could slowly weaken!',
    realWorld:
      'DESI maps millions of galaxies in 3D to test whether Dark Energy is Einstein’s cosmological constant or a brand-new evolving force.',
    accent: 'amber',
  },
  residuals: {
    id: 'residuals',
    term: 'Residual Plot (Δμ)',
    subtitle: 'Zooming in on model errors',
    plainEnglish:
      'The bottom strip subtracts your curve from each supernova. When your model is right, all 40 stars scatter evenly around the flat 0.0 line. If stars float above zero, they are dimmer than your model predicts!',
    realWorld:
      'Data scientists and cosmologists rely on residual plots because tiny curvature differences jump out clearly once the main slope is removed.',
    accent: 'emerald',
  },
};

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'axes',
    targetSelector: '#diagram-stage',
    title: '1. Welcome to the Hubble Diagram',
    body: 'Every emerald dot is a real-style exploding star (Type Ia Supernova). Left-to-right shows Redshift z (distance & time). Bottom-to-top shows Apparent Dimness μ (higher = dimmer & farther away).',
    tip: 'Notice the bottom Residual Strip: a great model flattens all stars near the 0.0 line!',
  },
  {
    id: 'points',
    targetSelector: '#diagram-stage',
    title: '2. Inspect 40 Standard Candles',
    body: 'Click or tap any supernova dot on the chart to inspect its redshift, brightness, and telescope notes. Red/amber vertical bars mark noisy data blurred by atmospheric haze or dust.',
    tip: 'You can also scroll/pinch to zoom and drag to pan the chart.',
  },
  {
    id: 'haze',
    targetSelector: '#btn-calibrate-haze',
    title: '3. Haze Calibration & Error Checks',
    body: 'Use the Haze Calibration tool to clean atmospheric blur from noisy supernovae, tightening their error bars. Watch out for 3 crimson Dust Outliers—inspect and exclude them for a razor-sharp fit!',
    tip: 'Clean data lets you tell subtle cosmic models apart.',
  },
  {
    id: 'controls',
    targetSelector: '#model-controls',
    title: '4. Fit the Cosmos (Ωm, ΩΛ, w)',
    body: 'Try the "Gravity Only" preset first—notice how distant supernovae sit ABOVE the curve (dimmer than expected!). Then raise Dark Energy (ΩΛ) and tune Matter (Ωm) to thread your curve right through the data.',
    tip: 'In Mission 3, you will unlock the w slider to test modern DESI hints!',
  },
  {
    id: 'meter',
    targetSelector: '#fit-meter-card',
    title: '5. Track Fit Accuracy (χ²)',
    body: 'Your Fit Accuracy meter updates live using reduced chi-squared (χ²/dof). Reach 90%+ accuracy to complete each Cosmologist Mission and rediscover our accelerating universe!',
    tip: 'Tap Glossary anytime for plain-English definitions.',
  },
];

export const MISSIONS: MissionDef[] = [
  {
    stage: 1,
    title: 'Stage 1: Test 1998 Gravity',
    shortGoal: 'Test "Gravity Only" & inspect a distant supernova (z > 0.5)',
    description:
      'In 1998, astronomers expected gravity to slow expansion. Select the "Gravity Only" preset and tap any distant supernova (z > 0.5) to see why it looks mysteriously dimmer than predicted!',
    rewardTitle: 'Anomaly Spotted!',
    rewardSummary:
      'Every distant supernova floats above the Gravity-Only curve—they are ~25% dimmer and farther away than a decelerating universe allows!',
  },
  {
    stage: 2,
    title: 'Stage 2: Discover Dark Energy',
    shortGoal: 'Calibrate haze, exclude outliers, & reach ≥ 90% Fit Accuracy',
    description:
      'Run Haze Calibration to tighten error bars, filter out the crimson Dust Outliers, and tune Matter (Ωm) + Dark Energy (ΩΛ) until your curve achieves ≥ 90% Fit Accuracy!',
    rewardTitle: 'Cosmic Acceleration Confirmed!',
    rewardSummary:
      'With ~30% Matter and ~70% Dark Energy (w = -1), your curve threads all supernovae! You just rediscovered the accelerating universe.',
  },
  {
    stage: 3,
    title: 'Stage 3: DESI Frontier (Evolving w?)',
    shortGoal: 'Switch to DESI Dataset & tune w to reach ≥ 92% Fit Accuracy',
    description:
      'Modern DESI observations hint Dark Energy might slowly weaken over time (w ≠ -1). Load the DESI Dataset and tune the Equation of State (w) slider alongside Ωm and ΩΛ to reach ≥ 92% Fit Accuracy!',
    rewardTitle: 'Frontier Cosmologist!',
    rewardSummary:
      'By allowing w ≈ -0.82, your model captures the subtle high-redshift shift—connecting the 1998 breakthrough to today’s cutting-edge Dark Energy mystery!',
  },
];
