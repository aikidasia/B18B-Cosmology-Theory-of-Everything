import type { OrbitMode, ZoneType } from '../types';

/**
 * Kerr Black Hole Physics (Geometric units: G = c = M = 1)
 * Scales cleanly to 2D top-down world coordinates where 1 r_g = RG_PX pixels.
 */
export const RG_PX = 34; // 1 gravitational radius (GM/c^2) in world pixels

export interface KerrRadii {
  spin: number;
  rHorizon: number;      // r_+ = 1 + sqrt(1 - a^2)
  rErgosphere: number;   // equatorial static limit = 2.0 r_g
  rIscoPro: number;      // co-rotating ISCO (Bardeen-Press-Teukolsky)
  rIscoRetro: number;    // counter-rotating ISCO (Bardeen-Press-Teukolsky)
}

export function clampSpin(a: number): number {
  if (!Number.isFinite(a)) return 0.92;
  return Math.max(0.0, Math.min(0.995, a));
}

/**
 * Computes exact Kerr metric characteristic radii in units of r_g = GM/c^2.
 */
export function computeKerrRadii(rawSpin: number): KerrRadii {
  const a = clampSpin(rawSpin);
  const rHorizon = 1 + Math.sqrt(Math.max(0, 1 - a * a));
  const rErgosphere = 2.0;

  // Exact Bardeen-Press-Teukolsky (1972) ISCO formula
  const oneMinusA2 = Math.max(1e-9, 1 - a * a);
  const z1 =
    1 +
    Math.cbrt(oneMinusA2) * (Math.cbrt(1 + a) + Math.cbrt(Math.max(0, 1 - a)));
  const z2 = Math.sqrt(3 * a * a + z1 * z1);
  const term = Math.sqrt(Math.max(0, (3 - z1) * (3 + z1 + 2 * z2)));

  const rIscoPro = 3 + z2 - term;
  const rIscoRetro = 3 + z2 + term;

  return {
    spin: a,
    rHorizon,
    rErgosphere,
    rIscoPro,
    rIscoRetro,
  };
}

/**
 * Frame-dragging angular velocity omega(r) in rad/s (visual + orbital coupling).
 * True Kerr equatorial omega = 2a / (r^3 + a^2 r + 2a^2).
 */
export function frameDraggingOmega(rRg: number, spin: number): number {
  const r = Math.max(0.85, rRg);
  const a = clampSpin(spin);
  const raw = (2 * a) / (r * r * r + a * a * r + 2 * a * a);
  // Scale to crisp gameplay angular speed (rad/sec)
  return raw * 2.9;
}

/**
 * Circular orbital speed (in r_g / sec) for a given radius, spin, and direction.
 * Counter-clockwise (+1) is prograde (co-rotating with black hole spin).
 * Clockwise (-1) is retrograde (counter-rotating).
 */
export function circularOrbitSpeed(rRg: number, spin: number, mode: OrbitMode): number {
  const r = Math.max(1.2, rRg);
  const a = clampSpin(spin);
  const s = mode === 'corotating' ? 1 : -1;
  // Kerr equatorial circular angular velocity: Omega = s / (r^(3/2) + s * a)
  // Multiply by r for tangential speed, scaled by gameplay gravity constant MU
  const sqrtMu = Math.sqrt(GRAVITY_MU);
  const omega = sqrtMu / (Math.pow(r, 1.5) + s * a * 0.55);
  return omega * r;
}

export const GRAVITY_MU = 15.5; // Tuned so orbits feel graceful, responsive, and readable

export interface ShipPhysicsState {
  x: number; // in r_g units (black hole at 0,0)
  y: number;
  vx: number; // in r_g / sec
  vy: number;
  heading: number; // radians
  hasBallast: boolean;
  penroseBoosted: boolean;
  penroseBonusEnergy: number;
  penroseBoostTimer: number;
}

export interface StepResult {
  rRg: number;
  zone: ZoneType;
  energy: number;
  angularMomentum: number;
  isCounterUnstable: boolean;
  hitHorizon: boolean;
}

/**
 * Classifies current radial distance into a Kerr spacetime zone.
 */
export function classifyZone(rRg: number, radii: KerrRadii): ZoneType {
  if (rRg <= radii.rHorizon * 1.03) return 'EVENT_HORIZON';
  if (rRg <= radii.rErgosphere) return 'ERGOSPHERE';
  if (rRg <= radii.rIscoPro * 1.25) return 'ISCO_ZONE';
  return 'SAFE_SPACE';
}

export function zoneDisplayName(zone: ZoneType): string {
  switch (zone) {
    case 'EVENT_HORIZON':
      return 'Event Horizon';
    case 'ERGOSPHERE':
      return 'Ergosphere';
    case 'ISCO_ZONE':
      return 'ISCO Rim';
    default:
      return 'Safe Space';
  }
}

