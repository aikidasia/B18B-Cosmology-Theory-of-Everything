import type { GalaxySource, ShiftConfig, ShowerEvent, StationState } from '../types';

export const GRID_COLS = 6;
export const GRID_ROWS = 5;
export const STATION_SPACING_KM = 1.5;

export const GALAXY_SOURCES: GalaxySource[] = [
  {
    id: 'centaurus_a',
    name: 'Centaurus Jet A',
    shortName: 'Centaurus A',
    angleRad: -Math.PI * 0.78, // NNW
    distanceMly: 12,
    colorHex: '#00f5ff',
    colorNum: 0x00f5ff,
    fact: 'Centaurus A is one of the closest active galaxies to Earth, shooting twin particle jets thousands of light-years into space.'
  },
  {
    id: 'virgo_m87',
    name: 'Virgo Blazar M-87',
    shortName: 'Virgo M-87',
    angleRad: -Math.PI * 0.22, // NNE
    distanceMly: 53,
    colorHex: '#66d9ff',
    colorNum: 0x66d9ff,
    fact: 'M-87 hosts a supermassive black hole 6.5 billion times heavier than our Sun, acting like a giant natural particle accelerator.'
  },
  {
    id: 'cygnus_lobe',
    name: 'Cygnus Radio Lobe',
    shortName: 'Cygnus A',
    angleRad: Math.PI * 0.08, // ESE
    distanceMly: 760,
    colorHex: '#9b6bff',
    colorNum: 0x9b6bff,
    fact: 'Radio galaxies like Cygnus A launch shockwaves that can accelerate protons to energies millions of times beyond Earth-made colliders.'
  },
  {
    id: 'fornax_starburst',
    name: 'Fornax Starburst Core',
    shortName: 'Fornax A',
    angleRad: Math.PI * 0.34, // SE
    distanceMly: 62,
    colorHex: '#3dff9e',
    colorNum: 0x3dff9e,
    fact: 'Starburst galaxies trigger chains of supernova explosions whose magnetic shock fronts whip cosmic rays up to near light speed.'
  },
  {
    id: 'perseus_quasar',
    name: 'Perseus Quasar Jet',
    shortName: 'Perseus Q',
    angleRad: Math.PI * 0.68, // SSW
    distanceMly: 240,
    colorHex: '#ff6ae6',
    colorNum: 0xff6ae6,
    fact: 'When a galaxy jet points almost straight at Earth, we call it a blazar—one of the brightest particle beacons in the universe.'
  },
  {
    id: 'local_void_omg',
    name: 'Ursa Deep Jet',
    shortName: 'Ursa Jet',
    angleRad: Math.PI * 0.94, // WSW
    distanceMly: 180,
    colorHex: '#ffcf33',
    colorNum: 0xffcf33,
    fact: 'Ultra-high-energy protons travel so fast that intergalactic magnetic fields barely bend them, letting us point right back to their home galaxy!'
  }
];

export const SHIFTS: ShiftConfig[] = [
  {
    shiftNumber: 1,
    title: 'First Light',
    subtitle: 'Learn how Cherenkov flashes and nanosecond timing pips reveal a cosmic ray’s home galaxy.',
    eventsCount: 2,
    noiseRange: [0, 0],
    driftRange: [0, 0],
    energyRange: [18.3, 19.3]
  },
  {
    shiftNumber: 2,
    title: 'Desert Static',
    subtitle: 'Stray background muons and desert lightning are triggering false hits. Filter them out first!',
    eventsCount: 2,
    noiseRange: [2, 3],
    driftRange: [0, 0],
    energyRange: [18.6, 19.7],
    introConcept: 'noise_filter'
  },
  {
    shiftNumber: 3,
    title: 'Atomic Clock Sync',
    subtitle: 'Desert temperature swings caused sensor clocks to drift. Re-zero amber stations mid-shift!',
    eventsCount: 2,
    noiseRange: [1, 2],
    driftRange: [1, 2],
    energyRange: [18.9, 19.9],
    introConcept: 'sensor_drift'
  },
  {
    shiftNumber: 4,
    title: 'Extragalactic Storm',
    subtitle: 'High-energy showers are sweeping the basin. Combine noise filtering, clock calibration, and energy analysis.',
    eventsCount: 2,
    noiseRange: [2, 3],
    driftRange: [1, 2],
    energyRange: [19.4, 20.2]
  },
  {
    shiftNumber: 5,
    title: 'The "Oh-My-God" Event',
    subtitle: 'Extreme alert! A single proton packing the punch of a 100 km/h baseball is entering the atmosphere!',
    eventsCount: 2,
    noiseRange: [2, 3],
    driftRange: [2, 2],
    energyRange: [19.8, 20.5],
    introConcept: 'omg_particle',
    includesOmgFinale: true
  }
];

