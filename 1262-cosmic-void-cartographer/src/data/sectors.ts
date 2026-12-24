import { GalaxyNode, SectorDefinition, TargetFilament, TargetVoid } from '../types';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeGalaxy(
  id: string,
  name: string,
  x: number,
  y: number,
  zMly: number,
  massClass: 'cluster' | 'galaxy' | 'dwarf',
  isAnchor: boolean,
  rng: () => number
): GalaxyNode {
  // Hubble-Lemaître approximation: H0 ≈ 70 km/s/Mpc ≈ 21.5 km/s/Mly, c ≈ 299,792 km/s
  const redshift = Number((zMly / 13950).toFixed(4));
  const velocityKms = Math.round(redshift * 299792);
  const specRoll = rng();
  const spectrumType: 'spiral' | 'elliptical' | 'quasar' =
    massClass === 'cluster'
      ? 'elliptical'
      : specRoll > 0.88
        ? 'quasar'
        : specRoll > 0.35
          ? 'spiral'
          : 'elliptical';

  return {
    id,
    name,
    x,
    y,
    zMly,
    redshift,
    velocityKms,
    massClass,
    isAnchor,
    spectrumType,
    scanned: false,
    brightness: isAnchor ? 1.15 : massClass === 'galaxy' ? 0.65 + rng() * 0.35 : 0.4 + rng() * 0.25,
    hueShift: (rng() - 0.5) * 32,
  };
}

function populateFilamentBridge(
  galaxies: GalaxyNode[],
  a: GalaxyNode,
  b: GalaxyNode,
  count: number,
  spreadXY: number,
  spreadZ: number,
  prefix: string,
  rng: () => number,
  voidsToAvoid: TargetVoid[]
) {
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count + (rng() - 0.5) * 0.08;
    const clampedT = Math.max(0.06, Math.min(0.94, t));
    const bx = a.x + (b.x - a.x) * clampedT + (rng() - 0.5) * spreadXY;
    const by = a.y + (b.y - a.y) * clampedT + (rng() - 0.5) * spreadXY;
    const bz = a.zMly + (b.zMly - a.zMly) * clampedT + (rng() - 0.5) * spreadZ;

    // Keep voids authentically underdense
    const inVoid = voidsToAvoid.some((v) => {
      const dx = bx - v.x;
      const dy = by - v.y;
      const dz = bz - v.zMly;
      return Math.hypot(dx, dy, dz) < v.radiusMly * 0.94;
    });
    if (inVoid) continue;

    galaxies.push(
      makeGalaxy(
        `${prefix}_${i}`,
        `SDSS-${prefix.toUpperCase()}-${100 + i}`,
        bx,
        by,
        Math.round(bz),
        rng() > 0.45 ? 'galaxy' : 'dwarf',
        false,
        rng
      )
    );
  }
}

function populateFieldHalo(
  galaxies: GalaxyNode[],
  count: number,
  minMly: number,
  maxMly: number,
  voidsToAvoid: TargetVoid[],
  prefix: string,
  rng: () => number
) {
  let added = 0;
  let attempts = 0;
  while (added < count && attempts < count * 8) {
    attempts++;
    const angle = rng() * Math.PI * 2;
    const radius = 50 + Math.sqrt(rng()) * 340;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    const zMly = Math.round(minMly + rng() * (maxMly - minMly));

    const inVoid = voidsToAvoid.some((v) => {
      const dist = Math.hypot(x - v.x, y - v.y, zMly - v.zMly);
      // Allow ~3% rare lonely void galaxies (just like the real ~60 in Boötes!)
      return dist < v.radiusMly * 0.96 && rng() > 0.025;
    });
    if (inVoid) continue;

    galaxies.push(
      makeGalaxy(
        `${prefix}_bg_${added}`,
        `CAT-${prefix.toUpperCase()}-${200 + added}`,
        x,
        y,
        zMly,
        rng() > 0.72 ? 'galaxy' : 'dwarf',
        false,
        rng
      )
    );
    added++;
  }
}

