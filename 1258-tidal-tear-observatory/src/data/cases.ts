import { ConceptNote, GlossaryEntry, ObservatoryCase, StarTypeId, StarTypeSpec } from '../types';

export const STAR_TYPES: Record<StarTypeId, StarTypeSpec> = {
  red_dwarf: {
    id: 'red_dwarf',
    name: 'Red Dwarf',
    massSolar: 0.45,
    radiusSolar: 0.5,
    colorCore: '#ff9b7a',
    colorGlow: '#ff5c47',
    colorRibbon: '#ff8a4c',
    description: 'Small, dense, cool star. Hard to tear apart unless it gets very close!',
  },
  sun_like: {
    id: 'sun_like',
    name: 'Sun-Like',
    massSolar: 1.0,
    radiusSolar: 1.0,
    colorCore: '#fff3c4',
    colorGlow: '#f6c15c',
    colorRibbon: '#f59e0b',
    description: 'Balanced yellow star like our Sun. Produces a classic golden ribbon flare.',
  },
  blue_giant: {
    id: 'blue_giant',
    name: 'Blue Giant',
    massSolar: 3.0,
    radiusSolar: 2.4,
    colorCore: '#e0faff',
    colorGlow: '#38f2ff',
    colorRibbon: '#ffd166',
    description: 'Huge, puffy, luminous star. Tears apart farther out—even around massive black holes!',
  },
};

export const OBSERVATORY_CASES: ObservatoryCase[] = [
  {
    id: 'case_1_quiet_core',
    index: 0,
    title: 'The Quiet Core',
    galaxyName: 'NGC-412',
    trueMassMillionSolar: 4.0,
    defaultStar: 'sun_like',
    defaultApproachRatio: 1.35,
    briefing:
      'A quiet galaxy hides a dormant supermassive black hole—similar in size to the one at the center of our Milky Way.',
    solvedSummary:
      'You weighed the dormant black hole at 4.0 million Suns! Just like Sagittarius A* at the heart of the Milky Way, it stayed invisible until a passing star lit it up.',
    hint: 'Dip the dotted orbit inside the dashed gold Tidal Radius, then fit the cyan flare curve.',
  },
  {
    id: 'case_2_grazing_encounter',
    index: 1,
    title: 'Grazing Encounter',
    galaxyName: 'M-894',
    trueMassMillionSolar: 9.5,
    defaultStar: 'sun_like',
    defaultApproachRatio: 1.65,
    briefing:
      'This distant core is heavier than Case 1. Notice how its flare takes longer to peak and fades more slowly over many months!',
    solvedSummary:
      'Spot on! At 9.5 million Suns, this black hole stretches the t^(-5/3) fallback curve out over a longer timescale than a lighter black hole.',
    hint: 'Heavier black holes have a slower rise time and a wider, longer-lasting flare.',
  },
  {
    id: 'case_3_dense_dwarf',
    index: 2,
    title: 'The Dense Dwarf Puzzle',
    galaxyName: 'UGC-771',
    trueMassMillionSolar: 16.5,
    defaultStar: 'red_dwarf',
    defaultApproachRatio: 1.25,
    briefing:
      'Try watching how a tiny Red Dwarf behaves near this giant compared to a Sun-like star or Blue Giant.',
    solvedSummary:
      'Great deduction! At 16.5 million Suns, a dense Red Dwarf barely escapes being swallowed whole, while larger stars create a bright, easy-to-measure flare.',
    hint: 'Compare the Event Horizon (red ring) with the Tidal Radius (gold ring). Switch Star Type if needed!',
  },
  {
    id: 'case_4_heavyweight_giant',
    index: 3,
    title: 'Heavyweight Giant',
    galaxyName: 'Quasar Relic Q-90',
    trueMassMillionSolar: 26.0,
    defaultStar: 'red_dwarf',
    defaultApproachRatio: 0.9,
    briefing:
      'Warning: This colossal black hole has a massive Event Horizon! A small star will be swallowed whole with NO flare.',
    solvedSummary:
      'Master Astronomer! At 26.0 million Suns, this giant swallows small stars whole (the Hills Limit). Only a large, puffy Blue Giant gets torn apart outside the Event Horizon!',
    hint: 'Switch to a Blue Giant so the gold Tidal Radius expands outside the red Event Horizon!',
  },
];

