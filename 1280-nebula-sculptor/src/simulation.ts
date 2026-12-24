import { STAGES } from './data';
import {
  BrushId,
  CompanionStar,
  ElementType,
  FilterMode,
  FloatingText,
  GasParticle,
  GravityEddy,
  MagneticStorm,
  ScreenState,
  SolarFlare,
  SpectraCounts,
  SpectrumOrb,
  StageConfig,
  SweepTrailPoint,
  ToolId,
} from './types';

export interface SimCallbacks {
  onConceptTrigger: (conceptId: string) => void;
  onStageClear: (stage: StageConfig, resonance: number) => void;
  onPlaySfx: (kind: 'sweep' | 'collect' | 'resonance' | 'flare' | 'storm' | 'clear') => void;
}

const SECTOR_COUNT = 24;
const PARTICLE_COUNT = 420;

export class NebulaSimulation {
  public screen: ScreenState = 'title';
  public paused = false;
  public time = 0;

  public width = 1280;
  public height = 720;
  public cx = 640;
  public cy = 360;
  public baseScale = 210;

  public stageIndex = 0;
  public score = 0;
  public energy = 20;
  public spectra: SpectraCounts = { oiii: 0, halpha: 0, nsii: 0 };

  public activeBrush: BrushId = 'sweep';
  public unlockedBrushes = new Set<BrushId>(['sweep']);
  public unlockedTools = new Set<ToolId>();
  public filterMode: FilterMode = 'all';
  public showVectors = false;

  public resonance = 0;
  public resonanceHoldTimer = 0;
  public stageCleared = false;
  public freeSculptMode = false;
  public sectorScores: number[] = new Array(SECTOR_COUNT).fill(0);
  public sectorMeanRadii: number[] = new Array(SECTOR_COUNT).fill(0);

  public particles: GasParticle[] = [];
  public orbs: SpectrumOrb[] = [];
  public flares: SolarFlare[] = [];
  public eddies: GravityEddy[] = [];
  public sweepTrail: SweepTrailPoint[] = [];
  public floatingTexts: FloatingText[] = [];

  public companion: CompanionStar = {
    enabled: false,
    angle: 0,
    orbitRadius: 0.34,
    angularSpeed: 1.05,
    x: 0,
    y: 0,
  };

  public storm: MagneticStorm = {
    state: 'calm',
    timer: 0,
    cooldown: 11,
    warningDuration: 2.6,
    activeDuration: 5.5,
  };

  // Interactive tutorial state (-1 = completed/skipped)
  public tutorialStep = 0;
  public tutorialHasSwept = false;
  public tutorialCollectedOrb = false;

  public pointer = { x: 0, y: 0, active: false };
  private nextEntityId = 1;
  private orbSpawnTimer = 2.5;
  private flareSpawnTimer = 6.0;
  private eddySpawnTimer = 8.0;
  private energyTickAccum = 0;
  private lastResonanceChimeAt = 0;
  private callbacks: SimCallbacks;

  constructor(callbacks: SimCallbacks) {
    this.callbacks = callbacks;
    this.initParticles(0);
  }

  public get stage(): StageConfig {
    return STAGES[Math.min(this.stageIndex, STAGES.length - 1)];
  }

  public resize(width: number, height: number): void {
    const prevCx = this.cx;
    const prevCy = this.cy;
    const prevScale = this.baseScale || 200;

    this.width = Math.max(320, width);
    this.height = Math.max(320, height);
    this.cx = this.width * 0.5;
    this.cy = this.height * 0.5;

    const minDim = Math.min(this.width, this.height);
    // Leave comfortable room for HUD top/bottom bars on both landscape and portrait
    this.baseScale = Math.max(105, Math.min(255, minDim * 0.34));

    const ratio = this.baseScale / prevScale;
    for (const p of this.particles) {
      p.x = this.cx + (p.x - prevCx) * ratio;
      p.y = this.cy + (p.y - prevCy) * ratio;
      p.prevX = p.x;
      p.prevY = p.y;
    }
    for (const o of this.orbs) {
      o.x = this.cx + (o.x - prevCx) * ratio;
      o.y = this.cy + (o.y - prevCy) * ratio;
    }
    for (const e of this.eddies) {
      e.x = this.cx + (e.x - prevCx) * ratio;
      e.y = this.cy + (e.y - prevCy) * ratio;
    }
    this.updateCompanionPos();
  }

