import Phaser from 'phaser';
import { CosmologySim } from '../simulation';

interface StreamParticle {
  sprite: Phaser.GameObjects.Image;
  side: 'matter' | 'antimatter';
  t: number;
  speed: number;
  phase: number;
}

interface ChamberOrbiter {
  sprite: Phaser.GameObjects.Image;
  side: 'matter' | 'antimatter';
  angle: number;
  radius: number;
  speed: number;
}

interface RisingPhoton {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface SkyStar {
  sprite: Phaser.GameObjects.Image;
  nx: number; // normalized 0..1 inside observatory sky window
  ny: number;
  baseScale: number;
  phase: number;
  isBaryonStar: boolean;
}

export class LabScene extends Phaser.Scene {
  private sim!: CosmologySim;
  private onReadyCallback?: () => void;
  private onChamberTapCallback?: (side: 'matter' | 'antimatter') => void;

  // Layout anchors
  private cx = 640;
  private cy = 360;
  private apparatusScale = 1;
  private beamHalfSpan = 210;
  private pivotY = 420;

  // Sprites & graphics
  private bg!: Phaser.GameObjects.Image;
  private skyContainer!: Phaser.GameObjects.Container;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private fulcrum!: Phaser.GameObjects.Image;
  private beam!: Phaser.GameObjects.Image;
  private matterChamber!: Phaser.GameObjects.Image;
  private antimatterChamber!: Phaser.GameObjects.Image;
  private matterHalo!: Phaser.GameObjects.Image;
  private antimatterHalo!: Phaser.GameObjects.Image;
  private cpInjector!: Phaser.GameObjects.Image;
  private coreGlow!: Phaser.GameObjects.Image;

  // In-world labels with contrast backing
  private matterLabel!: Phaser.GameObjects.Text;
  private antimatterLabel!: Phaser.GameObjects.Text;
  private coreLabel!: Phaser.GameObjects.Text;

  // Dynamic particle pools
  private streamParticles: StreamParticle[] = [];
  private chamberOrbiters: ChamberOrbiter[] = [];
  private risingPhotons: RisingPhoton[] = [];
  private skyStars: SkyStar[] = [];

  // Visual pulse timers
  private coreFlashAlpha = 0;
  private cpBeamAlpha = 0;
  private coolantFlashMatter = 0;
  private coolantFlashAnti = 0;

  constructor() {
    super({ key: 'LabScene' });
  }

  public bindExternal(
    sim: CosmologySim,
    onReady: () => void,
    onChamberTap: (side: 'matter' | 'antimatter') => void
  ): void {
    this.sim = sim;
    this.onReadyCallback = onReady;
    this.onChamberTapCallback = onChamberTap;
  }

  public preload(): void {
    this.load.image('cosmic_lab_bg', 'assets/backgrounds/cosmic_lab_bg.png');
    this.load.image('fulcrum_pedestal', 'assets/sprites/fulcrum_pedestal.png');
    this.load.image('beam_arm', 'assets/sprites/beam_arm.png');
    this.load.image('matter_chamber', 'assets/sprites/matter_chamber.png');
    this.load.image('antimatter_chamber', 'assets/sprites/antimatter_chamber.png');
    this.load.image('cp_injector', 'assets/sprites/cp_injector.png');
  }

  private ensureGlowTextures(): void {
    const makeRadial = (key: string, size: number, inner: string, mid: string, outer: string) => {
      if (this.textures.exists(key)) return;
      const tex = this.textures.createCanvas(key, size, size);
      if (!tex) return;
      const ctx = tex.getContext();
      const r = size / 2;
      const grad = ctx.createRadialGradient(r, r, 0, r, r, r);
      grad.addColorStop(0, inner);
      grad.addColorStop(0.38, mid);
      grad.addColorStop(1, outer);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      tex.refresh();
    };

    makeRadial('glow_cyan', 64, '#ffffff', 'rgba(0, 240, 255, 0.85)', 'rgba(0, 240, 255, 0)');
    makeRadial('glow_magenta', 64, '#ffffff', 'rgba(255, 42, 133, 0.85)', 'rgba(255, 42, 133, 0)');
    makeRadial('glow_gold', 64, '#ffffff', 'rgba(252, 211, 77, 0.9)', 'rgba(252, 211, 77, 0)');
    makeRadial('glow_emerald', 128, 'rgba(16, 185, 129, 0.65)', 'rgba(16, 185, 129, 0.25)', 'rgba(16, 185, 129, 0)');
    makeRadial('glow_halo', 128, 'rgba(255, 255, 255, 0.85)', 'rgba(255, 255, 255, 0.28)', 'rgba(255, 255, 255, 0)');
  }

