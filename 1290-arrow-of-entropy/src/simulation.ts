import { STAGES } from './stages';
import {
  EntropySample,
  Particle,
  ParticleKind,
  StageConfig,
  StageId,
  TouchRipple,
} from './types';

const COLORS: Record<ParticleKind, string> = {
  coral: '#F28482',
  mint: '#6DC2B1',
  sky: '#7FB3D5',
  lavender: '#A78BFA',
  gold: '#E9B44C',
};

export interface SimCallbacks {
  onBounce?: (speedNorm: number) => void;
  onBloomStart?: () => void;
  onStageClear?: (stage: StageConfig, bonusScore: number) => void;
  onTutorialStepAdvance?: (newStep: number) => void;
}

export class EntropySimulation {
  particles: Particle[] = [];
  ripples: TouchRipple[] = [];
  entropyHistory: EntropySample[] = [];
  stage: StageConfig = STAGES[0];
  tutorialStep = 1; // 1 = 3-particle reversible demo, 2 = drift intro, 3 = fulcrum puzzle
  tutorialReverseTimer = 0;
  hasReversedInTutorial = false;

  speedControl = 68; // 10..100
  orderWeight = 18; // 0..100
  reversed = false;
  entropy = 55;
  stability = 0; // 0..1
  bloomProgress = 0; // 0..1
  fulcrumTilt = 0.4; // -1 (order wins) .. +1 (thermal drift wins)
  stageCleared = false;
  elapsed = 0;
  titleDemoMode = true;

  private sampleAccum = 0;
  private bloomSoundPlayed = false;
  private callbacks: SimCallbacks;

  constructor(callbacks: SimCallbacks = {}) {
    this.callbacks = callbacks;
    this.loadStage(STAGES[0], true);
  }

  loadStage(stage: StageConfig, isTitleDemo = false): void {
    this.stage = stage;
    this.titleDemoMode = isTitleDemo;
    this.stageCleared = false;
    this.stability = 0;
    this.bloomProgress = 0;
    this.bloomSoundPlayed = false;
    this.reversed = false;
    this.elapsed = 0;
    this.ripples = [];
    this.speedControl = stage.defaultSpeed;
    this.orderWeight = stage.defaultOrder;
    this.tutorialStep = stage.id === 'tutorial' ? 1 : 3;
    this.tutorialReverseTimer = 0;
    this.hasReversedInTutorial = false;

    this.spawnParticlesForStage();
    this.entropy = this.computeEntropy();
    this.entropyHistory = [];
    for (let i = 0; i < 90; i++) {
      this.entropyHistory.push({ value: this.entropy, reversed: false });
    }
  }

  advanceTutorialToCrowd(): void {
    if (this.stage.id !== 'tutorial') return;
    this.tutorialStep = 2;
    this.reversed = false;
    this.spawnTutorialCrowd();
    this.entropy = this.computeEntropy();
  }

  advanceTutorialToFulcrum(): void {
    if (this.stage.id !== 'tutorial') return;
    this.tutorialStep = 3;
  }

  scrambleCurrentStage(): void {
    this.stageCleared = false;
    this.stability = 0;
    this.bloomProgress = 0;
    this.bloomSoundPlayed = false;
    this.reversed = false;
    this.speedControl = this.stage.defaultSpeed;
    this.orderWeight = this.stage.defaultOrder;
    if (this.stage.id === 'tutorial' && this.tutorialStep >= 2) {
      this.spawnTutorialCrowd();
    } else {
      this.spawnParticlesForStage();
    }
    this.entropy = this.computeEntropy();
  }

  toggleReverseTime(): boolean {
    this.reversed = !this.reversed;
    for (const p of this.particles) {
      p.vx = -p.vx;
      p.vy = -p.vy;
    }
    if (
      !this.titleDemoMode &&
      this.stage.id === 'tutorial' &&
      this.tutorialStep === 1 &&
      !this.hasReversedInTutorial
    ) {
      this.hasReversedInTutorial = true;
      this.tutorialReverseTimer = 1.45;
    }
    return this.reversed;
  }

