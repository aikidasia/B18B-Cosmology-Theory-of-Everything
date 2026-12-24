import { CosmologyParams, DatasetMode, FitMetrics, Supernova } from './types';

// Speed of light / H0 in Mpc (using H0 = 70 km/s/Mpc)
const DH_MPC = 299792.458 / 70.0; // ~4282.75 Mpc

export const PRESET_MODELS: Record<
  'gravity' | 'lambdaCDM' | 'desi' | 'open',
  { name: string; label: string; params: CosmologyParams }
> = {
  gravity: {
    name: 'Gravity Only',
    label: 'Decelerating Universe (1998 Expectation)',
    params: { omegaM: 1.0, omegaL: 0.0, w: -1.0 },
  },
  open: {
    name: 'Low-Matter Coasting',
    label: 'Empty / Coasting Universe (No Dark Energy)',
    params: { omegaM: 0.3, omegaL: 0.0, w: -1.0 },
  },
  lambdaCDM: {
    name: 'Dark Energy (ΛCDM)',
    label: 'Accelerating Universe (Constant w = -1)',
    params: { omegaM: 0.30, omegaL: 0.70, w: -1.0 },
  },
  desi: {
    name: 'DESI Evolving Hint',
    label: 'Slowly Weakening Dark Energy (w = -0.82)',
    params: { omegaM: 0.31, omegaL: 0.69, w: -0.82 },
  },
};

/**
 * Evaluates dimensionless Hubble parameter E(z) for a general wCDM universe.
 * Clamped safely so even extreme slider combinations never produce NaN.
 */
function evalE(z: number, omegaM: number, omegaL: number, w: number): number {
  const zp1 = 1.0 + z;
  const omegaK = 1.0 - omegaM - omegaL;
  const matterTerm = omegaM * zp1 * zp1 * zp1;
  const deTerm = omegaL * Math.pow(zp1, 3.0 * (1.0 + w));
  const curvTerm = omegaK * zp1 * zp1;
  const e2 = matterTerm + deTerm + curvTerm;
  return Math.sqrt(Math.max(0.02, e2));
}

/**
 * Computes cosmological distance modulus μ(z) = 5 log10(d_L / Mpc) + 25
 * using Simpson's rule integration (24 subintervals, accuracy < 1e-5 mag).
 */
export function distanceModulus(z: number, params: CosmologyParams): number {
  const zSafe = Math.max(0.002, z);
  const { omegaM, omegaL, w } = params;
  const N = 24;
  const h = zSafe / N;

  let sum = 1.0 / evalE(0, omegaM, omegaL, w) + 1.0 / evalE(zSafe, omegaM, omegaL, w);
  for (let i = 1; i < N; i++) {
    const zi = i * h;
    sum += (i % 2 === 0 ? 2.0 : 4.0) / evalE(zi, omegaM, omegaL, w);
  }
  const chi = (h / 3.0) * sum; // dimensionless comoving integral

  const omegaK = 1.0 - omegaM - omegaL;
  let dm: number;
  if (Math.abs(omegaK) < 1e-4) {
    dm = DH_MPC * chi;
  } else if (omegaK > 0) {
    const sq = Math.sqrt(omegaK);
    dm = (DH_MPC / sq) * Math.sinh(sq * chi);
  } else {
    const sq = Math.sqrt(-omegaK);
    const arg = Math.min(Math.PI * 0.92, sq * chi);
    dm = (DH_MPC / sq) * Math.sin(arg);
  }

  const dL = Math.max(1.0, (1.0 + zSafe) * dm);
  return 5.0 * Math.log10(dL) + 25.0;
}

/**
 * Returns the currently displayed (interpolated during calibration) apparent brightness μ
 * and uncertainty σ for a supernova in the active dataset.
 */
export function getSupernovaObs(
  sn: Supernova,
  mode: DatasetMode
): { mu: number; sigma: number } {
  const rawMu = mode === '1998' ? sn.muRaw : sn.muDesiRaw;
  const cleanMu = mode === '1998' ? sn.muClean : sn.muDesiClean;
  const t = sn.calibAnim;
  return {
    mu: rawMu + (cleanMu - rawMu) * t,
    sigma: sn.sigmaRaw + (sn.sigmaClean - sn.sigmaRaw) * t,
  };
}