function buildSector1(): SectorDefinition {
  const rng = mulberry32(126201);
  const targetVoids: TargetVoid[] = [
    {
      id: 'void_bootes',
      name: 'Boötes Void',
      x: 15,
      y: 5,
      zMly: 700,
      radiusMly: 165, // 330 Mly diameter!
      targetUnderdensity: 84,
      mapped: false,
      points: 350,
      funFact:
        'At ~330 million light-years wide, the Boötes Void could fit over 3,000 Milky Way galaxies lined up side by side—yet only ~60 galaxies have ever been spotted inside it!',
    },
    {
      id: 'void_hercules_pocket',
      name: 'Northern Local Void',
      x: -145,
      y: -115,
      zMly: 540,
      radiusMly: 95,
      targetUnderdensity: 80,
      mapped: false,
      points: 220,
      funFact:
        'Smaller cosmic voids stack in 3D like bubbles in foam—scrubbing Redshift slices reveals pockets hidden in front of or behind the Boötes Void.',
    },
  ];

  const anchors: GalaxyNode[] = [
    makeGalaxy('s1_a1', 'Corona Borealis Cluster', -195, -95, 700, 'cluster', true, rng),
    makeGalaxy('s1_a2', 'Boötes North Rim', 20, -210, 705, 'cluster', true, rng),
    makeGalaxy('s1_a3', 'Hercules-East Supercluster', 225, -45, 695, 'cluster', true, rng),
    makeGalaxy('s1_a4', 'Virgo-Deep Rim Cluster', 165, 190, 700, 'cluster', true, rng),
    makeGalaxy('s1_a5', 'Serpens South Wall Node', -160, 175, 705, 'cluster', true, rng),
    // Secondary slice cluster pair at 540 Mly
    makeGalaxy('s1_a6', 'Local Ridge Alpha', 70, -165, 540, 'cluster', true, rng),
    makeGalaxy('s1_a7', 'Local Ridge Beta', 210, 40, 545, 'cluster', true, rng),
  ];

  const galaxies: GalaxyNode[] = [...anchors];

  // Add 3 authentic lonely galaxies inside the Boötes Void so students see it's *nearly* empty, not literally 0
  galaxies.push(
    makeGalaxy('s1_lonely1', 'CG 637 (Void Galaxy)', -35, 30, 705, 'dwarf', false, rng),
    makeGalaxy('s1_lonely2', 'MRK 845 (Isolated)', 52, -28, 692, 'dwarf', false, rng)
  );

  const targetFilaments: TargetFilament[] = [
    { id: 's1_f1', name: 'Corona–Boötes Bridge', nodeA: 's1_a1', nodeB: 's1_a2', sliceCenterMly: 700, traced: false, points: 140 },
    { id: 's1_f2', name: 'Boötes–Hercules Arc', nodeA: 's1_a2', nodeB: 's1_a3', sliceCenterMly: 700, traced: false, points: 140 },
    { id: 's1_f3', name: 'Eastern Rim Filament', nodeA: 's1_a3', nodeB: 's1_a4', sliceCenterMly: 700, traced: false, points: 140 },
    { id: 's1_f4', name: 'Southern Boundary Thread', nodeA: 's1_a4', nodeB: 's1_a5', sliceCenterMly: 700, traced: false, points: 140 },
    { id: 's1_f5', name: 'Foreground Ridge Filament', nodeA: 's1_a6', nodeB: 's1_a7', sliceCenterMly: 540, traced: false, points: 150 },
  ];

  const byId = new Map(anchors.map((g) => [g.id, g]));
  for (const f of targetFilaments) {
    populateFilamentBridge(galaxies, byId.get(f.nodeA)!, byId.get(f.nodeB)!, 22, 34, 38, f.id, rng, targetVoids);
  }
  // Extra decorative ring filament closing the west rim
  populateFilamentBridge(galaxies, byId.get('s1_a5')!, byId.get('s1_a1')!, 20, 36, 40, 's1_west', rng, targetVoids);
  populateFieldHalo(galaxies, 170, 420, 980, targetVoids, 's1', rng);

  return {
    id: 'sector_bootes',
    index: 0,
    shortTitle: 'Sector 1: Boötes Void',
    title: 'Local Filament & Boötes Void',
    subtitle: 'Map the 330 Mly Boötes Void and the luminous galaxy filaments framing it.',
    minMly: 420,
    maxMly: 980,
    defaultSliceMly: 620,
    sliceThicknessMly: 110,
    introWizardId: 'wizard_welcome',
    completionTakeaway:
      'You mapped the Boötes Void and its surrounding galaxy filaments—revealing why astronomers compare the universe to a glowing cosmic sponge!',
    completionFact:
      'Fun Fact: Even though Boötes Void is 330 million light-years wide, light from its far edge has been traveling toward Earth since before the first dinosaurs appeared!',
    spectrographGoal: 2,
    galaxies,
    targetFilaments,
    targetVoids,
  };
}

