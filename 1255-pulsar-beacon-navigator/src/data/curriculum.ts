import type { ConceptBrief, GlossaryTerm, GpsWaypoint, PtaMission } from '../types';

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'millisecond-pulsar',
    term: 'Millisecond Pulsar',
    shortDef: 'A super-dense spinning neutron star that rotates hundreds of times every single second.',
    kidFriendlyAnalogy: 'Imagine a city-sized star spinning faster than a kitchen blender, flashing radio and X-ray beams like a cosmic lighthouse!',
    realWorldFact: 'Millisecond pulsars are "recycled" by siphoning gas from a companion star, which spins them up to astonishing speeds with clock stability rivaling Earth’s best atomic clocks.',
  },
  {
    id: 'triangulation',
    term: 'Galactic GPS Triangulation',
    shortDef: 'Finding a spacecraft’s exact 3D location in space by measuring arrival times from at least 4 pulsar beacons.',
    kidFriendlyAnalogy: 'Just like GPS satellites tell your phone where you are on Earth, pulsar lighthouses tell a spaceship where it is anywhere in the Milky Way!',
    realWorldFact: 'NASA’s SEXTANT experiment aboard the International Space Station proved that spacecraft can navigate autonomously using millisecond pulsar X-ray timing.',
  },
  {
    id: 'pulse-offset',
    term: 'Pulse Arrival Offset',
    shortDef: 'The tiny difference in when a pulsar flash arrives at your ship compared to when it would arrive at the Solar System center.',
    kidFriendlyAnalogy: 'If you walk toward a lighthouse, each flash reaches you a split second sooner. Measuring that tiny time shift reveals your distance!',
    realWorldFact: 'Light travels 300 kilometers in just 1 millisecond — so timing pulses to microseconds pinpoints a deep-space probe within a few kilometers.',
  },
  {
    id: 'galactic-z',
    term: 'Galactic Altitude (Z-Axis)',
    shortDef: 'How far above or below the flat disk of the Milky Way galaxy your spacecraft is located.',
    kidFriendlyAnalogy: 'A flat map shows North-South (Y) and East-West (X), while the Z-axis is like your airplane’s altitude above or below the clouds.',
    realWorldFact: 'Because space is 3D, you need a 4th pulsar beacon to lock down your Z-altitude and clock offset at the same time.',
  },
  {
    id: 'pta',
    term: 'Pulsar Timing Array (PTA)',
    shortDef: 'A galaxy-sized observatory that monitors dozens of millisecond pulsars simultaneously to detect gravitational waves.',
    kidFriendlyAnalogy: 'Picture 60 cosmic metronomes ticking in perfect unison across the sky. If a giant ripple passes through space, their beats wobble together!',
    realWorldFact: 'Real collaborations like NANOGrav, EPTA, PPTA, and the International Pulsar Timing Array watch 60+ millisecond pulsars for decades to hear the cosmic hum of merging galaxies.',
  },
  {
    id: 'timing-residual',
    term: 'Timing Residual',
    shortDef: 'The tiny nanosecond wobble left over after subtracting a pulsar’s expected ticking schedule from its actual arrivals.',
    kidFriendlyAnalogy: 'If a drumbeat is supposed to hit every 1.000000 second, arriving 0.000000050 seconds early is a 50-nanosecond timing residual.',
    realWorldFact: 'Astronomers look for correlated timing residuals — where pulsars in one direction arrive early while pulsars 90 degrees away arrive late.',
  },
  {
    id: 'gravitational-wave',
    term: 'Gravitational Wave',
    shortDef: 'An invisible ripple in the fabric of space and time caused by massive accelerating objects like orbiting black holes.',
    kidFriendlyAnalogy: 'Like ripples spreading across a pond when two stones swirl around each other, gravitational waves gently stretch and squeeze space itself.',
    realWorldFact: 'Pulsar Timing Arrays detect ultra-low-frequency (nanohertz) gravitational waves with wavelengths spanning several light-years!',
  },
  {
    id: 'smbh-pair',
    term: 'Supermassive Black Hole Pair',
    shortDef: 'Two gargantuan black holes — each millions to billions of times heavier than our Sun — locked in a slow orbital dance.',
    kidFriendlyAnalogy: 'When two galaxies merge, the giant black holes at their centers sink together and waltz for millions of years, churning spacetime like a cosmic blender.',
    realWorldFact: 'In 2023, Pulsar Timing Arrays around the world announced compelling evidence of the gravitational wave background from supermassive black hole binaries across the universe.',
  },
];

