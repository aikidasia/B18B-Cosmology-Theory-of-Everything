import Phaser from 'phaser';
import { playSfx } from '../audio';
import {
  getRemnantForMass,
  getStarVisualProfile,
  MAX_MASS,
  MIN_MASS,
  REMNANTS,
} from '../data/astrophysics';
import { gameEvents } from '../events';
import type { GameMode, RemnantId } from '../types';

interface StarParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
  drag: number;
  inward?: boolean;
  targetX?: number;
  targetY?: number;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: number;
  lineWidth: number;
  inward: boolean;
}

interface BgStar {
  nx: number;
  ny: number;
  size: number;
  phase: number;
  speed: number;
  alpha: number;
}

type SimPhase = 'idle' | 'charging' | 'burst' | 'settled';

export class ObservatoryScene extends Phaser.Scene {
  private bgImage!: Phaser.GameObjects.Image;
  private pedestalSprite!: Phaser.GameObjects.Image;
  private bgStarGfx!: Phaser.GameObjects.Graphics;
  private scaleGfx!: Phaser.GameObjects.Graphics;
  private starGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private flashRect!: Phaser.GameObjects.Rectangle;

  private remnantSprite!: Phaser.GameObjects.Image;
  private leftMassText!: Phaser.GameObjects.Text;
  private rightLabelText!: Phaser.GameObjects.Text;
  private statusPillGfx!: Phaser.GameObjects.Graphics;
  private statusText!: Phaser.GameObjects.Text;
  private zeroRemnantText!: Phaser.GameObjects.Text;

  private bgStars: BgStar[] = [];
  private particles: StarParticle[] = [];
  private rings: ShockwaveRing[] = [];

  // Layout coordinates
  private cx = 640;
  private pivotY = 310;
  private beamHalfLen = 190;
  private chainLen = 108;
  private scaleFactor = 0.72;
  private leftPanX = 450;
  private leftPanY = 418;
  private rightPanX = 830;
  private rightPanY = 418;

  // Physics & simulation state
  private mass = 12;
  private mode: GameMode = 'mission';
  private budgetRemaining = 30;
  private budgetTotal = 30;
  private tiltAngle = 0;
  private tiltVel = 0;
  private elapsed = 0;

  private simPhase: SimPhase = 'idle';
  private simTimer = 0;
  private activeSimMass = 12;
  private activeRemnantId: RemnantId = 'neutron_star';
  private peakEmitted = false;
  private completeEmitted = false;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private flashAlpha = 0;
  private flashColor = 0xffffff;
  private remnantSpin = 0;
  private pairFlashTimer = 0;

