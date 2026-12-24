import type { ConceptCard, GalaxyTarget, GlobularCluster, GlossaryEntry } from '../types';

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildClusters(
  galaxyId: string,
  count: number,
  effectiveRadiusKpc: number,
  trueSigmaKmS: number,
  seed: number,
): GlobularCluster[] {
  const rand = seededRandom(seed);
  // Pre-balanced z-scores so any subset of >=5 clusters yields a clean, realistic dispersion
  const zPattern = [-1.45, 1.38, -0.92, 0.88, -0.42, 0.48, -1.18, 1.15, -0.22, 0.30];
  const clusters: GlobularCluster[] = [];

  for (let i = 0; i < count; i++) {
    const baseAngle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.45;
    const radius = effectiveRadiusKpc * (0.55 + rand() * 1.35);
    const z = zPattern[i % zPattern.length] + (rand() - 0.5) * 0.16;
    const radialVelocityKmS = Math.round(z * trueSigmaKmS * 10) / 10;
    const orbitSpeed = (0.04 + rand() * 0.05) * (i % 2 === 0 ? 1 : -1) * (trueSigmaKmS / 25);

    clusters.push({
      id: `${galaxyId}_gc_${i + 1}`,
      xKpc: Math.cos(baseAngle) * radius,
      yKpc: Math.sin(baseAngle) * radius,
      orbitAngle: baseAngle,
      orbitRadiusKpc: radius,
      orbitSpeed: Math.max(-0.18, Math.min(0.18, orbitSpeed)),
      radialVelocityKmS,
      brightness: 0.72 + rand() * 0.28,
      sampled: false,
      sampleAnim: 0,
    });
  }
  return clusters;
}

export function createInitialCatalog(): GalaxyTarget[] {
  return [
    {
      id: 'dragonfly-44',
      name: 'Dragonfly 44',
      catalogTag: 'DF 44 · Coma Cluster',
      constellation: 'Coma Berenices',
      raDisplay: '13h 00m 58s',
      decDisplay: '+26° 58\' 35"',
      distanceMpc: 101,
      effectiveRadiusKpc: 4.6,
      stellarMassSolar: 3.0e8,
      trueSigmaKmS: 47.0,
      trueDarkMatterFraction: 0.999,
      anomalyType: 'dark-matter-giant',
      summary: 'As wide as the Milky Way, with only 1% as many stars—held together by an enormous invisible dark-matter halo.',
      k12Fact: 'Dragonfly 44 is 99.9% dark matter! Without that invisible gravity, its fast-moving star clusters would fly apart into deep space.',
      ellipticity: 0.28,
      positionAngleRad: -0.42,
      exposureBoosted: false,
      exposureLevel: 0.18,
      weighed: false,
      clusters: buildClusters('dragonfly-44', 10, 4.6, 47.0, 4401),
    },
    {
      id: 'ngc1052-df2',
      name: 'NGC 1052-DF2',
      catalogTag: 'DF2 · Cetus Group',
      constellation: 'Cetus',
      raDisplay: '02h 41m 46s',
      decDisplay: '-08° 24\' 09"',
      distanceMpc: 22.1,
      effectiveRadiusKpc: 2.2,
      stellarMassSolar: 2.0e8,
      trueSigmaKmS: 8.5,
      trueDarkMatterFraction: 0.02,
      anomalyType: 'dark-matter-free',
      summary: 'A ghostly galaxy with surprisingly slow-moving star clusters—meaning almost ZERO dark matter!',
      k12Fact: 'Astronomers thought every galaxy needed dark matter to form. Finding NGC 1052-DF2 with almost none sparked a cosmic detective story!',
      ellipticity: 0.16,
      positionAngleRad: 0.65,
      exposureBoosted: false,
      exposureLevel: 0.18,
      weighed: false,
      clusters: buildClusters('ngc1052-df2', 10, 2.2, 8.5, 1052),
    },
    {
      id: 'ngc1052-df4',
      name: 'NGC 1052-DF4',
      catalogTag: 'DF4 · Cetus Group',
      constellation: 'Cetus',
      raDisplay: '02h 39m 15s',
      decDisplay: '-08° 06\' 57"',
      distanceMpc: 20.0,
      effectiveRadiusKpc: 1.6,
      stellarMassSolar: 1.5e8,
      trueSigmaKmS: 6.8,
      trueDarkMatterFraction: 0.01,
      anomalyType: 'dark-matter-free',
      summary: 'A second dark-matter-free ghost sitting along the exact same line of galaxies as DF2.',
      k12Fact: 'DF2 and DF4 sit on a straight trail of dwarf galaxies—a key clue that a high-speed "bullet-dwarf" collision stripped their dark matter!',
      ellipticity: 0.12,
      positionAngleRad: 0.24,
      exposureBoosted: false,
      exposureLevel: 0.18,
      weighed: false,
      clusters: buildClusters('ngc1052-df4', 10, 1.6, 6.8, 1054),
    },
    {
      id: 'vcc-1287',
      name: 'VCC 1287',
      catalogTag: 'VCC 1287 · Virgo Cluster',
      constellation: 'Virgo',
      raDisplay: '12h 30m 23s',
      decDisplay: '+13° 58\' 56"',
      distanceMpc: 16.5,
      effectiveRadiusKpc: 3.3,
      stellarMassSolar: 2.8e7,
      trueSigmaKmS: 33.0,
      trueDarkMatterFraction: 0.996,
      anomalyType: 'dark-matter-giant',
      summary: 'A feather-light cloud of stars orbiting inside a giant Virgo Cluster dark-matter halo.',
      k12Fact: 'Even with very few visible stars, VCC 1287\'s globular clusters zip around at over 30 km/s—revealing hundreds of times more hidden mass.',
      ellipticity: 0.22,
      positionAngleRad: -0.88,
      exposureBoosted: false,
      exposureLevel: 0.18,
      weighed: false,
      clusters: buildClusters('vcc-1287', 10, 3.3, 33.0, 1287),
    },
  ];
}