  applyTouchImpulse(nx: number, ny: number): void {
    this.ripples.push({ x: nx, y: ny, age: 0, maxAge: 0.65 });
    const radius = 0.24;
    for (const p of this.particles) {
      const dx = p.x - nx;
      const dy = p.y - ny;
      const dist = Math.hypot(dx, dy);
      if (dist > radius) continue;
      const falloff = 1 - dist / radius;

      // Gently nudge particle toward its ordered state
      if (this.stage.id === 'gas') {
        const targetX = p.kind === 'coral' ? 0.24 : 0.76;
        p.vx += (targetX - p.x) * 1.4 * falloff;
        p.vx *= 0.88;
        p.vy *= 0.88;
      } else if (this.stage.id === 'ice' || this.stage.id === 'tutorial') {
        p.vx += (p.anchorX - p.x) * 1.6 * falloff;
        p.vy += (p.anchorY - p.y) * 1.6 * falloff;
        p.vx *= 0.84;
        p.vy *= 0.84;
      } else if (this.stage.id === 'stars') {
        p.vx += (0.5 - p.x) * 1.7 * falloff;
        p.vy += (0.5 - p.y) * 1.7 * falloff;
        p.vx *= 0.86;
        p.vy *= 0.86;
      }
    }
  }

  step(dt: number): void {
    const clampedDt = Math.min(dt, 0.05);
    this.elapsed += clampedDt;

    // Update ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      this.ripples[i].age += clampedDt;
      if (this.ripples[i].age >= this.ripples[i].maxAge) {
        this.ripples.splice(i, 1);
      }
    }

    // Handle tutorial step 1 -> step 2 transition after observing reverse time
    if (
      !this.titleDemoMode &&
      this.stage.id === 'tutorial' &&
      this.tutorialStep === 1 &&
      this.hasReversedInTutorial &&
      this.tutorialReverseTimer > 0
    ) {
      this.tutorialReverseTimer -= clampedDt;
      if (this.tutorialReverseTimer <= 0) {
        this.advanceTutorialToCrowd();
        this.callbacks.onTutorialStepAdvance?.(2);
      }
    }

    const isMicroDemo =
      !this.titleDemoMode &&
      this.stage.id === 'tutorial' &&
      this.tutorialStep === 1;

    const speedFactor = this.titleDemoMode
      ? 0.45
      : 0.14 + (this.speedControl / 100) * 0.86;
    const orderFactor = this.titleDemoMode ? 0.35 : this.orderWeight / 100;
    const drift = isMicroDemo || this.titleDemoMode
      ? 0.02
      : this.stage.thermalDriftStrength * (0.45 + 0.75 * (this.speedControl / 100));

    // Update Balance Scale Fulcrum tilt (-1 = Order winning, +1 = Thermal Drift winning)
    const orderPower = orderFactor * 0.82 + (1 - this.speedControl / 100) * 0.48;
    const driftPower = this.stage.thermalDriftStrength * 0.68 + (this.speedControl / 100) * 0.55;
    const targetTilt = isMicroDemo
      ? 0
      : Math.max(-1, Math.min(1, (driftPower - orderPower) * 1.9));
    this.fulcrumTilt += (targetTilt - this.fulcrumTilt) * Math.min(1, clampedDt * 6);

    // Physics update per particle
    for (const p of this.particles) {
      // Save short trail
      if (this.elapsed > 0) {
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > (isMicroDemo ? 18 : 7)) {
          p.trail.shift();
        }
      }