/**
 * Computes dimensionless specific orbital energy E (baseline ~1.0 in Safe Space,
 * rising to >1.20 after a successful Penrose Process extraction).
 */
export function computeOrbitalEnergy(state: ShipPhysicsState, spin: number): number {
  const r = Math.max(1.0, Math.hypot(state.x, state.y));
  const v2 = state.vx * state.vx + state.vy * state.vy;
  // Authentic relativistic specific energy E/mc^2: ~0.95 in bound orbit, >1.20 after Penrose extraction
  const specificE = 1.0 + (0.5 * v2 - GRAVITY_MU / r) * 0.014 + state.penroseBonusEnergy;
  const lz = -(state.x * state.vy - state.y * state.vx);
  const spinCouple = lz > 0 ? (spin * 0.018) / r : 0;
  return Math.max(0.65, Math.min(2.5, specificE + spinCouple));
}

/**
 * Steps the spacecraft physics using 4 sub-steps for crisp orbital stability.
 * Convention: +x right, +y down on screen; counter-clockwise in screen coords is (x*vy - y*vx < 0).
 * Let's define prograde (co-rotating) as counter-clockwise visually on screen!
 * In screen coords (y down):
 *   angle theta = atan2(y, x). Counter-clockwise means d(theta)/dt < 0.
 *   Unit tangent CCW = (sin(theta), -cos(theta)) = (y/r, -x/r).
 *   Prograde angular momentum Lz = -(x * vy - y * vx) > 0.
 */
export function stepShipPhysics(
  state: ShipPhysicsState,
  dt: number,
  thrustX: number,
  thrustY: number,
  spin: number
): StepResult {
  const radii = computeKerrRadii(spin);
  const subSteps = 4;
  const h = Math.min(dt, 0.05) / subSteps;
  const THRUST_ACCEL = 4.6;

  let isCounterUnstable = false;
  let hitHorizon = false;

  for (let i = 0; i < subSteps; i++) {
    const r2 = state.x * state.x + state.y * state.y;
    const r = Math.max(0.5, Math.sqrt(r2));
    const ux = state.x / r; // radial outward unit vector
    const uy = state.y / r;

    // Prograde (CCW on screen) unit tangent vector: (y/r, -x/r)
    const tx = uy;
    const ty = -ux;

    // Prograde angular momentum L > 0 when moving CCW
    const vTan = state.vx * tx + state.vy * ty;
    const L = r * vTan;

    // Base gravitational acceleration
    let aRadial = -GRAVITY_MU / (r * r);

    // Relativistic effective potential correction:
    // For counter-rotating orbits (L < 0) inside rIscoRetro, the effective barrier collapses
    // causing genuine inward spiral instability!
    if (L < -0.5 && r < radii.rIscoRetro && r > radii.rHorizon) {
      const depth = (radii.rIscoRetro - r) / Math.max(1.0, radii.rIscoRetro - radii.rHorizon);
      aRadial -= depth * 1.85 * (1 + spin * 0.8);
      isCounterUnstable = true;
    }

    // For co-rotating orbits (L > 0) inside rIscoPro (and outside horizon), gentle relativistic plunge
    if (L > 0.5 && r < radii.rIscoPro * 0.94 && r > radii.rHorizon && !state.penroseBoosted) {
      const depth = (radii.rIscoPro - r) / Math.max(0.4, radii.rIscoPro - radii.rHorizon);
      aRadial -= depth * 0.75;
    }

    // Frame-dragging swirl acceleration (prograde tangential push proportional to omega(r))
    const omega = frameDraggingOmega(r, spin);
    const vDragTarget = omega * r;
    // Stronger coupling inside the Ergosphere so nothing can stand still!
    const dragCoupling = r <= radii.rErgosphere ? 2.6 : 0.75;
    const aTanDrag = (vDragTarget - vTan) * dragCoupling * (spin > 0.01 ? 1 : 0);

    // Combine radial gravity + frame-dragging swirl + player thrust
    const ax = aRadial * ux + aTanDrag * tx + thrustX * THRUST_ACCEL;
    const ay = aRadial * uy + aTanDrag * ty + thrustY * THRUST_ACCEL;

    state.vx += ax * h;
    state.vy += ay * h;

    // Gentle outer boundary containment so player never drifts off into infinity
    const newX = state.x + state.vx * h;
    const newY = state.y + state.vy * h;
    const newR = Math.hypot(newX, newY);
    if (newR > 11.2) {
      const pull = (newR - 11.2) * 3.5;
      state.vx -= (newX / newR) * pull * h;
      state.vy -= (newY / newR) * pull * h;
    }

    state.x += state.vx * h;
    state.y += state.vy * h;

    // Speed cap for clean playability
    const spd = Math.hypot(state.vx, state.vy);
    const maxSpd = 9.8;
    if (spd > maxSpd) {
      state.vx = (state.vx / spd) * maxSpd;
      state.vy = (state.vy / spd) * maxSpd;
    }

    if (Math.hypot(state.x, state.y) <= radii.rHorizon * 1.03) {
      hitHorizon = true;
      break;
    }
  }

  if (state.penroseBoostTimer > 0) {
    state.penroseBoostTimer = Math.max(0, state.penroseBoostTimer - dt);
  }

  const rRg = Math.hypot(state.x, state.y);
  const zone = classifyZone(rRg, radii);
  const tx = state.y / Math.max(0.001, rRg);
  const ty = -state.x / Math.max(0.001, rRg);
  const angularMomentum = rRg * (state.vx * tx + state.vy * ty);
  const energy = computeOrbitalEnergy(state, spin);

  // Replenish ballast once player returns to Safe Space after a completed boost
  if (!state.hasBallast && rRg > radii.rErgosphere + 2.2 && state.penroseBoostTimer <= 0.2) {
    state.hasBallast = true;
  }

  return {
    rRg,
    zone,
    energy,
    angularMomentum,
    isCounterUnstable,
    hitHorizon,
  };
}

