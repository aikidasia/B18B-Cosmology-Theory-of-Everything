import { ExoplanetCandidate, HabitableScanResult, StarMetrics } from './types';

export const MIN_Z = 0.0;
export const MAX_Z = 0.02;
export const MIN_H = 0.60;
export const MAX_H = 0.85;

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Computes physically inspired primordial-to-solar star formation metrics.
 * - At Z = 0 (pristine Big Bang gas), only molecular H2 cooling exists: clouds stay ~300 K
 *   and collapse into ~200 M_sun Population III blue hypergiants that burn out in ~2.2 Myr.
 * - As Z rises toward Solar metallicity (Z = 0.02), Carbon/Oxygen fine-structure lines and
 *   cosmic dust radiate heat away rapidly (~12 K clouds), dropping typical star mass smoothly
 *   down to ~1.0 M_sun long-lived G-type Sun-like stars!
 */
export function computeStarMetrics(metallicityInput: number, hydrogenInput: number): StarMetrics {
  const Z = clamp(metallicityInput, MIN_Z, MAX_Z);
  const H = clamp(hydrogenInput, MIN_H, MAX_H);
  const He = Math.max(0.01, 1 - H - Z);

  // Ideal H ratio shifts gently from Big Bang primordial (0.75) to Solar (0.71)
  const idealH = 0.75 - (Z / MAX_Z) * 0.04;
  const ratioOptimalDelta = Math.abs(H - idealH);

  // Cooling efficiency rises sharply once trace C/O dust appears (Z > 0.0005)
  // Smooth logarithmic-style curve from 6% at Z=0 to 97% at Z=0.02
  const zNorm = Z / MAX_Z; // 0 .. 1
  const coolingBase = 6 + 91 * (1 - Math.exp(-5.4 * Math.pow(zNorm, 0.72)));
  const ratioPenalty = ratioOptimalDelta * 45;
  const coolingEfficiency = clamp(coolingBase - ratioPenalty * 0.4, 4, 98);

  // Cloud collapse temperature: ~310 K at Z=0 down to ~14 K at Z=0.02
  const cloudTempK = Math.round(
    clamp(14 + 296 * Math.exp(-4.6 * Math.pow(zNorm, 0.68)) + ratioOptimalDelta * 90, 11, 360)
  );

  // Typical star mass (M_sun): ~200 M_sun at Z=0, ~35 M_sun at Z=0.002, ~5 M_sun at Z=0.008, ~1.0 M_sun at Z=0.018-0.020
  // Uses smooth Jeans-mass inspired decay with H/He balance adjustment
  const massDecay = Math.pow(200, 1 - Math.pow(zNorm, 0.56));
  const hFactor = 1 + (H - idealH) * 0.85;
  const rawMass = 0.85 + (massDecay - 1) * clamp(hFactor, 0.82, 1.25);
  const starMassSolar = Math.round(clamp(rawMass, 0.75, 225) * 10) / 10;

  // Surface temperature (K): 46,000 K for 200 M_sun Pop III titan -> 5,780 K for 1.0 M_sun Sun
  const massLog = Math.log10(Math.max(0.75, starMassSolar)); // -0.12 to 2.35
  const surfaceTempK = Math.round(clamp(5780 * Math.pow(starMassSolar, 0.39), 4600, 48500));

  // Main-sequence lifespan (Myr): ~10,000 Myr for 1 M_sun, ~2.2 Myr for 200 M_sun
  const lifespanMyr =
    starMassSolar >= 40
      ? Math.round((2.1 + 120 / starMassSolar) * 10) / 10
      : Math.round(clamp(10000 / Math.pow(starMassSolar, 2.35), 3.0, 14000) * 10) / 10;

  // Classification & radiant electric-white-blue -> golden color ramp
  let spectralClass = 'Pop III Blue Titan (O-Hypergiant)';
  let populationLabel = 'Population III';
  let coreColorHex = 0xe8f6ff;
  let glowColorHex = 0x38bdf8;
  let coreColorCss = '#7dd3fc';

  if (Z < 0.0005 && starMassSolar >= 80) {
    spectralClass = 'Pop III Blue Titan (O-Hypergiant)';
    populationLabel = 'Population III';
    coreColorHex = 0xf0f9ff;
    glowColorHex = 0x22d3ee;
    coreColorCss = '#7dd3fc';
  } else if (starMassSolar >= 25) {
    spectralClass = 'Pop II Blue Supergiant (O/B-Type)';
    populationLabel = 'Population II';
    coreColorHex = 0xe0f2fe;
    glowColorHex = 0x3b82f6;
    coreColorCss = '#60a5fa';
  } else if (starMassSolar >= 6) {
    spectralClass = 'Blue-White Main Sequence (B/A-Type)';
    populationLabel = 'Population II';
    coreColorHex = 0xf1f5ff;
    glowColorHex = 0x818cf8;
    coreColorCss = '#a5b4fc';
  } else if (starMassSolar >= 2.0) {
    spectralClass = 'Warm White Star (F-Type)';
    populationLabel = 'Population I/II';
    coreColorHex = 0xfffbeb;
    glowColorHex = 0xfde047;
    coreColorCss = '#fef08a';
  } else if (starMassSolar >= 0.85) {
    spectralClass = 'Sun-Like Yellow Dwarf (G-Type)';
    populationLabel = 'Population I';
    coreColorHex = 0xfff7d6;
    glowColorHex = 0xfbbf24;
    coreColorCss = '#fcd34d';
  } else {
    spectralClass = 'Orange Dwarf (K-Type)';
    populationLabel = 'Population I';
    coreColorHex = 0xffedd5;
    glowColorHex = 0xf97316;
    coreColorCss = '#fb923c';
  }

  // Heavy element seeding yield (higher mass supernovae forge huge C/O/Fe yields!)
  const seedingYieldZ =
    starMassSolar >= 80
      ? 0.0045
      : starMassSolar >= 20
        ? 0.0055
        : starMassSolar >= 5
          ? 0.005
          : 0.003;

  // Rocky planet potential requires heavy elements (silicates, iron, carbon) + long lifespan
  const metalFactor = clamp((Z - 0.003) / 0.013, 0, 1);
  const lifeFactor = clamp(Math.log10(Math.max(1, lifespanMyr)) / 3.8, 0, 1);
  const massFactor = starMassSolar <= 1.8 ? 1.0 : clamp(2.5 / starMassSolar, 0.05, 0.9);
  const rockyPlanetPotential = Math.round(clamp(metalFactor * lifeFactor * massFactor * 100, 0, 99));

  // Keep massLog referenced cleanly
  void massLog;

  return {
    metallicity: Z,
    hydrogenRatio: H,
    heliumRatio: He,
    coolingEfficiency: Math.round(coolingEfficiency),
    cloudTempK,
    starMassSolar,
    surfaceTempK,
    lifespanMyr,
    spectralClass,
    populationLabel,
    coreColorHex,
    glowColorHex,
    coreColorCss,
    seedingYieldZ,
    rockyPlanetPotential,
    ratioOptimalDelta,
  };
}