/**
 * Physical scaling laws (in observatory simulation units where 1 unit = 1 AU-scaled visual radius):
 * - Schwarzschild Radius (Event Horizon): Rs = 0.022 * M_6  (linear in M_BH)
 * - Tidal Radius: Rt = 0.46 * R_* * (M_6 / M_*)^(1/3)
 *
 * Check Hills Limit for Red Dwarf (M=0.45, R=0.5) at M_6 = 26:
 *   Rs = 0.022 * 26 = 0.572
 *   Rt = 0.46 * 0.5 * (26 / 0.45)^(1/3) = 0.23 * 3.866 = 0.889 (still slightly > Rs, let's make Rs = 0.036 * M_6 so Hills limit hits cleanly!)
 * Let's check with Rs = 0.036 * M_6:
 * - Case 1 (M_6 = 4.0):
 *     Rs = 0.144
 *     Sun-like: Rt = 0.46 * 1 * 4^(1/3) = 0.730  (Rs/Rt = 0.20 — nice safe margin!)
 * - Case 2 (M_6 = 9.5):
 *     Rs = 0.342
 *     Sun-like: Rt = 0.46 * 9.5^(1/3) = 0.974 (Rs/Rt = 0.35)
 * - Case 3 (M_6 = 16.5):
 *     Rs = 0.594
 *     Red Dwarf: Rt = 0.46 * 0.5 * (16.5/0.45)^(1/3) = 0.764 (very tight!)
 *     Sun-like: Rt = 0.46 * 16.5^(1/3) = 1.171 (comfortable)
 * - Case 4 (M_6 = 26.0):
 *     Rs = 0.936
 *     Red Dwarf: Rt = 0.46 * 0.5 * (26/0.45)^(1/3) = 0.889 < Rs (0.936) -> SWALLOWED WHOLE!
 *     Sun-like: Rt = 0.46 * 26^(1/3) = 1.363 (tight!)
 *     Blue Giant: Rt = 0.46 * 2.4 * (26/3.0)^(1/3) = 2.266 >> Rs -> HUGE SPECTACULAR FLARE!
 * That matches real astrophysics (Hills Mass Limit) while being super clear visually!
 */
export function computeSchwarzschildRadius(massMillionSolar: number): number {
  return 0.036 * massMillionSolar;
}

export function computeTidalRadius(massMillionSolar: number, star: StarTypeSpec): number {
  return 0.46 * star.radiusSolar * Math.cbrt(massMillionSolar / star.massSolar);
}

/**
 * Fallback timescale in months:
 * t_fb scales with M_BH^(1/2) * M_*^(-1) * R_*^(3/2)
 * Tuned so Case 1 (4M, Sun) peaks around ~1.35 months and Case 4 (26M, Blue Giant) peaks around ~4.3 months
 * so all curves fit beautifully inside the 0–16 month chart window.
 */
export function computeFallbackMonths(massMillionSolar: number, star: StarTypeSpec): number {
  const starFactor = Math.pow(star.radiusSolar, 1.15) / Math.pow(star.massSolar, 0.75);
  return 0.68 * Math.sqrt(massMillionSolar) * starFactor;
}

/**
 * Peak UV/X-ray flux in normalized observatory units (1..10 scale)
 */
export function computePeakFlux(
  massMillionSolar: number,
  star: StarTypeSpec,
  penetrationBeta: number
): number {
  const clampedBeta = Math.min(2.6, Math.max(1.0, penetrationBeta));
  // Higher stellar mass and deeper penetration brighten the flare; heavier BH spreads energy over longer time
  const raw = 6.2 * Math.pow(star.massSolar, 0.55) * Math.pow(clampedBeta, 0.35) / Math.pow(massMillionSolar / 4.0, 0.22);
  return Math.min(9.6, Math.max(2.2, raw));
}

/**
 * Evaluates the smooth physical TDE UV/X-ray light curve at time `month` (>= 0):
 * Smooth rise up to t_peak = t_fb, followed by characteristic t^(-5/3) power-law decay.
 */
export function evaluateTdeFlux(
  month: number,
  massMillionSolar: number,
  star: StarTypeSpec,
  penetrationBeta: number
): number {
  if (month <= 0) return 0;
  const tPeak = computeFallbackMonths(massMillionSolar, star);
  const peakFlux = computePeakFlux(massMillionSolar, star, penetrationBeta);

  if (month < tPeak) {
    // Smooth S-curve rise as returning stream slams into itself and ignites accretion disk
    const u = month / tPeak;
    const rise = u * u * (3 - 2 * u);
    return peakFlux * rise;
  }

  // Classic Rees (1988) t^(-5/3) fallback decay law
  const ratio = month / tPeak;
  return peakFlux * Math.pow(ratio, -5 / 3);
}

/**
 * Computes how well a candidate black hole mass fits the observed flare light curve (0..100%).
 */
