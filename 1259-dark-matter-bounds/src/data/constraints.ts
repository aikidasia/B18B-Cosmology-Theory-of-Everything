import type { ConstraintDef, ConstraintId, LogPoint, MassAnchor } from '../types';

export const LOG_M_MIN = 14;
export const LOG_M_MAX = 36;
export const LOG_F_MIN = -4;
export const LOG_F_MAX = 0;

// The viable asteroid-mass window at 100% dark matter (f_PBH = 1)
export const VIABLE_WINDOW = {
  logMMin: 17.0,
  logMMax: 22.8,
  logFMinForFullDM: -0.45, // ~35% to 100% DM corridor near the top f_PBH = 1 line
};

export const MASS_ANCHORS: MassAnchor[] = [
  {
    logM: 15.0,
    label: 'Mt. Everest',
    shortLabel: 'Everest',
    detail: 'About 10¹⁵ g — the mass of Mount Everest squeezed smaller than a proton!',
  },
  {
    logM: 20.0,
    label: 'Asteroid',
    shortLabel: 'Asteroid',
    detail: 'About 10²⁰ g — a large rocky asteroid (like 16 Psyche), compressed smaller than an atom.',
  },
  {
    logM: 25.86,
    label: 'Moon',
    shortLabel: 'Moon',
    detail: 'About 7.3 × 10²⁵ g — Earth’s Moon compressed to the size of a grain of sand.',
  },
  {
    logM: 27.78,
    label: 'Earth',
    shortLabel: 'Earth',
    detail: 'About 6.0 × 10²⁷ g — our entire planet squeezed to the size of a marble!',
  },
  {
    logM: 33.3,
    label: 'Sun',
    shortLabel: 'Sun',
    detail: 'About 2.0 × 10³³ g — the mass of our Sun compressed to ~3 km across.',
  },
];

export const CONSTRAINTS: ConstraintDef[] = [
  {
    id: 'hawking',
    name: 'Hawking Radiation',
    shortName: 'Hawking Gamma-Rays',
    surveyLabel: 'Fermi / INTEGRAL Gamma-Ray Limits',
    color: '#ff5c8a',
    fillRgba: 'rgba(255, 92, 138, 0.24)',
    hatchRgba: 'rgba(255, 92, 138, 0.42)',
    massRangeLabel: '< 10¹⁷ g',
    summary: 'Tiny black holes glow with gamma rays and evaporate too fast.',
    popupTitle: 'Hawking Radiation Limit Activated!',
    popupBody:
      'Tiny black holes aren’t completely black—they slowly leak energy called Hawking radiation. Black holes lighter than 10¹⁷ grams would shine with bright gamma rays or evaporate away completely. Space telescopes like Fermi and INTEGRAL don’t see that extra glow, so this whole low-mass region is ruled out!',
    realWorldNote:
      'Real-World Tool: NASA’s Fermi Gamma-ray Space Telescope & ESA’s INTEGRAL observatory scan the Milky Way for excess gamma-ray photons.',
    points: [
      { logM: 14.0, logF: -4.0 },
      { logM: 15.1, logF: -4.0 },
      { logM: 15.5, logF: -3.7 },
      { logM: 16.0, logF: -2.95 },
      { logM: 16.4, logF: -2.05 },
      { logM: 16.75, logF: -1.0 },
      { logM: 17.0, logF: 0.0 },
    ],
  },
  {
    id: 'microlensing',
    name: 'Microlensing Surveys',
    shortName: 'Microlensing (HSC/OGLE)',
    surveyLabel: 'Subaru HSC & OGLE Star Surveys',
    color: '#22d3ee',
    fillRgba: 'rgba(34, 211, 238, 0.22)',
    hatchRgba: 'rgba(34, 211, 238, 0.38)',
    massRangeLabel: '10²³ – 10³⁴ g',
    summary: 'Passing black holes would make distant stars briefly blink brighter.',
    popupTitle: 'Microlensing Surveys Activated!',
    popupBody:
      'When a heavy black hole drifts in front of a distant star, its gravity bends the starlight like a magnifying glass—making the star briefly flash brighter. Giant telescopes (Subaru HSC watching Andromeda, OGLE watching nearby galaxies) watched millions of stars and saw way too few flashes, ruling out Moon-to-Sun mass PBHs!',
    realWorldNote:
      'Real-World Tool: The Subaru Hyper Suprime-Cam (Hawaii) and OGLE survey (Chile) monitor millions of stars night after night.',
    points: [
      { logM: 22.8, logF: 0.0 },
      { logM: 23.25, logF: -1.15 },
      { logM: 24.0, logF: -2.1 },
      { logM: 25.0, logF: -2.85 },
      { logM: 26.2, logF: -3.15 },
      { logM: 27.6, logF: -2.55 },
      { logM: 29.2, logF: -1.95 },
      { logM: 31.0, logF: -1.6 },
      { logM: 32.8, logF: -1.35 },
      { logM: 33.8, logF: -0.75 },
      { logM: 34.3, logF: 0.0 },
    ],
  },
  {
    id: 'cmb',
    name: 'CMB Distortions',
    shortName: 'CMB (Planck)',
    surveyLabel: 'Planck Cosmic Microwave Background',
    color: '#f59e0b',
    fillRgba: 'rgba(245, 158, 11, 0.23)',
    hatchRgba: 'rgba(245, 158, 11, 0.40)',
    massRangeLabel: '> 10³⁴ g',
    summary: 'Giant black holes would heat early gas and distort the oldest light.',
    popupTitle: 'CMB Distortion Limit Activated!',
    popupBody:
      'Super-heavy primordial black holes (heavier than the Sun) would pull in surrounding gas in the early universe, heating it up and emitting X-rays. That extra energy would leave measurable ripples and distortions in the Cosmic Microwave Background (CMB)—the Big Bang’s afterglow. The Planck satellite saw no such distortion, ruling out giant PBHs!',
    realWorldNote:
      'Real-World Tool: ESA’s Planck Space Observatory mapped the Cosmic Microwave Background across the entire sky with ultra-high precision.',
    points: [
      { logM: 33.6, logF: 0.0 },
      { logM: 33.95, logF: -1.05 },
      { logM: 34.4, logF: -2.2 },
      { logM: 35.0, logF: -3.1 },
      { logM: 35.6, logF: -3.65 },
      { logM: 36.0, logF: -3.9 },
    ],
  },
];