      if (!isMicroDemo && !this.titleDemoMode) {
        // Continuous thermal drift random kicks
        const jitter = drift * 0.58;
        p.vx += (Math.random() - 0.5) * jitter * clampedDt * 18;
        p.vy += (Math.random() - 0.5) * jitter * clampedDt * 18;

        // Stage-specific ordering forces vs drift
        if (this.stage.id === 'tutorial') {
          const pull = orderFactor * 2.2;
          p.vx += (p.anchorX - p.x) * pull * clampedDt;
          p.vy += (p.anchorY - p.y) * pull * clampedDt;
        } else if (this.stage.id === 'gas') {
          // Coral prefers left (x < 0.45), Mint prefers right (x > 0.55)
          const homeX = p.kind === 'coral' ? 0.25 : 0.75;
          const sortPull = orderFactor * 1.45;
          p.vx += (homeX - p.x) * sortPull * clampedDt;
          // Gentle diffusion drift across center when speed is high
          const diffPush = (0.5 - p.x) * (1 - orderFactor) * 0.35 * clampedDt;
          p.vx += diffPush;
        } else if (this.stage.id === 'ice') {
          const latticePull = orderFactor * 3.1;
          p.vx += (p.anchorX - p.x) * latticePull * clampedDt;
          p.vy += (p.anchorY - p.y) * latticePull * clampedDt;
        } else if (this.stage.id === 'stars') {
          const dx = 0.5 - p.x;
          const dy = 0.5 - p.y;
          const dist = Math.max(0.04, Math.hypot(dx, dy));
          // Cosmic expansion pushes outward
          const expandPush = (0.28 + (this.speedControl / 100) * 0.52) * this.stage.thermalDriftStrength;
          p.vx -= (dx / dist) * expandPush * clampedDt;
          p.vy -= (dy / dist) * expandPush * clampedDt;
          // Gravity focus pulls inward toward low-entropy core
          const gravPull = orderFactor * 2.55;
          p.vx += dx * gravPull * clampedDt;
          p.vy += dy * gravPull * clampedDt;
          // Gentle orbital swirl so core looks like a living star cluster
          p.vx += (-dy / dist) * orderFactor * 0.14 * clampedDt;
          p.vy += (dx / dist) * orderFactor * 0.14 * clampedDt;
        }

        // Speed damping / thermostat toward speedControl target
        const targetSpeed = 0.03 + speedFactor * 0.42;
        const curSpeed = Math.hypot(p.vx, p.vy);
        if (curSpeed > 0.0001) {
          const dampRate = 2.6 + orderFactor * 2.2;
          const desired = curSpeed + (targetSpeed - curSpeed) * Math.min(1, clampedDt * dampRate);
          // Extra calm when ordered & near anchor
          const calmScale = orderFactor > 0.55 && this.speedControl < 45 ? 0.94 : 1.0;
          const scale = (desired / curSpeed) * calmScale;
          p.vx *= scale;
          p.vy *= scale;
        }
      }

      // Integrate position
      const prevX = p.x;
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;

      // Smart Partition Gate in Stage 1 (Mixing Gas)
      if (!this.titleDemoMode && this.stage.id === 'gas' && orderFactor > 0.25) {
        const gateStrength = orderFactor;
        // Block Coral from crossing left -> right
        if (p.kind === 'coral' && prevX <= 0.5 && p.x > 0.5 - p.radius) {
          if (Math.random() < gateStrength * 0.96) {
            p.x = 0.5 - p.radius;
            p.vx = -Math.abs(p.vx) * 0.85;
          }
        }
        // Block Mint from crossing right -> left
        if (p.kind === 'mint' && prevX >= 0.5 && p.x < 0.5 + p.radius) {
          if (Math.random() < gateStrength * 0.96) {
            p.x = 0.5 + p.radius;
            p.vx = Math.abs(p.vx) * 0.85;
          }
        }
      }

