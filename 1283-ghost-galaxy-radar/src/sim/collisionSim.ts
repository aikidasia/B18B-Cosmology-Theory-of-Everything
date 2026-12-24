import type { CollisionState, SimParticle } from '../types';

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createCollisionState(
  impactVelocityKmS = 320,
  impactOffsetKpc = 2.0,
): CollisionState {
  const rand = seeded(2026);
  const startX = 24;
  const halfOffset = impactOffsetKpc * 0.5;
  // Convert km/s to visual kpc/sec (1 sim second = 18 Myr; 300 km/s ~ 5.5 kpc/sec)
  const vKpcPerSec = (impactVelocityKmS / 300) * 7.2;

  const particles: SimParticle[] = [];

  const spawnGalaxyParticles = (
    parentIndex: 0 | 1,
    cx: number,
    cy: number,
    vx: number,
  ) => {
    // 80 collisionless dark matter halo particles
    for (let i = 0; i < 80; i++) {
      const a = rand() * Math.PI * 2;
      const r = 1.6 + Math.pow(rand(), 0.72) * 8.2;
      particles.push({
        x: cx + Math.cos(a) * r,
        y: cy + Math.sin(a) * r,
        vx: vx + (rand() - 0.5) * 0.6,
        vy: (rand() - 0.5) * 0.6,
        kind: 'dm',
        parentIndex,
        size: 1.4 + rand() * 1.8,
        alpha: 0.28 + rand() * 0.32,
      });
    }
    // 65 collisional baryonic gas/star particles
    for (let i = 0; i < 65; i++) {
      const a = rand() * Math.PI * 2;
      const r = Math.pow(rand(), 1.1) * 4.4;
      particles.push({
        x: cx + Math.cos(a) * r,
        y: cy + Math.sin(a) * r,
        vx: vx + (rand() - 0.5) * 0.45,
        vy: (rand() - 0.5) * 0.45,
        kind: 'gas',
        parentIndex,
        size: 1.5 + rand() * 2.0,
        alpha: 0.55 + rand() * 0.4,
      });
    }
  };

  spawnGalaxyParticles(0, -startX, -halfOffset, vKpcPerSec);
  spawnGalaxyParticles(1, startX, halfOffset, -vKpcPerSec);

  return {
    running: false,
    completed: false,
    impactVelocityKmS,
    impactOffsetKpc,
    elapsedMyr: 0,
    impactTriggered: false,
    shockFlash: 0,
    haloA: { x: -startX, y: -halfOffset, vx: vKpcPerSec, vy: 0 },
    haloB: { x: startX, y: halfOffset, vx: -vKpcPerSec, vy: 0 },
    coreA: { x: -startX, y: -halfOffset, vx: vKpcPerSec, vy: 0 },
    coreB: { x: startX, y: halfOffset, vx: -vKpcPerSec, vy: 0 },
    relics: [],
    particles,
    haloSeparationKpc: 0,
    relicDarkMatterPct: 85,
    outcomeType: 'idle',
    outcomeText: 'Ready to launch. Adjust velocity and offset, then press LAUNCH.',
  };
}

export interface CollisionStepResult {
  impactJustHappened: boolean;
  completedJustNow: boolean;
}

