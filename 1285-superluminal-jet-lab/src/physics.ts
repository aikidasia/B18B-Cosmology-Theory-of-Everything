import type { MissionDef, RelativisticMetrics } from './types';

export const MIN_ANGLE_DEG = 10;
export const MAX_ANGLE_DEG = 90;
export const SPEED_PRESETS = [0.98, 0.99] as const;

export function clampAngle(deg: number): number {
  if (!Number.isFinite(deg)) return 45;
  return Math.max(MIN_ANGLE_DEG, Math.min(MAX_ANGLE_DEG, deg));
}

export function clampBeta(beta: number): number {
  if (!Number.isFinite(beta)) return 0.98;
  return Math.max(0.5, Math.min(0.995, beta));
}

export function computeMetrics(betaInput: number, thetaDegInput: number): RelativisticMetrics {
  const beta = clampBeta(betaInput);
  const thetaDeg = clampAngle(thetaDegInput);
  const thetaRad = (thetaDeg * Math.PI) / 180;

  const sinT = Math.sin(thetaRad);
  const cosT = Math.cos(thetaRad);

  const gamma = 1 / Math.sqrt(1 - beta * beta);
  const betaTransverse = beta * sinT;
  const betaLineOfSight = beta * cosT;
  const timeFactor = Math.max(1e-6, 1 - betaLineOfSight);
  const compression = 1 / timeFactor;
  const betaApparent = betaTransverse / timeFactor;

  const dopplerFactor = 1 / (gamma * timeFactor);
  const brightnessBoost = Math.pow(dopplerFactor, 3);

  const peakAngleDeg = (Math.acos(beta) * 180) / Math.PI;
  const peakBetaApparent = beta * gamma;

  return {
    beta,
    thetaDeg,
    thetaRad,
    gamma,
    betaTransverse,
    betaLineOfSight,
    timeFactor,
    compression,
    betaApparent,
    dopplerFactor,
    brightnessBoost,
    peakAngleDeg,
    peakBetaApparent,
    isSuperluminal: betaApparent > 1.0,
  };
}

export interface MissionCheckResult {
  passed: boolean;
  hint: string;
}

export function evaluateMission(
  mission: MissionDef,
  metrics: RelativisticMetrics
): MissionCheckResult {
  // Check speed requirement first if mission specifies a preset
  if (mission.requiredBeta !== undefined) {
    if (Math.abs(metrics.beta - mission.requiredBeta) > 0.004) {
      return {
        passed: false,
        hint: `Switch Jet Speed to ${mission.requiredBeta.toFixed(2)}c for this experiment (currently ${metrics.beta.toFixed(2)}c).`,
      };
    }
  }

  // Check angle range if specified
  if (mission.targetAngleRange) {
    const [minA, maxA] = mission.targetAngleRange;
    if (metrics.thetaDeg < minA) {
      return {
        passed: false,
        hint: `Angle ${metrics.thetaDeg.toFixed(1)}° is too shallow! Because light-travel compression is ${metrics.compression.toFixed(1)}× here, tilt the jet upward toward ${minA}°–${maxA}°.`,
      };
    }
    if (metrics.thetaDeg > maxA) {
      return {
        passed: false,
        hint: `Angle ${metrics.thetaDeg.toFixed(1)}° is too wide (compression only ${metrics.compression.toFixed(1)}×). Rotate the jet closer to Earth (${minA}°–${maxA}°) so later wavefronts catch up!`,
      };
    }
  }

  // Check apparent speed range if specified
  if (mission.targetApparentRange) {
    const [minApp, maxApp] = mission.targetApparentRange;
    if (metrics.betaApparent < minApp) {
      if (metrics.thetaDeg < metrics.peakAngleDeg) {
        return {
          passed: false,
          hint: `Apparent speed is ${metrics.betaApparent.toFixed(2)}c (below ${minApp.toFixed(1)}c). You rotated past the peak angle—tilt slightly up to increase the sideways sky projection!`,
        };
      }
      return {
        passed: false,
        hint: `Apparent speed is ${metrics.betaApparent.toFixed(2)}c (need ${minApp.toFixed(1)}c–${maxApp.toFixed(1)}c). Light-travel time is only compressed ${metrics.compression.toFixed(1)}×—aim closer to Earth (smaller θ)!`,
      };
    }
    if (metrics.betaApparent > maxApp) {
      return {
        passed: false,
        hint: `Apparent speed is ${metrics.betaApparent.toFixed(2)}c—too fast for the ${minApp.toFixed(1)}c–${maxApp.toFixed(1)}c target! Light-travel compression (${metrics.compression.toFixed(1)}×) is too extreme; increase θ slightly.`,
      };
    }
  }

  if (mission.requireTrueSubluminalCheck && metrics.beta >= 1.0) {
    return {
      passed: false,
      hint: 'True plasma velocity must remain strictly below 1.00c!',
    };
  }

  return {
    passed: true,
    hint: `Verified! True speed stayed at ${metrics.beta.toFixed(2)}c while light-travel compression (${metrics.compression.toFixed(1)}×) produced ${metrics.betaApparent.toFixed(2)}c across the sky.`,
  };
}
