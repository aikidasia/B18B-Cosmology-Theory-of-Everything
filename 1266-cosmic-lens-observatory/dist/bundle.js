(() => {
  // src/data/missions.ts
  var MISSIONS = [
    {
      id: "arc-tutorial",
      index: 0,
      title: "Giant Gravitational Arcs",
      shortTitle: "Gravitational Arcs",
      phenomenon: "arc",
      distanceLabel: "4.6B LY",
      objective: "Drag the golden galaxy cluster near the distant cyan galaxy and raise its mass to stretch starlight into a glowing arc.",
      isTutorial: true,
      source: {
        x: 0.02,
        y: -0.02,
        radius: 0.042,
        color: [0.36, 0.92, 1],
        kind: "galaxy"
      },
      initialClusters: [
        {
          id: "cluster-1",
          label: "Cluster A",
          x: -0.44,
          y: 0.22,
          mass: 0.36,
          ellipticity: 0.04,
          angle: 0.3,
          sprite: "golden"
        }
      ],
      target: {
        idealOffsetMin: 0.055,
        idealOffsetMax: 0.145,
        idealMassMin: 0.72,
        idealMassMax: 1.08,
        maxMagnification: 28
      },
      concept: {
        eyebrow: "Concept 1 \u2022 Spacetime & Gravity",
        title: "How Galaxy Clusters Bend Starlight",
        explanation: "A giant cluster of thousands of galaxies is so heavy that it bends the invisible fabric of spacetime around it\u2014just like a bowling ball pressing down on a stretched trampoline. When starlight from a faraway galaxy travels past the cluster, its path curves, magnifying and stretching the galaxy into bright glowing arcs!",
        vocab: [
          {
            term: "Spacetime",
            definition: "The connected fabric of space and time that heavy objects bend and curve."
          },
          {
            term: "Gravitational Lensing",
            definition: "When a massive cluster bends and magnifies light from behind it, acting like a natural cosmic telescope."
          }
        ]
      },
      journal: {
        realWorldTarget: "SMACS 0723 Deep Field",
        distanceLabel: "4.6 Billion Light-Years",
        summary: "You aligned a massive foreground cluster off-center from a distant galaxy, warping spacetime to stretch its light into giant curved cyan arcs.",
        telescopeFact: "Real Telescope Fact: In July 2022, the James Webb Space Telescope (JWST) released its First Deep Field image of galaxy cluster SMACS 0723. Its gravity magnified faint galaxies behind it into dozens of glowing curved arcs\u2014some from over 13 billion years ago!"
      }
    },
    {
      id: "einstein-ring",
      index: 1,
      title: "The Einstein Ring",
      shortTitle: "Einstein Ring",
      phenomenon: "ring",
      distanceLabel: "11.7B LY",
      objective: "Center the symmetric golden cluster directly over the distant blue galaxy to wrap its light into a complete 360\xB0 Einstein Ring.",
      source: {
        x: -0.02,
        y: 0.02,
        radius: 0.036,
        color: [0.32, 0.9, 1],
        kind: "galaxy"
      },
      initialClusters: [
        {
          id: "cluster-1",
          label: "Cluster A",
          x: 0.44,
          y: -0.22,
          mass: 0.48,
          ellipticity: 0,
          angle: 0,
          sprite: "golden"
        }
      ],
      target: {
        idealOffsetMin: 0,
        idealOffsetMax: 0.032,
        idealMassMin: 0.78,
        idealMassMax: 1.08,
        maxMagnification: 45
      },
      concept: {
        eyebrow: "Concept 2 \u2022 Perfect Symmetry",
        title: "Forming an Einstein Ring",
        explanation: "When a round galaxy cluster lines up straight in front of a distant galaxy\u2014like looking dead-center through a magnifying lens\u2014starlight bends equally around every side of the cluster. Instead of a single arc, the distant galaxy wraps all the way around into a glowing circle called an Einstein Ring!",
        vocab: [
          {
            term: "Einstein Ring",
            definition: "A complete ring of lensed starlight formed when a distant source, a massive lens, and our telescope line up perfectly."
          },
          {
            term: "Einstein Radius",
            definition: "The size of the glowing ring, which grows larger as the foreground galaxy cluster gets heavier."
          }
        ]
      },
      journal: {
        realWorldTarget: "Galactic Ring SDP.81",
        distanceLabel: "11.7 Billion Light-Years",
        summary: "By centering a symmetric cluster directly over a distant starburst galaxy, you bent its light equally in every direction to form a glowing Einstein Ring.",
        telescopeFact: "Real Telescope Fact: Albert Einstein predicted these rings in 1936, but he thought they would be too tiny for telescopes to ever see. Today, Hubble, ALMA, and JWST have photographed dozens of crisp Einstein Rings across the cosmos!"
      }
    },
    {
      id: "einstein-cross",
      index: 2,
      title: "The Einstein Cross",
      shortTitle: "Einstein Cross",
      phenomenon: "cross",
      distanceLabel: "8.0B LY",
      objective: "Center the elliptical cluster over the distant quasar and adjust Cluster Shape to split one bright point into 4 cross images.",
      unlockEllipticity: true,
      source: {
        x: 0.01,
        y: -0.01,
        radius: 0.022,
        color: [0.55, 0.96, 1],
        kind: "quasar"
      },
      initialClusters: [
        {
          id: "cluster-1",
          label: "Quadrupole Cluster",
          x: -0.42,
          y: -0.22,
          mass: 0.55,
          ellipticity: 0.05,
          angle: 0.18,
          sprite: "elliptical"
        }
      ],
      target: {
        idealOffsetMin: 0,
        idealOffsetMax: 0.036,
        idealMassMin: 0.76,
        idealMassMax: 1.08,
        idealEllipticityMin: 0.24,
        idealEllipticityMax: 0.42,
        maxMagnification: 80
      },
      concept: {
        eyebrow: "Concept 3 \u2022 Quadrupole Optics",
        title: "Splitting One Quasar Into Four",
        explanation: "Most real galaxy clusters are slightly oval rather than perfectly round. When an oval gravity well lines up with a tiny, super-bright quasar, the warped spacetime opens four separate light pathways around the cluster\u2014splitting one single quasar into a dazzling 4-point Einstein Cross!",
        vocab: [
          {
            term: "Quasar",
            definition: "An extraordinarily bright beacon at the heart of a distant galaxy, powered by a supermassive black hole."
          },
          {
            term: "Einstein Cross",
            definition: "Four distinct lensed images of the exact same distant quasar arranged around an oval foreground lens."
          }
        ]
      },
      journal: {
        realWorldTarget: "Huchra's Lens (Q2237+0305)",
        distanceLabel: "8.0 Billion Light-Years",
        summary: "You tuned an oval quadrupole galaxy cluster right over a compact quasar, splitting a single point of light into four sparkling mirror images.",
        telescopeFact: "Real Telescope Fact: Discovered in 1985, Huchra's Lens (Q2237+0305) is the most famous Einstein Cross. All four glowing blue dots are actually the exact same quasar 8 billion light-years away, seen through the core of a foreground spiral galaxy!"
      }
    },
    {
      id: "ancient-star",
      index: 3,
      title: "The Earliest Star: Earendel",
      shortTitle: "Ancient Star Earendel",
      phenomenon: "star",
      distanceLabel: "12.9B LY",
      objective: "Use the Critical Curve tool to graze the invisible ancient star with the magnification boundary\u2014boosting it past 1,000\xD7!",
      unlockCriticalCurve: true,
      source: {
        x: 0.06,
        y: 0.02,
        radius: 0.011,
        color: [0.72, 0.98, 1],
        kind: "ancient_star"
      },
      initialClusters: [
        {
          id: "cluster-1",
          label: "WHL0137-08",
          x: -0.45,
          y: 0.16,
          mass: 0.65,
          ellipticity: 0.12,
          angle: -0.25,
          sprite: "golden"
        }
      ],
      target: {
        idealOffsetMin: 0,
        idealOffsetMax: 0.024,
        // distance from critical curve!
        idealMassMin: 0.84,
        idealMassMax: 1.18,
        criticalCurveMode: true,
        maxMagnification: 1450
      },
      concept: {
        eyebrow: "Concept 4 \u2022 Extreme Magnification",
        title: "Finding a Single Star 12.9 Billion Light-Years Away",
        explanation: "An individual star nearly 13 billion light-years away is normally far too faint for even the Hubble or James Webb telescopes to spot. However, along a razor-thin boundary around a galaxy cluster called the Critical Curve, gravitational magnification skyrockets past 1,000\xD7\u2014turning an invisible speck into a sparkling beacon!",
        vocab: [
          {
            term: "Critical Curve",
            definition: "The glowing boundary around a galaxy cluster where gravitational lensing magnifies background starlight to extreme levels."
          },
          {
            term: "Light-Year",
            definition: "The distance light travels in one Earth year\u2014nearly 9.5 trillion kilometers (5.9 trillion miles)."
          }
        ]
      },
      journal: {
        realWorldTarget: "Earendel (WHL0137-LS)",
        distanceLabel: "12.9 Billion Light-Years",
        summary: "By placing the cluster\u2019s Critical Curve directly across an ultra-faint ancient star, you achieved extreme cosmic magnification\u2014revealing starlight from the universe\u2019s first billion years.",
        telescopeFact: 'Real Telescope Fact: Nicknamed "Earendel" (Old English for "Morning Star"), WHL0137-LS was discovered by Hubble in 2022 and confirmed by JWST. Magnified over 4,000\xD7 by galaxy cluster WHL0137-08, it is the farthest individual star ever detected!'
      }
    },
    {
      id: "time-delayed-supernova",
      index: 4,
      title: "Cosmic Time Machine: Supernova",
      shortTitle: "Time-Delayed Supernova",
      phenomenon: "supernova",
      distanceLabel: "9.3B LY",
      objective: "Align and shape the cluster over the distant supernova to split its explosion into staggered, time-delayed flashes.",
      unlockEllipticity: true,
      unlockCriticalCurve: true,
      showTimeDelays: true,
      source: {
        x: -0.02,
        y: -0.01,
        radius: 0.021,
        color: [0.45, 0.96, 1],
        kind: "supernova"
      },
      initialClusters: [
        {
          id: "cluster-1",
          label: "MACS J1149",
          x: 0.42,
          y: 0.24,
          mass: 0.56,
          ellipticity: 0.08,
          angle: 0.42,
          sprite: "elliptical"
        }
      ],
      target: {
        idealOffsetMin: 8e-3,
        idealOffsetMax: 0.052,
        idealMassMin: 0.8,
        idealMassMax: 1.12,
        idealEllipticityMin: 0.22,
        idealEllipticityMax: 0.39,
        maxMagnification: 110
      },
      concept: {
        eyebrow: "Concept 5 \u2022 Cosmic Instant Replay",
        title: "Watching the Same Star Explode Multiple Times",
        explanation: "When a supernova explodes behind a massive galaxy cluster, its light splits along several curved paths. Because each path has a slightly different length and passes through different depths of curved spacetime, the flashes arrive at Earth weeks or even months apart\u2014letting astronomers watch the exact same explosion in replay!",
        vocab: [
          {
            term: "Supernova",
            definition: "The brilliant, colossal explosion of a massive star at the end of its life."
          },
          {
            term: "Time Delay",
            definition: "The gap in arrival time between multiple lensed images of the same cosmic event."
          }
        ]
      },
      journal: {
        realWorldTarget: "Supernova Refsdal (MACS J1149)",
        distanceLabel: "9.3 Billion Light-Years",
        summary: "You lensed a distant supernova into four time-delayed images, watching its shockwave flash across spacetime at staggered arrival dates.",
        telescopeFact: "Real Telescope Fact: In 2014, Hubble spotted four images of Supernova Refsdal forming an Einstein Cross. Using gravitational-lensing math, astronomers predicted a fifth replay would appear a full year later\u2014and in December 2015, it flashed right on schedule!"
      }
    },
    {
      id: "twin-cluster-deepfield",
      index: 5,
      title: "Twin-Cluster Deep Field",
      shortTitle: "Twin-Cluster Survey",
      phenomenon: "twin",
      distanceLabel: "13.1B LY",
      objective: "Drag BOTH golden galaxy clusters to flank the distant source and combine their gravity wells into a mega-telescope.",
      unlockCriticalCurve: true,
      source: {
        x: 0,
        y: 0,
        radius: 0.032,
        color: [0.42, 0.95, 1],
        kind: "galaxy"
      },
      initialClusters: [
        {
          id: "cluster-1",
          label: "Cluster A",
          x: -0.46,
          y: -0.18,
          mass: 0.62,
          ellipticity: 0.08,
          angle: 0,
          sprite: "golden"
        },
        {
          id: "cluster-2",
          label: "Cluster B",
          x: 0.46,
          y: 0.18,
          mass: 0.62,
          ellipticity: 0.08,
          angle: 0,
          sprite: "golden"
        }
      ],
      target: {
        idealOffsetMin: 0.12,
        idealOffsetMax: 0.24,
        idealMassMin: 0.72,
        idealMassMax: 1.15,
        twinMode: true,
        maxMagnification: 320
      },
      concept: {
        eyebrow: "Concept 6 \u2022 Merging Mega-Clusters",
        title: "Combining Two Galaxy Clusters",
        explanation: "The strongest natural telescopes in the universe happen when two giant galaxy clusters collide and merge! Their overlapping gravity wells\u2014powered mostly by invisible Dark Matter\u2014create enormous magnification bridges that reveal entire nurseries of baby galaxies from the cosmic dawn.",
        vocab: [
          {
            term: "Dark Matter",
            definition: "Invisible matter that does not shine or reflect light, yet provides most of the gravity holding galaxy clusters together."
          },
          {
            term: "Deep-Field Survey",
            definition: "A long-exposure space telescope observation peering billions of years back in time."
          }
        ]
      },
      journal: {
        realWorldTarget: "Pandora's Cluster (Abell 2744)",
        distanceLabel: "13.1 Billion Light-Years",
        summary: "You coordinated two massive foreground galaxy clusters to merge their gravity wells, forming a giant twin-lens telescope that magnified an ancient deep-field galaxy.",
        telescopeFact: "Real Telescope Fact: Abell 2744\u2014nicknamed Pandora's Cluster\u2014is a titanic pile-up of colliding galaxy clusters. JWST used its combined gravitational lens to uncover over 50,000 sources of near-infrared light, including some of the earliest galaxies ever observed!"
      }
    }
  ];

  // src/optics/lensingMath.ts
  function massToEinsteinRadius(mass) {
    return 0.095 + mass * 0.165;
  }
  function spacetimeGridDisplacement(x, y, clusters) {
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
      const pull = thetaE * thetaE * 0.62 / (distSq + soft * soft);
      const cappedPull = Math.min(pull, 0.42);
      dx += vx * cappedPull;
      dy += vy * cappedPull;
      strain += Math.min(1, thetaE * 0.85 / (dist + soft * 0.7));
    }
    return { dx, dy, strain: Math.min(1, strain) };
  }
  function evaluateObservatoryMetrics(mission, clusters, prevLockProgress, dt) {
    const src = mission.source;
    const t = mission.target;
    let focus = 0;
    let hint = "";
    if (t.twinMode && clusters.length >= 2) {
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
        hint = "Drag both golden clusters closer so they flank the distant cyan galaxy.";
      } else if (sep < 0.16) {
        hint = "Give the two clusters a little breathing room on opposite sides of the target.";
      } else if (midDist > 0.08) {
        hint = "Balance the two clusters evenly across the center of the cyan galaxy.";
      } else if (c0.mass < t.idealMassMin || c1.mass < t.idealMassMin) {
        hint = "Tap each cluster and raise its Mass to merge their gravity wells.";
      } else {
        hint = "Hold steady \u2014 merging gravity wells locked!";
      }
    } else {
      const c = clusters[0];
      const dist = Math.hypot(c.x - src.x, c.y - src.y);
      const thetaE = massToEinsteinRadius(c.mass);
      if (t.criticalCurveMode) {
        const curveError = Math.abs(dist - thetaE);
        const posScore = Math.max(0, 1 - curveError / 0.22);
        const massScore = rangeScore(c.mass, t.idealMassMin, t.idealMassMax, 0.38);
        focus = posScore * 0.72 + massScore * 0.28;
        if (c.mass < t.idealMassMin) {
          hint = "Raise Cluster Mass to expand the glowing Critical Curve.";
        } else if (dist > thetaE + 0.04) {
          hint = "Move the cluster closer until the cyan Critical Curve touches the ancient star.";
        } else if (dist < thetaE - 0.04) {
          hint = "Slide the cluster slightly outward so the Critical Curve grazes the star.";
        } else {
          hint = "Critical Curve grazing Earendel \u2014 hold steady to capture 1,000\xD7+ zoom!";
        }
      } else {
        const posScore = rangeScore(dist, t.idealOffsetMin, t.idealOffsetMax, 0.38);
        const massScore = rangeScore(c.mass, t.idealMassMin, t.idealMassMax, 0.42);
        let shapeScore = 1;
        if (t.idealEllipticityMin !== void 0 && t.idealEllipticityMax !== void 0) {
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
          hint = "Drag the golden cluster closer to the faint cyan glow.";
        } else if (dist < t.idealOffsetMin - 0.015) {
          hint = "Nudge the cluster slightly off-center to stretch a wide curved arc.";
        } else if (c.mass < t.idealMassMin) {
          hint = "Increase Cluster Mass to bend more starlight and sharpen the image.";
        } else if (c.mass > t.idealMassMax) {
          hint = "Reduce Cluster Mass slightly to tighten the focus.";
        } else if (t.idealEllipticityMin !== void 0 && c.ellipticity < t.idealEllipticityMin) {
          hint = "Increase Cluster Shape (Ellipticity) to split the light into 4 cross images!";
        } else if (t.idealEllipticityMax !== void 0 && c.ellipticity > t.idealEllipticityMax) {
          hint = "Lower Cluster Shape slightly to balance all four images.";
        } else {
          hint = "Sharp cosmic focus! Hold steady to lock observation...";
        }
      }
    }
    focus = Math.max(0, Math.min(1, focus));
    const curved = Math.pow(focus, t.criticalCurveMode ? 4.2 : 2.3);
    const magnification = 1 + curved * (t.maxMagnification - 1);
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
      lockProgress
    };
  }
  function rangeScore(val, min, max, falloff) {
    if (val >= min && val <= max) return 1;
    const err = val < min ? min - val : val - max;
    return Math.max(0, 1 - err / falloff);
  }
  function getSupernovaImageMarkers(cluster) {
    const r = massToEinsteinRadius(cluster.mass) * 1.08;
    const cosA = Math.cos(cluster.angle);
    const sinA = Math.sin(cluster.angle);
    const offsets = [
      [r * 1.12, 0, "Image A \u2022 Day 0", 0],
      [-r * 1.08, 0, "Image B \u2022 +18d", 0.25],
      [0, r * 0.92, "Image C \u2022 +52d", 0.52],
      [0, -r * 0.92, "Image D \u2022 +114d", 0.78]
    ];
    return offsets.map(([lx, ly, label, delayPhase]) => ({
      x: cluster.x + lx * cosA - ly * sinA,
      y: cluster.y + lx * sinA + ly * cosA,
      label,
      delayPhase
    }));
  }
  function formatMagnification(mag) {
    if (mag >= 100) {
      return `${Math.round(mag).toLocaleString()}\xD7`;
    }
    return `${mag.toFixed(1)}\xD7`;
  }

  // src/render/webglLensRenderer.ts
  var VERT_SRC = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;
  var FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uBgTex;
uniform float uHasBg;
uniform vec2 uResolution;
uniform float uTime;

// Up to 2 foreground clusters
uniform int uClusterCount;
uniform vec4 uCluster0; // x, y, thetaE, ellipticity
uniform float uCluster0Angle;
uniform vec4 uCluster1; // x, y, thetaE, ellipticity
uniform float uCluster1Angle;

// Background source
uniform vec2 uSourcePos;
uniform float uSourceRadius;
uniform vec3 uSourceColor;
uniform int uSourceKind; // 0=galaxy, 1=quasar, 2=ancient_star, 3=supernova

uniform float uFocus;
uniform float uFlash; // 0..1 sparkle refraction flash

vec2 calcDeflection(vec2 theta, vec4 cl, float angle) {
  vec2 d = theta - cl.xy;
  float c = cos(angle);
  float s = sin(angle);
  vec2 r = vec2(d.x * c + d.y * s, -d.x * s + d.y * c);

  float core = 0.014;
  float ell = cl.w;
  float q = max(0.55, 1.0 - ell * 0.85);
  float rEll = sqrt(r.x * r.x * q + (r.y * r.y) / q + core * core);
  float baseScale = cl.z / rEll;

  vec2 aLocal = vec2(
    baseScale * r.x * q + ell * 0.65 * r.x,
    baseScale * (r.y / q) - ell * 0.65 * r.y
  );
  return vec2(aLocal.x * c - aLocal.y * s, aLocal.x * s + aLocal.y * c);
}

// Compute lensing potential psi for supernova Fermat arrival time delay
float calcPotential(vec2 theta, vec4 cl, float angle) {
  vec2 d = theta - cl.xy;
  float c = cos(angle);
  float s = sin(angle);
  vec2 r = vec2(d.x * c + d.y * s, -d.x * s + d.y * c);
  float ell = cl.w;
  float q = max(0.55, 1.0 - ell * 0.85);
  float rEll = sqrt(r.x * r.x * q + (r.y * r.y) / q + 0.0004);
  return cl.z * rEll + 0.32 * ell * (r.x * r.x - r.y * r.y);
}

vec3 evalSource(vec2 beta, vec2 theta, float time, float focus) {
  vec2 d = beta - uSourcePos;
  float r = length(d);

  // Soft-focus blur when misaligned; sharpens crisply as focus climbs
  float softness = mix(1.9, 0.88, focus);
  float brightnessBoost = mix(0.42, 1.65, focus);

  if (uSourceKind == 0) {
    // Distant spiral/starburst galaxy (creates glowing cyan arcs & Einstein rings)
    float R = uSourceRadius * softness;
    float core = exp(-pow(r / (R * 0.42), 1.8));
    float disk = exp(-pow(r / (R * 1.15), 1.35));
    float ang = atan(d.y, d.x);
    float spiral = 0.72 + 0.28 * sin(ang * 2.0 - r * 55.0);
    float intensity = (core * 1.65 + disk * 0.85 * spiral) * brightnessBoost;
    vec3 col = mix(uSourceColor, vec3(0.92, 0.99, 1.0), clamp(core * 0.85, 0.0, 1.0));
    return col * intensity;
  } else if (uSourceKind == 1) {
    // Compact brilliant Quasar (splits cleanly into 4 distinct sparkling Einstein Cross images!)
    float R = uSourceRadius * mix(1.45, 0.44, focus);
    float core = exp(-pow(r / (R * 0.48), 2.0));
    float halo = exp(-pow(r / (R * 1.35), 1.55));
    // Crisp astronomical diffraction spikes at high focus
    float spikeX = exp(-abs(d.y) / (R * 0.24)) * exp(-abs(d.x) / (R * 4.2));
    float spikeY = exp(-abs(d.x) / (R * 0.24)) * exp(-abs(d.y) / (R * 4.2));
    float spikes = (spikeX + spikeY) * 0.85 * focus;
    float intensity = (core * 2.5 + halo * 0.65 + spikes) * brightnessBoost;
    vec3 col = mix(vec3(0.28, 0.88, 1.0), vec3(1.0, 0.99, 0.94), clamp(core, 0.0, 1.0));
    return col * intensity;
  } else if (uSourceKind == 2) {
    // Ancient Star Earendel + faint Sunrise Arc host galaxy
    // Faint elongated host galaxy arc
    vec2 g = vec2(d.x * 0.55 + d.y * 0.83, -d.x * 0.83 + d.y * 0.55);
    float host = exp(-pow(g.x / 0.075, 2.0) - pow(g.y / 0.016, 2.0)) * 0.52;
    // Ultra-tiny ancient star that dramatically blooms as magnification/focus surges
    float starR = uSourceRadius * mix(1.3, 0.65, focus);
    float starCore = exp(-pow(r / (starR * 0.48), 2.0));
    float starHalo = exp(-pow(r / (starR * 2.2), 1.2));
    // Dramatic 4-point JWST-style sparkle spikes when near critical curve
    float sp1 = exp(-abs(d.y) / (starR * 0.18)) * exp(-abs(d.x) / (starR * 6.5));
    float sp2 = exp(-abs(d.x) / (starR * 0.18)) * exp(-abs(d.y) / (starR * 6.5));
    float twinkle = 0.88 + 0.12 * sin(time * 4.2);
    float starBoost = mix(0.22, 3.1, pow(focus, 2.2)) * twinkle;
    vec3 hostCol = vec3(0.22, 0.78, 1.0) * host * mix(0.5, 1.3, focus);
    vec3 starCol = mix(vec3(0.55, 0.95, 1.0), vec3(1.0, 0.97, 0.84), starCore)
      * (starCore * 2.6 + starHalo * 0.95 + (sp1 + sp2) * 1.15 * focus) * starBoost;
    return hostCol + starCol;
  } else {
    // Time-Delayed Supernova: phase depends on Fermat arrival time tau(theta)!
    float R = uSourceRadius * mix(1.5, 0.82, focus);
    float core = exp(-pow(r / (R * 0.5), 2.0));
    float halo = exp(-pow(r / (R * 1.8), 1.2));

    // Fermat arrival time surface tau = 0.5*|theta - beta|^2 - psi(theta)
    vec2 diff = theta - beta;
    float psi = calcPotential(theta, uCluster0, uCluster0Angle);
    float tau = 0.5 * dot(diff, diff) - psi;

    // Staggered repeating supernova wave across the 4 images
    float phase = fract(time * 0.34 - tau * 14.0);
    float pulse = pow(max(0.0, sin(phase * 3.14159265)), 2.2);
    float wave = 0.25 + 1.45 * pulse;

    vec3 snCol = mix(vec3(0.25, 0.82, 1.0), vec3(1.0, 0.96, 0.78), clamp(core * pulse, 0.0, 1.0));
    return snCol * (core * 2.1 + halo * 0.85) * wave * brightnessBoost;
  }
}