let proceduralCounter = 1;

export function generateProceduralGalaxy(): GalaxyTarget {
  const seed = Date.now() ^ (proceduralCounter * 7919);
  const rand = seededRandom(seed);
  const isDarkMatterFree = rand() < 0.45;
  const num = 100 + proceduralCounter * 7 + Math.floor(rand() * 5);
  proceduralCounter += 1;

  const effectiveRadiusKpc = Math.round((1.8 + rand() * 3.0) * 10) / 10;
  const stellarMassSolar = Math.round((1.2 + rand() * 2.8) * 10) * 1e7;
  const trueSigmaKmS = isDarkMatterFree
    ? Math.round((6.5 + rand() * 4.5) * 10) / 10
    : Math.round((31 + rand() * 22) * 10) / 10;

  const raH = String(Math.floor(rand() * 24)).padStart(2, '0');
  const raM = String(Math.floor(rand() * 60)).padStart(2, '0');
  const raS = String(Math.floor(rand() * 60)).padStart(2, '0');
  const decSign = rand() > 0.5 ? '+' : '-';
  const decD = String(Math.floor(rand() * 45)).padStart(2, '0');
  const decM = String(Math.floor(rand() * 60)).padStart(2, '0');

  const id = `udg-scan-${num}`;
  return {
    id,
    name: `UDG-${num}`,
    catalogTag: `Deep Field Sector ${proceduralCounter - 1}`,
    constellation: isDarkMatterFree ? 'Sculptor' : 'Fornax',
    raDisplay: `${raH}h ${raM}m ${raS}s`,
    decDisplay: `${decSign}${decD}° ${decM}' 12"`,
    distanceMpc: Math.round(18 + rand() * 85),
    effectiveRadiusKpc,
    stellarMassSolar,
    trueSigmaKmS,
    trueDarkMatterFraction: isDarkMatterFree ? 0.04 : 0.995,
    anomalyType: isDarkMatterFree ? 'dark-matter-free' : 'dark-matter-giant',
    summary: isDarkMatterFree
      ? 'A newly discovered ghostly dwarf with suspiciously slow cluster speeds—possibly stripped in an ancient collision.'
      : 'A newly discovered faint giant whose fast star clusters point to a massive invisible dark-matter halo.',
    k12Fact: isDarkMatterFree
      ? 'Slow cluster speeds mean visible stars alone can explain the gravity—another dark-matter-free relic!'
      : 'Fast cluster speeds show that invisible dark matter dominates this faint galaxy\'s gravity.',
    ellipticity: 0.1 + rand() * 0.26,
    positionAngleRad: (rand() - 0.5) * Math.PI,
    exposureBoosted: false,
    exposureLevel: 0.18,
    weighed: false,
    clusters: buildClusters(id, 10, effectiveRadiusKpc, trueSigmaKmS, seed + 17),
  };
}

/**
 * Computes sample velocity dispersion (sigma in km/s), inferred dynamical halo mass,
 * and dark matter percentage from the player's sampled globular clusters.
 */
export function computeDispersionMetrics(galaxy: GalaxyTarget): {
  sampledCount: number;
  sigmaKmS: number | null;
  totalMassSolar: number | null;
  darkMatterPct: number | null;
} {
  const sampled = galaxy.clusters.filter((c) => c.sampled);
  if (sampled.length < 2) {
    return {
      sampledCount: sampled.length,
      sigmaKmS: null,
      totalMassSolar: null,
      darkMatterPct: null,
    };
  }

  const mean = sampled.reduce((acc, c) => acc + c.radialVelocityKmS, 0) / sampled.length;
  const variance =
    sampled.reduce((acc, c) => acc + (c.radialVelocityKmS - mean) ** 2, 0) /
    (sampled.length - 1);
  const sigmaKmS = Math.sqrt(Math.max(1, variance));

  // Virial mass estimator scaled to full halo extent (M_halo ~ 3.2e6 * sigma^2 * R_e * haloFactor)
  const enclosedMass = 9.3e5 * sigmaKmS * sigmaKmS * galaxy.effectiveRadiusKpc;
  // For massive dark-matter halos, total virial halo extends well beyond Re
  const haloBoost = sigmaKmS > 20 ? 18.0 : 1.15;
  const totalMassSolar = Math.max(galaxy.stellarMassSolar, enclosedMass * haloBoost);

  const dmFraction = Math.max(0, Math.min(0.999, 1 - galaxy.stellarMassSolar / totalMassSolar));
  return {
    sampledCount: sampled.length,
    sigmaKmS,
    totalMassSolar,
    darkMatterPct: dmFraction * 100,
  };
}