  // Bound event listeners for clean shutdown
  private onMassChangeBound?: (m: number) => void;
  private onIgniteBound?: () => void;
  private onModeChangeBound?: (mode: GameMode) => void;
  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super('ObservatoryScene');
  }

  preload(): void {
    this.load.image('bg_cosmic', 'assets/backgrounds/cosmic_observatory.png');
    this.load.image('scale_pedestal', 'assets/sprites/scale_pedestal.png');
    this.load.image('remnant_white_dwarf', 'assets/sprites/remnant_white_dwarf.png');
    this.load.image('remnant_neutron_star', 'assets/sprites/remnant_neutron_star.png');
    this.load.image('remnant_black_hole', 'assets/sprites/remnant_black_hole.png');
    this.load.image('remnant_pair_instability', 'assets/sprites/remnant_pair_instability.png');
    this.load.image('remnant_direct_collapse', 'assets/sprites/remnant_direct_collapse.png');
  }

  create(): void {
    // Reset singleton state on restart
    this.particles = [];
    this.rings = [];
    this.mass = 12;
    this.simPhase = 'idle';
    this.simTimer = 0;
    this.tiltAngle = 0;
    this.tiltVel = 0;
    this.elapsed = 0;
    this.shakeTimer = 0;
    this.flashAlpha = 0;

    // 1. Background nebula
    this.bgImage = this.add.image(0, 0, 'bg_cosmic').setOrigin(0.5).setDepth(0);

    // 2. Twinkling procedural starfield
    this.bgStars = [];
    for (let i = 0; i < 65; i++) {
      this.bgStars.push({
        nx: Math.random(),
        ny: Math.random(),
        size: 0.8 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 2.2,
        alpha: 0.25 + Math.random() * 0.55,
      });
    }
    this.bgStarGfx = this.add.graphics().setDepth(1);

    // 3. Pedestal & Fulcrum sprite
    this.pedestalSprite = this.add.image(0, 0, 'scale_pedestal').setOrigin(0.5, 0.5).setDepth(3);

    // 4. Dynamic Balance Beam, Chains & Pans
    this.scaleGfx = this.add.graphics().setDepth(4);

    // 5. Primordial Star & Counterweight visuals
    this.starGfx = this.add.graphics().setDepth(5);

    // 6. Remnant sprite (shown after detonation when leavesRemnant is true)
    this.remnantSprite = this.add
      .image(0, 0, 'remnant_white_dwarf')
      .setOrigin(0.5)
      .setDepth(6)
      .setVisible(false);

    // 7. Shockwave rings & explosion particles
    this.fxGfx = this.add.graphics().setDepth(8);

    // 8. Canvas labels (crisp Space Mono / Chakra Petch)
    this.leftMassText = this.add
      .text(0, 0, '12.0 M☉', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#e0f2fe',
        stroke: '#060c1f',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0)
      .setDepth(7);

    this.rightLabelText = this.add
      .text(0, 0, 'GRAVITY PULL', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#93c5fd',
        stroke: '#060c1f',
        strokeThickness: 4,
        align: 'center',
      })
      .setOrigin(0.5, 0)
      .setDepth(7);

    this.statusPillGfx = this.add.graphics().setDepth(9);
    this.statusText = this.add
      .text(0, 0, '', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fef3c7',
        stroke: '#050914',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(10);

    this.zeroRemnantText = this.add
      .text(0, 0, 'ZERO REMNANT\n100% OBLITERATED', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fde68a',
        stroke: '#090d1f',
        strokeThickness: 5,
        align: 'center',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(10)
      .setVisible(false);

    // 9. Screen flash overlay for Pair-Instability burst
    this.flashRect = this.add
      .rectangle(0, 0, 1280, 720, 0xffffff, 0)
      .setOrigin(0, 0)
      .setDepth(12);

    // Layout once initially & listen to resize
    this.layout(this.scale.width, this.scale.height);

    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      if (!this.scene || !this.scene.isActive()) return;
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);

    // Event bindings
    this.onMassChangeBound = (newMass: number) => {
      this.setMass(newMass);
    };
    this.onIgniteBound = () => {
      this.triggerIgnition();
    };
    this.onModeChangeBound = (mode: GameMode) => {
      this.mode = mode;
    };

    gameEvents.on('ui:mass-change', this.onMassChangeBound);
    gameEvents.on('ui:ignite', this.onIgniteBound);
    gameEvents.on('ui:mode-change', this.onModeChangeBound);

    this.events.once('shutdown', () => {
      if (this.onResizeBound) this.scale.off('resize', this.onResizeBound);
      if (this.onMassChangeBound) gameEvents.off('ui:mass-change', this.onMassChangeBound);
      if (this.onIgniteBound) gameEvents.off('ui:ignite', this.onIgniteBound);
      if (this.onModeChangeBound) gameEvents.off('ui:mode-change', this.onModeChangeBound);
    });
  }

  public setBudgetContext(remaining: number, total: number, mode: GameMode): void {
    this.budgetRemaining = remaining;
    this.budgetTotal = total;
    this.mode = mode;
  }

  public setMass(newMass: number): void {
    this.mass = Math.max(MIN_MASS, Math.min(MAX_MASS, Math.round(newMass * 10) / 10));
    if (this.simPhase === 'settled') {
      // Returning to live star preview when player adjusts mass
      this.simPhase = 'idle';
      this.remnantSprite.setVisible(false);
      this.zeroRemnantText.setVisible(false);
    }
  }

  public getMass(): number {
    return this.mass;
  }

  public getTiltAngle(): number {
    return this.tiltAngle;
  }

  public isSimulating(): boolean {
    return this.simPhase === 'charging' || this.simPhase === 'burst';
  }

  public resetToIdle(): void {
    this.simPhase = 'idle';
    this.simTimer = 0;
    this.remnantSprite.setVisible(false);
    this.zeroRemnantText.setVisible(false);
    this.particles = [];
    this.rings = [];
  }

  public triggerIgnition(): void {
    if (this.simPhase === 'charging' || this.simPhase === 'burst') return;
    this.activeSimMass = this.mass;
    const remnant = getRemnantForMass(this.activeSimMass);
    this.activeRemnantId = remnant.id;
    this.simPhase = 'charging';
    this.simTimer = 0;
    this.peakEmitted = false;
    this.completeEmitted = false;
    this.remnantSprite.setVisible(false);
    this.zeroRemnantText.setVisible(false);

    playSfx('sfx_ignite', { volume: 0.7 });
    gameEvents.emit('sim:started', this.activeSimMass, this.activeRemnantId);
  }

  private layout(w: number, h: number): void {
    const safeW = Math.max(320, w);
    const safeH = Math.max(320, h);
    const isPortrait = safeH > safeW * 1.05;
    const isCompactH = safeH < 520;

    // Cover background proportionally
    const bgScale = Math.max(safeW / 2048, safeH / 1024);
    this.bgImage.setPosition(safeW * 0.5, safeH * 0.5).setScale(bgScale);
    this.flashRect.setSize(safeW, safeH);

    // Reserve top HUD & bottom console space cleanly
    const topReserve = isCompactH ? 92 : isPortrait ? 168 : 138;
    const bottomReserve = isCompactH ? 112 : isPortrait ? 196 : 158;
    const availH = Math.max(160, safeH - topReserve - bottomReserve);
    const playCenterY = topReserve + availH * 0.52;

    this.cx = safeW * 0.5;
    // Scale pedestal to fit comfortably in availH and safeW
    const maxScaleByH = availH / 410;
    const maxScaleByW = safeW / (isPortrait ? 520 : 680);
    this.scaleFactor = Phaser.Math.Clamp(Math.min(maxScaleByH, maxScaleByW), 0.38, 0.92);

    const pedY = playCenterY + 38 * this.scaleFactor;
    this.pedestalSprite.setPosition(this.cx, pedY).setScale(this.scaleFactor);

    // Fulcrum pivot gear sits 71px above center in 512px source image
    this.pivotY = pedY - 71 * this.scaleFactor;
    this.beamHalfLen = Math.min(safeW * 0.34, 240 * this.scaleFactor);
    this.chainLen = 112 * this.scaleFactor;

    const fontSizeMain = isCompactH ? '12px' : '14px';
    this.leftMassText.setFontSize(fontSizeMain);
    this.rightLabelText.setFontSize(isCompactH ? '11px' : '12px');
    this.statusText.setFontSize(isCompactH ? '12px' : '14px');
    this.zeroRemnantText.setFontSize(isCompactH ? '12px' : '14px');
  }

  public stepSim(dt: number): void {
    const safeDt = Math.min(Math.max(dt, 0), 0.05);
    this.elapsed += safeDt;
    this.remnantSpin += safeDt;

    // 1. Update Balance Scale spring physics
    const targetTilt = this.computeTargetTilt();
    const stiffness = 28;
    const damping = 7.2;
    const accel = (targetTilt - this.tiltAngle) * stiffness - this.tiltVel * damping;
    this.tiltVel += accel * safeDt;
    this.tiltAngle += this.tiltVel * safeDt;

    // Add live tremor in Pair-Instability zone or during charging
    const profile = getStarVisualProfile(this.mass);
    let tremor = 0;
    if (this.simPhase === 'charging') {
      tremor = Math.sin(this.elapsed * 55) * 0.035 * (this.simTimer / 0.65);
    } else if (this.simPhase === 'idle' && profile.instability > 0.7) {
      tremor = Math.sin(this.elapsed * 26) * 0.012;
    }

    const displayAngle = this.tiltAngle + tremor;
    const cosA = Math.cos(displayAngle);
    const sinA = Math.sin(displayAngle);

    // Left and right beam tip positions
    const leftTipX = this.cx - this.beamHalfLen * cosA;
    const leftTipY = this.pivotY - this.beamHalfLen * sinA;
    const rightTipX = this.cx + this.beamHalfLen * cosA;
    const rightTipY = this.pivotY + this.beamHalfLen * sinA;

    this.leftPanX = leftTipX;
    this.leftPanY = leftTipY + this.chainLen;
    this.rightPanX = rightTipX;
    this.rightPanY = rightTipY + this.chainLen;

    // 2. Update Ignition Simulation State Machine
    this.updateSimState(safeDt);

    // 3. Ambient electron-positron sparks in Pair-Instability idle preview
    if (this.simPhase === 'idle' && this.mass >= 140 && this.mass <= 250) {
      this.pairFlashTimer -= safeDt;
      if (this.pairFlashTimer <= 0) {
        this.pairFlashTimer = 0.14;
        const a = Math.random() * Math.PI * 2;
        const r = (10 + Math.random() * 20) * this.scaleFactor;
        const sx = this.leftPanX + Math.cos(a) * r;
        const sy = this.leftPanY - 38 * this.scaleFactor + Math.sin(a) * r;
        this.particles.push({
          x: sx,
          y: sy,
          vx: Math.cos(a) * 35,
          vy: Math.sin(a) * 35,
          life: 0.35,
          maxLife: 0.35,
          size: 2.5,
          color: Math.random() > 0.5 ? 0xfbbf24 : 0x38bdf8,
          drag: 0.94,
        });
      }
    }

    // 4. Update particles & shockwave rings
    this.updateParticles(safeDt);
    this.updateRings(safeDt);

    // 5. Update camera shake & flash
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - safeDt);
      const decay = this.shakeTimer / 0.5;
      const sx = (Math.random() - 0.5) * 2 * this.shakeIntensity * decay;
      const sy = (Math.random() - 0.5) * 2 * this.shakeIntensity * decay;
      this.cameras.main.setScroll(sx, sy);
    } else {
      this.cameras.main.setScroll(0, 0);
    }

    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - safeDt * 1.9);
      this.flashRect.setFillStyle(this.flashColor, this.flashAlpha);
    }

    // 6. Redraw graphics layers
    this.drawBgStars();
    this.drawScale(leftTipX, leftTipY, rightTipX, rightTipY, displayAngle);
    this.drawStarAndWeights();
    this.drawFx();
    this.updateLabelsAndRemnant();
  }

  private computeTargetTilt(): number {
    if (this.simPhase === 'settled') {
      const rem = REMNANTS[this.activeRemnantId];
      if (!rem.leavesRemnant) {
        // Pair-Instability: ZERO remnant left behind! Left pan springs UP!
        return 0.24;
      }
      if (this.activeRemnantId === 'white_dwarf') return 0.04;
      if (this.activeRemnantId === 'neutron_star') return -0.06;
      if (this.activeRemnantId === 'black_hole') return -0.18;
      return -0.27;
    }
    const norm = (this.mass - MIN_MASS) / (MAX_MASS - MIN_MASS);
    // Low mass (8-10): slight positive tilt; high mass (250-300): heavy downward tilt on left pan
    // Remember: negative displayAngle moves leftTip DOWN? Let's check:
    // leftTipY = pivotY - beamHalfLen * sin(angle).
    // So if angle < 0, sin(angle) < 0, -sin(angle) > 0 => leftTipY moves DOWN (heavier left pan!).
    return 0.07 - norm * 0.34;
  }

  private updateSimState(dt: number): void {
    const starX = this.leftPanX;
    const starY = this.leftPanY - 40 * this.scaleFactor;

    if (this.simPhase === 'charging') {
      this.simTimer += dt;
      // Spawn inward charge particles
      if (Math.random() < 0.75) {
        const ang = Math.random() * Math.PI * 2;
        const dist = (65 + Math.random() * 55) * this.scaleFactor;
        const rem = REMNANTS[this.activeRemnantId];
        this.particles.push({
          x: starX + Math.cos(ang) * dist,
          y: starY + Math.sin(ang) * dist,
          vx: -Math.cos(ang) * 140 * this.scaleFactor,
          vy: -Math.sin(ang) * 140 * this.scaleFactor,
          life: 0.42,
          maxLife: 0.42,
          size: 2.8,
          color: Math.random() > 0.4 ? rem.colorInt : 0xffffff,
          drag: 0.98,
          inward: true,
          targetX: starX,
          targetY: starY,
        });
      }

      if (this.simTimer >= 0.65) {
        this.simPhase = 'burst';
        this.simTimer = 0;
        this.spawnDetonationVfx(starX, starY, this.activeRemnantId);
        if (!this.peakEmitted) {
          this.peakEmitted = true;
          gameEvents.emit('sim:peak', this.activeSimMass, this.activeRemnantId);
        }
      }
    } else if (this.simPhase === 'burst') {
      this.simTimer += dt;
      if (this.simTimer >= 1.35) {
        this.simPhase = 'settled';
        this.simTimer = 0;
        const rem = REMNANTS[this.activeRemnantId];
        if (rem.leavesRemnant) {
          this.remnantSprite.setTexture(rem.spriteKey).setVisible(true).setAlpha(1);
          this.zeroRemnantText.setVisible(false);
        } else {
          this.remnantSprite.setVisible(false);
          this.zeroRemnantText.setVisible(true);
        }
        if (!this.completeEmitted) {
          this.completeEmitted = true;
          gameEvents.emit('sim:complete', this.activeSimMass, this.activeRemnantId);
        }
      }
    }
  }

  private spawnDetonationVfx(x: number, y: number, remnantId: RemnantId): void {
    const rem = REMNANTS[remnantId];
    playSfx(rem.sfxKey, { volume: 0.85 });

    if (remnantId === 'white_dwarf') {
      this.rings.push({
        x, y, radius: 12, maxRadius: 155 * this.scaleFactor, life: 1.25, maxLife: 1.25,
        color: 0x7ef9ff, lineWidth: 4, inward: false,
      });
      this.rings.push({
        x, y, radius: 8, maxRadius: 120 * this.scaleFactor, life: 1.1, maxLife: 1.1,
        color: 0xc4b5fd, lineWidth: 2.5, inward: false,
      });
      this.spawnRadialParticles(x, y, 42, [0x7ef9ff, 0xc4b5fd, 0xffffff], 140, 1.15);
      this.flashColor = 0x7ef9ff;
      this.flashAlpha = 0.22;
      this.shakeTimer = 0.2;
      this.shakeIntensity = 3;
    } else if (remnantId === 'neutron_star') {
      this.rings.push({
        x, y, radius: 14, maxRadius: 230 * this.scaleFactor, life: 1.1, maxLife: 1.1,
        color: 0x38bdf8, lineWidth: 6, inward: false,
      });
      this.rings.push({
        x, y, radius: 10, maxRadius: 175 * this.scaleFactor, life: 0.9, maxLife: 0.9,
        color: 0x22d3ee, lineWidth: 3.5, inward: false,
      });
      this.spawnRadialParticles(x, y, 65, [0x38bdf8, 0x22d3ee, 0xe0f2fe], 240, 1.05);
      this.flashColor = 0x38bdf8;
      this.flashAlpha = 0.35;
      this.shakeTimer = 0.35;
      this.shakeIntensity = 7;
    } else if (remnantId === 'black_hole') {
      // Inward collapse ring + outward purple gravitational wave
      this.rings.push({
        x, y, radius: 180 * this.scaleFactor, maxRadius: 12, life: 0.7, maxLife: 0.7,
        color: 0x818cf8, lineWidth: 5, inward: true,
      });
      this.rings.push({
        x, y, radius: 15, maxRadius: 240 * this.scaleFactor, life: 1.25, maxLife: 1.25,
        color: 0xa855f7, lineWidth: 4.5, inward: false,
      });
      this.spawnRadialParticles(x, y, 58, [0x818cf8, 0xa855f7, 0xc084fc], 210, 1.1);
      this.flashColor = 0x6366f1;
      this.flashAlpha = 0.32;
      this.shakeTimer = 0.42;
      this.shakeIntensity = 9;
    } else if (remnantId === 'pair_instability') {
      // THE CENTERPIECE: Massive golden/orange/white complete obliteration!
      this.rings.push({
        x, y, radius: 18, maxRadius: 360 * this.scaleFactor, life: 1.35, maxLife: 1.35,
        color: 0xffffff, lineWidth: 8, inward: false,
      });
      this.rings.push({
        x, y, radius: 14, maxRadius: 300 * this.scaleFactor, life: 1.2, maxLife: 1.2,
        color: 0xfbbf24, lineWidth: 6, inward: false,
      });
      this.rings.push({
        x, y, radius: 10, maxRadius: 230 * this.scaleFactor, life: 1.05, maxLife: 1.05,
        color: 0xf97316, lineWidth: 5, inward: false,
      });
      this.spawnRadialParticles(
        x,
        y,
        105,
        [0xffffff, 0xfef08a, 0xfbbf24, 0xf97316, 0xfef3c7],
        340,
        1.35
      );
      this.flashColor = 0xfef3c7;
      this.flashAlpha = 0.72;
      this.shakeTimer = 0.55;
      this.shakeIntensity = 15;
      // Kick the left pan upward violently as 100% of mass vanishes!
      this.tiltVel = 2.4;
    } else {
      // Direct-Collapse Black Hole: colossal inward crimson/magenta implosion
      this.rings.push({
        x, y, radius: 220 * this.scaleFactor, maxRadius: 10, life: 0.65, maxLife: 0.65,
        color: 0xf43f5e, lineWidth: 7, inward: true,
      });
      this.rings.push({
        x, y, radius: 150 * this.scaleFactor, maxRadius: 8, life: 0.85, maxLife: 0.85,
        color: 0xd946ef, lineWidth: 4.5, inward: true,
      });
      this.rings.push({
        x, y, radius: 20, maxRadius: 210 * this.scaleFactor, life: 1.15, maxLife: 1.15,
        color: 0xbe123c, lineWidth: 4, inward: false,
      });
      this.spawnRadialParticles(x, y, 65, [0xf43f5e, 0xd946ef, 0xfda4af], 190, 1.1);
      this.flashColor = 0xf43f5e;
      this.flashAlpha = 0.38;
      this.shakeTimer = 0.48;
      this.shakeIntensity = 11;
      this.tiltVel = -1.6;
    }
  }

  private spawnRadialParticles(
    x: number,
    y: number,
    count: number,
    palette: number[],
    maxSpeed: number,
    maxLife: number
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = (0.28 + Math.random() * 0.72) * maxSpeed * this.scaleFactor;
      const life = maxLife * (0.55 + Math.random() * 0.45);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life,
        maxLife: life,
        size: (2.2 + Math.random() * 4.2) * this.scaleFactor,
        color: palette[i % palette.length],
        drag: 0.96,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
    }
  }

  private updateRings(dt: number): void {
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
      }
    }
  }

  private drawBgStars(): void {
    const g = this.bgStarGfx;
    g.clear();
    const w = this.scale.width;
    const h = this.scale.height;
    for (const s of this.bgStars) {
      const tw = 0.55 + 0.45 * Math.sin(this.elapsed * s.speed + s.phase);
      g.fillStyle(0xe0f2fe, s.alpha * tw);
      g.fillCircle(s.nx * w, s.ny * h, s.size);
    }
  }

  private drawScale(
    leftTipX: number,
    leftTipY: number,
    rightTipX: number,
    rightTipY: number,
    angle: number
  ): void {
    const g = this.scaleGfx;
    g.clear();
    const sf = this.scaleFactor;

    // 1. Equilibrium holographic arc behind fulcrum
    const arcR = 66 * sf;
    g.lineStyle(2, 0x38bdf8, 0.25);
    g.beginPath();
    g.arc(this.cx, this.pivotY, arcR, -Math.PI * 0.82, -Math.PI * 0.18, false);
    g.strokePath();

    // Pointer needle showing tilt on arc
    const needleAng = -Math.PI * 0.5 + angle * 1.4;
    g.lineStyle(3, 0xfbbf24, 0.9);
    g.beginPath();
    g.moveTo(this.cx, this.pivotY);
    g.lineTo(this.cx + Math.cos(needleAng) * (arcR - 6 * sf), this.pivotY + Math.sin(needleAng) * (arcR - 6 * sf));
    g.strokePath();

    // 2. Main Balance Beam (metallic dark titanium body + brass trim + glowing cyan center conduit)
    g.lineStyle(14 * sf, 0x1e293b, 1);
    g.beginPath();
    g.moveTo(leftTipX, leftTipY);
    g.lineTo(rightTipX, rightTipY);
    g.strokePath();

    g.lineStyle(10 * sf, 0xb48a46, 0.92);
    g.beginPath();
    g.moveTo(leftTipX, leftTipY);
    g.lineTo(rightTipX, rightTipY);
    g.strokePath();

    g.lineStyle(3 * sf, 0x38bdf8, 0.85);
    g.beginPath();
    g.moveTo(leftTipX, leftTipY);
    g.lineTo(rightTipX, rightTipY);
    g.strokePath();

    // Pivot cap ring
    g.fillStyle(0xd4a853, 1);
    g.fillCircle(this.cx, this.pivotY, 13 * sf);
    g.fillStyle(0x0f172a, 1);
    g.fillCircle(this.cx, this.pivotY, 7 * sf);
    g.fillStyle(0x38bdf8, 0.95);
    g.fillCircle(this.cx, this.pivotY, 3.5 * sf);

    // Beam end joints
    for (const [tx, ty] of [
      [leftTipX, leftTipY],
      [rightTipX, rightTipY],
    ]) {
      g.fillStyle(0xd4a853, 1);
      g.fillCircle(tx, ty, 7.5 * sf);
      g.fillStyle(0x38bdf8, 0.9);
      g.fillCircle(tx, ty, 3 * sf);
    }

    // 3. Suspension chains & hanging cradle pans
    const panHalfW = 54 * sf;
    const drawPan = (tipX: number, tipY: number, panX: number, panY: number, accentColor: number) => {
      // Twin chains
      g.lineStyle(2.2 * sf, 0xc9a050, 0.88);
      g.beginPath();
      g.moveTo(tipX, tipY + 4 * sf);
      g.lineTo(panX - panHalfW * 0.82, panY);
      g.moveTo(tipX, tipY + 4 * sf);
      g.lineTo(panX + panHalfW * 0.82, panY);
      g.strokePath();

      // Pan cradle saucer
      g.fillStyle(0x0f172a, 0.95);
      g.lineStyle(3 * sf, 0xd4a853, 1);
      g.fillRoundedRect(panX - panHalfW, panY - 4 * sf, panHalfW * 2, 13 * sf, 6 * sf);
      g.strokeRoundedRect(panX - panHalfW, panY - 4 * sf, panHalfW * 2, 13 * sf, 6 * sf);

      // Glowing underside rim
      g.lineStyle(2.5 * sf, accentColor, 0.85);
      g.beginPath();
      g.moveTo(panX - panHalfW * 0.72, panY + 9 * sf);
      g.lineTo(panX + panHalfW * 0.72, panY + 9 * sf);
      g.strokePath();
    };

    const profile = getStarVisualProfile(this.mass);
    drawPan(leftTipX, leftTipY, this.leftPanX, this.leftPanY, profile.glowColor);
    drawPan(rightTipX, rightTipY, this.rightPanX, this.rightPanY, 0x38bdf8);
  }

  private drawStarAndWeights(): void {
    const g = this.starGfx;
    g.clear();
    const sf = this.scaleFactor;

    // 1. LEFT PAN: Primordial Star (when idle or charging) OR Empty Obliteration Ring (when Pair-Instability settled)
    const starX = this.leftPanX;
    const starY = this.leftPanY - 40 * sf;
    const profile = getStarVisualProfile(this.mass);

    if (this.simPhase === 'idle' || this.simPhase === 'charging') {
      const pulse = 1 + 0.05 * Math.sin(this.elapsed * (4 + profile.instability * 10));
      let chargeScale = 1;
      if (this.simPhase === 'charging') {
        // Compress slightly inward right before detonation!
        const p = this.simTimer / 0.65;
        chargeScale = 1 + 0.16 * Math.sin(p * Math.PI * 3) - p * 0.28;
      }
      const r = profile.radiusPx * sf * pulse * chargeScale;

      // Outer corona halo layers
      g.fillStyle(profile.glowColor, 0.14);
      g.fillCircle(starX, starY, r * 1.95);
      g.fillStyle(profile.glowColor, 0.26);
      g.fillCircle(starX, starY, r * 1.45);
      g.fillStyle(profile.glowColor, 0.62);
      g.fillCircle(starX, starY, r * 1.12);

      // Hot luminous core
      g.fillStyle(profile.coreColor, 0.98);
      g.fillCircle(starX, starY, r * 0.88);
      g.fillStyle(0xffffff, 0.92);
      g.fillCircle(starX - r * 0.18, starY - r * 0.18, r * 0.36);

      // Pair-Instability warning ring when in 140–250 M☉
      if (this.mass >= 140 && this.mass <= 250) {
        const ringAlpha = 0.4 + 0.4 * Math.sin(this.elapsed * 12);
        g.lineStyle(2.5 * sf, 0xfbbf24, ringAlpha);
        g.strokeCircle(starX, starY, r * 1.55);
      }
    } else if (this.simPhase === 'settled' && !REMNANTS[this.activeRemnantId].leavesRemnant) {
      // Pair-Instability ZERO REMNANT dashed hollow void marker!
      const voidR = 34 * sf;
      const segs = 16;
      g.lineStyle(2.5 * sf, 0xfbbf24, 0.65 + 0.25 * Math.sin(this.elapsed * 5));
      for (let i = 0; i < segs; i += 2) {
        const a0 = (i / segs) * Math.PI * 2 + this.elapsed * 0.5;
        const a1 = ((i + 1) / segs) * Math.PI * 2 + this.elapsed * 0.5;
        g.beginPath();
        g.arc(starX, starY, voidR, a0, a1, false);
        g.strokePath();
      }
    }

    // 2. RIGHT PAN: Gravity / Budget Counterweight Crystal Stack
    const weightX = this.rightPanX;
    const weightBaseY = this.rightPanY - 6 * sf;
    const ratio =
      this.mode === 'mission' && this.budgetTotal > 0
        ? Phaser.Math.Clamp(this.budgetRemaining / this.budgetTotal, 0, 1)
        : Phaser.Math.Clamp(this.mass / MAX_MASS, 0.15, 1);

    const blocks = Math.max(1, Math.round(ratio * 5));
    const overBudget = this.mode === 'mission' && this.mass > this.budgetRemaining;
    const blockColor = overBudget ? 0xf43f5e : 0x38bdf8;

    for (let i = 0; i < blocks; i++) {
      const bw = (62 - i * 7) * sf;
      const bh = 11 * sf;
      const by = weightBaseY - (i + 1) * (bh + 3 * sf);
      g.fillStyle(0x1e293b, 0.95);
      g.lineStyle(2 * sf, blockColor, 0.9);
      g.fillRoundedRect(weightX - bw * 0.5, by, bw, bh, 4 * sf);
      g.strokeRoundedRect(weightX - bw * 0.5, by, bw, bh, 4 * sf);

      g.fillStyle(blockColor, 0.35);
      g.fillRoundedRect(weightX - bw * 0.35, by + 2.5 * sf, bw * 0.7, bh - 5 * sf, 2 * sf);
    }
  }

  private drawFx(): void {
    const g = this.fxGfx;
    g.clear();

    // Expanding or imploding shockwave rings
    for (const r of this.rings) {
      const t = 1 - r.life / r.maxLife;
      const ease = 1 - Math.pow(1 - t, 3);
      const curRadius = r.inward
        ? r.radius + (r.maxRadius - r.radius) * ease
        : r.radius + (r.maxRadius - r.radius) * ease;
      const alpha = Math.max(0, 1 - t);
      g.lineStyle(r.lineWidth * (0.4 + 0.6 * alpha), r.color, alpha * 0.95);
      g.strokeCircle(r.x, r.y, Math.max(2, curRadius));
    }

    // Glowing particles
    for (const p of this.particles) {
      const alpha = Phaser.Math.Clamp(p.life / p.maxLife, 0, 1);
      g.fillStyle(p.color, alpha);
      g.fillCircle(p.x, p.y, p.size * (0.4 + 0.6 * alpha));
    }
  }

  private updateLabelsAndRemnant(): void {
    const sf = this.scaleFactor;
    const starX = this.leftPanX;
    const starY = this.leftPanY - 40 * sf;

    // Position left pan label
    this.leftMassText.setPosition(this.leftPanX, this.leftPanY + 14 * sf);
    if (this.simPhase === 'settled') {
      const rem = REMNANTS[this.activeRemnantId];
      this.leftMassText.setText(rem.shortName.toUpperCase());
      this.leftMassText.setColor(rem.colorHex);
    } else {
      this.leftMassText.setText(`${this.mass.toFixed(1)} M☉`);
      this.leftMassText.setColor('#e0f2fe');
    }

    // Position right pan label
    this.rightLabelText.setPosition(this.rightPanX, this.rightPanY + 14 * sf);
    if (this.mode === 'mission') {
      const over = this.mass > this.budgetRemaining;
      this.rightLabelText.setText(over ? 'OVER BUDGET!' : `BUDGET: ${this.budgetRemaining.toFixed(1)} M☉`);
      this.rightLabelText.setColor(over ? '#fda4af' : '#93c5fd');
    } else {
      this.rightLabelText.setText('FREE LAB SCALE');
      this.rightLabelText.setColor('#7dd3fc');
    }

    // Position remnant sprite if settled
    if (this.simPhase === 'settled') {
      const rem = REMNANTS[this.activeRemnantId];
      if (rem.leavesRemnant) {
        const hover = Math.sin(this.elapsed * 3) * 4 * sf;
        this.remnantSprite.setPosition(starX, starY + hover);
        const targetDisp = 108 * sf;
        this.remnantSprite.setScale(targetDisp / 256);
        if (this.activeRemnantId === 'neutron_star') {
          this.remnantSprite.setRotation(this.remnantSpin * 2.4);
        } else {
          this.remnantSprite.setRotation(Math.sin(this.elapsed * 0.8) * 0.08);
        }
      } else {
        this.zeroRemnantText.setPosition(starX, starY);
      }
    }

    // Status pill above fulcrum
    const pillY = this.pivotY - 82 * sf;
    const profile = getStarVisualProfile(this.mass);
    let label = profile.balanceLabel;
    let accent = profile.glowColor;
    let textColor = '#e0f2fe';

    if (this.simPhase === 'charging') {
      label = 'IGNITING STELLAR CORE...';
      accent = 0xfbbf24;
      textColor = '#fef3c7';
    } else if (this.simPhase === 'burst' || this.simPhase === 'settled') {
      const rem = REMNANTS[this.activeRemnantId];
      label = rem.leavesRemnant ? `${rem.name.toUpperCase()} FORMED` : 'PAIR-INSTABILITY • ZERO REMNANT!';
      accent = rem.colorInt;
      textColor = rem.colorHex;
    }

    this.statusText.setText(label).setColor(textColor).setPosition(this.cx, pillY);
    const padX = 14;
    const padY = 6;
    const bw = this.statusText.width + padX * 2;
    const bh = this.statusText.height + padY * 2;
    this.statusPillGfx.clear();
    this.statusPillGfx.fillStyle(0x070d1f, 0.84);
    this.statusPillGfx.lineStyle(1.5, accent, 0.78);
    this.statusPillGfx.fillRoundedRect(this.cx - bw * 0.5, pillY - bh * 0.5, bw, bh, 999);
    this.statusPillGfx.strokeRoundedRect(this.cx - bw * 0.5, pillY - bh * 0.5, bw, bh, 999);
  }

  update(_time: number, delta: number): void {
    this.stepSim(delta / 1000);
  }
}