  public loadStage(index: number, resetParticles = true): void {
    this.stageIndex = Math.max(0, Math.min(index, STAGES.length - 1));
    this.stageCleared = false;
    this.freeSculptMode = false;
    this.resonanceHoldTimer = 0;
    this.flares = [];
    this.eddies = [];
    this.orbs = [];
    this.orbSpawnTimer = 1.6;
    this.flareSpawnTimer = 5.5;
    this.eddySpawnTimer = 7.0;
    this.storm.state = 'calm';
    this.storm.cooldown = 9.5;
    this.storm.timer = 0;

    if (resetParticles) {
      this.initParticles(this.stageIndex);
    }

    // Spawn 2 initial wavelength orbs so the nebula immediately has rewarding targets
    this.spawnSpectrumOrb();
    this.spawnSpectrumOrb();

    // Trigger stage-appropriate K-12 concept explanations when playing
    if (this.screen === 'playing') {
      const st = this.stage;
      if (st.hasCompanionHint) {
        this.callbacks.onConceptTrigger('companion_star');
      } else if (st.hasEddies && !st.hasStorms) {
        this.callbacks.onConceptTrigger('gravity_eddy');
      } else if (st.hasStorms) {
        this.callbacks.onConceptTrigger('magnetic_storm');
      }
    }
  }