  public create(): void {
    this.ensureGlowTextures();

    // Reset per-create arrays (singleton scene restart safeguard)
    this.streamParticles = [];
    this.chamberOrbiters = [];
    this.risingPhotons = [];
    this.skyStars = [];
    this.coreFlashAlpha = 0;
    this.cpBeamAlpha = 0;

    // 1. Background
    this.bg = this.add.image(0, 0, 'cosmic_lab_bg').setOrigin(0.5, 0.5).setDepth(0);

    // 2. Sky starfield / surviving baryon nursery inside the observatory window
    this.skyContainer = this.add.container(0, 0).setDepth(2);
    for (let i = 0; i < 28; i++) {
      const star = this.add
        .image(0, 0, i % 3 === 0 ? 'glow_cyan' : 'glow_gold')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.35);
      this.skyContainer.add(star);
      this.skyStars.push({
        sprite: star,
        nx: 0.16 + ((i * 37) % 68) / 100,
        ny: 0.14 + ((i * 23) % 24) / 100,
        baseScale: 0.08 + (i % 4) * 0.04,
        phase: i * 0.8,
        isBaryonStar: false
      });
    }

    // 3. Dynamic vector conduits, beams, & shockwaves
    this.fxGraphics = this.add.graphics().setDepth(4);

    // 4. Thermal aura halos behind chambers
    this.matterHalo = this.add
      .image(0, 0, 'glow_halo')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0x10b981)
      .setAlpha(0.55)
      .setDepth(5);
    this.antimatterHalo = this.add
      .image(0, 0, 'glow_halo')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0x10b981)
      .setAlpha(0.55)
      .setDepth(5);

    // 5. Core Apparatus Sprites
    this.fulcrum = this.add.image(0, 0, 'fulcrum_pedestal').setOrigin(0.5, 0.25).setDepth(6);
    this.beam = this.add.image(0, 0, 'beam_arm').setOrigin(0.5, 0.5).setDepth(7);

    this.matterChamber = this.add
      .image(0, 0, 'matter_chamber')
      .setOrigin(0.5, 0.5)
      .setDepth(8)
      .setInteractive({ useHandCursor: true });
    this.antimatterChamber = this.add
      .image(0, 0, 'antimatter_chamber')
      .setOrigin(0.5, 0.5)
      .setDepth(8)
      .setInteractive({ useHandCursor: true });

    this.matterChamber.on('pointerdown', () => {
      this.onChamberTapCallback?.('matter');
    });
    this.antimatterChamber.on('pointerdown', () => {
      this.onChamberTapCallback?.('antimatter');
    });

    this.cpInjector = this.add.image(0, 0, 'cp_injector').setOrigin(0.5, 0.5).setDepth(9);

    this.coreGlow = this.add
      .image(0, 0, 'glow_gold')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(11)
      .setAlpha(0.2);

    // 6. Stream particles (Cyan Matter + Magenta Antimatter)
    for (let i = 0; i < 16; i++) {
      const side: 'matter' | 'antimatter' = i % 2 === 0 ? 'matter' : 'antimatter';
      const spr = this.add
        .image(0, 0, side === 'matter' ? 'glow_cyan' : 'glow_magenta')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(10);
      this.streamParticles.push({
        sprite: spr,
        side,
        t: (i / 16) % 1,
        speed: 0.42 + (i % 3) * 0.08,
        phase: i * 0.9
      });
    }

    // 7. Internal Chamber Orbiters (Visual Thermal Guide: smooth orbit vs erratic jitter!)
    for (let i = 0; i < 14; i++) {
      const side: 'matter' | 'antimatter' = i < 7 ? 'matter' : 'antimatter';
      const spr = this.add
        .image(0, 0, side === 'matter' ? 'glow_cyan' : 'glow_magenta')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(9);
      this.chamberOrbiters.push({
        sprite: spr,
        side,
        angle: (i % 7) * ((Math.PI * 2) / 7),
        radius: 16 + (i % 3) * 8,
        speed: 1.8 + (i % 4) * 0.35
      });
    }

    // 8. Crisp in-world apparatus labels
    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Chakra Petch", sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#e2e8f0',
      backgroundColor: 'rgba(6, 10, 24, 0.78)',
      padding: { x: 7, y: 3 }
    };
    this.matterLabel = this.add
      .text(0, 0, 'MATTER · CYAN', { ...labelStyle, color: '#67e8f9' })
      .setOrigin(0.5, 0)
      .setDepth(12);
    this.antimatterLabel = this.add
      .text(0, 0, 'ANTIMATTER · MAGENTA', { ...labelStyle, color: '#f472b6' })
      .setOrigin(0.5, 0)
      .setDepth(12);
    this.coreLabel = this.add
      .text(0, 0, 'ANNIHILATION CORE (E=mc²)', { ...labelStyle, color: '#fde68a', fontSize: '12px' })
      .setOrigin(0.5, 0.5)
      .setDepth(12);

    // Responsive layout
    this.layoutScene(this.scale.width, this.scale.height);
    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
    });

    this.onReadyCallback?.();
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.layoutScene(gameSize.width, gameSize.height);
  }

  private layoutScene(w: number, h: number): void {
    this.cx = w * 0.5;
    this.cy = h * 0.5;

    // Cover background cleanly
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bg.setPosition(this.cx, this.cy).setScale(bgScale);

    // Apparatus scale adapts smoothly to desktop, narrow editor, portrait & landscape phones
    const isPortrait = h > w;
    const baseFit = Math.min(w / (isPortrait ? 520 : 940), h / (isPortrait ? 860 : 620));
    this.apparatusScale = Phaser.Math.Clamp(baseFit, 0.52, 1.18);

    this.pivotY = isPortrait ? h * 0.56 : h * 0.58;
    this.beamHalfSpan = 195 * this.apparatusScale;

    this.fulcrum.setPosition(this.cx, this.pivotY + 6 * this.apparatusScale).setScale(0.76 * this.apparatusScale);
    this.beam.setPosition(this.cx, this.pivotY).setScale(0.86 * this.apparatusScale);
    this.matterChamber.setScale(0.68 * this.apparatusScale);
    this.antimatterChamber.setScale(0.68 * this.apparatusScale);
    this.cpInjector.setPosition(this.cx, this.pivotY - 155 * this.apparatusScale).setScale(0.46 * this.apparatusScale);
    this.coreGlow.setPosition(this.cx, this.pivotY);
    this.coreLabel.setPosition(this.cx, this.pivotY + 128 * this.apparatusScale);

    // Position sky stars in the observatory viewport band
    for (const s of this.skyStars) {
      s.sprite.setPosition(w * s.nx, h * s.ny);
    }
  }

  public triggerAnnihilationFlash(intensity: number): void {
    this.coreFlashAlpha = Math.min(1, this.coreFlashAlpha + 0.55 * intensity);

    // Spawn 2-4 golden photon orbs streaming upward into space
    const count = intensity > 0.75 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      if (this.risingPhotons.length > 44) break;
      const p = this.add
        .image(
          this.cx + Phaser.Math.Between(-18, 18) * this.apparatusScale,
          this.pivotY + Phaser.Math.Between(-10, 10) * this.apparatusScale,
          'glow_gold'
        )
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale((0.28 + Math.random() * 0.25) * this.apparatusScale)
        .setDepth(11);
      this.risingPhotons.push({
        sprite: p,
        vx: Phaser.Math.FloatBetween(-65, 65) * this.apparatusScale,
        vy: Phaser.Math.FloatBetween(-210, -120) * this.apparatusScale,
        life: 0,
        maxLife: Phaser.Math.FloatBetween(0.75, 1.35)
      });
    }
  }

  public triggerCpPulseVisual(): void {
    this.cpBeamAlpha = 1.0;
    this.coreFlashAlpha = 1.0;

    // Add a permanent luminous Baryon Star to the cosmic observatory sky!
    const w = this.scale.width;
    const h = this.scale.height;
    const nx = Phaser.Math.FloatBetween(0.22, 0.78);
    const ny = Phaser.Math.FloatBetween(0.15, 0.34);
    const star = this.add
      .image(w * nx, h * ny, 'glow_cyan')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.02)
      .setAlpha(0.95);
    this.skyContainer.add(star);
    this.skyStars.push({
      sprite: star,
      nx,
      ny,
      baseScale: Phaser.Math.FloatBetween(0.24, 0.38),
      phase: Math.random() * Math.PI * 2,
      isBaryonStar: true
    });

    this.tweens.add({
      targets: star,
      scale: 0.42,
      duration: 420,
      ease: 'Back.easeOut'
    });
  }

  public triggerCoolantVisual(side: 'both' | 'matter' | 'antimatter'): void {
    if (side === 'both' || side === 'matter') this.coolantFlashMatter = 1.0;
    if (side === 'both' || side === 'antimatter') this.coolantFlashAnti = 1.0;
  }

  private getThermalColor(temp: number): number {
    if (temp >= 85) return 0xef4444; // Overheating crimson
    if (temp >= 70) return 0xf59e0b; // Warning amber
    return 0x10b981; // Stable emerald
  }

  public update(_time: number, delta: number): void {
    if (!this.sim) return;
    const dt = Math.min(0.05, delta / 1000);
    this.sim.step(dt);

    const t = this.sim.simTime;
    const tiltRad = this.sim.beamAngle * 0.28; // max ~16 degrees
    this.beam.setRotation(tiltRad);

    // Compute chamber positions on left & right ends of the beam
    const cos = Math.cos(tiltRad);
    const sin = Math.sin(tiltRad);
    const leftX = this.cx - cos * this.beamHalfSpan;
    const leftY = this.pivotY - sin * this.beamHalfSpan - 58 * this.apparatusScale;
    const rightX = this.cx + cos * this.beamHalfSpan;
    const rightY = this.pivotY + sin * this.beamHalfSpan - 58 * this.apparatusScale;

    // Chamber vibration when overheating (Visual Thermal Guide!)
    const mJitter = this.sim.matterTemp >= 85 ? (Math.sin(t * 58) * 3.5 * this.apparatusScale) : 0;
    const aJitter = this.sim.antimatterTemp >= 85 ? (Math.cos(t * 62) * 3.5 * this.apparatusScale) : 0;

    this.matterChamber.setPosition(leftX + mJitter, leftY);
    this.antimatterChamber.setPosition(rightX + aJitter, rightY);

    // Labels beneath chambers
    this.matterLabel.setPosition(leftX, leftY + 86 * this.apparatusScale);
    this.antimatterLabel.setPosition(rightX, rightY + 86 * this.apparatusScale);

    // Thermal halos
    const mColor = this.coolantFlashMatter > 0.1 ? 0x38bdf8 : this.getThermalColor(this.sim.matterTemp);
    const aColor = this.coolantFlashAnti > 0.1 ? 0x38bdf8 : this.getThermalColor(this.sim.antimatterTemp);
    this.matterHalo
      .setPosition(leftX, leftY)
      .setTint(mColor)
      .setScale((1.45 + (this.sim.matterTemp / 100) * 0.45) * this.apparatusScale)
      .setAlpha(0.32 + (this.sim.matterTemp / 100) * 0.45);
    this.antimatterHalo
      .setPosition(rightX, rightY)
      .setTint(aColor)
      .setScale((1.45 + (this.sim.antimatterTemp / 100) * 0.45) * this.apparatusScale)
      .setAlpha(0.32 + (this.sim.antimatterTemp / 100) * 0.45);

    this.coolantFlashMatter = Math.max(0, this.coolantFlashMatter - dt * 2.2);
    this.coolantFlashAnti = Math.max(0, this.coolantFlashAnti - dt * 2.2);

    // Draw energy arcs, CP injector beam, and shockwave rings
    this.fxGraphics.clear();

    // Subtle Matter & Antimatter intake streams from top corners into chambers
    this.fxGraphics.lineStyle(3 * this.apparatusScale, 0x00f0ff, 0.25);
    this.fxGraphics.lineBetween(leftX - 18 * this.apparatusScale, 0, leftX, leftY - 64 * this.apparatusScale);
    this.fxGraphics.lineStyle(3 * this.apparatusScale, 0xff2a85, 0.25);
    this.fxGraphics.lineBetween(rightX + 18 * this.apparatusScale, 0, rightX, rightY - 64 * this.apparatusScale);

    // Arc conduits from chambers into the central annihilation fulcrum
    this.fxGraphics.lineStyle(4 * this.apparatusScale, 0x00f0ff, 0.36);
    this.fxGraphics.lineBetween(leftX, leftY + 56 * this.apparatusScale, this.cx, this.pivotY);
    this.fxGraphics.lineStyle(4 * this.apparatusScale, 0xff2a85, 0.36);
    this.fxGraphics.lineBetween(rightX, rightY + 56 * this.apparatusScale, this.cx, this.pivotY);

    // CP-Violation golden-cyan beam when firing
    if (this.cpBeamAlpha > 0.01) {
      this.fxGraphics.lineStyle(12 * this.apparatusScale, 0xfcd34d, this.cpBeamAlpha * 0.45);
      this.fxGraphics.lineBetween(
        this.cpInjector.x,
        this.cpInjector.y + 42 * this.apparatusScale,
        this.cx,
        this.pivotY
      );
      this.fxGraphics.lineStyle(4 * this.apparatusScale, 0xffffff, this.cpBeamAlpha * 0.9);
      this.fxGraphics.lineBetween(
        this.cpInjector.x,
        this.cpInjector.y + 42 * this.apparatusScale,
        this.cx,
        this.pivotY
      );
      this.cpBeamAlpha = Math.max(0, this.cpBeamAlpha - dt * 2.4);
    }

    // Expanding golden-white annihilation flash shockwave
    if (this.coreFlashAlpha > 0.02) {
      const ringRadius = (1 - this.coreFlashAlpha) * 115 * this.apparatusScale + 18 * this.apparatusScale;
      this.fxGraphics.lineStyle(3.5 * this.apparatusScale, 0xfff7cc, this.coreFlashAlpha * 0.85);
      this.fxGraphics.strokeCircle(this.cx, this.pivotY, ringRadius);
      this.coreFlashAlpha = Math.max(0, this.coreFlashAlpha - dt * 2.5);
    }

    this.coreGlow
      .setPosition(this.cx, this.pivotY)
      .setScale((0.75 + this.coreFlashAlpha * 1.45) * this.apparatusScale)
      .setAlpha(0.28 + this.coreFlashAlpha * 0.72);

    // Update streaming particles traveling from chambers into the central annihilation core
    for (const p of this.streamParticles) {
      p.t = (p.t + dt * p.speed) % 1;
      const sx = p.side === 'matter' ? leftX : rightX;
      const sy = (p.side === 'matter' ? leftY : rightY) + 46 * this.apparatusScale;
      const px = Phaser.Math.Linear(sx, this.cx, p.t);
      const arcLift = Math.sin(p.t * Math.PI) * 26 * this.apparatusScale;
      const py = Phaser.Math.Linear(sy, this.pivotY, p.t) - arcLift;
      p.sprite
        .setPosition(px, py)
        .setScale((0.26 + Math.sin(p.t * Math.PI) * 0.14) * this.apparatusScale)
        .setAlpha(0.55 + Math.sin(p.t * Math.PI) * 0.45);
    }

    // Update internal Chamber Orbiters (smooth harmonic orbit when stable, erratic jitter when hot!)
    for (const orb of this.chamberOrbiters) {
      const temp = orb.side === 'matter' ? this.sim.matterTemp : this.sim.antimatterTemp;
      const hotFactor = Math.max(0, (temp - 65) / 35);
      orb.angle += dt * orb.speed * (1 + hotFactor * 3.2);
      const baseX = orb.side === 'matter' ? leftX : rightX;
      const baseY = orb.side === 'matter' ? leftY : rightY;
      const jitterX = hotFactor > 0.2 ? (Math.sin(t * 48 + orb.angle * 3) * hotFactor * 12 * this.apparatusScale) : 0;
      const jitterY = hotFactor > 0.2 ? (Math.cos(t * 53 + orb.angle * 2) * hotFactor * 16 * this.apparatusScale) : 0;
      const ox = baseX + Math.cos(orb.angle) * orb.radius * this.apparatusScale + jitterX;
      const oy = baseY + Math.sin(orb.angle * 1.5) * orb.radius * 1.4 * this.apparatusScale + jitterY;
      orb.sprite
        .setPosition(ox, oy)
        .setScale((0.22 + hotFactor * 0.12) * this.apparatusScale)
        .setTint(hotFactor > 0.55 ? 0xfca5a5 : 0xffffff);
    }

    // Update rising golden photons
    for (let i = this.risingPhotons.length - 1; i >= 0; i--) {
      const rp = this.risingPhotons[i];
      rp.life += dt;
      rp.sprite.x += rp.vx * dt;
      rp.sprite.y += rp.vy * dt;
      const ratio = 1 - rp.life / rp.maxLife;
      rp.sprite.setAlpha(Math.max(0, ratio));
      if (rp.life >= rp.maxLife) {
        rp.sprite.destroy();
        this.risingPhotons.splice(i, 1);
      }
    }

    // Twinkle observatory sky stars
    for (const s of this.skyStars) {
      const pulse = 0.72 + Math.sin(t * 2.2 + s.phase) * 0.28;
      s.sprite.setAlpha(s.isBaryonStar ? 0.85 * pulse : 0.42 * pulse);
      if (!s.isBaryonStar) {
        s.sprite.setScale(s.baseScale * (0.9 + pulse * 0.2));
      }
    }
  }
}