/**
 * Computes chi-squared, reduced chi-squared, fit accuracy (0-100), and high-z residuals.
 */
export function evaluateFit(
  supernovae: Supernova[],
  params: CosmologyParams,
  mode: DatasetMode
): FitMetrics {
  let chi2 = 0;
  let activeCount = 0;
  let calibratedCount = 0;
  let hazeRemaining = 0;
  let outliersExcluded = 0;
  let highZSum = 0;
  let highZCount = 0;

  for (const sn of supernovae) {
    if (sn.calibrated) calibratedCount++;
    if (sn.hazeLevel !== 'clear' && !sn.calibrated && !sn.excluded) {
      hazeRemaining++;
    }
    if (sn.isOutlier && sn.excluded) {
      outliersExcluded++;
    }
    if (sn.excluded) continue;

    const { mu, sigma } = getSupernovaObs(sn, mode);
    const modelMu = distanceModulus(sn.z, params);
    const diff = mu - modelMu;
    const pull = diff / sigma;
    chi2 += pull * pull;
    activeCount++;

    if (sn.z >= 0.5) {
      highZSum += diff;
      highZCount++;
    }
  }

  const dof = Math.max(1, activeCount - 2);
  const chi2Reduced = chi2 / dof;
  const meanHighZResidual = highZCount > 0 ? highZSum / highZCount : 0;

  // Map reduced chi-squared into a clear 0-100% Fit Accuracy score.
  // Reduced chi2 <= 1.05 gives ~96-100%; chi2 ~ 2.0 gives ~65%; chi2 > 5 drops below 20%.
  let fitScore = Math.round(100 * Math.exp(-0.42 * Math.max(0, chi2Reduced - 0.88)));
  // Slight bonus penalty if raw uncalibrated haze is still blurring the dataset
  if (hazeRemaining > 0 && fitScore > 88) {
    fitScore = Math.max(82, fitScore - Math.min(8, Math.ceil(hazeRemaining * 0.7)));
  }
  fitScore = Math.max(0, Math.min(100, fitScore));

  let verdict: 'poor' | 'close' | 'excellent' = 'poor';
  let verdictLabel = 'POOR FIT';
  if (fitScore >= 90) {
    verdict = 'excellent';
    verdictLabel = 'EXCELLENT FIT';
  } else if (fitScore >= 68) {
    verdict = 'close';
    verdictLabel = 'CLOSE FIT';
  }

  return {
    chi2,
    chi2Reduced,
    fitScore,
    activeCount,
    calibratedCount,
    hazeRemaining,
    outliersExcluded,
    meanHighZResidual,
    verdict,
    verdictLabel,
  };
}

/**
 * Plain-English description of the current universe physics based on sliders.
 */
export function describeUniverseState(params: CosmologyParams): {
  title: string;
  detail: string;
  tone: 'emerald' | 'amber' | 'crimson';
} {
  const { omegaM, omegaL, w } = params;
  // Deceleration parameter q0 = Omega_m / 2 + Omega_L * (1 + 3w) / 2
  const q0 = omegaM * 0.5 + omegaL * (1 + 3 * w) * 0.5;

  if (omegaL < 0.08) {
    return {
      title: 'Gravity-Dominated (Decelerating)',
      detail: 'Gravity pulls galaxies inward, slowing cosmic expansion over time.',
      tone: 'crimson',
    };
  }
  if (q0 > 0.05) {
    return {
      title: 'Still Slowing Down',
      detail: 'Matter gravity outweighs Dark Energy—expansion is still decelerating.',
      tone: 'amber',
    };
  }
  if (Math.abs(w + 1.0) > 0.08) {
    return {
      title: w > -1 ? 'Accelerating (Weakening Dark Energy)' : 'Accelerating (Phantom Dark Energy)',
      detail:
        w > -1
          ? `w = ${w.toFixed(2)} tests DESI-style hints that Dark Energy may slowly fade over cosmic time.`
          : `w = ${w.toFixed(2)} models Dark Energy growing even stronger as space expands.`,
      tone: 'amber',
    };
  }
  return {
    title: 'Accelerating Cosmos (ΛCDM)',
    detail: `Dark Energy (${Math.round(omegaL * 100)}%) pushes space apart faster and faster!`,
    tone: 'emerald',
  };
}
