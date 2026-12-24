import {
  BasinId,
  GalaxyParticle,
  LevelConfig,
  ProbeReading,
  Streamline,
  Vec2,
} from './types';

export const WORLD_HALF_X = 1.0;
export const WORLD_HALF_Y = 0.56;

const GRID_COLS = 96;
const GRID_ROWS = 56;

/** Calibration factor converting normalized field speed to realistic cosmography km/s (~600 km/s near Milky Way). */
const SPEED_TO_KMS = 385;

export interface SectorFieldData {
  level: LevelConfig;
  gridCols: number;
  gridRows: number;
  basinGrid: Uint8Array; // 0 = laniakea, 1 = perseus
  dividePoints: Vec2[];
  peculiarStreamlines: Streamline[];
  hubbleStreamlines: Streamline[];
}

export function computePeculiarVelocity(
  level: LevelConfig,
  x: number,
  y: number
): Vec2 {
  let vx = level.ambientFlow ? level.ambientFlow.x : 0;
  let vy = level.ambientFlow ? level.ambientFlow.y : 0;

  for (let i = 0; i < level.nodes.length; i++) {
    const n = level.nodes[i];
    const dx = n.x - x;
    const dy = n.y - y;
    const distSq = dx * dx + dy * dy;
    const softSq = n.softening * n.softening;
    const denom = Math.pow(distSq + softSq, n.falloff);
    const factor = n.strength / denom;
    vx += dx * factor;
    vy += dy * factor;
  }

  return { x: vx, y: vy };
}

export function computeDisplayVelocity(
  level: LevelConfig,
  x: number,
  y: number,
  hubbleFactor: number
): Vec2 {
  const pec = computePeculiarVelocity(level, x, y);
  if (hubbleFactor <= 0.001 || level.hubbleStrength <= 0) {
    return pec;
  }
  const hx = (x - level.milkyWay.x) * level.hubbleStrength * hubbleFactor;
  const hy = (y - level.milkyWay.y) * level.hubbleStrength * hubbleFactor;
  return { x: pec.x + hx, y: pec.y + hy };
}

export function velocityToKmS(vx: number, vy: number): number {
  const mag = Math.hypot(vx, vy);
  // Softly compress extreme core singularities while keeping ~600 km/s at Milky Way
  const compressed = mag / (1 + mag * 0.22);
  return Math.round(Math.min(1450, Math.max(45, compressed * SPEED_TO_KMS)));
}

export function classifyPointBasin(
  level: LevelConfig,
  startX: number,
  startY: number
): BasinId {
  let x = startX;
  let y = startY;
  const stepSize = 0.024;
  const maxSteps = 110;

  for (let s = 0; s < maxSteps; s++) {
    // Check if we've fallen into an attractor core
    for (let i = 0; i < level.nodes.length; i++) {
      const n = level.nodes[i];
      if (n.strength > 0) {
        const dx = n.x - x;
        const dy = n.y - y;
        if (dx * dx + dy * dy < 0.0045) {
          return n.basin;
        }
      }
    }

    const v = computePeculiarVelocity(level, x, y);
    const mag = Math.hypot(v.x, v.y);
    if (mag < 1e-4) break;
    x += (v.x / mag) * stepSize;
    y += (v.y / mag) * stepSize;

    if (Math.abs(x) > 1.45 || Math.abs(y) > 0.95) {
      return x < 0 ? 'laniakea' : 'perseus';
    }
  }

  // Fallback: nearest positive attractor weighted by strength
  let bestScore = -Infinity;
  let bestBasin: BasinId = 'laniakea';
  for (let i = 0; i < level.nodes.length; i++) {
    const n = level.nodes[i];
    if (n.strength <= 0) continue;
    const d = Math.hypot(n.x - x, n.y - y) + 0.05;
    const score = n.strength / d;
    if (score > bestScore) {
      bestScore = score;
      bestBasin = n.basin;
    }
  }
  return bestBasin;
}

function gridToWorld(gx: number, gy: number): Vec2 {
  const x = -WORLD_HALF_X + (gx / (GRID_COLS - 1)) * (WORLD_HALF_X * 2);
  const y = -WORLD_HALF_Y + (gy / (GRID_ROWS - 1)) * (WORLD_HALF_Y * 2);
  return { x, y };
}

export function lookupBasinFast(field: SectorFieldData, x: number, y: number): BasinId {
  const u = (x + WORLD_HALF_X) / (WORLD_HALF_X * 2);
  const v = (y + WORLD_HALF_Y) / (WORLD_HALF_Y * 2);
  const gx = Math.max(0, Math.min(field.gridCols - 1, Math.round(u * (field.gridCols - 1))));
  const gy = Math.max(0, Math.min(field.gridRows - 1, Math.round(v * (field.gridRows - 1))));
  return field.basinGrid[gy * field.gridCols + gx] === 0 ? 'laniakea' : 'perseus';
}