export function formatSolarMass(mass: number): string {
  const exp = Math.floor(Math.log10(mass));
  const mantissa = mass / 10 ** exp;
  return `${mantissa.toFixed(1)}×10^${exp} M☉`;
}

export const CONCEPT_CARDS: Record<string, ConceptCard> = {
  udg_intro: {
    id: 'udg_intro',
    eyebrow: 'NEW CONCEPT · ULTRA-DIFFUSE GALAXIES',
    title: 'What is a "Ghost" Ultra-Diffuse Galaxy?',
    body:
      'Normal galaxies like our Milky Way pack hundreds of billions of stars into a bright spiral. ' +
      'Ultra-Diffuse Galaxies (UDGs) are just as wide, yet contain only about 1% as many stars—making them so faint they look like pale ghosts on ordinary telescope photos.',
    analogy:
      'Think of a bright city versus a quiet countryside town spread over the exact same land area: same width, far fewer lights!',
  },
  velocity_dispersion: {
    id: 'velocity_dispersion',
    eyebrow: 'NEW CONCEPT · VELOCITY DISPERSION (σ)',
    title: 'Weighing Invisible Matter With Star Speeds',
    body:
      'We cannot see dark matter directly, so astronomers measure the speeds of glowing Globular Clusters orbiting a galaxy. ' +
      'Velocity Dispersion (σ) measures how widely those speeds spread out. High σ means clusters are whipping around fast—so enormous hidden gravity must be holding them in!',
    analogy:
      'Imagine spinning a ball on a string: the faster the ball whips around, the stronger the pull needed to keep it from flying away. Gravity is the string!',
  },
  dm_free_mystery: {
    id: 'dm_free_mystery',
    eyebrow: 'COSMIC MYSTERY · DARK-MATTER-FREE RELICS',
    title: 'How Can a Galaxy Have Almost NO Dark Matter?',
    body:
      'You just weighed a dark-matter-free galaxy! Its star clusters move so slowly that visible stars alone explain all of its gravity. ' +
      'Astronomers think these rare ghosts formed during a high-speed "Bullet-Dwarf" collision—where two dwarf galaxies smashed together and left their invisible dark-matter halos behind!',
    analogy:
      'Switch to the COLLISION LAB tab to test this theory yourself: smash two dwarf galaxies at high speed and watch the dark-matter halos detach!',
  },
  collision_lab: {
    id: 'collision_lab',
    eyebrow: 'ASTROPHYSICS LAB · BULLET-DWARF COLLISION',
    title: 'How Collisions Separate Dark Matter from Stars',
    body:
      'Dark matter only feels gravity—so when two dwarf galaxies collide at ~300 km/s, their invisible dark-matter halos pass straight through each other like ghosts. ' +
      'Ordinary gas clouds, however, crash together, shock-compress, and slow down in the middle—forming brand-new stars with almost zero dark matter left inside!',
    analogy:
      'Like two misty clouds of water droplets crashing together: the mist sticks and forms raindrops in the center, while invisible wind gusts keep blowing straight past!',
  },
};

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Ultra-Diffuse Galaxy (UDG)',
    definition:
      'A ghostly galaxy that can be as wide as the Milky Way, but has around 100 times fewer stars—requiring special low-surface-brightness telescopes to spot.',
  },
  {
    term: 'Dark Matter Halo',
    definition:
      'An invisible cloud of unseen matter surrounding most galaxies. It does not emit or reflect light, but its gravity holds fast-orbiting stars and clusters together.',
  },
  {
    term: 'Globular Cluster',
    definition:
      'A tightly packed spherical swarm of hundreds of thousands of ancient stars orbiting a galaxy like tiny luminous satellites.',
  },
  {
    term: 'Velocity Dispersion (σ)',
    definition:
      'A measure (in km/s) of how spread out the speeds of orbiting star clusters are. Higher σ means stronger gravity and a heavier galaxy.',
  },
  {
    term: 'Kiloparsec (kpc)',
    definition:
      'An astronomical unit of distance equal to about 3,260 light-years. The Milky Way is roughly 30 kpc wide.',
  },
  {
    term: 'Bullet-Dwarf Collision',
    definition:
      'A high-speed head-on crash (~250–350 km/s) between two gas-rich dwarf galaxies. The dark-matter halos pass right through each other while the shocked gas stays behind to form dark-matter-free relic galaxies.',
  },
  {
    term: 'Low-Surface-Brightness Imaging',
    definition:
      'A special telescope technique (pioneered by multi-lens arrays like Dragonfly) that cuts down stray glare so ultra-faint clouds of starlight become visible.',
  },
];
