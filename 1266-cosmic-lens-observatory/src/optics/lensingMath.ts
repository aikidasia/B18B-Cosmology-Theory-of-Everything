import type { ClusterConfig, MissionConfig, ObservatoryMetrics } from '../types';

export interface Vec2 {
  x: number;
  y: number;
}

/**
 * Converts cluster mass parameter (0.25..1.25) to Einstein radius in normalized
 * observatory coordinates (where shorter viewport axis spans [-1, 1]).
 */
export function massToEinsteinRadius(mass: number): number {
  return 0.095 + mass * 0.165;
}

/**
 * Computes the gravitational deflection vector alpha(theta) for one cluster
 * using a softened isothermal + quadrupole shear potential (SIE approximation).
 * This produces authentic arcs, Einstein rings, 4-image Einstein crosses, and caustics.
 */
export function clusterDeflection(
  tx: number,
  ty: number,
  c: ClusterConfig
): Vec2 {
  const dx = tx - c.x;
  const dy = ty - c.y;
  const thetaE = massToEinsteinRadius(c.mass);

  // Rotate into cluster's principal axis frame
  const cosA = Math.cos(c.angle);
  const sinA = Math.sin(c.angle);
  const rx = dx * cosA + dy * sinA;
  const ry = -dx * sinA + dy * cosA;

  const core = 0.014;
  const q = Math.max(0.55, 1.0 - c.ellipticity * 0.85);
  const rEll = Math.sqrt(rx * rx * q + (ry * ry) / q + core * core);

  // Isothermal deflection + quadrupole external shear for crisp 4-image crosses
  const baseScale = thetaE / rEll;
  let axLocal = baseScale * rx * q + c.ellipticity * 0.65 * rx;
  let ayLocal = baseScale * (ry / q) - c.ellipticity * 0.65 * ry;

  // Rotate back to world observatory frame
  const ax = axLocal * cosA - ayLocal * sinA;
  const ay = axLocal * sinA + ayLocal * cosA;
  return { x: ax, y: ay };
}

/**
 * Computes total deflection from all active clusters.
 */
export function totalDeflection(
  tx: number,
  ty: number,
  clusters: ClusterConfig[]
): Vec2 {
  let ax = 0;
  let ay = 0;
  for (let i = 0; i < clusters.length; i++) {
    const d = clusterDeflection(tx, ty, clusters[i]);
    ax += d.x;
    ay += d.y;
  }
  return { x: ax, y: ay };
}

/**
 * Computes gravitational potential well displacement for the visual spacetime grid.
 * Pulls grid vertices smoothly inward toward each massive cluster.
 */
export function spacetimeGridDisplacement(
  x: number,
  y: number,
  clusters: ClusterConfig[]
): { dx: number; dy: number; strain: number } {
  let dx = 0;
  let dy = 0;
  let strain = 0;

  for (let i = 0; i < clusters.length; i++) {
    const c = clusters[i];
    const vx = c.x - x;
    const vy = c.y - y;
    const distSq = vx * vx + vy * vy;
    const dist = Math.sqrt(distSq);
    const thetaE = massToEinsteinRadius(c.mass);
    const soft = thetaE * 0.55;
    // Smooth inward gravitational pinch that peaks near the Einstein radius
    const pull = (thetaE * thetaE * 0.62) / (distSq + soft * soft);
    const cappedPull = Math.min(pull, 0.42);
    dx += vx * cappedPull;
    dy += vy * cappedPull;
    strain += Math.min(1, (thetaE * 0.85) / (dist + soft * 0.7));
  }

  return { dx, dy, strain: Math.min(1, strain) };
}

/**
 * Evaluates current alignment focus (0..1), physical-feeling magnification multiplier,
 * and a helpful K-12 placement hint for the active mission.
 */
