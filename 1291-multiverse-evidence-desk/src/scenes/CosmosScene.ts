import Phaser from 'phaser';
import type { AnomalyTarget, ViewportRect, VisualizerMode } from '../types';

interface FloatingBubble {
  sprite: Phaser.GameObjects.Image;
  baseX: number;
  baseY: number;
  speedX: number;
  speedY: number;
  phase: number;
  baseScale: number;
  baseAlpha: number;
}

interface StarMote {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
}

export class CosmosScene extends Phaser.Scene {
  private bg!: Phaser.GameObjects.Image;
  private bubbles: FloatingBubble[] = [];
  private stars: StarMote[] = [];
  private starGfx!: Phaser.GameObjects.Graphics;
  private scannerGfx!: Phaser.GameObjects.Graphics;
  private effectGfx!: Phaser.GameObjects.Graphics;
  private stampSprite!: Phaser.GameObjects.Image;

  private scannerRect: ViewportRect | null = null;
  private visualizerMode: VisualizerMode = 'cmb_map';
  private anomalies: AnomalyTarget[] = [];
  private taggedIds = new Set<string>();
  private signalClarity = 0.65;
  private isPlaying = false;
  private simTime = 0;

  private pulseRings: Array<{ x: number; y: number; r: number; maxR: number; alpha: number; color: number }> = [];
  private onAnomalyTagged?: (anomaly: AnomalyTarget) => void;
  private onReadyCallback?: () => void;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super('CosmosScene');
  }

  public setCallbacks(opts: {
    onAnomalyTagged?: (anomaly: AnomalyTarget) => void;
    onReady?: () => void;
  }): void {
    this.onAnomalyTagged = opts.onAnomalyTagged;
    this.onReadyCallback = opts.onReady;
  }

  public preload(): void {
    this.load.image('cosmos_bg', 'assets/backgrounds/cosmos_bg.png');
    this.load.image('bubble_orb', 'assets/sprites/bubble_orb.png');
    this.load.image('stamp_seal', 'assets/sprites/stamp_seal.png');
    this.load.spritesheet('model_badges', 'assets/sprites/model_badges_4x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
  }

  public create(): void {
    this.bubbles = [];
    this.stars = [];
    this.pulseRings = [];
    this.simTime = 0;

    // 1. Background image
    this.bg = this.add.image(0, 0, 'cosmos_bg').setOrigin(0.5, 0.5).setDepth(0);

    // 2. Ambient twinkling star motes
    this.starGfx = this.add.graphics().setDepth(1);
    for (let i = 0; i < 64; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.8 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 1.6,
      });
    }

    // 3. Translucent floating multiverse bubbles
    const bubbleSeeds = [
      { bx: 0.12, by: 0.24, sc: 0.34, a: 0.42, sx: 0.008, sy: -0.005 },
      { bx: 0.86, by: 0.22, sc: 0.42, a: 0.38, sx: -0.006, sy: 0.004 },
      { bx: 0.26, by: 0.78, sc: 0.26, a: 0.32, sx: 0.005, sy: 0.006 },
      { bx: 0.78, by: 0.74, sc: 0.3, a: 0.35, sx: -0.007, sy: -0.004 },
      { bx: 0.52, by: 0.14, sc: 0.22, a: 0.28, sx: 0.004, sy: 0.003 },
      { bx: 0.07, by: 0.62, sc: 0.18, a: 0.26, sx: 0.009, sy: -0.006 },
      { bx: 0.93, by: 0.52, sc: 0.2, a: 0.28, sx: -0.008, sy: 0.005 },
    ];
    for (let i = 0; i < bubbleSeeds.length; i++) {
      const s = bubbleSeeds[i];
      const sprite = this.add
        .image(0, 0, 'bubble_orb')
        .setDepth(2)
        .setAlpha(s.a)
        .setBlendMode(Phaser.BlendModes.SCREEN);
      this.bubbles.push({
        sprite,
        baseX: s.bx,
        baseY: s.by,
        speedX: s.sx,
        speedY: s.sy,
        phase: i * 1.15,
        baseScale: s.sc,
        baseAlpha: s.a,
      });
    }

    // 4. Scanner graphics layer (synced with DOM Evidence Viewport)
    this.scannerGfx = this.add.graphics().setDepth(5);
    this.effectGfx = this.add.graphics().setDepth(8);

    // 5. Stamp seal animation sprite (hidden until ruling stamped)
    this.stampSprite = this.add
      .image(0, 0, 'stamp_seal')
      .setDepth(10)
      .setAlpha(0)
      .setScale(0.5);

    // Handle pointer clicks/taps on the scanner viewport
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.isPlaying || !this.scannerRect) return;
      this.handleScannerClick(pointer.x, pointer.y);
    });

    this.layoutScene(this.scale.width, this.scale.height);

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    this.onReadyCallback?.();
  }

  private layoutScene(w: number, h: number): void {
    if (!this.bg) return;
    this.bg.setPosition(w * 0.5, h * 0.5);
    const scaleX = w / 2048;
    const scaleY = h / 1024;
    const cover = Math.max(scaleX, scaleY) * 1.04;
    this.bg.setScale(cover);
  }

  public setPlaying(playing: boolean): void {
    this.isPlaying = playing;
  }

  public setScannerRect(rect: ViewportRect | null): void {
    this.scannerRect = rect;
  }

  public setCaseVisuals(mode: VisualizerMode, anomalies: AnomalyTarget[], tagged: Set<string>): void {
    this.visualizerMode = mode;
    this.anomalies = anomalies;
    this.taggedIds = tagged;
  }

  public setSignalClarity(clarity01: number): void {
    this.signalClarity = Phaser.Math.Clamp(clarity01, 0, 1);
  }

  public triggerStampEffect(success: boolean): void {
    const cx = this.scannerRect
      ? this.scannerRect.x + this.scannerRect.width * 0.5
      : this.scale.width * 0.5;
    const cy = this.scannerRect
      ? this.scannerRect.y + this.scannerRect.height * 0.5
      : this.scale.height * 0.5;

    this.pulseRings.push({
      x: cx,
      y: cy,
      r: 18,
      maxR: 150,
      alpha: 0.95,
      color: success ? 0x2dd4bf : 0xf43f5e,
    });

    if (this.stampSprite) {
      this.tweens.killTweensOf(this.stampSprite);
      this.stampSprite
        .setPosition(cx, cy)
        .setScale(0.75)
        .setAlpha(0.95)
        .setAngle(-12);
      if (!success) {
        this.stampSprite.setTint(0xf43f5e);
      } else {
        this.stampSprite.clearTint();
      }
      this.tweens.add({
        targets: this.stampSprite,
        scale: 0.44,
        angle: 0,
        duration: 180,
        ease: 'Back.easeOut',
        onComplete: () => {
          this.tweens.add({
            targets: this.stampSprite,
            alpha: 0,
            duration: 520,
            delay: 260,
            ease: 'Quad.easeOut',
          });
        },
      });
    }
  }

  public triggerGrantCelebration(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    for (let i = 0; i < 3; i++) {
      this.pulseRings.push({
        x: w * 0.5,
        y: h * 0.45,
        r: 20 + i * 24,
        maxR: Math.max(w, h) * 0.55,
        alpha: 0.8 - i * 0.18,
        color: i % 2 === 0 ? 0xf59e0b : 0x38bdf8,
      });
    }
  }

  public handleScannerClick(px: number, py: number): boolean {
    if (!this.scannerRect) return false;
    const r = this.scannerRect;
    if (px < r.x || px > r.x + r.width || py < r.y || py > r.y + r.height) {
      return false;
    }

    const cx = r.x + r.width * 0.5;
    const cy = r.y + r.height * 0.5;
    const rx = r.width * 0.44;
    const ry = r.height * 0.42;

    for (const a of this.anomalies) {
      const ax = cx + a.nx * rx;
      const ay = cy + a.ny * ry;
      const hitRadius = Math.max(36, Math.min(rx, ry) * a.radius * 1.45);
      const dist = Phaser.Math.Distance.Between(px, py, ax, ay);
      if (dist <= hitRadius) {
        if (!this.taggedIds.has(a.id)) {
          this.taggedIds.add(a.id);
          this.pulseRings.push({
            x: ax,
            y: ay,
            r: 10,
            maxR: hitRadius * 1.6,
            alpha: 0.95,
            color: 0x38bdf8,
          });
          this.onAnomalyTagged?.(a);
        }
        return true;
      }
    }
    return false;
  }

  public stepSimulation(dtSec: number): void {
    this.simTime += dtSec;
    this.renderFrame(dtSec);
  }

  public update(_time: number, delta: number): void {
    const dtSec = Math.min(delta / 1000, 0.05);
    this.simTime += dtSec;
    this.renderFrame(dtSec);
  }

  private renderFrame(dtSec: number): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const t = this.simTime;

    // Gentle background drift
    if (this.bg) {
      this.bg.x = w * 0.5 + Math.sin(t * 0.14) * 10;
      this.bg.y = h * 0.5 + Math.cos(t * 0.11) * 7;
    }

    // Twinkling stars
    this.starGfx.clear();
    for (const s of this.stars) {
      const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      this.starGfx.fillStyle(0xcbe8ff, alpha);
      this.starGfx.fillCircle(s.x * w, s.y * h, s.r);
    }

    // Floating iridescent multiverse bubbles
    const minDim = Math.min(w, h);
    const scaleUnit = minDim / 720;
    for (const b of this.bubbles) {
      const ox = Math.sin(t * 0.28 + b.phase) * 28;
      const oy = Math.cos(t * 0.22 + b.phase * 1.3) * 22;
      b.sprite.setPosition(b.baseX * w + ox, b.baseY * h + oy);
      const breath = 1 + 0.04 * Math.sin(t * 0.7 + b.phase);
      b.sprite.setScale(b.baseScale * scaleUnit * breath);
      b.sprite.setAlpha(b.baseAlpha * (this.isPlaying ? 0.58 : 0.95));
      b.sprite.setAngle(Math.sin(t * 0.16 + b.phase) * 6);
    }

    // Active Cosmic Evidence Scanner
    this.scannerGfx.clear();
    if (this.isPlaying && this.scannerRect && this.scannerRect.width > 40 && this.scannerRect.height > 40) {
      this.drawScanner(this.scannerRect, t);
    }

    // Expanding pulse rings
    this.effectGfx.clear();
    for (let i = this.pulseRings.length - 1; i >= 0; i--) {
      const p = this.pulseRings[i];
      p.r += (p.maxR - p.r) * Math.min(1, dtSec * 6.5) + 40 * dtSec;
      p.alpha -= dtSec * 1.45;
      if (p.alpha <= 0.02) {
        this.pulseRings.splice(i, 1);
        continue;
      }
      this.effectGfx.lineStyle(3, p.color, p.alpha);
      this.effectGfx.strokeCircle(p.x, p.y, p.r);
    }
  }

  private drawScanner(rect: ViewportRect, t: number): void {
    const g = this.scannerGfx;
    const cx = rect.x + rect.width * 0.5;
    const cy = rect.y + rect.height * 0.5;
    const rx = rect.width * 0.44;
    const ry = rect.height * 0.42;
    const clarity = this.signalClarity;
    const noise = 1 - clarity;

    // Subtle scanner backing plate
    g.fillStyle(0x060c1f, 0.78);
    g.fillRoundedRect(rect.x, rect.y, rect.width, rect.height, 14);
    g.lineStyle(1.5, clarity > 0.65 ? 0x2dd4bf : 0xf59e0b, 0.55);
    g.strokeRoundedRect(rect.x, rect.y, rect.width, rect.height, 14);

    // Coordinate grid lines
    g.lineStyle(1, 0x38bdf8, 0.12);
    for (let i = -2; i <= 2; i++) {
      g.lineBetween(rect.x + 12, cy + (i * ry) * 0.42, rect.x + rect.width - 12, cy + (i * ry) * 0.42);
      g.lineBetween(cx + (i * rx) * 0.45, rect.y + 12, cx + (i * rx) * 0.45, rect.y + rect.height - 12);
    }

    if (this.visualizerMode === 'cmb_map') {
      this.drawCmbMap(g, cx, cy, rx, ry, t, clarity);
    } else if (this.visualizerMode === 'horizon_cone') {
      this.drawHorizonCone(g, cx, cy, rx, ry, t, clarity);
    } else if (this.visualizerMode === 'quantum_branch') {
      this.drawQuantumBranches(g, cx, cy, rx, ry, t, clarity);
    } else {
      this.drawLandscapeManifold(g, cx, cy, rx, ry, t, clarity);
    }

    // Anomaly targets (visible clearly when signal clarity is high, faint when drifted)
    for (const a of this.anomalies) {
      const ax = cx + a.nx * rx;
      const ay = cy + a.ny * ry;
      const rad = Math.min(rx, ry) * a.radius;
      const tagged = this.taggedIds.has(a.id);

      const visAlpha = tagged ? 0.95 : Phaser.Math.Clamp(0.22 + clarity * 0.78, 0.22, 1);
      const pulse = 1 + 0.08 * Math.sin(t * 4.2);

      if (this.visualizerMode === 'cmb_map') {
        // Circular CMB bubble-collision bruise ring!
        g.fillStyle(0x1d4ed8, visAlpha * 0.26);
        g.fillCircle(ax, ay, rad * 0.92);
        g.lineStyle(2.5, tagged ? 0x2dd4bf : 0x67e8f9, visAlpha * 0.95);
        g.strokeCircle(ax, ay, rad * pulse);
        g.lineStyle(1.5, tagged ? 0x99f6e4 : 0xfde047, visAlpha * 0.7);
        g.strokeCircle(ax, ay, rad * 0.65);
      } else {
        g.lineStyle(2.5, tagged ? 0x2dd4bf : 0x38bdf8, visAlpha);
        g.strokeCircle(ax, ay, rad * 0.72 * pulse);
        g.fillStyle(tagged ? 0x2dd4bf : 0x38bdf8, visAlpha * 0.18);
        g.fillCircle(ax, ay, rad * 0.55);
      }

      // Crosshair brackets
      const b = rad * 0.88;
      g.lineStyle(2, tagged ? 0x2dd4bf : 0xfbbf24, visAlpha);
      g.lineBetween(ax - b, ay, ax - b * 0.65, ay);
      g.lineBetween(ax + b * 0.65, ay, ax + b, ay);
      g.lineBetween(ax, ay - b, ax, ay - b * 0.65);
      g.lineBetween(ax, ay + b * 0.65, ax, ay + b);
    }

    // Instrument drift static interference overlay
    if (noise > 0.12) {
      const lines = Math.floor(noise * 24);
      for (let i = 0; i < lines; i++) {
        const sy = rect.y + 8 + ((Math.sin(t * 23 + i * 7.3) * 0.5 + 0.5) * (rect.height - 16));
        const sx = rect.x + 8 + ((Math.cos(t * 17 + i * 5.1) * 0.5 + 0.5) * (rect.width * 0.55));
        const sw = 24 + ((i * 37) % Math.max(40, Math.floor(rect.width * 0.35)));
        g.lineStyle(1.5, i % 2 === 0 ? 0xf59e0b : 0xf43f5e, noise * 0.55);
        g.lineBetween(sx, sy, Math.min(rect.x + rect.width - 8, sx + sw), sy);
      }
    }

    // Sweep scanline
    const sweepX = rect.x + ((t * 0.22) % 1) * rect.width;
    g.lineStyle(1.5, 0x38bdf8, 0.22 * clarity);
    g.lineBetween(sweepX, rect.y + 6, sweepX, rect.y + rect.height - 6);
  }

  private drawCmbMap(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    t: number,
    clarity: number,
  ): void {
    // Mollweide oval boundary
    g.fillStyle(0x0b1a3d, 0.9);
    g.fillEllipse(cx, cy, rx * 2, ry * 1.9);

    // Procedural warm/cool CMB temperature fluctuations inside ellipse
    const patches = 26;
    for (let i = 0; i < patches; i++) {
      const ang = i * 2.39996;
      const dist = Math.sqrt((i + 0.5) / patches) * 0.82;
      const px = cx + Math.cos(ang + t * 0.02) * rx * dist;
      const py = cy + Math.sin(ang + t * 0.02) * ry * 0.86 * dist;
      const pr = 10 + (i % 5) * 6;
      const isWarm = i % 3 === 0;
      const col = isWarm ? 0xf59e0b : i % 3 === 1 ? 0x38bdf8 : 0x6366f1;
      g.fillStyle(col, (0.14 + clarity * 0.22) * (0.7 + 0.3 * Math.sin(t + i)));
      g.fillCircle(px, py, pr);
    }

    g.lineStyle(2, 0x38bdf8, 0.45);
    g.strokeEllipse(cx, cy, rx * 2, ry * 1.9);
  }

  private drawHorizonCone(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    t: number,
    clarity: number,
  ): void {
    const maxR = Math.min(rx, ry) * 0.92;
    // Outer unobservable pocket zone
    g.lineStyle(1.5, 0x64748b, 0.32);
    g.strokeCircle(cx, cy, maxR * 1.05);

    // Observable Cosmic Horizon boundary
    g.fillStyle(0x0ea5e9, 0.1 + clarity * 0.08);
    g.fillCircle(cx, cy, maxR * 0.64);
    g.lineStyle(2.5, 0x38bdf8, 0.5 + clarity * 0.45);
    g.strokeCircle(cx, cy, maxR * 0.64);

    // Expanding light-wave pulse
    const waveR = ((t * 28) % (maxR * 0.64));
    g.lineStyle(1.2, 0x7dd3fc, (1 - waveR / (maxR * 0.64)) * 0.5);
    g.strokeCircle(cx, cy, waveR);

    // Center observer dot (Earth)
    g.fillStyle(0x2dd4bf, 0.95);
    g.fillCircle(cx, cy, 4);

    // Distant galaxy dots inside & ghostly pockets outside
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + t * 0.05;
      const inside = i < 10;
      const d = inside ? maxR * (0.22 + (i % 4) * 0.1) : maxR * (0.8 + (i % 3) * 0.1);
      g.fillStyle(inside ? 0xfbbf24 : 0x94a3b8, inside ? 0.55 + clarity * 0.4 : 0.25);
      g.fillCircle(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d, inside ? 2.8 : 2.2);
    }
  }

  private drawQuantumBranches(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    t: number,
    clarity: number,
  ): void {
    const startX = cx - rx * 0.8;
    const endX = cx + rx * 0.82;
    const midX = cx - rx * 0.15;

    // Incoming coherent wave
    g.lineStyle(2.5, 0x2dd4bf, 0.55 + clarity * 0.4);
    g.beginPath();
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const x = Phaser.Math.Linear(startX, midX, u);
      const y = cy + Math.sin(u * Math.PI * 6 - t * 5) * (10 * clarity + 4);
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokePath();

    // Branching paths (Many-Worlds decoherence split)
    const branches = [-0.72, -0.28, 0.28, 0.72];
    const colors = [0x38bdf8, 0x2dd4bf, 0xa855f7, 0xf59e0b];
    branches.forEach((b, idx) => {
      g.lineStyle(2, colors[idx], 0.35 + clarity * 0.55);
      g.beginPath();
      for (let i = 0; i <= 28; i++) {
        const u = i / 28;
        const x = Phaser.Math.Linear(midX, endX, u);
        const spread = Math.pow(u, 0.85) * ry * b;
        const ripple = Math.sin(u * Math.PI * 5 - t * 4 + idx) * (4 + (1 - u) * 5);
        const y = cy + spread + ripple;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokePath();
    });
  }

  private drawLandscapeManifold(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    t: number,
    clarity: number,
  ): void {
    // Undulating multi-valley wireframe energy landscape
    const rows = 5;
    const cols = 16;
    for (let r = 0; r < rows; r++) {
      const v = r / (rows - 1);
      const baseY = cy + (v - 0.5) * ry * 1.25;
      g.lineStyle(1.8, r % 2 === 0 ? 0xf59e0b : 0xa855f7, 0.35 + clarity * 0.45);
      g.beginPath();
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const x = cx + (u - 0.5) * rx * 1.75;
        const wave =
          Math.sin(u * Math.PI * 4 + t * 0.8 + r) * 14 +
          Math.cos(u * Math.PI * 7 - t * 0.5 + r * 1.7) * 8;
        const y = baseY + wave;
        if (c === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokePath();
    }
  }
}