function buildSector2(): SectorDefinition {
  const rng = mulberry32(126202);
  const targetVoids: TargetVoid[] = [
    {
      id: 'void_sloan_north',
      name: 'Northern Wall Void',
      x: -40,
      y: -155,
      zMly: 1000,
      radiusMly: 115,
      targetUnderdensity: 82,
      mapped: false,
      points: 260,
      funFact:
        'Giant galaxy walls and giant voids are cosmic partners: gravity drained galaxies out of this void to build the Sloan Great Wall right beside it.',
    },
    {
      id: 'void_sloan_south',
      name: 'Sculptor-Side Void',
      x: 85,
      y: 165,
      zMly: 920,
      radiusMly: 110,
      targetUnderdensity: 82,
      mapped: false,
      points: 260,
      funFact:
        'Mapping flanking voids at different Redshift slices helps astronomers measure how much invisible dark matter pulls on giant walls.',
    },
  ];

  const anchors: GalaxyNode[] = [
    makeGalaxy('s2_a1', 'Sloan West Anchor', -280, 75, 1000, 'cluster', true, rng),
    makeGalaxy('s2_a2', 'Abell 1809 Supercluster', -145, 5, 1005, 'cluster', true, rng),
    makeGalaxy('s2_a3', 'Sloan Core Nexus (SCL 126)', 5, -18, 1000, 'cluster', true, rng),
    makeGalaxy('s2_a4', 'Virgo-Sloan Bridge', 155, 10, 995, 'cluster', true, rng),
    makeGalaxy('s2_a5', 'Sloan East Spur', 275, 85, 1005, 'cluster', true, rng),
    makeGalaxy('s2_a6', 'Deep Spur Node', -180, 175, 920, 'cluster', true, rng),
  ];

  const galaxies: GalaxyNode[] = [...anchors];

  const targetFilaments: TargetFilament[] = [
    { id: 's2_f1', name: 'Sloan West Spine', nodeA: 's2_a1', nodeB: 's2_a2', sliceCenterMly: 1000, traced: false, points: 150 },
    { id: 's2_f2', name: 'Central Great Wall', nodeA: 's2_a2', nodeB: 's2_a3', sliceCenterMly: 1000, traced: false, points: 160 },
    { id: 's2_f3', name: 'Eastern Great Wall', nodeA: 's2_a3', nodeB: 's2_a4', sliceCenterMly: 1000, traced: false, points: 160 },
    { id: 's2_f4', name: 'Sloan East Tail', nodeA: 's2_a4', nodeB: 's2_a5', sliceCenterMly: 1000, traced: false, points: 150 },
    { id: 's2_f5', name: 'Southern Feeder Filament', nodeA: 's2_a1', nodeB: 's2_a6', sliceCenterMly: 950, traced: false, points: 150 },
  ];

  const byId = new Map(anchors.map((g) => [g.id, g]));
  for (const f of targetFilaments) {
    populateFilamentBridge(galaxies, byId.get(f.nodeA)!, byId.get(f.nodeB)!, 28, 32, 36, f.id, rng, targetVoids);
  }
  populateFieldHalo(galaxies, 185, 720, 1280, targetVoids, 's2', rng);

  return {
    id: 'sector_sloan',
    index: 1,
    shortTitle: 'Sector 2: Sloan Great Wall',
    title: 'The Sloan Great Wall',
    subtitle: 'Trace the colossal galaxy supercluster wall and the deep voids flanking it.',
    minMly: 720,
    maxMly: 1280,
    defaultSliceMly: 1000,
    sliceThicknessMly: 115,
    introWizardId: 'wizard_sloan',
    completionTakeaway:
      'You charted the Sloan Great Wall—one of the densest cosmic ribbons in the observable universe—along with the voids gravity emptied to form it!',
    completionFact:
      'Fun Fact: The real Sloan Great Wall is about 1.38 billion light-years long—nearly 1/60th the diameter of the entire observable universe!',
    spectrographGoal: 3,
    galaxies,
    targetFilaments,
    targetVoids,
  };
}

