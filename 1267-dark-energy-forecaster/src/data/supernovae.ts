import { distanceModulus } from '../cosmology';
import { HazeLevel, Supernova } from '../types';

// Deterministic PRNG (Mulberry32) so the 40 supernovae are consistent every session
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randNormal(rng: () => number): number {
  const u1 = Math.max(1e-6, rng());
  const u2 = rng();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

const HOST_GALAXIES = [
  'NGC 4526', 'ESO 325-G4', 'UGC 9391', 'MCG +01-32', 'PGC 51204',
  'IC 2163', 'SDSS J1412', 'GOODS-N 88', 'COSMOS-412', 'UDF-1904',
  'AEGIS-77', 'EGS-219', 'SXDS-503', 'DESI-G104', 'CANDELS-19',
  'MACS-J07', 'Abell 1689-B', 'CL 0024-9', 'HDF-N 44', 'HUDF-309',
];

const TELESCOPES = [
  'Cerro Tololo 4m',
  'Keck Deep Imager',
  'Space Telescope WFPC',
  'Very Large Array Opt.',
  'DESI Spectrograph',
  'Subaru Prime Focus',
];

// 40 redshifts spanning local universe (z=0.014) to deep space (z=1.18)
const REDSHIFTS: number[] = [
  0.014, 0.021, 0.029, 0.038, 0.049, 0.062, 0.078, 0.095,
  0.118, 0.145, 0.176, 0.210, 0.248, 0.285, 0.322, 0.360,
  0.398, 0.435, 0.470, 0.505, 0.540, 0.578, 0.615, 0.652,
  0.690, 0.728, 0.765, 0.802, 0.840, 0.878, 0.915, 0.952,
  0.988, 1.022, 1.055, 1.088, 1.118, 1.142, 1.165, 1.185,
];

const SN_CODES: string[] = [
  'SN 1995ac', 'SN 1996bo', 'SN 1997bq', 'SN 1998aq', 'SN 1998bu',
  'SN 1999ee', 'SN 1999aw', 'SN 1997ap', 'SN 1997ce', 'SN 1998ba',
  'SN 1998bi', 'SN 1997ck', 'SN 1997ez', 'SN 1998ay', 'SN 1998be',
  'SN 1997eq', 'SN 1997ff', 'SN 1998ax', 'SN 1998aw', 'SN 1998I',
  'SN 1998M', 'SN 1999ff', 'SN 1999fj', 'SN 1999fn', 'SN 1999fw',
  'SN 2000fr', 'SN 2001fo', 'SN 2002dd', 'SN 2002fw', 'SN 2002hp',
  'SN 2003eq', 'SN 2003ak', 'SN 2003dy', 'SN 2004ey', 'SN 2005ir',
  'SN 2006oa', 'SN 2023ds', 'SN 2024de', 'SN 2024si', 'SN 2024uv',
];

// Indices of supernovae affected by atmospheric haze / dust, and 3 severe dust outliers
const MODERATE_HAZE_INDICES = new Set([9, 14, 18, 22, 26, 30, 34, 37]);
const HEAVY_HAZE_INDICES = new Set([16, 24, 32, 38]);
const OUTLIER_INDICES = new Set([19, 28, 36]);

const TRUE_1998 = { omegaM: 0.30, omegaL: 0.70, w: -1.0 };
const TRUE_DESI = { omegaM: 0.31, omegaL: 0.69, w: -0.82 };

export function createSupernovaDataset(): Supernova[] {
  const rng = mulberry32(19980924);
  const list: Supernova[] = [];

  for (let i = 0; i < 40; i++) {
    const z = REDSHIFTS[i];
    const name = SN_CODES[i];
    const hostGalaxy = HOST_GALAXIES[i % HOST_GALAXIES.length];
    const telescope = TELESCOPES[i % TELESCOPES.length];

    const isOutlier = OUTLIER_INDICES.has(i);
    let hazeLevel: HazeLevel = 'clear';
    if (HEAVY_HAZE_INDICES.has(i) || isOutlier) {
      hazeLevel = 'heavy';
    } else if (MODERATE_HAZE_INDICES.has(i)) {
      hazeLevel = 'moderate';
    }

    // True underlying distance modulus for both datasets
    const true1998 = distanceModulus(z, TRUE_1998);
    const trueDesi = distanceModulus(z, TRUE_DESI);

    // Intrinsic Type Ia scatter (~0.10 - 0.14 mag)
    const sigmaClean = Number((0.11 + z * 0.07 + rng() * 0.03).toFixed(3));
    const intrinsicNoise = randNormal(rng) * sigmaClean * 0.62;

    // Atmospheric haze / cosmic dust widens error bar and biases apparent dimness
    let hazeBias = 0;
    let sigmaRaw = sigmaClean;
    if (isOutlier) {
      // Heavy interstellar dust makes it look far dimmer than cosmic distance alone
      hazeBias = (i % 2 === 0 ? 1 : -1) * (0.72 + rng() * 0.25);
      sigmaRaw = Number((sigmaClean + 0.32).toFixed(3));
    } else if (hazeLevel === 'heavy') {
      hazeBias = (rng() > 0.35 ? 1 : -1) * (0.36 + rng() * 0.16);
      sigmaRaw = Number((sigmaClean + 0.24).toFixed(3));
    } else if (hazeLevel === 'moderate') {
      hazeBias = (rng() > 0.4 ? 1 : -1) * (0.20 + rng() * 0.12);
      sigmaRaw = Number((sigmaClean + 0.15).toFixed(3));
    }

    // Outliers remain biased even after standard atmospheric haze calibration
    // so flagging/excluding them is a meaningful data-hygiene skill!
    const outlierResidual = isOutlier ? hazeBias * 0.78 : 0;

    const muClean = Number((true1998 + intrinsicNoise + outlierResidual).toFixed(3));
    const muRaw = Number((true1998 + intrinsicNoise + hazeBias).toFixed(3));

    const muDesiClean = Number((trueDesi + intrinsicNoise * 0.72 + outlierResidual).toFixed(3));
    const muDesiRaw = Number((trueDesi + intrinsicNoise * 0.72 + hazeBias).toFixed(3));

    let note = '';
    if (isOutlier) {
      note =
        'Dust Outlier Alert: Thick galaxy dust clouds severely warped this star’s brightness. Exclude it from the fit so it doesn’t skew your curve!';
    } else if (hazeLevel === 'heavy') {
      note =
        'Heavy Atmospheric Haze: Earth’s upper atmosphere blurred this faint light. Run Haze Calibration to shrink its error bar and recover true brightness.';
    } else if (hazeLevel === 'moderate') {
      note =
        'Moderate Sky Haze: Slight atmospheric scattering widened the error margin. Calibrating haze will tighten this measurement.';
    } else if (z < 0.1) {
      note =
        'Nearby Anchor: Close enough that gravity and Dark Energy barely differ here—anchors the starting slope of the Hubble curve.';
    } else if (z > 0.85) {
      note =
        'Deep-Space Standard Candle: Exploded over 7 billion years ago! Its extra dimness is key evidence that cosmic expansion sped up.';
    } else {
      note =
        'Clean Spectrum: Crisp Type Ia light curve with low uncertainty—ideal for distinguishing decelerating vs. accelerating expansion.';
    }

    list.push({
      id: i + 1,
      name,
      z,
      muRaw,
      muClean,
      muDesiRaw,
      muDesiClean,
      sigmaRaw,
      sigmaClean,
      hazeLevel,
      isOutlier,
      hostGalaxy,
      telescope,
      note,
      calibrated: hazeLevel === 'clear',
      excluded: false,
      inspected: false,
      calibAnim: hazeLevel === 'clear' ? 1 : 0,
    });
  }

  return list;
}
