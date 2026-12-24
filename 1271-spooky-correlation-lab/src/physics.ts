import { PairResult, PhotonOutcome } from './types';

/**
 * Returns the acute relative angle Δθ in [0, 90] degrees between two polarizers.
 */
export function relativeAngle(thetaA: number, thetaB: number): number {
  let diff = Math.abs(thetaA - thetaB) % 180;
  if (diff > 90) diff = 180 - diff;
  return Math.round(diff * 10) / 10;
}

/**
 * True quantum mechanical probability that two polarization-entangled photons
 * produce matching outcomes (++ or --) at relative polarizer angle Δθ:
 *   P_match(Δθ) = cos²(Δθ)
 */
export function quantumMatchProb(deltaDeg: number): number {
  const rad = (deltaDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  return c * c;
}

/**
 * Classical local hidden-variable (LHV) ceiling for isotropic pre-agreed polarization
 * instructions across relative polarizer angle Δθ in [0, 90]:
 *   P_classical(Δθ) = 1 - Δθ / 90°
 *
 * Key Bell test values:
 *   Δθ = 0°    -> Classical 100.0%, Quantum 100.0%
 *   Δθ = 22.5° -> Classical  75.0%, Quantum  85.4%  (+10.4% Bell Violation!)
 *   Δθ = 45°   -> Classical  50.0%, Quantum  50.0%
 *   Δθ = 67.5° -> Classical  25.0%, Quantum  14.6%  (10.4% stronger anti-correlation!)
 *   Δθ = 90°   -> Classical   0.0%, Quantum   0.0%
 */
export function classicalCeilingProb(deltaDeg: number): number {
  const clamped = Math.max(0, Math.min(90, deltaDeg));
  return 1 - clamped / 90;
}

/**
 * Samples a single entangled photon pair.
 * - Detector A outcome is strictly 50/50 random (+1 or -1).
 * - Detector B matches A with probability cos²(Δθ).
 * - Marginally, Detector B is also strictly 50/50 random regardless of θA!
 */
export function sampleEntangledPair(
  thetaA: number,
  thetaB: number,
  rng: () => number = Math.random
): PairResult {
  const deltaDeg = relativeAngle(thetaA, thetaB);
  const pMatch = quantumMatchProb(deltaDeg);
  const a: PhotonOutcome = rng() < 0.5 ? 1 : -1;
  const matched = rng() < pMatch;
  const b: PhotonOutcome = matched ? a : (a === 1 ? -1 : 1);
  return { a, b, matched, thetaA, thetaB, deltaDeg };
}

/**
 * Checks whether the current trial statistics demonstrate a Bell's Inequality violation
 * beyond the classical local hidden-variable ceiling.
 */
export function isBellViolationMeasured(
  trials: number,
  matches: number,
  deltaDeg: number
): boolean {
  if (trials < 20) return false;
  const measured = matches / trials;
  const classical = classicalCeilingProb(deltaDeg);
  // High-correlation Bell zone (0 < Δθ < 45°, e.g., 22.5° where classical ceiling is 75% and quantum is 85.4%)
  if (deltaDeg > 5 && deltaDeg < 42 && measured > classical + 0.025) {
    return true;
  }
  // High-anti-correlation Bell zone (45° < Δθ < 90°, e.g., 67.5° where classical floor is 25% and quantum is 14.6%)
  if (deltaDeg > 48 && deltaDeg < 85 && measured < classical - 0.025) {
    return true;
  }
  return false;
}
