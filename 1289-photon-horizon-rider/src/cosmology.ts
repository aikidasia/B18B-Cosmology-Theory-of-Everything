import type { CosmologyMetrics, MilestoneDef } from './types';

export const TOTAL_LIGHT_TRAVEL_GYR = 13.8;
export const TOTAL_COMOVING_GLY = 46.5;
export const OBSERVABLE_DIAMETER_GLY = 93.0;
export const CMB_EMISSION_GYR = 0.00038; // 380,000 years after Big Bang

/**
 * Computes accessible, physically grounded cosmological metrics for journey progress p in [0, 1].
 * - Light-Travel Time grows linearly from 0.00038 Gyr (380k yr) to 13.80 Gyr.
 * - Comoving Distance grows smoothly from 0.0 Gly to 46.5 Gly, reflecting rapid early
 *   expansion and late-time dark-energy acceleration so the stretch ratio reaches 3.37x.
 */
export function computeCosmology(progress: number): CosmologyMetrics {
  const p = Math.max(0, Math.min(1, progress));
  const lightTravelGyr = CMB_EMISSION_GYR + p * (TOTAL_LIGHT_TRAVEL_GYR - CMB_EMISSION_GYR);

  // Smooth monotonically increasing stretch ratio: 1.00x at emission -> 3.37x at Today (46.5 / 13.8)
  const targetFinalRatio = TOTAL_COMOVING_GLY / TOTAL_LIGHT_TRAVEL_GYR; // ~3.3696
  const stretchRatio = 1.0 + (targetFinalRatio - 1.0) * Math.pow(p, 0.78);
  const comovingGly = p <= 0.0001 ? 0 : lightTravelGyr * stretchRatio;

  // Cosmic scale factor a(t) from ~0.0009 (z=1090) to 1.00 (Today)
  const scaleFactor = 0.0009 + 0.9991 * Math.pow(p, 1.25);

  return {
    progress: p,
    lightTravelGyr,
    comovingGly,
    stretchRatio,
    scaleFactor,
    epochName: getEpochName(lightTravelGyr),
  };
}

export function getEpochName(gyr: number): string {
  if (gyr < 0.35) return 'CMB Emission (380k yr)';
  if (gyr < 1.2) return 'First Stars Ignite';
  if (gyr < 3.4) return 'Early Galaxies Form';
  if (gyr < 6.2) return 'Cosmic Noon';
  if (gyr < 9.1) return 'Milky Way Disk Grows';
  if (gyr < 12.0) return 'Solar System Forms';
  if (gyr < 13.75) return 'Approaching Earth';
  return 'Today — Earth Telescopes';
}

/**
 * Computes the stretched visual spacing multiplier for a grid segment laid down at progress p0
 * when the universe has now reached current progress pNow.
 * Earlier segments stretch dramatically more than freshly passed segments!
 */
export function segmentStretchFactor(p0: number, pNow: number): number {
  if (pNow <= p0) return 1.0;
  const elapsed = pNow - p0;
  // Earlier epochs (smaller p0) experience more cumulative cosmic expansion
  const earlyWeight = 1.0 + (1.0 - p0) * 1.9;
  return 1.0 + elapsed * 2.15 * earlyWeight;
}

export const MILESTONES: MilestoneDef[] = [
  {
    id: 'light_vs_comoving',
    triggerProgress: 0.16,
    badge: 'COSMIC INSIGHT 1 / 4',
    title: 'Light-Travel Time vs. Comoving Distance',
    body: 'Imagine a stopwatch strapped to your photon—that is Light-Travel Time. Now imagine a rubber tape measure stretched across space behind you—that is Comoving Distance. Because space expands while you fly, the tape measure grows much longer than your stopwatch distance!',
    realWorld: 'Astronomer Tool: Cosmologists use redshift (how much light waves get stretched) to calculate both how long light traveled and how far away the source is today.',
  },
  {
    id: 'rubber_sheet_stretch',
    triggerProgress: 0.42,
    badge: 'COSMIC INSIGHT 2 / 4',
    title: 'Space Is Stretching Behind You!',
    body: 'Look at the vertical gridlines and distance markers behind your photon. They are drifting farther apart! Nothing is pushing galaxies through space faster than light—instead, the fabric of space itself is stretching like a giant rubber sheet.',
    realWorld: 'Real-World Model: Draw two dots on a deflated balloon and blow it up. The dots move farther apart even though neither dot walked across the rubber!',
  },
  {
    id: 'density_waves',
    triggerProgress: 0.68,
    badge: 'COSMIC INSIGHT 3 / 4',
    title: 'Cosmic Density Waves: A Giant Ruler',
    body: 'Those glowing ripples you are boosting through represent Cosmic Density Waves—sound-like gravity ripples from the early universe. They left a repeating pattern in where galaxies formed, giving scientists a cosmic standard ruler to measure how fast space stretches.',
    realWorld: 'Real-World Connection: Sky surveys like DESI and Planck map millions of galaxies and the Cosmic Microwave Background to track these ripples across billions of light-years.',
  },
  {
    id: 'horizon_46_5',
    triggerProgress: 0.89,
    badge: 'COSMIC INSIGHT 4 / 4',
    title: 'Approaching the 46.5 Gly Horizon',
    body: 'You are almost at Earth! Even though your photon only traveled for 13.8 billion years, the glowing plasma that released you has been carried by expanding space to 46.5 billion light-years away. Looking in every direction gives a 93-billion-light-year observable universe!',
    realWorld: 'Observatory Fact: Beyond 46.5 Gly lies even more of the whole universe—its light simply has not had enough time to reach our telescopes yet.',
  },
];
