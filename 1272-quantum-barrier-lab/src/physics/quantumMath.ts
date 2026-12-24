import { QuantumParams } from '../types';

/**
 * Pure 1D Quantum Mechanics & Heisenberg Uncertainty calculations for
 * Quantum Barrier Lab.
 *
 * Units are normalized so barrier height V0 = 1.0 and ħ = 1.0.
 */

export function computeMomentumSpread(positionDeltaX: number): number {
  const dx = Math.max(0.15, Math.min(1.0, positionDeltaX));
  // Δx · Δp >= ħ / 2 -> normalized display scale where dx = 1 gives Δp = 1.0, dx = 0.18 gives Δp = 5.56
  return 1.0 / dx;
}

/**
 * Computes realistic quantum tunneling transmission probability T(E, L, Δx)
 * through a classically forbidden rectangular potential barrier (E < V0 = 1.0),
 * incorporating the high-momentum tail created by Heisenberg position confinement (Δx).
 */
export function computeTunnelingProbability(params: QuantumParams): number {
  const L = Math.max(0.15, Math.min(1.0, params.barrierThickness));
  const E = Math.max(0.15, Math.min(0.92, params.particleEnergy));
  const dx = Math.max(0.18, Math.min(1.0, params.positionDeltaX));

  // Tighter Δx widens momentum distribution Δp, raising effective kinetic energy
  // in the high-momentum tail of the wave packet.
  const deltaP = computeMomentumSpread(dx);
  const uncertaintyBoost = Math.min(0.28, (deltaP - 1.0) * 0.058);
  const effectiveE = Math.min(0.975, E + uncertaintyBoost);

  // Decay constant κ = sqrt(V0 - E_eff) * scale
  const deficit = Math.max(0.025, 1.0 - effectiveE);
  const kappa = Math.sqrt(deficit) * 5.2;

  // WKB / rectangular barrier transmission approximation: T = 1 / (1 + sinh^2(κ L) * factor)
  const kl = kappa * L;
  const sinhKl = Math.sinh(kl);
  const denom = 1 + (sinhKl * sinhKl) / (4 * effectiveE * deficit + 0.12);
  const prob = 1 / denom;

  return Math.max(0.02, Math.min(0.94, prob));
}

/**
 * Computes spatial decay rate inside the barrier for rendering the evanescent wave.
 */
export function computeBarrierDecay(params: QuantumParams): number {
  const E = Math.max(0.15, Math.min(0.92, params.particleEnergy));
  const deltaP = computeMomentumSpread(params.positionDeltaX);
  const effectiveE = Math.min(0.96, E + Math.min(0.26, (deltaP - 1.0) * 0.055));
  return Math.sqrt(Math.max(0.04, 1.0 - effectiveE)) * 4.4;
}

/**
 * Evaluates the steady-state glowing oscilloscope probability wave ψ(u, t)
 * across normalized horizontal coordinate u in [0, 1], with barrier spanning
 * [barrierLeft, barrierRight].
 *
 * Returns { real, prob, region } for crisp oscilloscope drawing.
 */
export function sampleOscilloscopeWave(
  u: number,
  time: number,
  params: QuantumParams,
  barrierLeft: number,
  barrierRight: number,
  transmissionProb: number
): { yNorm: number; envelope: number; region: 'incident' | 'barrier' | 'tunneled' } {
  const deltaP = computeMomentumSpread(params.positionDeltaX);
  // Wave number k increases with energy and shows higher-frequency harmonics when Δp is wide
  const k = 26 + params.particleEnergy * 34;
  const omega = 5.2 + params.particleEnergy * 4.5;
  const tAmp = Math.sqrt(transmissionProb);
  const rAmp = Math.sqrt(Math.max(0, 1 - transmissionProb));

  // Secondary momentum-spread harmonic when Δx is pinned tight
  const spreadMix = Math.min(0.42, (deltaP - 1.0) * 0.09);

  if (u < barrierLeft) {
    const incident =
      Math.sin(k * u - omega * time) * (1 - spreadMix) +
      Math.sin((k * 1.65) * u - omega * 1.45 * time) * spreadMix;
    const reflected = rAmp * 0.55 * Math.sin(-k * u - omega * time + 1.1);
    const val = (incident + reflected) * 0.72;
    const env = Math.min(1.0, 0.72 + rAmp * 0.25);
    return { yNorm: val, envelope: env, region: 'incident' };
  }

  if (u <= barrierRight) {
    const frac = (u - barrierLeft) / Math.max(0.001, barrierRight - barrierLeft);
    // Smooth exponential evanescent decay from incident amplitude to tunneled amplitude
    const startAmp = 0.75;
    const endAmp = Math.max(0.1, tAmp * 0.85);
    const decayRate = Math.log(startAmp / endAmp);
    const env = startAmp * Math.exp(-decayRate * frac);
    const phase = k * barrierLeft - omega * time + frac * 1.4;
    const val = env * Math.sin(phase);
    return { yNorm: val, envelope: env, region: 'barrier' };
  }

  // Tunneled region (u > barrierRight)
  const localU = u - barrierRight;
  const wave =
    Math.sin(k * localU - omega * time + 0.6) * (1 - spreadMix * 0.5) +
    Math.sin(k * 1.5 * localU - omega * 1.3 * time) * (spreadMix * 0.5);
  const env = Math.max(0.08, tAmp * 0.88);
  return { yNorm: wave * env, envelope: env, region: 'tunneled' };
}