  private initParticles(stageIdx: number): void {
    this.particles = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const t = i / PARTICLE_COUNT;
      const theta = t * Math.PI * 2 + (Math.random() - 0.5) * 0.18;

      // Distribute across O III (inner emerald/teal), H-alpha (outer crimson/magenta), and N II/S II accents
      let element: ElementType;
      let layerOffset: number;
      if (i % 10 < 5) {
        element = 'oiii';
        layerOffset = -0.8 + (Math.random() - 0.5) * 0.4;
      } else if (i % 10 < 9) {
        element = 'halpha';
        layerOffset = 0.75 + (Math.random() - 0.5) * 0.45;
      } else {
        element = 'nsii';
        layerOffset = 0.1 + (Math.random() - 0.5) * 0.6;
      }

      // Start as an uneven, un-sculpted Red Giant puff so the player visibly sculpts it onto the target shell
      const lump =
        stageIdx === 0
          ? 0.44 + 0.38 * Math.sin(2 * theta + 0.6) + 0.22 * Math.cos(3 * theta)
          : stageIdx === 1
            ? 0.78 + 0.28 * Math.cos(2 * theta)
            : 0.48 + 0.42 * Math.sin(3 * theta - 0.5);

      const r = this.baseScale * Math.max(0.26, Math.min(1.24, lump + layerOffset * 0.14 + (Math.random() - 0.5) * 0.18));
      const x = this.cx + Math.cos(theta) * r;
      const y = this.cy + Math.sin(theta) * r;

      this.particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: -Math.sin(theta) * (4 + Math.random() * 8),
        vy: Math.cos(theta) * (4 + Math.random() * 8),
        element,
        size: element === 'nsii' ? 12 + Math.random() * 10 : 15 + Math.random() * 16,
        alpha: 0.48 + Math.random() * 0.42,
        phase: Math.random() * Math.PI * 2,
        layerOffset,
      });
    }
    this.updateCompanionPos();
    this.evaluateResonance();
  }

  public applySweep(x: number, y: number, dx: number, dy: number): void {
    if (this.paused || this.screen !== 'playing') return;

    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.active = true;

    const speed = Math.hypot(dx, dy);
    if (speed < 0.5) return;

    this.tutorialHasSwept = true;

    const inverted = this.storm.state === 'active';
    const sign = inverted ? -1 : 1;
    const effDx = dx * sign;
    const effDy = dy * sign;

    this.sweepTrail.push({
      x,
      y,
      age: 0,
      inverted,
      brush: this.activeBrush,
    });
    if (this.sweepTrail.length > 42) {
      this.sweepTrail.shift();
    }

    if (speed > 4) {
      this.callbacks.onPlaySfx('sweep');
    }

    const brushRadius =
      this.activeBrush === 'stabilizer'
        ? this.baseScale * 0.56
        : this.activeBrush === 'toroidal'
          ? this.baseScale * 0.52
          : this.baseScale * 0.44;
    const r2 = brushRadius * brushRadius;
    const strength = this.activeBrush === 'dipole' ? 1.55 : 1.35;

    // Mirror point for Dipole Pinch brush
    const mx = 2 * this.cx - x;
    const my = 2 * this.cy - y;

    const st = this.stage;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const px = p.x - x;
      const py = p.y - y;
      const dist2 = px * px + py * py;

      if (dist2 < r2) {
        const falloff = 1 - Math.sqrt(dist2) / brushRadius;
        const w = falloff * falloff;

        if (this.activeBrush === 'toroidal') {
          // Tangential swirl around center + drag direction
          const rx = p.x - this.cx;
          const ry = p.y - this.cy;
          const rLen = Math.hypot(rx, ry) || 1;
          // Cross product to determine CW vs CCW swirl from drag
          const cross = (rx * effDy - ry * effDx) >= 0 ? 1 : -1;
          const tx = (-ry / rLen) * cross;
          const ty = (rx / rLen) * cross;
          p.vx += (tx * speed * 1.15 + effDx * 0.45) * w * 2.2;
          p.vy += (ty * speed * 1.15 + effDy * 0.45) * w * 2.2;
        } else if (this.activeBrush === 'stabilizer') {
          // Smoothly guide particles toward the exact target morphology curve!
          const theta = Math.atan2(p.y - this.cy, p.x - this.cx);
          const targetR = st.targetRadiusAtAngle(theta, this.baseScale, p.layerOffset * 0.4);
          const curR = Math.hypot(p.x - this.cx, p.y - this.cy) || 1;
          const diffR = targetR - curR;
          p.vx += ((p.x - this.cx) / curR) * diffR * w * 0.55 + effDx * w * 0.4;
          p.vy += ((p.y - this.cy) / curR) * diffR * w * 0.55 + effDy * w * 0.4;
          p.vx *= 1 - 0.15 * w;
          p.vy *= 1 - 0.15 * w;
        } else {
          // Standard Sweep or Dipole Pinch primary side
          p.vx += effDx * w * strength * 2.1;
          p.vy += effDy * w * strength * 2.1;
        }
      }

      // Dipole Pinch mirrors force symmetrically on the opposite side of the star
      if (this.activeBrush === 'dipole') {
        const mpx = p.x - mx;
        const mpy = p.y - my;
        const mdist2 = mpx * mpx + mpy * mpy;
        if (mdist2 < r2) {
          const mfalloff = 1 - Math.sqrt(mdist2) / brushRadius;
          const mw = mfalloff * mfalloff;
          p.vx -= effDx * mw * strength * 2.1;
          p.vy -= effDy * mw * strength * 2.1;
        }
      }
    }

    // Collect any wavelength orbs touched by the sweep
    this.checkOrbCollection(x, y, 42);

    // Deflect charging Solar Flares if swept across
    for (const flare of this.flares) {
      if (flare.deflected) continue;
      const distFromCore = Math.hypot(x - this.cx, y - this.cy);
      if (distFromCore > 24 && distFromCore < this.baseScale * 1.25) {
        const pAngle = Math.atan2(y - this.cy, x - this.cx);
        const angleDiff = Math.abs(normalizeAngle(pAngle - flare.angle));
        if (angleDiff < flare.width * 0.75) {
          flare.deflected = true;
          this.energy += 8;
          this.score += 35;
          this.addFloatingText(x, y, 'Flare Deflected! +8', '#00f5d4');
          this.callbacks.onPlaySfx('collect');
        }
      }
    }

    // Dissipate Rogue Gravity Eddies if swept across
    for (let i = this.eddies.length - 1; i >= 0; i--) {
      const eddy = this.eddies[i];
      const d = Math.hypot(x - eddy.x, y - eddy.y);
      if (d < eddy.radius + 26) {
        eddy.life += this.activeBrush === 'stabilizer' ? 2.4 : 0.75;
        if (eddy.life >= eddy.maxLife) {
          this.energy += 10;
          this.score += 45;
          this.addFloatingText(eddy.x, eddy.y, 'Eddy Cleared! +10', '#a855f7');
          this.callbacks.onPlaySfx('collect');
          this.eddies.splice(i, 1);
        }
      }
    }
  }

  public tapAt(x: number, y: number): void {
    if (this.paused || this.screen !== 'playing') return;
    this.pointer.x = x;
    this.pointer.y = y;
    this.checkOrbCollection(x, y, 52);
  }

  private checkOrbCollection(x: number, y: number, radiusPad: number): void {
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const orb = this.orbs[i];
      const d = Math.hypot(x - orb.x, y - orb.y);
      if (d <= orb.radius + radiusPad) {
        this.orbs.splice(i, 1);
        this.spectra[orb.element] += 1;
        this.energy += 12;
        this.score += 50;
        this.tutorialCollectedOrb = true;
        const color =
          orb.element === 'oiii' ? '#00f5d4' : orb.element === 'halpha' ? '#ff2a85' : '#c084fc';
        this.addFloatingText(orb.x, orb.y, `${orb.label} +1`, color);
        this.callbacks.onPlaySfx('collect');
      }
    }
  }

  public addFloatingText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push({
      x,
      y,
      vy: -28,
      text,
      color,
      age: 0,
      maxAge: 1.35,
    });
    if (this.floatingTexts.length > 18) {
      this.floatingTexts.shift();
    }
  }

  public step(dt: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(dt, 0.05);
    this.time += clampedDt;

    // Fade sweep trail
    for (let i = this.sweepTrail.length - 1; i >= 0; i--) {
      this.sweepTrail[i].age += clampedDt;
      if (this.sweepTrail[i].age > 0.55) {
        this.sweepTrail.splice(i, 1);
      }
    }

    // Update floating texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.age += clampedDt;
      ft.y += ft.vy * clampedDt;
      if (ft.age >= ft.maxAge) {
        this.floatingTexts.splice(i, 1);
      }
    }

    // Companion Star orbit
    if (this.companion.enabled || this.screen === 'title') {
      this.companion.angle += this.companion.angularSpeed * clampedDt;
      this.updateCompanionPos();
    }

    // Title screen gentle ambient nebula swirl
    if (this.screen === 'title') {
      this.stepTitleAmbient(clampedDt);
      return;
    }

    const st = this.stage;

    // Update Magnetic Storm (Flux Surge) cycle on stages that enable it
    if (st.hasStorms && !this.freeSculptMode) {
      this.updateMagneticStorm(clampedDt);
    } else {
      this.storm.state = 'calm';
    }

    // Spawn & update Wavelength Spectra orbs
    this.orbSpawnTimer -= clampedDt;
    if (this.orbSpawnTimer <= 0 && this.orbs.length < 4) {
      this.spawnSpectrumOrb();
      this.orbSpawnTimer = 4.2 + Math.random() * 2.4;
    }
    this.updateOrbs(clampedDt);

    // Spawn & update Solar Flares
    if (st.hasFlares && this.tutorialStep < 0) {
      this.flareSpawnTimer -= clampedDt;
      if (this.flareSpawnTimer <= 0 && this.flares.length < 1) {
        this.spawnSolarFlare();
        this.flareSpawnTimer = 8.5 + Math.random() * 3.5;
      }
    }
    this.updateFlares(clampedDt);

    // Spawn & update Rogue Gravity Eddies
    if (st.hasEddies && this.tutorialStep < 0) {
      this.eddySpawnTimer -= clampedDt;
      if (this.eddySpawnTimer <= 0 && this.eddies.length < 2) {
        this.spawnGravityEddy();
        this.eddySpawnTimer = 9.0 + Math.random() * 3.0;
      }
    }
    this.updateEddies(clampedDt);

    // Integrate ionized gas particles
    this.stepParticles(clampedDt);

    // Evaluate Resonance Mastery
    this.evaluateResonance();

    // Passive Stellar Energy & Score from high resonance
    this.energyTickAccum += clampedDt;
    if (this.energyTickAccum >= 1.0) {
      this.energyTickAccum -= 1.0;
      if (this.resonance >= 55) {
        const gain = this.resonance >= st.targetResonance ? 4 : 2;
        this.energy += gain;
        this.score += gain * 5;
      }
    }

    // Stage Resonance Lock check
    if (!this.stageCleared && this.tutorialStep < 0) {
      if (this.resonance >= st.targetResonance) {
        if (this.resonanceHoldTimer === 0 && this.time - this.lastResonanceChimeAt > 3) {
          this.lastResonanceChimeAt = this.time;
          this.callbacks.onPlaySfx('resonance');
        }
        this.resonanceHoldTimer += clampedDt;
        if (this.resonanceHoldTimer >= st.holdDuration) {
          this.stageCleared = true;
          this.energy += st.rewardEnergy;
          this.score += 250 + Math.round(this.resonance * 4);
          this.callbacks.onPlaySfx('clear');
          this.callbacks.onStageClear(st, Math.round(this.resonance));
        }
      } else {
        this.resonanceHoldTimer = Math.max(0, this.resonanceHoldTimer - clampedDt * 0.7);
      }
    }
  }

  private stepTitleAmbient(dt: number): void {
    const targetStage = STAGES[3]; // Lush Butterfly/Hourglass preview on title screen
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.prevX = p.x;
      p.prevY = p.y;
      const dx = p.x - this.cx;
      const dy = p.y - this.cy;
      const r = Math.hypot(dx, dy) || 1;
      const theta = Math.atan2(dy, dx);
      const targetR = targetStage.targetRadiusAtAngle(theta, this.baseScale * 1.08, p.layerOffset * 0.5);
      const radialPull = (targetR - r) * 0.9;
      const swirl = 18;
      p.vx += ((dx / r) * radialPull - (dy / r) * swirl) * dt;
      p.vy += ((dy / r) * radialPull + (dx / r) * swirl) * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  private stepParticles(dt: number): void {
    const maxR = this.baseScale * 1.48;
    const minR = this.baseScale * 0.16;
    const isButterfly = this.stage.id === 'butterfly';

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.prevX = p.x;
      p.prevY = p.y;

      const dx = p.x - this.cx;
      const dy = p.y - this.cy;
      const r = Math.hypot(dx, dy) || 1;
      const nx = dx / r;
      const ny = dy / r;

      // Gentle White Dwarf UV radiation pressure (outward near core, soft gravity containment far out)
      if (r < minR) {
        const push = (minR - r) * 5.2;
        p.vx += nx * push * dt;
        p.vy += ny * push * dt;
      } else if (r > maxR) {
        const pull = (r - maxR) * 3.8;
        p.vx -= nx * pull * dt;
        p.vy -= ny * pull * dt;
      } else {
        // Subtle organic thermal shimmer & gentle orbital drift
        const shimmer = Math.sin(this.time * 1.6 + p.phase) * 7;
        p.vx += (-ny * 6.5 + nx * shimmer) * dt;
        p.vy += (nx * 6.5 + ny * shimmer) * dt;
      }

      // Companion-Star Orbital Wind Wake:
      // Naturally pinches the equatorial waist and channels gas into bipolar lobes!
      if (this.companion.enabled) {
        const theta = Math.atan2(dy, dx);
        // For Hourglass (vertical poles), pinch horizontal axis; for Butterfly (horizontal wings), pinch vertical axis
        const waistFactor = isButterfly ? Math.sin(theta) * Math.sin(theta) : Math.cos(theta) * Math.cos(theta);
        const poleFactor = 1 - waistFactor;

        const desiredPinchR = this.baseScale * 0.34;
        const desiredLobeR = this.baseScale * 0.98;
        const compTargetR = desiredPinchR * waistFactor + desiredLobeR * poleFactor;

        const force = (compTargetR - r) * 0.72;
        p.vx += nx * force * dt;
        p.vy += ny * force * dt;

        // Subtle local orbital wake swirl near the companion star itself
        const cdx = p.x - this.companion.x;
        const cdy = p.y - this.companion.y;
        const cd = Math.hypot(cdx, cdy);
        if (cd < this.baseScale * 0.38 && cd > 4) {
          const wake = (1 - cd / (this.baseScale * 0.38)) * 45;
          p.vx += (-cdy / cd) * wake * dt;
          p.vy += (cdx / cd) * wake * dt;
        }
      }

      // Active Solar Flare radial plasma push
      for (let f = 0; f < this.flares.length; f++) {
        const flare = this.flares[f];
        if (flare.state !== 'active' || flare.deflected) continue;
        const theta = Math.atan2(dy, dx);
        const diff = Math.abs(normalizeAngle(theta - flare.angle));
        if (diff < flare.width * 0.55) {
          const blast = (1 - diff / (flare.width * 0.55)) * 290;
          p.vx += nx * blast * dt;
          p.vy += ny * blast * dt;
        }
      }

      // Rogue Gravity Eddies pull & swirl nearby ionized gas
      for (let e = 0; e < this.eddies.length; e++) {
        const eddy = this.eddies[e];
        const edx = eddy.x - p.x;
        const edy = eddy.y - p.y;
        const ed = Math.hypot(edx, edy);
        if (ed < eddy.radius * 1.7 && ed > 6) {
          const factor = (1 - ed / (eddy.radius * 1.7)) * eddy.strength;
          p.vx += ((edx / ed) * factor - (edy / ed) * factor * 0.9 * eddy.spin) * dt;
          p.vy += ((edy / ed) * factor + (edx / ed) * factor * 0.9 * eddy.spin) * dt;
        }
      }

      // Smooth viscous damping so sculpted shapes hold cleanly
      const drag = Math.pow(0.28, dt);
      p.vx *= drag;
      p.vy *= drag;

      // Speed cap
      const spd = Math.hypot(p.vx, p.vy);
      if (spd > 320) {
        p.vx = (p.vx / spd) * 320;
        p.vy = (p.vy / spd) * 320;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  private evaluateResonance(): void {
    const sums = new Array(SECTOR_COUNT).fill(0);
    const counts = new Array(SECTOR_COUNT).fill(0);
    const st = this.stage;

    let totalAlignment = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const dx = p.x - this.cx;
      const dy = p.y - this.cy;
      const r = Math.hypot(dx, dy);
      let theta = Math.atan2(dy, dx);
      if (theta < 0) theta += Math.PI * 2;

      const sector = Math.min(SECTOR_COUNT - 1, Math.floor((theta / (Math.PI * 2)) * SECTOR_COUNT));
      sums[sector] += r;
      counts[sector] += 1;

      const targetR = st.targetRadiusAtAngle(theta, this.baseScale, p.layerOffset * 0.35);
      const err = Math.abs(r - targetR) / (this.baseScale * 0.34);
      const score = Math.max(0, 1 - err * err);
      totalAlignment += score;
    }

    let coveredSectors = 0;
    for (let s = 0; s < SECTOR_COUNT; s++) {
      const theta = ((s + 0.5) / SECTOR_COUNT) * Math.PI * 2;
      const targetR = st.targetRadiusAtAngle(theta, this.baseScale, 0);
      if (counts[s] > 0) {
        const meanR = sums[s] / counts[s];
        this.sectorMeanRadii[s] = meanR;
        const err = Math.abs(meanR - targetR) / (this.baseScale * 0.32);
        this.sectorScores[s] = Math.max(0, 1 - err);
        if (counts[s] >= 4) coveredSectors++;
      } else {
        this.sectorMeanRadii[s] = targetR * 0.5;
        this.sectorScores[s] = 0;
      }
    }

    const avgParticleFit = totalAlignment / this.particles.length;
    const coverageRatio = coveredSectors / SECTOR_COUNT;
    const rawRes = (avgParticleFit * 0.78 + coverageRatio * 0.22) * 100;
    // Smooth HUD resonance readout
    this.resonance = this.resonance * 0.86 + Math.min(100, rawRes * 1.12) * 0.14;
  }

  private spawnSpectrumOrb(): void {
    const theta = Math.random() * Math.PI * 2;
    const r = this.baseScale * (0.48 + Math.random() * 0.45);
    const roll = Math.random();
    const element: ElementType = roll < 0.46 ? 'oiii' : roll < 0.86 ? 'halpha' : 'nsii';
    const meta =
      element === 'oiii'
        ? { wavelength: '500.7 nm', label: '[O III]' }
        : element === 'halpha'
          ? { wavelength: '656.3 nm', label: 'Hα' }
          : { wavelength: '658.4 nm', label: '[N II]' };

    this.orbs.push({
      id: this.nextEntityId++,
      x: this.cx + Math.cos(theta) * r,
      y: this.cy + Math.sin(theta) * r,
      vx: -Math.sin(theta) * 14,
      vy: Math.cos(theta) * 14,
      element,
      wavelength: meta.wavelength,
      label: meta.label,
      radius: 17,
      pulse: Math.random() * Math.PI * 2,
      life: 0,
      maxLife: 16,
    });
  }

  private updateOrbs(dt: number): void {
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const orb = this.orbs[i];
      orb.life += dt;
      orb.pulse += dt * 3.2;

      // Gentle orbital drift around the White Dwarf
      const dx = orb.x - this.cx;
      const dy = orb.y - this.cy;
      const r = Math.hypot(dx, dy) || 1;
      orb.vx += (-dy / r) * 4 * dt;
      orb.vy += (dx / r) * 4 * dt;
      orb.vx *= 0.985;
      orb.vy *= 0.985;
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;

      if (orb.life >= orb.maxLife) {
        this.orbs.splice(i, 1);
      }
    }
  }

  private spawnSolarFlare(): void {
    this.callbacks.onConceptTrigger('solar_flare');
    this.callbacks.onPlaySfx('flare');
    this.flares.push({
      id: this.nextEntityId++,
      angle: Math.random() * Math.PI * 2,
      width: 0.52,
      timer: 0,
      warningDuration: 2.3,
      activeDuration: 1.4,
      state: 'warning',
      deflected: false,
    });
  }

  private updateFlares(dt: number): void {
    for (let i = this.flares.length - 1; i >= 0; i--) {
      const f = this.flares[i];
      f.timer += dt;
      if (f.deflected) {
        if (f.timer > 0.35) this.flares.splice(i, 1);
        continue;
      }
      if (f.state === 'warning' && f.timer >= f.warningDuration) {
        f.state = 'active';
        f.timer = 0;
      } else if (f.state === 'active' && f.timer >= f.activeDuration) {
        this.flares.splice(i, 1);
      }
    }
  }

  private spawnGravityEddy(): void {
    this.callbacks.onConceptTrigger('gravity_eddy');
    const theta = Math.random() * Math.PI * 2;
    const dist = this.baseScale * 1.15;
    const tx = this.cx + Math.cos(theta + 1.8) * this.baseScale * 0.5;
    const ty = this.cy + Math.sin(theta + 1.8) * this.baseScale * 0.5;
    const sx = this.cx + Math.cos(theta) * dist;
    const sy = this.cy + Math.sin(theta) * dist;
    const len = Math.hypot(tx - sx, ty - sy) || 1;

    this.eddies.push({
      id: this.nextEntityId++,
      x: sx,
      y: sy,
      vx: ((tx - sx) / len) * 24,
      vy: ((ty - sy) / len) * 24,
      radius: 44,
      strength: 120,
      spin: Math.random() < 0.5 ? 1 : -1,
      life: 0,
      maxLife: 11,
    });
  }

  private updateEddies(dt: number): void {
    for (let i = this.eddies.length - 1; i >= 0; i--) {
      const e = this.eddies[i];
      e.life += dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.life >= e.maxLife) {
        this.eddies.splice(i, 1);
      }
    }
  }

  private updateMagneticStorm(dt: number): void {
    if (this.storm.state === 'calm') {
      this.storm.cooldown -= dt;
      if (this.storm.cooldown <= 0) {
        this.storm.state = 'warning';
        this.storm.timer = 0;
        this.callbacks.onConceptTrigger('magnetic_storm');
        this.callbacks.onPlaySfx('storm');
      }
    } else if (this.storm.state === 'warning') {
      this.storm.timer += dt;
      if (this.storm.timer >= this.storm.warningDuration) {
        this.storm.state = 'active';
        this.storm.timer = 0;
      }
    } else if (this.storm.state === 'active') {
      this.storm.timer += dt;
      if (this.storm.timer >= this.storm.activeDuration) {
        this.storm.state = 'calm';
        this.storm.cooldown = 12.5;
        this.storm.timer = 0;
      }
    }
  }

  private updateCompanionPos(): void {
    const r = this.baseScale * this.companion.orbitRadius;
    this.companion.x = this.cx + Math.cos(this.companion.angle) * r;
    this.companion.y = this.cy + Math.sin(this.companion.angle) * r;
  }
}

function normalizeAngle(a: number): number {
  let res = a;
  while (res > Math.PI) res -= Math.PI * 2;
  while (res < -Math.PI) res += Math.PI * 2;
  return res;
}