export function evaluateObservatoryMetrics(
  mission: MissionConfig,
  clusters: ClusterConfig[],
  prevLockProgress: number,
  dt: number
): ObservatoryMetrics {
  const src = mission.source;
  const t = mission.target;

  let focus = 0;
  let hint = '';

  if (t.twinMode && clusters.length >= 2) {
    // Twin-cluster mega-lens: both clusters should flank the source symmetrically
    const c0 = clusters[0];
    const c1 = clusters[1];
    const d0 = Math.hypot(c0.x - src.x, c0.y - src.y);
    const d1 = Math.hypot(c1.x - src.x, c1.y - src.y);
    const midDist = Math.hypot((c0.x + c1.x) * 0.5 - src.x, (c0.y + c1.y) * 0.5 - src.y);
    const sep = Math.hypot(c0.x - c1.x, c0.y - c1.y);

    const idealSep = 0.34;
    const midScore = Math.max(0, 1 - midDist / 0.28);
    const sepScore = Math.max(0, 1 - Math.abs(sep - idealSep) / 0.34);
    const massScore0 = rangeScore(c0.mass, t.idealMassMin, t.idealMassMax, 0.35);
    const massScore1 = rangeScore(c1.mass, t.idealMassMin, t.idealMassMax, 0.35);

    focus = midScore * 0.42 + sepScore * 0.3 + (massScore0 + massScore1) * 0.14;

    if (d0 > 0.34 || d1 > 0.34) {
      hint = 'Drag both golden clusters closer so they flank the distant cyan galaxy.';
    } else if (sep < 0.16) {
      hint = 'Give the two clusters a little breathing room on opposite sides of the target.';
    } else if (midDist > 0.08) {
      hint = 'Balance the two clusters evenly across the center of the cyan galaxy.';
    } else if (c0.mass < t.idealMassMin || c1.mass < t.idealMassMin) {
      hint = 'Tap each cluster and raise its Mass to merge their gravity wells.';
    } else {
      hint = 'Hold steady — merging gravity wells locked!';
    }
  } else {
    const c = clusters[0];
    const dist = Math.hypot(c.x - src.x, c.y - src.y);
    const thetaE = massToEinsteinRadius(c.mass);

    if (t.criticalCurveMode) {
      // Earendel: critical curve (radius ~= thetaE) must graze the ancient star!
      const curveError = Math.abs(dist - thetaE);
      const posScore = Math.max(0, 1 - curveError / 0.22);
      const massScore = rangeScore(c.mass, t.idealMassMin, t.idealMassMax, 0.38);
      focus = posScore * 0.72 + massScore * 0.28;

      if (c.mass < t.idealMassMin) {
        hint = 'Raise Cluster Mass to expand the glowing Critical Curve.';
      } else if (dist > thetaE + 0.04) {
        hint = 'Move the cluster closer until the cyan Critical Curve touches the ancient star.';
      } else if (dist < thetaE - 0.04) {
        hint = 'Slide the cluster slightly outward so the Critical Curve grazes the star.';
      } else {
        hint = 'Critical Curve grazing Earendel — hold steady to capture 1,000×+ zoom!';
      }
    } else {
      // Arc, Ring, Cross, or Supernova
      const posScore = rangeScore(dist, t.idealOffsetMin, t.idealOffsetMax, 0.38);
      const massScore = rangeScore(c.mass, t.idealMassMin, t.idealMassMax, 0.42);
      let shapeScore = 1;
      if (t.idealEllipticityMin !== undefined && t.idealEllipticityMax !== undefined) {
        shapeScore = rangeScore(
          c.ellipticity,
          t.idealEllipticityMin,
          t.idealEllipticityMax,
          0.26
        );
        focus = posScore * 0.46 + massScore * 0.26 + shapeScore * 0.28;
      } else {
        focus = posScore * 0.62 + massScore * 0.38;
      }

      if (dist > t.idealOffsetMax + 0.06) {
        hint = 'Drag the golden cluster closer to the faint cyan glow.';
      } else if (dist < t.idealOffsetMin - 0.015) {
        hint = 'Nudge the cluster slightly off-center to stretch a wide curved arc.';
      } else if (c.mass < t.idealMassMin) {
        hint = 'Increase Cluster Mass to bend more starlight and sharpen the image.';
      } else if (c.mass > t.idealMassMax) {
        hint = 'Reduce Cluster Mass slightly to tighten the focus.';
      } else if (
        t.idealEllipticityMin !== undefined &&
        c.ellipticity < t.idealEllipticityMin
      ) {
        hint = 'Increase Cluster Shape (Ellipticity) to split the light into 4 cross images!';
      } else if (
        t.idealEllipticityMax !== undefined &&
        c.ellipticity > t.idealEllipticityMax
      ) {
        hint = 'Lower Cluster Shape slightly to balance all four images.';
      } else {
        hint = 'Sharp cosmic focus! Hold steady to lock observation...';
      }
    }
  }

  focus = Math.max(0, Math.min(1, focus));

  // Compute luminous magnification multiplier
  const curved = Math.pow(focus, t.criticalCurveMode ? 4.2 : 2.3);
  const magnification = 1.0 + curved * (t.maxMagnification - 1.0);

  // Lock progress builds smoothly once focus >= 0.90
  let lockProgress = prevLockProgress;
  if (focus >= 0.9) {
    lockProgress = Math.min(1, prevLockProgress + dt * 0.85);
  } else {
    lockProgress = Math.max(0, prevLockProgress - dt * 1.4);
  }

  return {
    focus,
    magnification,
    hint,
    isLocked: lockProgress >= 1,
    lockProgress,
  };
}

function rangeScore(val: number, min: number, max: number, falloff: number): number {
  if (val >= min && val <= max) return 1;
  const err = val < min ? min - val : val - max;
  return Math.max(0, 1 - err / falloff);
}

/**
 * Returns the 4 approximate image positions for the Supernova time-delay labels
 * around the active cluster when aligned.
 */
export function getSupernovaImageMarkers(
  cluster: ClusterConfig
): Array<{ x: number; y: number; label: string; delayPhase: number }> {
  const r = massToEinsteinRadius(cluster.mass) * 1.08;
  const cosA = Math.cos(cluster.angle);
  const sinA = Math.sin(cluster.angle);
  const offsets: Array<[number, number, string, number]> = [
    [r * 1.12, 0, 'Image A • Day 0', 0.0],
    [-r * 1.08, 0, 'Image B • +18d', 0.25],
    [0, r * 0.92, 'Image C • +52d', 0.52],
    [0, -r * 0.92, 'Image D • +114d', 0.78],
  ];
  return offsets.map(([lx, ly, label, delayPhase]) => ({
    x: cluster.x + lx * cosA - ly * sinA,
    y: cluster.y + lx * sinA + ly * cosA,
    label,
    delayPhase,
  }));
}

export function formatMagnification(mag: number): string {
  if (mag >= 100) {
    return `${Math.round(mag).toLocaleString()}×`;
  }
  return `${mag.toFixed(1)}×`;
}
