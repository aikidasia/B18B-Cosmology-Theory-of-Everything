import type { MissionConfig } from '../types';

export const MISSIONS: MissionConfig[] = [
  {
    id: 'arc-tutorial',
    index: 0,
    title: 'Giant Gravitational Arcs',
    shortTitle: 'Gravitational Arcs',
    phenomenon: 'arc',
    distanceLabel: '4.6B LY',
    objective: 'Drag the golden galaxy cluster near the distant cyan galaxy and raise its mass to stretch starlight into a glowing arc.',
    isTutorial: true,
    source: {
      x: 0.02,
      y: -0.02,
      radius: 0.042,
      color: [0.36, 0.92, 1.0],
      kind: 'galaxy',
    },
    initialClusters: [
      {
        id: 'cluster-1',
        label: 'Cluster A',
        x: -0.44,
        y: 0.22,
        mass: 0.36,
        ellipticity: 0.04,
        angle: 0.3,
        sprite: 'golden',
      },
    ],
    target: {
      idealOffsetMin: 0.055,
      idealOffsetMax: 0.145,
      idealMassMin: 0.72,
      idealMassMax: 1.08,
      maxMagnification: 28,
    },
    concept: {
      eyebrow: 'Concept 1 • Spacetime & Gravity',
      title: 'How Galaxy Clusters Bend Starlight',
      explanation:
        'A giant cluster of thousands of galaxies is so heavy that it bends the invisible fabric of spacetime around it—just like a bowling ball pressing down on a stretched trampoline. When starlight from a faraway galaxy travels past the cluster, its path curves, magnifying and stretching the galaxy into bright glowing arcs!',
      vocab: [
        {
          term: 'Spacetime',
          definition: 'The connected fabric of space and time that heavy objects bend and curve.',
        },
        {
          term: 'Gravitational Lensing',
          definition: 'When a massive cluster bends and magnifies light from behind it, acting like a natural cosmic telescope.',
        },
      ],
    },
    journal: {
      realWorldTarget: 'SMACS 0723 Deep Field',
      distanceLabel: '4.6 Billion Light-Years',
      summary:
        'You aligned a massive foreground cluster off-center from a distant galaxy, warping spacetime to stretch its light into giant curved cyan arcs.',
      telescopeFact:
        'Real Telescope Fact: In July 2022, the James Webb Space Telescope (JWST) released its First Deep Field image of galaxy cluster SMACS 0723. Its gravity magnified faint galaxies behind it into dozens of glowing curved arcs—some from over 13 billion years ago!',
    },
  },
  {
    id: 'einstein-ring',
    index: 1,
    title: 'The Einstein Ring',
    shortTitle: 'Einstein Ring',
    phenomenon: 'ring',
    distanceLabel: '11.7B LY',
    objective: 'Center the symmetric golden cluster directly over the distant blue galaxy to wrap its light into a complete 360° Einstein Ring.',
    source: {
      x: -0.02,
      y: 0.02,
      radius: 0.036,
      color: [0.32, 0.9, 1.0],
      kind: 'galaxy',
    },
    initialClusters: [
      {
        id: 'cluster-1',
        label: 'Cluster A',
        x: 0.44,
        y: -0.22,
        mass: 0.48,
        ellipticity: 0.0,
        angle: 0.0,
        sprite: 'golden',
      },
    ],
    target: {
      idealOffsetMin: 0.0,
      idealOffsetMax: 0.032,
      idealMassMin: 0.78,
      idealMassMax: 1.08,
      maxMagnification: 45,
    },
    concept: {
      eyebrow: 'Concept 2 • Perfect Symmetry',
      title: 'Forming an Einstein Ring',
      explanation:
        'When a round galaxy cluster lines up straight in front of a distant galaxy—like looking dead-center through a magnifying lens—starlight bends equally around every side of the cluster. Instead of a single arc, the distant galaxy wraps all the way around into a glowing circle called an Einstein Ring!',
      vocab: [
        {
          term: 'Einstein Ring',
          definition: 'A complete ring of lensed starlight formed when a distant source, a massive lens, and our telescope line up perfectly.',
        },
        {
          term: 'Einstein Radius',
          definition: 'The size of the glowing ring, which grows larger as the foreground galaxy cluster gets heavier.',
        },
      ],
    },
    journal: {
      realWorldTarget: 'Galactic Ring SDP.81',
      distanceLabel: '11.7 Billion Light-Years',
      summary:
        'By centering a symmetric cluster directly over a distant starburst galaxy, you bent its light equally in every direction to form a glowing Einstein Ring.',
      telescopeFact:
        'Real Telescope Fact: Albert Einstein predicted these rings in 1936, but he thought they would be too tiny for telescopes to ever see. Today, Hubble, ALMA, and JWST have photographed dozens of crisp Einstein Rings across the cosmos!',
    },
  },
  {
    id: 'einstein-cross',
    index: 2,
    title: 'The Einstein Cross',
    shortTitle: 'Einstein Cross',
    phenomenon: 'cross',
    distanceLabel: '8.0B LY',
    objective: 'Center the elliptical cluster over the distant quasar and adjust Cluster Shape to split one bright point into 4 cross images.',
    unlockEllipticity: true,
    source: {
      x: 0.01,
      y: -0.01,
      radius: 0.022,
      color: [0.55, 0.96, 1.0],
      kind: 'quasar',
    },
    initialClusters: [
      {
        id: 'cluster-1',
        label: 'Quadrupole Cluster',
        x: -0.42,
        y: -0.22,
        mass: 0.55,
        ellipticity: 0.05,
        angle: 0.18,
        sprite: 'elliptical',
      },
    ],
    target: {
      idealOffsetMin: 0.0,
      idealOffsetMax: 0.036,
      idealMassMin: 0.76,
      idealMassMax: 1.08,
      idealEllipticityMin: 0.24,
      idealEllipticityMax: 0.42,
      maxMagnification: 80,
    },
    concept: {
      eyebrow: 'Concept 3 • Quadrupole Optics',
      title: 'Splitting One Quasar Into Four',
      explanation:
        'Most real galaxy clusters are slightly oval rather than perfectly round. When an oval gravity well lines up with a tiny, super-bright quasar, the warped spacetime opens four separate light pathways around the cluster—splitting one single quasar into a dazzling 4-point Einstein Cross!',
      vocab: [
        {
          term: 'Quasar',
          definition: 'An extraordinarily bright beacon at the heart of a distant galaxy, powered by a supermassive black hole.',
        },
        {
          term: 'Einstein Cross',
          definition: 'Four distinct lensed images of the exact same distant quasar arranged around an oval foreground lens.',
        },
      ],
    },
    journal: {
      realWorldTarget: "Huchra's Lens (Q2237+0305)",
      distanceLabel: '8.0 Billion Light-Years',
      summary:
        'You tuned an oval quadrupole galaxy cluster right over a compact quasar, splitting a single point of light into four sparkling mirror images.',
      telescopeFact:
        "Real Telescope Fact: Discovered in 1985, Huchra's Lens (Q2237+0305) is the most famous Einstein Cross. All four glowing blue dots are actually the exact same quasar 8 billion light-years away, seen through the core of a foreground spiral galaxy!",
    },
  },
  {
    id: 'ancient-star',
    index: 3,
    title: 'The Earliest Star: Earendel',
    shortTitle: 'Ancient Star Earendel',
    phenomenon: 'star',
    distanceLabel: '12.9B LY',
    objective: 'Use the Critical Curve tool to graze the invisible ancient star with the magnification boundary—boosting it past 1,000×!',
    unlockCriticalCurve: true,
    source: {
      x: 0.06,
      y: 0.02,
      radius: 0.011,
      color: [0.72, 0.98, 1.0],
      kind: 'ancient_star',
    },
    initialClusters: [
      {
        id: 'cluster-1',
        label: 'WHL0137-08',
        x: -0.45,
        y: 0.16,
        mass: 0.65,
        ellipticity: 0.12,
        angle: -0.25,
        sprite: 'golden',
      },
    ],
    target: {
      idealOffsetMin: 0.0,
      idealOffsetMax: 0.024, // distance from critical curve!
      idealMassMin: 0.84,
      idealMassMax: 1.18,
      criticalCurveMode: true,
      maxMagnification: 1450,
    },
    concept: {
      eyebrow: 'Concept 4 • Extreme Magnification',
      title: 'Finding a Single Star 12.9 Billion Light-Years Away',
      explanation:
        'An individual star nearly 13 billion light-years away is normally far too faint for even the Hubble or James Webb telescopes to spot. However, along a razor-thin boundary around a galaxy cluster called the Critical Curve, gravitational magnification skyrockets past 1,000×—turning an invisible speck into a sparkling beacon!',
      vocab: [
        {
          term: 'Critical Curve',
          definition: 'The glowing boundary around a galaxy cluster where gravitational lensing magnifies background starlight to extreme levels.',
        },
        {
          term: 'Light-Year',
          definition: 'The distance light travels in one Earth year—nearly 9.5 trillion kilometers (5.9 trillion miles).',
        },
      ],
    },
    journal: {
      realWorldTarget: 'Earendel (WHL0137-LS)',
      distanceLabel: '12.9 Billion Light-Years',
      summary:
        'By placing the cluster’s Critical Curve directly across an ultra-faint ancient star, you achieved extreme cosmic magnification—revealing starlight from the universe’s first billion years.',
      telescopeFact:
        'Real Telescope Fact: Nicknamed "Earendel" (Old English for "Morning Star"), WHL0137-LS was discovered by Hubble in 2022 and confirmed by JWST. Magnified over 4,000× by galaxy cluster WHL0137-08, it is the farthest individual star ever detected!',
    },
  },
  {
    id: 'time-delayed-supernova',
    index: 4,
    title: 'Cosmic Time Machine: Supernova',
    shortTitle: 'Time-Delayed Supernova',
    phenomenon: 'supernova',
    distanceLabel: '9.3B LY',
    objective: 'Align and shape the cluster over the distant supernova to split its explosion into staggered, time-delayed flashes.',
    unlockEllipticity: true,
    unlockCriticalCurve: true,
    showTimeDelays: true,
    source: {
      x: -0.02,
      y: -0.01,
      radius: 0.021,
      color: [0.45, 0.96, 1.0],
      kind: 'supernova',
    },
    initialClusters: [
      {
        id: 'cluster-1',
        label: 'MACS J1149',
        x: 0.42,
        y: 0.24,
        mass: 0.56,
        ellipticity: 0.08,
        angle: 0.42,
        sprite: 'elliptical',
      },
    ],
    target: {
      idealOffsetMin: 0.008,
      idealOffsetMax: 0.052,
      idealMassMin: 0.80,
      idealMassMax: 1.12,
      idealEllipticityMin: 0.22,
      idealEllipticityMax: 0.39,
      maxMagnification: 110,
    },
    concept: {
      eyebrow: 'Concept 5 • Cosmic Instant Replay',
      title: 'Watching the Same Star Explode Multiple Times',
      explanation:
        'When a supernova explodes behind a massive galaxy cluster, its light splits along several curved paths. Because each path has a slightly different length and passes through different depths of curved spacetime, the flashes arrive at Earth weeks or even months apart—letting astronomers watch the exact same explosion in replay!',
      vocab: [
        {
          term: 'Supernova',
          definition: 'The brilliant, colossal explosion of a massive star at the end of its life.',
        },
        {
          term: 'Time Delay',
          definition: 'The gap in arrival time between multiple lensed images of the same cosmic event.',
        },
      ],
    },
    journal: {
      realWorldTarget: 'Supernova Refsdal (MACS J1149)',
      distanceLabel: '9.3 Billion Light-Years',
      summary:
        'You lensed a distant supernova into four time-delayed images, watching its shockwave flash across spacetime at staggered arrival dates.',
      telescopeFact:
        'Real Telescope Fact: In 2014, Hubble spotted four images of Supernova Refsdal forming an Einstein Cross. Using gravitational-lensing math, astronomers predicted a fifth replay would appear a full year later—and in December 2015, it flashed right on schedule!',
    },
  },
  {
    id: 'twin-cluster-deepfield',
    index: 5,
    title: 'Twin-Cluster Deep Field',
    shortTitle: 'Twin-Cluster Survey',
    phenomenon: 'twin',
    distanceLabel: '13.1B LY',
    objective: 'Drag BOTH golden galaxy clusters to flank the distant source and combine their gravity wells into a mega-telescope.',
    unlockCriticalCurve: true,
    source: {
      x: 0.0,
      y: 0.0,
      radius: 0.032,
      color: [0.42, 0.95, 1.0],
      kind: 'galaxy',
    },
    initialClusters: [
      {
        id: 'cluster-1',
        label: 'Cluster A',
        x: -0.46,
        y: -0.18,
        mass: 0.62,
        ellipticity: 0.08,
        angle: 0.0,
        sprite: 'golden',
      },
      {
        id: 'cluster-2',
        label: 'Cluster B',
        x: 0.46,
        y: 0.18,
        mass: 0.62,
        ellipticity: 0.08,
        angle: 0.0,
        sprite: 'golden',
      },
    ],
    target: {
      idealOffsetMin: 0.12,
      idealOffsetMax: 0.24,
      idealMassMin: 0.72,
      idealMassMax: 1.15,
      twinMode: true,
      maxMagnification: 320,
    },
    concept: {
      eyebrow: 'Concept 6 • Merging Mega-Clusters',
      title: 'Combining Two Galaxy Clusters',
      explanation:
        'The strongest natural telescopes in the universe happen when two giant galaxy clusters collide and merge! Their overlapping gravity wells—powered mostly by invisible Dark Matter—create enormous magnification bridges that reveal entire nurseries of baby galaxies from the cosmic dawn.',
      vocab: [
        {
          term: 'Dark Matter',
          definition: 'Invisible matter that does not shine or reflect light, yet provides most of the gravity holding galaxy clusters together.',
        },
        {
          term: 'Deep-Field Survey',
          definition: 'A long-exposure space telescope observation peering billions of years back in time.',
        },
      ],
    },
    journal: {
      realWorldTarget: "Pandora's Cluster (Abell 2744)",
      distanceLabel: '13.1 Billion Light-Years',
      summary:
        'You coordinated two massive foreground galaxy clusters to merge their gravity wells, forming a giant twin-lens telescope that magnified an ancient deep-field galaxy.',
      telescopeFact:
        "Real Telescope Fact: Abell 2744—nicknamed Pandora's Cluster—is a titanic pile-up of colliding galaxy clusters. JWST used its combined gravitational lens to uncover over 50,000 sources of near-infrared light, including some of the earliest galaxies ever observed!",
    },
  },
];