export const CONSTRAINT_BY_ID: Record<ConstraintId, ConstraintDef> = {
  hawking: CONSTRAINTS[0],
  microlensing: CONSTRAINTS[1],
  cmb: CONSTRAINTS[2],
};

/**
 * Evaluate the exclusion curve's lower logF bound at a given logM.
 * Returns null if logM is outside the constraint's mass domain.
 * Points with logF >= returned bound are ruled out by this constraint.
 */
export function evaluateConstraintLogF(constraint: ConstraintDef, logM: number): number | null {
  const pts: LogPoint[] = constraint.points;
  if (pts.length === 0) return null;
  if (logM < pts[0].logM || logM > pts[pts.length - 1].logM) return null;

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (logM >= a.logM && logM <= b.logM) {
      const span = b.logM - a.logM;
      const t = span > 0 ? (logM - a.logM) / span : 0;
      return a.logF + t * (b.logF - a.logF);
    }
  }
  return pts[pts.length - 1].logF;
}

/**
 * Return which active constraints rule out a candidate point (logM, logF).
 */
export function getRulingConstraints(
  logM: number,
  logF: number,
  activeIds: Set<ConstraintId>,
): ConstraintId[] {
  const ruled: ConstraintId[] = [];
  for (const c of CONSTRAINTS) {
    if (!activeIds.has(c.id)) continue;
    const bound = evaluateConstraintLogF(c, logM);
    if (bound !== null && logF >= bound) {
      ruled.push(c.id);
    }
  }
  return ruled;
}

/**
 * Check if a point lies inside the target viable asteroid-mass window for 100% Dark Matter.
 */
export function isInViableAsteroidWindow(logM: number, logF: number): boolean {
  return (
    logM >= VIABLE_WINDOW.logMMin &&
    logM <= VIABLE_WINDOW.logMMax &&
    logF >= VIABLE_WINDOW.logFMinForFullDM &&
    logF <= LOG_F_MAX
  );
}

/**
 * Format 10^x cleanly with superscripts for K-12 readability.
 */
export function formatPowerOfTen(exp: number): string {
  const rounded = Math.round(exp * 10) / 10;
  const supMap: Record<string, string> = {
    '-': '⁻',
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹',
    '.': '·',
  };
  const str = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  const sup = str
    .split('')
    .map((ch) => supMap[ch] ?? ch)
    .join('');
  return `10${sup}`;
}

/**
 * Format dark matter fraction f_PBH as a readable percentage.
 */
export function formatDarkMatterPercent(logF: number): string {
  const pct = Math.pow(10, logF) * 100;
  if (pct >= 99.5) return '100%';
  if (pct >= 10) return `${pct.toFixed(0)}%`;
  if (pct >= 1) return `${pct.toFixed(1)}%`;
  if (pct >= 0.1) return `${pct.toFixed(2)}%`;
  return `${pct.toFixed(3)}%`;
}

/**
 * Relatable K-12 mass comparison for any logM in [14, 36].
 */
export function describeMassComparison(logM: number): string {
  if (logM < 15.4) return 'Mountain mass (like Mt. Everest)';
  if (logM < 17.0) return 'Small rocky comet / city mountain';
  if (logM < 19.5) return 'Mid-sized Asteroid (like Bennu–Eros)';
  if (logM < 21.8) return 'Large Asteroid (like Vesta / Ceres)';
  if (logM < 23.5) return 'Dwarf-planet core (Ceres–Pluto range)';
  if (logM < 26.4) return 'Moon-sized mass';
  if (logM < 28.6) return 'Planet-sized mass (Earth–Super-Earth)';
  if (logM < 30.8) return 'Gas Giant mass (Jupiter range)';
  if (logM < 32.5) return 'Brown Dwarf mass';
  if (logM < 34.0) return 'Stellar mass (like our Sun)';
  return 'Heavy Stellar Black Hole (10–100 Suns)';
}

/**
 * Schwarzschild radius R_s = 2GM/c^2 ≈ 1.485e-28 * M (in cm), converted to K-12 friendly units.
 */
export function describeBlackHoleSize(logM: number): string {
  // log10(R_s in cm) = logM - 27.828
  const logRcm = logM - 27.828;
  const rCm = Math.pow(10, logRcm);
  if (logRcm < -12) return 'Smaller than a proton';
  if (logRcm < -8) return 'Size of an atomic nucleus';
  if (logRcm < -5) return 'Size of a single atom';
  if (logRcm < -3) return 'Width of a virus / dust speck';
  if (logRcm < -1) return `${(rCm * 10).toFixed(2)} mm (sand grain)`;
  if (logRcm < 2) return `${rCm.toFixed(1)} cm (marble to beach ball)`;
  if (logRcm < 5) return `${(rCm / 100).toFixed(1)} m (house to stadium)`;
  return `${(rCm / 100000).toFixed(1)} km (city-sized)`;
}
