import Phaser from 'phaser';
import { GalaxySimulation } from '../simulation';
import { CosmicAudio } from '../audio';
import { NurseryBurst, SpectrumMode } from '../types';

interface WindParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  dir: 1 | -1; // -1 = north plume, +1 = south plume
  hueType: 'crimson' | 'magenta' | 'cyan';
}

interface DiskStar {
  diskX: number;
  diskY: number;
  size: number;
  twinklePhase: number;
  twinkleSpeed: number;
  color: number;
}

interface SiftParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

export class GalaxyScene extends Phaser.Scene {
  private sim!: GalaxySimulation;
  private audio!: CosmicAudio;

  // Visual layers
  private bgImage!: Phaser.GameObjects.Image;
  private passingGalaxy!: Phaser.GameObjects.Image;
  private tidalStreamGfx!: Phaser.GameObjects.Graphics;
  private plumeTop!: Phaser.GameObjects.Image;
  private plumeBottom!: Phaser.GameObjects.Image;
  private coreGlareOuter!: Phaser.GameObjects.Image;
  private coreGlareInner!: Phaser.GameObjects.Image;
  private galaxyDisk!: Phaser.GameObjects.Image;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private sifterRing!: Phaser.GameObjects.Image;

  // Dynamic sprite pools
  private burstSprites = new Map<number, Phaser.GameObjects.Image>();
  private windParticles: WindParticle[] = [];
  private diskStars: DiskStar[] = [];
  private siftParticles: SiftParticle[] = [];

  // Layout metrics
  private cx = 640;
  private cy = 360;
  private diskHalfW = 360;
  private diskHalfH = 72;
  private pointerDown = false;
  private pointerStartX = 0;
  private pointerStartY = 0;
  private pointerMoved = false;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private elapsed = 0;

  // Bound event listeners for clean teardown
  private onResizeBound?: () => void;
  private onStarbirthBound?: (burst: NurseryBurst) => void;
  private onBlowoutBound?: () => void;
  private onTidalStartBound?: () => void;
  private onSiftedBound?: (dx: number, dy: number, amt: number) => void;

  constructor(sim: GalaxySimulation, audio: CosmicAudio) {
    super({ key: 'GalaxyScene' });
    this.sim = sim;
    this.audio = audio;
  }

  public init(data?: { sim?: GalaxySimulation; audio?: CosmicAudio }): void {
    if (data?.sim) this.sim = data.sim;
    if (data?.audio) this.audio = data.audio;
    this.pointerDown = false;
    this.pointerStartX = 0;
    this.pointerStartY = 0;
    this.pointerMoved = false;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.elapsed = 0;
    this.windParticles = [];
    this.siftParticles = [];
    this.burstSprites.clear();
  }

  public preload(): void {
    this.load.image('deep_space_bg', 'assets/backgrounds/deep_space_bg.png');
    this.load.image('galaxy_disk', 'assets/sprites/galaxy_disk.png');
    this.load.image('passing_galaxy', 'assets/sprites/passing_galaxy.png');
    this.load.image('sifter_drone', 'assets/sprites/sifter_drone.png');
    this.load.image('nursery_cluster', 'assets/sprites/nursery_cluster.png');
    this.load.image('superwind_plume', 'assets/sprites/superwind_plume.png');
  }