export function formatEnergySci(logVal: number): string {
  const clamped = Math.max(18.0, Math.min(20.5, logVal));
  const exp = Math.floor(clamped);
  const mantissa = Math.pow(10, clamped - exp);
  const rounded = Math.round(mantissa * 10) / 10;
  const supMap: Record<string, string> = {
    '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
    '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹'
  };
  const expStr = String(exp).split('').map((c) => supMap[c] ?? c).join('');
  return `${rounded.toFixed(1)} × 10${expStr} eV`;
}

export function getEnergyAnalogy(logVal: number): string {
  if (logVal < 18.5) return 'Bouncing ping-pong ball (0.2–0.5 J)';
  if (logVal < 19.1) return 'Brisk tennis ball toss (1–2 J)';
  if (logVal < 19.7) return 'Fast soccer kick (5–8 J)';
  if (logVal < 20.2) return 'Heavy bowling ball drop (15–25 J)';
  return '100 km/h Baseball in ONE proton! ("Oh-My-God")';
}

export function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function angleDiffDeg(aRad: number, bRad: number): number {
  const diff = Math.abs(normalizeAngle(aRad - bRad));
  return Math.round((diff * 180) / Math.PI);
}

export function findNearestGalaxy(angleRad: number): GalaxySource {
  let best = GALAXY_SOURCES[0];
  let bestDiff = Infinity;
  for (const g of GALAXY_SOURCES) {
    const d = Math.abs(normalizeAngle(angleRad - g.angleRad));
    if (d < bestDiff) {
      bestDiff = d;
      best = g;
    }
  }
  return best;
}