function buildSector3(): SectorDefinition {
  const rng = mulberry32(126203);
  const targetVoids: TargetVoid[] = [
    {
      id: 'void_eridanus',
      name: 'Eridanus-Class Supervoid',
      x: -95,
      y: -25,
      zMly: 1240,
      radiusMly: 145,
      targetUnderdensity: 85,
      mapped: false,
      points: 340,
      funFact:
        'As Dark Energy accelerates cosmic expansion, giant supervoids actually cool light passing through them slightly—leaving a faint Cold Spot in the Cosmic Microwave Background!',
    },
    {
      id: 'void_dark_bubble',
      name: 'Deep Horizon Void',
      x: 150,
      y: 75,
      zMly: 1120,
      radiusMly: 110,
      targetUnderdensity: 83,
      mapped: false,
      points: 280,
      funFact:
        'Over the next 5 billion years, Dark Energy will push voids like this wider while thinning out the faint bridges between clusters.',
    },
  ];

  const anchors: GalaxyNode[] = [
    makeGalaxy('s3_a1', 'Deep Rim North', -120, -215, 1240, 'cluster', true, rng),
    makeGalaxy('s3_a2', 'Central Divider Node', 85, -135, 1240, 'cluster', true, rng),
    makeGalaxy('s3_a3', 'Quasar Beacon QSO-9', 245, -105, 1120, 'cluster', true, rng),
    makeGalaxy('s3_a4', 'Deep Rim South', -70, 185, 1240, 'cluster', true, rng),
    makeGalaxy('s3_a5', 'Far Horizon Cluster', -265, 55, 1240, 'cluster', true, rng),
    makeGalaxy('s3_a6', 'Southern Arch Node', 105, 225, 1120, 'cluster', true, rng),
  ];

  const galaxies: GalaxyNode[] = [...anchors];

  const targetFilaments: TargetFilament[] = [
    { id: 's3_f1', name: 'Northern Expansion Arc', nodeA: 's3_a1', nodeB: 's3_a2', sliceCenterMly: 1240, traced: false, points: 170 },
    { id: 's3_f2', name: 'Quasar Spire Bridge', nodeA: 's3_a2', nodeB: 's3_a3', sliceCenterMly: 1180, traced: false, points: 170 },
    { id: 's3_f3', name: 'Western Supervoid Wall', nodeA: 's3_a1', nodeB: 's3_a5', sliceCenterMly: 1240, traced: false, points: 170 },
    { id: 's3_f4', name: 'Southern Void Rim', nodeA: 's3_a5', nodeB: 's3_a4', sliceCenterMly: 1240, traced: false, points: 170 },
    { id: 's3_f5', name: 'Horizon Tether', nodeA: 's3_a4', nodeB: 's3_a6', sliceCenterMly: 1180, traced: false, points: 170 },
  ];

  const byId = new Map(anchors.map((g) => [g.id, g]));
  for (const f of targetFilaments) {
    populateFilamentBridge(galaxies, byId.get(f.nodeA)!, byId.get(f.nodeB)!, 24, 32, 38, f.id, rng, targetVoids);
  }
  populateFieldHalo(galaxies, 180, 920, 1480, targetVoids, 's3', rng);

  return {
    id: 'sector_dark_energy',
    index: 2,
    shortTitle: 'Sector 3: Deep Survey',
    title: 'Deep Survey & Dark Energy',
    subtitle: 'Explore high-redshift supervoids and toggle +5 Gyr Dark Energy expansion.',
    minMly: 920,
    maxMly: 1480,
    defaultSliceMly: 1240,
    sliceThicknessMly: 120,
    introWizardId: 'wizard_dark_energy',
    completionTakeaway:
      'Congratulations, Master Cartographer! You mapped all three sectors of the Cosmic Web—connecting gravity’s filaments with Dark Energy’s expanding voids.',
    completionFact:
      'Real-World Connection: Modern telescopes like DESI, Euclid, and the Vera C. Rubin Observatory map millions of galaxies using this exact 3D redshift-slice technique!',
    spectrographGoal: 3,
    hasDarkEnergyToggle: true,
    galaxies,
    targetFilaments,
    targetVoids,
  };
}

export function createAllSectors(): SectorDefinition[] {
  return [buildSector1(), buildSector2(), buildSector3()];
}