export function stepCollisionState(
  state: CollisionState,
  dt: number,
): CollisionStepResult {
  let impactJustHappened = false;
  let completedJustNow = false;

  if (state.shockFlash > 0) {
    state.shockFlash = Math.max(0, state.shockFlash - dt * 0.9);
  }

  if (!state.running || state.completed) {
    return { impactJustHappened, completedJustNow };
  }

  const clampedDt = Math.min(dt, 0.05);
  state.elapsedMyr += clampedDt * 22;

  const isHighSpeed = state.impactVelocityKmS >= 230;
  const isDirectHit = state.impactOffsetKpc <= 6.5;
  const isSlowMerger = state.impactVelocityKmS < 195 && state.impactOffsetKpc <= 7.5;

  // Check for central overlap (impact moment)
  const coreDist = Math.hypot(
    state.coreB.x - state.coreA.x,
    state.coreB.y - state.coreA.y,
  );

  if (!state.impactTriggered && coreDist < Math.max(4.8, state.impactOffsetKpc + 2.2)) {
    state.impactTriggered = true;
    state.shockFlash = 1.0;
    impactJustHappened = true;

    if (isHighSpeed && isDirectHit) {
      // Bullet-Dwarf separation: gas shocks and stalls in the middle while DM halos fly through!
      state.coreA.vx *= 0.14;
      state.coreB.vx *= 0.14;
      state.coreA.vy = -0.35;
      state.coreB.vy = 0.35;

      // Dark matter halos barely slow down (collisionless)
      state.haloA.vx *= 0.92;
      state.haloB.vx *= 0.92;

      // Spawn two condensed Dark-Matter-Free Relics (like DF2 & DF4) along the trail
      state.relics = [
        { x: -3.2, y: -0.6, radius: 2.3, label: 'DF2-like Relic', glow: 1.0 },
        { x: 3.4, y: 0.7, radius: 1.9, label: 'DF4-like Relic', glow: 1.0 },
      ];
      state.outcomeType = 'bullet-relic';
      state.outcomeText =
        'SEPARATION ACTIVE! Dark-matter halos passed right through, leaving shocked gas to condense into dark-matter-free relics!';
    } else if (isSlowMerger) {
      // Slow merger: both halos and cores bind gravitationally in the center
      state.haloA.vx *= 0.22;
      state.haloB.vx *= 0.22;
      state.coreA.vx *= 0.18;
      state.coreB.vx *= 0.18;
      state.outcomeType = 'slow-merger';
      state.outcomeText =
        'SLOW MERGER: Impact speed was too low—gravity pulled both dark-matter halos and stars into one merged galaxy.';
    } else {
      // Grazing flyby: wide offset, weak stripping
      state.haloA.vx *= 0.94;
      state.haloB.vx *= 0.94;
      state.coreA.vx *= 0.82;
      state.coreB.vx *= 0.82;
      state.haloA.vy = 0.55;
      state.haloB.vy = -0.55;
      state.coreA.vy = 0.45;
      state.coreB.vy = -0.45;
      state.outcomeType = 'grazing-flyby';
      state.outcomeText =
        'GRAZING FLYBY: Impact offset was too wide for a strong shock. Both galaxies kept most of their dark matter.';
    }
  }

  // Advance macro centers
  const drag = state.outcomeType === 'slow-merger' ? Math.exp(-clampedDt * 1.15) : 1.0;
  state.haloA.vx *= drag;
  state.haloB.vx *= drag;
  state.haloA.x += state.haloA.vx * clampedDt;
  state.haloA.y += state.haloA.vy * clampedDt;
  state.haloB.x += state.haloB.vx * clampedDt;
  state.haloB.y += state.haloB.vy * clampedDt;

  const coreDrag = state.impactTriggered && state.outcomeType !== 'grazing-flyby'
    ? Math.exp(-clampedDt * 0.9)
    : 1.0;
  state.coreA.vx *= coreDrag;
  state.coreB.vx *= coreDrag;
  state.coreA.x += state.coreA.vx * clampedDt;
  state.coreA.y += state.coreA.vy * clampedDt;
  state.coreB.x += state.coreB.vx * clampedDt;
  state.coreB.y += state.coreB.vy * clampedDt;

  // Drift relics gently outward along the collision trail
  if (state.relics.length >= 2) {
    state.relics[0].x -= 0.42 * clampedDt;
    state.relics[0].y -= 0.08 * clampedDt;
    state.relics[1].x += 0.44 * clampedDt;
    state.relics[1].y += 0.09 * clampedDt;
  }

  // Advance particles coupled softly to their parent halo or shocked gas core
  for (const p of state.particles) {
    if (p.kind === 'dm') {
      const target = p.parentIndex === 0 ? state.haloA : state.haloB;
      const dx = target.x - p.x;
      const dy = target.y - p.y;
      p.vx += dx * 0.55 * clampedDt;
      p.vy += dy * 0.55 * clampedDt;
      p.vx += (target.vx - p.vx) * 2.2 * clampedDt;
      p.vy += (target.vy - p.vy) * 2.2 * clampedDt;
    } else {
      let targetX = p.parentIndex === 0 ? state.coreA.x : state.coreB.x;
      let targetY = p.parentIndex === 0 ? state.coreA.y : state.coreB.y;
      let targetVx = p.parentIndex === 0 ? state.coreA.vx : state.coreB.vx;
      let targetVy = p.parentIndex === 0 ? state.coreA.vy : state.coreB.vy;

      if (state.outcomeType === 'bullet-relic' && state.relics.length >= 2) {
        const relic = state.relics[p.parentIndex];
        targetX = relic.x;
        targetY = relic.y;
        targetVx = 0;
        targetVy = 0;
      }

      const dx = targetX - p.x;
      const dy = targetY - p.y;
      p.vx += dx * 1.45 * clampedDt;
      p.vy += dy * 1.45 * clampedDt;
      p.vx += (targetVx - p.vx) * 2.8 * clampedDt;
      p.vy += (targetVy - p.vy) * 2.8 * clampedDt;
    }

    p.x += p.vx * clampedDt;
    p.y += p.vy * clampedDt;
  }

  // Update separation & dark-matter fraction metrics
  if (state.impactTriggered) {
    const sepA = Math.hypot(state.haloA.x - state.coreA.x, state.haloA.y - state.coreA.y);
    const sepB = Math.hypot(state.haloB.x - state.coreB.x, state.haloB.y - state.coreB.y);
    state.haloSeparationKpc = Math.round(((sepA + sepB) * 0.5) * 10) / 10;

    if (state.outcomeType === 'bullet-relic') {
      const stripRatio = Math.min(1, state.haloSeparationKpc / 14);
      state.relicDarkMatterPct = Math.max(2, Math.round(85 - stripRatio * 83));
    } else if (state.outcomeType === 'slow-merger') {
      state.relicDarkMatterPct = 86;
    } else {
      state.relicDarkMatterPct = Math.max(58, Math.round(85 - state.haloSeparationKpc * 1.8));
    }
  }

  // Finish after ~175 Myr or when halos exit frame
  if (state.elapsedMyr >= 175 || Math.abs(state.haloA.x) > 34) {
    state.running = false;
    state.completed = true;
    completedJustNow = true;
    if (state.outcomeType === 'bullet-relic') {
      state.outcomeText =
        'SUCCESS! Dark-matter halos detached cleanly, leaving dark-matter-free relics (like DF2 & DF4) behind!';
    }
  }

  return { impactJustHappened, completedJustNow };
}