export const CONCEPT_BRIEFS: Record<string, ConceptBrief> = {
  intro_pulsars: {
    id: 'intro_pulsars',
    badge: 'MISSION BRIEFING • GALACTIC GPS',
    title: 'Welcome, Cosmic Navigator!',
    summary:
      'Far beyond Earth, GPS satellites cannot reach your ship. Instead, you will navigate using Millisecond Pulsars — dead stars spinning up to 700 times per second like ultra-steady cosmic lighthouses.',
    realWorldConnection:
      'NASA’s SEXTANT experiment uses real millisecond pulsars to let deep-space probes find their 3D location anywhere in the galaxy.',
    keyTermIds: ['millisecond-pulsar', 'triangulation'],
  },
  intro_3d_fix: {
    id: 'intro_3d_fix',
    badge: 'NAVIGATION INSTRUMENT • 3D TRIANGULATION',
    title: 'Converging the 4 Beacon Rings',
    summary:
      'Each locked pulsar draws a golden range ring on your Coordinate Radar. Move the 2D target crosshair onto the spot where the rings meet, and adjust the Z-Axis Depth slider until all 4 rings snap into one sharp golden point!',
    realWorldConnection:
      'Why 4 beacons instead of 3? Space has 3 dimensions (X, Y, Z), and the 4th pulsar resolves your vertical Z-altitude above or below the Galactic Plane.',
    keyTermIds: ['pulse-offset', 'galactic-z'],
  },
  intro_pta: {
    id: 'intro_pta',
    badge: 'OBSERVATORY MODE • PULSAR TIMING ARRAY',
    title: 'Listening for Gravitational Waves',
    summary:
      'You are now monitoring 60 millisecond pulsars across the sky! Random cosmic noise makes individual pulsars jitter, but an orbiting Supermassive Black Hole Pair sends a smooth, correlated ripple that stretches one axis (gold) and squeezes the perpendicular axis (blue).',
    realWorldConnection:
      'Real astronomers in the International Pulsar Timing Array (IPTA) use 60+ pulsars as a galaxy-sized gravitational wave telescope!',
    keyTermIds: ['pta', 'timing-residual', 'gravitational-wave', 'smbh-pair'],
  },
};

export const GPS_WAYPOINTS: GpsWaypoint[] = [
  {
    index: 0,
    name: 'Proxima Relay',
    sector: 'Local Interstellar Cloud',
    distanceLabel: '4.2 Light-Years from Sol',
    objective: 'Lock all 4 millisecond pulsar beacons, then align X, Y & Z-Depth to triangulate your ship.',
    trueX: 0.14,
    trueY: -0.1,
    trueZ: 25,
    lockWindow: 0.18,
    fixToleranceXY: 0.11,
    fixToleranceZ: 14,
    conceptBriefId: 'intro_pulsars',
    beacons: [
      { catalogName: 'PSR J0437-4715', spinHz: 174, distanceLy: 510, x: -0.76, y: -0.62, z: -40, sweepSpeed: 0.42 },
      { catalogName: 'PSR J1909-3744', spinHz: 339, distanceLy: 3700, x: 0.78, y: -0.58, z: 45, sweepSpeed: 0.48 },
      { catalogName: 'PSR J1713+0747', spinHz: 219, distanceLy: 3800, x: 0.72, y: 0.68, z: -30, sweepSpeed: 0.45 },
      { catalogName: 'PSR B1937+21', spinHz: 642, distanceLy: 11500, x: -0.74, y: 0.64, z: 55, sweepSpeed: 0.54 },
    ],
  },
  {
    index: 1,
    name: 'Orion Spur Outpost',
    sector: 'Orion-Cygnus Arm',
    distanceLabel: '1,340 Light-Years from Sol',
    objective: 'Measure 4 deeper pulsar beacons and tune your Galactic Z-Altitude for a precision 3D lock.',
    trueX: -0.26,
    trueY: 0.19,
    trueZ: -52,
    lockWindow: 0.15,
    fixToleranceXY: 0.09,
    fixToleranceZ: 11,
    beacons: [
      { catalogName: 'PSR J2145-0750', spinHz: 62, distanceLy: 1700, x: -0.82, y: -0.45, z: 30, sweepSpeed: 0.52 },
      { catalogName: 'PSR J1600-3053', spinHz: 278, distanceLy: 6100, x: 0.68, y: -0.74, z: -65, sweepSpeed: 0.58 },
      { catalogName: 'PSR J0030+0451', spinHz: 205, distanceLy: 1060, x: 0.8, y: 0.54, z: 20, sweepSpeed: 0.55 },
      { catalogName: 'PSR J1748-2446ad', spinHz: 716, distanceLy: 18000, x: -0.62, y: 0.78, z: -45, sweepSpeed: 0.64 },
    ],
  },
  {
    index: 2,
    name: 'Carina Nebula Beacon',
    sector: 'Carina-Sagittarius Arm',
    distanceLabel: '7,500 Light-Years from Sol',
    objective: 'Fast-spinning pulsars require sharp timing! Lock all 4 signals and converge your 3D fix.',
    trueX: 0.3,
    trueY: 0.24,
    trueZ: 68,
    lockWindow: 0.13,
    fixToleranceXY: 0.08,
    fixToleranceZ: 9,
    beacons: [
      { catalogName: 'PSR J1012+5307', spinHz: 190, distanceLy: 2700, x: -0.68, y: -0.72, z: -50, sweepSpeed: 0.6 },
      { catalogName: 'PSR J1640+2224', spinHz: 316, distanceLy: 4900, x: 0.84, y: -0.38, z: 75, sweepSpeed: 0.65 },
      { catalogName: 'PSR J0613-0200', spinHz: 327, distanceLy: 3600, x: 0.56, y: 0.82, z: -20, sweepSpeed: 0.68 },
      { catalogName: 'PSR J0952-0607', spinHz: 707, distanceLy: 20000, x: -0.82, y: 0.44, z: 60, sweepSpeed: 0.72 },
    ],
  },
  {
    index: 3,
    name: 'Sagittarius Core Rim',
    sector: 'Galactic Center Approach',
    distanceLabel: '25,600 Light-Years from Sol',
    objective: 'Final Galactic GPS jump! Master 4-pulsar triangulation to unlock the 60-Pulsar Timing Array.',
    trueX: -0.18,
    trueY: -0.28,
    trueZ: -74,
    lockWindow: 0.12,
    fixToleranceXY: 0.075,
    fixToleranceZ: 8,
    beacons: [
      { catalogName: 'PSR J1959+2048', spinHz: 622, distanceLy: 5600, x: -0.84, y: -0.28, z: 65, sweepSpeed: 0.68 },
      { catalogName: 'PSR J1857+0943', spinHz: 186, distanceLy: 3900, x: 0.42, y: -0.84, z: -80, sweepSpeed: 0.62 },
      { catalogName: 'PSR J2317+1439', spinHz: 290, distanceLy: 5400, x: 0.82, y: 0.46, z: 40, sweepSpeed: 0.7 },
      { catalogName: 'PSR J1748-2446ad', spinHz: 716, distanceLy: 18000, x: -0.44, y: 0.82, z: -70, sweepSpeed: 0.75 },
    ],
  },
];