/**
 * Creates a clean initial circular orbit state for either Co-Rotating or Counter-Rotating launch.
 */
export function createLaunchOrbitState(mode: OrbitMode, spin: number): ShipPhysicsState {
  const radii = computeKerrRadii(spin);
  // Co-rotating launches comfortably near Co-Rot ISCO; Counter-rotating launches just outside Counter-Rot ISCO
  const rStart =
    mode === 'corotating'
      ? Math.max(3.6, radii.rIscoPro + 1.35)
      : Math.min(9.6, Math.max(6.8, radii.rIscoRetro + 0.55));
  const speed = circularOrbitSpeed(rStart, spin, mode);
  // Start at top-right or right (x = rStart, y = 0)
  // Prograde (CCW on screen) at (r, 0) has velocity (0, -speed)
  // Retrograde (CW on screen) at (r, 0) has velocity (0, +speed)
  const dir = mode === 'corotating' ? -1 : 1;
  return {
    x: rStart,
    y: 0,
    vx: 0,
    vy: dir * speed,
    heading: dir < 0 ? -Math.PI / 2 : Math.PI / 2,
    hasBallast: true,
    penroseBoosted: false,
    penroseBonusEnergy: 0,
    penroseBoostTimer: 0,
  };
}

/**
 * Executes the Penrose Process split inside the Ergosphere!
 * Drops ballast retrograde (negative energy orbit) and slingshots the ship prograde + outward.
 */
export function executePenroseSplit(
  state: ShipPhysicsState,
  spin: number
): {
  success: boolean;
  energyGain: number;
  ballastVx: number;
  ballastVy: number;
} {
  const radii = computeKerrRadii(spin);
  const r = Math.hypot(state.x, state.y);
  if (!state.hasBallast || r > radii.rErgosphere || r <= radii.rHorizon) {
    return { success: false, energyGain: 0, ballastVx: 0, ballastVy: 0 };
  }

  const ux = state.x / r;
  const uy = state.y / r;
  const tx = uy;  // prograde CCW tangent
  const ty = -ux;

  // Depth inside ergosphere (0 at edge, 1 near event horizon)
  const depth = Math.max(
    0.15,
    Math.min(1, (radii.rErgosphere - r) / Math.max(0.15, radii.rErgosphere - radii.rHorizon))
  );

  // Theoretical maximum Penrose efficiency for extremal Kerr is ~29%; scale nicely with spin & depth
  const energyGain = Number((0.14 + spin * 0.14 * (0.45 + 0.55 * depth)).toFixed(3));

  // Slingshot spacecraft outward + prograde!
  const boostPrograde = 2.5 + spin * 1.45;
  const boostOutward = 2.3 + depth * 0.9;
  state.vx = state.vx * 0.45 + tx * boostPrograde + ux * boostOutward;
  state.vy = state.vy * 0.45 + ty * boostPrograde + uy * boostOutward;
  state.hasBallast = false;
  state.penroseBoosted = true;
  state.penroseBonusEnergy = Math.min(0.42, state.penroseBonusEnergy + energyGain);
  state.penroseBoostTimer = 4.5;

  // Ballast gets kicked retrograde & inward into a negative-energy plunging path
  const ballastVx = -tx * 1.8 - ux * 1.4;
  const ballastVy = -ty * 1.8 - uy * 1.4;

  return {
    success: true,
    energyGain,
    ballastVx,
    ballastVy,
  };
}
