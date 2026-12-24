import Phaser from 'phaser';
import type { LabAudio } from '../audio';
import type { LabHUD } from '../hud';
import type { AGNSimulation } from '../simulation';
import type { HazardType } from '../types';

interface GasParticle {
  angle: number;
  radius: number;
  speed: number;
  size: number;
  hue: number; // 0 = gold, 1 = amber-white
  blownOut: number;
}

interface JetKnot {
  dist: number; // 0..1 along jet
  speed: number;
  size: number;
  side: 1 | -1;
}

interface ShockRing {
  radius: number;
  maxRadius: number;
  alpha: number;
  color: number;
  lineWidth: number;
}

interface GalaxyCloud {
  angle: number;
  distRatio: number;
  size: number;
  feedbackGlow: number;
}

interface BgStar {
  nx: number;
  ny: number;
  size: number;
  phase: number;
  tint: number;
}

export class AGNSimScene extends Phaser.Scene {
  private sim!: AGNSimulation;
  private audio!: LabAudio;
  private hud!: LabHUD;
  private onReadyCallback?: () => void;

  private bgSprite!: Phaser.GameObjects.Image;
  private diskMain!: Phaser.GameObjects.Image;
  private diskGlow!: Phaser.GameObjects.Image;
  private dustyTorus!: Phaser.GameObjects.Image;
  private blazarFlare!: Phaser.GameObjects.Image;
  private blazarFlareOuter!: Phaser.GameObjects.Image;

  private bgStarsGfx!: Phaser.GameObjects.Graphics;
  private recedingJetGfx!: Phaser.GameObjects.Graphics;
  private gasGfx!: Phaser.GameObjects.Graphics;
  private coreGfx!: Phaser.GameObjects.Graphics;
  private approachingJetGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;

  private centerX = 640;
  private centerY = 360;
  private unitScale = 1;
  private simTime = 0;

  private gasParticles: GasParticle[] = [];
  private jetKnots: JetKnot[] = [];
  private shockRings: ShockRing[] = [];
  private galaxyClouds: GalaxyCloud[] = [];
  private bgStars: BgStar[] = [];

  private draggingAngle = false;
  private lastDragY = 0;

  private unsubSimListeners: Array<() => void> = [];

  constructor() {
    super({ key: 'AGNSimScene' });
  }

  public bindSystems(sim: AGNSimulation, audio: LabAudio, hud: LabHUD, onReady: () => void): void {
    this.sim = sim;
    this.audio = audio;
    this.hud = hud;
    this.onReadyCallback = onReady;
  }

  public preload(): void {
    this.load.image('cosmic_bg', 'assets/backgrounds/cosmic_starfield.png');
    this.load.image('accretion_disk', 'assets/sprites/accretion_disk.png');
    this.load.image('dusty_torus', 'assets/sprites/dusty_torus.png');
    this.load.image('jet_flare', 'assets/sprites/jet_flare.png');
  }

  public create(): void {
    this.simTime = 0;
    this.draggingAngle = false;
    this.lastDragY = 0;
    this.shockRings = [];
    this.initParticles();

    // 1. Deep cosmic starfield backdrop
    this.bgSprite = this.add.image(0, 0, 'cosmic_bg').setOrigin(0.5).setDepth(0);

    // 2. Twinkling stars & host galaxy star-forming clouds
    this.bgStarsGfx = this.add.graphics().setDepth(1);

    // 3. Receding relativistic jet (behind accretion disk)
    this.recedingJetGfx = this.add.graphics().setDepth(2);

    // 4. Infalling golden gas streams & radiation blowout particles
    this.gasGfx = this.add.graphics().setDepth(3);

    // 5. Swirling Golden Accretion Disk (normal + additive inner plasma glow)
    this.diskMain = this.add.image(0, 0, 'accretion_disk').setOrigin(0.5).setDepth(4);
    this.diskGlow = this.add
      .image(0, 0, 'accretion_disk')
      .setOrigin(0.5)
      .setDepth(4.2)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.55);

    // 6. Event Horizon Shadow & Gravitational Lensing Photon Ring
    this.coreGfx = this.add.graphics().setDepth(5);

    // 7. Dusty Molecular Torus (fades in for Seyfert edge-on view)
    this.dustyTorus = this.add
      .image(0, 0, 'dusty_torus')
      .setOrigin(0.5)
      .setDepth(6)
      .setAlpha(0);

