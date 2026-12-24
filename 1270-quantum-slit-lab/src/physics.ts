import type { ParticleType, SimParams } from './types';

export const HISTOGRAM_BINS = 80;

/**
 * Relative base wavelength factor per particle type so electrons, photons,
 * and heavier atoms produce visibly distinct fringe spacings on the bench.
 */
const PARTICLE_BASE_LAMBDA: Record<ParticleType, number> = {
  electron: 1.0,
  photon: 1.28,
  atom: 0.62,
};

/**
 * Computes effective wavelength in visual bench units (normalized around ~1.0)
 * and a realistic educational nanometer readout.
 * For matter particles (electron, atom), higher momentumScale -> shorter de Broglie λ = h/(mv).
 * For photons, momentumScale represents frequency/energy -> higher energy -> shorter λ.
 */
export function computeEffectiveWavelength(params: SimParams): {
  visualLambda: number;
  displayNm: number;
  unitLabel: string;
} {
  const base = PARTICLE_BASE_LAMBDA[params.particleType];
  const visualLambda = (base * params.wavelengthScale) / Math.max(0.35, params.momentumScale);

  if (params.particleType === 'photon') {
    // Visible/near-UV optical range ~380nm - 720nm
    const nm = Math.round(520 * (visualLambda / 1.28));
    return { visualLambda, displayNm: Math.max(220, Math.min(950, nm)), unitLabel: 'nm' };
  }
  if (params.particleType === 'atom') {
    // Ultracold helium atom de Broglie wavelength in picometers (0.01 - 0.15 nm)
    const pm = +(60 * (visualLambda / 0.62)).toFixed(1);
    return { visualLambda, displayNm: pm, unitLabel: 'pm' };
  }
  // Electron de Broglie wavelength ~0.05 - 0.30 nm (scaled nicely for K-12 readability)
  const nm = +(0.12 * visualLambda).toFixed(3);
  return { visualLambda, displayNm: nm, unitLabel: 'nm' };
}

function sinc(x: number): number {
  if (Math.abs(x) < 1e-6) return 1.0;
  return Math.sin(x) / x;
}

/**
 * Evaluates unnormalized quantum probability density P(y) for y in [-1, 1].
 * - When detectorOn is FALSE: True double-slit wave interference:
 *     I(y) = cos^2(pi * d * sin(theta) / lambda) * sinc^2(pi * a * sin(theta) / lambda)
 * - When detectorOn is TRUE: Wave-function collapse (decoherence):
 *     Two classical single-slit Gaussian/diffraction bands centered at +/- slitOffset.
 */
export function evaluateProbabilityDensity(y: number, params: SimParams): number {
  const { visualLambda } = computeEffectiveWavelength(params);
  const lambda = Math.max(0.22, visualLambda);

  if (params.detectorOn) {
    // Two distinct classical bands aligned with the two slits
    const bandCenter = 0.16 * params.slitSeparation;
    const bandSigma = 0.085 + 0.045 * params.slitWidth + 0.03 * lambda;
    const g1 = Math.exp(-0.5 * Math.pow((y - bandCenter) / bandSigma, 2));
    const g2 = Math.exp(-0.5 * Math.pow((y + bandCenter) / bandSigma, 2));
    return 0.5 * (g1 + g2);
  }

  // Wave interference mode:
  // Scale constants chosen so default settings show 5-7 unmistakable glowing emerald fringes
  const sinTheta = y * 0.65;
  const k = Math.PI / (lambda * 0.24);
  const interference = Math.cos(k * params.slitSeparation * sinTheta);
  const diffractionArg = k * params.slitWidth * 0.42 * sinTheta;
  const envelope = sinc(diffractionArg);
  // Subtle broad Gaussian window so tails stay cleanly within the screen
  const windowFade = Math.exp(-1.1 * y * y);
  return interference * interference * envelope * envelope * windowFade;
}

/**
 * Precomputes a normalized probability curve and cumulative distribution function (CDF)
 * over N bins in [-1, 1] for fast, exact inverse-CDF sampling and live curve rendering.
 */
export interface DistributionCache {
  bins: number;
  pdf: Float32Array; // Normalized peak = 1.0 for display
  cdf: Float32Array; // Cumulative 0..1 for exact sampling
}

export function buildDistribution(params: SimParams, bins = 200): DistributionCache {
  const pdf = new Float32Array(bins);
  const cdf = new Float32Array(bins);
  let sum = 0;
  let maxVal = 1e-6;

  for (let i = 0; i < bins; i++) {
    const y = -1 + (2 * (i + 0.5)) / bins;
    const val = evaluateProbabilityDensity(y, params);
    pdf[i] = val;
    sum += val;
    if (val > maxVal) maxVal = val;
  }

  let running = 0;
  for (let i = 0; i < bins; i++) {
    running += pdf[i] / (sum || 1);
    cdf[i] = running;
    pdf[i] = pdf[i] / maxVal;
  }
  cdf[bins - 1] = 1.0;

  return { bins, pdf, cdf };
}

/**
 * Samples a landing position y in [-1, 1] from the quantum probability distribution.
 */
export function sampleLandingY(dist: DistributionCache, rng: () => number = Math.random): number {
  const u = rng();
  let lo = 0;
  let hi = dist.bins - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (dist.cdf[mid] < u) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  const binWidth = 2 / dist.bins;
  const yCenter = -1 + (lo + 0.5) * binWidth;
  return Math.max(-0.98, Math.min(0.98, yCenter + (rng() - 0.5) * binWidth));
}

/**
 * Computes normalized slit centers in screen-normalized Y coordinates [-1, 1].
 */
export function getSlitGeometry(params: SimParams): {
  topSlitY: number;
  bottomSlitY: number;
  halfSlitHeight: number;
} {
  const sep = 0.16 * params.slitSeparation;
  const halfSlitHeight = 0.025 + 0.028 * params.slitWidth;
  return {
    topSlitY: -sep,
    bottomSlitY: sep,
    halfSlitHeight,
  };
}