export function generateShowerEvent(
  shiftNumber: number,
  eventInShift: number,
  seedOffset = 0
): ShowerEvent {
  const shiftCfg = SHIFTS[Math.min(shiftNumber - 1, SHIFTS.length - 1)];
  const isOmgEvent = Boolean(
    shiftCfg.includesOmgFinale && eventInShift === shiftCfg.eventsCount
  );

  // Pick a source deterministically varied per shift/event + subtle randomness
  const sourceIdx = (shiftNumber * 2 + eventInShift + seedOffset) % GALAXY_SOURCES.length;
  const source = GALAXY_SOURCES[sourceIdx];
  const jitterRad = (Math.random() - 0.5) * 0.12;
  const trueSourceAngleRad = normalizeAngle(source.angleRad + jitterRad);

  // Primary energy log10(eV)
  let trueEnergyLog: number;
  if (isOmgEvent) {
    trueEnergyLog = 20.5; // 3.2 x 10^20 eV
  } else {
    const [eMin, eMax] = shiftCfg.energyRange;
    const t = eventInShift === 1 ? 0.28 + Math.random() * 0.25 : 0.62 + Math.random() * 0.32;
    trueEnergyLog = Math.round((eMin + (eMax - eMin) * t) * 10) / 10;
  }

  // Normalize energy 0..1 across [18.0, 20.5]
  const eNorm = Math.max(0, Math.min(1, (trueEnergyLog - 18.0) / 2.5));

  // Shower core near center so footprint fits cleanly inside array
  const coreNx = (Math.random() - 0.5) * 0.42;
  const coreNy = (Math.random() - 0.5) * 0.36;

  // Target footprint radius in normalized grid units (0.48 to 1.05)
  const footprintRadius = 0.48 + eNorm * 0.58;

  // Propagation direction across the ground (from source -> opposite side)
  const propX = -Math.cos(trueSourceAngleRad);
  const propY = -Math.sin(trueSourceAngleRad);

  const stations: StationState[] = [];
  let idx = 0;
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const nx = (col / (GRID_COLS - 1)) * 2 - 1;
      const ny = (row / (GRID_ROWS - 1)) * 2 - 1;
      const dx = nx - coreNx;
      const dy = ny - coreNy;
      // Slightly elliptical footprint stretched along arrival axis
      const along = dx * propX + dy * propY;
      const perp = -dx * propY + dy * propX;
      const ellipDist = Math.hypot(along * 0.82, perp * 1.15);

      const isSignal = ellipDist <= footprintRadius;
      const intensity = isSignal
        ? Math.max(0.25, Math.min(1, 1 - (ellipDist / (footprintRadius * 1.15))))
        : 0;

      stations.push({
        index: idx++,
        col,
        row,
        nx,
        ny,
        kind: isSignal ? 'signal' : 'idle',
        timingNs: 0,
        intensity,
        filtered: false,
        calibrated: false,
        driftOffsetNs: 0
      });
    }
  }

  // Ensure at least 4 signal stations so timing gradient is always crystal clear
  let signalStations = stations.filter((s) => s.kind === 'signal');
  if (signalStations.length < 4) {
    const sorted = [...stations].sort(
      (a, b) => Math.hypot(a.nx - coreNx, a.ny - coreNy) - Math.hypot(b.nx - coreNx, b.ny - coreNy)
    );
    for (let i = 0; i < 4; i++) {
      sorted[i].kind = 'signal';
      sorted[i].intensity = Math.max(0.45, 1 - i * 0.14);
    }
    signalStations = stations.filter((s) => s.kind === 'signal');
  }

  // Compute authentic plane-wave nanosecond timing offsets
  let minProj = Infinity;
  let maxProj = -Infinity;
  const projs = new Map<number, number>();
  for (const s of signalStations) {
    const p = s.nx * propX + s.ny * propY;
    projs.set(s.index, p);
    if (p < minProj) minProj = p;
    if (p > maxProj) maxProj = p;
  }

  // Scale projection to realistic nanosecond offsets (~260–680 ns across array)
  const nsPerNormUnit = 380;
  for (const s of signalStations) {
    const p = projs.get(s.index) ?? minProj;
    s.timingNs = Math.round((p - minProj) * nsPerNormUnit);
  }

  // Add sensor drift to 1..2 signal stations in shifts 3+
  const [dMin, dMax] = shiftCfg.driftRange;
  const desiredDrift = dMax > 0
    ? Math.min(signalStations.length - 2, dMin + Math.floor(Math.random() * (dMax - dMin + 1)))
    : 0;

  let driftCount = 0;
  if (desiredDrift > 0) {
    // Pick non-earliest signal stations so earliest stays readable
    const candidates = signalStations
      .filter((s) => s.timingNs > 40)
      .sort(() => Math.random() - 0.5);
    for (let i = 0; i < Math.min(desiredDrift, candidates.length); i++) {
      candidates[i].kind = 'drift';
      candidates[i].driftOffsetNs = (Math.random() < 0.5 ? -1 : 1) * (320 + Math.round(Math.random() * 240));
      driftCount++;
    }
  }

  // Add background noise to isolated idle stations in shifts 2+
  const [nMin, nMax] = shiftCfg.noiseRange;
  const desiredNoise = nMax > 0
    ? nMin + Math.floor(Math.random() * (nMax - nMin + 1))
    : 0;

  let noiseCount = 0;
  if (desiredNoise > 0) {
    const idleCandidates = stations
      .filter((s) => s.kind === 'idle')
      .sort((a, b) => {
        const da = Math.hypot(a.nx - coreNx, a.ny - coreNy);
        const db = Math.hypot(b.nx - coreNx, b.ny - coreNy);
        return db - da; // Prefer outer isolated stations
      });
    for (let i = 0; i < Math.min(desiredNoise, idleCandidates.length); i++) {
      const st = idleCandidates[i];
      st.kind = 'noise';
      st.intensity = 0.55;
      st.timingNs = Math.random() < 0.5 ? -(450 + Math.round(Math.random() * 400)) : 980 + Math.round(Math.random() * 600);
      noiseCount++;
    }
  }

  // Compute physical clues correlated with energy
  const trueSignalCount = stations.filter((s) => s.kind === 'signal' || s.kind === 'drift').length;
  const cascadeSpreadKm = Math.round((1.8 + eNorm * 5.2 + (Math.random() - 0.5) * 0.25) * 10) / 10;
  const cherenkovIntensityPct = Math.round(Math.max(18, Math.min(100, 22 + eNorm * 76 + (Math.random() - 0.5) * 4)));

  return {
    id: `S${shiftNumber}E${eventInShift}`,
    shiftNumber,
    eventInShift,
    eventsInShift: shiftCfg.eventsCount,
    isOmgEvent,
    source,
    trueSourceAngleRad,
    coreNx,
    coreNy,
    trueEnergyLog,
    signalStationCount: trueSignalCount,
    cascadeSpreadKm,
    cherenkovIntensityPct,
    noiseCount,
    driftCount,
    stations
  };
}

export function getPhysicistRank(score: number): string {
  if (score >= 3800) return 'Oh-My-God Laureate';
  if (score >= 2800) return 'Lead Astroparticle Physicist';
  if (score >= 1700) return 'Cosmic Ray Analyst';
  return 'Observatory Junior Fellow';
}