export function computeModelFitPercent(
  observedPoints: { month: number; flux: number }[],
  candidateMass: number,
  star: StarTypeSpec,
  penetrationBeta: number
): number {
  if (observedPoints.length < 4) return 0;

  let sumSqErr = 0;
  let sumSqRef = 0;

  for (const pt of observedPoints) {
    const modelVal = evaluateTdeFlux(pt.month, candidateMass, star, penetrationBeta);
    const diff = modelVal - pt.flux;
    sumSqErr += diff * diff;
    sumSqRef += pt.flux * pt.flux;
  }

  if (sumSqRef <= 1e-6) return 0;
  const nrmse = Math.sqrt(sumSqErr / sumSqRef);
  // Map error smoothly to 0..100%
  const score = Math.max(0, Math.min(100, Math.round((1 - nrmse * 1.45) * 100)));
  return score;
}

export const CONCEPT_NOTES: Record<string, ConceptNote> = {
  tidal_radius: {
    id: 'tidal_radius',
    title: 'Tidal Radius (The Shredding Zone)',
    body:
      'A black hole pulls harder on the near side of a star than on its far side. Inside the dashed gold Tidal Radius, that tug-of-war becomes stronger than the star’s own gravity—stretching the star apart like cosmic taffy!',
  },
  unbound_bound: {
    id: 'unbound_bound',
    title: 'Golden Debris Ribbon: Half Escapes, Half Returns',
    body:
      'When a star tears apart, it doesn’t all fall straight in. About half of the glowing gas gets flung out into deep space forever (unbound), while the other half stays trapped by gravity and whips back toward the black hole (bound).',
  },
  self_intersection: {
    id: 'self_intersection',
    title: 'Self-Intersection Shock & UV/X-Ray Flare',
    body:
      'As the returning golden stream loops around the black hole, its front slams into its own tail! That cosmic collision heats the gas to millions of degrees, forming a swirling accretion disk that blazes in ultraviolet and X-ray light.',
  },
  t53_decay: {
    id: 't53_decay',
    title: 'The t^(-5/3) Decay Signature',
    body:
      'Astronomers recognize star-shredding flares by their signature fade-out: after peaking, the brightness drops like time to the power of -5/3. Heavier black holes stretch this curve out over more months—letting us weigh an invisible black hole!',
  },
  hills_limit: {
    id: 'hills_limit',
    title: 'Swallowed Whole! (Event Horizon)',
    body:
      'Your star crossed inside the red Event Horizon before getting torn apart. Nothing—not even light—can escape from inside, so there is no flare! Try aiming wider or switching to a larger Blue Giant star.',
  },
};

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Dormant Supermassive Black Hole',
    definition:
      'A giant black hole (millions of times heavier than our Sun) sitting quietly at the center of a galaxy. Because it isn’t actively eating gas, it gives off no light and stays invisible until a star wanders too close.',
  },
  {
    term: 'Tidal Disruption Event (TDE)',
    definition:
      'The dramatic cosmic event that happens when an unlucky star gets ripped apart by a black hole’s extreme gravity, producing a months-long ultraviolet and X-ray flare.',
  },
  {
    term: 'Tidal Radius (Rt)',
    definition:
      'The distance from a black hole where its tidal stretching force overpowers a star’s own gravity. Passing outside Rt is safe; crossing inside Rt shreds the star.',
  },
  {
    term: 'Event Horizon (Rs)',
    definition:
      'The point of no return around a black hole. If a star crosses inside the Event Horizon intact, it is swallowed whole with no visible flare.',
  },
  {
    term: 'Parabolic Orbit',
    definition:
      'A U-shaped slingshot path taken by a star approaching a black hole from deep space. Adjusting the Closest Approach (Rp) controls how tightly the star swings past.',
  },
  {
    term: 'Accretion Disk & UV/X-Ray Flare',
    definition:
      'A swirling pancake of superheated stellar gas spiraling around the black hole. Friction and stream collisions make it glow brightly in high-energy ultraviolet and X-ray light.',
  },
  {
    term: 't^(-5/3) Brightness Decay Curve',
    definition:
      'The mathematical fingerprint of a Tidal Disruption Event. As returning debris rains back onto the black hole at a steadily slowing rate, the flare’s brightness fades proportionally to time^(−5/3).',
  },
];

export const TUTORIAL_STEPS: string[] = [
  'Welcome, Astronomer! A hidden supermassive black hole lurks at the center. Drag the orbit or slide Closest Approach INSIDE the dashed gold Tidal Radius ring.',
  'Great aim! Now press LAUNCH STAR to send your star sweeping along its parabolic path into the shredding zone.',
  'Watch closely! Gravity tears the star into a golden ribbon—half flung to space, half whipping back to ignite a bright cyan UV/X-ray flare. Use 5x or 20x Time Warp to watch the curve develop.',
  'Time to weigh the invisible! Slide the Black Hole Mass Estimate until the golden dashed t^(-5/3) model matches the cyan flare data, then press SUBMIT MASS ESTIMATE.',
];
