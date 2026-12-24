import Phaser from 'phaser';
import type { MoleculeDef } from '../types';
import { MOLECULE_MAP } from '../data/molecules';

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
  color: number;
}

interface BloomSeed {
  x: number;
  y: number;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  t: number;
  duration: number;
  color: number;
  size: number;
}

interface ActiveBloom {
  mol: MoleculeDef;
  elapsed: number;
  duration: number;
  cx: number;
  cy: number;
  targetAngle: number;
}

export class NebulaLabScene extends Phaser.Scene {
  private bgImage!: Phaser.GameObjects.Image;
  private diskSprite!: Phaser.GameObjects.Image;
  private grainSprite!: Phaser.GameObjects.Image;
  private starGfx!: Phaser.GameObjects.Graphics;
  private constellationGfx!: Phaser.GameObjects.Graphics;
  private bloomGfx!: Phaser.GameObjects.Graphics;

  private dustMotes: DustMote[] = [];
  private bloomSeeds: BloomSeed[] = [];
  private activeBlooms: ActiveBloom[] = [];
  private catalogedIds: string[] = [];

  private elapsedSec = 0;
  private diskViewMode = false;
  private diskCenterX = 640;
  private diskCenterY = 260;
  private diskBaseRadius = 110;
  private paused = false;
  private onReadyCallback?: () => void;

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'NebulaLabScene' });
  }

  setReadyCallback(cb: () => void): void {
    this.onReadyCallback = cb;
  }

  preload(): void {
    this.load.image('nebula_bg', 'assets/backgrounds/nebula_lab_bg.png');
    this.load.image('proto_disk', 'assets/sprites/protoplanetary_disk.png');
    this.load.image('dust_grain', 'assets/sprites/dust_grain_bench.png');
  }

  create(): void {
    this.elapsedSec = 0;
    this.bloomSeeds = [];
    this.activeBlooms = [];

    // 1. Deep-nebula-purple background
    this.bgImage = this.add.image(0, 0, 'nebula_bg').setOrigin(0.5, 0.5).setDepth(0);

    // 2. Twinkling stars & drifting dust motes
    this.starGfx = this.add.graphics().setDepth(1);
    this.initDustMotes(this.scale.width, this.scale.height);

    // 3. Persistent constellation canopy & prebiotic disk rings
    this.constellationGfx = this.add.graphics().setDepth(2);

    // 4. Newborn Protoplanetary Disk
    this.diskSprite = this.add
      .image(0, 0, 'proto_disk')
      .setOrigin(0.5, 0.5)
      .setDepth(3)
      .setAlpha(0.86);

    // 5. Microscopic Interstellar Dust Grain Chemistry Bench
    this.grainSprite = this.add
      .image(0, 0, 'dust_grain')
      .setOrigin(0.5, 0.5)
      .setDepth(3)
      .setAlpha(0.82);

    // 6. Active Constellation Bloom & Seeding particles layer
    this.bloomGfx = this.add.graphics().setDepth(4);

    // Responsive layout
    this.layoutScene(this.scale.width, this.scale.height);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
    });

    this.onReadyCallback?.();
  }

  private initDustMotes(w: number, h: number): void {
    this.dustMotes = [];
    const palette = [0xe9d5ff, 0x7dd3fc, 0xf0abfc, 0xfde68a, 0xc4b5fd];
    const count = 64;
    for (let i = 0; i < count; i++) {
      this.dustMotes.push({
        x: Math.random() * Math.max(w, 800),
        y: Math.random() * Math.max(h, 600),
        r: 1.0 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 9,
        vy: -2 - Math.random() * 6,
        alpha: 0.22 + Math.random() * 0.58,
        phase: Math.random() * Math.PI * 2,
        color: palette[i % palette.length],
      });
    }
  }

  setCatalogedMolecules(ids: string[]): void {
    this.catalogedIds = [...ids];
  }

  setDiskViewMode(expanded: boolean): void {
    this.diskViewMode = expanded;
    this.layoutScene(this.scale.width, this.scale.height);
  }

  setPaused(p: boolean): void {
    this.paused = p;
  }

  triggerConstellationBloom(mol: MoleculeDef): void {
    if (!this.catalogedIds.includes(mol.id)) {
      this.catalogedIds.push(mol.id);
    }

    const idx = Math.max(0, this.catalogedIds.indexOf(mol.id));
    const targetAngle = (idx / 21) * Math.PI * 2 - Math.PI / 2;

    this.activeBlooms.push({
      mol,
      elapsed: 0,
      duration: 2.8,
      cx: this.diskCenterX,
      cy: this.diskCenterY,
      targetAngle,
    });

    // Launch glowing organic seeds spiraling toward the protoplanetary disk core
    const seedCount = 16;
    const spawnDist = this.diskBaseRadius * 1.45;
    for (let i = 0; i < seedCount; i++) {
      const a = targetAngle + (i / seedCount) * Math.PI * 2;
      const sx = this.diskCenterX + Math.cos(a) * spawnDist;
      const sy = this.diskCenterY + Math.sin(a) * spawnDist;
      const perp = a + Math.PI * 0.45;
      this.bloomSeeds.push({
        x: sx,
        y: sy,
        startX: sx,
        startY: sy,
        ctrlX: this.diskCenterX + Math.cos(perp) * spawnDist * 0.72,
        ctrlY: this.diskCenterY + Math.sin(perp) * spawnDist * 0.72,
        t: 0,
        duration: 1.05 + (i % 5) * 0.16,
        color: mol.diskColorHex,
        size: 2.6 + (i % 3) * 1.1,
      });
    }
  }

  private layoutScene(w: number, h: number): void {
    if (!this.bgImage || !this.diskSprite || !this.grainSprite) return;

    // Cover background cleanly on any aspect ratio
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);

    const isPortrait = h > w * 1.05;
    const minDim = Math.min(w, h);

    if (this.diskViewMode) {
      this.diskCenterX = w * 0.5;
      this.diskCenterY = h * 0.48;
      this.diskBaseRadius = Math.max(90, Math.min(185, minDim * 0.27));
    } else if (isPortrait) {
      this.diskCenterX = w * 0.5;
      this.diskCenterY = Math.max(130, h * 0.22);
      this.diskBaseRadius = Math.max(60, Math.min(108, minDim * 0.2));
    } else {
      this.diskCenterX = w * 0.5;
      this.diskCenterY = h * 0.45;
      this.diskBaseRadius = Math.max(82, Math.min(155, minDim * 0.22));
    }

    const diskScale = (this.diskBaseRadius * 2) / 512;
    this.diskSprite.setPosition(this.diskCenterX, this.diskCenterY).setScale(diskScale);

    // Position the icy interstellar dust grain gently to the upper-left of the disk
    const grainScale = Math.max(0.18, Math.min(0.36, diskScale * 0.62));
    const grainOffsetX = isPortrait ? -this.diskBaseRadius * 1.25 : -this.diskBaseRadius * 1.65;
    const grainOffsetY = isPortrait ? -this.diskBaseRadius * 0.35 : -this.diskBaseRadius * 0.68;
    this.grainSprite
      .setPosition(
        Math.max(46, this.diskCenterX + grainOffsetX),
        Math.max(84, this.diskCenterY + grainOffsetY),
      )
      .setScale(grainScale);
  }

  update(_time: number, delta: number): void {
    if (this.paused) return;
    const dt = Math.min(delta / 1000, 0.1);
    this.stepSim(dt);
  }

  stepSim(dt: number): void {
    this.elapsedSec += dt;
    const w = this.scale.width;
    const h = this.scale.height;

    // Gentle disk rotation and breathing glow as seeding grows
    const seedRatio = this.catalogedIds.length / 21;
    if (this.diskSprite) {
      this.diskSprite.rotation += dt * (0.08 + seedRatio * 0.08);
      const pulse = 1 + Math.sin(this.elapsedSec * 1.4) * 0.018;
      const baseScale = (this.diskBaseRadius * 2) / 512;
      this.diskSprite.setScale(baseScale * pulse);
      this.diskSprite.setAlpha(0.72 + seedRatio * 0.26);
    }

    if (this.grainSprite) {
      this.grainSprite.rotation -= dt * 0.06;
    }

    // 1. Draw stars & drifting dust motes
    this.starGfx.clear();
    for (const m of this.dustMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x < -8) m.x = w + 8;
      if (m.x > w + 8) m.x = -8;
      if (m.y < -8) m.y = h + 8;
      if (m.y > h + 8) m.y = -8;

      const twinkle = 0.55 + 0.45 * Math.sin(this.elapsedSec * 1.8 + m.phase);
      this.starGfx.fillStyle(m.color, m.alpha * twinkle);
      this.starGfx.fillCircle(m.x, m.y, m.r);
    }

    // 2. Draw persistent seeded constellation canopy around protoplanetary disk
    this.constellationGfx.clear();

    // Subtle concentric protoplanetary orbit rings
    const outerRingR = this.diskBaseRadius * 1.38;
    this.constellationGfx.lineStyle(1.2, 0xa78bfa, 0.16 + seedRatio * 0.16);
    this.constellationGfx.strokeCircle(this.diskCenterX, this.diskCenterY, outerRingR);

    if (this.catalogedIds.length > 0) {
      const nodePositions: Array<{ x: number; y: number; color: number }> = [];
      for (let i = 0; i < this.catalogedIds.length; i++) {
        const mol = MOLECULE_MAP[this.catalogedIds[i]];
        if (!mol) continue;
        const angle =
          (i / 21) * Math.PI * 2 - Math.PI / 2 + this.elapsedSec * 0.035;
        const r = outerRingR + (i % 2 === 0 ? 12 : -8);
        const nx = this.diskCenterX + Math.cos(angle) * r;
        const ny = this.diskCenterY + Math.sin(angle) * r;
        nodePositions.push({ x: nx, y: ny, color: mol.diskColorHex });
      }

      // Connect adjacent seeded nodes with luminous constellation threads
      this.constellationGfx.lineStyle(1.4, 0xc4b5fd, 0.34);
      for (let i = 0; i < nodePositions.length - 1; i++) {
        const a = nodePositions[i];
        const b = nodePositions[i + 1];
        this.constellationGfx.beginPath();
        this.constellationGfx.moveTo(a.x, a.y);
        this.constellationGfx.lineTo(b.x, b.y);
        this.constellationGfx.strokePath();
      }
      if (nodePositions.length >= 21) {
        const first = nodePositions[0];
        const last = nodePositions[nodePositions.length - 1];
        this.constellationGfx.beginPath();
        this.constellationGfx.moveTo(last.x, last.y);
        this.constellationGfx.lineTo(first.x, first.y);
        this.constellationGfx.strokePath();
      }

      // Glowing star nodes
      for (let i = 0; i < nodePositions.length; i++) {
        const n = nodePositions[i];
        const glowPulse = 0.7 + 0.3 * Math.sin(this.elapsedSec * 2.4 + i);
        this.constellationGfx.fillStyle(n.color, 0.24 * glowPulse);
        this.constellationGfx.fillCircle(n.x, n.y, 9);
        this.constellationGfx.fillStyle(n.color, 0.92);
        this.constellationGfx.fillCircle(n.x, n.y, 3.6);
        this.constellationGfx.fillStyle(0xffffff, 0.88);
        this.constellationGfx.fillCircle(n.x, n.y, 1.5);
      }
    }

    // 3. Draw active Constellation Blooms & spiraling prebiotic seeds
    this.bloomGfx.clear();

    for (let i = this.activeBlooms.length - 1; i >= 0; i--) {
      const b = this.activeBlooms[i];
      b.elapsed += dt;
      const p = b.elapsed / b.duration;
      if (p >= 1) {
        this.activeBlooms.splice(i, 1);
        continue;
      }

      const easeOut = 1 - Math.pow(1 - Math.min(1, p * 1.4), 3);
      const fade = p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28;

      // Expanding harmonic nebula ring
      const ringR = this.diskBaseRadius * (0.45 + easeOut * 1.3);
      this.bloomGfx.lineStyle(2.5 * fade, b.mol.diskColorHex, 0.65 * fade);
      this.bloomGfx.strokeCircle(this.diskCenterX, this.diskCenterY, ringR);

      // Draw the molecule's geometric constellation floating & weaving over the disk
      const molR = this.diskBaseRadius * (0.35 + easeOut * 0.42);
      const rot = this.elapsedSec * 0.45;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);

      const pts = b.mol.atoms.map((a) => {
        const rx = a.x * cosR - a.y * sinR;
        const ry = a.x * sinR + a.y * cosR;
        return {
          x: this.diskCenterX + rx * molR,
          y: this.diskCenterY + ry * molR,
        };
      });

      this.bloomGfx.lineStyle(2.2, b.mol.diskColorHex, 0.85 * fade);
      for (const bond of b.mol.bonds) {
        const p1 = pts[bond.a];
        const p2 = pts[bond.b];
        if (!p1 || !p2) continue;
        this.bloomGfx.beginPath();
        this.bloomGfx.moveTo(p1.x, p1.y);
        this.bloomGfx.lineTo(p2.x, p2.y);
        this.bloomGfx.strokePath();
      }

      for (const pt of pts) {
        this.bloomGfx.fillStyle(b.mol.diskColorHex, 0.35 * fade);
        this.bloomGfx.fillCircle(pt.x, pt.y, 9.5);
        this.bloomGfx.fillStyle(0xffffff, 0.95 * fade);
        this.bloomGfx.fillCircle(pt.x, pt.y, 3.8);
      }
    }

    // Update spiraling seeds
    for (let i = this.bloomSeeds.length - 1; i >= 0; i--) {
      const s = this.bloomSeeds[i];
      s.t += dt / s.duration;
      if (s.t >= 1) {
        this.bloomSeeds.splice(i, 1);
        continue;
      }
      const u = 1 - s.t;
      s.x = u * u * s.startX + 2 * u * s.t * s.ctrlX + s.t * s.t * this.diskCenterX;
      s.y = u * u * s.startY + 2 * u * s.t * s.ctrlY + s.t * s.t * this.diskCenterY;
      const alpha = Math.sin(s.t * Math.PI);
      this.bloomGfx.fillStyle(s.color, 0.32 * alpha);
      this.bloomGfx.fillCircle(s.x, s.y, s.size * 2.2);
      this.bloomGfx.fillStyle(0xffffff, 0.92 * alpha);
      this.bloomGfx.fillCircle(s.x, s.y, s.size);
    }
  }
}