      // Wall bounces
      const pad = p.radius + 0.02;
      let bounced = false;
      if (p.x < pad) {
        p.x = pad;
        p.vx = Math.abs(p.vx);
        bounced = true;
      } else if (p.x > 1 - pad) {
        p.x = 1 - pad;
        p.vx = -Math.abs(p.vx);
        bounced = true;
      }
      if (p.y < pad) {
        p.y = pad;
        p.vy = Math.abs(p.vy);
        bounced = true;
      } else if (p.y > 1 - pad) {
        p.y = 1 - pad;
        p.vy = -Math.abs(p.vy);
        bounced = true;
      }
      if (bounced && !this.titleDemoMode) {
        this.callbacks.onBounce?.(Math.min(1, Math.hypot(p.vx, p.vy) / 0.5));
      }
    }

    // Elastic particle-particle collisions
    const n = this.particles.length;
    for (let i = 0; i < n; i++) {
      const a = this.particles[i];
      for (let j = i + 1; j < n; j++) {
        const b = this.particles[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = a.radius + b.radius + 0.004;
        const distSq = dx * dx + dy * dy;
        if (distSq > 0.000001 && distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minDist - dist) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlongNormal = rvx * nx + rvy * ny;
          if (velAlongNormal < 0) {
            const impulse = -velAlongNormal;
            a.vx -= impulse * nx;
            a.vy -= impulse * ny;
            b.vx += impulse * nx;
            b.vy += impulse * ny;
            if (!this.titleDemoMode && Math.abs(velAlongNormal) > 0.08) {
              this.callbacks.onBounce?.(Math.min(1, Math.abs(velAlongNormal) / 0.5));
            }
          }
        }
      }
    }

    // Smoothly update Entropy metric
    const rawEntropy = this.computeEntropy();
    this.entropy += (rawEntropy - this.entropy) * Math.min(1, clampedDt * 5.5);

    // Record sweeping entropy curve samples (~15 Hz)
    this.sampleAccum += clampedDt;
    if (this.sampleAccum >= 0.065) {
      this.sampleAccum = 0;
      this.entropyHistory.push({ value: this.entropy, reversed: this.reversed });
      if (this.entropyHistory.length > 140) {
        this.entropyHistory.shift();
      }
    }

    // Update Stability Lock & Crystalline Bloom (only when playing & not in tutorial step 1/2)
    const canScore =
      !this.titleDemoMode &&
      !this.stageCleared &&
      (this.stage.id !== 'tutorial' || this.tutorialStep === 3);

    if (canScore) {
      if (this.entropy <= this.stage.targetEntropy) {
        this.stability = Math.min(1, this.stability + clampedDt / this.stage.holdDuration);
        if (!this.bloomSoundPlayed && this.stability > 0.2) {
          this.bloomSoundPlayed = true;
          this.callbacks.onBloomStart?.();
        }
        if (this.stability >= 1 && !this.stageCleared) {
          this.stageCleared = true;
          const bonus = Math.round(250 + (this.stage.targetEntropy - this.entropy) * 6);
          this.callbacks.onStageClear?.(this.stage, Math.max(200, bonus));
        }
      } else {
        this.stability = Math.max(0, this.stability - clampedDt * 0.45);
        if (this.stability <= 0.02) {
          this.bloomSoundPlayed = false;
        }
      }
    }

    // Crystalline bloom visual smoothly tracks stability (or gentle glow when entropy is low)
    const targetBloom = this.stageCleared
      ? 1
      : canScore
      ? Math.max(this.stability, this.entropy < this.stage.targetEntropy + 8 ? 0.18 : 0)
      : this.titleDemoMode
      ? 0.22 + 0.12 * Math.sin(this.elapsed * 0.8)
      : 0;
    this.bloomProgress += (targetBloom - this.bloomProgress) * Math.min(1, clampedDt * 4);
  }

  private computeEntropy(): number {
    if (this.particles.length === 0) return 50;
    if (this.titleDemoMode) {
      return 48 + Math.sin(this.elapsed * 0.7) * 14;
    }

    if (this.stage.id === 'tutorial' && this.tutorialStep === 1) {
      return 26;
    }

    const avgSpeed =
      this.particles.reduce((sum, p) => sum + Math.hypot(p.vx, p.vy), 0) /
      this.particles.length;
    const kineticTerm = Math.min(1, avgSpeed / 0.44);

    if (this.stage.id === 'gas') {
      let misplaced = 0;
      for (const p of this.particles) {
        if (p.kind === 'coral' && p.x > 0.49) misplaced++;
        if (p.kind === 'mint' && p.x < 0.51) misplaced++;
      }
      const mixRatio = misplaced / (this.particles.length * 0.5);
      return Math.max(8, Math.min(98, (Math.min(1, mixRatio) * 0.72 + kineticTerm * 0.28) * 95));
    }

    if (this.stage.id === 'ice' || this.stage.id === 'tutorial') {
      let totalErr = 0;
      for (const p of this.particles) {
        totalErr += Math.hypot(p.x - p.anchorX, p.y - p.anchorY);
      }
      const avgErr = totalErr / this.particles.length;
      const spatialTerm = Math.min(1, avgErr / 0.24);
      return Math.max(8, Math.min(98, (spatialTerm * 0.68 + kineticTerm * 0.32) * 96));
    }

    if (this.stage.id === 'stars') {
      let totalDist = 0;
      for (const p of this.particles) {
        totalDist += Math.hypot(p.x - 0.5, p.y - 0.5);
      }
      const avgDist = totalDist / this.particles.length;
      const radialTerm = Math.min(1, Math.max(0, (avgDist - 0.08) / 0.34));
      return Math.max(8, Math.min(98, (radialTerm * 0.72 + kineticTerm * 0.28) * 96));
    }

    return 50;
  }

  private spawnParticlesForStage(): void {
    this.particles = [];
    if (this.titleDemoMode) {
      const kinds: ParticleKind[] = ['coral', 'mint', 'sky', 'lavender'];
      for (let i = 0; i < 24; i++) {
        const kind = kinds[i % kinds.length];
        const angle = (i / 24) * Math.PI * 2;
        this.particles.push(
          this.makeParticle(
            i,
            0.15 + Math.random() * 0.7,
            0.15 + Math.random() * 0.7,
            Math.cos(angle) * 0.16,
            Math.sin(angle) * 0.16,
            0.022,
            kind,
            0.5 + Math.cos(angle) * 0.22,
            0.5 + Math.sin(angle) * 0.22,
          ),
        );
      }
      return;
    }

    const id: StageId = this.stage.id;

    if (id === 'tutorial') {
      // Step 1: 3 clean reversible particles
      this.particles.push(
        this.makeParticle(0, 0.28, 0.36, 0.22, 0.14, 0.032, 'coral', 0.36, 0.5),
        this.makeParticle(1, 0.72, 0.42, -0.20, 0.16, 0.032, 'mint', 0.5, 0.5),
        this.makeParticle(2, 0.50, 0.74, 0.12, -0.24, 0.032, 'lavender', 0.64, 0.5),
      );
      return;
    }

    if (id === 'gas') {
      // 14 Coral + 14 Mint, initially scrambled across both halves
      for (let i = 0; i < 28; i++) {
        const kind: ParticleKind = i < 14 ? 'coral' : 'mint';
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.24 + Math.random() * 0.14;
        this.particles.push(
          this.makeParticle(
            i,
            0.12 + Math.random() * 0.76,
            0.12 + Math.random() * 0.76,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd,
            0.021,
            kind,
            kind === 'coral' ? 0.25 : 0.75,
            0.5,
          ),
        );
      }
      return;
    }

    if (id === 'ice') {
      // 25 Sky-Blue & Mint water molecules with hexagonal crystal anchors
      const cols = 5;
      const rows = 5;
      let idx = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const offsetX = r % 2 === 1 ? 0.055 : 0;
          const ax = 0.21 + c * 0.135 + offsetX;
          const ay = 0.20 + r * 0.145;
          const ang = Math.random() * Math.PI * 2;
          const spd = 0.26 + Math.random() * 0.14;
          const kind: ParticleKind = (r + c) % 2 === 0 ? 'sky' : 'mint';
          this.particles.push(
            this.makeParticle(
              idx++,
              0.12 + Math.random() * 0.76,
              0.12 + Math.random() * 0.76,
              Math.cos(ang) * spd,
              Math.sin(ang) * spd,
              0.021,
              kind,
              ax,
              ay,
            ),
          );
        }
      }
      return;
    }

    if (id === 'stars') {
      // 30 Lavender, Coral, and Gold stellar packets dispersing outward
      const kinds: ParticleKind[] = ['lavender', 'coral', 'gold'];
      for (let i = 0; i < 30; i++) {
        const ang = (i / 30) * Math.PI * 2 + Math.random() * 0.2;
        const rad = 0.24 + Math.random() * 0.2;
        const spd = 0.22 + Math.random() * 0.16;
        const kind = kinds[i % kinds.length];
        this.particles.push(
          this.makeParticle(
            i,
            0.5 + Math.cos(ang) * rad,
            0.5 + Math.sin(ang) * rad,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd,
            0.02,
            kind,
            0.5,
            0.5,
          ),
        );
      }
    }
  }

  private spawnTutorialCrowd(): void {
    this.particles = [];
    const kinds: ParticleKind[] = ['coral', 'mint', 'sky', 'lavender'];
    const count = 20;
    for (let i = 0; i < count; i++) {
      const ring = i < 8 ? 0.11 : 0.22;
      const countInRing = i < 8 ? 8 : 12;
      const localIdx = i < 8 ? i : i - 8;
      const aAng = (localIdx / countInRing) * Math.PI * 2;
      const ax = 0.5 + Math.cos(aAng) * ring;
      const ay = 0.5 + Math.sin(aAng) * ring;
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.24 + Math.random() * 0.12;
      this.particles.push(
        this.makeParticle(
          i,
          0.12 + Math.random() * 0.76,
          0.12 + Math.random() * 0.76,
          Math.cos(ang) * spd,
          Math.sin(ang) * spd,
          0.022,
          kinds[i % kinds.length],
          ax,
          ay,
        ),
      );
    }
  }

  private makeParticle(
    id: number,
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    kind: ParticleKind,
    anchorX: number,
    anchorY: number,
  ): Particle {
    return {
      id,
      x,
      y,
      vx,
      vy,
      radius,
      kind,
      color: COLORS[kind],
      anchorX,
      anchorY,
      trail: [],
    };
  }
}