export const PTA_MISSIONS: PtaMission[] = [
  {
    index: 0,
    name: 'Observation 01 • Virgo Cluster',
    sourceName: 'SMBH Binary OJ-287 Analog',
    distanceMly: 54,
    massBillionSuns: 3.4,
    orbitalPeriodYears: 7.5,
    targetFreqNhz: 6.4,
    sourceX: 0.28,
    sourceY: -0.22,
    polarAngle: 0.45,
    discoveryNote:
      'You isolated a 6.4 nanohertz gravitational wave! Two supermassive black holes totaling 3.4 billion Suns are warping spacetime across our 60-pulsar network.',
  },
  {
    index: 1,
    name: 'Observation 02 • Coma Supercluster',
    sourceName: 'SMBH Binary NGC-4889 Pair',
    distanceMly: 320,
    massBillionSuns: 12.8,
    orbitalPeriodYears: 4.1,
    targetFreqNhz: 11.2,
    sourceX: -0.34,
    sourceY: 0.26,
    polarAngle: 1.18,
    discoveryNote:
      'Remarkable! At 11.2 nHz, this colossal pair of black holes stretches pulsar arrival times by 45 nanoseconds along one axis while compressing the perpendicular axis.',
  },
  {
    index: 2,
    name: 'Observation 03 • Perseus Core',
    sourceName: 'SMBH Binary 3C-84 System',
    distanceMly: 240,
    massBillionSuns: 8.6,
    orbitalPeriodYears: 5.8,
    targetFreqNhz: 8.8,
    sourceX: 0.08,
    sourceY: 0.36,
    polarAngle: 2.15,
    discoveryNote:
      'Gravitational wave signature mapped! By combining 60 millisecond pulsars, you turned the Milky Way itself into a cosmic observatory.',
  },
];

export function computeRank(score: number): string {
  if (score >= 2400) return 'Lead PTA Astrophysicist';
  if (score >= 1500) return 'Pulsar Cartographer';
  if (score >= 700) return 'Telemetry Analyst';
  return 'Cadet Navigator';
}

export function getGlossaryTerm(id: string): GlossaryTerm | undefined {
  return GLOSSARY_TERMS.find((t) => t.id === id);
}