function traceStreamline(
  level: LevelConfig,
  seedX: number,
  seedY: number,
  hubbleFactor: number,
  basin: BasinId,
  prominence: number,
  phase: number
): Streamline | null {
  const step = 0.018;
  const maxForward = 72;
  const maxBackward = 56;
  const forward: Vec2[] = [];
  const backward: Vec2[] = [];

  let speedSum = 0;
  let speedCount = 0;

  const isNearNode = (px: number, py: number, stopAtPositive: boolean): boolean => {
    for (let i = 0; i < level.nodes.length; i++) {
      const n = level.nodes[i];
      if (stopAtPositive && n.strength > 0) {
        const d2 = (n.x - px) * (n.x - px) + (n.y - py) * (n.y - py);
        if (d2 < 0.0022) return true;
      } else if (!stopAtPositive && n.strength < 0) {
        const d2 = (n.x - px) * (n.x - px) + (n.y - py) * (n.y - py);
        if (d2 < 0.003) return true;
      }
    }
    return false;
  };

  // Forward trace
  let x = seedX;
  let y = seedY;
  for (let i = 0; i < maxForward; i++) {
    if (Math.abs(x) > WORLD_HALF_X * 1.03 || Math.abs(y) > WORLD_HALF_Y * 1.04) break;
    const v = computeDisplayVelocity(level, x, y, hubbleFactor);
    const mag = Math.hypot(v.x, v.y);
    if (mag < 1e-4) break;
    speedSum += velocityToKmS(v.x, v.y);
    speedCount++;
    x += (v.x / mag) * step;
    y += (v.y / mag) * step;
    forward.push({ x, y });
    if (hubbleFactor < 0.5 && isNearNode(x, y, true)) break;
  }

  // Backward trace
  x = seedX;
  y = seedY;
  for (let i = 0; i < maxBackward; i++) {
    if (Math.abs(x) > WORLD_HALF_X * 1.03 || Math.abs(y) > WORLD_HALF_Y * 1.04) break;
    const v = computeDisplayVelocity(level, x, y, hubbleFactor);
    const mag = Math.hypot(v.x, v.y);
    if (mag < 1e-4) break;
    x -= (v.x / mag) * step;
    y -= (v.y / mag) * step;
    backward.push({ x, y });
    if (hubbleFactor < 0.5 && isNearNode(x, y, false)) break;
    if (
      hubbleFactor >= 0.5 &&
      Math.hypot(x - level.milkyWay.x, y - level.milkyWay.y) < 0.035
    ) {
      break;
    }
  }

  backward.reverse();
  const points: Vec2[] = [...backward, { x: seedX, y: seedY }, ...forward];
  if (points.length < 7) return null;

  return {
    points,
    basin,
    avgSpeed: speedCount > 0 ? speedSum / speedCount : 450,
    prominence,
    phase,
  };
}

/** Deterministic PRNG for consistent, clean streamline layouts across reloads. */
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

export function buildSectorField(level: LevelConfig): SectorFieldData {
  const basinGrid = new Uint8Array(GRID_COLS * GRID_ROWS);

  for (let gy = 0; gy < GRID_ROWS; gy++) {
    for (let gx = 0; gx < GRID_COLS; gx++) {
      const p = gridToWorld(gx, gy);
      const b = classifyPointBasin(level, p.x, p.y);
      basinGrid[gy * GRID_COLS + gx] = b === 'laniakea' ? 0 : 1;
    }
  }

  // Extract true watershed divide contour points (stay slightly inside outer border for playability)
  const dividePoints: Vec2[] = [];
  for (let gy = 2; gy < GRID_ROWS - 3; gy++) {
    for (let gx = 2; gx < GRID_COLS - 3; gx++) {
      const idx = gy * GRID_COLS + gx;
      const cur = basinGrid[idx];
      const right = basinGrid[idx + 1];
      const down = basinGrid[idx + GRID_COLS];
      if (cur !== right || cur !== down) {
        const p = gridToWorld(gx + 0.5, gy + 0.5);
        if (Math.abs(p.x) <= 0.92 && Math.abs(p.y) <= 0.50) {
          dividePoints.push(p);
        }
      }
    }
  }

  const rand = mulberry32(1263 + level.id * 97);

  // Build lush feather-like peculiar velocity streamlines
  const peculiarStreamlines: Streamline[] = [];
  const seedCols = 14;
  const seedRows = 9;
  for (let r = 0; r < seedRows; r++) {
    for (let c = 0; c < seedCols; c++) {
      const jx = (rand() - 0.5) * 0.08;
      const jy = (rand() - 0.5) * 0.07;
      const sx = -0.94 + (c / (seedCols - 1)) * 1.88 + jx;
      const sy = -0.5 + (r / (seedRows - 1)) * 1.0 + jy;
      const basin = classifyPointBasin(level, sx, sy);
      const prominence = basin === 'laniakea' ? 0.62 + rand() * 0.38 : 0.48 + rand() * 0.36;
      const sl = traceStreamline(level, sx, sy, 0, basin, prominence, rand() * Math.PI * 2);
      if (sl) peculiarStreamlines.push(sl);
    }
  }

  // Add extra radial feather plumes around the Great Attractor & Milky Way for the iconic golden Laniakea look
  const coreNode = level.nodes.find((n) => n.basin === 'laniakea');
  if (coreNode) {
    for (let k = 0; k < 18; k++) {
      const ang = (k / 18) * Math.PI * 2 + (rand() - 0.5) * 0.12;
      const dist = 0.2 + rand() * 0.24;
      const sx = Math.max(-0.92, Math.min(0.92, coreNode.x + Math.cos(ang) * dist));
      const sy = Math.max(-0.5, Math.min(0.5, coreNode.y + Math.sin(ang) * dist));
      const basin = classifyPointBasin(level, sx, sy);
      const sl = traceStreamline(level, sx, sy, 0, basin, 0.92, rand() * Math.PI * 2);
      if (sl) peculiarStreamlines.push(sl);
    }
  }

  // Build Hubble expansion streamlines (radial outward from Milky Way) if level uses Hubble flow
  const hubbleStreamlines: Streamline[] = [];
  if (level.hubbleStrength > 0) {
    const rays = 44;
    for (let i = 0; i < rays; i++) {
      const ang = (i / rays) * Math.PI * 2 + (rand() - 0.5) * 0.04;
      const dist = 0.14 + (i % 3) * 0.12;
      const sx = level.milkyWay.x + Math.cos(ang) * dist;
      const sy = level.milkyWay.y + Math.sin(ang) * dist;
      const sl = traceStreamline(level, sx, sy, 1, 'perseus', 0.65, rand() * Math.PI * 2);
      if (sl) hubbleStreamlines.push(sl);
    }
  }

  return {
    level,
    gridCols: GRID_COLS,
    gridRows: GRID_ROWS,
    basinGrid,
    dividePoints,
    peculiarStreamlines,
    hubbleStreamlines,
  };
}