void main() {
  // Cover-fit background deep-field texture
  vec2 uv = vUv;
  vec3 bg = vec3(0.02, 0.03, 0.08);
  if (uHasBg > 0.5) {
    float screenAspect = uResolution.x / max(1.0, uResolution.y);
    float texAspect = 2.0; // 2048x1024
    vec2 bgUv = uv;
    if (screenAspect > texAspect) {
      float scale = texAspect / screenAspect;
      bgUv.y = (bgUv.y - 0.5) * scale + 0.5;
    } else {
      float scale = screenAspect / texAspect;
      bgUv.x = (bgUv.x - 0.5) * scale + 0.5;
    }
    bg = texture(uBgTex, bgUv).rgb * 0.82;
  }

  // Convert pixel to normalized observatory coordinates (shorter side = [-1, 1])
  float minDim = min(uResolution.x, uResolution.y);
  vec2 theta = (gl_FragCoord.xy - 0.5 * uResolution) / (0.5 * minDim);
  // Flip Y so +Y is downward matching 2D canvas overlay
  theta.y = -theta.y;

  // Evaluate gravitational deflection alpha(theta)
  vec2 alpha = calcDeflection(theta, uCluster0, uCluster0Angle);
  if (uClusterCount > 1) {
    alpha += calcDeflection(theta, uCluster1, uCluster1Angle);
  }
  vec2 beta = theta - alpha;

  // Subtle background starfield lensing around the cluster (micro-distortion)
  vec2 bgWarpUv = clamp(uv - alpha * 0.035, 0.002, 0.998);
  if (uHasBg > 0.5) {
    float screenAspect = uResolution.x / max(1.0, uResolution.y);
    float texAspect = 2.0;
    vec2 bUv = bgWarpUv;
    if (screenAspect > texAspect) {
      float scale = texAspect / screenAspect;
      bUv.y = (bUv.y - 0.5) * scale + 0.5;
    } else {
      float scale = screenAspect / texAspect;
      bUv.x = (bUv.x - 0.5) * scale + 0.5;
    }
    bg = texture(uBgTex, bUv).rgb * 0.85;
  }

  // Evaluate lensed distant source
  vec3 lensed = evalSource(beta, theta, uTime, uFocus);

  // Also show a very faint unlensed ghost cue at the true source position when misaligned
  // so students can spot the distant galaxy/star they are trying to magnify!
  float distTrue = length(theta - uSourcePos);
  float cueR = max(0.022, uSourceRadius * 1.15);
  float cueGlow = exp(-pow(distTrue / cueR, 2.0)) * (1.0 - uFocus * 0.85) * 0.32;
  vec3 cueCol = uSourceColor * cueGlow;

  // Subtle ambient golden cluster halo in WebGL for seamless integration with sprite
  vec3 clusterGlow = vec3(0.0);
  float d0 = length(theta - uCluster0.xy);
  clusterGlow += vec3(1.0, 0.72, 0.25) * exp(-d0 / (uCluster0.z * 0.75)) * 0.28;
  if (uClusterCount > 1) {
    float d1 = length(theta - uCluster1.xy);
    clusterGlow += vec3(1.0, 0.72, 0.25) * exp(-d1 / (uCluster1.z * 0.75)) * 0.28;
  }

  // Refraction sparkle flash on lock
  vec3 flashCol = vec3(0.55, 0.94, 1.0) * uFlash * (0.35 + length(lensed) * 0.45);

  vec3 color = bg + cueCol + lensed + clusterGlow + flashCol;

  // Gentle vignette to frame the observatory viewport
  float vig = 1.0 - 0.28 * dot(uv - 0.5, uv - 0.5);
  color *= vig;

  // Filmic soft clamp to preserve electric cyan & golden highlights
  color = color / (1.0 + color * 0.28);

  fragColor = vec4(color, 1.0);
}
`;
  var WebGLLensRenderer = class {
    canvas;
    gl = null;
    program = null;
    bgTex = null;
    hasBg = false;
    contextLost = false;
    uniforms = {};
    constructor(canvas) {
      this.canvas = canvas;
      this.initGL();
      canvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        this.contextLost = true;
      });
      canvas.addEventListener("webglcontextrestored", () => {
        this.contextLost = false;
        this.initGL();
      });
    }
    initGL() {
      const gl = this.canvas.getContext("webgl2", {
        alpha: false,
        antialias: false,
        powerPreference: "high-performance"
      });
      if (!gl) {
        this.gl = null;
        return;
      }
      this.gl = gl;
      const vs = this.compile(gl, gl.VERTEX_SHADER, VERT_SRC);
      const fs = this.compile(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
      if (!vs || !fs) return;
      const prog = gl.createProgram();
      if (!prog) return;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.error("WebGL2 link error:", gl.getProgramInfoLog(prog));
        return;
      }
      this.program = prog;
      const names = [
        "uBgTex",
        "uHasBg",
        "uResolution",
        "uTime",
        "uClusterCount",
        "uCluster0",
        "uCluster0Angle",
        "uCluster1",
        "uCluster1Angle",
        "uSourcePos",
        "uSourceRadius",
        "uSourceColor",
        "uSourceKind",
        "uFocus",
        "uFlash"
      ];
      for (const n of names) {
        this.uniforms[n] = gl.getUniformLocation(prog, n);
      }
    }
    compile(gl, type, src) {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error("Shader compile error:", gl.getShaderInfoLog(sh));
        return null;
      }
      return sh;
    }
    setBackgroundImage(img) {
      const gl = this.gl;
      if (!gl) return;
      const tex = gl.createTexture();
      if (!tex) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      this.bgTex = tex;
      this.hasBg = true;
    }
    resize(width, height, dpr) {
      const w = Math.max(1, Math.floor(width * dpr));
      const h = Math.max(1, Math.floor(height * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      if (this.gl) {
        this.gl.viewport(0, 0, w, h);
      }
    }
    render(time, clusters, source, focus, flash) {
      const gl = this.gl;
      if (!gl || !this.program || this.contextLost) return;
      gl.useProgram(this.program);
      gl.uniform2f(this.uniforms.uResolution, this.canvas.width, this.canvas.height);
      gl.uniform1f(this.uniforms.uTime, time);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.bgTex);
      gl.uniform1i(this.uniforms.uBgTex, 0);
      gl.uniform1f(this.uniforms.uHasBg, this.hasBg ? 1 : 0);
      const count = Math.min(2, clusters.length);
      gl.uniform1i(this.uniforms.uClusterCount, count);
      if (count > 0) {
        const c0 = clusters[0];
        gl.uniform4f(
          this.uniforms.uCluster0,
          c0.x,
          c0.y,
          massToEinsteinRadius(c0.mass),
          c0.ellipticity
        );
        gl.uniform1f(this.uniforms.uCluster0Angle, c0.angle);
      }
      if (count > 1) {
        const c1 = clusters[1];
        gl.uniform4f(
          this.uniforms.uCluster1,
          c1.x,
          c1.y,
          massToEinsteinRadius(c1.mass),
          c1.ellipticity
        );
        gl.uniform1f(this.uniforms.uCluster1Angle, c1.angle);
      } else {
        gl.uniform4f(this.uniforms.uCluster1, 10, 10, 1e-3, 0);
        gl.uniform1f(this.uniforms.uCluster1Angle, 0);
      }
      gl.uniform2f(this.uniforms.uSourcePos, source.x, source.y);
      gl.uniform1f(this.uniforms.uSourceRadius, source.radius);
      gl.uniform3f(
        this.uniforms.uSourceColor,
        source.color[0],
        source.color[1],
        source.color[2]
      );
      const kindMap = {
        galaxy: 0,
        quasar: 1,
        ancient_star: 2,
        supernova: 3
      };
      gl.uniform1i(this.uniforms.uSourceKind, kindMap[source.kind]);
      gl.uniform1f(this.uniforms.uFocus, focus);
      gl.uniform1f(this.uniforms.uFlash, flash);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };

  // src/render/overlayRenderer.ts
  var OverlayRenderer = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    goldenImg = null;
    ellipticalImg = null;
    sparkles = [];
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D canvas context unavailable");
      this.ctx = ctx;
    }
    setSprites(golden, elliptical) {
      this.goldenImg = golden;
      this.ellipticalImg = elliptical;
    }
    resize(width, height, dpr) {
      this.width = width;
      this.height = height;
      this.dpr = dpr;
      this.canvas.width = Math.max(1, Math.floor(width * dpr));
      this.canvas.height = Math.max(1, Math.floor(height * dpr));
    }
    normToScreen(nx, ny) {
      const scale = Math.min(this.width, this.height) * 0.5;
      return {
        x: this.width * 0.5 + nx * scale,
        y: this.height * 0.5 + ny * scale
      };
    }
    screenToNorm(sx, sy) {
      const scale = Math.min(this.width, this.height) * 0.5;
      return {
        x: (sx - this.width * 0.5) / scale,
        y: (sy - this.height * 0.5) / scale
      };
    }
    spawnRefractionBurst(cx, cy, radiusNorm) {
      const count = 28;
      for (let i = 0; i < count; i++) {
        const a = i / count * Math.PI * 2 + Math.random() * 0.25;
        const r = radiusNorm * (0.85 + Math.random() * 0.35);
        const speed = 0.08 + Math.random() * 0.22;
        this.sparkles.push({
          x: cx + Math.cos(a) * r,
          y: cy + Math.sin(a) * r,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.55,
          size: 5 + Math.random() * 8,
          hue: i % 3 === 0 ? "gold" : "cyan"
        });
      }
    }
    updateParticles(dt) {
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const p = this.sparkles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.sparkles.splice(i, 1);
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.96;
          p.vy *= 0.96;
        }
      }
    }
    render(params) {
      const {
        time,
        mission,
        clusters,
        selectedIndex,
        focus,
        lockProgress,
        showGrid,
        showCriticalCurve,
        isTitle
      } = params;
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, this.width, this.height);
      if (showGrid) {
        this.drawWarpedSpacetimeGrid(ctx, clusters);
      }
      if (!isTitle && focus < 0.88) {
        this.drawSourceGuide(ctx, mission, time, focus);
      }
      if (showCriticalCurve && !isTitle) {
        this.drawCriticalCurves(ctx, clusters, time);
      }
      for (let i = 0; i < clusters.length; i++) {
        this.drawClusterSprite(
          ctx,
          clusters[i],
          i === selectedIndex && !isTitle,
          clusters.length > 1 && !isTitle,
          time,
          lockProgress
        );
      }
      if (!isTitle && mission.showTimeDelays && focus >= 0.72 && clusters.length > 0) {
        this.drawSupernovaLabels(ctx, clusters[0], focus);
      }
      this.drawSparkles(ctx);
      ctx.restore();
    }
    drawWarpedSpacetimeGrid(ctx, clusters) {
      const minDim = Math.min(this.width, this.height);
      const halfScale = minDim * 0.5;
      const maxX = this.width / minDim + 0.12;
      const maxY = this.height / minDim + 0.12;
      const step = 0.14;
      const subSteps = 32;
      ctx.lineWidth = 1;
      for (let gx = -Math.ceil(maxX / step) * step; gx <= maxX; gx += step) {
        ctx.beginPath();
        let maxStrain = 0;
        for (let j = 0; j <= subSteps; j++) {
          const gy = -maxY + j / subSteps * (maxY * 2);
          const disp = spacetimeGridDisplacement(gx, gy, clusters);
          if (disp.strain > maxStrain) maxStrain = disp.strain;
          const sx = this.width * 0.5 + (gx + disp.dx) * halfScale;
          const sy = this.height * 0.5 + (gy + disp.dy) * halfScale;
          if (j === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        const alpha = 0.08 + maxStrain * 0.16;
        ctx.strokeStyle = `rgba(116, 206, 255, ${alpha.toFixed(3)})`;
        ctx.stroke();
      }
      for (let gy = -Math.ceil(maxY / step) * step; gy <= maxY; gy += step) {
        ctx.beginPath();
        let maxStrain = 0;
        for (let i = 0; i <= subSteps; i++) {
          const gx = -maxX + i / subSteps * (maxX * 2);
          const disp = spacetimeGridDisplacement(gx, gy, clusters);
          if (disp.strain > maxStrain) maxStrain = disp.strain;
          const sx = this.width * 0.5 + (gx + disp.dx) * halfScale;
          const sy = this.height * 0.5 + (gy + disp.dy) * halfScale;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        const alpha = 0.08 + maxStrain * 0.16;
        ctx.strokeStyle = `rgba(116, 206, 255, ${alpha.toFixed(3)})`;
        ctx.stroke();
      }
    }
    drawSourceGuide(ctx, mission, time, focus) {
      const pos = this.normToScreen(mission.source.x, mission.source.y);
      const pulse = 1 + 0.12 * Math.sin(time * 3);
      const alpha = Math.max(0.12, (1 - focus) * 0.55);
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.strokeStyle = `rgba(92, 225, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 18 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = "700 11px ChakraPetch, sans-serif";
      ctx.fillStyle = `rgba(166, 244, 255, ${(alpha + 0.15).toFixed(3)})`;
      ctx.textAlign = "center";
      const label = mission.source.kind === "ancient_star" ? "FAINT ANCIENT STAR" : mission.source.kind === "quasar" ? "DISTANT QUASAR" : mission.source.kind === "supernova" ? "DISTANT SUPERNOVA" : "DISTANT GALAXY";
      ctx.fillText(label, 0, 32);
      ctx.restore();
    }
    drawCriticalCurves(ctx, clusters, time) {
      const halfScale = Math.min(this.width, this.height) * 0.5;
      for (const c of clusters) {
        const pos = this.normToScreen(c.x, c.y);
        const rPx = massToEinsteinRadius(c.mass) * halfScale;
        const rx = rPx * (1 + c.ellipticity * 0.45);
        const ry = rPx * (1 - c.ellipticity * 0.32);
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(c.angle);
        ctx.strokeStyle = "rgba(92, 242, 255, 0.72)";
        ctx.lineWidth = 1.8;
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -time * 18;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.rotate(-c.angle);
        ctx.font = "700 11px ChakraPetch, sans-serif";
        ctx.fillStyle = "rgba(140, 242, 255, 0.85)";
        ctx.textAlign = "center";
        ctx.fillText("CRITICAL CURVE", 0, -ry - 8);
        ctx.restore();
      }
    }
    drawClusterSprite(ctx, c, isSelected, showLabel, time, lockProgress) {
      const pos = this.normToScreen(c.x, c.y);
      const halfScale = Math.min(this.width, this.height) * 0.5;
      const baseRadiusPx = (0.11 + c.mass * 0.085) * halfScale;
      ctx.save();
      ctx.translate(pos.x, pos.y);
      const img = c.sprite === "elliptical" && this.ellipticalImg ? this.ellipticalImg : this.goldenImg;
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.save();
        ctx.rotate(c.angle + time * 0.04);
        const stretchX = 1 + c.ellipticity * 0.65;
        const stretchY = 1 - c.ellipticity * 0.25;
        ctx.globalCompositeOperation = "screen";
        const drawW = baseRadiusPx * 2.15 * stretchX;
        const drawH = baseRadiusPx * 2.15 * (img.naturalHeight / img.naturalWidth) * stretchY;
        ctx.drawImage(img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
        ctx.restore();
      } else {
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, baseRadiusPx);
        grad.addColorStop(0, "rgba(255, 248, 220, 0.95)");
        grad.addColorStop(0.35, "rgba(255, 194, 78, 0.65)");
        grad.addColorStop(1, "rgba(255, 140, 30, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, baseRadiusPx, 0, Math.PI * 2);
        ctx.fill();
      }
      const ringR = Math.max(28, baseRadiusPx * 0.72);
      if (isSelected) {
        ctx.strokeStyle = lockProgress > 0.05 ? "rgba(92, 242, 180, 0.85)" : "rgba(255, 203, 102, 0.52)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
        if (lockProgress > 0.02) {
          ctx.strokeStyle = "#5cf2b4";
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.arc(
            0,
            0,
            ringR + 5,
            -Math.PI * 0.5,
            -Math.PI * 0.5 + lockProgress * Math.PI * 2
          );
          ctx.stroke();
        }
      }
      if (showLabel) {
        ctx.font = "700 12px ChakraPetch, sans-serif";
        ctx.fillStyle = isSelected ? "#ffcb66" : "rgba(255, 224, 160, 0.75)";
        ctx.textAlign = "center";
        ctx.fillText(c.label, 0, ringR + 18);
      }
      ctx.restore();
    }
    drawSupernovaLabels(ctx, cluster, focus) {
      const markers = getSupernovaImageMarkers(cluster);
      const alpha = Math.min(1, (focus - 0.72) / 0.2);
      ctx.save();
      ctx.font = "700 11px SpaceMono, monospace";
      ctx.textAlign = "center";
      for (const m of markers) {
        const p = this.normToScreen(m.x, m.y);
        const w = ctx.measureText(m.label).width + 12;
        ctx.fillStyle = `rgba(8, 15, 36, ${(0.82 * alpha).toFixed(3)})`;
        ctx.strokeStyle = `rgba(92, 225, 255, ${(0.55 * alpha).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(p.x - w * 0.5, p.y - 26, w, 18, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = `rgba(210, 248, 255, ${alpha.toFixed(3)})`;
        ctx.fillText(m.label, p.x, p.y - 13);
      }
      ctx.restore();
    }
    drawSparkles(ctx) {
      for (const p of this.sparkles) {
        const pos = this.normToScreen(p.x, p.y);
        const t = p.life / p.maxLife;
        const alpha = Math.sin(t * Math.PI);
        const s = p.size * (0.6 + 0.6 * alpha);
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.fillStyle = p.hue === "gold" ? `rgba(255, 218, 128, ${alpha.toFixed(3)})` : `rgba(140, 245, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(0, 0, s, 0);
        ctx.quadraticCurveTo(0, 0, 0, s);
        ctx.quadraticCurveTo(0, 0, -s, 0);
        ctx.quadraticCurveTo(0, 0, 0, -s);
        ctx.fill();
        ctx.restore();
      }
    }
  };

  // ../opt/pillowfort/web-kit/platform.ts
  var HOST_STORAGE_TIMEOUT_MS = 2e3;
  var timedOutStorages = /* @__PURE__ */ new WeakSet();
  function getPillowfort() {
    return globalThis.pillowfort;
  }
  function callHostStorage(storage, fn) {
    if (timedOutStorages.has(storage)) {
      return Promise.reject(new Error("Host storage timed out"));
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        timedOutStorages.add(storage);
        console.warn(
          "[web-kit] host storage timed out; falling back to localStorage for this session."
        );
        reject(new Error("Host storage timed out"));
      }, HOST_STORAGE_TIMEOUT_MS);
      Promise.resolve().then(fn).then(
        (value) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve(value);
          }
        },
        (err) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            reject(err);
          }
        }
      );
    });
  }
  function readLocalStorage(key, defaultValue) {
    try {
      const raw = globalThis.localStorage?.getItem(key);
      if (raw === null || raw === void 0) return defaultValue;
      return JSON.parse(raw);
    } catch {
      return defaultValue;
    }
  }
  function writeLocalStorage(key, value) {
    try {
      if (value === void 0) {
        globalThis.localStorage?.removeItem(key);
        return;
      }
      const serialized = JSON.stringify(value);
      if (serialized !== void 0) {
        globalThis.localStorage?.setItem(key, serialized);
      }
    } catch {
    }
  }
  async function loadState(key, defaultValue) {
    const storage = getPillowfort()?.storage;
    if (storage?.get) {
      try {
        const value = await callHostStorage(
          storage,
          () => storage.get(key, defaultValue)
        );
        return value === null || value === void 0 ? defaultValue : value;
      } catch {
      }
    }
    return readLocalStorage(key, defaultValue);
  }
  async function saveState(key, value) {
    const storage = getPillowfort()?.storage;
    if (storage?.set) {
      try {
        return await callHostStorage(storage, () => storage.set(key, value));
      } catch {
      }
    }
    writeLocalStorage(key, value);
    return value;
  }
  function mirrorAutoSaveToLocalStorage(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      writeLocalStorage(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      for (const [k, v] of Object.entries(data)) {
        if (v !== void 0) writeLocalStorage(k, v);
      }
    }
  }
  async function persistAutoSaveResult(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      await saveState(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      await Promise.all(
        Object.entries(data).filter(([, v]) => v !== void 0).map(([k, v]) => saveState(k, v))
      );
    }
  }
  function registerAutoSave(callback, options = {}) {
    const storage = getPillowfort()?.storage;
    if (storage?.onAutoSave && !timedOutStorages.has(storage)) {
      return storage.onAutoSave(async (reason) => {
        const data = await callback(reason);
        if (timedOutStorages.has(storage)) {
          await persistAutoSaveResult(data, options);
          return void 0;
        }
        mirrorAutoSaveToLocalStorage(data, options);
        return data;
      }, options);
    }
    let disposed = false;
    const run = async (reason) => {
      if (disposed) return;
      try {
        const data = await callback(reason);
        await persistAutoSaveResult(data, options);
      } catch (error) {
        console.error("[web-kit] auto-save:", error);
      }
    };
    const abort = new AbortController();
    const listenerOpts = { signal: abort.signal };
    const doc = globalThis.document;
    const win = globalThis.window;
    doc?.addEventListener(
      "visibilitychange",
      () => {
        if (doc?.visibilityState === "hidden") void run("visibilitychange");
      },
      listenerOpts
    );
    win?.addEventListener("pagehide", () => void run("pagehide"), listenerOpts);
    const rawInterval = options.intervalMs ?? 1e4;
    let timer = null;
    if (Number.isFinite(rawInterval) && rawInterval > 0) {
      const clampedMs = Math.max(1e3, rawInterval);
      timer = setInterval(() => void run("interval"), clampedMs);
    }
    return () => {
      disposed = true;
      abort.abort();
      if (timer !== null) clearInterval(timer);
    };
  }

  // ../opt/pillowfort/web-kit/audio.ts
  function clamp01(v) {
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
  }
  async function readSavedMute(key) {
    const val = await loadState(key, null);
    return typeof val === "boolean" ? val : null;
  }
  function writeSavedMute(key, muted) {
    void saveState(key, muted);
  }
  function createAudio(options = {}) {
    let bgmVolume = clamp01(options.bgmVolume ?? 0.5);
    let sfxVolume = clamp01(options.sfxVolume ?? 0.8);
    let muted = Boolean(options.muted ?? false);
    const muteStorageKey = options.muteStorageKey;
    const defaultSfxMinGapMs = Math.max(0, options.defaultSfxMinGapMs ?? 40);
    const now = options.now ?? (() => performance.now());
    let ctx = null;
    let masterGain = null;
    let bgmGain = null;
    let sfxGain = null;
    let disposed = false;
    let muteExplicitlySet = false;
    const rawBytes = /* @__PURE__ */ new Map();
    const decoded = /* @__PURE__ */ new Map();
    const pendingLoads = /* @__PURE__ */ new Map();
    const registeredKeys = /* @__PURE__ */ new Set();
    const pendingDecodes = /* @__PURE__ */ new Map();
    const lastSfxAt = /* @__PURE__ */ new Map();
    let currentBgm = null;
    let pendingBgm = null;
    let loadingBgmKey = null;
    let bgmGeneration = 0;
    if (muteStorageKey) {
      void readSavedMute(muteStorageKey).then((saved) => {
        if (!disposed && !muteExplicitlySet && saved !== null) {
          muted = saved;
          syncGains();
        }
      });
    }
    function syncGains() {
      if (masterGain) masterGain.gain.value = muted ? 0 : 1;
      if (bgmGain) bgmGain.gain.value = bgmVolume;
      if (sfxGain) sfxGain.gain.value = sfxVolume;
    }
    function ensureContext() {
      if (disposed) return null;
      if (ctx) return ctx;
      const ctor = options.createContext ?? (() => {
        const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!AudioCtx) throw new Error("AudioContext unavailable");
        return new AudioCtx();
      });
      try {
        ctx = ctor();
        masterGain = ctx.createGain();
        bgmGain = ctx.createGain();
        sfxGain = ctx.createGain();
        bgmGain.connect(masterGain);
        sfxGain.connect(masterGain);
        masterGain.connect(ctx.destination);
        syncGains();
        return ctx;
      } catch {
        ctx = null;
        return null;
      }
    }
    async function fetchBytes(url) {
      try {
        const res = await fetch(String(url));
        if (!res.ok) return null;
        return await res.arrayBuffer();
      } catch {
        return null;
      }
    }
    async function resolveBuffer(keyOrUrl) {
      if (disposed) return null;
      const cached = decoded.get(keyOrUrl);
      if (cached) return cached;
      const inflight = pendingDecodes.get(keyOrUrl);
      if (inflight) return inflight;
      const task = (async () => {
        try {
          const pendingLoad = pendingLoads.get(keyOrUrl);
          if (pendingLoad) {
            await pendingLoad;
            if (disposed) return null;
            const afterLoad = decoded.get(keyOrUrl);
            if (afterLoad) return afterLoad;
          }
          const audioCtx = ensureContext();
          if (!audioCtx) return null;
          let bytes = rawBytes.get(keyOrUrl);
          if (!bytes) {
            if (registeredKeys.has(keyOrUrl)) return null;
            const fetched = await fetchBytes(keyOrUrl);
            if (!fetched || disposed) return null;
            bytes = fetched;
          }
          const buf = await audioCtx.decodeAudioData(bytes.slice(0));
          if (disposed) return null;
          rawBytes.delete(keyOrUrl);
          decoded.set(keyOrUrl, buf);
          return buf;
        } catch {
          rawBytes.delete(keyOrUrl);
          return null;
        } finally {
          pendingDecodes.delete(keyOrUrl);
        }
      })();
      pendingDecodes.set(keyOrUrl, task);
      return task;
    }
    function stopBgm(fadeMs = 0) {
      bgmGeneration++;
      pendingBgm = null;
      loadingBgmKey = null;
      if (!currentBgm) return;
      const active = currentBgm;
      currentBgm = null;
      try {
        if (fadeMs > 0 && ctx && active.gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          active.gain.gain.cancelScheduledValues?.(t);
          active.gain.gain.setValueAtTime?.(active.gain.gain.value, t);
          active.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1e3);
          active.source.stop(t + fadeMs / 1e3);
        } else {
          active.source.stop();
        }
      } catch {
      }
    }
    function startBgmNow(key, opts, gen) {
      loadingBgmKey = key;
      void resolveBuffer(key).then((buffer) => {
        if (gen === bgmGeneration && loadingBgmKey === key) {
          loadingBgmKey = null;
        }
        if (disposed || gen !== bgmGeneration || !buffer || !ctx || !bgmGain) {
          return;
        }
        if (ctx.state === "suspended") {
          pendingBgm = { key, opts };
          return;
        }
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        const targetVol = clamp01(opts.volume ?? 1);
        source.buffer = buffer;
        source.loop = opts.loop ?? true;
        source.connect(gain);
        gain.connect(bgmGain);
        const fadeMs = Math.max(0, opts.fadeMs ?? 0);
        if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          gain.gain.setValueAtTime?.(0, t);
          gain.gain.linearRampToValueAtTime(targetVol, t + fadeMs / 1e3);
        } else {
          gain.gain.value = targetVol;
        }
        source.onended = () => {
          if (currentBgm?.source === source) {
            currentBgm = null;
          }
        };
        source.start();
        currentBgm = { key, source, gain };
      });
    }
    function playBgm(keyOrUrl, opts = {}) {
      if (disposed) return;
      if (currentBgm?.key === keyOrUrl || loadingBgmKey === keyOrUrl) return;
      stopBgm(opts.fadeMs ?? 0);
      const gen = ++bgmGeneration;
      const audioCtx = ensureContext();
      if (!audioCtx || audioCtx.state === "suspended") {
        pendingBgm = { key: keyOrUrl, opts };
        return;
      }
      startBgmNow(keyOrUrl, opts, gen);
    }
    async function unlock() {
      if (disposed) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") {
        try {
          await audioCtx.resume();
        } catch {
          return;
        }
      }
      if (audioCtx.state === "running") {
        abort.abort();
        if (pendingBgm && !disposed) {
          const { key, opts } = pendingBgm;
          pendingBgm = null;
          startBgmNow(key, opts, bgmGeneration);
        }
      }
    }
    const abort = new AbortController();
    const win = globalThis.window;
    if (win?.addEventListener) {
      const onGesture = () => {
        void unlock();
      };
      win.addEventListener("pointerdown", onGesture, { signal: abort.signal });
      win.addEventListener("keydown", onGesture, { signal: abort.signal });
    }
    return {
      get context() {
        return ctx;
      },
      get bgmGain() {
        return bgmGain;
      },
      get sfxGain() {
        return sfxGain;
      },
      unlock,
      async load(tracks) {
        if (disposed) return { loaded: [], failed: Object.keys(tracks) };
        const loaded = [];
        const failed = [];
        await Promise.all(
          Object.entries(tracks).map(([key, url]) => {
            registeredKeys.add(key);
            const task = (async () => {
              const bytes = await fetchBytes(url);
              if (!bytes || disposed) {
                failed.push(key);
                return;
              }
              if (ctx) {
                try {
                  const buf = await ctx.decodeAudioData(bytes.slice(0));
                  if (disposed) {
                    failed.push(key);
                    return;
                  }
                  decoded.set(key, buf);
                  loaded.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded.push(key);
            })();
            const tracked = task.finally(() => {
              if (pendingLoads.get(key) === tracked) {
                pendingLoads.delete(key);
              }
            });
            pendingLoads.set(key, tracked);
            return tracked;
          })
        );
        return { loaded, failed };
      },
      playBgm,
      stopBgm,
      playSfx(keyOrUrl, opts = {}) {
        if (disposed || muted) return;
        const audioCtx = ensureContext();
        if (!audioCtx || audioCtx.state === "suspended" || !sfxGain) return;
        const minGap = opts.minGapMs ?? defaultSfxMinGapMs;
        const t = now();
        const prev = lastSfxAt.get(keyOrUrl);
        if (minGap > 0 && prev !== void 0 && t - prev < minGap) return;
        lastSfxAt.set(keyOrUrl, t);
        void resolveBuffer(keyOrUrl).then((buffer) => {
          if (disposed || muted || !buffer || !ctx || !sfxGain) return;
          const source = ctx.createBufferSource();
          const gain = ctx.createGain();
          source.buffer = buffer;
          const baseRate = opts.rate ?? 1;
          const jitter = opts.jitter ?? 0;
          if (source.playbackRate) {
            source.playbackRate.value = jitter > 0 ? Math.max(0.25, baseRate + (Math.random() * 2 - 1) * jitter) : baseRate;
          }
          gain.gain.value = clamp01(opts.volume ?? 1);
          source.connect(gain);
          gain.connect(sfxGain);
          source.start();
        });
      },
      setMuted(next) {
        muteExplicitlySet = true;
        muted = Boolean(next);
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
      },
      toggleMute() {
        muteExplicitlySet = true;
        muted = !muted;
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
        return muted;
      },
      isMuted: () => muted,
      setBgmVolume(volume) {
        bgmVolume = clamp01(volume);
        syncGains();
      },
      setSfxVolume(volume) {
        sfxVolume = clamp01(volume);
        syncGains();
      },
      dispose() {
        disposed = true;
        stopBgm();
        abort.abort();
        const toClose = ctx;
        ctx = null;
        masterGain = null;
        bgmGain = null;
        sfxGain = null;
        void toClose?.close?.().catch(() => {
        });
      }
    };
  }

  // src/audio/observatoryAudio.ts
  var ObservatoryAudio = class {
    audio;
    initialized = false;
    harmonicStarted = false;
    droneGain = null;
    chordGains = [];
    currentFocus = 0;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.38,
        sfxVolume: 0.65,
        muteStorageKey: "cosmic_lens_muted"
      });
    }
    async unlockAndStart() {
      if (this.initialized) return;
      this.initialized = true;
      await this.audio.unlock();
      try {
        await this.audio.load({
          ambient: "assets/audio/observatory_ambient.mp3"
        });
        this.audio.playBgm("ambient", { loop: true, volume: 0.42, fadeMs: 1200 });
      } catch {
      }
      this.startStarlightHarmonicSynth();
    }
    startStarlightHarmonicSynth() {
      if (this.harmonicStarted) return;
      const ctx = this.audio.context;
      const bgmBus = this.audio.bgmGain;
      if (!ctx || !bgmBus) return;
      this.harmonicStarted = true;
      const now = ctx.currentTime;
      const droneOsc = ctx.createOscillator();
      droneOsc.type = "sine";
      droneOsc.frequency.setValueAtTime(73.42, now);
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = "lowpass";
      droneFilter.frequency.setValueAtTime(220, now);
      const droneGain = ctx.createGain();
      droneGain.gain.setValueAtTime(0.06, now);
      droneOsc.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(bgmBus);
      droneOsc.start(now);
      this.droneGain = droneGain;
      const freqs = [110, 146.83, 185, 220, 329.63];
      this.chordGains = [];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx < 2 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(f, now);
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(900 + idx * 250, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(1e-4, now);
        osc.connect(lp);
        lp.connect(g);
        g.connect(bgmBus);
        osc.start(now);
        this.chordGains.push(g);
      });
    }
    updateFocusHarmony(focus) {
      this.currentFocus = Math.max(0, Math.min(1, focus));
      const ctx = this.audio.context;
      if (!ctx || !this.harmonicStarted) return;
      const now = ctx.currentTime;
      if (this.droneGain) {
        const humVol = 0.055 + this.currentFocus * 0.035;
        this.droneGain.gain.setTargetAtTime(humVol, now, 0.12);
      }
      const thresholds = [0.22, 0.38, 0.56, 0.72, 0.85];
      const maxGains = [0.045, 0.042, 0.038, 0.032, 0.028];
      for (let i = 0; i < this.chordGains.length; i++) {
        const t = Math.max(
          0,
          Math.min(1, (this.currentFocus - thresholds[i]) / (1 - thresholds[i]))
        );
        const targetGain = t * t * maxGains[i];
        this.chordGains[i].gain.setTargetAtTime(targetGain, now, 0.14);
      }
    }
    playUiClick() {
      const ctx = this.audio.context;
      const sfxBus = this.audio.sfxGain;
      if (!ctx || !sfxBus || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.055);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(1e-4, now + 0.07);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(now);
      osc.stop(now + 0.075);
    }
    playRefractionChime() {
      const ctx = this.audio.context;
      const sfxBus = this.audio.sfxGain;
      if (!ctx || !sfxBus || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const notes = [587.33, 739.99, 880, 1174.66, 1318.51];
      notes.forEach((freq, i) => {
        const start = now + i * 0.065;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(1e-4, start);
        g.gain.linearRampToValueAtTime(0.11, start + 0.02);
        g.gain.exponentialRampToValueAtTime(1e-4, start + 0.95);
        osc.connect(g);
        g.connect(sfxBus);
        osc.start(start);
        osc.stop(start + 1);
      });
    }
    toggleMute() {
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/storage/progressStore.ts
  var STORAGE_KEY = "cosmic_lens_progress_v1";
  var DEFAULT_PROGRESS = {
    schemaVersion: 1,
    completedIds: [],
    bestMagnifications: {},
    currentMissionIndex: 0,
    seenConcepts: []
  };
  async function loadObservatoryProgress() {
    const raw = await loadState(STORAGE_KEY, null);
    if (!raw || typeof raw !== "object") {
      return {
        ...DEFAULT_PROGRESS,
        completedIds: [],
        bestMagnifications: {},
        seenConcepts: []
      };
    }
    return {
      schemaVersion: 1,
      completedIds: Array.isArray(raw.completedIds) ? raw.completedIds.filter((x) => typeof x === "string") : [],
      bestMagnifications: raw.bestMagnifications && typeof raw.bestMagnifications === "object" ? { ...raw.bestMagnifications } : {},
      currentMissionIndex: Number.isFinite(raw.currentMissionIndex) ? Math.max(0, Math.floor(raw.currentMissionIndex)) : 0,
      seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts.filter((x) => typeof x === "string") : []
    };
  }
  async function saveObservatoryProgress(progress) {
    await saveState(STORAGE_KEY, progress);
  }
  function bindObservatoryAutoSave(getProgress) {
    return registerAutoSave(() => getProgress(), {
      intervalMs: 12e3,
      key: STORAGE_KEY
    });
  }

  // src/main.ts
  function byId(id) {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing DOM element #${id}`);
    return el;
  }
  var CosmicLensObservatory = class {
    glCanvas = byId("gl-canvas");
    overlayCanvas = byId("overlay-canvas");
    hudRoot = byId("hud-root");
    titleOverlay = byId("title-overlay");
    conceptModal = byId("concept-modal");
    discoveryModal = byId("discovery-modal");
    journalModal = byId("journal-modal");
    // HUD elements
    hudSurveyNum = byId("hud-survey-num");
    hudTargetDist = byId("hud-target-dist");
    hudMissionTitle = byId("hud-mission-title");
    hudMissionObjective = byId("hud-mission-objective");
    hudMagValue = byId("hud-mag-value");
    hudFocusPct = byId("hud-focus-pct");
    hudFocusFill = byId("hud-focus-fill");
    hudJournalCount = byId("hud-journal-count");
    hudHintPill = byId("hud-hint-pill");
    // Controls
    sliderMass = byId("slider-mass");
    massSliderLabel = byId("mass-slider-label");
    massSliderVal = byId("mass-slider-val");
    ellipticityGroup = byId("ellipticity-group");
    sliderEllipticity = byId("slider-ellipticity");
    ellipticitySliderVal = byId("ellipticity-slider-val");
    btnGridToggle = byId("btn-grid-toggle");
    btnCausticToggle = byId("btn-caustic-toggle");
    btnResetCluster = byId("btn-reset-cluster");
    btnJournal = byId("btn-journal");
    btnMute = byId("btn-mute");
    muteLabel = byId("mute-label");
    // Title buttons
    btnStartSurvey = byId("btn-start-survey");
    btnTitleJournal = byId("btn-title-journal");
    // Concept modal elements
    conceptEyebrow = byId("concept-eyebrow");
    conceptTitle = byId("concept-title");
    conceptBody = byId("concept-body");
    conceptVocabList = byId("concept-vocab-list");
    btnConceptClose = byId("btn-concept-close");
    // Discovery modal elements
    discoveryEyebrow = byId("discovery-eyebrow");
    discoveryTitle = byId("discovery-title");
    discoveryMag = byId("discovery-mag");
    discoveryDist = byId("discovery-dist");
    discoverySummary = byId("discovery-summary");
    discoveryFact = byId("discovery-fact");
    btnDiscoveryJournal = byId("btn-discovery-journal");
    btnDiscoveryNext = byId("btn-discovery-next");
    // Journal modal elements
    journalList = byId("journal-list");
    btnJournalClose = byId("btn-journal-close");
    // Subsystems
    glRenderer;
    overlayRenderer;
    audio;
    // Game state
    screen = "title";
    paused = false;
    time = 0;
    lastRafMs = 0;
    missionIndex = 0;
    clusters = [];
    selectedClusterIndex = 0;
    showGrid = true;
    showCriticalCurve = false;
    metrics = {
      focus: 0,
      magnification: 1,
      hint: "",
      isLocked: false,
      lockProgress: 0
    };
    flashIntensity = 0;
    missionCapturedThisRun = false;
    tutorialStep = 0;
    // 0 = drag closer, 1 = increase mass, 2 = lock focus
    activeModal = null;
    progress = { ...DEFAULT_PROGRESS };
    // Pointer drag state
    draggingClusterIdx = null;
    dragOffsetX = 0;
    dragOffsetY = 0;
    // Keyboard held state
    keys = /* @__PURE__ */ new Set();
    constructor() {
      this.glRenderer = new WebGLLensRenderer(this.glCanvas);
      this.overlayRenderer = new OverlayRenderer(this.overlayCanvas);
      this.audio = new ObservatoryAudio();
      this.loadMission(0, false);
      this.bindEvents();
      this.handleResize();
      this.loadAssets();
      this.hydrateProgress();
      this.exposeGameHandle();
      this.lastRafMs = performance.now();
      requestAnimationFrame(this.loop);
    }
    loadAssets() {
      const bg = new Image();
      bg.onload = () => this.glRenderer.setBackgroundImage(bg);
      bg.src = "assets/bg_deep_field.png";
      const golden = new Image();
      const elliptical = new Image();
      let loaded = 0;
      const onSprite = () => {
        loaded++;
        if (loaded === 2) {
          this.overlayRenderer.setSprites(golden, elliptical);
        }
      };
      golden.onload = onSprite;
      elliptical.onload = onSprite;
      golden.src = "assets/cluster_golden.png";
      elliptical.src = "assets/cluster_elliptical.png";
    }
    async hydrateProgress() {
      this.progress = await loadObservatoryProgress();
      if (this.progress.currentMissionIndex >= MISSIONS.length) {
        this.progress.currentMissionIndex = 0;
      }
      this.updateJournalCounter();
      if (this.progress.completedIds.length > 0 && this.screen === "title") {
        this.btnTitleJournal.classList.remove("hidden");
        this.btnTitleJournal.textContent = `Continue Survey (${this.progress.completedIds.length}/${MISSIONS.length})`;
      }
      bindObservatoryAutoSave(() => this.progress);
    }
    get currentMission() {
      return MISSIONS[this.missionIndex] ?? MISSIONS[0];
    }
    loadMission(index, showConceptIfNew) {
      this.missionIndex = Math.max(0, Math.min(MISSIONS.length - 1, index));
      const m = this.currentMission;
      this.clusters = m.initialClusters.map((c) => ({ ...c }));
      this.selectedClusterIndex = 0;
      this.missionCapturedThisRun = false;
      this.tutorialStep = 0;
      this.flashIntensity = 0;
      this.metrics = {
        focus: 0,
        magnification: 1,
        hint: m.objective,
        isLocked: false,
        lockProgress: 0
      };
      this.showCriticalCurve = Boolean(m.target.criticalCurveMode);
      this.btnCausticToggle.classList.toggle("hidden", !m.unlockCriticalCurve);
      this.btnCausticToggle.classList.toggle("active", this.showCriticalCurve);
      this.ellipticityGroup.classList.toggle("hidden", !m.unlockEllipticity);
      this.hudSurveyNum.textContent = `SURVEY ${m.index + 1} OF ${MISSIONS.length}`;
      this.hudTargetDist.textContent = m.distanceLabel;
      this.hudMissionTitle.textContent = m.title;
      this.hudMissionObjective.textContent = m.objective;
      this.syncSlidersToSelectedCluster();
      this.updateJournalCounter();
      if (showConceptIfNew && !this.progress.seenConcepts.includes(m.id)) {
        this.openConceptModal(m);
      }
    }
    syncSlidersToSelectedCluster() {
      const c = this.clusters[this.selectedClusterIndex];
      if (!c) return;
      this.massSliderLabel.textContent = this.clusters.length > 1 ? `${c.label} Mass` : "Cluster Mass";
      this.sliderMass.value = c.mass.toFixed(2);
      const solarMasses = (c.mass * 2.2).toFixed(1);
      this.massSliderVal.textContent = `${solarMasses} \xD7 10\xB9\u2074 M\u2609`;
      this.sliderEllipticity.value = c.ellipticity.toFixed(2);
      this.ellipticitySliderVal.textContent = c.ellipticity < 0.08 ? "Symmetric" : c.ellipticity < 0.22 ? "Slightly Oval" : "Quadrupole";
    }
    startGame(missionIdx) {
      void this.audio.unlockAndStart();
      this.audio.playUiClick();
      this.screen = "playing";
      this.titleOverlay.classList.add("hidden");
      this.hudRoot.classList.remove("hidden");
      const targetIdx = missionIdx !== void 0 ? missionIdx : this.progress.currentMissionIndex;
      this.loadMission(targetIdx, targetIdx > 0);
      this.syncMuteButton();
    }
    openConceptModal(mission) {
      this.activeModal = "concept";
      this.hudRoot.classList.add("hidden");
      this.conceptEyebrow.textContent = mission.concept.eyebrow;
      this.conceptTitle.textContent = mission.concept.title;
      this.conceptBody.textContent = mission.concept.explanation;
      this.conceptVocabList.innerHTML = mission.concept.vocab.map(
        (v) => `<div class="vocab-item"><span class="vocab-term">${v.term}:</span> ${v.definition}</div>`
      ).join("");
      this.conceptModal.classList.remove("hidden");
      if (!this.progress.seenConcepts.includes(mission.id)) {
        this.progress.seenConcepts.push(mission.id);
        void saveObservatoryProgress(this.progress);
      }
    }
    openDiscoveryModal() {
      const m = this.currentMission;
      this.activeModal = "discovery";
      this.hudRoot.classList.add("hidden");
      const isLast = this.missionIndex >= MISSIONS.length - 1;
      const allDone = this.progress.completedIds.length >= MISSIONS.length;
      this.discoveryEyebrow.textContent = allDone && isLast ? "Deep-Field Survey Complete!" : `Journal Entry Unlocked \u2022 ${m.journal.realWorldTarget}`;
      this.discoveryTitle.textContent = `${m.title} Captured`;
      this.discoveryMag.textContent = formatMagnification(this.metrics.magnification);
      this.discoveryDist.textContent = m.distanceLabel;
      this.discoverySummary.textContent = m.journal.summary;
      this.discoveryFact.innerHTML = `<strong>${m.journal.realWorldTarget} (${m.journal.distanceLabel}):</strong> ${m.journal.telescopeFact.replace(/^Real Telescope Fact:\s*/i, "")}`;
      this.btnDiscoveryNext.textContent = isLast ? "Replay Survey 1" : `Next: ${MISSIONS[this.missionIndex + 1].shortTitle}`;
      this.discoveryModal.classList.remove("hidden");
    }
    openJournalModal() {
      this.activeModal = "journal";
      this.hudRoot.classList.add("hidden");
      this.journalList.innerHTML = MISSIONS.map((m) => {
        const unlocked = this.progress.completedIds.includes(m.id);
        const bestMag = this.progress.bestMagnifications[m.id];
        const magBadge = bestMag ? `<span style="font-family:SpaceMono,monospace;color:var(--cyan-bright);font-size:12px;">Best: ${formatMagnification(bestMag)}</span>` : `<span style="font-size:12px;color:var(--text-dim);">Unobserved</span>`;
        return `
        <div class="journal-entry ${unlocked ? "" : "locked"}">
          <div class="journal-entry-head">
            <span class="journal-entry-tag">Survey ${m.index + 1} \u2022 ${m.distanceLabel}</span>
            ${magBadge}
          </div>
          <div class="journal-entry-title">${unlocked ? m.journal.realWorldTarget : m.title}</div>
          <div class="journal-entry-desc">
            ${unlocked ? m.journal.telescopeFact : "Align a galaxy cluster on this target to unlock real-world space telescope notes."}
          </div>
          <div class="journal-entry-actions">
            <span style="font-size:12px;color:${unlocked ? "var(--success)" : "var(--text-dim)"};">
              ${unlocked ? "\u2713 Logged in Archive" : "Pending Observation"}
            </span>
            <button class="obs-btn" data-jump-mission="${m.index}" style="min-height:36px;padding:6px 12px;font-size:12px;">
              ${unlocked ? "Re-Observe" : "Observe"}
            </button>
          </div>
        </div>
      `;
      }).join("");
      this.journalList.querySelectorAll("[data-jump-mission]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.jumpMission || "0");
          this.audio.playUiClick();
          this.closeModals();
          this.loadMission(idx, true);
        });
      });
      this.journalModal.classList.remove("hidden");
    }
    closeModals() {
      this.activeModal = null;
      this.conceptModal.classList.add("hidden");
      this.discoveryModal.classList.add("hidden");
      this.journalModal.classList.add("hidden");
      if (this.screen === "playing") {
        this.hudRoot.classList.remove("hidden");
      }
    }
    updateJournalCounter() {
      this.hudJournalCount.textContent = `${this.progress.completedIds.length}/${MISSIONS.length}`;
    }
    syncMuteButton() {
      const muted = this.audio.isMuted();
      this.muteLabel.textContent = muted ? "Muted" : "SFX On";
      this.btnMute.classList.toggle("active", !muted);
    }
    bindEvents() {
      window.addEventListener("resize", () => this.handleResize());
      this.btnStartSurvey.addEventListener("click", () => this.startGame(0));
      this.btnTitleJournal.addEventListener(
        "click",
        () => this.startGame(this.progress.currentMissionIndex)
      );
      this.btnConceptClose.addEventListener("click", () => {
        this.audio.playUiClick();
        this.closeModals();
      });
      this.btnDiscoveryJournal.addEventListener("click", () => {
        this.audio.playUiClick();
        this.closeModals();
        this.openJournalModal();
      });
      this.btnDiscoveryNext.addEventListener("click", () => {
        this.audio.playUiClick();
        this.closeModals();
        const nextIdx = (this.missionIndex + 1) % MISSIONS.length;
        this.progress.currentMissionIndex = nextIdx;
        void saveObservatoryProgress(this.progress);
        this.loadMission(nextIdx, true);
      });
      this.btnJournal.addEventListener("click", () => {
        this.audio.playUiClick();
        if (this.activeModal === "journal") {
          this.closeModals();
        } else {
          this.closeModals();
          this.openJournalModal();
        }
      });
      this.btnJournalClose.addEventListener("click", () => {
        this.audio.playUiClick();
        this.closeModals();
      });
      this.btnMute.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        this.audio.toggleMute();
        this.syncMuteButton();
      });
      this.sliderMass.addEventListener("input", () => {
        const c = this.clusters[this.selectedClusterIndex];
        if (!c) return;
        c.mass = parseFloat(this.sliderMass.value);
        this.syncSlidersToSelectedCluster();
      });
      this.sliderEllipticity.addEventListener("input", () => {
        const c = this.clusters[this.selectedClusterIndex];
        if (!c) return;
        c.ellipticity = parseFloat(this.sliderEllipticity.value);
        this.syncSlidersToSelectedCluster();
      });
      this.btnGridToggle.addEventListener("click", () => {
        this.audio.playUiClick();
        this.showGrid = !this.showGrid;
        this.btnGridToggle.classList.toggle("active", this.showGrid);
      });
      this.btnCausticToggle.addEventListener("click", () => {
        this.audio.playUiClick();
        this.showCriticalCurve = !this.showCriticalCurve;
        this.btnCausticToggle.classList.toggle("active", this.showCriticalCurve);
      });
      this.btnResetCluster.addEventListener("click", () => {
        this.audio.playUiClick();
        this.loadMission(this.missionIndex, false);
      });
      this.overlayCanvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing" || this.activeModal) return;
        void this.audio.unlockAndStart();
        const rect = this.overlayCanvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const norm = this.overlayRenderer.screenToNorm(sx, sy);
        let bestIdx = 0;
        let bestDist = Infinity;
        for (let i = 0; i < this.clusters.length; i++) {
          const d = Math.hypot(norm.x - this.clusters[i].x, norm.y - this.clusters[i].y);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
          }
        }
        this.selectedClusterIndex = bestIdx;
        this.syncSlidersToSelectedCluster();
        if (bestDist < 0.36 || this.clusters.length === 1) {
          this.draggingClusterIdx = bestIdx;
          if (bestDist < 0.24) {
            this.dragOffsetX = this.clusters[bestIdx].x - norm.x;
            this.dragOffsetY = this.clusters[bestIdx].y - norm.y;
          } else {
            this.dragOffsetX = 0;
            this.dragOffsetY = 0;
            this.moveClusterTo(bestIdx, norm.x, norm.y);
          }
          this.overlayCanvas.classList.add("dragging");
          try {
            this.overlayCanvas.setPointerCapture(e.pointerId);
          } catch {
          }
        }
      });
      this.overlayCanvas.addEventListener("pointermove", (e) => {
        if (this.draggingClusterIdx === null) return;
        const rect = this.overlayCanvas.getBoundingClientRect();
        const norm = this.overlayRenderer.screenToNorm(
          e.clientX - rect.left,
          e.clientY - rect.top
        );
        this.moveClusterTo(
          this.draggingClusterIdx,
          norm.x + this.dragOffsetX,
          norm.y + this.dragOffsetY
        );
      });
      const endDrag = (e) => {
        if (this.draggingClusterIdx === null) return;
        this.draggingClusterIdx = null;
        this.overlayCanvas.classList.remove("dragging");
        try {
          this.overlayCanvas.releasePointerCapture(e.pointerId);
        } catch {
        }
      };
      this.overlayCanvas.addEventListener("pointerup", endDrag);
      this.overlayCanvas.addEventListener("pointercancel", endDrag);
      this.overlayCanvas.addEventListener(
        "wheel",
        (e) => {
          if (this.screen !== "playing" || this.activeModal) return;
          e.preventDefault();
          const c = this.clusters[this.selectedClusterIndex];
          if (!c) return;
          const delta = -Math.sign(e.deltaY) * 0.04;
          c.mass = Math.max(0.25, Math.min(1.25, c.mass + delta));
          this.syncSlidersToSelectedCluster();
        },
        { passive: false }
      );
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startGame(0);
          return;
        }
        if (e.key === "Escape" && this.activeModal) {
          this.closeModals();
          return;
        }
        this.keys.add(e.key.toLowerCase());
      });
      window.addEventListener("keyup", (e) => {
        this.keys.delete(e.key.toLowerCase());
      });
    }
    moveClusterTo(idx, nx, ny) {
      const c = this.clusters[idx];
      if (!c) return;
      c.x = Math.max(-0.95, Math.min(0.95, nx));
      c.y = Math.max(-0.78, Math.min(0.78, ny));
    }
    handleResize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.glRenderer.resize(w, h, Math.min(dpr, 1.5));
      this.overlayRenderer.resize(w, h, dpr);
    }
    step(dt) {
      const clampedDt = Math.min(0.05, Math.max(0, dt));
      this.time += clampedDt;
      if (this.flashIntensity > 0) {
        this.flashIntensity = Math.max(0, this.flashIntensity - clampedDt * 1.4);
      }
      if (this.screen === "title") {
        const c = this.clusters[0];
        if (c) {
          c.x = -0.58 + Math.cos(this.time * 0.35) * 0.12;
          c.y = -0.18 + Math.sin(this.time * 0.48) * 0.1;
          c.mass = 0.95 + Math.sin(this.time * 0.6) * 0.1;
        }
        this.metrics.focus = 0.88;
        this.overlayRenderer.updateParticles(clampedDt);
        return;
      }
      if (this.activeModal) {
        this.overlayRenderer.updateParticles(clampedDt);
        return;
      }
      const activeCluster = this.clusters[this.selectedClusterIndex];
      if (activeCluster) {
        const moveSpeed = 0.42 * clampedDt;
        if (this.keys.has("arrowleft") || this.keys.has("a")) {
          this.moveClusterTo(this.selectedClusterIndex, activeCluster.x - moveSpeed, activeCluster.y);
        }
        if (this.keys.has("arrowright") || this.keys.has("d")) {
          this.moveClusterTo(this.selectedClusterIndex, activeCluster.x + moveSpeed, activeCluster.y);
        }
        if (this.keys.has("arrowup") || this.keys.has("w")) {
          this.moveClusterTo(this.selectedClusterIndex, activeCluster.x, activeCluster.y - moveSpeed);
        }
        if (this.keys.has("arrowdown") || this.keys.has("s")) {
          this.moveClusterTo(this.selectedClusterIndex, activeCluster.x, activeCluster.y + moveSpeed);
        }
        if (this.keys.has("e") || this.keys.has("=")) {
          activeCluster.mass = Math.min(1.25, activeCluster.mass + 0.45 * clampedDt);
          this.syncSlidersToSelectedCluster();
        }
        if (this.keys.has("q") || this.keys.has("-")) {
          activeCluster.mass = Math.max(0.25, activeCluster.mass - 0.45 * clampedDt);
          this.syncSlidersToSelectedCluster();
        }
      }
      const m = this.currentMission;
      this.metrics = evaluateObservatoryMetrics(
        m,
        this.clusters,
        this.metrics.lockProgress,
        clampedDt
      );
      if (m.isTutorial) {
        const c = this.clusters[0];
        const dist = Math.hypot(c.x - m.source.x, c.y - m.source.y);
        if (this.tutorialStep === 0 && dist < 0.25) {
          this.tutorialStep = 1;
          if (!this.progress.seenConcepts.includes(m.id)) {
            this.draggingClusterIdx = null;
            this.overlayCanvas.classList.remove("dragging");
            this.openConceptModal(m);
          }
        } else if (this.tutorialStep === 1 && c.mass >= 0.68) {
          this.tutorialStep = 2;
        }
      }
      this.audio.updateFocusHarmony(this.metrics.focus);
      if (this.metrics.isLocked && !this.missionCapturedThisRun) {
        this.missionCapturedThisRun = true;
        this.flashIntensity = 1;
        this.audio.playRefractionChime();
        if (navigator.vibrate) {
          try {
            navigator.vibrate(20);
          } catch {
          }
        }
        const c = this.clusters[0];
        this.overlayRenderer.spawnRefractionBurst(
          c.x,
          c.y,
          massToEinsteinRadius(c.mass)
        );
        if (!this.progress.completedIds.includes(m.id)) {
          this.progress.completedIds.push(m.id);
        }
        const prevBest = this.progress.bestMagnifications[m.id] || 0;
        this.progress.bestMagnifications[m.id] = Math.max(
          prevBest,
          Math.round(this.metrics.magnification * 10) / 10
        );
        this.updateJournalCounter();
        void saveObservatoryProgress(this.progress);
        window.setTimeout(() => {
          if (this.screen === "playing" && this.missionCapturedThisRun && !this.activeModal) {
            this.openDiscoveryModal();
          }
        }, 550);
      }
      this.overlayRenderer.updateParticles(clampedDt);
      this.updateHud();
    }
    updateHud() {
      const focusPct = Math.round(this.metrics.focus * 100);
      this.hudMagValue.textContent = formatMagnification(this.metrics.magnification);
      this.hudMagValue.classList.toggle("locked", this.metrics.focus >= 0.9);
      this.hudFocusPct.textContent = `${focusPct}%`;
      this.hudFocusFill.style.width = `${focusPct}%`;
      const m = this.currentMission;
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      const dragWord = isCoarse ? "Drag" : "Drag";
      if (this.metrics.focus >= 0.9) {
        this.hudHintPill.className = "hint-pill locked";
        this.hudHintPill.textContent = "\u2605 Cosmic Focus Locked! Capturing deep-field observation...";
      } else if (m.isTutorial) {
        this.hudHintPill.className = "hint-pill tutorial";
        if (this.tutorialStep === 0) {
          this.hudHintPill.textContent = `Tutorial Step 1/3: ${dragWord} the glowing golden galaxy cluster closer to the faint cyan galaxy \u2014 watch the spacetime grid curve!`;
        } else if (this.tutorialStep === 1) {
          this.hudHintPill.textContent = 'Tutorial Step 2/3: Slide "Cluster Mass" higher at the bottom to bend more starlight into a bright cyan arc!';
        } else {
          this.hudHintPill.textContent = "Tutorial Step 3/3: Fine-tune the cluster just off-center until Focus reaches 90%+!";
        }
      } else {
        this.hudHintPill.className = "hint-pill";
        this.hudHintPill.textContent = this.metrics.hint;
      }
    }
    render() {
      const m = this.currentMission;
      this.glRenderer.render(
        this.time,
        this.clusters,
        m.source,
        this.metrics.focus,
        this.flashIntensity
      );
      this.overlayRenderer.render({
        time: this.time,
        mission: m,
        clusters: this.clusters,
        selectedIndex: this.selectedClusterIndex,
        focus: this.metrics.focus,
        lockProgress: this.metrics.lockProgress,
        showGrid: this.showGrid,
        showCriticalCurve: this.showCriticalCurve,
        isTitle: this.screen === "title"
      });
    }
    loop = (now) => {
      const dt = (now - this.lastRafMs) / 1e3;
      this.lastRafMs = now;
      if (!this.paused) {
        this.step(dt);
      }
      this.render();
      requestAnimationFrame(this.loop);
    };
    /**
     * Helper for deterministic playtesting & accessibility: places clusters cleanly
     * into the target alignment zone for the current mission.
     */
    snapToFocus() {
      const m = this.currentMission;
      const t = m.target;
      if (t.twinMode && this.clusters.length >= 2) {
        this.clusters[0].x = m.source.x - 0.17;
        this.clusters[0].y = m.source.y;
        this.clusters[0].mass = (t.idealMassMin + t.idealMassMax) * 0.5;
        this.clusters[1].x = m.source.x + 0.17;
        this.clusters[1].y = m.source.y;
        this.clusters[1].mass = (t.idealMassMin + t.idealMassMax) * 0.5;
      } else if (this.clusters.length > 0) {
        const c = this.clusters[0];
        c.mass = (t.idealMassMin + t.idealMassMax) * 0.5;
        if (t.criticalCurveMode) {
          const thetaE = massToEinsteinRadius(c.mass);
          c.x = m.source.x - thetaE;
          c.y = m.source.y;
        } else {
          const offset = (t.idealOffsetMin + t.idealOffsetMax) * 0.5;
          c.x = m.source.x - offset;
          c.y = m.source.y;
        }
        if (t.idealEllipticityMin !== void 0 && t.idealEllipticityMax !== void 0) {
          c.ellipticity = (t.idealEllipticityMin + t.idealEllipticityMax) * 0.5;
        }
      }
      this.syncSlidersToSelectedCluster();
    }
    exposeGameHandle() {
      const self = this;
      window.game = {
        get state() {
          const c = self.clusters[0] ?? { x: 0, y: 0, mass: 0 };
          return {
            screen: self.screen,
            score: self.progress.completedIds.length * 100 + Math.round(self.metrics.focus * 100),
            lives: 3,
            missionIndex: self.missionIndex,
            missionId: self.currentMission.id,
            focus: Math.round(self.metrics.focus * 1e3) / 1e3,
            magnification: Math.round(self.metrics.magnification * 10) / 10,
            completedCount: self.progress.completedIds.length,
            tutorialStep: self.tutorialStep,
            modalOpen: self.activeModal,
            player: {
              x: Math.round(c.x * 1e3) / 1e3,
              y: Math.round(c.y * 1e3) / 1e3,
              mass: Math.round(c.mass * 100) / 100
            }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / 0.016));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.step(dt);
          }
          self.render();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        selectMission(index) {
          self.closeModals();
          self.loadMission(index, false);
          self.render();
        },
        snapToFocus() {
          self.snapToFocus();
          self.step(0.016);
          self.render();
        }
      };
    }
  };
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    new CosmicLensObservatory();
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vc3JjL2RhdGEvbWlzc2lvbnMudHMiLCAiLi4vc3JjL29wdGljcy9sZW5zaW5nTWF0aC50cyIsICIuLi9zcmMvcmVuZGVyL3dlYmdsTGVuc1JlbmRlcmVyLnRzIiwgIi4uL3NyYy9yZW5kZXIvb3ZlcmxheVJlbmRlcmVyLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vb2JzZXJ2YXRvcnlBdWRpby50cyIsICIuLi9zcmMvc3RvcmFnZS9wcm9ncmVzc1N0b3JlLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJpbXBvcnQgdHlwZSB7IE1pc3Npb25Db25maWcgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBNSVNTSU9OUzogTWlzc2lvbkNvbmZpZ1tdID0gW1xuICB7XG4gICAgaWQ6ICdhcmMtdHV0b3JpYWwnLFxuICAgIGluZGV4OiAwLFxuICAgIHRpdGxlOiAnR2lhbnQgR3Jhdml0YXRpb25hbCBBcmNzJyxcbiAgICBzaG9ydFRpdGxlOiAnR3Jhdml0YXRpb25hbCBBcmNzJyxcbiAgICBwaGVub21lbm9uOiAnYXJjJyxcbiAgICBkaXN0YW5jZUxhYmVsOiAnNC42QiBMWScsXG4gICAgb2JqZWN0aXZlOiAnRHJhZyB0aGUgZ29sZGVuIGdhbGF4eSBjbHVzdGVyIG5lYXIgdGhlIGRpc3RhbnQgY3lhbiBnYWxheHkgYW5kIHJhaXNlIGl0cyBtYXNzIHRvIHN0cmV0Y2ggc3RhcmxpZ2h0IGludG8gYSBnbG93aW5nIGFyYy4nLFxuICAgIGlzVHV0b3JpYWw6IHRydWUsXG4gICAgc291cmNlOiB7XG4gICAgICB4OiAwLjAyLFxuICAgICAgeTogLTAuMDIsXG4gICAgICByYWRpdXM6IDAuMDQyLFxuICAgICAgY29sb3I6IFswLjM2LCAwLjkyLCAxLjBdLFxuICAgICAga2luZDogJ2dhbGF4eScsXG4gICAgfSxcbiAgICBpbml0aWFsQ2x1c3RlcnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjbHVzdGVyLTEnLFxuICAgICAgICBsYWJlbDogJ0NsdXN0ZXIgQScsXG4gICAgICAgIHg6IC0wLjQ0LFxuICAgICAgICB5OiAwLjIyLFxuICAgICAgICBtYXNzOiAwLjM2LFxuICAgICAgICBlbGxpcHRpY2l0eTogMC4wNCxcbiAgICAgICAgYW5nbGU6IDAuMyxcbiAgICAgICAgc3ByaXRlOiAnZ29sZGVuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICB0YXJnZXQ6IHtcbiAgICAgIGlkZWFsT2Zmc2V0TWluOiAwLjA1NSxcbiAgICAgIGlkZWFsT2Zmc2V0TWF4OiAwLjE0NSxcbiAgICAgIGlkZWFsTWFzc01pbjogMC43MixcbiAgICAgIGlkZWFsTWFzc01heDogMS4wOCxcbiAgICAgIG1heE1hZ25pZmljYXRpb246IDI4LFxuICAgIH0sXG4gICAgY29uY2VwdDoge1xuICAgICAgZXllYnJvdzogJ0NvbmNlcHQgMSBcdTIwMjIgU3BhY2V0aW1lICYgR3Jhdml0eScsXG4gICAgICB0aXRsZTogJ0hvdyBHYWxheHkgQ2x1c3RlcnMgQmVuZCBTdGFybGlnaHQnLFxuICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICdBIGdpYW50IGNsdXN0ZXIgb2YgdGhvdXNhbmRzIG9mIGdhbGF4aWVzIGlzIHNvIGhlYXZ5IHRoYXQgaXQgYmVuZHMgdGhlIGludmlzaWJsZSBmYWJyaWMgb2Ygc3BhY2V0aW1lIGFyb3VuZCBpdFx1MjAxNGp1c3QgbGlrZSBhIGJvd2xpbmcgYmFsbCBwcmVzc2luZyBkb3duIG9uIGEgc3RyZXRjaGVkIHRyYW1wb2xpbmUuIFdoZW4gc3RhcmxpZ2h0IGZyb20gYSBmYXJhd2F5IGdhbGF4eSB0cmF2ZWxzIHBhc3QgdGhlIGNsdXN0ZXIsIGl0cyBwYXRoIGN1cnZlcywgbWFnbmlmeWluZyBhbmQgc3RyZXRjaGluZyB0aGUgZ2FsYXh5IGludG8gYnJpZ2h0IGdsb3dpbmcgYXJjcyEnLFxuICAgICAgdm9jYWI6IFtcbiAgICAgICAge1xuICAgICAgICAgIHRlcm06ICdTcGFjZXRpbWUnLFxuICAgICAgICAgIGRlZmluaXRpb246ICdUaGUgY29ubmVjdGVkIGZhYnJpYyBvZiBzcGFjZSBhbmQgdGltZSB0aGF0IGhlYXZ5IG9iamVjdHMgYmVuZCBhbmQgY3VydmUuJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIHRlcm06ICdHcmF2aXRhdGlvbmFsIExlbnNpbmcnLFxuICAgICAgICAgIGRlZmluaXRpb246ICdXaGVuIGEgbWFzc2l2ZSBjbHVzdGVyIGJlbmRzIGFuZCBtYWduaWZpZXMgbGlnaHQgZnJvbSBiZWhpbmQgaXQsIGFjdGluZyBsaWtlIGEgbmF0dXJhbCBjb3NtaWMgdGVsZXNjb3BlLicsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH0sXG4gICAgam91cm5hbDoge1xuICAgICAgcmVhbFdvcmxkVGFyZ2V0OiAnU01BQ1MgMDcyMyBEZWVwIEZpZWxkJyxcbiAgICAgIGRpc3RhbmNlTGFiZWw6ICc0LjYgQmlsbGlvbiBMaWdodC1ZZWFycycsXG4gICAgICBzdW1tYXJ5OlxuICAgICAgICAnWW91IGFsaWduZWQgYSBtYXNzaXZlIGZvcmVncm91bmQgY2x1c3RlciBvZmYtY2VudGVyIGZyb20gYSBkaXN0YW50IGdhbGF4eSwgd2FycGluZyBzcGFjZXRpbWUgdG8gc3RyZXRjaCBpdHMgbGlnaHQgaW50byBnaWFudCBjdXJ2ZWQgY3lhbiBhcmNzLicsXG4gICAgICB0ZWxlc2NvcGVGYWN0OlxuICAgICAgICAnUmVhbCBUZWxlc2NvcGUgRmFjdDogSW4gSnVseSAyMDIyLCB0aGUgSmFtZXMgV2ViYiBTcGFjZSBUZWxlc2NvcGUgKEpXU1QpIHJlbGVhc2VkIGl0cyBGaXJzdCBEZWVwIEZpZWxkIGltYWdlIG9mIGdhbGF4eSBjbHVzdGVyIFNNQUNTIDA3MjMuIEl0cyBncmF2aXR5IG1hZ25pZmllZCBmYWludCBnYWxheGllcyBiZWhpbmQgaXQgaW50byBkb3plbnMgb2YgZ2xvd2luZyBjdXJ2ZWQgYXJjc1x1MjAxNHNvbWUgZnJvbSBvdmVyIDEzIGJpbGxpb24geWVhcnMgYWdvIScsXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZWluc3RlaW4tcmluZycsXG4gICAgaW5kZXg6IDEsXG4gICAgdGl0bGU6ICdUaGUgRWluc3RlaW4gUmluZycsXG4gICAgc2hvcnRUaXRsZTogJ0VpbnN0ZWluIFJpbmcnLFxuICAgIHBoZW5vbWVub246ICdyaW5nJyxcbiAgICBkaXN0YW5jZUxhYmVsOiAnMTEuN0IgTFknLFxuICAgIG9iamVjdGl2ZTogJ0NlbnRlciB0aGUgc3ltbWV0cmljIGdvbGRlbiBjbHVzdGVyIGRpcmVjdGx5IG92ZXIgdGhlIGRpc3RhbnQgYmx1ZSBnYWxheHkgdG8gd3JhcCBpdHMgbGlnaHQgaW50byBhIGNvbXBsZXRlIDM2MFx1MDBCMCBFaW5zdGVpbiBSaW5nLicsXG4gICAgc291cmNlOiB7XG4gICAgICB4OiAtMC4wMixcbiAgICAgIHk6IDAuMDIsXG4gICAgICByYWRpdXM6IDAuMDM2LFxuICAgICAgY29sb3I6IFswLjMyLCAwLjksIDEuMF0sXG4gICAgICBraW5kOiAnZ2FsYXh5JyxcbiAgICB9LFxuICAgIGluaXRpYWxDbHVzdGVyczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2NsdXN0ZXItMScsXG4gICAgICAgIGxhYmVsOiAnQ2x1c3RlciBBJyxcbiAgICAgICAgeDogMC40NCxcbiAgICAgICAgeTogLTAuMjIsXG4gICAgICAgIG1hc3M6IDAuNDgsXG4gICAgICAgIGVsbGlwdGljaXR5OiAwLjAsXG4gICAgICAgIGFuZ2xlOiAwLjAsXG4gICAgICAgIHNwcml0ZTogJ2dvbGRlbicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgdGFyZ2V0OiB7XG4gICAgICBpZGVhbE9mZnNldE1pbjogMC4wLFxuICAgICAgaWRlYWxPZmZzZXRNYXg6IDAuMDMyLFxuICAgICAgaWRlYWxNYXNzTWluOiAwLjc4LFxuICAgICAgaWRlYWxNYXNzTWF4OiAxLjA4LFxuICAgICAgbWF4TWFnbmlmaWNhdGlvbjogNDUsXG4gICAgfSxcbiAgICBjb25jZXB0OiB7XG4gICAgICBleWVicm93OiAnQ29uY2VwdCAyIFx1MjAyMiBQZXJmZWN0IFN5bW1ldHJ5JyxcbiAgICAgIHRpdGxlOiAnRm9ybWluZyBhbiBFaW5zdGVpbiBSaW5nJyxcbiAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAnV2hlbiBhIHJvdW5kIGdhbGF4eSBjbHVzdGVyIGxpbmVzIHVwIHN0cmFpZ2h0IGluIGZyb250IG9mIGEgZGlzdGFudCBnYWxheHlcdTIwMTRsaWtlIGxvb2tpbmcgZGVhZC1jZW50ZXIgdGhyb3VnaCBhIG1hZ25pZnlpbmcgbGVuc1x1MjAxNHN0YXJsaWdodCBiZW5kcyBlcXVhbGx5IGFyb3VuZCBldmVyeSBzaWRlIG9mIHRoZSBjbHVzdGVyLiBJbnN0ZWFkIG9mIGEgc2luZ2xlIGFyYywgdGhlIGRpc3RhbnQgZ2FsYXh5IHdyYXBzIGFsbCB0aGUgd2F5IGFyb3VuZCBpbnRvIGEgZ2xvd2luZyBjaXJjbGUgY2FsbGVkIGFuIEVpbnN0ZWluIFJpbmchJyxcbiAgICAgIHZvY2FiOiBbXG4gICAgICAgIHtcbiAgICAgICAgICB0ZXJtOiAnRWluc3RlaW4gUmluZycsXG4gICAgICAgICAgZGVmaW5pdGlvbjogJ0EgY29tcGxldGUgcmluZyBvZiBsZW5zZWQgc3RhcmxpZ2h0IGZvcm1lZCB3aGVuIGEgZGlzdGFudCBzb3VyY2UsIGEgbWFzc2l2ZSBsZW5zLCBhbmQgb3VyIHRlbGVzY29wZSBsaW5lIHVwIHBlcmZlY3RseS4nLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgdGVybTogJ0VpbnN0ZWluIFJhZGl1cycsXG4gICAgICAgICAgZGVmaW5pdGlvbjogJ1RoZSBzaXplIG9mIHRoZSBnbG93aW5nIHJpbmcsIHdoaWNoIGdyb3dzIGxhcmdlciBhcyB0aGUgZm9yZWdyb3VuZCBnYWxheHkgY2x1c3RlciBnZXRzIGhlYXZpZXIuJyxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgICBqb3VybmFsOiB7XG4gICAgICByZWFsV29ybGRUYXJnZXQ6ICdHYWxhY3RpYyBSaW5nIFNEUC44MScsXG4gICAgICBkaXN0YW5jZUxhYmVsOiAnMTEuNyBCaWxsaW9uIExpZ2h0LVllYXJzJyxcbiAgICAgIHN1bW1hcnk6XG4gICAgICAgICdCeSBjZW50ZXJpbmcgYSBzeW1tZXRyaWMgY2x1c3RlciBkaXJlY3RseSBvdmVyIGEgZGlzdGFudCBzdGFyYnVyc3QgZ2FsYXh5LCB5b3UgYmVudCBpdHMgbGlnaHQgZXF1YWxseSBpbiBldmVyeSBkaXJlY3Rpb24gdG8gZm9ybSBhIGdsb3dpbmcgRWluc3RlaW4gUmluZy4nLFxuICAgICAgdGVsZXNjb3BlRmFjdDpcbiAgICAgICAgJ1JlYWwgVGVsZXNjb3BlIEZhY3Q6IEFsYmVydCBFaW5zdGVpbiBwcmVkaWN0ZWQgdGhlc2UgcmluZ3MgaW4gMTkzNiwgYnV0IGhlIHRob3VnaHQgdGhleSB3b3VsZCBiZSB0b28gdGlueSBmb3IgdGVsZXNjb3BlcyB0byBldmVyIHNlZS4gVG9kYXksIEh1YmJsZSwgQUxNQSwgYW5kIEpXU1QgaGF2ZSBwaG90b2dyYXBoZWQgZG96ZW5zIG9mIGNyaXNwIEVpbnN0ZWluIFJpbmdzIGFjcm9zcyB0aGUgY29zbW9zIScsXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZWluc3RlaW4tY3Jvc3MnLFxuICAgIGluZGV4OiAyLFxuICAgIHRpdGxlOiAnVGhlIEVpbnN0ZWluIENyb3NzJyxcbiAgICBzaG9ydFRpdGxlOiAnRWluc3RlaW4gQ3Jvc3MnLFxuICAgIHBoZW5vbWVub246ICdjcm9zcycsXG4gICAgZGlzdGFuY2VMYWJlbDogJzguMEIgTFknLFxuICAgIG9iamVjdGl2ZTogJ0NlbnRlciB0aGUgZWxsaXB0aWNhbCBjbHVzdGVyIG92ZXIgdGhlIGRpc3RhbnQgcXVhc2FyIGFuZCBhZGp1c3QgQ2x1c3RlciBTaGFwZSB0byBzcGxpdCBvbmUgYnJpZ2h0IHBvaW50IGludG8gNCBjcm9zcyBpbWFnZXMuJyxcbiAgICB1bmxvY2tFbGxpcHRpY2l0eTogdHJ1ZSxcbiAgICBzb3VyY2U6IHtcbiAgICAgIHg6IDAuMDEsXG4gICAgICB5OiAtMC4wMSxcbiAgICAgIHJhZGl1czogMC4wMjIsXG4gICAgICBjb2xvcjogWzAuNTUsIDAuOTYsIDEuMF0sXG4gICAgICBraW5kOiAncXVhc2FyJyxcbiAgICB9LFxuICAgIGluaXRpYWxDbHVzdGVyczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2NsdXN0ZXItMScsXG4gICAgICAgIGxhYmVsOiAnUXVhZHJ1cG9sZSBDbHVzdGVyJyxcbiAgICAgICAgeDogLTAuNDIsXG4gICAgICAgIHk6IC0wLjIyLFxuICAgICAgICBtYXNzOiAwLjU1LFxuICAgICAgICBlbGxpcHRpY2l0eTogMC4wNSxcbiAgICAgICAgYW5nbGU6IDAuMTgsXG4gICAgICAgIHNwcml0ZTogJ2VsbGlwdGljYWwnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHRhcmdldDoge1xuICAgICAgaWRlYWxPZmZzZXRNaW46IDAuMCxcbiAgICAgIGlkZWFsT2Zmc2V0TWF4OiAwLjAzNixcbiAgICAgIGlkZWFsTWFzc01pbjogMC43NixcbiAgICAgIGlkZWFsTWFzc01heDogMS4wOCxcbiAgICAgIGlkZWFsRWxsaXB0aWNpdHlNaW46IDAuMjQsXG4gICAgICBpZGVhbEVsbGlwdGljaXR5TWF4OiAwLjQyLFxuICAgICAgbWF4TWFnbmlmaWNhdGlvbjogODAsXG4gICAgfSxcbiAgICBjb25jZXB0OiB7XG4gICAgICBleWVicm93OiAnQ29uY2VwdCAzIFx1MjAyMiBRdWFkcnVwb2xlIE9wdGljcycsXG4gICAgICB0aXRsZTogJ1NwbGl0dGluZyBPbmUgUXVhc2FyIEludG8gRm91cicsXG4gICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgJ01vc3QgcmVhbCBnYWxheHkgY2x1c3RlcnMgYXJlIHNsaWdodGx5IG92YWwgcmF0aGVyIHRoYW4gcGVyZmVjdGx5IHJvdW5kLiBXaGVuIGFuIG92YWwgZ3Jhdml0eSB3ZWxsIGxpbmVzIHVwIHdpdGggYSB0aW55LCBzdXBlci1icmlnaHQgcXVhc2FyLCB0aGUgd2FycGVkIHNwYWNldGltZSBvcGVucyBmb3VyIHNlcGFyYXRlIGxpZ2h0IHBhdGh3YXlzIGFyb3VuZCB0aGUgY2x1c3Rlclx1MjAxNHNwbGl0dGluZyBvbmUgc2luZ2xlIHF1YXNhciBpbnRvIGEgZGF6emxpbmcgNC1wb2ludCBFaW5zdGVpbiBDcm9zcyEnLFxuICAgICAgdm9jYWI6IFtcbiAgICAgICAge1xuICAgICAgICAgIHRlcm06ICdRdWFzYXInLFxuICAgICAgICAgIGRlZmluaXRpb246ICdBbiBleHRyYW9yZGluYXJpbHkgYnJpZ2h0IGJlYWNvbiBhdCB0aGUgaGVhcnQgb2YgYSBkaXN0YW50IGdhbGF4eSwgcG93ZXJlZCBieSBhIHN1cGVybWFzc2l2ZSBibGFjayBob2xlLicsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICB0ZXJtOiAnRWluc3RlaW4gQ3Jvc3MnLFxuICAgICAgICAgIGRlZmluaXRpb246ICdGb3VyIGRpc3RpbmN0IGxlbnNlZCBpbWFnZXMgb2YgdGhlIGV4YWN0IHNhbWUgZGlzdGFudCBxdWFzYXIgYXJyYW5nZWQgYXJvdW5kIGFuIG92YWwgZm9yZWdyb3VuZCBsZW5zLicsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH0sXG4gICAgam91cm5hbDoge1xuICAgICAgcmVhbFdvcmxkVGFyZ2V0OiBcIkh1Y2hyYSdzIExlbnMgKFEyMjM3KzAzMDUpXCIsXG4gICAgICBkaXN0YW5jZUxhYmVsOiAnOC4wIEJpbGxpb24gTGlnaHQtWWVhcnMnLFxuICAgICAgc3VtbWFyeTpcbiAgICAgICAgJ1lvdSB0dW5lZCBhbiBvdmFsIHF1YWRydXBvbGUgZ2FsYXh5IGNsdXN0ZXIgcmlnaHQgb3ZlciBhIGNvbXBhY3QgcXVhc2FyLCBzcGxpdHRpbmcgYSBzaW5nbGUgcG9pbnQgb2YgbGlnaHQgaW50byBmb3VyIHNwYXJrbGluZyBtaXJyb3IgaW1hZ2VzLicsXG4gICAgICB0ZWxlc2NvcGVGYWN0OlxuICAgICAgICBcIlJlYWwgVGVsZXNjb3BlIEZhY3Q6IERpc2NvdmVyZWQgaW4gMTk4NSwgSHVjaHJhJ3MgTGVucyAoUTIyMzcrMDMwNSkgaXMgdGhlIG1vc3QgZmFtb3VzIEVpbnN0ZWluIENyb3NzLiBBbGwgZm91ciBnbG93aW5nIGJsdWUgZG90cyBhcmUgYWN0dWFsbHkgdGhlIGV4YWN0IHNhbWUgcXVhc2FyIDggYmlsbGlvbiBsaWdodC15ZWFycyBhd2F5LCBzZWVuIHRocm91Z2ggdGhlIGNvcmUgb2YgYSBmb3JlZ3JvdW5kIHNwaXJhbCBnYWxheHkhXCIsXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYW5jaWVudC1zdGFyJyxcbiAgICBpbmRleDogMyxcbiAgICB0aXRsZTogJ1RoZSBFYXJsaWVzdCBTdGFyOiBFYXJlbmRlbCcsXG4gICAgc2hvcnRUaXRsZTogJ0FuY2llbnQgU3RhciBFYXJlbmRlbCcsXG4gICAgcGhlbm9tZW5vbjogJ3N0YXInLFxuICAgIGRpc3RhbmNlTGFiZWw6ICcxMi45QiBMWScsXG4gICAgb2JqZWN0aXZlOiAnVXNlIHRoZSBDcml0aWNhbCBDdXJ2ZSB0b29sIHRvIGdyYXplIHRoZSBpbnZpc2libGUgYW5jaWVudCBzdGFyIHdpdGggdGhlIG1hZ25pZmljYXRpb24gYm91bmRhcnlcdTIwMTRib29zdGluZyBpdCBwYXN0IDEsMDAwXHUwMEQ3IScsXG4gICAgdW5sb2NrQ3JpdGljYWxDdXJ2ZTogdHJ1ZSxcbiAgICBzb3VyY2U6IHtcbiAgICAgIHg6IDAuMDYsXG4gICAgICB5OiAwLjAyLFxuICAgICAgcmFkaXVzOiAwLjAxMSxcbiAgICAgIGNvbG9yOiBbMC43MiwgMC45OCwgMS4wXSxcbiAgICAgIGtpbmQ6ICdhbmNpZW50X3N0YXInLFxuICAgIH0sXG4gICAgaW5pdGlhbENsdXN0ZXJzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2x1c3Rlci0xJyxcbiAgICAgICAgbGFiZWw6ICdXSEwwMTM3LTA4JyxcbiAgICAgICAgeDogLTAuNDUsXG4gICAgICAgIHk6IDAuMTYsXG4gICAgICAgIG1hc3M6IDAuNjUsXG4gICAgICAgIGVsbGlwdGljaXR5OiAwLjEyLFxuICAgICAgICBhbmdsZTogLTAuMjUsXG4gICAgICAgIHNwcml0ZTogJ2dvbGRlbicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgdGFyZ2V0OiB7XG4gICAgICBpZGVhbE9mZnNldE1pbjogMC4wLFxuICAgICAgaWRlYWxPZmZzZXRNYXg6IDAuMDI0LCAvLyBkaXN0YW5jZSBmcm9tIGNyaXRpY2FsIGN1cnZlIVxuICAgICAgaWRlYWxNYXNzTWluOiAwLjg0LFxuICAgICAgaWRlYWxNYXNzTWF4OiAxLjE4LFxuICAgICAgY3JpdGljYWxDdXJ2ZU1vZGU6IHRydWUsXG4gICAgICBtYXhNYWduaWZpY2F0aW9uOiAxNDUwLFxuICAgIH0sXG4gICAgY29uY2VwdDoge1xuICAgICAgZXllYnJvdzogJ0NvbmNlcHQgNCBcdTIwMjIgRXh0cmVtZSBNYWduaWZpY2F0aW9uJyxcbiAgICAgIHRpdGxlOiAnRmluZGluZyBhIFNpbmdsZSBTdGFyIDEyLjkgQmlsbGlvbiBMaWdodC1ZZWFycyBBd2F5JyxcbiAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAnQW4gaW5kaXZpZHVhbCBzdGFyIG5lYXJseSAxMyBiaWxsaW9uIGxpZ2h0LXllYXJzIGF3YXkgaXMgbm9ybWFsbHkgZmFyIHRvbyBmYWludCBmb3IgZXZlbiB0aGUgSHViYmxlIG9yIEphbWVzIFdlYmIgdGVsZXNjb3BlcyB0byBzcG90LiBIb3dldmVyLCBhbG9uZyBhIHJhem9yLXRoaW4gYm91bmRhcnkgYXJvdW5kIGEgZ2FsYXh5IGNsdXN0ZXIgY2FsbGVkIHRoZSBDcml0aWNhbCBDdXJ2ZSwgZ3Jhdml0YXRpb25hbCBtYWduaWZpY2F0aW9uIHNreXJvY2tldHMgcGFzdCAxLDAwMFx1MDBEN1x1MjAxNHR1cm5pbmcgYW4gaW52aXNpYmxlIHNwZWNrIGludG8gYSBzcGFya2xpbmcgYmVhY29uIScsXG4gICAgICB2b2NhYjogW1xuICAgICAgICB7XG4gICAgICAgICAgdGVybTogJ0NyaXRpY2FsIEN1cnZlJyxcbiAgICAgICAgICBkZWZpbml0aW9uOiAnVGhlIGdsb3dpbmcgYm91bmRhcnkgYXJvdW5kIGEgZ2FsYXh5IGNsdXN0ZXIgd2hlcmUgZ3Jhdml0YXRpb25hbCBsZW5zaW5nIG1hZ25pZmllcyBiYWNrZ3JvdW5kIHN0YXJsaWdodCB0byBleHRyZW1lIGxldmVscy4nLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgdGVybTogJ0xpZ2h0LVllYXInLFxuICAgICAgICAgIGRlZmluaXRpb246ICdUaGUgZGlzdGFuY2UgbGlnaHQgdHJhdmVscyBpbiBvbmUgRWFydGggeWVhclx1MjAxNG5lYXJseSA5LjUgdHJpbGxpb24ga2lsb21ldGVycyAoNS45IHRyaWxsaW9uIG1pbGVzKS4nLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICAgIGpvdXJuYWw6IHtcbiAgICAgIHJlYWxXb3JsZFRhcmdldDogJ0VhcmVuZGVsIChXSEwwMTM3LUxTKScsXG4gICAgICBkaXN0YW5jZUxhYmVsOiAnMTIuOSBCaWxsaW9uIExpZ2h0LVllYXJzJyxcbiAgICAgIHN1bW1hcnk6XG4gICAgICAgICdCeSBwbGFjaW5nIHRoZSBjbHVzdGVyXHUyMDE5cyBDcml0aWNhbCBDdXJ2ZSBkaXJlY3RseSBhY3Jvc3MgYW4gdWx0cmEtZmFpbnQgYW5jaWVudCBzdGFyLCB5b3UgYWNoaWV2ZWQgZXh0cmVtZSBjb3NtaWMgbWFnbmlmaWNhdGlvblx1MjAxNHJldmVhbGluZyBzdGFybGlnaHQgZnJvbSB0aGUgdW5pdmVyc2VcdTIwMTlzIGZpcnN0IGJpbGxpb24geWVhcnMuJyxcbiAgICAgIHRlbGVzY29wZUZhY3Q6XG4gICAgICAgICdSZWFsIFRlbGVzY29wZSBGYWN0OiBOaWNrbmFtZWQgXCJFYXJlbmRlbFwiIChPbGQgRW5nbGlzaCBmb3IgXCJNb3JuaW5nIFN0YXJcIiksIFdITDAxMzctTFMgd2FzIGRpc2NvdmVyZWQgYnkgSHViYmxlIGluIDIwMjIgYW5kIGNvbmZpcm1lZCBieSBKV1NULiBNYWduaWZpZWQgb3ZlciA0LDAwMFx1MDBENyBieSBnYWxheHkgY2x1c3RlciBXSEwwMTM3LTA4LCBpdCBpcyB0aGUgZmFydGhlc3QgaW5kaXZpZHVhbCBzdGFyIGV2ZXIgZGV0ZWN0ZWQhJyxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICd0aW1lLWRlbGF5ZWQtc3VwZXJub3ZhJyxcbiAgICBpbmRleDogNCxcbiAgICB0aXRsZTogJ0Nvc21pYyBUaW1lIE1hY2hpbmU6IFN1cGVybm92YScsXG4gICAgc2hvcnRUaXRsZTogJ1RpbWUtRGVsYXllZCBTdXBlcm5vdmEnLFxuICAgIHBoZW5vbWVub246ICdzdXBlcm5vdmEnLFxuICAgIGRpc3RhbmNlTGFiZWw6ICc5LjNCIExZJyxcbiAgICBvYmplY3RpdmU6ICdBbGlnbiBhbmQgc2hhcGUgdGhlIGNsdXN0ZXIgb3ZlciB0aGUgZGlzdGFudCBzdXBlcm5vdmEgdG8gc3BsaXQgaXRzIGV4cGxvc2lvbiBpbnRvIHN0YWdnZXJlZCwgdGltZS1kZWxheWVkIGZsYXNoZXMuJyxcbiAgICB1bmxvY2tFbGxpcHRpY2l0eTogdHJ1ZSxcbiAgICB1bmxvY2tDcml0aWNhbEN1cnZlOiB0cnVlLFxuICAgIHNob3dUaW1lRGVsYXlzOiB0cnVlLFxuICAgIHNvdXJjZToge1xuICAgICAgeDogLTAuMDIsXG4gICAgICB5OiAtMC4wMSxcbiAgICAgIHJhZGl1czogMC4wMjEsXG4gICAgICBjb2xvcjogWzAuNDUsIDAuOTYsIDEuMF0sXG4gICAgICBraW5kOiAnc3VwZXJub3ZhJyxcbiAgICB9LFxuICAgIGluaXRpYWxDbHVzdGVyczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2NsdXN0ZXItMScsXG4gICAgICAgIGxhYmVsOiAnTUFDUyBKMTE0OScsXG4gICAgICAgIHg6IDAuNDIsXG4gICAgICAgIHk6IDAuMjQsXG4gICAgICAgIG1hc3M6IDAuNTYsXG4gICAgICAgIGVsbGlwdGljaXR5OiAwLjA4LFxuICAgICAgICBhbmdsZTogMC40MixcbiAgICAgICAgc3ByaXRlOiAnZWxsaXB0aWNhbCcsXG4gICAgICB9LFxuICAgIF0sXG4gICAgdGFyZ2V0OiB7XG4gICAgICBpZGVhbE9mZnNldE1pbjogMC4wMDgsXG4gICAgICBpZGVhbE9mZnNldE1heDogMC4wNTIsXG4gICAgICBpZGVhbE1hc3NNaW46IDAuODAsXG4gICAgICBpZGVhbE1hc3NNYXg6IDEuMTIsXG4gICAgICBpZGVhbEVsbGlwdGljaXR5TWluOiAwLjIyLFxuICAgICAgaWRlYWxFbGxpcHRpY2l0eU1heDogMC4zOSxcbiAgICAgIG1heE1hZ25pZmljYXRpb246IDExMCxcbiAgICB9LFxuICAgIGNvbmNlcHQ6IHtcbiAgICAgIGV5ZWJyb3c6ICdDb25jZXB0IDUgXHUyMDIyIENvc21pYyBJbnN0YW50IFJlcGxheScsXG4gICAgICB0aXRsZTogJ1dhdGNoaW5nIHRoZSBTYW1lIFN0YXIgRXhwbG9kZSBNdWx0aXBsZSBUaW1lcycsXG4gICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgJ1doZW4gYSBzdXBlcm5vdmEgZXhwbG9kZXMgYmVoaW5kIGEgbWFzc2l2ZSBnYWxheHkgY2x1c3RlciwgaXRzIGxpZ2h0IHNwbGl0cyBhbG9uZyBzZXZlcmFsIGN1cnZlZCBwYXRocy4gQmVjYXVzZSBlYWNoIHBhdGggaGFzIGEgc2xpZ2h0bHkgZGlmZmVyZW50IGxlbmd0aCBhbmQgcGFzc2VzIHRocm91Z2ggZGlmZmVyZW50IGRlcHRocyBvZiBjdXJ2ZWQgc3BhY2V0aW1lLCB0aGUgZmxhc2hlcyBhcnJpdmUgYXQgRWFydGggd2Vla3Mgb3IgZXZlbiBtb250aHMgYXBhcnRcdTIwMTRsZXR0aW5nIGFzdHJvbm9tZXJzIHdhdGNoIHRoZSBleGFjdCBzYW1lIGV4cGxvc2lvbiBpbiByZXBsYXkhJyxcbiAgICAgIHZvY2FiOiBbXG4gICAgICAgIHtcbiAgICAgICAgICB0ZXJtOiAnU3VwZXJub3ZhJyxcbiAgICAgICAgICBkZWZpbml0aW9uOiAnVGhlIGJyaWxsaWFudCwgY29sb3NzYWwgZXhwbG9zaW9uIG9mIGEgbWFzc2l2ZSBzdGFyIGF0IHRoZSBlbmQgb2YgaXRzIGxpZmUuJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIHRlcm06ICdUaW1lIERlbGF5JyxcbiAgICAgICAgICBkZWZpbml0aW9uOiAnVGhlIGdhcCBpbiBhcnJpdmFsIHRpbWUgYmV0d2VlbiBtdWx0aXBsZSBsZW5zZWQgaW1hZ2VzIG9mIHRoZSBzYW1lIGNvc21pYyBldmVudC4nLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICAgIGpvdXJuYWw6IHtcbiAgICAgIHJlYWxXb3JsZFRhcmdldDogJ1N1cGVybm92YSBSZWZzZGFsIChNQUNTIEoxMTQ5KScsXG4gICAgICBkaXN0YW5jZUxhYmVsOiAnOS4zIEJpbGxpb24gTGlnaHQtWWVhcnMnLFxuICAgICAgc3VtbWFyeTpcbiAgICAgICAgJ1lvdSBsZW5zZWQgYSBkaXN0YW50IHN1cGVybm92YSBpbnRvIGZvdXIgdGltZS1kZWxheWVkIGltYWdlcywgd2F0Y2hpbmcgaXRzIHNob2Nrd2F2ZSBmbGFzaCBhY3Jvc3Mgc3BhY2V0aW1lIGF0IHN0YWdnZXJlZCBhcnJpdmFsIGRhdGVzLicsXG4gICAgICB0ZWxlc2NvcGVGYWN0OlxuICAgICAgICAnUmVhbCBUZWxlc2NvcGUgRmFjdDogSW4gMjAxNCwgSHViYmxlIHNwb3R0ZWQgZm91ciBpbWFnZXMgb2YgU3VwZXJub3ZhIFJlZnNkYWwgZm9ybWluZyBhbiBFaW5zdGVpbiBDcm9zcy4gVXNpbmcgZ3Jhdml0YXRpb25hbC1sZW5zaW5nIG1hdGgsIGFzdHJvbm9tZXJzIHByZWRpY3RlZCBhIGZpZnRoIHJlcGxheSB3b3VsZCBhcHBlYXIgYSBmdWxsIHllYXIgbGF0ZXJcdTIwMTRhbmQgaW4gRGVjZW1iZXIgMjAxNSwgaXQgZmxhc2hlZCByaWdodCBvbiBzY2hlZHVsZSEnLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3R3aW4tY2x1c3Rlci1kZWVwZmllbGQnLFxuICAgIGluZGV4OiA1LFxuICAgIHRpdGxlOiAnVHdpbi1DbHVzdGVyIERlZXAgRmllbGQnLFxuICAgIHNob3J0VGl0bGU6ICdUd2luLUNsdXN0ZXIgU3VydmV5JyxcbiAgICBwaGVub21lbm9uOiAndHdpbicsXG4gICAgZGlzdGFuY2VMYWJlbDogJzEzLjFCIExZJyxcbiAgICBvYmplY3RpdmU6ICdEcmFnIEJPVEggZ29sZGVuIGdhbGF4eSBjbHVzdGVycyB0byBmbGFuayB0aGUgZGlzdGFudCBzb3VyY2UgYW5kIGNvbWJpbmUgdGhlaXIgZ3Jhdml0eSB3ZWxscyBpbnRvIGEgbWVnYS10ZWxlc2NvcGUuJyxcbiAgICB1bmxvY2tDcml0aWNhbEN1cnZlOiB0cnVlLFxuICAgIHNvdXJjZToge1xuICAgICAgeDogMC4wLFxuICAgICAgeTogMC4wLFxuICAgICAgcmFkaXVzOiAwLjAzMixcbiAgICAgIGNvbG9yOiBbMC40MiwgMC45NSwgMS4wXSxcbiAgICAgIGtpbmQ6ICdnYWxheHknLFxuICAgIH0sXG4gICAgaW5pdGlhbENsdXN0ZXJzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2x1c3Rlci0xJyxcbiAgICAgICAgbGFiZWw6ICdDbHVzdGVyIEEnLFxuICAgICAgICB4OiAtMC40NixcbiAgICAgICAgeTogLTAuMTgsXG4gICAgICAgIG1hc3M6IDAuNjIsXG4gICAgICAgIGVsbGlwdGljaXR5OiAwLjA4LFxuICAgICAgICBhbmdsZTogMC4wLFxuICAgICAgICBzcHJpdGU6ICdnb2xkZW4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjbHVzdGVyLTInLFxuICAgICAgICBsYWJlbDogJ0NsdXN0ZXIgQicsXG4gICAgICAgIHg6IDAuNDYsXG4gICAgICAgIHk6IDAuMTgsXG4gICAgICAgIG1hc3M6IDAuNjIsXG4gICAgICAgIGVsbGlwdGljaXR5OiAwLjA4LFxuICAgICAgICBhbmdsZTogMC4wLFxuICAgICAgICBzcHJpdGU6ICdnb2xkZW4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHRhcmdldDoge1xuICAgICAgaWRlYWxPZmZzZXRNaW46IDAuMTIsXG4gICAgICBpZGVhbE9mZnNldE1heDogMC4yNCxcbiAgICAgIGlkZWFsTWFzc01pbjogMC43MixcbiAgICAgIGlkZWFsTWFzc01heDogMS4xNSxcbiAgICAgIHR3aW5Nb2RlOiB0cnVlLFxuICAgICAgbWF4TWFnbmlmaWNhdGlvbjogMzIwLFxuICAgIH0sXG4gICAgY29uY2VwdDoge1xuICAgICAgZXllYnJvdzogJ0NvbmNlcHQgNiBcdTIwMjIgTWVyZ2luZyBNZWdhLUNsdXN0ZXJzJyxcbiAgICAgIHRpdGxlOiAnQ29tYmluaW5nIFR3byBHYWxheHkgQ2x1c3RlcnMnLFxuICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICdUaGUgc3Ryb25nZXN0IG5hdHVyYWwgdGVsZXNjb3BlcyBpbiB0aGUgdW5pdmVyc2UgaGFwcGVuIHdoZW4gdHdvIGdpYW50IGdhbGF4eSBjbHVzdGVycyBjb2xsaWRlIGFuZCBtZXJnZSEgVGhlaXIgb3ZlcmxhcHBpbmcgZ3Jhdml0eSB3ZWxsc1x1MjAxNHBvd2VyZWQgbW9zdGx5IGJ5IGludmlzaWJsZSBEYXJrIE1hdHRlclx1MjAxNGNyZWF0ZSBlbm9ybW91cyBtYWduaWZpY2F0aW9uIGJyaWRnZXMgdGhhdCByZXZlYWwgZW50aXJlIG51cnNlcmllcyBvZiBiYWJ5IGdhbGF4aWVzIGZyb20gdGhlIGNvc21pYyBkYXduLicsXG4gICAgICB2b2NhYjogW1xuICAgICAgICB7XG4gICAgICAgICAgdGVybTogJ0RhcmsgTWF0dGVyJyxcbiAgICAgICAgICBkZWZpbml0aW9uOiAnSW52aXNpYmxlIG1hdHRlciB0aGF0IGRvZXMgbm90IHNoaW5lIG9yIHJlZmxlY3QgbGlnaHQsIHlldCBwcm92aWRlcyBtb3N0IG9mIHRoZSBncmF2aXR5IGhvbGRpbmcgZ2FsYXh5IGNsdXN0ZXJzIHRvZ2V0aGVyLicsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICB0ZXJtOiAnRGVlcC1GaWVsZCBTdXJ2ZXknLFxuICAgICAgICAgIGRlZmluaXRpb246ICdBIGxvbmctZXhwb3N1cmUgc3BhY2UgdGVsZXNjb3BlIG9ic2VydmF0aW9uIHBlZXJpbmcgYmlsbGlvbnMgb2YgeWVhcnMgYmFjayBpbiB0aW1lLicsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH0sXG4gICAgam91cm5hbDoge1xuICAgICAgcmVhbFdvcmxkVGFyZ2V0OiBcIlBhbmRvcmEncyBDbHVzdGVyIChBYmVsbCAyNzQ0KVwiLFxuICAgICAgZGlzdGFuY2VMYWJlbDogJzEzLjEgQmlsbGlvbiBMaWdodC1ZZWFycycsXG4gICAgICBzdW1tYXJ5OlxuICAgICAgICAnWW91IGNvb3JkaW5hdGVkIHR3byBtYXNzaXZlIGZvcmVncm91bmQgZ2FsYXh5IGNsdXN0ZXJzIHRvIG1lcmdlIHRoZWlyIGdyYXZpdHkgd2VsbHMsIGZvcm1pbmcgYSBnaWFudCB0d2luLWxlbnMgdGVsZXNjb3BlIHRoYXQgbWFnbmlmaWVkIGFuIGFuY2llbnQgZGVlcC1maWVsZCBnYWxheHkuJyxcbiAgICAgIHRlbGVzY29wZUZhY3Q6XG4gICAgICAgIFwiUmVhbCBUZWxlc2NvcGUgRmFjdDogQWJlbGwgMjc0NFx1MjAxNG5pY2tuYW1lZCBQYW5kb3JhJ3MgQ2x1c3Rlclx1MjAxNGlzIGEgdGl0YW5pYyBwaWxlLXVwIG9mIGNvbGxpZGluZyBnYWxheHkgY2x1c3RlcnMuIEpXU1QgdXNlZCBpdHMgY29tYmluZWQgZ3Jhdml0YXRpb25hbCBsZW5zIHRvIHVuY292ZXIgb3ZlciA1MCwwMDAgc291cmNlcyBvZiBuZWFyLWluZnJhcmVkIGxpZ2h0LCBpbmNsdWRpbmcgc29tZSBvZiB0aGUgZWFybGllc3QgZ2FsYXhpZXMgZXZlciBvYnNlcnZlZCFcIixcbiAgICB9LFxuICB9LFxuXTtcbiIsICJpbXBvcnQgdHlwZSB7IENsdXN0ZXJDb25maWcsIE1pc3Npb25Db25maWcsIE9ic2VydmF0b3J5TWV0cmljcyB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBWZWMyIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG59XG5cbi8qKlxuICogQ29udmVydHMgY2x1c3RlciBtYXNzIHBhcmFtZXRlciAoMC4yNS4uMS4yNSkgdG8gRWluc3RlaW4gcmFkaXVzIGluIG5vcm1hbGl6ZWRcbiAqIG9ic2VydmF0b3J5IGNvb3JkaW5hdGVzICh3aGVyZSBzaG9ydGVyIHZpZXdwb3J0IGF4aXMgc3BhbnMgWy0xLCAxXSkuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBtYXNzVG9FaW5zdGVpblJhZGl1cyhtYXNzOiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gMC4wOTUgKyBtYXNzICogMC4xNjU7XG59XG5cbi8qKlxuICogQ29tcHV0ZXMgdGhlIGdyYXZpdGF0aW9uYWwgZGVmbGVjdGlvbiB2ZWN0b3IgYWxwaGEodGhldGEpIGZvciBvbmUgY2x1c3RlclxuICogdXNpbmcgYSBzb2Z0ZW5lZCBpc290aGVybWFsICsgcXVhZHJ1cG9sZSBzaGVhciBwb3RlbnRpYWwgKFNJRSBhcHByb3hpbWF0aW9uKS5cbiAqIFRoaXMgcHJvZHVjZXMgYXV0aGVudGljIGFyY3MsIEVpbnN0ZWluIHJpbmdzLCA0LWltYWdlIEVpbnN0ZWluIGNyb3NzZXMsIGFuZCBjYXVzdGljcy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNsdXN0ZXJEZWZsZWN0aW9uKFxuICB0eDogbnVtYmVyLFxuICB0eTogbnVtYmVyLFxuICBjOiBDbHVzdGVyQ29uZmlnXG4pOiBWZWMyIHtcbiAgY29uc3QgZHggPSB0eCAtIGMueDtcbiAgY29uc3QgZHkgPSB0eSAtIGMueTtcbiAgY29uc3QgdGhldGFFID0gbWFzc1RvRWluc3RlaW5SYWRpdXMoYy5tYXNzKTtcblxuICAvLyBSb3RhdGUgaW50byBjbHVzdGVyJ3MgcHJpbmNpcGFsIGF4aXMgZnJhbWVcbiAgY29uc3QgY29zQSA9IE1hdGguY29zKGMuYW5nbGUpO1xuICBjb25zdCBzaW5BID0gTWF0aC5zaW4oYy5hbmdsZSk7XG4gIGNvbnN0IHJ4ID0gZHggKiBjb3NBICsgZHkgKiBzaW5BO1xuICBjb25zdCByeSA9IC1keCAqIHNpbkEgKyBkeSAqIGNvc0E7XG5cbiAgY29uc3QgY29yZSA9IDAuMDE0O1xuICBjb25zdCBxID0gTWF0aC5tYXgoMC41NSwgMS4wIC0gYy5lbGxpcHRpY2l0eSAqIDAuODUpO1xuICBjb25zdCByRWxsID0gTWF0aC5zcXJ0KHJ4ICogcnggKiBxICsgKHJ5ICogcnkpIC8gcSArIGNvcmUgKiBjb3JlKTtcblxuICAvLyBJc290aGVybWFsIGRlZmxlY3Rpb24gKyBxdWFkcnVwb2xlIGV4dGVybmFsIHNoZWFyIGZvciBjcmlzcCA0LWltYWdlIGNyb3NzZXNcbiAgY29uc3QgYmFzZVNjYWxlID0gdGhldGFFIC8gckVsbDtcbiAgbGV0IGF4TG9jYWwgPSBiYXNlU2NhbGUgKiByeCAqIHEgKyBjLmVsbGlwdGljaXR5ICogMC42NSAqIHJ4O1xuICBsZXQgYXlMb2NhbCA9IGJhc2VTY2FsZSAqIChyeSAvIHEpIC0gYy5lbGxpcHRpY2l0eSAqIDAuNjUgKiByeTtcblxuICAvLyBSb3RhdGUgYmFjayB0byB3b3JsZCBvYnNlcnZhdG9yeSBmcmFtZVxuICBjb25zdCBheCA9IGF4TG9jYWwgKiBjb3NBIC0gYXlMb2NhbCAqIHNpbkE7XG4gIGNvbnN0IGF5ID0gYXhMb2NhbCAqIHNpbkEgKyBheUxvY2FsICogY29zQTtcbiAgcmV0dXJuIHsgeDogYXgsIHk6IGF5IH07XG59XG5cbi8qKlxuICogQ29tcHV0ZXMgdG90YWwgZGVmbGVjdGlvbiBmcm9tIGFsbCBhY3RpdmUgY2x1c3RlcnMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiB0b3RhbERlZmxlY3Rpb24oXG4gIHR4OiBudW1iZXIsXG4gIHR5OiBudW1iZXIsXG4gIGNsdXN0ZXJzOiBDbHVzdGVyQ29uZmlnW11cbik6IFZlYzIge1xuICBsZXQgYXggPSAwO1xuICBsZXQgYXkgPSAwO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IGNsdXN0ZXJzLmxlbmd0aDsgaSsrKSB7XG4gICAgY29uc3QgZCA9IGNsdXN0ZXJEZWZsZWN0aW9uKHR4LCB0eSwgY2x1c3RlcnNbaV0pO1xuICAgIGF4ICs9IGQueDtcbiAgICBheSArPSBkLnk7XG4gIH1cbiAgcmV0dXJuIHsgeDogYXgsIHk6IGF5IH07XG59XG5cbi8qKlxuICogQ29tcHV0ZXMgZ3Jhdml0YXRpb25hbCBwb3RlbnRpYWwgd2VsbCBkaXNwbGFjZW1lbnQgZm9yIHRoZSB2aXN1YWwgc3BhY2V0aW1lIGdyaWQuXG4gKiBQdWxscyBncmlkIHZlcnRpY2VzIHNtb290aGx5IGlud2FyZCB0b3dhcmQgZWFjaCBtYXNzaXZlIGNsdXN0ZXIuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzcGFjZXRpbWVHcmlkRGlzcGxhY2VtZW50KFxuICB4OiBudW1iZXIsXG4gIHk6IG51bWJlcixcbiAgY2x1c3RlcnM6IENsdXN0ZXJDb25maWdbXVxuKTogeyBkeDogbnVtYmVyOyBkeTogbnVtYmVyOyBzdHJhaW46IG51bWJlciB9IHtcbiAgbGV0IGR4ID0gMDtcbiAgbGV0IGR5ID0gMDtcbiAgbGV0IHN0cmFpbiA9IDA7XG5cbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBjbHVzdGVycy5sZW5ndGg7IGkrKykge1xuICAgIGNvbnN0IGMgPSBjbHVzdGVyc1tpXTtcbiAgICBjb25zdCB2eCA9IGMueCAtIHg7XG4gICAgY29uc3QgdnkgPSBjLnkgLSB5O1xuICAgIGNvbnN0IGRpc3RTcSA9IHZ4ICogdnggKyB2eSAqIHZ5O1xuICAgIGNvbnN0IGRpc3QgPSBNYXRoLnNxcnQoZGlzdFNxKTtcbiAgICBjb25zdCB0aGV0YUUgPSBtYXNzVG9FaW5zdGVpblJhZGl1cyhjLm1hc3MpO1xuICAgIGNvbnN0IHNvZnQgPSB0aGV0YUUgKiAwLjU1O1xuICAgIC8vIFNtb290aCBpbndhcmQgZ3Jhdml0YXRpb25hbCBwaW5jaCB0aGF0IHBlYWtzIG5lYXIgdGhlIEVpbnN0ZWluIHJhZGl1c1xuICAgIGNvbnN0IHB1bGwgPSAodGhldGFFICogdGhldGFFICogMC42MikgLyAoZGlzdFNxICsgc29mdCAqIHNvZnQpO1xuICAgIGNvbnN0IGNhcHBlZFB1bGwgPSBNYXRoLm1pbihwdWxsLCAwLjQyKTtcbiAgICBkeCArPSB2eCAqIGNhcHBlZFB1bGw7XG4gICAgZHkgKz0gdnkgKiBjYXBwZWRQdWxsO1xuICAgIHN0cmFpbiArPSBNYXRoLm1pbigxLCAodGhldGFFICogMC44NSkgLyAoZGlzdCArIHNvZnQgKiAwLjcpKTtcbiAgfVxuXG4gIHJldHVybiB7IGR4LCBkeSwgc3RyYWluOiBNYXRoLm1pbigxLCBzdHJhaW4pIH07XG59XG5cbi8qKlxuICogRXZhbHVhdGVzIGN1cnJlbnQgYWxpZ25tZW50IGZvY3VzICgwLi4xKSwgcGh5c2ljYWwtZmVlbGluZyBtYWduaWZpY2F0aW9uIG11bHRpcGxpZXIsXG4gKiBhbmQgYSBoZWxwZnVsIEstMTIgcGxhY2VtZW50IGhpbnQgZm9yIHRoZSBhY3RpdmUgbWlzc2lvbi5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlT2JzZXJ2YXRvcnlNZXRyaWNzKFxuICBtaXNzaW9uOiBNaXNzaW9uQ29uZmlnLFxuICBjbHVzdGVyczogQ2x1c3RlckNvbmZpZ1tdLFxuICBwcmV2TG9ja1Byb2dyZXNzOiBudW1iZXIsXG4gIGR0OiBudW1iZXJcbik6IE9ic2VydmF0b3J5TWV0cmljcyB7XG4gIGNvbnN0IHNyYyA9IG1pc3Npb24uc291cmNlO1xuICBjb25zdCB0ID0gbWlzc2lvbi50YXJnZXQ7XG5cbiAgbGV0IGZvY3VzID0gMDtcbiAgbGV0IGhpbnQgPSAnJztcblxuICBpZiAodC50d2luTW9kZSAmJiBjbHVzdGVycy5sZW5ndGggPj0gMikge1xuICAgIC8vIFR3aW4tY2x1c3RlciBtZWdhLWxlbnM6IGJvdGggY2x1c3RlcnMgc2hvdWxkIGZsYW5rIHRoZSBzb3VyY2Ugc3ltbWV0cmljYWxseVxuICAgIGNvbnN0IGMwID0gY2x1c3RlcnNbMF07XG4gICAgY29uc3QgYzEgPSBjbHVzdGVyc1sxXTtcbiAgICBjb25zdCBkMCA9IE1hdGguaHlwb3QoYzAueCAtIHNyYy54LCBjMC55IC0gc3JjLnkpO1xuICAgIGNvbnN0IGQxID0gTWF0aC5oeXBvdChjMS54IC0gc3JjLngsIGMxLnkgLSBzcmMueSk7XG4gICAgY29uc3QgbWlkRGlzdCA9IE1hdGguaHlwb3QoKGMwLnggKyBjMS54KSAqIDAuNSAtIHNyYy54LCAoYzAueSArIGMxLnkpICogMC41IC0gc3JjLnkpO1xuICAgIGNvbnN0IHNlcCA9IE1hdGguaHlwb3QoYzAueCAtIGMxLngsIGMwLnkgLSBjMS55KTtcblxuICAgIGNvbnN0IGlkZWFsU2VwID0gMC4zNDtcbiAgICBjb25zdCBtaWRTY29yZSA9IE1hdGgubWF4KDAsIDEgLSBtaWREaXN0IC8gMC4yOCk7XG4gICAgY29uc3Qgc2VwU2NvcmUgPSBNYXRoLm1heCgwLCAxIC0gTWF0aC5hYnMoc2VwIC0gaWRlYWxTZXApIC8gMC4zNCk7XG4gICAgY29uc3QgbWFzc1Njb3JlMCA9IHJhbmdlU2NvcmUoYzAubWFzcywgdC5pZGVhbE1hc3NNaW4sIHQuaWRlYWxNYXNzTWF4LCAwLjM1KTtcbiAgICBjb25zdCBtYXNzU2NvcmUxID0gcmFuZ2VTY29yZShjMS5tYXNzLCB0LmlkZWFsTWFzc01pbiwgdC5pZGVhbE1hc3NNYXgsIDAuMzUpO1xuXG4gICAgZm9jdXMgPSBtaWRTY29yZSAqIDAuNDIgKyBzZXBTY29yZSAqIDAuMyArIChtYXNzU2NvcmUwICsgbWFzc1Njb3JlMSkgKiAwLjE0O1xuXG4gICAgaWYgKGQwID4gMC4zNCB8fCBkMSA+IDAuMzQpIHtcbiAgICAgIGhpbnQgPSAnRHJhZyBib3RoIGdvbGRlbiBjbHVzdGVycyBjbG9zZXIgc28gdGhleSBmbGFuayB0aGUgZGlzdGFudCBjeWFuIGdhbGF4eS4nO1xuICAgIH0gZWxzZSBpZiAoc2VwIDwgMC4xNikge1xuICAgICAgaGludCA9ICdHaXZlIHRoZSB0d28gY2x1c3RlcnMgYSBsaXR0bGUgYnJlYXRoaW5nIHJvb20gb24gb3Bwb3NpdGUgc2lkZXMgb2YgdGhlIHRhcmdldC4nO1xuICAgIH0gZWxzZSBpZiAobWlkRGlzdCA+IDAuMDgpIHtcbiAgICAgIGhpbnQgPSAnQmFsYW5jZSB0aGUgdHdvIGNsdXN0ZXJzIGV2ZW5seSBhY3Jvc3MgdGhlIGNlbnRlciBvZiB0aGUgY3lhbiBnYWxheHkuJztcbiAgICB9IGVsc2UgaWYgKGMwLm1hc3MgPCB0LmlkZWFsTWFzc01pbiB8fCBjMS5tYXNzIDwgdC5pZGVhbE1hc3NNaW4pIHtcbiAgICAgIGhpbnQgPSAnVGFwIGVhY2ggY2x1c3RlciBhbmQgcmFpc2UgaXRzIE1hc3MgdG8gbWVyZ2UgdGhlaXIgZ3Jhdml0eSB3ZWxscy4nO1xuICAgIH0gZWxzZSB7XG4gICAgICBoaW50ID0gJ0hvbGQgc3RlYWR5IFx1MjAxNCBtZXJnaW5nIGdyYXZpdHkgd2VsbHMgbG9ja2VkISc7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGNvbnN0IGMgPSBjbHVzdGVyc1swXTtcbiAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChjLnggLSBzcmMueCwgYy55IC0gc3JjLnkpO1xuICAgIGNvbnN0IHRoZXRhRSA9IG1hc3NUb0VpbnN0ZWluUmFkaXVzKGMubWFzcyk7XG5cbiAgICBpZiAodC5jcml0aWNhbEN1cnZlTW9kZSkge1xuICAgICAgLy8gRWFyZW5kZWw6IGNyaXRpY2FsIGN1cnZlIChyYWRpdXMgfj0gdGhldGFFKSBtdXN0IGdyYXplIHRoZSBhbmNpZW50IHN0YXIhXG4gICAgICBjb25zdCBjdXJ2ZUVycm9yID0gTWF0aC5hYnMoZGlzdCAtIHRoZXRhRSk7XG4gICAgICBjb25zdCBwb3NTY29yZSA9IE1hdGgubWF4KDAsIDEgLSBjdXJ2ZUVycm9yIC8gMC4yMik7XG4gICAgICBjb25zdCBtYXNzU2NvcmUgPSByYW5nZVNjb3JlKGMubWFzcywgdC5pZGVhbE1hc3NNaW4sIHQuaWRlYWxNYXNzTWF4LCAwLjM4KTtcbiAgICAgIGZvY3VzID0gcG9zU2NvcmUgKiAwLjcyICsgbWFzc1Njb3JlICogMC4yODtcblxuICAgICAgaWYgKGMubWFzcyA8IHQuaWRlYWxNYXNzTWluKSB7XG4gICAgICAgIGhpbnQgPSAnUmFpc2UgQ2x1c3RlciBNYXNzIHRvIGV4cGFuZCB0aGUgZ2xvd2luZyBDcml0aWNhbCBDdXJ2ZS4nO1xuICAgICAgfSBlbHNlIGlmIChkaXN0ID4gdGhldGFFICsgMC4wNCkge1xuICAgICAgICBoaW50ID0gJ01vdmUgdGhlIGNsdXN0ZXIgY2xvc2VyIHVudGlsIHRoZSBjeWFuIENyaXRpY2FsIEN1cnZlIHRvdWNoZXMgdGhlIGFuY2llbnQgc3Rhci4nO1xuICAgICAgfSBlbHNlIGlmIChkaXN0IDwgdGhldGFFIC0gMC4wNCkge1xuICAgICAgICBoaW50ID0gJ1NsaWRlIHRoZSBjbHVzdGVyIHNsaWdodGx5IG91dHdhcmQgc28gdGhlIENyaXRpY2FsIEN1cnZlIGdyYXplcyB0aGUgc3Rhci4nO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgaGludCA9ICdDcml0aWNhbCBDdXJ2ZSBncmF6aW5nIEVhcmVuZGVsIFx1MjAxNCBob2xkIHN0ZWFkeSB0byBjYXB0dXJlIDEsMDAwXHUwMEQ3KyB6b29tISc7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIEFyYywgUmluZywgQ3Jvc3MsIG9yIFN1cGVybm92YVxuICAgICAgY29uc3QgcG9zU2NvcmUgPSByYW5nZVNjb3JlKGRpc3QsIHQuaWRlYWxPZmZzZXRNaW4sIHQuaWRlYWxPZmZzZXRNYXgsIDAuMzgpO1xuICAgICAgY29uc3QgbWFzc1Njb3JlID0gcmFuZ2VTY29yZShjLm1hc3MsIHQuaWRlYWxNYXNzTWluLCB0LmlkZWFsTWFzc01heCwgMC40Mik7XG4gICAgICBsZXQgc2hhcGVTY29yZSA9IDE7XG4gICAgICBpZiAodC5pZGVhbEVsbGlwdGljaXR5TWluICE9PSB1bmRlZmluZWQgJiYgdC5pZGVhbEVsbGlwdGljaXR5TWF4ICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgc2hhcGVTY29yZSA9IHJhbmdlU2NvcmUoXG4gICAgICAgICAgYy5lbGxpcHRpY2l0eSxcbiAgICAgICAgICB0LmlkZWFsRWxsaXB0aWNpdHlNaW4sXG4gICAgICAgICAgdC5pZGVhbEVsbGlwdGljaXR5TWF4LFxuICAgICAgICAgIDAuMjZcbiAgICAgICAgKTtcbiAgICAgICAgZm9jdXMgPSBwb3NTY29yZSAqIDAuNDYgKyBtYXNzU2NvcmUgKiAwLjI2ICsgc2hhcGVTY29yZSAqIDAuMjg7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBmb2N1cyA9IHBvc1Njb3JlICogMC42MiArIG1hc3NTY29yZSAqIDAuMzg7XG4gICAgICB9XG5cbiAgICAgIGlmIChkaXN0ID4gdC5pZGVhbE9mZnNldE1heCArIDAuMDYpIHtcbiAgICAgICAgaGludCA9ICdEcmFnIHRoZSBnb2xkZW4gY2x1c3RlciBjbG9zZXIgdG8gdGhlIGZhaW50IGN5YW4gZ2xvdy4nO1xuICAgICAgfSBlbHNlIGlmIChkaXN0IDwgdC5pZGVhbE9mZnNldE1pbiAtIDAuMDE1KSB7XG4gICAgICAgIGhpbnQgPSAnTnVkZ2UgdGhlIGNsdXN0ZXIgc2xpZ2h0bHkgb2ZmLWNlbnRlciB0byBzdHJldGNoIGEgd2lkZSBjdXJ2ZWQgYXJjLic7XG4gICAgICB9IGVsc2UgaWYgKGMubWFzcyA8IHQuaWRlYWxNYXNzTWluKSB7XG4gICAgICAgIGhpbnQgPSAnSW5jcmVhc2UgQ2x1c3RlciBNYXNzIHRvIGJlbmQgbW9yZSBzdGFybGlnaHQgYW5kIHNoYXJwZW4gdGhlIGltYWdlLic7XG4gICAgICB9IGVsc2UgaWYgKGMubWFzcyA+IHQuaWRlYWxNYXNzTWF4KSB7XG4gICAgICAgIGhpbnQgPSAnUmVkdWNlIENsdXN0ZXIgTWFzcyBzbGlnaHRseSB0byB0aWdodGVuIHRoZSBmb2N1cy4nO1xuICAgICAgfSBlbHNlIGlmIChcbiAgICAgICAgdC5pZGVhbEVsbGlwdGljaXR5TWluICE9PSB1bmRlZmluZWQgJiZcbiAgICAgICAgYy5lbGxpcHRpY2l0eSA8IHQuaWRlYWxFbGxpcHRpY2l0eU1pblxuICAgICAgKSB7XG4gICAgICAgIGhpbnQgPSAnSW5jcmVhc2UgQ2x1c3RlciBTaGFwZSAoRWxsaXB0aWNpdHkpIHRvIHNwbGl0IHRoZSBsaWdodCBpbnRvIDQgY3Jvc3MgaW1hZ2VzISc7XG4gICAgICB9IGVsc2UgaWYgKFxuICAgICAgICB0LmlkZWFsRWxsaXB0aWNpdHlNYXggIT09IHVuZGVmaW5lZCAmJlxuICAgICAgICBjLmVsbGlwdGljaXR5ID4gdC5pZGVhbEVsbGlwdGljaXR5TWF4XG4gICAgICApIHtcbiAgICAgICAgaGludCA9ICdMb3dlciBDbHVzdGVyIFNoYXBlIHNsaWdodGx5IHRvIGJhbGFuY2UgYWxsIGZvdXIgaW1hZ2VzLic7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBoaW50ID0gJ1NoYXJwIGNvc21pYyBmb2N1cyEgSG9sZCBzdGVhZHkgdG8gbG9jayBvYnNlcnZhdGlvbi4uLic7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgZm9jdXMgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBmb2N1cykpO1xuXG4gIC8vIENvbXB1dGUgbHVtaW5vdXMgbWFnbmlmaWNhdGlvbiBtdWx0aXBsaWVyXG4gIGNvbnN0IGN1cnZlZCA9IE1hdGgucG93KGZvY3VzLCB0LmNyaXRpY2FsQ3VydmVNb2RlID8gNC4yIDogMi4zKTtcbiAgY29uc3QgbWFnbmlmaWNhdGlvbiA9IDEuMCArIGN1cnZlZCAqICh0Lm1heE1hZ25pZmljYXRpb24gLSAxLjApO1xuXG4gIC8vIExvY2sgcHJvZ3Jlc3MgYnVpbGRzIHNtb290aGx5IG9uY2UgZm9jdXMgPj0gMC45MFxuICBsZXQgbG9ja1Byb2dyZXNzID0gcHJldkxvY2tQcm9ncmVzcztcbiAgaWYgKGZvY3VzID49IDAuOSkge1xuICAgIGxvY2tQcm9ncmVzcyA9IE1hdGgubWluKDEsIHByZXZMb2NrUHJvZ3Jlc3MgKyBkdCAqIDAuODUpO1xuICB9IGVsc2Uge1xuICAgIGxvY2tQcm9ncmVzcyA9IE1hdGgubWF4KDAsIHByZXZMb2NrUHJvZ3Jlc3MgLSBkdCAqIDEuNCk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGZvY3VzLFxuICAgIG1hZ25pZmljYXRpb24sXG4gICAgaGludCxcbiAgICBpc0xvY2tlZDogbG9ja1Byb2dyZXNzID49IDEsXG4gICAgbG9ja1Byb2dyZXNzLFxuICB9O1xufVxuXG5mdW5jdGlvbiByYW5nZVNjb3JlKHZhbDogbnVtYmVyLCBtaW46IG51bWJlciwgbWF4OiBudW1iZXIsIGZhbGxvZmY6IG51bWJlcik6IG51bWJlciB7XG4gIGlmICh2YWwgPj0gbWluICYmIHZhbCA8PSBtYXgpIHJldHVybiAxO1xuICBjb25zdCBlcnIgPSB2YWwgPCBtaW4gPyBtaW4gLSB2YWwgOiB2YWwgLSBtYXg7XG4gIHJldHVybiBNYXRoLm1heCgwLCAxIC0gZXJyIC8gZmFsbG9mZik7XG59XG5cbi8qKlxuICogUmV0dXJucyB0aGUgNCBhcHByb3hpbWF0ZSBpbWFnZSBwb3NpdGlvbnMgZm9yIHRoZSBTdXBlcm5vdmEgdGltZS1kZWxheSBsYWJlbHNcbiAqIGFyb3VuZCB0aGUgYWN0aXZlIGNsdXN0ZXIgd2hlbiBhbGlnbmVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZ2V0U3VwZXJub3ZhSW1hZ2VNYXJrZXJzKFxuICBjbHVzdGVyOiBDbHVzdGVyQ29uZmlnXG4pOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyOyBsYWJlbDogc3RyaW5nOyBkZWxheVBoYXNlOiBudW1iZXIgfT4ge1xuICBjb25zdCByID0gbWFzc1RvRWluc3RlaW5SYWRpdXMoY2x1c3Rlci5tYXNzKSAqIDEuMDg7XG4gIGNvbnN0IGNvc0EgPSBNYXRoLmNvcyhjbHVzdGVyLmFuZ2xlKTtcbiAgY29uc3Qgc2luQSA9IE1hdGguc2luKGNsdXN0ZXIuYW5nbGUpO1xuICBjb25zdCBvZmZzZXRzOiBBcnJheTxbbnVtYmVyLCBudW1iZXIsIHN0cmluZywgbnVtYmVyXT4gPSBbXG4gICAgW3IgKiAxLjEyLCAwLCAnSW1hZ2UgQSBcdTIwMjIgRGF5IDAnLCAwLjBdLFxuICAgIFstciAqIDEuMDgsIDAsICdJbWFnZSBCIFx1MjAyMiArMThkJywgMC4yNV0sXG4gICAgWzAsIHIgKiAwLjkyLCAnSW1hZ2UgQyBcdTIwMjIgKzUyZCcsIDAuNTJdLFxuICAgIFswLCAtciAqIDAuOTIsICdJbWFnZSBEIFx1MjAyMiArMTE0ZCcsIDAuNzhdLFxuICBdO1xuICByZXR1cm4gb2Zmc2V0cy5tYXAoKFtseCwgbHksIGxhYmVsLCBkZWxheVBoYXNlXSkgPT4gKHtcbiAgICB4OiBjbHVzdGVyLnggKyBseCAqIGNvc0EgLSBseSAqIHNpbkEsXG4gICAgeTogY2x1c3Rlci55ICsgbHggKiBzaW5BICsgbHkgKiBjb3NBLFxuICAgIGxhYmVsLFxuICAgIGRlbGF5UGhhc2UsXG4gIH0pKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdE1hZ25pZmljYXRpb24obWFnOiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAobWFnID49IDEwMCkge1xuICAgIHJldHVybiBgJHtNYXRoLnJvdW5kKG1hZykudG9Mb2NhbGVTdHJpbmcoKX1cdTAwRDdgO1xuICB9XG4gIHJldHVybiBgJHttYWcudG9GaXhlZCgxKX1cdTAwRDdgO1xufVxuIiwgImltcG9ydCB0eXBlIHsgQ2x1c3RlckNvbmZpZywgU291cmNlQ29uZmlnIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgbWFzc1RvRWluc3RlaW5SYWRpdXMgfSBmcm9tICcuLi9vcHRpY3MvbGVuc2luZ01hdGgnO1xuXG5jb25zdCBWRVJUX1NSQyA9IGAjdmVyc2lvbiAzMDAgZXNcbnByZWNpc2lvbiBoaWdocCBmbG9hdDtcbmNvbnN0IHZlYzIgUE9TWzNdID0gdmVjMlszXShcbiAgdmVjMigtMS4wLCAtMS4wKSxcbiAgdmVjMiggMy4wLCAtMS4wKSxcbiAgdmVjMigtMS4wLCAgMy4wKVxuKTtcbm91dCB2ZWMyIHZVdjtcbnZvaWQgbWFpbigpIHtcbiAgdmVjMiBwID0gUE9TW2dsX1ZlcnRleElEXTtcbiAgdlV2ID0gcCAqIDAuNSArIDAuNTtcbiAgZ2xfUG9zaXRpb24gPSB2ZWM0KHAsIDAuMCwgMS4wKTtcbn1cbmA7XG5cbmNvbnN0IEZSQUdfU1JDID0gYCN2ZXJzaW9uIDMwMCBlc1xucHJlY2lzaW9uIGhpZ2hwIGZsb2F0O1xuXG5pbiB2ZWMyIHZVdjtcbm91dCB2ZWM0IGZyYWdDb2xvcjtcblxudW5pZm9ybSBzYW1wbGVyMkQgdUJnVGV4O1xudW5pZm9ybSBmbG9hdCB1SGFzQmc7XG51bmlmb3JtIHZlYzIgdVJlc29sdXRpb247XG51bmlmb3JtIGZsb2F0IHVUaW1lO1xuXG4vLyBVcCB0byAyIGZvcmVncm91bmQgY2x1c3RlcnNcbnVuaWZvcm0gaW50IHVDbHVzdGVyQ291bnQ7XG51bmlmb3JtIHZlYzQgdUNsdXN0ZXIwOyAvLyB4LCB5LCB0aGV0YUUsIGVsbGlwdGljaXR5XG51bmlmb3JtIGZsb2F0IHVDbHVzdGVyMEFuZ2xlO1xudW5pZm9ybSB2ZWM0IHVDbHVzdGVyMTsgLy8geCwgeSwgdGhldGFFLCBlbGxpcHRpY2l0eVxudW5pZm9ybSBmbG9hdCB1Q2x1c3RlcjFBbmdsZTtcblxuLy8gQmFja2dyb3VuZCBzb3VyY2VcbnVuaWZvcm0gdmVjMiB1U291cmNlUG9zO1xudW5pZm9ybSBmbG9hdCB1U291cmNlUmFkaXVzO1xudW5pZm9ybSB2ZWMzIHVTb3VyY2VDb2xvcjtcbnVuaWZvcm0gaW50IHVTb3VyY2VLaW5kOyAvLyAwPWdhbGF4eSwgMT1xdWFzYXIsIDI9YW5jaWVudF9zdGFyLCAzPXN1cGVybm92YVxuXG51bmlmb3JtIGZsb2F0IHVGb2N1cztcbnVuaWZvcm0gZmxvYXQgdUZsYXNoOyAvLyAwLi4xIHNwYXJrbGUgcmVmcmFjdGlvbiBmbGFzaFxuXG52ZWMyIGNhbGNEZWZsZWN0aW9uKHZlYzIgdGhldGEsIHZlYzQgY2wsIGZsb2F0IGFuZ2xlKSB7XG4gIHZlYzIgZCA9IHRoZXRhIC0gY2wueHk7XG4gIGZsb2F0IGMgPSBjb3MoYW5nbGUpO1xuICBmbG9hdCBzID0gc2luKGFuZ2xlKTtcbiAgdmVjMiByID0gdmVjMihkLnggKiBjICsgZC55ICogcywgLWQueCAqIHMgKyBkLnkgKiBjKTtcblxuICBmbG9hdCBjb3JlID0gMC4wMTQ7XG4gIGZsb2F0IGVsbCA9IGNsLnc7XG4gIGZsb2F0IHEgPSBtYXgoMC41NSwgMS4wIC0gZWxsICogMC44NSk7XG4gIGZsb2F0IHJFbGwgPSBzcXJ0KHIueCAqIHIueCAqIHEgKyAoci55ICogci55KSAvIHEgKyBjb3JlICogY29yZSk7XG4gIGZsb2F0IGJhc2VTY2FsZSA9IGNsLnogLyByRWxsO1xuXG4gIHZlYzIgYUxvY2FsID0gdmVjMihcbiAgICBiYXNlU2NhbGUgKiByLnggKiBxICsgZWxsICogMC42NSAqIHIueCxcbiAgICBiYXNlU2NhbGUgKiAoci55IC8gcSkgLSBlbGwgKiAwLjY1ICogci55XG4gICk7XG4gIHJldHVybiB2ZWMyKGFMb2NhbC54ICogYyAtIGFMb2NhbC55ICogcywgYUxvY2FsLnggKiBzICsgYUxvY2FsLnkgKiBjKTtcbn1cblxuLy8gQ29tcHV0ZSBsZW5zaW5nIHBvdGVudGlhbCBwc2kgZm9yIHN1cGVybm92YSBGZXJtYXQgYXJyaXZhbCB0aW1lIGRlbGF5XG5mbG9hdCBjYWxjUG90ZW50aWFsKHZlYzIgdGhldGEsIHZlYzQgY2wsIGZsb2F0IGFuZ2xlKSB7XG4gIHZlYzIgZCA9IHRoZXRhIC0gY2wueHk7XG4gIGZsb2F0IGMgPSBjb3MoYW5nbGUpO1xuICBmbG9hdCBzID0gc2luKGFuZ2xlKTtcbiAgdmVjMiByID0gdmVjMihkLnggKiBjICsgZC55ICogcywgLWQueCAqIHMgKyBkLnkgKiBjKTtcbiAgZmxvYXQgZWxsID0gY2wudztcbiAgZmxvYXQgcSA9IG1heCgwLjU1LCAxLjAgLSBlbGwgKiAwLjg1KTtcbiAgZmxvYXQgckVsbCA9IHNxcnQoci54ICogci54ICogcSArIChyLnkgKiByLnkpIC8gcSArIDAuMDAwNCk7XG4gIHJldHVybiBjbC56ICogckVsbCArIDAuMzIgKiBlbGwgKiAoci54ICogci54IC0gci55ICogci55KTtcbn1cblxudmVjMyBldmFsU291cmNlKHZlYzIgYmV0YSwgdmVjMiB0aGV0YSwgZmxvYXQgdGltZSwgZmxvYXQgZm9jdXMpIHtcbiAgdmVjMiBkID0gYmV0YSAtIHVTb3VyY2VQb3M7XG4gIGZsb2F0IHIgPSBsZW5ndGgoZCk7XG5cbiAgLy8gU29mdC1mb2N1cyBibHVyIHdoZW4gbWlzYWxpZ25lZDsgc2hhcnBlbnMgY3Jpc3BseSBhcyBmb2N1cyBjbGltYnNcbiAgZmxvYXQgc29mdG5lc3MgPSBtaXgoMS45LCAwLjg4LCBmb2N1cyk7XG4gIGZsb2F0IGJyaWdodG5lc3NCb29zdCA9IG1peCgwLjQyLCAxLjY1LCBmb2N1cyk7XG5cbiAgaWYgKHVTb3VyY2VLaW5kID09IDApIHtcbiAgICAvLyBEaXN0YW50IHNwaXJhbC9zdGFyYnVyc3QgZ2FsYXh5IChjcmVhdGVzIGdsb3dpbmcgY3lhbiBhcmNzICYgRWluc3RlaW4gcmluZ3MpXG4gICAgZmxvYXQgUiA9IHVTb3VyY2VSYWRpdXMgKiBzb2Z0bmVzcztcbiAgICBmbG9hdCBjb3JlID0gZXhwKC1wb3cociAvIChSICogMC40MiksIDEuOCkpO1xuICAgIGZsb2F0IGRpc2sgPSBleHAoLXBvdyhyIC8gKFIgKiAxLjE1KSwgMS4zNSkpO1xuICAgIGZsb2F0IGFuZyA9IGF0YW4oZC55LCBkLngpO1xuICAgIGZsb2F0IHNwaXJhbCA9IDAuNzIgKyAwLjI4ICogc2luKGFuZyAqIDIuMCAtIHIgKiA1NS4wKTtcbiAgICBmbG9hdCBpbnRlbnNpdHkgPSAoY29yZSAqIDEuNjUgKyBkaXNrICogMC44NSAqIHNwaXJhbCkgKiBicmlnaHRuZXNzQm9vc3Q7XG4gICAgdmVjMyBjb2wgPSBtaXgodVNvdXJjZUNvbG9yLCB2ZWMzKDAuOTIsIDAuOTksIDEuMCksIGNsYW1wKGNvcmUgKiAwLjg1LCAwLjAsIDEuMCkpO1xuICAgIHJldHVybiBjb2wgKiBpbnRlbnNpdHk7XG4gIH0gZWxzZSBpZiAodVNvdXJjZUtpbmQgPT0gMSkge1xuICAgIC8vIENvbXBhY3QgYnJpbGxpYW50IFF1YXNhciAoc3BsaXRzIGNsZWFubHkgaW50byA0IGRpc3RpbmN0IHNwYXJrbGluZyBFaW5zdGVpbiBDcm9zcyBpbWFnZXMhKVxuICAgIGZsb2F0IFIgPSB1U291cmNlUmFkaXVzICogbWl4KDEuNDUsIDAuNDQsIGZvY3VzKTtcbiAgICBmbG9hdCBjb3JlID0gZXhwKC1wb3cociAvIChSICogMC40OCksIDIuMCkpO1xuICAgIGZsb2F0IGhhbG8gPSBleHAoLXBvdyhyIC8gKFIgKiAxLjM1KSwgMS41NSkpO1xuICAgIC8vIENyaXNwIGFzdHJvbm9taWNhbCBkaWZmcmFjdGlvbiBzcGlrZXMgYXQgaGlnaCBmb2N1c1xuICAgIGZsb2F0IHNwaWtlWCA9IGV4cCgtYWJzKGQueSkgLyAoUiAqIDAuMjQpKSAqIGV4cCgtYWJzKGQueCkgLyAoUiAqIDQuMikpO1xuICAgIGZsb2F0IHNwaWtlWSA9IGV4cCgtYWJzKGQueCkgLyAoUiAqIDAuMjQpKSAqIGV4cCgtYWJzKGQueSkgLyAoUiAqIDQuMikpO1xuICAgIGZsb2F0IHNwaWtlcyA9IChzcGlrZVggKyBzcGlrZVkpICogMC44NSAqIGZvY3VzO1xuICAgIGZsb2F0IGludGVuc2l0eSA9IChjb3JlICogMi41ICsgaGFsbyAqIDAuNjUgKyBzcGlrZXMpICogYnJpZ2h0bmVzc0Jvb3N0O1xuICAgIHZlYzMgY29sID0gbWl4KHZlYzMoMC4yOCwgMC44OCwgMS4wKSwgdmVjMygxLjAsIDAuOTksIDAuOTQpLCBjbGFtcChjb3JlLCAwLjAsIDEuMCkpO1xuICAgIHJldHVybiBjb2wgKiBpbnRlbnNpdHk7XG4gIH0gZWxzZSBpZiAodVNvdXJjZUtpbmQgPT0gMikge1xuICAgIC8vIEFuY2llbnQgU3RhciBFYXJlbmRlbCArIGZhaW50IFN1bnJpc2UgQXJjIGhvc3QgZ2FsYXh5XG4gICAgLy8gRmFpbnQgZWxvbmdhdGVkIGhvc3QgZ2FsYXh5IGFyY1xuICAgIHZlYzIgZyA9IHZlYzIoZC54ICogMC41NSArIGQueSAqIDAuODMsIC1kLnggKiAwLjgzICsgZC55ICogMC41NSk7XG4gICAgZmxvYXQgaG9zdCA9IGV4cCgtcG93KGcueCAvIDAuMDc1LCAyLjApIC0gcG93KGcueSAvIDAuMDE2LCAyLjApKSAqIDAuNTI7XG4gICAgLy8gVWx0cmEtdGlueSBhbmNpZW50IHN0YXIgdGhhdCBkcmFtYXRpY2FsbHkgYmxvb21zIGFzIG1hZ25pZmljYXRpb24vZm9jdXMgc3VyZ2VzXG4gICAgZmxvYXQgc3RhclIgPSB1U291cmNlUmFkaXVzICogbWl4KDEuMywgMC42NSwgZm9jdXMpO1xuICAgIGZsb2F0IHN0YXJDb3JlID0gZXhwKC1wb3cociAvIChzdGFyUiAqIDAuNDgpLCAyLjApKTtcbiAgICBmbG9hdCBzdGFySGFsbyA9IGV4cCgtcG93KHIgLyAoc3RhclIgKiAyLjIpLCAxLjIpKTtcbiAgICAvLyBEcmFtYXRpYyA0LXBvaW50IEpXU1Qtc3R5bGUgc3BhcmtsZSBzcGlrZXMgd2hlbiBuZWFyIGNyaXRpY2FsIGN1cnZlXG4gICAgZmxvYXQgc3AxID0gZXhwKC1hYnMoZC55KSAvIChzdGFyUiAqIDAuMTgpKSAqIGV4cCgtYWJzKGQueCkgLyAoc3RhclIgKiA2LjUpKTtcbiAgICBmbG9hdCBzcDIgPSBleHAoLWFicyhkLngpIC8gKHN0YXJSICogMC4xOCkpICogZXhwKC1hYnMoZC55KSAvIChzdGFyUiAqIDYuNSkpO1xuICAgIGZsb2F0IHR3aW5rbGUgPSAwLjg4ICsgMC4xMiAqIHNpbih0aW1lICogNC4yKTtcbiAgICBmbG9hdCBzdGFyQm9vc3QgPSBtaXgoMC4yMiwgMy4xLCBwb3coZm9jdXMsIDIuMikpICogdHdpbmtsZTtcbiAgICB2ZWMzIGhvc3RDb2wgPSB2ZWMzKDAuMjIsIDAuNzgsIDEuMCkgKiBob3N0ICogbWl4KDAuNSwgMS4zLCBmb2N1cyk7XG4gICAgdmVjMyBzdGFyQ29sID0gbWl4KHZlYzMoMC41NSwgMC45NSwgMS4wKSwgdmVjMygxLjAsIDAuOTcsIDAuODQpLCBzdGFyQ29yZSlcbiAgICAgICogKHN0YXJDb3JlICogMi42ICsgc3RhckhhbG8gKiAwLjk1ICsgKHNwMSArIHNwMikgKiAxLjE1ICogZm9jdXMpICogc3RhckJvb3N0O1xuICAgIHJldHVybiBob3N0Q29sICsgc3RhckNvbDtcbiAgfSBlbHNlIHtcbiAgICAvLyBUaW1lLURlbGF5ZWQgU3VwZXJub3ZhOiBwaGFzZSBkZXBlbmRzIG9uIEZlcm1hdCBhcnJpdmFsIHRpbWUgdGF1KHRoZXRhKSFcbiAgICBmbG9hdCBSID0gdVNvdXJjZVJhZGl1cyAqIG1peCgxLjUsIDAuODIsIGZvY3VzKTtcbiAgICBmbG9hdCBjb3JlID0gZXhwKC1wb3cociAvIChSICogMC41KSwgMi4wKSk7XG4gICAgZmxvYXQgaGFsbyA9IGV4cCgtcG93KHIgLyAoUiAqIDEuOCksIDEuMikpO1xuXG4gICAgLy8gRmVybWF0IGFycml2YWwgdGltZSBzdXJmYWNlIHRhdSA9IDAuNSp8dGhldGEgLSBiZXRhfF4yIC0gcHNpKHRoZXRhKVxuICAgIHZlYzIgZGlmZiA9IHRoZXRhIC0gYmV0YTtcbiAgICBmbG9hdCBwc2kgPSBjYWxjUG90ZW50aWFsKHRoZXRhLCB1Q2x1c3RlcjAsIHVDbHVzdGVyMEFuZ2xlKTtcbiAgICBmbG9hdCB0YXUgPSAwLjUgKiBkb3QoZGlmZiwgZGlmZikgLSBwc2k7XG5cbiAgICAvLyBTdGFnZ2VyZWQgcmVwZWF0aW5nIHN1cGVybm92YSB3YXZlIGFjcm9zcyB0aGUgNCBpbWFnZXNcbiAgICBmbG9hdCBwaGFzZSA9IGZyYWN0KHRpbWUgKiAwLjM0IC0gdGF1ICogMTQuMCk7XG4gICAgZmxvYXQgcHVsc2UgPSBwb3cobWF4KDAuMCwgc2luKHBoYXNlICogMy4xNDE1OTI2NSkpLCAyLjIpO1xuICAgIGZsb2F0IHdhdmUgPSAwLjI1ICsgMS40NSAqIHB1bHNlO1xuXG4gICAgdmVjMyBzbkNvbCA9IG1peCh2ZWMzKDAuMjUsIDAuODIsIDEuMCksIHZlYzMoMS4wLCAwLjk2LCAwLjc4KSwgY2xhbXAoY29yZSAqIHB1bHNlLCAwLjAsIDEuMCkpO1xuICAgIHJldHVybiBzbkNvbCAqIChjb3JlICogMi4xICsgaGFsbyAqIDAuODUpICogd2F2ZSAqIGJyaWdodG5lc3NCb29zdDtcbiAgfVxufVxuXG52b2lkIG1haW4oKSB7XG4gIC8vIENvdmVyLWZpdCBiYWNrZ3JvdW5kIGRlZXAtZmllbGQgdGV4dHVyZVxuICB2ZWMyIHV2ID0gdlV2O1xuICB2ZWMzIGJnID0gdmVjMygwLjAyLCAwLjAzLCAwLjA4KTtcbiAgaWYgKHVIYXNCZyA+IDAuNSkge1xuICAgIGZsb2F0IHNjcmVlbkFzcGVjdCA9IHVSZXNvbHV0aW9uLnggLyBtYXgoMS4wLCB1UmVzb2x1dGlvbi55KTtcbiAgICBmbG9hdCB0ZXhBc3BlY3QgPSAyLjA7IC8vIDIwNDh4MTAyNFxuICAgIHZlYzIgYmdVdiA9IHV2O1xuICAgIGlmIChzY3JlZW5Bc3BlY3QgPiB0ZXhBc3BlY3QpIHtcbiAgICAgIGZsb2F0IHNjYWxlID0gdGV4QXNwZWN0IC8gc2NyZWVuQXNwZWN0O1xuICAgICAgYmdVdi55ID0gKGJnVXYueSAtIDAuNSkgKiBzY2FsZSArIDAuNTtcbiAgICB9IGVsc2Uge1xuICAgICAgZmxvYXQgc2NhbGUgPSBzY3JlZW5Bc3BlY3QgLyB0ZXhBc3BlY3Q7XG4gICAgICBiZ1V2LnggPSAoYmdVdi54IC0gMC41KSAqIHNjYWxlICsgMC41O1xuICAgIH1cbiAgICBiZyA9IHRleHR1cmUodUJnVGV4LCBiZ1V2KS5yZ2IgKiAwLjgyO1xuICB9XG5cbiAgLy8gQ29udmVydCBwaXhlbCB0byBub3JtYWxpemVkIG9ic2VydmF0b3J5IGNvb3JkaW5hdGVzIChzaG9ydGVyIHNpZGUgPSBbLTEsIDFdKVxuICBmbG9hdCBtaW5EaW0gPSBtaW4odVJlc29sdXRpb24ueCwgdVJlc29sdXRpb24ueSk7XG4gIHZlYzIgdGhldGEgPSAoZ2xfRnJhZ0Nvb3JkLnh5IC0gMC41ICogdVJlc29sdXRpb24pIC8gKDAuNSAqIG1pbkRpbSk7XG4gIC8vIEZsaXAgWSBzbyArWSBpcyBkb3dud2FyZCBtYXRjaGluZyAyRCBjYW52YXMgb3ZlcmxheVxuICB0aGV0YS55ID0gLXRoZXRhLnk7XG5cbiAgLy8gRXZhbHVhdGUgZ3Jhdml0YXRpb25hbCBkZWZsZWN0aW9uIGFscGhhKHRoZXRhKVxuICB2ZWMyIGFscGhhID0gY2FsY0RlZmxlY3Rpb24odGhldGEsIHVDbHVzdGVyMCwgdUNsdXN0ZXIwQW5nbGUpO1xuICBpZiAodUNsdXN0ZXJDb3VudCA+IDEpIHtcbiAgICBhbHBoYSArPSBjYWxjRGVmbGVjdGlvbih0aGV0YSwgdUNsdXN0ZXIxLCB1Q2x1c3RlcjFBbmdsZSk7XG4gIH1cbiAgdmVjMiBiZXRhID0gdGhldGEgLSBhbHBoYTtcblxuICAvLyBTdWJ0bGUgYmFja2dyb3VuZCBzdGFyZmllbGQgbGVuc2luZyBhcm91bmQgdGhlIGNsdXN0ZXIgKG1pY3JvLWRpc3RvcnRpb24pXG4gIHZlYzIgYmdXYXJwVXYgPSBjbGFtcCh1diAtIGFscGhhICogMC4wMzUsIDAuMDAyLCAwLjk5OCk7XG4gIGlmICh1SGFzQmcgPiAwLjUpIHtcbiAgICBmbG9hdCBzY3JlZW5Bc3BlY3QgPSB1UmVzb2x1dGlvbi54IC8gbWF4KDEuMCwgdVJlc29sdXRpb24ueSk7XG4gICAgZmxvYXQgdGV4QXNwZWN0ID0gMi4wO1xuICAgIHZlYzIgYlV2ID0gYmdXYXJwVXY7XG4gICAgaWYgKHNjcmVlbkFzcGVjdCA+IHRleEFzcGVjdCkge1xuICAgICAgZmxvYXQgc2NhbGUgPSB0ZXhBc3BlY3QgLyBzY3JlZW5Bc3BlY3Q7XG4gICAgICBiVXYueSA9IChiVXYueSAtIDAuNSkgKiBzY2FsZSArIDAuNTtcbiAgICB9IGVsc2Uge1xuICAgICAgZmxvYXQgc2NhbGUgPSBzY3JlZW5Bc3BlY3QgLyB0ZXhBc3BlY3Q7XG4gICAgICBiVXYueCA9IChiVXYueCAtIDAuNSkgKiBzY2FsZSArIDAuNTtcbiAgICB9XG4gICAgYmcgPSB0ZXh0dXJlKHVCZ1RleCwgYlV2KS5yZ2IgKiAwLjg1O1xuICB9XG5cbiAgLy8gRXZhbHVhdGUgbGVuc2VkIGRpc3RhbnQgc291cmNlXG4gIHZlYzMgbGVuc2VkID0gZXZhbFNvdXJjZShiZXRhLCB0aGV0YSwgdVRpbWUsIHVGb2N1cyk7XG5cbiAgLy8gQWxzbyBzaG93IGEgdmVyeSBmYWludCB1bmxlbnNlZCBnaG9zdCBjdWUgYXQgdGhlIHRydWUgc291cmNlIHBvc2l0aW9uIHdoZW4gbWlzYWxpZ25lZFxuICAvLyBzbyBzdHVkZW50cyBjYW4gc3BvdCB0aGUgZGlzdGFudCBnYWxheHkvc3RhciB0aGV5IGFyZSB0cnlpbmcgdG8gbWFnbmlmeSFcbiAgZmxvYXQgZGlzdFRydWUgPSBsZW5ndGgodGhldGEgLSB1U291cmNlUG9zKTtcbiAgZmxvYXQgY3VlUiA9IG1heCgwLjAyMiwgdVNvdXJjZVJhZGl1cyAqIDEuMTUpO1xuICBmbG9hdCBjdWVHbG93ID0gZXhwKC1wb3coZGlzdFRydWUgLyBjdWVSLCAyLjApKSAqICgxLjAgLSB1Rm9jdXMgKiAwLjg1KSAqIDAuMzI7XG4gIHZlYzMgY3VlQ29sID0gdVNvdXJjZUNvbG9yICogY3VlR2xvdztcblxuICAvLyBTdWJ0bGUgYW1iaWVudCBnb2xkZW4gY2x1c3RlciBoYWxvIGluIFdlYkdMIGZvciBzZWFtbGVzcyBpbnRlZ3JhdGlvbiB3aXRoIHNwcml0ZVxuICB2ZWMzIGNsdXN0ZXJHbG93ID0gdmVjMygwLjApO1xuICBmbG9hdCBkMCA9IGxlbmd0aCh0aGV0YSAtIHVDbHVzdGVyMC54eSk7XG4gIGNsdXN0ZXJHbG93ICs9IHZlYzMoMS4wLCAwLjcyLCAwLjI1KSAqIGV4cCgtZDAgLyAodUNsdXN0ZXIwLnogKiAwLjc1KSkgKiAwLjI4O1xuICBpZiAodUNsdXN0ZXJDb3VudCA+IDEpIHtcbiAgICBmbG9hdCBkMSA9IGxlbmd0aCh0aGV0YSAtIHVDbHVzdGVyMS54eSk7XG4gICAgY2x1c3Rlckdsb3cgKz0gdmVjMygxLjAsIDAuNzIsIDAuMjUpICogZXhwKC1kMSAvICh1Q2x1c3RlcjEueiAqIDAuNzUpKSAqIDAuMjg7XG4gIH1cblxuICAvLyBSZWZyYWN0aW9uIHNwYXJrbGUgZmxhc2ggb24gbG9ja1xuICB2ZWMzIGZsYXNoQ29sID0gdmVjMygwLjU1LCAwLjk0LCAxLjApICogdUZsYXNoICogKDAuMzUgKyBsZW5ndGgobGVuc2VkKSAqIDAuNDUpO1xuXG4gIHZlYzMgY29sb3IgPSBiZyArIGN1ZUNvbCArIGxlbnNlZCArIGNsdXN0ZXJHbG93ICsgZmxhc2hDb2w7XG5cbiAgLy8gR2VudGxlIHZpZ25ldHRlIHRvIGZyYW1lIHRoZSBvYnNlcnZhdG9yeSB2aWV3cG9ydFxuICBmbG9hdCB2aWcgPSAxLjAgLSAwLjI4ICogZG90KHV2IC0gMC41LCB1diAtIDAuNSk7XG4gIGNvbG9yICo9IHZpZztcblxuICAvLyBGaWxtaWMgc29mdCBjbGFtcCB0byBwcmVzZXJ2ZSBlbGVjdHJpYyBjeWFuICYgZ29sZGVuIGhpZ2hsaWdodHNcbiAgY29sb3IgPSBjb2xvciAvICgxLjAgKyBjb2xvciAqIDAuMjgpO1xuXG4gIGZyYWdDb2xvciA9IHZlYzQoY29sb3IsIDEuMCk7XG59XG5gO1xuXG5leHBvcnQgY2xhc3MgV2ViR0xMZW5zUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgZ2w6IFdlYkdMMlJlbmRlcmluZ0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwcm9ncmFtOiBXZWJHTFByb2dyYW0gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZ1RleDogV2ViR0xUZXh0dXJlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaGFzQmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBjb250ZXh0TG9zdCA9IGZhbHNlO1xuICBwcml2YXRlIHVuaWZvcm1zOiBSZWNvcmQ8c3RyaW5nLCBXZWJHTFVuaWZvcm1Mb2NhdGlvbiB8IG51bGw+ID0ge307XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIHRoaXMuaW5pdEdMKCk7XG5cbiAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLmNvbnRleHRMb3N0ID0gdHJ1ZTtcbiAgICB9KTtcbiAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0cmVzdG9yZWQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNvbnRleHRMb3N0ID0gZmFsc2U7XG4gICAgICB0aGlzLmluaXRHTCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBpbml0R0woKTogdm9pZCB7XG4gICAgY29uc3QgZ2wgPSB0aGlzLmNhbnZhcy5nZXRDb250ZXh0KCd3ZWJnbDInLCB7XG4gICAgICBhbHBoYTogZmFsc2UsXG4gICAgICBhbnRpYWxpYXM6IGZhbHNlLFxuICAgICAgcG93ZXJQcmVmZXJlbmNlOiAnaGlnaC1wZXJmb3JtYW5jZScsXG4gICAgfSk7XG4gICAgaWYgKCFnbCkge1xuICAgICAgdGhpcy5nbCA9IG51bGw7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuZ2wgPSBnbDtcblxuICAgIGNvbnN0IHZzID0gdGhpcy5jb21waWxlKGdsLCBnbC5WRVJURVhfU0hBREVSLCBWRVJUX1NSQyk7XG4gICAgY29uc3QgZnMgPSB0aGlzLmNvbXBpbGUoZ2wsIGdsLkZSQUdNRU5UX1NIQURFUiwgRlJBR19TUkMpO1xuICAgIGlmICghdnMgfHwgIWZzKSByZXR1cm47XG5cbiAgICBjb25zdCBwcm9nID0gZ2wuY3JlYXRlUHJvZ3JhbSgpO1xuICAgIGlmICghcHJvZykgcmV0dXJuO1xuICAgIGdsLmF0dGFjaFNoYWRlcihwcm9nLCB2cyk7XG4gICAgZ2wuYXR0YWNoU2hhZGVyKHByb2csIGZzKTtcbiAgICBnbC5saW5rUHJvZ3JhbShwcm9nKTtcbiAgICBpZiAoIWdsLmdldFByb2dyYW1QYXJhbWV0ZXIocHJvZywgZ2wuTElOS19TVEFUVVMpKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdXZWJHTDIgbGluayBlcnJvcjonLCBnbC5nZXRQcm9ncmFtSW5mb0xvZyhwcm9nKSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMucHJvZ3JhbSA9IHByb2c7XG5cbiAgICBjb25zdCBuYW1lcyA9IFtcbiAgICAgICd1QmdUZXgnLFxuICAgICAgJ3VIYXNCZycsXG4gICAgICAndVJlc29sdXRpb24nLFxuICAgICAgJ3VUaW1lJyxcbiAgICAgICd1Q2x1c3RlckNvdW50JyxcbiAgICAgICd1Q2x1c3RlcjAnLFxuICAgICAgJ3VDbHVzdGVyMEFuZ2xlJyxcbiAgICAgICd1Q2x1c3RlcjEnLFxuICAgICAgJ3VDbHVzdGVyMUFuZ2xlJyxcbiAgICAgICd1U291cmNlUG9zJyxcbiAgICAgICd1U291cmNlUmFkaXVzJyxcbiAgICAgICd1U291cmNlQ29sb3InLFxuICAgICAgJ3VTb3VyY2VLaW5kJyxcbiAgICAgICd1Rm9jdXMnLFxuICAgICAgJ3VGbGFzaCcsXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IG4gb2YgbmFtZXMpIHtcbiAgICAgIHRoaXMudW5pZm9ybXNbbl0gPSBnbC5nZXRVbmlmb3JtTG9jYXRpb24ocHJvZywgbik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjb21waWxlKFxuICAgIGdsOiBXZWJHTDJSZW5kZXJpbmdDb250ZXh0LFxuICAgIHR5cGU6IG51bWJlcixcbiAgICBzcmM6IHN0cmluZ1xuICApOiBXZWJHTFNoYWRlciB8IG51bGwge1xuICAgIGNvbnN0IHNoID0gZ2wuY3JlYXRlU2hhZGVyKHR5cGUpO1xuICAgIGlmICghc2gpIHJldHVybiBudWxsO1xuICAgIGdsLnNoYWRlclNvdXJjZShzaCwgc3JjKTtcbiAgICBnbC5jb21waWxlU2hhZGVyKHNoKTtcbiAgICBpZiAoIWdsLmdldFNoYWRlclBhcmFtZXRlcihzaCwgZ2wuQ09NUElMRV9TVEFUVVMpKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdTaGFkZXIgY29tcGlsZSBlcnJvcjonLCBnbC5nZXRTaGFkZXJJbmZvTG9nKHNoKSk7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gICAgcmV0dXJuIHNoO1xuICB9XG5cbiAgcHVibGljIHNldEJhY2tncm91bmRJbWFnZShpbWc6IEhUTUxJbWFnZUVsZW1lbnQpOiB2b2lkIHtcbiAgICBjb25zdCBnbCA9IHRoaXMuZ2w7XG4gICAgaWYgKCFnbCkgcmV0dXJuO1xuICAgIGNvbnN0IHRleCA9IGdsLmNyZWF0ZVRleHR1cmUoKTtcbiAgICBpZiAoIXRleCkgcmV0dXJuO1xuICAgIGdsLmJpbmRUZXh0dXJlKGdsLlRFWFRVUkVfMkQsIHRleCk7XG4gICAgZ2wucGl4ZWxTdG9yZWkoZ2wuVU5QQUNLX0ZMSVBfWV9XRUJHTCwgMSk7XG4gICAgZ2wudGV4SW1hZ2UyRChnbC5URVhUVVJFXzJELCAwLCBnbC5SR0JBLCBnbC5SR0JBLCBnbC5VTlNJR05FRF9CWVRFLCBpbWcpO1xuICAgIGdsLnRleFBhcmFtZXRlcmkoZ2wuVEVYVFVSRV8yRCwgZ2wuVEVYVFVSRV9NSU5fRklMVEVSLCBnbC5MSU5FQVJfTUlQTUFQX0xJTkVBUik7XG4gICAgZ2wudGV4UGFyYW1ldGVyaShnbC5URVhUVVJFXzJELCBnbC5URVhUVVJFX01BR19GSUxURVIsIGdsLkxJTkVBUik7XG4gICAgZ2wudGV4UGFyYW1ldGVyaShnbC5URVhUVVJFXzJELCBnbC5URVhUVVJFX1dSQVBfUywgZ2wuQ0xBTVBfVE9fRURHRSk7XG4gICAgZ2wudGV4UGFyYW1ldGVyaShnbC5URVhUVVJFXzJELCBnbC5URVhUVVJFX1dSQVBfVCwgZ2wuQ0xBTVBfVE9fRURHRSk7XG4gICAgZ2wuZ2VuZXJhdGVNaXBtYXAoZ2wuVEVYVFVSRV8yRCk7XG4gICAgdGhpcy5iZ1RleCA9IHRleDtcbiAgICB0aGlzLmhhc0JnID0gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIsIGRwcjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3Iod2lkdGggKiBkcHIpKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcihoZWlnaHQgKiBkcHIpKTtcbiAgICBpZiAodGhpcy5jYW52YXMud2lkdGggIT09IHcgfHwgdGhpcy5jYW52YXMuaGVpZ2h0ICE9PSBoKSB7XG4gICAgICB0aGlzLmNhbnZhcy53aWR0aCA9IHc7XG4gICAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBoO1xuICAgIH1cbiAgICBpZiAodGhpcy5nbCkge1xuICAgICAgdGhpcy5nbC52aWV3cG9ydCgwLCAwLCB3LCBoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKFxuICAgIHRpbWU6IG51bWJlcixcbiAgICBjbHVzdGVyczogQ2x1c3RlckNvbmZpZ1tdLFxuICAgIHNvdXJjZTogU291cmNlQ29uZmlnLFxuICAgIGZvY3VzOiBudW1iZXIsXG4gICAgZmxhc2g6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBnbCA9IHRoaXMuZ2w7XG4gICAgaWYgKCFnbCB8fCAhdGhpcy5wcm9ncmFtIHx8IHRoaXMuY29udGV4dExvc3QpIHJldHVybjtcblxuICAgIGdsLnVzZVByb2dyYW0odGhpcy5wcm9ncmFtKTtcbiAgICBnbC51bmlmb3JtMmYodGhpcy51bmlmb3Jtcy51UmVzb2x1dGlvbiwgdGhpcy5jYW52YXMud2lkdGgsIHRoaXMuY2FudmFzLmhlaWdodCk7XG4gICAgZ2wudW5pZm9ybTFmKHRoaXMudW5pZm9ybXMudVRpbWUsIHRpbWUpO1xuXG4gICAgZ2wuYWN0aXZlVGV4dHVyZShnbC5URVhUVVJFMCk7XG4gICAgZ2wuYmluZFRleHR1cmUoZ2wuVEVYVFVSRV8yRCwgdGhpcy5iZ1RleCk7XG4gICAgZ2wudW5pZm9ybTFpKHRoaXMudW5pZm9ybXMudUJnVGV4LCAwKTtcbiAgICBnbC51bmlmb3JtMWYodGhpcy51bmlmb3Jtcy51SGFzQmcsIHRoaXMuaGFzQmcgPyAxIDogMCk7XG5cbiAgICBjb25zdCBjb3VudCA9IE1hdGgubWluKDIsIGNsdXN0ZXJzLmxlbmd0aCk7XG4gICAgZ2wudW5pZm9ybTFpKHRoaXMudW5pZm9ybXMudUNsdXN0ZXJDb3VudCwgY291bnQpO1xuXG4gICAgaWYgKGNvdW50ID4gMCkge1xuICAgICAgY29uc3QgYzAgPSBjbHVzdGVyc1swXTtcbiAgICAgIGdsLnVuaWZvcm00ZihcbiAgICAgICAgdGhpcy51bmlmb3Jtcy51Q2x1c3RlcjAsXG4gICAgICAgIGMwLngsXG4gICAgICAgIGMwLnksXG4gICAgICAgIG1hc3NUb0VpbnN0ZWluUmFkaXVzKGMwLm1hc3MpLFxuICAgICAgICBjMC5lbGxpcHRpY2l0eVxuICAgICAgKTtcbiAgICAgIGdsLnVuaWZvcm0xZih0aGlzLnVuaWZvcm1zLnVDbHVzdGVyMEFuZ2xlLCBjMC5hbmdsZSk7XG4gICAgfVxuICAgIGlmIChjb3VudCA+IDEpIHtcbiAgICAgIGNvbnN0IGMxID0gY2x1c3RlcnNbMV07XG4gICAgICBnbC51bmlmb3JtNGYoXG4gICAgICAgIHRoaXMudW5pZm9ybXMudUNsdXN0ZXIxLFxuICAgICAgICBjMS54LFxuICAgICAgICBjMS55LFxuICAgICAgICBtYXNzVG9FaW5zdGVpblJhZGl1cyhjMS5tYXNzKSxcbiAgICAgICAgYzEuZWxsaXB0aWNpdHlcbiAgICAgICk7XG4gICAgICBnbC51bmlmb3JtMWYodGhpcy51bmlmb3Jtcy51Q2x1c3RlcjFBbmdsZSwgYzEuYW5nbGUpO1xuICAgIH0gZWxzZSB7XG4gICAgICBnbC51bmlmb3JtNGYodGhpcy51bmlmb3Jtcy51Q2x1c3RlcjEsIDEwLCAxMCwgMC4wMDEsIDApO1xuICAgICAgZ2wudW5pZm9ybTFmKHRoaXMudW5pZm9ybXMudUNsdXN0ZXIxQW5nbGUsIDApO1xuICAgIH1cblxuICAgIGdsLnVuaWZvcm0yZih0aGlzLnVuaWZvcm1zLnVTb3VyY2VQb3MsIHNvdXJjZS54LCBzb3VyY2UueSk7XG4gICAgZ2wudW5pZm9ybTFmKHRoaXMudW5pZm9ybXMudVNvdXJjZVJhZGl1cywgc291cmNlLnJhZGl1cyk7XG4gICAgZ2wudW5pZm9ybTNmKFxuICAgICAgdGhpcy51bmlmb3Jtcy51U291cmNlQ29sb3IsXG4gICAgICBzb3VyY2UuY29sb3JbMF0sXG4gICAgICBzb3VyY2UuY29sb3JbMV0sXG4gICAgICBzb3VyY2UuY29sb3JbMl1cbiAgICApO1xuICAgIGNvbnN0IGtpbmRNYXA6IFJlY29yZDxTb3VyY2VDb25maWdbJ2tpbmQnXSwgbnVtYmVyPiA9IHtcbiAgICAgIGdhbGF4eTogMCxcbiAgICAgIHF1YXNhcjogMSxcbiAgICAgIGFuY2llbnRfc3RhcjogMixcbiAgICAgIHN1cGVybm92YTogMyxcbiAgICB9O1xuICAgIGdsLnVuaWZvcm0xaSh0aGlzLnVuaWZvcm1zLnVTb3VyY2VLaW5kLCBraW5kTWFwW3NvdXJjZS5raW5kXSk7XG4gICAgZ2wudW5pZm9ybTFmKHRoaXMudW5pZm9ybXMudUZvY3VzLCBmb2N1cyk7XG4gICAgZ2wudW5pZm9ybTFmKHRoaXMudW5pZm9ybXMudUZsYXNoLCBmbGFzaCk7XG5cbiAgICBnbC5kcmF3QXJyYXlzKGdsLlRSSUFOR0xFUywgMCwgMyk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IENsdXN0ZXJDb25maWcsIE1pc3Npb25Db25maWcgfSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQge1xuICBnZXRTdXBlcm5vdmFJbWFnZU1hcmtlcnMsXG4gIG1hc3NUb0VpbnN0ZWluUmFkaXVzLFxuICBzcGFjZXRpbWVHcmlkRGlzcGxhY2VtZW50LFxufSBmcm9tICcuLi9vcHRpY3MvbGVuc2luZ01hdGgnO1xuXG5pbnRlcmZhY2UgU3BhcmtsZVBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGh1ZTogJ2N5YW4nIHwgJ2dvbGQnO1xufVxuXG5leHBvcnQgY2xhc3MgT3ZlcmxheVJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSBnb2xkZW5JbWc6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBlbGxpcHRpY2FsSW1nOiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc3BhcmtsZXM6IFNwYXJrbGVQYXJ0aWNsZVtdID0gW107XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJzJEIGNhbnZhcyBjb250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gIH1cblxuICBwdWJsaWMgc2V0U3ByaXRlcyhnb2xkZW46IEhUTUxJbWFnZUVsZW1lbnQsIGVsbGlwdGljYWw6IEhUTUxJbWFnZUVsZW1lbnQpOiB2b2lkIHtcbiAgICB0aGlzLmdvbGRlbkltZyA9IGdvbGRlbjtcbiAgICB0aGlzLmVsbGlwdGljYWxJbWcgPSBlbGxpcHRpY2FsO1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlciwgZHByOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLndpZHRoID0gd2lkdGg7XG4gICAgdGhpcy5oZWlnaHQgPSBoZWlnaHQ7XG4gICAgdGhpcy5kcHIgPSBkcHI7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHdpZHRoICogZHByKSk7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcihoZWlnaHQgKiBkcHIpKTtcbiAgfVxuXG4gIHB1YmxpYyBub3JtVG9TY3JlZW4obng6IG51bWJlciwgbnk6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1pbih0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjU7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMud2lkdGggKiAwLjUgKyBueCAqIHNjYWxlLFxuICAgICAgeTogdGhpcy5oZWlnaHQgKiAwLjUgKyBueSAqIHNjYWxlLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgc2NyZWVuVG9Ob3JtKHN4OiBudW1iZXIsIHN5OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IHNjYWxlID0gTWF0aC5taW4odGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC41O1xuICAgIHJldHVybiB7XG4gICAgICB4OiAoc3ggLSB0aGlzLndpZHRoICogMC41KSAvIHNjYWxlLFxuICAgICAgeTogKHN5IC0gdGhpcy5oZWlnaHQgKiAwLjUpIC8gc2NhbGUsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzcGF3blJlZnJhY3Rpb25CdXJzdChjeDogbnVtYmVyLCBjeTogbnVtYmVyLCByYWRpdXNOb3JtOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjb3VudCA9IDI4O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYSA9IChpIC8gY291bnQpICogTWF0aC5QSSAqIDIgKyBNYXRoLnJhbmRvbSgpICogMC4yNTtcbiAgICAgIGNvbnN0IHIgPSByYWRpdXNOb3JtICogKDAuODUgKyBNYXRoLnJhbmRvbSgpICogMC4zNSk7XG4gICAgICBjb25zdCBzcGVlZCA9IDAuMDggKyBNYXRoLnJhbmRvbSgpICogMC4yMjtcbiAgICAgIHRoaXMuc3BhcmtsZXMucHVzaCh7XG4gICAgICAgIHg6IGN4ICsgTWF0aC5jb3MoYSkgKiByLFxuICAgICAgICB5OiBjeSArIE1hdGguc2luKGEpICogcixcbiAgICAgICAgdng6IE1hdGguY29zKGEpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqIHNwZWVkLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjc1ICsgTWF0aC5yYW5kb20oKSAqIDAuNTUsXG4gICAgICAgIHNpemU6IDUgKyBNYXRoLnJhbmRvbSgpICogOCxcbiAgICAgICAgaHVlOiBpICUgMyA9PT0gMCA/ICdnb2xkJyA6ICdjeWFuJyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVQYXJ0aWNsZXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5zcGFya2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuc3BhcmtsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgICAgcC52eCAqPSAwLjk2O1xuICAgICAgICBwLnZ5ICo9IDAuOTY7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlcihwYXJhbXM6IHtcbiAgICB0aW1lOiBudW1iZXI7XG4gICAgbWlzc2lvbjogTWlzc2lvbkNvbmZpZztcbiAgICBjbHVzdGVyczogQ2x1c3RlckNvbmZpZ1tdO1xuICAgIHNlbGVjdGVkSW5kZXg6IG51bWJlcjtcbiAgICBmb2N1czogbnVtYmVyO1xuICAgIGxvY2tQcm9ncmVzczogbnVtYmVyO1xuICAgIHNob3dHcmlkOiBib29sZWFuO1xuICAgIHNob3dDcml0aWNhbEN1cnZlOiBib29sZWFuO1xuICAgIGlzVGl0bGU6IGJvb2xlYW47XG4gIH0pOiB2b2lkIHtcbiAgICBjb25zdCB7XG4gICAgICB0aW1lLFxuICAgICAgbWlzc2lvbixcbiAgICAgIGNsdXN0ZXJzLFxuICAgICAgc2VsZWN0ZWRJbmRleCxcbiAgICAgIGZvY3VzLFxuICAgICAgbG9ja1Byb2dyZXNzLFxuICAgICAgc2hvd0dyaWQsXG4gICAgICBzaG93Q3JpdGljYWxDdXJ2ZSxcbiAgICAgIGlzVGl0bGUsXG4gICAgfSA9IHBhcmFtcztcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgLy8gMS4gRHluYW1pYyBXYXJwZWQgU3BhY2V0aW1lIEdyaWRcbiAgICBpZiAoc2hvd0dyaWQpIHtcbiAgICAgIHRoaXMuZHJhd1dhcnBlZFNwYWNldGltZUdyaWQoY3R4LCBjbHVzdGVycyk7XG4gICAgfVxuXG4gICAgLy8gMi4gU3VidGxlIFRhcmdldCBSZXRpY2xlIC8gUGxhY2VtZW50IEhpbnQgd2hlbiBtaXNhbGlnbmVkXG4gICAgaWYgKCFpc1RpdGxlICYmIGZvY3VzIDwgMC44OCkge1xuICAgICAgdGhpcy5kcmF3U291cmNlR3VpZGUoY3R4LCBtaXNzaW9uLCB0aW1lLCBmb2N1cyk7XG4gICAgfVxuXG4gICAgLy8gMy4gQ3JpdGljYWwgQ3VydmUgT3ZlcmxheSAoUmVhbC13b3JsZCBhc3Ryb25vbWVyIHRvb2wpXG4gICAgaWYgKHNob3dDcml0aWNhbEN1cnZlICYmICFpc1RpdGxlKSB7XG4gICAgICB0aGlzLmRyYXdDcml0aWNhbEN1cnZlcyhjdHgsIGNsdXN0ZXJzLCB0aW1lKTtcbiAgICB9XG5cbiAgICAvLyA0LiBGb3JlZ3JvdW5kIEdsb3dpbmcgR29sZGVuIEdhbGF4eSBDbHVzdGVyIFNwcml0ZXNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNsdXN0ZXJzLmxlbmd0aDsgaSsrKSB7XG4gICAgICB0aGlzLmRyYXdDbHVzdGVyU3ByaXRlKFxuICAgICAgICBjdHgsXG4gICAgICAgIGNsdXN0ZXJzW2ldLFxuICAgICAgICBpID09PSBzZWxlY3RlZEluZGV4ICYmICFpc1RpdGxlLFxuICAgICAgICBjbHVzdGVycy5sZW5ndGggPiAxICYmICFpc1RpdGxlLFxuICAgICAgICB0aW1lLFxuICAgICAgICBsb2NrUHJvZ3Jlc3NcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gNS4gU3VwZXJub3ZhIFRpbWUtRGVsYXkgTGFiZWxzIHdoZW4gYWxpZ25lZCBvbiBNaXNzaW9uIDVcbiAgICBpZiAoXG4gICAgICAhaXNUaXRsZSAmJlxuICAgICAgbWlzc2lvbi5zaG93VGltZURlbGF5cyAmJlxuICAgICAgZm9jdXMgPj0gMC43MiAmJlxuICAgICAgY2x1c3RlcnMubGVuZ3RoID4gMFxuICAgICkge1xuICAgICAgdGhpcy5kcmF3U3VwZXJub3ZhTGFiZWxzKGN0eCwgY2x1c3RlcnNbMF0sIGZvY3VzKTtcbiAgICB9XG5cbiAgICAvLyA2LiBTcGFya2xlIFJlZnJhY3Rpb24gUGFydGljbGVzXG4gICAgdGhpcy5kcmF3U3BhcmtsZXMoY3R4KTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdXYXJwZWRTcGFjZXRpbWVHcmlkKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGNsdXN0ZXJzOiBDbHVzdGVyQ29uZmlnW11cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgbWluRGltID0gTWF0aC5taW4odGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuICAgIGNvbnN0IGhhbGZTY2FsZSA9IG1pbkRpbSAqIDAuNTtcbiAgICBjb25zdCBtYXhYID0gKHRoaXMud2lkdGggLyBtaW5EaW0pICsgMC4xMjtcbiAgICBjb25zdCBtYXhZID0gKHRoaXMuaGVpZ2h0IC8gbWluRGltKSArIDAuMTI7XG4gICAgY29uc3Qgc3RlcCA9IDAuMTQ7XG4gICAgY29uc3Qgc3ViU3RlcHMgPSAzMjtcblxuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuXG4gICAgLy8gVmVydGljYWwgc3BhY2V0aW1lIGxpbmVzXG4gICAgZm9yIChsZXQgZ3ggPSAtTWF0aC5jZWlsKG1heFggLyBzdGVwKSAqIHN0ZXA7IGd4IDw9IG1heFg7IGd4ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGxldCBtYXhTdHJhaW4gPSAwO1xuICAgICAgZm9yIChsZXQgaiA9IDA7IGogPD0gc3ViU3RlcHM7IGorKykge1xuICAgICAgICBjb25zdCBneSA9IC1tYXhZICsgKGogLyBzdWJTdGVwcykgKiAobWF4WSAqIDIpO1xuICAgICAgICBjb25zdCBkaXNwID0gc3BhY2V0aW1lR3JpZERpc3BsYWNlbWVudChneCwgZ3ksIGNsdXN0ZXJzKTtcbiAgICAgICAgaWYgKGRpc3Auc3RyYWluID4gbWF4U3RyYWluKSBtYXhTdHJhaW4gPSBkaXNwLnN0cmFpbjtcbiAgICAgICAgY29uc3Qgc3ggPSB0aGlzLndpZHRoICogMC41ICsgKGd4ICsgZGlzcC5keCkgKiBoYWxmU2NhbGU7XG4gICAgICAgIGNvbnN0IHN5ID0gdGhpcy5oZWlnaHQgKiAwLjUgKyAoZ3kgKyBkaXNwLmR5KSAqIGhhbGZTY2FsZTtcbiAgICAgICAgaWYgKGogPT09IDApIGN0eC5tb3ZlVG8oc3gsIHN5KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHN4LCBzeSk7XG4gICAgICB9XG4gICAgICBjb25zdCBhbHBoYSA9IDAuMDggKyBtYXhTdHJhaW4gKiAwLjE2O1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMTE2LCAyMDYsIDI1NSwgJHthbHBoYS50b0ZpeGVkKDMpfSlgO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIEhvcml6b250YWwgc3BhY2V0aW1lIGxpbmVzXG4gICAgZm9yIChsZXQgZ3kgPSAtTWF0aC5jZWlsKG1heFkgLyBzdGVwKSAqIHN0ZXA7IGd5IDw9IG1heFk7IGd5ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGxldCBtYXhTdHJhaW4gPSAwO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3ViU3RlcHM7IGkrKykge1xuICAgICAgICBjb25zdCBneCA9IC1tYXhYICsgKGkgLyBzdWJTdGVwcykgKiAobWF4WCAqIDIpO1xuICAgICAgICBjb25zdCBkaXNwID0gc3BhY2V0aW1lR3JpZERpc3BsYWNlbWVudChneCwgZ3ksIGNsdXN0ZXJzKTtcbiAgICAgICAgaWYgKGRpc3Auc3RyYWluID4gbWF4U3RyYWluKSBtYXhTdHJhaW4gPSBkaXNwLnN0cmFpbjtcbiAgICAgICAgY29uc3Qgc3ggPSB0aGlzLndpZHRoICogMC41ICsgKGd4ICsgZGlzcC5keCkgKiBoYWxmU2NhbGU7XG4gICAgICAgIGNvbnN0IHN5ID0gdGhpcy5oZWlnaHQgKiAwLjUgKyAoZ3kgKyBkaXNwLmR5KSAqIGhhbGZTY2FsZTtcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oc3gsIHN5KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHN4LCBzeSk7XG4gICAgICB9XG4gICAgICBjb25zdCBhbHBoYSA9IDAuMDggKyBtYXhTdHJhaW4gKiAwLjE2O1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMTE2LCAyMDYsIDI1NSwgJHthbHBoYS50b0ZpeGVkKDMpfSlgO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NvdXJjZUd1aWRlKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIG1pc3Npb246IE1pc3Npb25Db25maWcsXG4gICAgdGltZTogbnVtYmVyLFxuICAgIGZvY3VzOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcG9zID0gdGhpcy5ub3JtVG9TY3JlZW4obWlzc2lvbi5zb3VyY2UueCwgbWlzc2lvbi5zb3VyY2UueSk7XG4gICAgY29uc3QgcHVsc2UgPSAxICsgMC4xMiAqIE1hdGguc2luKHRpbWUgKiAzLjApO1xuICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMC4xMiwgKDEgLSBmb2N1cykgKiAwLjU1KTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShwb3MueCwgcG9zLnkpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDkyLCAyMjUsIDI1NSwgJHthbHBoYS50b0ZpeGVkKDMpfSlgO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjQ7XG4gICAgY3R4LnNldExpbmVEYXNoKFs0LCA1XSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgMCwgMTggKiBwdWxzZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gU21hbGwgY3Jpc3AgbGFiZWxcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZic7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDE2NiwgMjQ0LCAyNTUsICR7KGFscGhhICsgMC4xNSkudG9GaXhlZCgzKX0pYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY29uc3QgbGFiZWwgPVxuICAgICAgbWlzc2lvbi5zb3VyY2Uua2luZCA9PT0gJ2FuY2llbnRfc3RhcidcbiAgICAgICAgPyAnRkFJTlQgQU5DSUVOVCBTVEFSJ1xuICAgICAgICA6IG1pc3Npb24uc291cmNlLmtpbmQgPT09ICdxdWFzYXInXG4gICAgICAgICAgPyAnRElTVEFOVCBRVUFTQVInXG4gICAgICAgICAgOiBtaXNzaW9uLnNvdXJjZS5raW5kID09PSAnc3VwZXJub3ZhJ1xuICAgICAgICAgICAgPyAnRElTVEFOVCBTVVBFUk5PVkEnXG4gICAgICAgICAgICA6ICdESVNUQU5UIEdBTEFYWSc7XG4gICAgY3R4LmZpbGxUZXh0KGxhYmVsLCAwLCAzMik7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NyaXRpY2FsQ3VydmVzKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGNsdXN0ZXJzOiBDbHVzdGVyQ29uZmlnW10sXG4gICAgdGltZTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGhhbGZTY2FsZSA9IE1hdGgubWluKHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuNTtcbiAgICBmb3IgKGNvbnN0IGMgb2YgY2x1c3RlcnMpIHtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMubm9ybVRvU2NyZWVuKGMueCwgYy55KTtcbiAgICAgIGNvbnN0IHJQeCA9IG1hc3NUb0VpbnN0ZWluUmFkaXVzKGMubWFzcykgKiBoYWxmU2NhbGU7XG4gICAgICBjb25zdCByeCA9IHJQeCAqICgxICsgYy5lbGxpcHRpY2l0eSAqIDAuNDUpO1xuICAgICAgY29uc3QgcnkgPSByUHggKiAoMSAtIGMuZWxsaXB0aWNpdHkgKiAwLjMyKTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC50cmFuc2xhdGUocG9zLngsIHBvcy55KTtcbiAgICAgIGN0eC5yb3RhdGUoYy5hbmdsZSk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg5MiwgMjQyLCAyNTUsIDAuNzIpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjg7XG4gICAgICBjdHguc2V0TGluZURhc2goWzcsIDVdKTtcbiAgICAgIGN0eC5saW5lRGFzaE9mZnNldCA9IC10aW1lICogMTg7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZSgwLCAwLCByeCwgcnksIDAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAgIGN0eC5yb3RhdGUoLWMuYW5nbGUpO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDExcHggQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE0MCwgMjQyLCAyNTUsIDAuODUpJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC5maWxsVGV4dCgnQ1JJVElDQUwgQ1VSVkUnLCAwLCAtcnkgLSA4KTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2x1c3RlclNwcml0ZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBjOiBDbHVzdGVyQ29uZmlnLFxuICAgIGlzU2VsZWN0ZWQ6IGJvb2xlYW4sXG4gICAgc2hvd0xhYmVsOiBib29sZWFuLFxuICAgIHRpbWU6IG51bWJlcixcbiAgICBsb2NrUHJvZ3Jlc3M6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBwb3MgPSB0aGlzLm5vcm1Ub1NjcmVlbihjLngsIGMueSk7XG4gICAgY29uc3QgaGFsZlNjYWxlID0gTWF0aC5taW4odGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC41O1xuICAgIGNvbnN0IGJhc2VSYWRpdXNQeCA9ICgwLjExICsgYy5tYXNzICogMC4wODUpICogaGFsZlNjYWxlO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKHBvcy54LCBwb3MueSk7XG5cbiAgICAvLyBEcmF3IGdlbmVyYXRlZCBnb2xkZW4gY2x1c3RlciBzcHJpdGUgd2l0aCBhZGRpdGl2ZSBnbG93XG4gICAgY29uc3QgaW1nID1cbiAgICAgIGMuc3ByaXRlID09PSAnZWxsaXB0aWNhbCcgJiYgdGhpcy5lbGxpcHRpY2FsSW1nXG4gICAgICAgID8gdGhpcy5lbGxpcHRpY2FsSW1nXG4gICAgICAgIDogdGhpcy5nb2xkZW5JbWc7XG5cbiAgICBpZiAoaW1nICYmIGltZy5jb21wbGV0ZSAmJiBpbWcubmF0dXJhbFdpZHRoID4gMCkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5yb3RhdGUoYy5hbmdsZSArIHRpbWUgKiAwLjA0KTtcbiAgICAgIGNvbnN0IHN0cmV0Y2hYID0gMSArIGMuZWxsaXB0aWNpdHkgKiAwLjY1O1xuICAgICAgY29uc3Qgc3RyZXRjaFkgPSAxIC0gYy5lbGxpcHRpY2l0eSAqIDAuMjU7XG4gICAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ3NjcmVlbic7XG4gICAgICBjb25zdCBkcmF3VyA9IGJhc2VSYWRpdXNQeCAqIDIuMTUgKiBzdHJldGNoWDtcbiAgICAgIGNvbnN0IGRyYXdIID1cbiAgICAgICAgYmFzZVJhZGl1c1B4ICpcbiAgICAgICAgMi4xNSAqXG4gICAgICAgIChpbWcubmF0dXJhbEhlaWdodCAvIGltZy5uYXR1cmFsV2lkdGgpICpcbiAgICAgICAgc3RyZXRjaFk7XG4gICAgICBjdHguZHJhd0ltYWdlKGltZywgLWRyYXdXICogMC41LCAtZHJhd0ggKiAwLjUsIGRyYXdXLCBkcmF3SCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBGYWxsYmFjayBzb2Z0IGdvbGRlbiByYWRpYWwgZ2xvdyB3aGlsZSBpbWFnZSBsb2Fkc1xuICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgwLCAwLCAyLCAwLCAwLCBiYXNlUmFkaXVzUHgpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjU1LCAyNDgsIDIyMCwgMC45NSknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuMzUsICdyZ2JhKDI1NSwgMTk0LCA3OCwgMC42NSknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1NSwgMTQwLCAzMCwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCBiYXNlUmFkaXVzUHgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gSW50ZXJhY3RpdmUgc2VsZWN0aW9uIC8gZHJhZyBoYW5kbGUgcmluZ1xuICAgIGNvbnN0IHJpbmdSID0gTWF0aC5tYXgoMjgsIGJhc2VSYWRpdXNQeCAqIDAuNzIpO1xuICAgIGlmIChpc1NlbGVjdGVkKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPVxuICAgICAgICBsb2NrUHJvZ3Jlc3MgPiAwLjA1XG4gICAgICAgICAgPyAncmdiYSg5MiwgMjQyLCAxODAsIDAuODUpJ1xuICAgICAgICAgIDogJ3JnYmEoMjU1LCAyMDMsIDEwMiwgMC41MiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMCwgMCwgcmluZ1IsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gTG9jayBwcm9ncmVzcyByYWRpYWwgYXJjXG4gICAgICBpZiAobG9ja1Byb2dyZXNzID4gMC4wMikge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzVjZjJiNCc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAzLjI7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhcbiAgICAgICAgICAwLFxuICAgICAgICAgIDAsXG4gICAgICAgICAgcmluZ1IgKyA1LFxuICAgICAgICAgIC1NYXRoLlBJICogMC41LFxuICAgICAgICAgIC1NYXRoLlBJICogMC41ICsgbG9ja1Byb2dyZXNzICogTWF0aC5QSSAqIDJcbiAgICAgICAgKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChzaG93TGFiZWwpIHtcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMnB4IENoYWtyYVBldGNoLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpc1NlbGVjdGVkID8gJyNmZmNiNjYnIDogJ3JnYmEoMjU1LCAyMjQsIDE2MCwgMC43NSknO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LmZpbGxUZXh0KGMubGFiZWwsIDAsIHJpbmdSICsgMTgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTdXBlcm5vdmFMYWJlbHMoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY2x1c3RlcjogQ2x1c3RlckNvbmZpZyxcbiAgICBmb2N1czogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IG1hcmtlcnMgPSBnZXRTdXBlcm5vdmFJbWFnZU1hcmtlcnMoY2x1c3Rlcik7XG4gICAgY29uc3QgYWxwaGEgPSBNYXRoLm1pbigxLCAoZm9jdXMgLSAwLjcyKSAvIDAuMik7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFNwYWNlTW9ubywgbW9ub3NwYWNlJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgZm9yIChjb25zdCBtIG9mIG1hcmtlcnMpIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLm5vcm1Ub1NjcmVlbihtLngsIG0ueSk7XG4gICAgICBjb25zdCB3ID0gY3R4Lm1lYXN1cmVUZXh0KG0ubGFiZWwpLndpZHRoICsgMTI7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoOCwgMTUsIDM2LCAkeygwLjgyICogYWxwaGEpLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSg5MiwgMjI1LCAyNTUsICR7KDAuNTUgKiBhbHBoYSkudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LnJvdW5kUmVjdChwLnggLSB3ICogMC41LCBwLnkgLSAyNiwgdywgMTgsIDYpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyMTAsIDI0OCwgMjU1LCAke2FscGhhLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHguZmlsbFRleHQobS5sYWJlbCwgcC54LCBwLnkgLSAxMyk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTcGFya2xlcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnNwYXJrbGVzKSB7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLm5vcm1Ub1NjcmVlbihwLngsIHAueSk7XG4gICAgICBjb25zdCB0ID0gcC5saWZlIC8gcC5tYXhMaWZlO1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLnNpbih0ICogTWF0aC5QSSk7XG4gICAgICBjb25zdCBzID0gcC5zaXplICogKDAuNiArIDAuNiAqIGFscGhhKTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC50cmFuc2xhdGUocG9zLngsIHBvcy55KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPVxuICAgICAgICBwLmh1ZSA9PT0gJ2dvbGQnXG4gICAgICAgICAgPyBgcmdiYSgyNTUsIDIxOCwgMTI4LCAke2FscGhhLnRvRml4ZWQoMyl9KWBcbiAgICAgICAgICA6IGByZ2JhKDE0MCwgMjQ1LCAyNTUsICR7YWxwaGEudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgLXMpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oMCwgMCwgcywgMCk7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbygwLCAwLCAwLCBzKTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKDAsIDAsIC1zLCAwKTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKDAsIDAsIDAsIC1zKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuLyoqXG4gKiBPYnNlcnZhdG9yeSBhdWRpbyBlbmdpbmUgY29tYmluaW5nIHRoZSBnZW5lcmF0ZWQgYW1iaWVudCBzcGFjZSBzb3VuZHRyYWNrXG4gKiB3aXRoIGEgbGl2ZSBXZWIgQXVkaW8gaGFybW9uaWMgc3RhcmxpZ2h0IHN5bnRoZXNpemVyIHRoYXQgcmVzb2x2ZXMgaW50byBhXG4gKiBjbGVhciwgcmVzb25hbnQgRC1tYWpvci05IGNob3JkIGFzIHRoZSBwbGF5ZXIgZmluZHMgZ3Jhdml0YXRpb25hbCBmb2N1cy5cbiAqL1xuZXhwb3J0IGNsYXNzIE9ic2VydmF0b3J5QXVkaW8ge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgaW5pdGlhbGl6ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBoYXJtb25pY1N0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkcm9uZUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY2hvcmRHYWluczogR2Fpbk5vZGVbXSA9IFtdO1xuICBwcml2YXRlIGN1cnJlbnRGb2N1cyA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zOCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnY29zbWljX2xlbnNfbXV0ZWQnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHVubG9ja0FuZFN0YXJ0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmluaXRpYWxpemVkKSByZXR1cm47XG4gICAgdGhpcy5pbml0aWFsaXplZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgICAgYW1iaWVudDogJ2Fzc2V0cy9hdWRpby9vYnNlcnZhdG9yeV9hbWJpZW50Lm1wMycsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYW1iaWVudCcsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjQyLCBmYWRlTXM6IDEyMDAgfSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsYmFjayBncmFjZWZ1bGx5IGlmIGFtYmllbnQgdHJhY2sgZmFpbHMgdG8gbG9hZFxuICAgIH1cbiAgICB0aGlzLnN0YXJ0U3RhcmxpZ2h0SGFybW9uaWNTeW50aCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydFN0YXJsaWdodEhhcm1vbmljU3ludGgoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuaGFybW9uaWNTdGFydGVkKSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IGJnbUJ1cyA9IHRoaXMuYXVkaW8uYmdtR2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhYmdtQnVzKSByZXR1cm47XG4gICAgdGhpcy5oYXJtb25pY1N0YXJ0ZWQgPSB0cnVlO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgLy8gV2FybSBsb3cgYW1iaWVudCBzdGFybGlnaHQgaHVtIChEMiA9IDczLjQyIEh6KVxuICAgIGNvbnN0IGRyb25lT3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBkcm9uZU9zYy50eXBlID0gJ3NpbmUnO1xuICAgIGRyb25lT3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg3My40Miwgbm93KTtcbiAgICBjb25zdCBkcm9uZUZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBkcm9uZUZpbHRlci50eXBlID0gJ2xvd3Bhc3MnO1xuICAgIGRyb25lRmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgyMjAsIG5vdyk7XG4gICAgY29uc3QgZHJvbmVHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBkcm9uZUdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjA2LCBub3cpO1xuXG4gICAgZHJvbmVPc2MuY29ubmVjdChkcm9uZUZpbHRlcik7XG4gICAgZHJvbmVGaWx0ZXIuY29ubmVjdChkcm9uZUdhaW4pO1xuICAgIGRyb25lR2Fpbi5jb25uZWN0KGJnbUJ1cyk7XG4gICAgZHJvbmVPc2Muc3RhcnQobm93KTtcbiAgICB0aGlzLmRyb25lR2FpbiA9IGRyb25lR2FpbjtcblxuICAgIC8vIEhhcm1vbmljIGNob3JkIHZvaWNlcyB0aGF0IGJsb29tIHNtb290aGx5IGFzIGZvY3VzIGFwcHJvYWNoZXMgMTAwJTpcbiAgICAvLyBBMiAoMTEwKSwgRDMgKDE0Ni44MyksIEYjMyAoMTg1LjApLCBBMyAoMjIwLjApLCBFNCAoMzI5LjYzKVxuICAgIGNvbnN0IGZyZXFzID0gWzExMC4wLCAxNDYuODMsIDE4NS4wLCAyMjAuMCwgMzI5LjYzXTtcbiAgICB0aGlzLmNob3JkR2FpbnMgPSBbXTtcbiAgICBmcmVxcy5mb3JFYWNoKChmLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBvc2MudHlwZSA9IGlkeCA8IDIgPyAndHJpYW5nbGUnIDogJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmLCBub3cpO1xuXG4gICAgICBjb25zdCBscCA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICAgIGxwLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgICBscC5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoOTAwICsgaWR4ICogMjUwLCBub3cpO1xuXG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGcuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyk7XG5cbiAgICAgIG9zYy5jb25uZWN0KGxwKTtcbiAgICAgIGxwLmNvbm5lY3QoZyk7XG4gICAgICBnLmNvbm5lY3QoYmdtQnVzKTtcbiAgICAgIG9zYy5zdGFydChub3cpO1xuICAgICAgdGhpcy5jaG9yZEdhaW5zLnB1c2goZyk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlRm9jdXNIYXJtb255KGZvY3VzOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmN1cnJlbnRGb2N1cyA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIGZvY3VzKSk7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGlmICghY3R4IHx8ICF0aGlzLmhhcm1vbmljU3RhcnRlZCkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGlmICh0aGlzLmRyb25lR2Fpbikge1xuICAgICAgY29uc3QgaHVtVm9sID0gMC4wNTUgKyB0aGlzLmN1cnJlbnRGb2N1cyAqIDAuMDM1O1xuICAgICAgdGhpcy5kcm9uZUdhaW4uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUoaHVtVm9sLCBub3csIDAuMTIpO1xuICAgIH1cblxuICAgIC8vIFNtb290aGx5IGJyaW5nIGluIGhpZ2hlciBoYXJtb25pYyB2b2ljZXMgYXMgYWxpZ25tZW50IHNoYXJwZW5zXG4gICAgY29uc3QgdGhyZXNob2xkcyA9IFswLjIyLCAwLjM4LCAwLjU2LCAwLjcyLCAwLjg1XTtcbiAgICBjb25zdCBtYXhHYWlucyA9IFswLjA0NSwgMC4wNDIsIDAuMDM4LCAwLjAzMiwgMC4wMjhdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5jaG9yZEdhaW5zLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCB0ID0gTWF0aC5tYXgoXG4gICAgICAgIDAsXG4gICAgICAgIE1hdGgubWluKDEsICh0aGlzLmN1cnJlbnRGb2N1cyAtIHRocmVzaG9sZHNbaV0pIC8gKDEgLSB0aHJlc2hvbGRzW2ldKSlcbiAgICAgICk7XG4gICAgICBjb25zdCB0YXJnZXRHYWluID0gdCAqIHQgKiBtYXhHYWluc1tpXTtcbiAgICAgIHRoaXMuY2hvcmRHYWluc1tpXS5nYWluLnNldFRhcmdldEF0VGltZSh0YXJnZXRHYWluLCBub3csIDAuMTQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5VWlDbGljaygpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3Qgc2Z4QnVzID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFzZnhCdXMgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNjYwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg4ODAsIG5vdyArIDAuMDU1KTtcbiAgICBnLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wOSwgbm93KTtcbiAgICBnLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIDAuMDcpO1xuICAgIG9zYy5jb25uZWN0KGcpO1xuICAgIGcuY29ubmVjdChzZnhCdXMpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDc1KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5UmVmcmFjdGlvbkNoaW1lKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBzZnhCdXMgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIXNmeEJ1cyB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIC8vIFNwYXJrbGluZyBELW1ham9yLTkgYXNjZW5kaW5nIGNyeXN0YWxsaW5lIHJlZnJhY3Rpb24gYXJwZWdnaW9cbiAgICBjb25zdCBub3RlcyA9IFs1ODcuMzMsIDczOS45OSwgODgwLjAsIDExNzQuNjYsIDEzMTguNTFdO1xuICAgIG5vdGVzLmZvckVhY2goKGZyZXEsIGkpID0+IHtcbiAgICAgIGNvbnN0IHN0YXJ0ID0gbm93ICsgaSAqIDAuMDY1O1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHN0YXJ0KTtcbiAgICAgIGcuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIHN0YXJ0KTtcbiAgICAgIGcuZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjExLCBzdGFydCArIDAuMDIpO1xuICAgICAgZy5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBzdGFydCArIDAuOTUpO1xuICAgICAgb3NjLmNvbm5lY3QoZyk7XG4gICAgICBnLmNvbm5lY3Qoc2Z4QnVzKTtcbiAgICAgIG9zYy5zdGFydChzdGFydCk7XG4gICAgICBvc2Muc3RvcChzdGFydCArIDEuMCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHR5cGUgeyBTYXZlZFByb2dyZXNzIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5jb25zdCBTVE9SQUdFX0tFWSA9ICdjb3NtaWNfbGVuc19wcm9ncmVzc192MSc7XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1BST0dSRVNTOiBTYXZlZFByb2dyZXNzID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBjb21wbGV0ZWRJZHM6IFtdLFxuICBiZXN0TWFnbmlmaWNhdGlvbnM6IHt9LFxuICBjdXJyZW50TWlzc2lvbkluZGV4OiAwLFxuICBzZWVuQ29uY2VwdHM6IFtdLFxufTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRPYnNlcnZhdG9yeVByb2dyZXNzKCk6IFByb21pc2U8U2F2ZWRQcm9ncmVzcz4ge1xuICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlZFByb2dyZXNzPiB8IG51bGw+KFNUT1JBR0VfS0VZLCBudWxsKTtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4ge1xuICAgICAgLi4uREVGQVVMVF9QUk9HUkVTUyxcbiAgICAgIGNvbXBsZXRlZElkczogW10sXG4gICAgICBiZXN0TWFnbmlmaWNhdGlvbnM6IHt9LFxuICAgICAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgICB9O1xuICB9XG4gIHJldHVybiB7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICBjb21wbGV0ZWRJZHM6IEFycmF5LmlzQXJyYXkocmF3LmNvbXBsZXRlZElkcylcbiAgICAgID8gcmF3LmNvbXBsZXRlZElkcy5maWx0ZXIoKHgpOiB4IGlzIHN0cmluZyA9PiB0eXBlb2YgeCA9PT0gJ3N0cmluZycpXG4gICAgICA6IFtdLFxuICAgIGJlc3RNYWduaWZpY2F0aW9uczpcbiAgICAgIHJhdy5iZXN0TWFnbmlmaWNhdGlvbnMgJiYgdHlwZW9mIHJhdy5iZXN0TWFnbmlmaWNhdGlvbnMgPT09ICdvYmplY3QnXG4gICAgICAgID8geyAuLi5yYXcuYmVzdE1hZ25pZmljYXRpb25zIH1cbiAgICAgICAgOiB7fSxcbiAgICBjdXJyZW50TWlzc2lvbkluZGV4OiBOdW1iZXIuaXNGaW5pdGUocmF3LmN1cnJlbnRNaXNzaW9uSW5kZXgpXG4gICAgICA/IE1hdGgubWF4KDAsIE1hdGguZmxvb3IocmF3LmN1cnJlbnRNaXNzaW9uSW5kZXggYXMgbnVtYmVyKSlcbiAgICAgIDogMCxcbiAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmlzQXJyYXkocmF3LnNlZW5Db25jZXB0cylcbiAgICAgID8gcmF3LnNlZW5Db25jZXB0cy5maWx0ZXIoKHgpOiB4IGlzIHN0cmluZyA9PiB0eXBlb2YgeCA9PT0gJ3N0cmluZycpXG4gICAgICA6IFtdLFxuICB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZU9ic2VydmF0b3J5UHJvZ3Jlc3MoXG4gIHByb2dyZXNzOiBTYXZlZFByb2dyZXNzXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgYXdhaXQgc2F2ZVN0YXRlKFNUT1JBR0VfS0VZLCBwcm9ncmVzcyk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBiaW5kT2JzZXJ2YXRvcnlBdXRvU2F2ZShcbiAgZ2V0UHJvZ3Jlc3M6ICgpID0+IFNhdmVkUHJvZ3Jlc3Ncbik6ICgpID0+IHZvaWQge1xuICByZXR1cm4gcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiBnZXRQcm9ncmVzcygpLCB7XG4gICAgaW50ZXJ2YWxNczogMTIwMDAsXG4gICAga2V5OiBTVE9SQUdFX0tFWSxcbiAgfSk7XG59XG4iLCAiaW1wb3J0IHsgTUlTU0lPTlMgfSBmcm9tICcuL2RhdGEvbWlzc2lvbnMnO1xuaW1wb3J0IHtcbiAgZXZhbHVhdGVPYnNlcnZhdG9yeU1ldHJpY3MsXG4gIGZvcm1hdE1hZ25pZmljYXRpb24sXG4gIG1hc3NUb0VpbnN0ZWluUmFkaXVzLFxufSBmcm9tICcuL29wdGljcy9sZW5zaW5nTWF0aCc7XG5pbXBvcnQgeyBXZWJHTExlbnNSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyL3dlYmdsTGVuc1JlbmRlcmVyJztcbmltcG9ydCB7IE92ZXJsYXlSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyL292ZXJsYXlSZW5kZXJlcic7XG5pbXBvcnQgeyBPYnNlcnZhdG9yeUF1ZGlvIH0gZnJvbSAnLi9hdWRpby9vYnNlcnZhdG9yeUF1ZGlvJztcbmltcG9ydCB7XG4gIGJpbmRPYnNlcnZhdG9yeUF1dG9TYXZlLFxuICBERUZBVUxUX1BST0dSRVNTLFxuICBsb2FkT2JzZXJ2YXRvcnlQcm9ncmVzcyxcbiAgc2F2ZU9ic2VydmF0b3J5UHJvZ3Jlc3MsXG59IGZyb20gJy4vc3RvcmFnZS9wcm9ncmVzc1N0b3JlJztcbmltcG9ydCB0eXBlIHtcbiAgQ2x1c3RlckNvbmZpZyxcbiAgR2FtZVNjcmVlbixcbiAgTWlzc2lvbkNvbmZpZyxcbiAgT2JzZXJ2YXRvcnlNZXRyaWNzLFxuICBTYXZlZFByb2dyZXNzLFxufSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gYnlJZDxUIGV4dGVuZHMgSFRNTEVsZW1lbnQ+KGlkOiBzdHJpbmcpOiBUIHtcbiAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gIGlmICghZWwpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBET00gZWxlbWVudCAjJHtpZH1gKTtcbiAgcmV0dXJuIGVsIGFzIFQ7XG59XG5cbmNsYXNzIENvc21pY0xlbnNPYnNlcnZhdG9yeSB7XG4gIHByaXZhdGUgZ2xDYW52YXMgPSBieUlkPEhUTUxDYW52YXNFbGVtZW50PignZ2wtY2FudmFzJyk7XG4gIHByaXZhdGUgb3ZlcmxheUNhbnZhcyA9IGJ5SWQ8SFRNTENhbnZhc0VsZW1lbnQ+KCdvdmVybGF5LWNhbnZhcycpO1xuICBwcml2YXRlIGh1ZFJvb3QgPSBieUlkPEhUTUxEaXZFbGVtZW50PignaHVkLXJvb3QnKTtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBieUlkPEhUTUxEaXZFbGVtZW50PigndGl0bGUtb3ZlcmxheScpO1xuICBwcml2YXRlIGNvbmNlcHRNb2RhbCA9IGJ5SWQ8SFRNTERpdkVsZW1lbnQ+KCdjb25jZXB0LW1vZGFsJyk7XG4gIHByaXZhdGUgZGlzY292ZXJ5TW9kYWwgPSBieUlkPEhUTUxEaXZFbGVtZW50PignZGlzY292ZXJ5LW1vZGFsJyk7XG4gIHByaXZhdGUgam91cm5hbE1vZGFsID0gYnlJZDxIVE1MRGl2RWxlbWVudD4oJ2pvdXJuYWwtbW9kYWwnKTtcblxuICAvLyBIVUQgZWxlbWVudHNcbiAgcHJpdmF0ZSBodWRTdXJ2ZXlOdW0gPSBieUlkPEhUTUxTcGFuRWxlbWVudD4oJ2h1ZC1zdXJ2ZXktbnVtJyk7XG4gIHByaXZhdGUgaHVkVGFyZ2V0RGlzdCA9IGJ5SWQ8SFRNTFNwYW5FbGVtZW50PignaHVkLXRhcmdldC1kaXN0Jyk7XG4gIHByaXZhdGUgaHVkTWlzc2lvblRpdGxlID0gYnlJZDxIVE1MRGl2RWxlbWVudD4oJ2h1ZC1taXNzaW9uLXRpdGxlJyk7XG4gIHByaXZhdGUgaHVkTWlzc2lvbk9iamVjdGl2ZSA9IGJ5SWQ8SFRNTERpdkVsZW1lbnQ+KCdodWQtbWlzc2lvbi1vYmplY3RpdmUnKTtcbiAgcHJpdmF0ZSBodWRNYWdWYWx1ZSA9IGJ5SWQ8SFRNTFNwYW5FbGVtZW50PignaHVkLW1hZy12YWx1ZScpO1xuICBwcml2YXRlIGh1ZEZvY3VzUGN0ID0gYnlJZDxIVE1MU3BhbkVsZW1lbnQ+KCdodWQtZm9jdXMtcGN0Jyk7XG4gIHByaXZhdGUgaHVkRm9jdXNGaWxsID0gYnlJZDxIVE1MRGl2RWxlbWVudD4oJ2h1ZC1mb2N1cy1maWxsJyk7XG4gIHByaXZhdGUgaHVkSm91cm5hbENvdW50ID0gYnlJZDxIVE1MU3BhbkVsZW1lbnQ+KCdodWQtam91cm5hbC1jb3VudCcpO1xuICBwcml2YXRlIGh1ZEhpbnRQaWxsID0gYnlJZDxIVE1MRGl2RWxlbWVudD4oJ2h1ZC1oaW50LXBpbGwnKTtcblxuICAvLyBDb250cm9sc1xuICBwcml2YXRlIHNsaWRlck1hc3MgPSBieUlkPEhUTUxJbnB1dEVsZW1lbnQ+KCdzbGlkZXItbWFzcycpO1xuICBwcml2YXRlIG1hc3NTbGlkZXJMYWJlbCA9IGJ5SWQ8SFRNTFNwYW5FbGVtZW50PignbWFzcy1zbGlkZXItbGFiZWwnKTtcbiAgcHJpdmF0ZSBtYXNzU2xpZGVyVmFsID0gYnlJZDxIVE1MU3BhbkVsZW1lbnQ+KCdtYXNzLXNsaWRlci12YWwnKTtcbiAgcHJpdmF0ZSBlbGxpcHRpY2l0eUdyb3VwID0gYnlJZDxIVE1MRGl2RWxlbWVudD4oJ2VsbGlwdGljaXR5LWdyb3VwJyk7XG4gIHByaXZhdGUgc2xpZGVyRWxsaXB0aWNpdHkgPSBieUlkPEhUTUxJbnB1dEVsZW1lbnQ+KCdzbGlkZXItZWxsaXB0aWNpdHknKTtcbiAgcHJpdmF0ZSBlbGxpcHRpY2l0eVNsaWRlclZhbCA9IGJ5SWQ8SFRNTFNwYW5FbGVtZW50PignZWxsaXB0aWNpdHktc2xpZGVyLXZhbCcpO1xuICBwcml2YXRlIGJ0bkdyaWRUb2dnbGUgPSBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWdyaWQtdG9nZ2xlJyk7XG4gIHByaXZhdGUgYnRuQ2F1c3RpY1RvZ2dsZSA9IGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tY2F1c3RpYy10b2dnbGUnKTtcbiAgcHJpdmF0ZSBidG5SZXNldENsdXN0ZXIgPSBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXJlc2V0LWNsdXN0ZXInKTtcbiAgcHJpdmF0ZSBidG5Kb3VybmFsID0gYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1qb3VybmFsJyk7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tbXV0ZScpO1xuICBwcml2YXRlIG11dGVMYWJlbCA9IGJ5SWQ8SFRNTFNwYW5FbGVtZW50PignbXV0ZS1sYWJlbCcpO1xuXG4gIC8vIFRpdGxlIGJ1dHRvbnNcbiAgcHJpdmF0ZSBidG5TdGFydFN1cnZleSA9IGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tc3RhcnQtc3VydmV5Jyk7XG4gIHByaXZhdGUgYnRuVGl0bGVKb3VybmFsID0gYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi10aXRsZS1qb3VybmFsJyk7XG5cbiAgLy8gQ29uY2VwdCBtb2RhbCBlbGVtZW50c1xuICBwcml2YXRlIGNvbmNlcHRFeWVicm93ID0gYnlJZDxIVE1MRGl2RWxlbWVudD4oJ2NvbmNlcHQtZXllYnJvdycpO1xuICBwcml2YXRlIGNvbmNlcHRUaXRsZSA9IGJ5SWQ8SFRNTEhlYWRpbmdFbGVtZW50PignY29uY2VwdC10aXRsZScpO1xuICBwcml2YXRlIGNvbmNlcHRCb2R5ID0gYnlJZDxIVE1MUGFyYWdyYXBoRWxlbWVudD4oJ2NvbmNlcHQtYm9keScpO1xuICBwcml2YXRlIGNvbmNlcHRWb2NhYkxpc3QgPSBieUlkPEhUTUxEaXZFbGVtZW50PignY29uY2VwdC12b2NhYi1saXN0Jyk7XG4gIHByaXZhdGUgYnRuQ29uY2VwdENsb3NlID0gYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1jb25jZXB0LWNsb3NlJyk7XG5cbiAgLy8gRGlzY292ZXJ5IG1vZGFsIGVsZW1lbnRzXG4gIHByaXZhdGUgZGlzY292ZXJ5RXllYnJvdyA9IGJ5SWQ8SFRNTERpdkVsZW1lbnQ+KCdkaXNjb3ZlcnktZXllYnJvdycpO1xuICBwcml2YXRlIGRpc2NvdmVyeVRpdGxlID0gYnlJZDxIVE1MSGVhZGluZ0VsZW1lbnQ+KCdkaXNjb3ZlcnktdGl0bGUnKTtcbiAgcHJpdmF0ZSBkaXNjb3ZlcnlNYWcgPSBieUlkPEhUTUxEaXZFbGVtZW50PignZGlzY292ZXJ5LW1hZycpO1xuICBwcml2YXRlIGRpc2NvdmVyeURpc3QgPSBieUlkPEhUTUxEaXZFbGVtZW50PignZGlzY292ZXJ5LWRpc3QnKTtcbiAgcHJpdmF0ZSBkaXNjb3ZlcnlTdW1tYXJ5ID0gYnlJZDxIVE1MUGFyYWdyYXBoRWxlbWVudD4oJ2Rpc2NvdmVyeS1zdW1tYXJ5Jyk7XG4gIHByaXZhdGUgZGlzY292ZXJ5RmFjdCA9IGJ5SWQ8SFRNTERpdkVsZW1lbnQ+KCdkaXNjb3ZlcnktZmFjdCcpO1xuICBwcml2YXRlIGJ0bkRpc2NvdmVyeUpvdXJuYWwgPSBieUlkPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWRpc2NvdmVyeS1qb3VybmFsJyk7XG4gIHByaXZhdGUgYnRuRGlzY292ZXJ5TmV4dCA9IGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tZGlzY292ZXJ5LW5leHQnKTtcblxuICAvLyBKb3VybmFsIG1vZGFsIGVsZW1lbnRzXG4gIHByaXZhdGUgam91cm5hbExpc3QgPSBieUlkPEhUTUxEaXZFbGVtZW50Pignam91cm5hbC1saXN0Jyk7XG4gIHByaXZhdGUgYnRuSm91cm5hbENsb3NlID0gYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1qb3VybmFsLWNsb3NlJyk7XG5cbiAgLy8gU3Vic3lzdGVtc1xuICBwcml2YXRlIGdsUmVuZGVyZXI6IFdlYkdMTGVuc1JlbmRlcmVyO1xuICBwcml2YXRlIG92ZXJsYXlSZW5kZXJlcjogT3ZlcmxheVJlbmRlcmVyO1xuICBwcml2YXRlIGF1ZGlvOiBPYnNlcnZhdG9yeUF1ZGlvO1xuXG4gIC8vIEdhbWUgc3RhdGVcbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuICBwcml2YXRlIGxhc3RSYWZNcyA9IDA7XG4gIHByaXZhdGUgbWlzc2lvbkluZGV4ID0gMDtcbiAgcHJpdmF0ZSBjbHVzdGVyczogQ2x1c3RlckNvbmZpZ1tdID0gW107XG4gIHByaXZhdGUgc2VsZWN0ZWRDbHVzdGVySW5kZXggPSAwO1xuICBwcml2YXRlIHNob3dHcmlkID0gdHJ1ZTtcbiAgcHJpdmF0ZSBzaG93Q3JpdGljYWxDdXJ2ZSA9IGZhbHNlO1xuICBwcml2YXRlIG1ldHJpY3M6IE9ic2VydmF0b3J5TWV0cmljcyA9IHtcbiAgICBmb2N1czogMCxcbiAgICBtYWduaWZpY2F0aW9uOiAxLFxuICAgIGhpbnQ6ICcnLFxuICAgIGlzTG9ja2VkOiBmYWxzZSxcbiAgICBsb2NrUHJvZ3Jlc3M6IDAsXG4gIH07XG4gIHByaXZhdGUgZmxhc2hJbnRlbnNpdHkgPSAwO1xuICBwcml2YXRlIG1pc3Npb25DYXB0dXJlZFRoaXNSdW4gPSBmYWxzZTtcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXAgPSAwOyAvLyAwID0gZHJhZyBjbG9zZXIsIDEgPSBpbmNyZWFzZSBtYXNzLCAyID0gbG9jayBmb2N1c1xuICBwcml2YXRlIGFjdGl2ZU1vZGFsOiAnY29uY2VwdCcgfCAnZGlzY292ZXJ5JyB8ICdqb3VybmFsJyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHByb2dyZXNzOiBTYXZlZFByb2dyZXNzID0geyAuLi5ERUZBVUxUX1BST0dSRVNTIH07XG5cbiAgLy8gUG9pbnRlciBkcmFnIHN0YXRlXG4gIHByaXZhdGUgZHJhZ2dpbmdDbHVzdGVySWR4OiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnT2Zmc2V0WCA9IDA7XG4gIHByaXZhdGUgZHJhZ09mZnNldFkgPSAwO1xuXG4gIC8vIEtleWJvYXJkIGhlbGQgc3RhdGVcbiAgcHJpdmF0ZSBrZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5nbFJlbmRlcmVyID0gbmV3IFdlYkdMTGVuc1JlbmRlcmVyKHRoaXMuZ2xDYW52YXMpO1xuICAgIHRoaXMub3ZlcmxheVJlbmRlcmVyID0gbmV3IE92ZXJsYXlSZW5kZXJlcih0aGlzLm92ZXJsYXlDYW52YXMpO1xuICAgIHRoaXMuYXVkaW8gPSBuZXcgT2JzZXJ2YXRvcnlBdWRpbygpO1xuXG4gICAgdGhpcy5sb2FkTWlzc2lvbigwLCBmYWxzZSk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICB0aGlzLmxvYWRBc3NldHMoKTtcbiAgICB0aGlzLmh5ZHJhdGVQcm9ncmVzcygpO1xuICAgIHRoaXMuZXhwb3NlR2FtZUhhbmRsZSgpO1xuXG4gICAgdGhpcy5sYXN0UmFmTXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGhpcy5sb29wKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZEFzc2V0cygpOiB2b2lkIHtcbiAgICBjb25zdCBiZyA9IG5ldyBJbWFnZSgpO1xuICAgIGJnLm9ubG9hZCA9ICgpID0+IHRoaXMuZ2xSZW5kZXJlci5zZXRCYWNrZ3JvdW5kSW1hZ2UoYmcpO1xuICAgIGJnLnNyYyA9ICdhc3NldHMvYmdfZGVlcF9maWVsZC5wbmcnO1xuXG4gICAgY29uc3QgZ29sZGVuID0gbmV3IEltYWdlKCk7XG4gICAgY29uc3QgZWxsaXB0aWNhbCA9IG5ldyBJbWFnZSgpO1xuICAgIGxldCBsb2FkZWQgPSAwO1xuICAgIGNvbnN0IG9uU3ByaXRlID0gKCkgPT4ge1xuICAgICAgbG9hZGVkKys7XG4gICAgICBpZiAobG9hZGVkID09PSAyKSB7XG4gICAgICAgIHRoaXMub3ZlcmxheVJlbmRlcmVyLnNldFNwcml0ZXMoZ29sZGVuLCBlbGxpcHRpY2FsKTtcbiAgICAgIH1cbiAgICB9O1xuICAgIGdvbGRlbi5vbmxvYWQgPSBvblNwcml0ZTtcbiAgICBlbGxpcHRpY2FsLm9ubG9hZCA9IG9uU3ByaXRlO1xuICAgIGdvbGRlbi5zcmMgPSAnYXNzZXRzL2NsdXN0ZXJfZ29sZGVuLnBuZyc7XG4gICAgZWxsaXB0aWNhbC5zcmMgPSAnYXNzZXRzL2NsdXN0ZXJfZWxsaXB0aWNhbC5wbmcnO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlUHJvZ3Jlc3MoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5wcm9ncmVzcyA9IGF3YWl0IGxvYWRPYnNlcnZhdG9yeVByb2dyZXNzKCk7XG4gICAgaWYgKHRoaXMucHJvZ3Jlc3MuY3VycmVudE1pc3Npb25JbmRleCA+PSBNSVNTSU9OUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMucHJvZ3Jlc3MuY3VycmVudE1pc3Npb25JbmRleCA9IDA7XG4gICAgfVxuICAgIHRoaXMudXBkYXRlSm91cm5hbENvdW50ZXIoKTtcbiAgICBpZiAodGhpcy5wcm9ncmVzcy5jb21wbGV0ZWRJZHMubGVuZ3RoID4gMCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5idG5UaXRsZUpvdXJuYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmJ0blRpdGxlSm91cm5hbC50ZXh0Q29udGVudCA9IGBDb250aW51ZSBTdXJ2ZXkgKCR7dGhpcy5wcm9ncmVzcy5jb21wbGV0ZWRJZHMubGVuZ3RofS8ke01JU1NJT05TLmxlbmd0aH0pYDtcbiAgICB9XG4gICAgYmluZE9ic2VydmF0b3J5QXV0b1NhdmUoKCkgPT4gdGhpcy5wcm9ncmVzcyk7XG4gIH1cblxuICBwcml2YXRlIGdldCBjdXJyZW50TWlzc2lvbigpOiBNaXNzaW9uQ29uZmlnIHtcbiAgICByZXR1cm4gTUlTU0lPTlNbdGhpcy5taXNzaW9uSW5kZXhdID8/IE1JU1NJT05TWzBdO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkTWlzc2lvbihpbmRleDogbnVtYmVyLCBzaG93Q29uY2VwdElmTmV3OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5taXNzaW9uSW5kZXggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihNSVNTSU9OUy5sZW5ndGggLSAxLCBpbmRleCkpO1xuICAgIGNvbnN0IG0gPSB0aGlzLmN1cnJlbnRNaXNzaW9uO1xuICAgIHRoaXMuY2x1c3RlcnMgPSBtLmluaXRpYWxDbHVzdGVycy5tYXAoKGMpID0+ICh7IC4uLmMgfSkpO1xuICAgIHRoaXMuc2VsZWN0ZWRDbHVzdGVySW5kZXggPSAwO1xuICAgIHRoaXMubWlzc2lvbkNhcHR1cmVkVGhpc1J1biA9IGZhbHNlO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICB0aGlzLmZsYXNoSW50ZW5zaXR5ID0gMDtcbiAgICB0aGlzLm1ldHJpY3MgPSB7XG4gICAgICBmb2N1czogMCxcbiAgICAgIG1hZ25pZmljYXRpb246IDEsXG4gICAgICBoaW50OiBtLm9iamVjdGl2ZSxcbiAgICAgIGlzTG9ja2VkOiBmYWxzZSxcbiAgICAgIGxvY2tQcm9ncmVzczogMCxcbiAgICB9O1xuXG4gICAgLy8gRW5hYmxlIENyaXRpY2FsIEN1cnZlIHRvb2wgYXV0b21hdGljYWxseSB3aGVuIGZpcnN0IHVubG9ja2VkIG9uIE1pc3Npb24gNFxuICAgIHRoaXMuc2hvd0NyaXRpY2FsQ3VydmUgPSBCb29sZWFuKG0udGFyZ2V0LmNyaXRpY2FsQ3VydmVNb2RlKTtcbiAgICB0aGlzLmJ0bkNhdXN0aWNUb2dnbGUuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIW0udW5sb2NrQ3JpdGljYWxDdXJ2ZSk7XG4gICAgdGhpcy5idG5DYXVzdGljVG9nZ2xlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMuc2hvd0NyaXRpY2FsQ3VydmUpO1xuXG4gICAgdGhpcy5lbGxpcHRpY2l0eUdyb3VwLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFtLnVubG9ja0VsbGlwdGljaXR5KTtcblxuICAgIC8vIFN5bmMgSFVEIHRleHRcbiAgICB0aGlzLmh1ZFN1cnZleU51bS50ZXh0Q29udGVudCA9IGBTVVJWRVkgJHttLmluZGV4ICsgMX0gT0YgJHtNSVNTSU9OUy5sZW5ndGh9YDtcbiAgICB0aGlzLmh1ZFRhcmdldERpc3QudGV4dENvbnRlbnQgPSBtLmRpc3RhbmNlTGFiZWw7XG4gICAgdGhpcy5odWRNaXNzaW9uVGl0bGUudGV4dENvbnRlbnQgPSBtLnRpdGxlO1xuICAgIHRoaXMuaHVkTWlzc2lvbk9iamVjdGl2ZS50ZXh0Q29udGVudCA9IG0ub2JqZWN0aXZlO1xuXG4gICAgdGhpcy5zeW5jU2xpZGVyc1RvU2VsZWN0ZWRDbHVzdGVyKCk7XG4gICAgdGhpcy51cGRhdGVKb3VybmFsQ291bnRlcigpO1xuXG4gICAgaWYgKHNob3dDb25jZXB0SWZOZXcgJiYgIXRoaXMucHJvZ3Jlc3Muc2VlbkNvbmNlcHRzLmluY2x1ZGVzKG0uaWQpKSB7XG4gICAgICB0aGlzLm9wZW5Db25jZXB0TW9kYWwobSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzeW5jU2xpZGVyc1RvU2VsZWN0ZWRDbHVzdGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLmNsdXN0ZXJzW3RoaXMuc2VsZWN0ZWRDbHVzdGVySW5kZXhdO1xuICAgIGlmICghYykgcmV0dXJuO1xuICAgIHRoaXMubWFzc1NsaWRlckxhYmVsLnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMuY2x1c3RlcnMubGVuZ3RoID4gMSA/IGAke2MubGFiZWx9IE1hc3NgIDogJ0NsdXN0ZXIgTWFzcyc7XG4gICAgdGhpcy5zbGlkZXJNYXNzLnZhbHVlID0gYy5tYXNzLnRvRml4ZWQoMik7XG4gICAgY29uc3Qgc29sYXJNYXNzZXMgPSAoYy5tYXNzICogMi4yKS50b0ZpeGVkKDEpO1xuICAgIHRoaXMubWFzc1NsaWRlclZhbC50ZXh0Q29udGVudCA9IGAke3NvbGFyTWFzc2VzfSBcdTAwRDcgMTBcdTAwQjlcdTIwNzQgTVx1MjYwOWA7XG5cbiAgICB0aGlzLnNsaWRlckVsbGlwdGljaXR5LnZhbHVlID0gYy5lbGxpcHRpY2l0eS50b0ZpeGVkKDIpO1xuICAgIHRoaXMuZWxsaXB0aWNpdHlTbGlkZXJWYWwudGV4dENvbnRlbnQgPVxuICAgICAgYy5lbGxpcHRpY2l0eSA8IDAuMDhcbiAgICAgICAgPyAnU3ltbWV0cmljJ1xuICAgICAgICA6IGMuZWxsaXB0aWNpdHkgPCAwLjIyXG4gICAgICAgICAgPyAnU2xpZ2h0bHkgT3ZhbCdcbiAgICAgICAgICA6ICdRdWFkcnVwb2xlJztcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRHYW1lKG1pc3Npb25JZHg/OiBudW1iZXIpOiB2b2lkIHtcbiAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGNvbnN0IHRhcmdldElkeCA9XG4gICAgICBtaXNzaW9uSWR4ICE9PSB1bmRlZmluZWQgPyBtaXNzaW9uSWR4IDogdGhpcy5wcm9ncmVzcy5jdXJyZW50TWlzc2lvbkluZGV4O1xuICAgIC8vIFN0YXJ0IE1pc3Npb24gMSBzdHJhaWdodCBpbnRvIHRoZSBsaXZlIGludGVyYWN0aXZlIHR1dG9yaWFsO1xuICAgIC8vIGF1dG8tdHJpZ2dlciBjb25jZXB0IHBvcC11cHMgaW1tZWRpYXRlbHkgb24gTWlzc2lvbnMgMlx1MjAxMzYgYW5kIGFmdGVyIFN0ZXAgMSBvZiBNaXNzaW9uIDEuXG4gICAgdGhpcy5sb2FkTWlzc2lvbih0YXJnZXRJZHgsIHRhcmdldElkeCA+IDApO1xuICAgIHRoaXMuc3luY011dGVCdXR0b24oKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbkNvbmNlcHRNb2RhbChtaXNzaW9uOiBNaXNzaW9uQ29uZmlnKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVNb2RhbCA9ICdjb25jZXB0JztcbiAgICB0aGlzLmh1ZFJvb3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5jb25jZXB0RXllYnJvdy50ZXh0Q29udGVudCA9IG1pc3Npb24uY29uY2VwdC5leWVicm93O1xuICAgIHRoaXMuY29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gbWlzc2lvbi5jb25jZXB0LnRpdGxlO1xuICAgIHRoaXMuY29uY2VwdEJvZHkudGV4dENvbnRlbnQgPSBtaXNzaW9uLmNvbmNlcHQuZXhwbGFuYXRpb247XG4gICAgdGhpcy5jb25jZXB0Vm9jYWJMaXN0LmlubmVySFRNTCA9IG1pc3Npb24uY29uY2VwdC52b2NhYlxuICAgICAgLm1hcChcbiAgICAgICAgKHYpID0+XG4gICAgICAgICAgYDxkaXYgY2xhc3M9XCJ2b2NhYi1pdGVtXCI+PHNwYW4gY2xhc3M9XCJ2b2NhYi10ZXJtXCI+JHt2LnRlcm19Ojwvc3Bhbj4gJHt2LmRlZmluaXRpb259PC9kaXY+YFxuICAgICAgKVxuICAgICAgLmpvaW4oJycpO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgaWYgKCF0aGlzLnByb2dyZXNzLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhtaXNzaW9uLmlkKSkge1xuICAgICAgdGhpcy5wcm9ncmVzcy5zZWVuQ29uY2VwdHMucHVzaChtaXNzaW9uLmlkKTtcbiAgICAgIHZvaWQgc2F2ZU9ic2VydmF0b3J5UHJvZ3Jlc3ModGhpcy5wcm9ncmVzcyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvcGVuRGlzY292ZXJ5TW9kYWwoKTogdm9pZCB7XG4gICAgY29uc3QgbSA9IHRoaXMuY3VycmVudE1pc3Npb247XG4gICAgdGhpcy5hY3RpdmVNb2RhbCA9ICdkaXNjb3ZlcnknO1xuICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBjb25zdCBpc0xhc3QgPSB0aGlzLm1pc3Npb25JbmRleCA+PSBNSVNTSU9OUy5sZW5ndGggLSAxO1xuICAgIGNvbnN0IGFsbERvbmUgPSB0aGlzLnByb2dyZXNzLmNvbXBsZXRlZElkcy5sZW5ndGggPj0gTUlTU0lPTlMubGVuZ3RoO1xuXG4gICAgdGhpcy5kaXNjb3ZlcnlFeWVicm93LnRleHRDb250ZW50ID0gYWxsRG9uZSAmJiBpc0xhc3RcbiAgICAgID8gJ0RlZXAtRmllbGQgU3VydmV5IENvbXBsZXRlISdcbiAgICAgIDogYEpvdXJuYWwgRW50cnkgVW5sb2NrZWQgXHUyMDIyICR7bS5qb3VybmFsLnJlYWxXb3JsZFRhcmdldH1gO1xuICAgIHRoaXMuZGlzY292ZXJ5VGl0bGUudGV4dENvbnRlbnQgPSBgJHttLnRpdGxlfSBDYXB0dXJlZGA7XG4gICAgdGhpcy5kaXNjb3ZlcnlNYWcudGV4dENvbnRlbnQgPSBmb3JtYXRNYWduaWZpY2F0aW9uKHRoaXMubWV0cmljcy5tYWduaWZpY2F0aW9uKTtcbiAgICB0aGlzLmRpc2NvdmVyeURpc3QudGV4dENvbnRlbnQgPSBtLmRpc3RhbmNlTGFiZWw7XG4gICAgdGhpcy5kaXNjb3ZlcnlTdW1tYXJ5LnRleHRDb250ZW50ID0gbS5qb3VybmFsLnN1bW1hcnk7XG4gICAgdGhpcy5kaXNjb3ZlcnlGYWN0LmlubmVySFRNTCA9IGA8c3Ryb25nPiR7bS5qb3VybmFsLnJlYWxXb3JsZFRhcmdldH0gKCR7bS5qb3VybmFsLmRpc3RhbmNlTGFiZWx9KTo8L3N0cm9uZz4gJHttLmpvdXJuYWwudGVsZXNjb3BlRmFjdC5yZXBsYWNlKC9eUmVhbCBUZWxlc2NvcGUgRmFjdDpcXHMqL2ksICcnKX1gO1xuXG4gICAgdGhpcy5idG5EaXNjb3ZlcnlOZXh0LnRleHRDb250ZW50ID0gaXNMYXN0XG4gICAgICA/ICdSZXBsYXkgU3VydmV5IDEnXG4gICAgICA6IGBOZXh0OiAke01JU1NJT05TW3RoaXMubWlzc2lvbkluZGV4ICsgMV0uc2hvcnRUaXRsZX1gO1xuICAgIHRoaXMuZGlzY292ZXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5Kb3VybmFsTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVNb2RhbCA9ICdqb3VybmFsJztcbiAgICB0aGlzLmh1ZFJvb3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5qb3VybmFsTGlzdC5pbm5lckhUTUwgPSBNSVNTSU9OUy5tYXAoKG0pID0+IHtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gdGhpcy5wcm9ncmVzcy5jb21wbGV0ZWRJZHMuaW5jbHVkZXMobS5pZCk7XG4gICAgICBjb25zdCBiZXN0TWFnID0gdGhpcy5wcm9ncmVzcy5iZXN0TWFnbmlmaWNhdGlvbnNbbS5pZF07XG4gICAgICBjb25zdCBtYWdCYWRnZSA9IGJlc3RNYWdcbiAgICAgICAgPyBgPHNwYW4gc3R5bGU9XCJmb250LWZhbWlseTpTcGFjZU1vbm8sbW9ub3NwYWNlO2NvbG9yOnZhcigtLWN5YW4tYnJpZ2h0KTtmb250LXNpemU6MTJweDtcIj5CZXN0OiAke2Zvcm1hdE1hZ25pZmljYXRpb24oYmVzdE1hZyl9PC9zcGFuPmBcbiAgICAgICAgOiBgPHNwYW4gc3R5bGU9XCJmb250LXNpemU6MTJweDtjb2xvcjp2YXIoLS10ZXh0LWRpbSk7XCI+VW5vYnNlcnZlZDwvc3Bhbj5gO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImpvdXJuYWwtZW50cnkgJHt1bmxvY2tlZCA/ICcnIDogJ2xvY2tlZCd9XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImpvdXJuYWwtZW50cnktaGVhZFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJqb3VybmFsLWVudHJ5LXRhZ1wiPlN1cnZleSAke20uaW5kZXggKyAxfSBcdTIwMjIgJHttLmRpc3RhbmNlTGFiZWx9PC9zcGFuPlxuICAgICAgICAgICAgJHttYWdCYWRnZX1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiam91cm5hbC1lbnRyeS10aXRsZVwiPiR7dW5sb2NrZWQgPyBtLmpvdXJuYWwucmVhbFdvcmxkVGFyZ2V0IDogbS50aXRsZX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiam91cm5hbC1lbnRyeS1kZXNjXCI+XG4gICAgICAgICAgICAke3VubG9ja2VkID8gbS5qb3VybmFsLnRlbGVzY29wZUZhY3QgOiAnQWxpZ24gYSBnYWxheHkgY2x1c3RlciBvbiB0aGlzIHRhcmdldCB0byB1bmxvY2sgcmVhbC13b3JsZCBzcGFjZSB0ZWxlc2NvcGUgbm90ZXMuJ31cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiam91cm5hbC1lbnRyeS1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4O2NvbG9yOiR7dW5sb2NrZWQgPyAndmFyKC0tc3VjY2VzcyknIDogJ3ZhcigtLXRleHQtZGltKSd9O1wiPlxuICAgICAgICAgICAgICAke3VubG9ja2VkID8gJ1x1MjcxMyBMb2dnZWQgaW4gQXJjaGl2ZScgOiAnUGVuZGluZyBPYnNlcnZhdGlvbid9XG4gICAgICAgICAgICA8L3NwYW4+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwib2JzLWJ0blwiIGRhdGEtanVtcC1taXNzaW9uPVwiJHttLmluZGV4fVwiIHN0eWxlPVwibWluLWhlaWdodDozNnB4O3BhZGRpbmc6NnB4IDEycHg7Zm9udC1zaXplOjEycHg7XCI+XG4gICAgICAgICAgICAgICR7dW5sb2NrZWQgPyAnUmUtT2JzZXJ2ZScgOiAnT2JzZXJ2ZSd9XG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgdGhpcy5qb3VybmFsTGlzdFxuICAgICAgLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1qdW1wLW1pc3Npb25dJylcbiAgICAgIC5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIGNvbnN0IGlkeCA9IE51bWJlcihidG4uZGF0YXNldC5qdW1wTWlzc2lvbiB8fCAnMCcpO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgICAgICB0aGlzLmNsb3NlTW9kYWxzKCk7XG4gICAgICAgICAgdGhpcy5sb2FkTWlzc2lvbihpZHgsIHRydWUpO1xuICAgICAgICB9KTtcbiAgICAgIH0pO1xuXG4gICAgdGhpcy5qb3VybmFsTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlTW9kYWxzKCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlTW9kYWwgPSBudWxsO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZGlzY292ZXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5qb3VybmFsTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUpvdXJuYWxDb3VudGVyKCk6IHZvaWQge1xuICAgIHRoaXMuaHVkSm91cm5hbENvdW50LnRleHRDb250ZW50ID0gYCR7dGhpcy5wcm9ncmVzcy5jb21wbGV0ZWRJZHMubGVuZ3RofS8ke01JU1NJT05TLmxlbmd0aH1gO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jTXV0ZUJ1dHRvbigpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICAgIHRoaXMubXV0ZUxhYmVsLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTXV0ZWQnIDogJ1NGWCBPbic7XG4gICAgdGhpcy5idG5NdXRlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsICFtdXRlZCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMuaGFuZGxlUmVzaXplKCkpO1xuXG4gICAgLy8gVGl0bGUgc2NyZWVuIENUQSAoY2xpY2sgYW55d2hlcmUgb24gdGl0bGUgY2FyZCBidXR0b24gb3IgcHJlc3MgRW50ZXIvU3BhY2UpXG4gICAgdGhpcy5idG5TdGFydFN1cnZleS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc3RhcnRHYW1lKDApKTtcbiAgICB0aGlzLmJ0blRpdGxlSm91cm5hbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+XG4gICAgICB0aGlzLnN0YXJ0R2FtZSh0aGlzLnByb2dyZXNzLmN1cnJlbnRNaXNzaW9uSW5kZXgpXG4gICAgKTtcblxuICAgIC8vIENvbmNlcHQgbW9kYWxcbiAgICB0aGlzLmJ0bkNvbmNlcHRDbG9zZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbHMoKTtcbiAgICB9KTtcblxuICAgIC8vIERpc2NvdmVyeSBtb2RhbFxuICAgIHRoaXMuYnRuRGlzY292ZXJ5Sm91cm5hbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbHMoKTtcbiAgICAgIHRoaXMub3BlbkpvdXJuYWxNb2RhbCgpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuRGlzY292ZXJ5TmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbHMoKTtcbiAgICAgIGNvbnN0IG5leHRJZHggPSAodGhpcy5taXNzaW9uSW5kZXggKyAxKSAlIE1JU1NJT05TLmxlbmd0aDtcbiAgICAgIHRoaXMucHJvZ3Jlc3MuY3VycmVudE1pc3Npb25JbmRleCA9IG5leHRJZHg7XG4gICAgICB2b2lkIHNhdmVPYnNlcnZhdG9yeVByb2dyZXNzKHRoaXMucHJvZ3Jlc3MpO1xuICAgICAgdGhpcy5sb2FkTWlzc2lvbihuZXh0SWR4LCB0cnVlKTtcbiAgICB9KTtcblxuICAgIC8vIEpvdXJuYWwgbW9kYWxcbiAgICB0aGlzLmJ0bkpvdXJuYWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICBpZiAodGhpcy5hY3RpdmVNb2RhbCA9PT0gJ2pvdXJuYWwnKSB7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbHMoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbHMoKTtcbiAgICAgICAgdGhpcy5vcGVuSm91cm5hbE1vZGFsKCk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgdGhpcy5idG5Kb3VybmFsQ2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWxzKCk7XG4gICAgfSk7XG5cbiAgICAvLyBNdXRlIHRvZ2dsZVxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnN5bmNNdXRlQnV0dG9uKCk7XG4gICAgfSk7XG5cbiAgICAvLyBTbGlkZXJzXG4gICAgdGhpcy5zbGlkZXJNYXNzLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgY29uc3QgYyA9IHRoaXMuY2x1c3RlcnNbdGhpcy5zZWxlY3RlZENsdXN0ZXJJbmRleF07XG4gICAgICBpZiAoIWMpIHJldHVybjtcbiAgICAgIGMubWFzcyA9IHBhcnNlRmxvYXQodGhpcy5zbGlkZXJNYXNzLnZhbHVlKTtcbiAgICAgIHRoaXMuc3luY1NsaWRlcnNUb1NlbGVjdGVkQ2x1c3RlcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zbGlkZXJFbGxpcHRpY2l0eS5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmNsdXN0ZXJzW3RoaXMuc2VsZWN0ZWRDbHVzdGVySW5kZXhdO1xuICAgICAgaWYgKCFjKSByZXR1cm47XG4gICAgICBjLmVsbGlwdGljaXR5ID0gcGFyc2VGbG9hdCh0aGlzLnNsaWRlckVsbGlwdGljaXR5LnZhbHVlKTtcbiAgICAgIHRoaXMuc3luY1NsaWRlcnNUb1NlbGVjdGVkQ2x1c3RlcigpO1xuICAgIH0pO1xuXG4gICAgLy8gQ29uc29sZSBidXR0b25zXG4gICAgdGhpcy5idG5HcmlkVG9nZ2xlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgICAgdGhpcy5zaG93R3JpZCA9ICF0aGlzLnNob3dHcmlkO1xuICAgICAgdGhpcy5idG5HcmlkVG9nZ2xlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMuc2hvd0dyaWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DYXVzdGljVG9nZ2xlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgICAgdGhpcy5zaG93Q3JpdGljYWxDdXJ2ZSA9ICF0aGlzLnNob3dDcml0aWNhbEN1cnZlO1xuICAgICAgdGhpcy5idG5DYXVzdGljVG9nZ2xlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMuc2hvd0NyaXRpY2FsQ3VydmUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXNldENsdXN0ZXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLmxvYWRNaXNzaW9uKHRoaXMubWlzc2lvbkluZGV4LCBmYWxzZSk7XG4gICAgfSk7XG5cbiAgICAvLyBEaXJlY3QgcG9pbnRlciAvIHRvdWNoIGRyYWdnaW5nIG9uIHRoZSBvYnNlcnZhdG9yeSBjYW52YXNcbiAgICB0aGlzLm92ZXJsYXlDYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5hY3RpdmVNb2RhbCkgcmV0dXJuO1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG5cbiAgICAgIGNvbnN0IHJlY3QgPSB0aGlzLm92ZXJsYXlDYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCBzeCA9IGUuY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICAgIGNvbnN0IHN5ID0gZS5jbGllbnRZIC0gcmVjdC50b3A7XG4gICAgICBjb25zdCBub3JtID0gdGhpcy5vdmVybGF5UmVuZGVyZXIuc2NyZWVuVG9Ob3JtKHN4LCBzeSk7XG5cbiAgICAgIC8vIFBpY2sgbmVhcmVzdCBjbHVzdGVyIChnZW5lcm91cyB0b3VjaCByYWRpdXMgZm9yIG1vYmlsZSlcbiAgICAgIGxldCBiZXN0SWR4ID0gMDtcbiAgICAgIGxldCBiZXN0RGlzdCA9IEluZmluaXR5O1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmNsdXN0ZXJzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KG5vcm0ueCAtIHRoaXMuY2x1c3RlcnNbaV0ueCwgbm9ybS55IC0gdGhpcy5jbHVzdGVyc1tpXS55KTtcbiAgICAgICAgaWYgKGQgPCBiZXN0RGlzdCkge1xuICAgICAgICAgIGJlc3REaXN0ID0gZDtcbiAgICAgICAgICBiZXN0SWR4ID0gaTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICB0aGlzLnNlbGVjdGVkQ2x1c3RlckluZGV4ID0gYmVzdElkeDtcbiAgICAgIHRoaXMuc3luY1NsaWRlcnNUb1NlbGVjdGVkQ2x1c3RlcigpO1xuXG4gICAgICAvLyBBbGxvdyBkcmFnZ2luZyBpZiB0b3VjaGluZyB3aXRoaW4gMC4zNCBub3JtYWxpemVkIHVuaXRzIE9SIGFueXdoZXJlIHdoZW4gb25seSAxIGNsdXN0ZXJcbiAgICAgIGlmIChiZXN0RGlzdCA8IDAuMzYgfHwgdGhpcy5jbHVzdGVycy5sZW5ndGggPT09IDEpIHtcbiAgICAgICAgdGhpcy5kcmFnZ2luZ0NsdXN0ZXJJZHggPSBiZXN0SWR4O1xuICAgICAgICBpZiAoYmVzdERpc3QgPCAwLjI0KSB7XG4gICAgICAgICAgdGhpcy5kcmFnT2Zmc2V0WCA9IHRoaXMuY2x1c3RlcnNbYmVzdElkeF0ueCAtIG5vcm0ueDtcbiAgICAgICAgICB0aGlzLmRyYWdPZmZzZXRZID0gdGhpcy5jbHVzdGVyc1tiZXN0SWR4XS55IC0gbm9ybS55O1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIFNtb290aGx5IHB1bGwgY2x1c3RlciB1bmRlciBwb2ludGVyIHdoZW4gY2xpY2tpbmcgbmVhcmJ5XG4gICAgICAgICAgdGhpcy5kcmFnT2Zmc2V0WCA9IDA7XG4gICAgICAgICAgdGhpcy5kcmFnT2Zmc2V0WSA9IDA7XG4gICAgICAgICAgdGhpcy5tb3ZlQ2x1c3RlclRvKGJlc3RJZHgsIG5vcm0ueCwgbm9ybS55KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLm92ZXJsYXlDYW52YXMuY2xhc3NMaXN0LmFkZCgnZHJhZ2dpbmcnKTtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICB0aGlzLm92ZXJsYXlDYW52YXMuc2V0UG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAvLyBJZ25vcmUgc3ludGhldGljIGV2ZW50IGNhcHR1cmUgZXJyb3JzXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMub3ZlcmxheUNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5kcmFnZ2luZ0NsdXN0ZXJJZHggPT09IG51bGwpIHJldHVybjtcbiAgICAgIGNvbnN0IHJlY3QgPSB0aGlzLm92ZXJsYXlDYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCBub3JtID0gdGhpcy5vdmVybGF5UmVuZGVyZXIuc2NyZWVuVG9Ob3JtKFxuICAgICAgICBlLmNsaWVudFggLSByZWN0LmxlZnQsXG4gICAgICAgIGUuY2xpZW50WSAtIHJlY3QudG9wXG4gICAgICApO1xuICAgICAgdGhpcy5tb3ZlQ2x1c3RlclRvKFxuICAgICAgICB0aGlzLmRyYWdnaW5nQ2x1c3RlcklkeCxcbiAgICAgICAgbm9ybS54ICsgdGhpcy5kcmFnT2Zmc2V0WCxcbiAgICAgICAgbm9ybS55ICsgdGhpcy5kcmFnT2Zmc2V0WVxuICAgICAgKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IGVuZERyYWcgPSAoZTogUG9pbnRlckV2ZW50KSA9PiB7XG4gICAgICBpZiAodGhpcy5kcmFnZ2luZ0NsdXN0ZXJJZHggPT09IG51bGwpIHJldHVybjtcbiAgICAgIHRoaXMuZHJhZ2dpbmdDbHVzdGVySWR4ID0gbnVsbDtcbiAgICAgIHRoaXMub3ZlcmxheUNhbnZhcy5jbGFzc0xpc3QucmVtb3ZlKCdkcmFnZ2luZycpO1xuICAgICAgdHJ5IHtcbiAgICAgICAgdGhpcy5vdmVybGF5Q2FudmFzLnJlbGVhc2VQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gSWdub3JlXG4gICAgICB9XG4gICAgfTtcbiAgICB0aGlzLm92ZXJsYXlDYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZW5kRHJhZyk7XG4gICAgdGhpcy5vdmVybGF5Q2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBlbmREcmFnKTtcblxuICAgIC8vIE1vdXNlIHdoZWVsIGFkanVzdHMgc2VsZWN0ZWQgY2x1c3RlciBtYXNzIHNtb290aGx5XG4gICAgdGhpcy5vdmVybGF5Q2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgICAnd2hlZWwnLFxuICAgICAgKGUpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5hY3RpdmVNb2RhbCkgcmV0dXJuO1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGNvbnN0IGMgPSB0aGlzLmNsdXN0ZXJzW3RoaXMuc2VsZWN0ZWRDbHVzdGVySW5kZXhdO1xuICAgICAgICBpZiAoIWMpIHJldHVybjtcbiAgICAgICAgY29uc3QgZGVsdGEgPSAtTWF0aC5zaWduKGUuZGVsdGFZKSAqIDAuMDQ7XG4gICAgICAgIGMubWFzcyA9IE1hdGgubWF4KDAuMjUsIE1hdGgubWluKDEuMjUsIGMubWFzcyArIGRlbHRhKSk7XG4gICAgICAgIHRoaXMuc3luY1NsaWRlcnNUb1NlbGVjdGVkQ2x1c3RlcigpO1xuICAgICAgfSxcbiAgICAgIHsgcGFzc2l2ZTogZmFsc2UgfVxuICAgICk7XG5cbiAgICAvLyBLZXlib2FyZCBjb250cm9scyBmb3IgYWNjZXNzaWJpbGl0eSAmIGZpbmUtdHVuaW5nXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnRHYW1lKDApO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnICYmIHRoaXMuYWN0aXZlTW9kYWwpIHtcbiAgICAgICAgdGhpcy5jbG9zZU1vZGFscygpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICB0aGlzLmtleXMuYWRkKGUua2V5LnRvTG93ZXJDYXNlKCkpO1xuICAgIH0pO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXl1cCcsIChlKSA9PiB7XG4gICAgICB0aGlzLmtleXMuZGVsZXRlKGUua2V5LnRvTG93ZXJDYXNlKCkpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBtb3ZlQ2x1c3RlclRvKGlkeDogbnVtYmVyLCBueDogbnVtYmVyLCBueTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IHRoaXMuY2x1c3RlcnNbaWR4XTtcbiAgICBpZiAoIWMpIHJldHVybjtcbiAgICBjLnggPSBNYXRoLm1heCgtMC45NSwgTWF0aC5taW4oMC45NSwgbngpKTtcbiAgICBjLnkgPSBNYXRoLm1heCgtMC43OCwgTWF0aC5taW4oMC43OCwgbnkpKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICBjb25zdCBoID0gd2luZG93LmlubmVySGVpZ2h0O1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMuZ2xSZW5kZXJlci5yZXNpemUodywgaCwgTWF0aC5taW4oZHByLCAxLjUpKTtcbiAgICB0aGlzLm92ZXJsYXlSZW5kZXJlci5yZXNpemUodywgaCwgZHByKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMCwgZHQpKTtcbiAgICB0aGlzLnRpbWUgKz0gY2xhbXBlZER0O1xuXG4gICAgaWYgKHRoaXMuZmxhc2hJbnRlbnNpdHkgPiAwKSB7XG4gICAgICB0aGlzLmZsYXNoSW50ZW5zaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5mbGFzaEludGVuc2l0eSAtIGNsYW1wZWREdCAqIDEuNCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAvLyBHZW50bGUgbGl2aW5nIGdyYXZpdGF0aW9uYWwgbGVuc2luZyBkZW1vIGZyYW1pbmcgdGhlIHRpdGxlIHNjcmVlbiFcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmNsdXN0ZXJzWzBdO1xuICAgICAgaWYgKGMpIHtcbiAgICAgICAgYy54ID0gLTAuNTggKyBNYXRoLmNvcyh0aGlzLnRpbWUgKiAwLjM1KSAqIDAuMTI7XG4gICAgICAgIGMueSA9IC0wLjE4ICsgTWF0aC5zaW4odGhpcy50aW1lICogMC40OCkgKiAwLjE7XG4gICAgICAgIGMubWFzcyA9IDAuOTUgKyBNYXRoLnNpbih0aGlzLnRpbWUgKiAwLjYpICogMC4xO1xuICAgICAgfVxuICAgICAgdGhpcy5tZXRyaWNzLmZvY3VzID0gMC44ODtcbiAgICAgIHRoaXMub3ZlcmxheVJlbmRlcmVyLnVwZGF0ZVBhcnRpY2xlcyhjbGFtcGVkRHQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmFjdGl2ZU1vZGFsKSB7XG4gICAgICB0aGlzLm92ZXJsYXlSZW5kZXJlci51cGRhdGVQYXJ0aWNsZXMoY2xhbXBlZER0KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBLZXlib2FyZCBmaW5lLXR1bmluZyBmb3Igc2VsZWN0ZWQgY2x1c3RlciAoV0FTRCAvIEFycm93IGtleXMgKyBRL0UgZm9yIG1hc3MpXG4gICAgY29uc3QgYWN0aXZlQ2x1c3RlciA9IHRoaXMuY2x1c3RlcnNbdGhpcy5zZWxlY3RlZENsdXN0ZXJJbmRleF07XG4gICAgaWYgKGFjdGl2ZUNsdXN0ZXIpIHtcbiAgICAgIGNvbnN0IG1vdmVTcGVlZCA9IDAuNDIgKiBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy5rZXlzLmhhcygnYXJyb3dsZWZ0JykgfHwgdGhpcy5rZXlzLmhhcygnYScpKSB7XG4gICAgICAgIHRoaXMubW92ZUNsdXN0ZXJUbyh0aGlzLnNlbGVjdGVkQ2x1c3RlckluZGV4LCBhY3RpdmVDbHVzdGVyLnggLSBtb3ZlU3BlZWQsIGFjdGl2ZUNsdXN0ZXIueSk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5rZXlzLmhhcygnYXJyb3dyaWdodCcpIHx8IHRoaXMua2V5cy5oYXMoJ2QnKSkge1xuICAgICAgICB0aGlzLm1vdmVDbHVzdGVyVG8odGhpcy5zZWxlY3RlZENsdXN0ZXJJbmRleCwgYWN0aXZlQ2x1c3Rlci54ICsgbW92ZVNwZWVkLCBhY3RpdmVDbHVzdGVyLnkpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMua2V5cy5oYXMoJ2Fycm93dXAnKSB8fCB0aGlzLmtleXMuaGFzKCd3JykpIHtcbiAgICAgICAgdGhpcy5tb3ZlQ2x1c3RlclRvKHRoaXMuc2VsZWN0ZWRDbHVzdGVySW5kZXgsIGFjdGl2ZUNsdXN0ZXIueCwgYWN0aXZlQ2x1c3Rlci55IC0gbW92ZVNwZWVkKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmtleXMuaGFzKCdhcnJvd2Rvd24nKSB8fCB0aGlzLmtleXMuaGFzKCdzJykpIHtcbiAgICAgICAgdGhpcy5tb3ZlQ2x1c3RlclRvKHRoaXMuc2VsZWN0ZWRDbHVzdGVySW5kZXgsIGFjdGl2ZUNsdXN0ZXIueCwgYWN0aXZlQ2x1c3Rlci55ICsgbW92ZVNwZWVkKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmtleXMuaGFzKCdlJykgfHwgdGhpcy5rZXlzLmhhcygnPScpKSB7XG4gICAgICAgIGFjdGl2ZUNsdXN0ZXIubWFzcyA9IE1hdGgubWluKDEuMjUsIGFjdGl2ZUNsdXN0ZXIubWFzcyArIDAuNDUgKiBjbGFtcGVkRHQpO1xuICAgICAgICB0aGlzLnN5bmNTbGlkZXJzVG9TZWxlY3RlZENsdXN0ZXIoKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmtleXMuaGFzKCdxJykgfHwgdGhpcy5rZXlzLmhhcygnLScpKSB7XG4gICAgICAgIGFjdGl2ZUNsdXN0ZXIubWFzcyA9IE1hdGgubWF4KDAuMjUsIGFjdGl2ZUNsdXN0ZXIubWFzcyAtIDAuNDUgKiBjbGFtcGVkRHQpO1xuICAgICAgICB0aGlzLnN5bmNTbGlkZXJzVG9TZWxlY3RlZENsdXN0ZXIoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBFdmFsdWF0ZSBncmF2aXRhdGlvbmFsIG9wdGljcyBhbGlnbm1lbnQgJiBtYWduaWZpY2F0aW9uXG4gICAgY29uc3QgbSA9IHRoaXMuY3VycmVudE1pc3Npb247XG4gICAgdGhpcy5tZXRyaWNzID0gZXZhbHVhdGVPYnNlcnZhdG9yeU1ldHJpY3MoXG4gICAgICBtLFxuICAgICAgdGhpcy5jbHVzdGVycyxcbiAgICAgIHRoaXMubWV0cmljcy5sb2NrUHJvZ3Jlc3MsXG4gICAgICBjbGFtcGVkRHRcbiAgICApO1xuXG4gICAgLy8gVXBkYXRlIGludGVyYWN0aXZlIHR1dG9yaWFsIHN0ZXBzIG9uIE1pc3Npb24gMVxuICAgIGlmIChtLmlzVHV0b3JpYWwpIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmNsdXN0ZXJzWzBdO1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoYy54IC0gbS5zb3VyY2UueCwgYy55IC0gbS5zb3VyY2UueSk7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDAgJiYgZGlzdCA8IDAuMjUpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAxO1xuICAgICAgICBpZiAoIXRoaXMucHJvZ3Jlc3Muc2VlbkNvbmNlcHRzLmluY2x1ZGVzKG0uaWQpKSB7XG4gICAgICAgICAgdGhpcy5kcmFnZ2luZ0NsdXN0ZXJJZHggPSBudWxsO1xuICAgICAgICAgIHRoaXMub3ZlcmxheUNhbnZhcy5jbGFzc0xpc3QucmVtb3ZlKCdkcmFnZ2luZycpO1xuICAgICAgICAgIHRoaXMub3BlbkNvbmNlcHRNb2RhbChtKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSAmJiBjLm1hc3MgPj0gMC42OCkge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDI7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGhhcm1vbmljIHN0YXJsaWdodCBhdWRpb1xuICAgIHRoaXMuYXVkaW8udXBkYXRlRm9jdXNIYXJtb255KHRoaXMubWV0cmljcy5mb2N1cyk7XG5cbiAgICAvLyBUcmlnZ2VyIHNwYXJrbGUgcmVmcmFjdGlvbiBjZWxlYnJhdGlvbiAmIGpvdXJuYWwgdW5sb2NrIG9uIEZvY3VzIExvY2shXG4gICAgaWYgKHRoaXMubWV0cmljcy5pc0xvY2tlZCAmJiAhdGhpcy5taXNzaW9uQ2FwdHVyZWRUaGlzUnVuKSB7XG4gICAgICB0aGlzLm1pc3Npb25DYXB0dXJlZFRoaXNSdW4gPSB0cnVlO1xuICAgICAgdGhpcy5mbGFzaEludGVuc2l0eSA9IDEuMDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVJlZnJhY3Rpb25DaGltZSgpO1xuICAgICAgaWYgKG5hdmlnYXRvci52aWJyYXRlKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoMjApO1xuICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAvLyBJZ25vcmUgdW5zdXBwb3J0ZWQgdmlicmF0ZVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGMgPSB0aGlzLmNsdXN0ZXJzWzBdO1xuICAgICAgdGhpcy5vdmVybGF5UmVuZGVyZXIuc3Bhd25SZWZyYWN0aW9uQnVyc3QoXG4gICAgICAgIGMueCxcbiAgICAgICAgYy55LFxuICAgICAgICBtYXNzVG9FaW5zdGVpblJhZGl1cyhjLm1hc3MpXG4gICAgICApO1xuXG4gICAgICAvLyBTYXZlIHByb2dyZXNzXG4gICAgICBpZiAoIXRoaXMucHJvZ3Jlc3MuY29tcGxldGVkSWRzLmluY2x1ZGVzKG0uaWQpKSB7XG4gICAgICAgIHRoaXMucHJvZ3Jlc3MuY29tcGxldGVkSWRzLnB1c2gobS5pZCk7XG4gICAgICB9XG4gICAgICBjb25zdCBwcmV2QmVzdCA9IHRoaXMucHJvZ3Jlc3MuYmVzdE1hZ25pZmljYXRpb25zW20uaWRdIHx8IDA7XG4gICAgICB0aGlzLnByb2dyZXNzLmJlc3RNYWduaWZpY2F0aW9uc1ttLmlkXSA9IE1hdGgubWF4KFxuICAgICAgICBwcmV2QmVzdCxcbiAgICAgICAgTWF0aC5yb3VuZCh0aGlzLm1ldHJpY3MubWFnbmlmaWNhdGlvbiAqIDEwKSAvIDEwXG4gICAgICApO1xuICAgICAgdGhpcy51cGRhdGVKb3VybmFsQ291bnRlcigpO1xuICAgICAgdm9pZCBzYXZlT2JzZXJ2YXRvcnlQcm9ncmVzcyh0aGlzLnByb2dyZXNzKTtcblxuICAgICAgLy8gT3BlbiBkaXNjb3ZlcnkgY2FyZCBhZnRlciBhIHNob3J0IDAuNTVzIGJlYXQgc28gdGhlIHBsYXllciBlbmpveXMgdGhlIHNwYXJrbGUgZmxhc2ghXG4gICAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMubWlzc2lvbkNhcHR1cmVkVGhpc1J1biAmJiAhdGhpcy5hY3RpdmVNb2RhbCkge1xuICAgICAgICAgIHRoaXMub3BlbkRpc2NvdmVyeU1vZGFsKCk7XG4gICAgICAgIH1cbiAgICAgIH0sIDU1MCk7XG4gICAgfVxuXG4gICAgdGhpcy5vdmVybGF5UmVuZGVyZXIudXBkYXRlUGFydGljbGVzKGNsYW1wZWREdCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IGZvY3VzUGN0ID0gTWF0aC5yb3VuZCh0aGlzLm1ldHJpY3MuZm9jdXMgKiAxMDApO1xuICAgIHRoaXMuaHVkTWFnVmFsdWUudGV4dENvbnRlbnQgPSBmb3JtYXRNYWduaWZpY2F0aW9uKHRoaXMubWV0cmljcy5tYWduaWZpY2F0aW9uKTtcbiAgICB0aGlzLmh1ZE1hZ1ZhbHVlLmNsYXNzTGlzdC50b2dnbGUoJ2xvY2tlZCcsIHRoaXMubWV0cmljcy5mb2N1cyA+PSAwLjkpO1xuICAgIHRoaXMuaHVkRm9jdXNQY3QudGV4dENvbnRlbnQgPSBgJHtmb2N1c1BjdH0lYDtcbiAgICB0aGlzLmh1ZEZvY3VzRmlsbC5zdHlsZS53aWR0aCA9IGAke2ZvY3VzUGN0fSVgO1xuXG4gICAgY29uc3QgbSA9IHRoaXMuY3VycmVudE1pc3Npb247XG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgY29uc3QgZHJhZ1dvcmQgPSBpc0NvYXJzZSA/ICdEcmFnJyA6ICdEcmFnJztcblxuICAgIGlmICh0aGlzLm1ldHJpY3MuZm9jdXMgPj0gMC45KSB7XG4gICAgICB0aGlzLmh1ZEhpbnRQaWxsLmNsYXNzTmFtZSA9ICdoaW50LXBpbGwgbG9ja2VkJztcbiAgICAgIHRoaXMuaHVkSGludFBpbGwudGV4dENvbnRlbnQgPVxuICAgICAgICAnXHUyNjA1IENvc21pYyBGb2N1cyBMb2NrZWQhIENhcHR1cmluZyBkZWVwLWZpZWxkIG9ic2VydmF0aW9uLi4uJztcbiAgICB9IGVsc2UgaWYgKG0uaXNUdXRvcmlhbCkge1xuICAgICAgdGhpcy5odWRIaW50UGlsbC5jbGFzc05hbWUgPSAnaGludC1waWxsIHR1dG9yaWFsJztcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCkge1xuICAgICAgICB0aGlzLmh1ZEhpbnRQaWxsLnRleHRDb250ZW50ID0gYFR1dG9yaWFsIFN0ZXAgMS8zOiAke2RyYWdXb3JkfSB0aGUgZ2xvd2luZyBnb2xkZW4gZ2FsYXh5IGNsdXN0ZXIgY2xvc2VyIHRvIHRoZSBmYWludCBjeWFuIGdhbGF4eSBcdTIwMTQgd2F0Y2ggdGhlIHNwYWNldGltZSBncmlkIGN1cnZlIWA7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAxKSB7XG4gICAgICAgIHRoaXMuaHVkSGludFBpbGwudGV4dENvbnRlbnQgPVxuICAgICAgICAgICdUdXRvcmlhbCBTdGVwIDIvMzogU2xpZGUgXCJDbHVzdGVyIE1hc3NcIiBoaWdoZXIgYXQgdGhlIGJvdHRvbSB0byBiZW5kIG1vcmUgc3RhcmxpZ2h0IGludG8gYSBicmlnaHQgY3lhbiBhcmMhJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuaHVkSGludFBpbGwudGV4dENvbnRlbnQgPVxuICAgICAgICAgICdUdXRvcmlhbCBTdGVwIDMvMzogRmluZS10dW5lIHRoZSBjbHVzdGVyIGp1c3Qgb2ZmLWNlbnRlciB1bnRpbCBGb2N1cyByZWFjaGVzIDkwJSshJztcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5odWRIaW50UGlsbC5jbGFzc05hbWUgPSAnaGludC1waWxsJztcbiAgICAgIHRoaXMuaHVkSGludFBpbGwudGV4dENvbnRlbnQgPSB0aGlzLm1ldHJpY3MuaGludDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBtID0gdGhpcy5jdXJyZW50TWlzc2lvbjtcbiAgICB0aGlzLmdsUmVuZGVyZXIucmVuZGVyKFxuICAgICAgdGhpcy50aW1lLFxuICAgICAgdGhpcy5jbHVzdGVycyxcbiAgICAgIG0uc291cmNlLFxuICAgICAgdGhpcy5tZXRyaWNzLmZvY3VzLFxuICAgICAgdGhpcy5mbGFzaEludGVuc2l0eVxuICAgICk7XG4gICAgdGhpcy5vdmVybGF5UmVuZGVyZXIucmVuZGVyKHtcbiAgICAgIHRpbWU6IHRoaXMudGltZSxcbiAgICAgIG1pc3Npb246IG0sXG4gICAgICBjbHVzdGVyczogdGhpcy5jbHVzdGVycyxcbiAgICAgIHNlbGVjdGVkSW5kZXg6IHRoaXMuc2VsZWN0ZWRDbHVzdGVySW5kZXgsXG4gICAgICBmb2N1czogdGhpcy5tZXRyaWNzLmZvY3VzLFxuICAgICAgbG9ja1Byb2dyZXNzOiB0aGlzLm1ldHJpY3MubG9ja1Byb2dyZXNzLFxuICAgICAgc2hvd0dyaWQ6IHRoaXMuc2hvd0dyaWQsXG4gICAgICBzaG93Q3JpdGljYWxDdXJ2ZTogdGhpcy5zaG93Q3JpdGljYWxDdXJ2ZSxcbiAgICAgIGlzVGl0bGU6IHRoaXMuc2NyZWVuID09PSAndGl0bGUnLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBsb29wID0gKG5vdzogbnVtYmVyKTogdm9pZCA9PiB7XG4gICAgY29uc3QgZHQgPSAobm93IC0gdGhpcy5sYXN0UmFmTXMpIC8gMTAwMDtcbiAgICB0aGlzLmxhc3RSYWZNcyA9IG5vdztcbiAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICB0aGlzLnN0ZXAoZHQpO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlcigpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9O1xuXG4gIC8qKlxuICAgKiBIZWxwZXIgZm9yIGRldGVybWluaXN0aWMgcGxheXRlc3RpbmcgJiBhY2Nlc3NpYmlsaXR5OiBwbGFjZXMgY2x1c3RlcnMgY2xlYW5seVxuICAgKiBpbnRvIHRoZSB0YXJnZXQgYWxpZ25tZW50IHpvbmUgZm9yIHRoZSBjdXJyZW50IG1pc3Npb24uXG4gICAqL1xuICBwdWJsaWMgc25hcFRvRm9jdXMoKTogdm9pZCB7XG4gICAgY29uc3QgbSA9IHRoaXMuY3VycmVudE1pc3Npb247XG4gICAgY29uc3QgdCA9IG0udGFyZ2V0O1xuICAgIGlmICh0LnR3aW5Nb2RlICYmIHRoaXMuY2x1c3RlcnMubGVuZ3RoID49IDIpIHtcbiAgICAgIHRoaXMuY2x1c3RlcnNbMF0ueCA9IG0uc291cmNlLnggLSAwLjE3O1xuICAgICAgdGhpcy5jbHVzdGVyc1swXS55ID0gbS5zb3VyY2UueTtcbiAgICAgIHRoaXMuY2x1c3RlcnNbMF0ubWFzcyA9ICh0LmlkZWFsTWFzc01pbiArIHQuaWRlYWxNYXNzTWF4KSAqIDAuNTtcbiAgICAgIHRoaXMuY2x1c3RlcnNbMV0ueCA9IG0uc291cmNlLnggKyAwLjE3O1xuICAgICAgdGhpcy5jbHVzdGVyc1sxXS55ID0gbS5zb3VyY2UueTtcbiAgICAgIHRoaXMuY2x1c3RlcnNbMV0ubWFzcyA9ICh0LmlkZWFsTWFzc01pbiArIHQuaWRlYWxNYXNzTWF4KSAqIDAuNTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuY2x1c3RlcnMubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgYyA9IHRoaXMuY2x1c3RlcnNbMF07XG4gICAgICBjLm1hc3MgPSAodC5pZGVhbE1hc3NNaW4gKyB0LmlkZWFsTWFzc01heCkgKiAwLjU7XG4gICAgICBpZiAodC5jcml0aWNhbEN1cnZlTW9kZSkge1xuICAgICAgICBjb25zdCB0aGV0YUUgPSBtYXNzVG9FaW5zdGVpblJhZGl1cyhjLm1hc3MpO1xuICAgICAgICBjLnggPSBtLnNvdXJjZS54IC0gdGhldGFFO1xuICAgICAgICBjLnkgPSBtLnNvdXJjZS55O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3Qgb2Zmc2V0ID0gKHQuaWRlYWxPZmZzZXRNaW4gKyB0LmlkZWFsT2Zmc2V0TWF4KSAqIDAuNTtcbiAgICAgICAgYy54ID0gbS5zb3VyY2UueCAtIG9mZnNldDtcbiAgICAgICAgYy55ID0gbS5zb3VyY2UueTtcbiAgICAgIH1cbiAgICAgIGlmICh0LmlkZWFsRWxsaXB0aWNpdHlNaW4gIT09IHVuZGVmaW5lZCAmJiB0LmlkZWFsRWxsaXB0aWNpdHlNYXggIT09IHVuZGVmaW5lZCkge1xuICAgICAgICBjLmVsbGlwdGljaXR5ID0gKHQuaWRlYWxFbGxpcHRpY2l0eU1pbiArIHQuaWRlYWxFbGxpcHRpY2l0eU1heCkgKiAwLjU7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuc3luY1NsaWRlcnNUb1NlbGVjdGVkQ2x1c3RlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBleHBvc2VHYW1lSGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICBjb25zdCBjID0gc2VsZi5jbHVzdGVyc1swXSA/PyB7IHg6IDAsIHk6IDAsIG1hc3M6IDAgfTtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBzY3JlZW46IHNlbGYuc2NyZWVuLFxuICAgICAgICAgIHNjb3JlOiBzZWxmLnByb2dyZXNzLmNvbXBsZXRlZElkcy5sZW5ndGggKiAxMDAgKyBNYXRoLnJvdW5kKHNlbGYubWV0cmljcy5mb2N1cyAqIDEwMCksXG4gICAgICAgICAgbGl2ZXM6IDMsXG4gICAgICAgICAgbWlzc2lvbkluZGV4OiBzZWxmLm1pc3Npb25JbmRleCxcbiAgICAgICAgICBtaXNzaW9uSWQ6IHNlbGYuY3VycmVudE1pc3Npb24uaWQsXG4gICAgICAgICAgZm9jdXM6IE1hdGgucm91bmQoc2VsZi5tZXRyaWNzLmZvY3VzICogMTAwMCkgLyAxMDAwLFxuICAgICAgICAgIG1hZ25pZmljYXRpb246IE1hdGgucm91bmQoc2VsZi5tZXRyaWNzLm1hZ25pZmljYXRpb24gKiAxMCkgLyAxMCxcbiAgICAgICAgICBjb21wbGV0ZWRDb3VudDogc2VsZi5wcm9ncmVzcy5jb21wbGV0ZWRJZHMubGVuZ3RoLFxuICAgICAgICAgIHR1dG9yaWFsU3RlcDogc2VsZi50dXRvcmlhbFN0ZXAsXG4gICAgICAgICAgbW9kYWxPcGVuOiBzZWxmLmFjdGl2ZU1vZGFsLFxuICAgICAgICAgIHBsYXllcjoge1xuICAgICAgICAgICAgeDogTWF0aC5yb3VuZChjLnggKiAxMDAwKSAvIDEwMDAsXG4gICAgICAgICAgICB5OiBNYXRoLnJvdW5kKGMueSAqIDEwMDApIC8gMTAwMCxcbiAgICAgICAgICAgIG1hc3M6IE1hdGgucm91bmQoYy5tYXNzICogMTAwKSAvIDEwMCxcbiAgICAgICAgICB9LFxuICAgICAgICB9O1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDE2KSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzZWxmLnN0ZXAoZHQpO1xuICAgICAgICB9XG4gICAgICAgIHNlbGYucmVuZGVyKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc2VsZWN0TWlzc2lvbihpbmRleDogbnVtYmVyKSB7XG4gICAgICAgIHNlbGYuY2xvc2VNb2RhbHMoKTtcbiAgICAgICAgc2VsZi5sb2FkTWlzc2lvbihpbmRleCwgZmFsc2UpO1xuICAgICAgICBzZWxmLnJlbmRlcigpO1xuICAgICAgfSxcbiAgICAgIHNuYXBUb0ZvY3VzKCkge1xuICAgICAgICBzZWxmLnNuYXBUb0ZvY3VzKCk7XG4gICAgICAgIHNlbGYuc3RlcCgwLjAxNik7XG4gICAgICAgIHNlbGYucmVuZGVyKCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgdHJ5IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnQgcmVhZGluZXNzIEFQSSBpcyB1bmF2YWlsYWJsZVxuICB9XG4gIG5ldyBDb3NtaWNMZW5zT2JzZXJ2YXRvcnkoKTtcbn1cblxudm9pZCBib290KCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQUVPLE1BQU0sV0FBNEI7QUFBQSxJQUN2QztBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsWUFBWTtBQUFBLE1BQ1osWUFBWTtBQUFBLE1BQ1osZUFBZTtBQUFBLE1BQ2YsV0FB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LG9CQUFvQixLQUFxQjtBQUN2RCxRQUFJLE9BQU8sS0FBSztBQUNkLGFBQU8sR0FBRyxLQUFLLE1BQU0sR0FBRyxFQUFFLGVBQWUsQ0FBQztBQUFBLElBQzVDO0FBQ0EsV0FBTyxHQUFHLElBQUksUUFBUSxDQUFDLENBQUM7QUFBQSxFQUMxQjs7O0FDclFBLE1BQU0sV0FBVztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBZWpCLE1BQU0sV0FBVztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFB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
