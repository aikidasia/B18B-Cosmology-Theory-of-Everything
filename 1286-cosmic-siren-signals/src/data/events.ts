import { CosmicEvent } from '../types';

export const SPEED_OF_LIGHT_KMS = 299792.458;

/**
 * Five progressive Standard Siren events starting with the real August 17, 2017
 * GW170817 neutron star merger in NGC 4993 and advancing into deeper space.
 */
export const COSMIC_EVENTS: CosmicEvent[] = [
  {
    id: 'gw170817',
    code: 'GW170817',
    title: 'The Golden Kilonova',
    hostGalaxy: 'NGC 4993',
    constellation: 'Hydra',
    dateLabel: 'Aug 17, 2017',
    distanceMpc: 40.0,
    redshiftZ: 0.0094,
    chirpAmplitude: 0.92,
    gammaDelaySec: 1.7,
    targetTimeNorm: 0.64,
    targetAmpNorm: 0.50,
    requiresAmplitudeMatch: false,
    noiseLevel: 0.03,
    scienceNote:
      'On August 17, 2017, LIGO felt two neutron stars collide, Fermi caught a gamma-ray burst 1.7 seconds later, and 70 optical telescopes spotted the gold-forging kilonova in galaxy NGC 4993!',
    skyPos: { x: 0.52, y: 0.52 },
  },
  {
    id: 'siren_centaurus',
    code: 'GW-2025C',
    title: 'Distant Standard Siren',
    hostGalaxy: 'ESO 325-G004',
    constellation: 'Centaurus',
    dateLabel: 'Sim Event #2',
    distanceMpc: 82.0,
    redshiftZ: 0.0191,
    chirpAmplitude: 0.56,
    gammaDelaySec: 1.7,
    targetTimeNorm: 0.68,
    targetAmpNorm: 0.34,
    requiresAmplitudeMatch: true,
    noiseLevel: 0.06,
    introConceptId: 'standard_siren_amplitude',
    scienceNote:
      'Because this merger is twice as far away as GW170817, its gravitational-wave chirp arrived half as loud—letting LIGO measure 82 Mpc directly without needing Cepheid stars or supernovae!',
    skyPos: { x: 0.64, y: 0.44 },
  },
  {
    id: 'siren_virgo',
    code: 'GW-2026V',
    title: 'Through Seismic Noise',
    hostGalaxy: 'IC 4296 Rim',
    constellation: 'Virgo Outskirts',
    dateLabel: 'Sim Event #3',
    distanceMpc: 62.0,
    redshiftZ: 0.0145,
    chirpAmplitude: 0.68,
    gammaDelaySec: 1.8,
    targetTimeNorm: 0.60,
    targetAmpNorm: 0.42,
    requiresAmplitudeMatch: true,
    noiseLevel: 0.16,
    introConceptId: 'seismic_noise',
    scienceNote:
      'Real LIGO mirrors feel tiny vibrations from ocean waves and trucks miles away. Matching the exact rising chirp shape pulls the cosmic siren cleanly out of Earth noise!',
    skyPos: { x: 0.38, y: 0.48 },
  },
  {
    id: 'siren_coma',
    code: 'GW-2027F',
    title: 'Deep Filament Merger',
    hostGalaxy: 'NGC 4889 Field',
    constellation: 'Coma Filament',
    dateLabel: 'Sim Event #4',
    distanceMpc: 112.0,
    redshiftZ: 0.0262,
    chirpAmplitude: 0.44,
    gammaDelaySec: 1.6,
    targetTimeNorm: 0.71,
    targetAmpNorm: 0.28,
    requiresAmplitudeMatch: true,
    noiseLevel: 0.20,
    introConceptId: 'distance_ladder_bypass',
    scienceNote:
      'Every new Standard Siren adds another independent anchor point to our Hubble Diagram, tightening our measurement of the universe’s expansion rate H₀!',
    skyPos: { x: 0.72, y: 0.56 },
  },
  {
    id: 'siren_hydra_deep',
    code: 'GW-2028H',
    title: 'Cosmic Horizon Siren',
    hostGalaxy: 'Abell 1060 Deep',
    constellation: 'Hydra Deep Field',
    dateLabel: 'Sim Event #5',
    distanceMpc: 144.0,
    redshiftZ: 0.0336,
    chirpAmplitude: 0.34,
    gammaDelaySec: 1.7,
    targetTimeNorm: 0.65,
    targetAmpNorm: 0.24,
    requiresAmplitudeMatch: true,
    noiseLevel: 0.24,
    scienceNote:
      'With 5 multi-messenger neutron star mergers correlated across 470 million light-years, your observatory independently measured cosmic expansion across the local universe!',
    skyPos: { x: 0.46, y: 0.42 },
  },
];

export function computeVelocityKmS(redshiftZ: number): number {
  return redshiftZ * SPEED_OF_LIGHT_KMS;
}

export function computeHubbleH0(velocityKmS: number, distanceMpc: number): number {
  if (distanceMpc <= 0) return 70;
  return velocityKmS / distanceMpc;
}

export function mpcToMillionLightYears(mpc: number): number {
  return mpc * 3.26156;
}