export function createGalaxyParticles(
  field: SectorFieldData,
  count: number
): GalaxyParticle[] {
  const particles: GalaxyParticle[] = [];
  for (let i = 0; i < count; i++) {
    const x = (Math.random() * 2 - 1) * WORLD_HALF_X * 0.98;
    const y = (Math.random() * 2 - 1) * WORLD_HALF_Y * 0.98;
    const basin = lookupBasinFast(field, x, y);
    particles.push({
      x,
      y,
      prevX: x,
      prevY: y,
      basin,
      age: Math.random() * 5.0,
      maxAge: 3.2 + Math.random() * 3.8,
      size: 1.2 + Math.random() * 1.9,
      brightness: 0.55 + Math.random() * 0.45,
    });
  }
  return particles;
}

export function stepGalaxyParticles(
  field: SectorFieldData,
  particles: GalaxyParticle[],
  dt: number,
  hubbleFactor: number
): void {
  const level = field.level;
  const clampedDt = Math.min(dt, 0.05);

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.prevX = p.x;
    p.prevY = p.y;
    p.age += clampedDt;

    const v = computeDisplayVelocity(level, p.x, p.y, hubbleFactor);
    const speed = Math.hypot(v.x, v.y);
    // Visual speed proportional to peculiar velocity (capped so cores don't slingshot)
    const visSpeed = Math.min(0.42, Math.max(0.045, speed * 0.11));
    if (speed > 1e-4) {
      p.x += (v.x / speed) * visSpeed * clampedDt;
      p.y += (v.y / speed) * visSpeed * clampedDt;
    }

    let respawn =
      p.age >= p.maxAge ||
      Math.abs(p.x) > WORLD_HALF_X * 1.04 ||
      Math.abs(p.y) > WORLD_HALF_Y * 1.05;

    if (!respawn && hubbleFactor < 0.5) {
      for (let j = 0; j < level.nodes.length; j++) {
        const n = level.nodes[j];
        if (n.strength > 0) {
          const dx = n.x - p.x;
          const dy = n.y - p.y;
          if (dx * dx + dy * dy < 0.002) {
            respawn = true;
            break;
          }
        }
      }
    }

    if (respawn) {
      p.x = (Math.random() * 2 - 1) * WORLD_HALF_X * 0.96;
      p.y = (Math.random() * 2 - 1) * WORLD_HALF_Y * 0.96;
      p.prevX = p.x;
      p.prevY = p.y;
      p.age = 0;
      p.maxAge = 3.2 + Math.random() * 3.8;
      p.basin = lookupBasinFast(field, p.x, p.y);
    }
  }
}

export function sampleProbe(
  field: SectorFieldData,
  worldPos: Vec2,
  hubbleFactor: number
): ProbeReading {
  const v = computeDisplayVelocity(field.level, worldPos.x, worldPos.y, hubbleFactor);
  const speedKmS = velocityToKmS(v.x, v.y);
  const angleDeg = Math.round(((Math.atan2(v.y, v.x) * 180) / Math.PI + 360) % 360);
  const basin = lookupBasinFast(field, worldPos.x, worldPos.y);
  return {
    worldPos: { x: worldPos.x, y: worldPos.y },
    vx: v.x,
    vy: v.y,
    speedKmS,
    angleDeg,
    basin,
    hubbleActive: hubbleFactor > 0.3,
  };
}