    // 8. Approaching Relativistic Jet + Twisted Magnetic Helix
    this.approachingJetGfx = this.add.graphics().setDepth(7);

    // 9. Blazing Violet Plasma Starburst Flare (nozzle & Blazar Doppler beam)
    this.blazarFlareOuter = this.add
      .image(0, 0, 'jet_flare')
      .setOrigin(0.5)
      .setDepth(7.4)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.35);
    this.blazarFlare = this.add
      .image(0, 0, 'jet_flare')
      .setOrigin(0.5)
      .setDepth(7.6)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.55);

    // 10. Shockwaves & Feedback Rings
    this.fxGfx = this.add.graphics().setDepth(8);

    // Layout & Resize listener
    this.handleResize(this.scale.gameSize);
    this.scale.on('resize', this.handleResize, this);

    // Canvas drag to smoothly tilt viewing angle
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.sim?.state.screen !== 'playing') return;
      this.draggingAngle = true;
      this.lastDragY = p.y;
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.draggingAngle || !p.isDown || this.sim?.state.screen !== 'playing') return;
      const dy = p.y - this.lastDragY;
      this.lastDragY = p.y;
      if (Math.abs(dy) > 0.5) {
        this.sim.nudgeViewingAngle(dy * 0.25);
      }
    });
    this.input.on('pointerup', () => {
      this.draggingAngle = false;
    });

    // Subscribe to simulation events
    this.bindSimulationEffects();

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      this.unsubSimListeners.forEach((fn) => fn());
      this.unsubSimListeners = [];
    });

    this.onReadyCallback?.();
  }

  private bindSimulationEffects(): void {
    this.unsubSimListeners.forEach((fn) => fn());
    this.unsubSimListeners = [];
    if (!this.sim) return;

    const onJetLaunch = (power: number) => {
      this.cameras.main.shake(420, 0.008 + power * 0.006);
      this.shockRings.push(
        { radius: 22 * this.unitScale, maxRadius: 340 * this.unitScale, alpha: 0.95, color: 0xc978ff, lineWidth: 5 },
        { radius: 14 * this.unitScale, maxRadius: 240 * this.unitScale, alpha: 0.85, color: 0xffffff, lineWidth: 3 },
        { radius: 30 * this.unitScale, maxRadius: 420 * this.unitScale, alpha: 0.65, color: 0xf8c662, lineWidth: 2 }
      );
    };

    const onFeedback = () => {
      this.cameras.main.shake(260, 0.005);
      for (const cloud of this.galaxyClouds) {
        cloud.feedbackGlow = 1.0;
      }
      this.shockRings.push({
        radius: 40 * this.unitScale,
        maxRadius: Math.max(this.scale.width, this.scale.height) * 0.68,
        alpha: 0.9,
        color: 0x5ce6ff,
        lineWidth: 4,
      });
    };

    const onHazard = (hazard: HazardType) => {
      this.cameras.main.shake(260, 0.007);
      const color = hazard === 'radiation_spike' ? 0xffaa44 : 0xd46bff;
      this.shockRings.push({
        radius: 30 * this.unitScale,
        maxRadius: 360 * this.unitScale,
        alpha: 0.9,
        color,
        lineWidth: 5,
      });
      if (hazard === 'radiation_spike') {
        for (const p of this.gasParticles) {
          p.blownOut = 1.0;
        }
      }
    };

    this.sim.on('jet_launch', onJetLaunch);
    this.sim.on('galaxy_feedback', onFeedback);
    this.sim.on('hazard_start', onHazard);

    this.unsubSimListeners.push(
      () => this.sim.off('jet_launch', onJetLaunch),
      () => this.sim.off('galaxy_feedback', onFeedback),
      () => this.sim.off('hazard_start', onHazard)
    );
  }

  private initParticles(): void {
    this.gasParticles = [];
    for (let i = 0; i < 54; i++) {
      this.gasParticles.push({
        angle: Math.random() * Math.PI * 2,
        radius: 0.35 + Math.random() * 1.15,
        speed: 0.55 + Math.random() * 1.1,
        size: 1.5 + Math.random() * 2.8,
        hue: Math.random(),
        blownOut: 0,
      });
    }

    this.jetKnots = [];
    for (let i = 0; i < 24; i++) {
      this.jetKnots.push({
        dist: Math.random(),
        speed: 0.55 + Math.random() * 0.65,
        size: 4 + Math.random() * 8,
        side: i % 2 === 0 ? 1 : -1,
      });
    }

    this.galaxyClouds = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + (i % 2) * 0.18;
      this.galaxyClouds.push({
        angle: a,
        distRatio: 0.36 + (i % 3) * 0.06,
        size: 18 + (i % 3) * 9,
        feedbackGlow: 0,
      });
    }

    this.bgStars = [];
    for (let i = 0; i < 65; i++) {
      this.bgStars.push({
        nx: Math.random(),
        ny: Math.random(),
        size: 0.8 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        tint: i % 5 === 0 ? 0xffe4a8 : i % 7 === 0 ? 0xd9b3ff : 0xffffff,
      });
    }
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    const w = Math.max(320, gameSize.width);
    const h = Math.max(240, gameSize.height);
    this.cameras.main.setViewport(0, 0, w, h);

    this.centerX = w * 0.5;
    // Slight downward offset on desktop so Calibration Wizard never touches disk; upward on short screens
    const yOffset = w < 680 ? h * 0.04 : h < 460 ? -h * 0.04 : h * 0.035;
    this.centerY = h * 0.5 + yOffset;
    this.unitScale = Math.min(w, h) / 720;

    if (this.bgSprite) {
      this.bgSprite.setPosition(w * 0.5, h * 0.5);
      const scaleX = w / this.bgSprite.width;
      const scaleY = h / this.bgSprite.height;
      this.bgSprite.setScale(Math.max(scaleX, scaleY) * 1.04);
    }
  }

  public update(_time: number, deltaMs: number): void {
    if (!this.sim) return;
    const dt = Math.min(0.05, deltaMs / 1000);
    this.sim.step(dt);
    this.simTime += this.sim.state.paused ? 0 : dt;

    // Update continuous audio rumble based on jet charge & active burst
    const s = this.sim.state;
    const rumbleLevel =
      s.screen === 'playing' && !s.paused
        ? s.jetActiveTimer > 0
          ? 0.95
          : (s.jetCharge / 100) * 0.45 + (s.luminosityPct > 100 ? 0.35 : 0)
        : 0;
    this.audio?.updateAmbientRumble(rumbleLevel, s.screen === 'playing' && !s.paused);

    // Sync HUD
    this.hud?.sync(s);

    // Render all visual layers
    this.renderScene(dt);
  }

  private renderScene(dt: number): void {
    const s = this.sim.state;
    const w = this.scale.width;
    const h = this.scale.height;
    const cx = this.centerX;
    const cy = this.centerY;
    const u = this.unitScale;

    // Viewing angle trigonometry: 0 deg = Blazar (face-on down jet), 90 deg = Seyfert (edge-on)
    const angleRad = Phaser.Math.DegToRad(s.viewingAngle);
    const sinA = Math.sin(angleRad); // 0 at Blazar, 1 at Seyfert
    const cosA = Math.cos(angleRad); // 1 at Blazar, 0 at Seyfert
    const blazarFactor = Math.pow(Math.max(0, 1 - s.viewingAngle / 28), 1.8);
    const seyfertFactor = Phaser.Math.Clamp((s.viewingAngle - 46) / 36, 0, 1);

    // Subtle cosmic background drift
    this.bgSprite.rotation = Math.sin(this.simTime * 0.04) * 0.025;

    // 1. Twinkling stars & Host Galaxy star-forming nebulae
    this.bgStarsGfx.clear();
    for (const star of this.bgStars) {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.simTime * 2.2 + star.phase));
      this.bgStarsGfx.fillStyle(star.tint, tw * 0.75);
      this.bgStarsGfx.fillCircle(star.nx * w, star.ny * h, star.size);
    }

    const galaxyRadBase = Math.min(w, h);
    for (const cloud of this.galaxyClouds) {
      cloud.angle += dt * 0.04;
      cloud.feedbackGlow = Math.max(0, cloud.feedbackGlow - dt * 0.25);
      const gx = cx + Math.cos(cloud.angle) * galaxyRadBase * cloud.distRatio * 1.15;
      const gy = cy + Math.sin(cloud.angle) * galaxyRadBase * cloud.distRatio * 0.78;
      const glow = 0.14 + cloud.feedbackGlow * 0.55;
      const col = cloud.feedbackGlow > 0.15 ? 0x5ce6ff : 0xf8c662;
      this.bgStarsGfx.fillStyle(col, glow * 0.35);
      this.bgStarsGfx.fillCircle(gx, gy, cloud.size * u * (1 + cloud.feedbackGlow * 0.5));
      this.bgStarsGfx.fillStyle(0xffffff, glow * 0.55);
      this.bgStarsGfx.fillCircle(gx, gy, cloud.size * u * 0.24);
      if (cloud.feedbackGlow > 0.05) {
        this.bgStarsGfx.lineStyle(2, 0x5ce6ff, cloud.feedbackGlow * 0.75);
        this.bgStarsGfx.strokeCircle(gx, gy, cloud.size * u * (1.2 + (1 - cloud.feedbackGlow) * 1.5));
      }
    }

    // Jet axis orientation: tilted slightly (-24 deg) for dramatic astrophysical composition
    const axisTilt = Phaser.Math.DegToRad(-24);
    const jetDirX = Math.sin(axisTilt);
    const jetDirY = -Math.cos(axisTilt);
    const perpX = -jetDirY;
    const perpY = jetDirX;

    // Jet projected length scales with sin(viewingAngle)
    const maxJetLen = Math.max(w, h) * 0.58 * (0.2 + 0.85 * sinA) * (0.45 + 0.75 * s.jetPower);
    const jetBaseWidth = (18 + s.jetPower * 22) * u * (1 + (1 - s.jetAlignment / 100) * 0.55);

    // Update traveling jet plasma knots
    for (const k of this.jetKnots) {
      if (!s.paused) {
        k.dist += dt * k.speed * (0.65 + s.jetPower * 1.45);
        if (k.dist > 1) k.dist -= 1;
      }
    }

    // 2. Receding Jet (side = -1, behind accretion disk)
    this.recedingJetGfx.clear();
    if (s.viewingAngle > 10) {
      const recedeAlpha = Phaser.Math.Clamp((s.viewingAngle - 10) / 30, 0, 1) * (0.35 + 0.65 * s.jetPower);
      this.drawJetBeam(
        this.recedingJetGfx,
        cx,
        cy,
        -jetDirX,
        -jetDirY,
        perpX,
        perpY,
        maxJetLen * 0.92,
        jetBaseWidth * 0.9,
        recedeAlpha * 0.85,
        -1
      );
    }

    // 3. Infalling Golden Gas Streams & Radiation Blowout Particles
    this.gasGfx.clear();
    const diskRx = (175 + s.diskMass * 0.65) * u;
    const diskRy = diskRx * Math.max(0.18, cosA);
    const inflowSpeed = 0.4 + (s.gasInflow / 100) * 1.8;

    for (const p of this.gasParticles) {
      if (!s.paused) {
        p.angle += dt * p.speed * inflowSpeed * (1.2 / Math.max(0.35, p.radius));
        if (s.hazard === 'radiation_spike' || p.blownOut > 0.05) {
          p.radius += dt * (1.1 + p.blownOut * 1.4);
          p.blownOut = Math.max(0, p.blownOut - dt * 0.6);
          if (p.radius > 2.2) {
            p.radius = 0.42 + Math.random() * 0.35;
          }
        } else {
          p.radius -= dt * (0.14 + (s.gasInflow / 100) * 0.28);
          if (p.radius < 0.28) {
            p.radius = 1.15 + Math.random() * 0.55;
          }
        }
      }

      const px = cx + Math.cos(p.angle) * diskRx * p.radius;
      const py = cy + Math.sin(p.angle) * diskRy * p.radius;
      const alpha = Phaser.Math.Clamp(1.3 - p.radius * 0.65, 0.12, 0.9) * (0.35 + s.gasInflow / 130);
      const col = s.hazard === 'radiation_spike' ? 0xfff3b8 : p.hue > 0.45 ? 0xf8c662 : 0xff9b3d;
      this.gasGfx.fillStyle(col, alpha);
      this.gasGfx.fillCircle(px, py, p.size * u);
    }

    // 4. Swirling Golden Accretion Disk Sprites
    const baseDiskScale = (0.72 + (s.diskMass / 100) * 0.32) * u;
    const diskScaleY = Math.max(0.16, cosA) * baseDiskScale;
    const spinRate = 0.45 + (s.luminosityPct / 100) * 1.55;
    const diskRot = this.simTime * spinRate;

    this.diskMain.setPosition(cx, cy);
    this.diskMain.setScale(baseDiskScale, diskScaleY);
    this.diskMain.setRotation(diskRot * 0.35);
    this.diskMain.setAlpha(0.72 + Math.min(0.28, s.luminosityPct / 340));

    this.diskGlow.setPosition(cx, cy);
    this.diskGlow.setScale(baseDiskScale * (1.02 + Math.sin(this.simTime * 5) * 0.025), diskScaleY * 1.04);
    this.diskGlow.setRotation(-diskRot * 0.22);
    const glowAlpha = Phaser.Math.Clamp(0.22 + (s.luminosityPct / 110) * 0.65, 0.15, 0.95);
    this.diskGlow.setAlpha(glowAlpha);
    if (s.luminosityPct > 100) {
      this.diskGlow.setTint(0xfff0c2);
    } else {
      this.diskGlow.clearTint();
    }

    // 5. Event Horizon Shadow + Gravitational Lensing Photon Ring
    this.coreGfx.clear();
    const bhRadius = 34 * u * (1 - seyfertFactor * 0.2);

    // Subtle golden gravitational lensing upper/lower halo around event horizon
    const lensAlpha = (0.45 + Math.min(0.5, s.luminosityPct / 180)) * (1 - seyfertFactor * 0.55);
    this.coreGfx.lineStyle(5 * u, 0xf8c662, lensAlpha * 0.55);
    this.coreGfx.strokeCircle(cx, cy, bhRadius * 1.24);
    this.coreGfx.lineStyle(2.2 * u, 0xfff7d6, lensAlpha * 0.92);
    this.coreGfx.strokeCircle(cx, cy, bhRadius * 1.07);

    // Pitch-black event horizon shadow
    this.coreGfx.fillStyle(0x030208, 1);
    this.coreGfx.fillCircle(cx, cy, bhRadius);

    // 6. Dusty Molecular Torus (Seyfert Edge-On Obscuration)
    this.dustyTorus.setPosition(cx, cy + 6 * u);
    this.dustyTorus.setScale(baseDiskScale * 1.18, baseDiskScale * (0.68 + seyfertFactor * 0.36));
    this.dustyTorus.setAlpha(seyfertFactor * 0.96);

    // 7. Approaching Relativistic Jet + Twisted Magnetic Helix (side = +1, in front of disk)
    this.approachingJetGfx.clear();
    const approachAlpha = Phaser.Math.Clamp(0.45 + s.jetPower * 0.65, 0.25, 1.0);
    if (s.viewingAngle > 8) {
      this.drawJetBeam(
        this.approachingJetGfx,
        cx,
        cy,
        jetDirX,
        jetDirY,
        perpX,
        perpY,
        maxJetLen,
        jetBaseWidth,
        approachAlpha,
        1
      );
    }

    // 8. Blazing Violet Plasma Core Flare (scales dramatically in Blazar head-on view!)
    const blazarFlicker = 1 + Math.sin(this.simTime * 19) * 0.08 * blazarFactor + Math.cos(this.simTime * 31) * 0.05 * blazarFactor;
    const burstScale = s.jetActiveTimer > 0 ? 1.38 : 1.0;
    const flareScale = (0.28 + s.jetPower * 0.34 + blazarFactor * 0.85) * u * blazarFlicker * burstScale;
    const flareAlpha = Phaser.Math.Clamp(
      (0.25 + s.jetPower * 0.45 + blazarFactor * 0.65) * (1 - seyfertFactor * 0.68),
      0.08,
      1
    );

    this.blazarFlare.setPosition(cx, cy);
    this.blazarFlare.setScale(flareScale);
    this.blazarFlare.setRotation(this.simTime * (0.4 + blazarFactor * 0.9));
    this.blazarFlare.setAlpha(flareAlpha);

    this.blazarFlareOuter.setPosition(cx, cy);
    this.blazarFlareOuter.setScale(flareScale * 1.55);
    this.blazarFlareOuter.setRotation(-this.simTime * 0.28);
    this.blazarFlareOuter.setAlpha(flareAlpha * (0.42 + blazarFactor * 0.4));

    // In Blazar view, emit pulsing relativistic Doppler rings straight toward camera
    if (blazarFactor > 0.4 && s.jetPower > 0.35 && Math.random() < dt * (2.5 + s.jetPower * 4)) {
      this.shockRings.push({
        radius: 18 * u,
        maxRadius: 260 * u * (0.7 + s.jetPower * 0.6),
        alpha: 0.65 * blazarFactor,
        color: 0xc978ff,
        lineWidth: 2.5,
      });
    }

    // 9. Update & Draw Shockwave Rings
    this.fxGfx.clear();
    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      const ring = this.shockRings[i];
      if (!s.paused) {
        ring.radius += dt * (260 * u);
        ring.alpha = Math.max(0, ring.alpha * (1 - dt * 1.45));
      }
      if (ring.radius >= ring.maxRadius || ring.alpha <= 0.02) {
        this.shockRings.splice(i, 1);
        continue;
      }
      this.fxGfx.lineStyle(ring.lineWidth, ring.color, ring.alpha);
      this.fxGfx.strokeCircle(cx, cy, ring.radius);
    }
  }

  private drawJetBeam(
    gfx: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    dirX: number,
    dirY: number,
    perpX: number,
    perpY: number,
    length: number,
    baseWidth: number,
    alpha: number,
    side: 1 | -1
  ): void {
    const s = this.sim.state;
    const segments = 16;
    const wobbleAmp = (s.shearWobble * 34 + (s.hazard === 'magnetic_shear' ? 24 : 0)) * this.unitScale;
    const twistFreq = 0.03 + (s.magneticTwist / 100) * 0.07;

    // Draw outer blazing violet sheath & inner incandescent white-lavender core
    const layers = [
      { widthMult: 1.65, color: 0x7b2cff, alphaMult: 0.24 },
      { widthMult: 0.95, color: 0xb666ff, alphaMult: 0.56 },
      { widthMult: 0.36, color: 0xf7e6ff, alphaMult: 0.92 },
    ];

    for (const layer of layers) {
      let prevX = cx;
      let prevY = cy;
      for (let i = 1; i <= segments; i++) {
        const t = i / segments;
        const dist = t * length;
        const shearOffset = Math.sin(t * 7.5 - this.simTime * 9 * side) * wobbleAmp * t;
        const nx = cx + dirX * dist + perpX * shearOffset;
        const ny = cy + dirY * dist + perpY * shearOffset;

        const width = baseWidth * layer.widthMult * (0.42 + t * 0.95);
        const segAlpha = alpha * layer.alphaMult * (1 - t * 0.72);
        gfx.lineStyle(width, layer.color, segAlpha);
        gfx.beginPath();
        gfx.moveTo(prevX, prevY);
        gfx.lineTo(nx, ny);
        gfx.strokePath();

        prevX = nx;
        prevY = ny;
      }
    }

    // Draw twisted helical magnetic field lines wrapping the jet
    const helixWidth = baseWidth * (0.95 + (1 - s.jetAlignment / 100) * 0.8);
    const helixColor = s.hazard === 'magnetic_shear' ? 0xff6be6 : 0xd49eff;
    for (let strand = 0; strand < 2; strand++) {
      const phaseOffset = strand * Math.PI;
      gfx.lineStyle(1.8 * this.unitScale, helixColor, alpha * 0.55);
      gfx.beginPath();
      for (let i = 0; i <= 52; i++) {
        const t = i / 52;
        const dist = t * length * 0.92;
        const shearOffset = Math.sin(t * 7.5 - this.simTime * 9 * side) * wobbleAmp * t;
        const helixOffset = Math.sin(dist * twistFreq - this.simTime * 7.5 + phaseOffset) * helixWidth * (0.45 + t * 0.85);
        const px = cx + dirX * dist + perpX * (shearOffset + helixOffset);
        const py = cy + dirY * dist + perpY * (shearOffset + helixOffset);
        if (i === 0) gfx.moveTo(px, py);
        else gfx.lineTo(px, py);
      }
      gfx.strokePath();
    }

    // Draw traveling relativistic synchrotron plasma knots
    for (const k of this.jetKnots) {
      if (k.side !== side) continue;
      const t = k.dist;
      const dist = t * length;
      const shearOffset = Math.sin(t * 7.5 - this.simTime * 9 * side) * wobbleAmp * t;
      const kx = cx + dirX * dist + perpX * shearOffset;
      const ky = cy + dirY * dist + perpY * shearOffset;
      const kAlpha = alpha * (1 - t * 0.85);
      gfx.fillStyle(0xffffff, kAlpha * 0.9);
      gfx.fillCircle(kx, ky, k.size * this.unitScale * (0.5 + s.jetPower * 0.45));
      gfx.fillStyle(0xc87dff, kAlpha * 0.45);
      gfx.fillCircle(kx, ky, k.size * this.unitScale * 1.45);
    }
  }
}