  public create(): void {
    this.ensureRadialGlowTexture();

    // 1. Deep space backdrop
    this.bgImage = this.add.image(0, 0, 'deep_space_bg').setOrigin(0.5).setDepth(0);

    // 2. Tidal stream graphics & companion galaxy M81
    this.tidalStreamGfx = this.add.graphics().setDepth(2);
    this.passingGalaxy = this.add
      .image(0, 0, 'passing_galaxy')
      .setOrigin(0.5)
      .setDepth(3)
      .setAlpha(0.0);

    // 3. Sweeping crimson bipolar superwind plumes (north & south)
    this.plumeTop = this.add
      .image(0, 0, 'superwind_plume')
      .setOrigin(0.5, 0.94)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(4)
      .setAlpha(0.2);

    this.plumeBottom = this.add
      .image(0, 0, 'superwind_plume')
      .setOrigin(0.5, 0.06)
      .setFlipY(true)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(4)
      .setAlpha(0.2);

    // 4. Glowing core glare (shifts to intense crimson when gas pressure peaks!)
    this.coreGlareOuter = this.add
      .image(0, 0, 'radial_glow')
      .setOrigin(0.5)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(5)
      .setAlpha(0.45);

    this.coreGlareInner = this.add
      .image(0, 0, 'radial_glow')
      .setOrigin(0.5)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(7)
      .setAlpha(0.55);

    // 5. Edge-on M82 Galactic Disk (origin Y=0.715 aligns the luminous equatorial plane on cy)
    this.galaxyDisk = this.add.image(0, 0, 'galaxy_disk').setOrigin(0.5, 0.715).setDepth(6);

    // 6. Dynamic particles, gas pockets, star clusters, and magnetic sifter beams
    this.fxGfx = this.add.graphics().setDepth(9);

    // 7. Magnetic Sifter containment ring
    this.sifterRing = this.add
      .image(0, 0, 'sifter_drone')
      .setOrigin(0.5)
      .setDepth(12)
      .setVisible(false)
      .setAlpha(0.95);

    // Seed ambient twinkling stars inside the edge-on disk
    this.diskStars = [];
    for (let i = 0; i < 65; i++) {
      const u = (Math.random() - 0.5) * 1.85;
      const spread = (1 - Math.min(1, Math.abs(u))) * 0.45 + 0.08;
      this.diskStars.push({
        diskX: u,
        diskY: (Math.random() - 0.5) * 2 * spread,
        size: 1.1 + Math.random() * 2.1,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 1.8 + Math.random() * 2.8,
        color: Math.random() < 0.65 ? 0xbae6fd : 0xfffbeb,
      });
    }

    // Seed initial bipolar wind particles
    for (let i = 0; i < 45; i++) {
      this.spawnWindParticle(true);
    }

    // Responsive layout
    this.layoutScene();
    this.onResizeBound = () => this.layoutScene();
    this.scale.on('resize', this.onResizeBound);

    // Pointer / Touch interaction directly on the galaxy canvas
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.sim.state.screen !== 'playing' || this.sim.state.paused || this.sim.state.activeConcept) {
        return;
      }
      this.audio?.unlockAndStartBgm();
      this.pointerDown = true;
      this.pointerStartX = pointer.x;
      this.pointerStartY = pointer.y;
      this.pointerMoved = false;
      const { diskX, diskY } = this.screenToDisk(pointer.x, pointer.y);
      this.sim.setSifter(true, diskX, diskY);
      this.sifterRing.setPosition(pointer.x, pointer.y).setVisible(true);
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.pointerDown) return;
      if (Math.hypot(pointer.x - this.pointerStartX, pointer.y - this.pointerStartY) > 12) {
        this.pointerMoved = true;
      }
      const { diskX, diskY } = this.screenToDisk(pointer.x, pointer.y);
      this.sim.setSifter(true, diskX, diskY);
      this.sifterRing.setPosition(pointer.x, pointer.y);
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!this.pointerDown) return;
      const wasClick = !this.pointerMoved;
      this.pointerDown = false;
      this.sim.setSifter(false);
      this.sifterRing.setVisible(false);

      // Quick tap/click directly on a gas pocket triggers a Stellar Nursery there!
      if (wasClick && this.sim.state.screen === 'playing' && !this.sim.state.activeConcept) {
        const { diskX, diskY } = this.screenToDisk(pointer.x, pointer.y);
        if (Math.abs(diskX) < 1.0 && Math.abs(diskY) < 0.75) {
          const nearPocket = this.sim.state.gasPockets.some(
            (p) => Math.hypot(p.diskX - diskX, p.diskY - diskY) < 0.28
          );
          if (nearPocket) {
            this.sim.triggerNursery(diskX, diskY);
          }
        }
      }
    });

    // Subscribe to simulation events
    this.onStarbirthBound = (burst: NurseryBurst) => {
      this.audio?.playStarbirth();
      const pos = this.diskToScreen(burst.diskX, burst.diskY);
      const sp = this.add
        .image(pos.x, pos.y, 'nursery_cluster')
        .setOrigin(0.5)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(10)
        .setScale(0.12);
      this.burstSprites.set(burst.id, sp);
    };

    this.onBlowoutBound = () => {
      this.audio?.playSupernova();
      this.shakeTimer = 1.6;
      this.shakeIntensity = 9;
      for (let i = 0; i < 40; i++) {
        this.spawnWindParticle(false);
      }
    };

    this.onTidalStartBound = () => {
      this.audio?.playTidal();
    };

    this.onSiftedBound = (dx: number, dy: number) => {
      this.audio?.playSift();
      const pos = this.diskToScreen(dx, dy);
      if (this.siftParticles.length < 90) {
        const angle = Math.atan2(pos.y - this.cy, pos.x - this.cx) + (Math.random() - 0.5) * 1.4;
        const speed = 75 + Math.random() * 110;
        this.siftParticles.push({
          x: pos.x + (Math.random() - 0.5) * 20,
          y: pos.y + (Math.random() - 0.5) * 14,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
          size: 2.2 + Math.random() * 2.6,
        });
      }
    };

    this.sim.on('starbirth', this.onStarbirthBound);
    this.sim.on('blowout', this.onBlowoutBound);
    this.sim.on('tidalStart', this.onTidalStartBound);
    this.sim.on('sifted', this.onSiftedBound);

    this.events.once('shutdown', () => {
      if (this.onResizeBound) this.scale.off('resize', this.onResizeBound);
      if (this.onStarbirthBound) this.sim.off('starbirth', this.onStarbirthBound);
      if (this.onBlowoutBound) this.sim.off('blowout', this.onBlowoutBound);
      if (this.onTidalStartBound) this.sim.off('tidalStart', this.onTidalStartBound);
      if (this.onSiftedBound) this.sim.off('sifted', this.onSiftedBound);
    });
  }

  private ensureRadialGlowTexture(): void {
    if (this.textures.exists('radial_glow')) return;
    const size = 256;
    const canvasTex = this.textures.createCanvas('radial_glow', size, size);
    if (!canvasTex) return;
    const ctx = canvasTex.getContext();
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.25, 'rgba(255, 235, 240, 0.72)');
    grad.addColorStop(0.55, 'rgba(255, 140, 170, 0.26)');
    grad.addColorStop(1.0, 'rgba(255, 60, 100, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    canvasTex.refresh();
  }

  private layoutScene(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const isPortrait = h > w;

    this.cx = w * 0.5;
    // Slight upward offset on desktop/landscape so bottom observatory deck has generous room
    this.cy = isPortrait ? h * 0.44 : h * 0.49;

    // Cover background seamlessly
    const bgScale = Math.max(w / 2048, h / 1024) * 1.04;
    this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);

    // Scale edge-on galaxy disk proportionally to viewport width & height
    const maxDiskW = isPortrait ? w * 0.94 : Math.min(w * 0.72, h * 1.25);
    const diskScale = Math.max(0.36, maxDiskW / 766);
    this.galaxyDisk.setPosition(this.cx, this.cy).setScale(diskScale);
    this.diskHalfW = 365 * diskScale;
    this.diskHalfH = 62 * diskScale;

    // Position bipolar superwind plumes anchored to the galactic core
    const plumeBaseScale = diskScale * 0.85;
    this.plumeTop.setPosition(this.cx, this.cy - 6 * diskScale).setScale(plumeBaseScale);
    this.plumeBottom.setPosition(this.cx, this.cy + 6 * diskScale).setScale(plumeBaseScale);

    // Position core glares
    this.coreGlareOuter.setPosition(this.cx, this.cy);
    this.coreGlareInner.setPosition(this.cx, this.cy);

    // Sifter ring size
    const sifterScale = Math.max(0.28, Math.min(0.45, Math.min(w, h) / 1450));
    this.sifterRing.setScale(sifterScale);
  }

  private diskToScreen(diskX: number, diskY: number): { x: number; y: number } {
    return {
      x: this.cx + diskX * this.diskHalfW,
      y: this.cy + diskY * this.diskHalfH,
    };
  }

  private screenToDisk(x: number, y: number): { diskX: number; diskY: number } {
    return {
      diskX: (x - this.cx) / Math.max(1, this.diskHalfW),
      diskY: (y - this.cy) / Math.max(1, this.diskHalfH),
    };
  }

  public update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.elapsed += dt;

    // Advance simulation
    this.sim.step(dt);

    const st = this.sim.state;
    const isBlowout = st.blowoutTimer > 0;

    // Camera shake during supernova blowout
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const amp = this.shakeIntensity * (this.shakeTimer / 1.6);
      shakeX = (Math.random() - 0.5) * 2 * amp;
      shakeY = (Math.random() - 0.5) * 2 * amp;
    }

    // Apply spectrum color grading to galaxy disk & backdrop
    this.applySpectrumVisuals(st.spectrum);

    // Subtle breathing & rotation of galaxy elements
    const breath = 1 + Math.sin(this.elapsed * 1.4) * 0.012;
    this.galaxyDisk.setPosition(this.cx + shakeX, this.cy + shakeY);
    this.galaxyDisk.setScale(
      (this.diskHalfW / 365) * breath,
      (this.diskHalfW / 365) * (1 + (st.gasPressure / 100) * 0.08)
    );

    // Glowing Crimson Core Glare as gas pressure peaks!
    const pressureNorm = st.gasPressure / 100;
    const crimsonFactor = Phaser.Math.Clamp((pressureNorm - 0.52) / 0.36, 0, 1);
    const pulse = 1 + Math.sin(this.elapsed * (3.2 + crimsonFactor * 7.5)) * (0.08 + crimsonFactor * 0.14);
    const baseScale = this.diskHalfW / 365;

    const coreTintOuter = this.lerpColor(0xfde68a, 0xff1e4d, isBlowout ? 1 : crimsonFactor);
    const coreTintInner = this.lerpColor(0xfffbeb, 0xff4d6d, isBlowout ? 0.95 : crimsonFactor * 0.85);

    this.coreGlareOuter
      .setPosition(this.cx + shakeX, this.cy + shakeY)
      .setTint(coreTintOuter)
      .setAlpha(0.28 + pressureNorm * 0.38 + (isBlowout ? 0.32 : crimsonFactor * 0.25))
      .setScale((1.05 + pressureNorm * 0.85 + (isBlowout ? 0.65 : 0)) * baseScale * pulse);

    this.coreGlareInner
      .setPosition(this.cx + shakeX, this.cy + shakeY)
      .setTint(coreTintInner)
      .setAlpha(0.32 + pressureNorm * 0.42 + (isBlowout ? 0.25 : 0))
      .setScale((0.55 + pressureNorm * 0.45 + (isBlowout ? 0.35 : 0)) * baseScale * pulse);

    // Sweeping Crimson Bipolar Superwind Plumes (north & south)
    const windPower = Phaser.Math.Clamp(st.supernovaFeedback / 100, 0, 1);
    const blowoutBoost = isBlowout ? 0.55 : 0;
    const plumeHeightScale = (0.38 + windPower * 0.92 + blowoutBoost) * baseScale;
    const plumeWidthScale = (0.55 + windPower * 0.55 + blowoutBoost * 0.4) * baseScale;
    const plumeAlpha = Phaser.Math.Clamp(
      (st.spectrum === 'xray' ? 0.35 : 0.14) + windPower * 0.72 + blowoutBoost * 0.35,
      0.08,
      1.0
    );
    const plumeTint =
      st.spectrum === 'xray' ? 0xe879f9 : st.spectrum === 'infrared' ? 0xfb7185 : 0xff2a5f;
    const sway = Math.sin(this.elapsed * 2.1) * 0.025;

    this.plumeTop
      .setPosition(this.cx + shakeX, this.cy + shakeY - 4 * baseScale)
      .setScale(plumeWidthScale, plumeHeightScale * (1 + Math.sin(this.elapsed * 3.1) * 0.04))
      .setRotation(sway)
      .setAlpha(plumeAlpha)
      .setTint(plumeTint);

    this.plumeBottom
      .setPosition(this.cx + shakeX, this.cy + shakeY + 4 * baseScale)
      .setScale(plumeWidthScale, plumeHeightScale * (1 + Math.cos(this.elapsed * 2.9) * 0.04))
      .setRotation(-sway)
      .setAlpha(plumeAlpha)
      .setTint(plumeTint);

    // Companion Spiral Galaxy M81 & Tidal Gas Bridge
    this.updatePassingGalaxy(st.tidalIntensity, st.tidalOrbitPhase, shakeX, shakeY);

    // Update Sifter Ring animation
    if (st.sifterActive && !st.paused && !st.activeConcept) {
      this.sifterRing.setVisible(true);
      this.sifterRing.rotation += dt * 3.8;
    } else if (!this.pointerDown) {
      this.sifterRing.setVisible(false);
    }

    // Update Nursery Burst Sprites
    this.updateNurserySprites(st.nurseryBursts);

    // Update & render particles + interactive gas pockets
    this.updateWindParticles(dt, windPower, isBlowout, st.spectrum);
    this.updateSiftParticles(dt);
    this.renderDynamicFX(shakeX, shakeY);
  }

  private applySpectrumVisuals(mode: SpectrumMode): void {
    if (mode === 'infrared') {
      this.galaxyDisk.setTint(0xfde047);
      this.bgImage.setTint(0x1f2937);
    } else if (mode === 'xray') {
      this.galaxyDisk.setTint(0x93c5fd);
      this.bgImage.setTint(0x1e1b4b);
    } else {
      this.galaxyDisk.clearTint();
      this.bgImage.clearTint();
    }
  }

  private updatePassingGalaxy(
    tidalIntensity: number,
    phase: number,
    shakeX: number,
    shakeY: number
  ): void {
    this.tidalStreamGfx.clear();
    const w = this.scale.width;
    const h = this.scale.height;

    if (tidalIntensity <= 0.02 && this.sim.state.screen !== 'title') {
      this.passingGalaxy.setAlpha(0.18);
      this.passingGalaxy
        .setPosition(w * 0.87, h * 0.22)
        .setScale(Math.min(w, h) / 1700)
        .setRotation(this.elapsed * 0.05);
      return;
    }

    const alpha = this.sim.state.screen === 'title' ? 0.35 : 0.25 + tidalIntensity * 0.72;
    const gx = w * (0.9 - phase * 0.24) + shakeX;
    const gy = h * (0.19 + Math.sin(phase * Math.PI) * 0.09) + shakeY;
    const scale = (Math.min(w, h) / 1350) * (0.85 + tidalIntensity * 0.45);

    this.passingGalaxy
      .setPosition(gx, gy)
      .setScale(scale)
      .setAlpha(alpha)
      .setRotation(this.elapsed * 0.14);

    // Draw luminous tidal gravity gas stream between M81 and M82
    if (tidalIntensity > 0.08) {
      const steps = 18;
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        const px = Phaser.Math.Linear(gx, this.cx + this.diskHalfW * 0.28, t);
        const py =
          Phaser.Math.Linear(gy, this.cy, t) + Math.sin(t * Math.PI + this.elapsed * 2.5) * 26 * tidalIntensity;
        const r = (2.5 + Math.sin(t * Math.PI) * 5.5) * tidalIntensity;
        const col = this.sim.state.spectrum === 'infrared' ? 0x34d399 : 0x60a5fa;
        this.tidalStreamGfx.fillStyle(col, 0.14 + tidalIntensity * 0.24);
        this.tidalStreamGfx.fillCircle(px, py, r);
      }
    }
  }

  private updateNurserySprites(bursts: NurseryBurst[]): void {
    const activeIds = new Set<number>();
    const baseScale = this.diskHalfW / 365;

    for (const b of bursts) {
      activeIds.add(b.id);
      let sp = this.burstSprites.get(b.id);
      const pos = this.diskToScreen(b.diskX, b.diskY);
      if (!sp) {
        sp = this.add
          .image(pos.x, pos.y, 'nursery_cluster')
          .setOrigin(0.5)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(10);
        this.burstSprites.set(b.id, sp);
      }
      const progress = b.age / b.duration;
      const scale = (0.18 + Math.sin(progress * Math.PI) * 0.46) * baseScale * b.intensity;
      const alpha = progress < 0.2 ? progress / 0.2 : Math.max(0, 1 - (progress - 0.2) / 0.8);
      sp.setPosition(pos.x, pos.y).setScale(scale).setAlpha(alpha).setRotation(b.age * 0.4);
    }

    for (const [id, sp] of this.burstSprites.entries()) {
      if (!activeIds.has(id)) {
        sp.destroy();
        this.burstSprites.delete(id);
      }
    }
  }

  private spawnWindParticle(randomAge: boolean): void {
    if (this.windParticles.length >= 140) return;
    const dir: 1 | -1 = Math.random() < 0.5 ? -1 : 1;
    const spreadX = (Math.random() - 0.5) * this.diskHalfW * 0.46;
    const maxLife = 1.6 + Math.random() * 1.8;
    const speedY = (55 + Math.random() * 125) * (0.6 + (this.sim?.state.supernovaFeedback ?? 30) / 85);
    const p: WindParticle = {
      x: this.cx + spreadX,
      y: this.cy + dir * (8 + Math.random() * 14),
      vx: spreadX * 0.38 + (Math.random() - 0.5) * 24,
      vy: dir * speedY,
      size: 2.2 + Math.random() * 5.2,
      alpha: 0.45 + Math.random() * 0.45,
      life: randomAge ? Math.random() * maxLife : 0,
      maxLife,
      dir,
      hueType: Math.random() < 0.7 ? 'crimson' : Math.random() < 0.75 ? 'magenta' : 'cyan',
    };
    if (randomAge) {
      p.x += p.vx * p.life;
      p.y += p.vy * p.life;
    }
    this.windParticles.push(p);
  }

  private updateWindParticles(
    dt: number,
    windPower: number,
    isBlowout: boolean,
    _spectrum: SpectrumMode
  ): void {
    const targetCount = Math.floor(32 + windPower * 75 + (isBlowout ? 35 : 0));
    while (this.windParticles.length < targetCount && this.windParticles.length < 140) {
      this.spawnWindParticle(false);
    }

    const speedMult = isBlowout ? 1.85 : 0.7 + windPower * 0.9;
    for (let i = this.windParticles.length - 1; i >= 0; i--) {
      const p = this.windParticles[i];
      p.life += dt;
      p.x += p.vx * dt * speedMult;
      p.y += p.vy * dt * speedMult;
      // Gently fan outward as plumes rise above/below the disk
      p.vx += Math.sign(p.x - this.cx || 1) * 14 * dt;
      if (p.life >= p.maxLife) {
        this.windParticles.splice(i, 1);
      }
    }
  }

  private updateSiftParticles(dt: number): void {
    for (let i = this.siftParticles.length - 1; i >= 0; i--) {
      const p = this.siftParticles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life >= p.maxLife) {
        this.siftParticles.splice(i, 1);
      }
    }
  }

  private renderDynamicFX(shakeX: number, shakeY: number): void {
    const g = this.fxGfx;
    g.clear();
    const st = this.sim.state;

    // 1. Bipolar crimson superwind particles
    for (const p of this.windParticles) {
      const t = p.life / p.maxLife;
      const a = p.alpha * Math.sin(t * Math.PI) * (0.3 + (st.supernovaFeedback / 100) * 0.75);
      if (a <= 0.02) continue;
      let col = 0xff2e5b;
      if (st.spectrum === 'xray') {
        col = p.hueType === 'cyan' ? 0x38bdf8 : 0xe879f9;
      } else if (st.spectrum === 'infrared') {
        col = p.hueType === 'crimson' ? 0xfb7185 : 0xfbbf24;
      } else {
        col = p.hueType === 'crimson' ? 0xf43f5e : p.hueType === 'magenta' ? 0xfb7185 : 0xfde047;
      }
      g.fillStyle(col, a);
      g.fillCircle(p.x + shakeX, p.y + shakeY, p.size * (0.7 + t * 0.8));
    }

    // 2. Twinkling newborn stars along the galactic disk
    const starVis = 0.25 + (st.starburstRate / 100) * 0.75;
    for (const s of this.diskStars) {
      const pos = this.diskToScreen(s.diskX, s.diskY);
      const tw = 0.45 + 0.55 * Math.sin(this.elapsed * s.twinkleSpeed + s.twinklePhase);
      const col = st.spectrum === 'infrared' ? 0xfef08a : s.color;
      g.fillStyle(col, tw * starVis);
      g.fillCircle(pos.x + shakeX, pos.y + shakeY, s.size);
    }

    // 3. Interactive Gas Pockets along the disk
    for (const pocket of st.gasPockets) {
      const pos = this.diskToScreen(pocket.diskX, pocket.diskY);
      const radius = (12 + (pocket.amount / pocket.maxAmount) * 18) * (this.diskHalfW / 365);
      const pulse = 1 + Math.sin(pocket.phase) * 0.1;

      let outerCol = pocket.rogue ? 0xf43f5e : 0x38bdf8;
      let innerCol = pocket.rogue ? 0xfda4af : 0xbae6fd;
      if (st.spectrum === 'infrared') {
        outerCol = pocket.rogue ? 0xf59e0b : 0x10b981;
        innerCol = pocket.rogue ? 0xfef08a : 0xa7f3d0;
      } else if (st.spectrum === 'xray') {
        outerCol = pocket.rogue ? 0xe879f9 : 0x60a5fa;
        innerCol = 0xf5d0fe;
      }

      const alphaMult = st.spectrum === 'infrared' ? 1.2 : 0.92;
      g.fillStyle(outerCol, Math.min(1, 0.26 * alphaMult));
      g.fillCircle(pos.x + shakeX, pos.y + shakeY, radius * 1.45 * pulse);
      g.fillStyle(outerCol, Math.min(1, 0.42 * alphaMult));
      g.fillCircle(pos.x + shakeX, pos.y + shakeY, radius * pulse);
      g.fillStyle(innerCol, 0.65);
      g.fillCircle(pos.x + shakeX, pos.y + shakeY, radius * 0.45 * pulse);

      // Crisp dashed containment ring around rogue pockets
      if (pocket.rogue) {
        g.lineStyle(1.6, innerCol, 0.72);
        g.strokeCircle(pos.x + shakeX, pos.y + shakeY, radius * 1.25 * pulse);
      }
    }

    // 4. Magnetic Sifter containment beam & drained gas stream
    if (st.sifterActive && !st.paused && !st.activeConcept) {
      const sx = this.sifterRing.x;
      const sy = this.sifterRing.y;
      g.lineStyle(2, 0x2dd4bf, 0.55);
      g.strokeCircle(sx, sy, 48 + Math.sin(this.elapsed * 12) * 4);
      g.fillStyle(0x2dd4bf, 0.14);
      g.fillCircle(sx, sy, 48);
    }

    for (const sp of this.siftParticles) {
      const t = sp.life / sp.maxLife;
      g.fillStyle(0x5eead4, (1 - t) * 0.85);
      g.fillCircle(sp.x, sp.y, sp.size * (1 - t * 0.5));
    }
  }

  private lerpColor(c1: number, c2: number, t: number): number {
    const r1 = (c1 >> 16) & 0xff;
    const g1 = (c1 >> 8) & 0xff;
    const b1 = c1 & 0xff;
    const r2 = (c2 >> 16) & 0xff;
    const g2 = (c2 >> 8) & 0xff;
    const b2 = c2 & 0xff;
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    return (r << 16) | (g << 8) | b;
  }
}