export function formatLifespan(myr: number): string {
  if (myr >= 1000) {
    return `${(myr / 1000).toFixed(1)} Gyr`;
  }
  return `${myr.toFixed(1)} Myr`;
}

export function formatZ(z: number): string {
  return z.toFixed(4);
}

/**
 * Generates an orbital Habitable Zone scan result for the currently formed star.
 */
export function runHabitableZoneScan(metrics: StarMetrics): HabitableScanResult {
  // Luminosity scales roughly with M^3.2 for lower/mid stars, flatter for hypergiants
  const lum =
    metrics.starMassSolar > 20
      ? Math.pow(20, 3.0) * Math.pow(metrics.starMassSolar / 20, 1.4)
      : Math.pow(Math.max(0.7, metrics.starMassSolar), 3.2);

  const centerAu = Math.sqrt(lum);
  const innerAu = Math.round(centerAu * 0.85 * 100) / 100;
  const outerAu = Math.round(centerAu * 1.38 * 100) / 100;

  // Orbital temperature stability: long-lived low-mass stars have steady output
  const lifeStability = clamp((Math.log10(Math.max(1, metrics.lifespanMyr)) - 0.5) / 3.3, 0.04, 1);
  const ratioStability = clamp(1 - metrics.ratioOptimalDelta * 2.5, 0.55, 1);
  const tempStabilityPct = Math.round(clamp(lifeStability * ratioStability * 100, 5, 98));

  const rockyPlanetChancePct = metrics.rockyPlanetPotential;
  const isHabitable =
    metrics.starMassSolar <= 1.8 &&
    metrics.metallicity >= 0.012 &&
    tempStabilityPct >= 75 &&
    rockyPlanetChancePct >= 65;

  let verdict = '';
  if (metrics.metallicity < 0.002) {
    verdict =
      'No rocky planets possible yet: zero carbon, silicon, or iron dust exists, and this Blue Titan will explode in a few million years!';
  } else if (metrics.starMassSolar > 4.0) {
    verdict =
      'Too fierce and short-lived: radiation blasts the Habitable Zone far outward, and the star burns out before rocky worlds can cool.';
  } else if (!isHabitable) {
    verdict =
      'Promising disk! Raise Metallicity closer to Solar levels (Z >= 0.014) and balance H/He to forge a cozy, long-lived Sun-like star.';
  } else {
    verdict =
      'HABITABLE WORLD CONFIRMED! Stable liquid-water temperatures (12°C–24°C) and rocky iron-silicate planets can thrive for billions of years!';
  }

  const planets: ExoplanetCandidate[] = [];
  if (metrics.metallicity >= 0.001) {
    // Inner hot planet
    planets.push({
      name: 'Planet b',
      orbitAu: Math.round(innerAu * 0.52 * 100) / 100,
      tempC: Math.round(280 + metrics.starMassSolar * 18),
      type: 'Scorched Rock',
      inHabitableZone: false,
      orbitRadiusNorm: 0.34,
      angle: 0.7,
      speed: 1.35,
    });

    // Mid-zone candidate (temperate if habitable!)
    planets.push({
      name: isHabitable ? 'Terra Nova' : 'Planet c',
      orbitAu: Math.round(centerAu * 1.04 * 100) / 100,
      tempC: isHabitable ? 16 : Math.round(45 + (metrics.starMassSolar - 1) * 14),
      type: isHabitable
        ? 'Temperate Rocky'
        : metrics.metallicity >= 0.006
          ? 'Scorched Rock'
          : 'Gas Giant',
      inHabitableZone: isHabitable || metrics.starMassSolar <= 3.5,
      orbitRadiusNorm: 0.62,
      angle: 2.8,
      speed: 0.78,
    });

    // Outer cold planet
    planets.push({
      name: 'Planet d',
      orbitAu: Math.round(outerAu * 1.65 * 100) / 100,
      tempC: -135,
      type: metrics.metallicity >= 0.005 ? 'Frozen World' : 'Gas Giant',
      inHabitableZone: false,
      orbitRadiusNorm: 0.88,
      angle: 4.9,
      speed: 0.42,
    });
  }

  return {
    innerAu,
    outerAu,
    tempStabilityPct,
    rockyPlanetChancePct,
    verdict,
    isHabitable,
    planets,
  };
}
