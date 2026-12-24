import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { MISSIONS } from '../data/education';
import {
  RG_PX,
  clampSpin,
  computeKerrRadii,
  createLaunchOrbitState,
  executePenroseSplit,
  frameDraggingOmega,
  stepShipPhysics,
  zoneDisplayName,
  type ShipPhysicsState,
} from '../physics/kerrPhysics';
import type { GameAudio } from '../audio';
import type {
  ConceptId,
  GameEvents,
  OrbitMode,
  SaveData,
  ScreenState,
  TelemetrySnapshot,
  ZoneType,
} from '../types';

interface ActiveBallast {
  x: number; // r_g
  y: number;
  vx: number;
  vy: number;
  life: number;
  sprite: Phaser.GameObjects.Image;
}

interface TelemetryBeacon {
  angle: number;
  radiusRg: number;
  collected: boolean;
  sprite: Phaser.GameObjects.Image;
}

interface ShockwaveRing {
  x: number; // world px
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: number;
}

interface ThrustParticle {
  x: number; // world px
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

export class OrbitalScene extends Phaser.Scene {
  private bus!: EventEmitter<GameEvents>;
  private audio!: GameAudio;
  private saveData!: SaveData;
  private onSaveProgress!: (patch: Partial<SaveData>) => void;

  // Core state
  public screen: ScreenState = 'title';
  public paused = false;
  public score = 0;
  public spin = 0.92;
  public orbitMode: OrbitMode = 'corotating';
  public missionIndex = 0;
  public ship!: ShipPhysicsState;
  public currentZone: ZoneType = 'SAFE_SPACE';
  public currentEnergy = 1.0;
  public currentAngularMomentum = 3.2;

  private simTime = 0;
  private gridPhase = 0;
  private seenConcepts = new Set<ConceptId>();
  private frameDraggingPopupTimer = 0;

  // Mission tracking
  private missionBuoysCollected = 0;
  private missionCounterUnstableFelt = false;
  private missionPenroseTriggered = false;
  private missionPenrosePeakEnergy = 1.0;

  // Visuals
  private bgImage!: Phaser.GameObjects.Image;
  private gridGraphics!: Phaser.GameObjects.Graphics;
  private zoneGraphics!: Phaser.GameObjects.Graphics;
  private trailGraphics!: Phaser.GameObjects.Graphics;
  private vfxGraphics!: Phaser.GameObjects.Graphics;
  private shipSprite!: Phaser.GameObjects.Image;
  private shipBallastBadge!: Phaser.GameObjects.Image;

  private labelIscoPro!: Phaser.GameObjects.Text;
  private labelIscoRetro!: Phaser.GameObjects.Text;
  private labelErgo!: Phaser.GameObjects.Text;
  private labelHorizon!: Phaser.GameObjects.Text;

  private trailPoints: Array<{ x: number; y: number; boosted: boolean; retro: boolean }> = [];
  private activeBallasts: ActiveBallast[] = [];
  private beacons: TelemetryBeacon[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private particles: ThrustParticle[] = [];

  // Input
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd?: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
    R: Phaser.Input.Keyboard.Key;
    ONE: Phaser.Input.Keyboard.Key;
    TWO: Phaser.Input.Keyboard.Key;
  };
  private pointerDown = false;
  private pointerStartX = 0;
  private pointerStartY = 0;
  private pointerCurrX = 0;
  private pointerCurrY = 0;

  private centerX = 640;
  private centerY = 360;
  private worldScale = 1.0;
  private telemetryAccum = 0;
  private prevZone: ZoneType = 'SAFE_SPACE';

  constructor(
    bus: EventEmitter<GameEvents>,
    audio: GameAudio,
    saveData: SaveData,
    onSaveProgress: (patch: Partial<SaveData>) => void
  ) {
    super({ key: 'OrbitalScene' });
    this.bus = bus;
    this.audio = audio;
    this.saveData = saveData;
    this.onSaveProgress = onSaveProgress;
  }

  init(data?: {
    bus?: EventEmitter<GameEvents>;
    audio?: GameAudio;
    saveData?: SaveData;
    onSaveProgress?: (patch: Partial<SaveData>) => void;
  }): void {
    if (data?.bus) this.bus = data.bus;
    if (data?.audio) this.audio = data.audio;
    if (data?.saveData) this.saveData = data.saveData;
    if (data?.onSaveProgress) this.onSaveProgress = data.onSaveProgress;

    this.screen = 'title';
    this.paused = false;
    this.score = 0;
    this.spin = 0.92;
    this.orbitMode = 'corotating';
    this.missionIndex = Math.min(this.saveData?.missionsCompleted ?? 0, MISSIONS.length);
    if (this.missionIndex >= MISSIONS.length) {
      this.missionIndex = 0;
    }
    this.seenConcepts = new Set<ConceptId>(this.saveData?.seenConcepts ?? []);
    this.simTime = 0;
    this.gridPhase = 0;
    this.frameDraggingPopupTimer = 0;
    this.trailPoints = [];
    this.activeBallasts = [];
    this.beacons = [];
    this.shockwaves = [];
    this.particles = [];
    this.pointerDown = false;
    this.pointerStartX = 0;
    this.pointerStartY = 0;
    this.pointerCurrX = 0;
    this.pointerCurrY = 0;
  }

  preload(): void {
    this.load.image('space_backdrop', 'assets/backgrounds/space_backdrop.png');
    this.load.image('spacecraft', 'assets/sprites/spacecraft.png');
    this.load.image('ballast_pod', 'assets/sprites/ballast_pod.png');
    this.load.image('energy_beacon', 'assets/sprites/energy_beacon.png');
  }

  create(): void {
    this.bgImage = this.add.image(0, 0, 'space_backdrop').setOrigin(0.5, 0.5).setDepth(0);
    this.gridGraphics = this.add.graphics().setDepth(2);
    this.zoneGraphics = this.add.graphics().setDepth(4);
    this.trailGraphics = this.add.graphics().setDepth(6);
    this.vfxGraphics = this.add.graphics().setDepth(8);

    // Diegetic zone labels in world space
    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '11px',
      color: '#f4c452',
      stroke: '#060811',
      strokeThickness: 3,
    };
    this.labelErgo = this.add.text(0, 0, 'ERGOSPHERE', { ...labelStyle, color: '#ffe18c' }).setOrigin(0.5).setDepth(5);
    this.labelIscoPro = this.add.text(0, 0, 'CO-ROT ISCO', { ...labelStyle, color: '#5ae4ff' }).setOrigin(0.5).setDepth(5);
    this.labelIscoRetro = this.add.text(0, 0, 'COUNTER-ROT ISCO', { ...labelStyle, color: '#ffab66' }).setOrigin(0.5).setDepth(5);
    this.labelHorizon = this.add.text(0, 0, 'EVENT\nHORIZON', {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '9px',
      color: '#9e8c66',
      align: 'center',
    }).setOrigin(0.5).setDepth(5);

    // Spacecraft sprite (256x256 top-down facing straight up -> rotation = heading + PI/2)
    this.shipSprite = this.add.image(0, 0, 'spacecraft').setOrigin(0.5, 0.5).setDepth(12);
    this.shipBallastBadge = this.add.image(0, 0, 'ballast_pod').setOrigin(0.5, 0.5).setDepth(11);

    this.ship = createLaunchOrbitState('corotating', this.spin);

    // Keyboard input
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        SPACE: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        R: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R),
        ONE: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
        TWO: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
      };

      this.wasd.SPACE.on('down', () => {
        if (this.screen === 'playing' && !this.paused) {
          this.triggerPenroseSplit();
        }
      });
      this.wasd.R.on('down', () => {
        if (this.screen === 'playing' && !this.paused) {
          this.launchOrbit(this.orbitMode);
        }
      });
      this.wasd.ONE.on('down', () => {
        if (this.screen === 'playing' && !this.paused) {
          this.launchOrbit('corotating');
        }
      });
      this.wasd.TWO.on('down', () => {
        if (this.screen === 'playing' && !this.paused) {
          this.launchOrbit('counterrotating');
        }
      });
    }

    // Touch / pointer drag-to-thrust controls
    this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.paused) return;
      this.audio.unlockAndStartBgm();
      this.pointerDown = true;
      this.pointerStartX = ptr.x;
      this.pointerStartY = ptr.y;
      this.pointerCurrX = ptr.x;
      this.pointerCurrY = ptr.y;
    });
    this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => {
      if (!this.pointerDown) return;
      this.pointerCurrX = ptr.x;
      this.pointerCurrY = ptr.y;
    });
    this.input.on('pointerup', () => {
      this.pointerDown = false;
    });

    // Event bus listeners
    const onStart = () => this.beginGameplay();
    const onLaunchOrbit = (mode: OrbitMode) => this.launchOrbit(mode);
    const onResetOrbit = () => this.launchOrbit(this.orbitMode);
    const onSetSpin = (s: number) => this.setSpin(s);
    const onTriggerPenrose = () => this.triggerPenroseSplit();
    const onModalOpen = (open: boolean) => {
      this.paused = open;
      if (open) {
        this.pointerDown = false;
        this.audio.playPopup();
      }
    };

    this.bus.on('game:start', onStart);
    this.bus.on('ui:launchOrbit', onLaunchOrbit);
    this.bus.on('ui:resetOrbit', onResetOrbit);
    this.bus.on('ui:setSpin', onSetSpin);
    this.bus.on('ui:triggerPenrose', onTriggerPenrose);
    this.bus.on('ui:modalOpen', onModalOpen);

    // Responsive layout
    this.handleResize(this.scale.gameSize);
    this.scale.on('resize', this.handleResize, this);

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      this.bus.off('game:start', onStart);
      this.bus.off('ui:launchOrbit', onLaunchOrbit);
      this.bus.off('ui:resetOrbit', onResetOrbit);
      this.bus.off('ui:setSpin', onSetSpin);
      this.bus.off('ui:triggerPenrose', onTriggerPenrose);
      this.bus.off('ui:modalOpen', onModalOpen);
    });

    this.setupMissionBeacons();
    this.drawWorld();
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    const w = Math.max(320, gameSize.width);
    const h = Math.max(320, gameSize.height);
    this.centerX = w * 0.5;
    this.centerY = h * 0.52;

    // Fit up to ~10.2 r_g comfortably in the smaller screen dimension
    const minDim = Math.min(w, h);
    this.worldScale = Math.max(0.45, Math.min(1.22, (minDim * 0.43) / (10.2 * RG_PX)));

    if (this.bgImage) {
      this.bgImage.setPosition(w * 0.5, h * 0.5);
      const scaleX = w / 2048;
      const scaleY = h / 1024;
      this.bgImage.setScale(Math.max(scaleX, scaleY));
    }

    if (this.shipSprite) {
      const shipScale = 0.21 * this.worldScale;
      this.shipSprite.setScale(shipScale);
      this.shipBallastBadge.setScale(0.095 * this.worldScale);
    }

    for (const b of this.beacons) {
      b.sprite.setScale(0.17 * this.worldScale);
    }
    for (const ball of this.activeBallasts) {
      ball.sprite.setScale(0.14 * this.worldScale);
    }
  }

  public beginGameplay(): void {
    this.audio.unlockAndStartBgm();
    this.screen = 'playing';
    this.launchOrbit('corotating', true);
    this.setupMissionBeacons();
    this.emitTelemetry();
  }

  public setSpin(newSpin: number): void {
    this.spin = clampSpin(newSpin);
    this.emitTelemetry();
  }

  public launchOrbit(mode: OrbitMode, silent = false): void {
    this.orbitMode = mode;
    this.ship = createLaunchOrbitState(mode, this.spin);
    this.trailPoints = [];
    this.prevZone = 'SAFE_SPACE';
    this.missionCounterUnstableFelt = false;
    this.missionPenroseTriggered = false;

    if (!silent) {
      this.audio.playPopup();
      if (mode === 'counterrotating') {
        this.bus.emit('game:banner', 'Counter-Rotating Orbit: Notice how much farther out the orange ISCO is!');
        this.maybeTriggerConcept('isco');
      } else {
        this.bus.emit('game:banner', 'Co-Rotating Orbit: Surfing WITH spacetime spin!');
      }
    }
    this.emitTelemetry();
  }

  public triggerPenroseSplit(): boolean {
    if (this.screen !== 'playing' || this.paused) return false;
    const res = executePenroseSplit(this.ship, this.spin);
    if (!res.success) {
      if (!this.ship.hasBallast) {
        this.bus.emit('game:banner', 'Ballast already dropped! Escape to Safe Space to recharge.');
      } else {
        this.bus.emit('game:banner', 'Dive inside the glowing golden Ergosphere first to drop ballast!');
      }
      return false;
    }

    // Spawn visible ballast pod spiraling inward into the Event Horizon
    const sprite = this.add
      .image(this.toScreenX(this.ship.x), this.toScreenY(this.ship.y), 'ballast_pod')
      .setOrigin(0.5)
      .setScale(0.14 * this.worldScale)
      .setDepth(10);

    this.activeBallasts.push({
      x: this.ship.x,
      y: this.ship.y,
      vx: res.ballastVx,
      vy: res.ballastVy,
      life: 4.0,
      sprite,
    });

    // Dramatic relativistic golden shockwave + particle burst!
    const sx = this.toScreenX(this.ship.x);
    const sy = this.toScreenY(this.ship.y);
    this.shockwaves.push({
      x: sx,
      y: sy,
      radius: 10,
      maxRadius: 120 * this.worldScale,
      alpha: 1,
      color: 0xffe18c,
    });
    this.shockwaves.push({
      x: sx,
      y: sy,
      radius: 6,
      maxRadius: 85 * this.worldScale,
      alpha: 0.9,
      color: 0x5ae4ff,
    });
    for (let i = 0; i < 24; i++) {
      const ang = (Math.PI * 2 * i) / 24 + Math.random() * 0.2;
      const spd = 60 + Math.random() * 140;
      this.particles.push({
        x: sx,
        y: sy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.65 + Math.random() * 0.35,
        maxLife: 1.0,
        color: i % 2 === 0 ? 0xffe18c : 0x5ae4ff,
        size: 3 + Math.random() * 2.5,
      });
    }

    this.audio.playPenroseSplit();
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(20);
    }

    // Subtle visual spin conservation: black hole loses a tiny bit of spin (0.005)
    this.score += Math.round(250 + res.energyGain * 1000);
    this.missionPenroseTriggered = true;
    this.missionPenrosePeakEnergy = Math.max(this.missionPenrosePeakEnergy, this.currentEnergy + res.energyGain);

    this.bus.emit(
      'game:banner',
      `PENROSE SPLIT! +${Math.round(res.energyGain * 100)}% Orbital Energy Boost! Ride out to Safe Space!`,
      4200
    );

    this.maybeTriggerConcept('penrose_process');
    this.emitTelemetry();
    return true;
  }

  private setupMissionBeacons(): void {
    for (const b of this.beacons) {
      b.sprite.destroy();
    }
    this.beacons = [];
    this.missionBuoysCollected = 0;

    const radii = computeKerrRadii(this.spin);

    if (this.missionIndex === 0) {
      // Mission 1: 2 telemetry buoys right outside Co-Rot ISCO
      const rRing = Math.max(3.1, radii.rIscoPro + 0.95);
      const angles = [-Math.PI * 0.65, Math.PI * 0.35];
      for (const ang of angles) {
        const sprite = this.add
          .image(0, 0, 'energy_beacon')
          .setOrigin(0.5)
          .setScale(0.17 * this.worldScale)
          .setDepth(9);
        this.beacons.push({ angle: ang, radiusRg: rRing, collected: false, sprite });
      }
    } else if (this.missionIndex >= MISSIONS.length) {
      // Free lab: spawn 3 fun energy research buoys at varied orbits
      const configs = [
        { r: 3.3, ang: -1.2 },
        { r: 5.5, ang: 1.0 },
        { r: 7.4, ang: 2.8 },
      ];
      for (const cfg of configs) {
        const sprite = this.add
          .image(0, 0, 'energy_beacon')
          .setOrigin(0.5)
          .setScale(0.17 * this.worldScale)
          .setDepth(9);
        this.beacons.push({ angle: cfg.ang, radiusRg: cfg.r, collected: false, sprite });
      }
    }
  }

  private maybeTriggerConcept(id: ConceptId): void {
    if (this.seenConcepts.has(id)) return;
    this.seenConcepts.add(id);
    this.onSaveProgress({ seenConcepts: Array.from(this.seenConcepts) });
    this.bus.emit('game:concept', id);
  }

  private completeCurrentMission(): void {
    if (this.missionIndex >= MISSIONS.length) return;
    const completedIdx = this.missionIndex;
    const completedTitle = MISSIONS[completedIdx].title;
    this.score += 500;
    this.missionIndex++;

    const nextTitle = this.missionIndex < MISSIONS.length ? MISSIONS[this.missionIndex].title : null;
    this.audio.playMissionComplete();
    this.onSaveProgress({
      highScore: Math.max(this.saveData.highScore, this.score),
      missionsCompleted: Math.max(this.saveData.missionsCompleted, this.missionIndex),
    });

    this.missionBuoysCollected = 0;
    this.missionCounterUnstableFelt = false;
    this.missionPenroseTriggered = false;
    this.setupMissionBeacons();
    this.bus.emit('game:missionComplete', completedIdx, completedTitle, nextTitle);
    this.emitTelemetry();
  }

  private readThrustInput(): { tx: number; ty: number } {
    if (this.screen !== 'playing' || this.paused) return { tx: 0, ty: 0 };

    let tx = 0;
    let ty = 0;

    // Keyboard WASD / Arrows
    if (this.cursors && this.wasd) {
      if (this.cursors.left.isDown || this.wasd.A.isDown) tx -= 1;
      if (this.cursors.right.isDown || this.wasd.D.isDown) tx += 1;
      if (this.cursors.up.isDown || this.wasd.W.isDown) ty -= 1;
      if (this.cursors.down.isDown || this.wasd.S.isDown) ty += 1;
    }

    // Touch / Pointer drag vector
    if (this.pointerDown) {
      const dx = this.pointerCurrX - this.pointerStartX;
      const dy = this.pointerCurrY - this.pointerStartY;
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        const mag = Math.min(1, (dist - 10) / 55);
        tx += (dx / dist) * mag;
        ty += (dy / dist) * mag;
      }
    }

    // Hardware Gamepad support
    if (typeof navigator !== 'undefined' && navigator.getGamepads) {
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      if (pad) {
        const gx = Math.abs(pad.axes[0] ?? 0) > 0.18 ? pad.axes[0] : 0;
        const gy = Math.abs(pad.axes[1] ?? 0) > 0.18 ? pad.axes[1] : 0;
        tx += gx;
        ty += gy;
        if (pad.buttons[0]?.pressed) {
          this.triggerPenroseSplit();
        }
      }
    }

    const len = Math.hypot(tx, ty);
    if (len > 1) {
      tx /= len;
      ty /= len;
    }
    return { tx, ty };
  }

  public stepSimulation(dt: number): void {
    const safeDt = Math.min(dt, 0.05);
    this.simTime += safeDt;
    this.gridPhase += safeDt * (0.35 + this.spin * 1.1);

    // On title screen, run graceful live background orbit!
    if (this.screen === 'title') {
      const res = stepShipPhysics(this.ship, safeDt, 0, 0, this.spin);
      this.currentZone = res.zone;
      this.currentEnergy = res.energy;
      this.currentAngularMomentum = res.angularMomentum;
      if (res.hitHorizon) {
        this.ship = createLaunchOrbitState('corotating', this.spin);
        this.trailPoints = [];
      }
      this.updateShipHeading(0, 0, safeDt);
      this.recordTrail();
      return;
    }

    if (this.paused) return;

    const { tx, ty } = this.readThrustInput();
    const isThrusting = Math.hypot(tx, ty) > 0.08;

    if (isThrusting) {
      this.audio.playThrust();
      this.spawnThrusterParticles(tx, ty);
    }

    const res = stepShipPhysics(this.ship, safeDt, tx, ty, this.spin);
    this.currentZone = res.zone;
    this.currentEnergy = res.energy;
    this.currentAngularMomentum = res.angularMomentum;

    this.updateShipHeading(tx, ty, safeDt);
    this.recordTrail();

    // Update jettisoned ballast pods (spiral into Event Horizon!)
    const radii = computeKerrRadii(this.spin);
    for (let i = this.activeBallasts.length - 1; i >= 0; i--) {
      const b = this.activeBallasts[i];
      b.life -= safeDt;
      const r = Math.max(0.3, Math.hypot(b.x, b.y));
      // Strong inward pull toward Event Horizon
      b.vx += (-b.x / r) * (18 / (r * r)) * safeDt;
      b.vy += (-b.y / r) * (18 / (r * r)) * safeDt;
      b.x += b.vx * safeDt;
      b.y += b.vy * safeDt;
      b.sprite.setPosition(this.toScreenX(b.x), this.toScreenY(b.y));
      b.sprite.rotation += safeDt * 4.5;
      const shrink = Math.max(0, Math.min(1, (r - radii.rHorizon * 0.7) / 1.2));
      b.sprite.setAlpha(Math.min(1, b.life) * shrink);

      if (r <= radii.rHorizon * 0.85 || b.life <= 0) {
        b.sprite.destroy();
        this.activeBallasts.splice(i, 1);
      }
    }

    // Update orbital beacons (gently carried by frame dragging!)
    for (const b of this.beacons) {
      if (b.collected) continue;
      b.angle -= frameDraggingOmega(b.radiusRg, this.spin) * 0.35 * safeDt;
      const bx = Math.cos(b.angle) * b.radiusRg;
      const by = Math.sin(b.angle) * b.radiusRg;
      b.sprite.setPosition(this.toScreenX(bx), this.toScreenY(by));
      b.sprite.rotation += safeDt * 1.1;

      const dist = Math.hypot(this.ship.x - bx, this.ship.y - by);
      if (dist < 0.72) {
        b.collected = true;
        b.sprite.setVisible(false);
        this.score += 150;
        this.missionBuoysCollected++;
        this.audio.playBeacon();
        this.shockwaves.push({
          x: this.toScreenX(bx),
          y: this.toScreenY(by),
          radius: 8,
          maxRadius: 65 * this.worldScale,
          alpha: 0.9,
          color: 0x5ae4ff,
        });
        this.bus.emit('game:banner', `Telemetry Buoy Logged! (+150 Score)`);
        if (this.missionIndex === 0 && this.missionBuoysCollected >= MISSIONS[0].targetCount) {
          this.completeCurrentMission();
        }
      }
    }

    // Update shockwaves & particles
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, safeDt * 5.5) + 40 * safeDt;
      sw.alpha -= safeDt * 1.45;
      if (sw.alpha <= 0) this.shockwaves.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.life -= safeDt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    // Educational concept auto-triggers
    this.frameDraggingPopupTimer += safeDt;
    if (this.frameDraggingPopupTimer > 4.5 && !this.seenConcepts.has('frame_dragging')) {
      this.maybeTriggerConcept('frame_dragging');
    }

    if (res.zone === 'ERGOSPHERE' && this.prevZone !== 'ERGOSPHERE') {
      this.audio.playErgosphereEnter();
      this.bus.emit('game:banner', 'Entered Ergosphere! Drop Ballast now for a Penrose Slingshot!');
      this.maybeTriggerConcept('ergosphere');
    }
    this.prevZone = res.zone;

    // Event Horizon check
    if (res.hitHorizon) {
      this.audio.playHorizonWarn();
      if (!this.seenConcepts.has('event_horizon')) {
        this.maybeTriggerConcept('event_horizon');
      } else {
        this.bus.emit('game:banner', 'Crossed Event Horizon! Resetting to Safe Orbit...');
        this.launchOrbit(this.orbitMode, true);
      }
      return;
    }

    // Mission 2: Counter-Rotating Instability check
    if (this.missionIndex === 1) {
      if (this.orbitMode === 'counterrotating' && res.isCounterUnstable) {
        if (!this.missionCounterUnstableFelt) {
          this.missionCounterUnstableFelt = true;
          this.bus.emit('game:banner', 'Counter-Rot Instability Felt! Now escape outward or switch to Co-Rot!');
        }
      } else if (
        this.missionCounterUnstableFelt &&
        (res.rRg > radii.rIscoRetro * 0.96 || this.orbitMode === 'corotating')
      ) {
        this.completeCurrentMission();
      }
    }

    // Mission 3: Execute a Penrose Slingshot & escape to Safe Space
    if (this.missionIndex === 2 && this.missionPenroseTriggered && res.zone === 'SAFE_SPACE' && res.rRg > radii.rErgosphere + 1.2) {
      this.completeCurrentMission();
    }

    // Mission 4: Extreme Spin (a >= 0.95) & Peak Energy >= 1.22
    if (
      this.missionIndex === 3 &&
      this.spin >= 0.945 &&
      this.missionPenroseTriggered &&
      (this.currentEnergy >= 1.22 || this.missionPenrosePeakEnergy >= 1.22) &&
      res.rRg > radii.rErgosphere + 0.8
    ) {
      this.onSaveProgress({
        bestEnergy: Math.max(this.saveData.bestEnergy, this.currentEnergy),
      });
      this.completeCurrentMission();
    }

    // Emit HUD telemetry at ~20 Hz
    this.telemetryAccum += safeDt;
    if (this.telemetryAccum >= 0.05) {
      this.telemetryAccum = 0;
      this.emitTelemetry(res.isCounterUnstable);
    }
  }

  private updateShipHeading(tx: number, ty: number, dt: number): void {
    const thrustMag = Math.hypot(tx, ty);
    let targetAngle = this.ship.heading;
    if (thrustMag > 0.1) {
      targetAngle = Math.atan2(ty, tx);
    } else if (Math.hypot(this.ship.vx, this.ship.vy) > 0.2) {
      targetAngle = Math.atan2(this.ship.vy, this.ship.vx);
    }
    // Smooth angular interpolation
    let diff = targetAngle - this.ship.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.ship.heading += diff * Math.min(1, dt * 10);
  }

  private recordTrail(): void {
    const last = this.trailPoints[this.trailPoints.length - 1];
    if (!last || Math.hypot(this.ship.x - last.x, this.ship.y - last.y) > 0.1) {
      this.trailPoints.push({
        x: this.ship.x,
        y: this.ship.y,
        boosted: this.ship.penroseBoosted && this.ship.penroseBoostTimer > 0,
        retro: this.currentAngularMomentum < -0.2,
      });
      if (this.trailPoints.length > 95) {
        this.trailPoints.shift();
      }
    }
  }

  private spawnThrusterParticles(tx: number, ty: number): void {
    if (this.particles.length > 90) return;
    const sx = this.toScreenX(this.ship.x);
    const sy = this.toScreenY(this.ship.y);
    const backX = -tx;
    const backY = -ty;
    const offset = 16 * this.worldScale;
    this.particles.push({
      x: sx + backX * offset + (Math.random() - 0.5) * 4,
      y: sy + backY * offset + (Math.random() - 0.5) * 4,
      vx: backX * (85 + Math.random() * 55) + (Math.random() - 0.5) * 20,
      vy: backY * (85 + Math.random() * 55) + (Math.random() - 0.5) * 20,
      life: 0.28 + Math.random() * 0.18,
      maxLife: 0.46,
      color: this.ship.penroseBoostTimer > 0 ? 0xffe18c : 0x5ae4ff,
      size: 2.5 + Math.random() * 2,
    });
  }

  private emitTelemetry(isCounterUnstable = false): void {
    const radii = computeKerrRadii(this.spin);
    const rRg = Math.hypot(this.ship.x, this.ship.y);
    const canPenroseSplit =
      this.ship.hasBallast && rRg <= radii.rErgosphere && rRg > radii.rHorizon;

    let missionTitle = 'Free Relativistic Lab';
    let missionDesc = 'Tune Spin (a/M) from 0.00 to 0.99, compare ISCOs, and surf the Ergosphere!';
    let missionProgressText = 'Free Mode';

    if (this.missionIndex < MISSIONS.length) {
      const m = MISSIONS[this.missionIndex];
      missionTitle = m.title;
      missionDesc = m.desc;
      if (this.missionIndex === 0) {
        missionProgressText = `${this.missionBuoysCollected} / ${m.targetCount}`;
      } else if (this.missionIndex === 1) {
        missionProgressText = this.missionCounterUnstableFelt ? 'Recover!' : 'Test ISCO';
      } else if (this.missionIndex === 2) {
        missionProgressText = this.missionPenroseTriggered ? 'Escape!' : 'Enter Ergo';
      } else {
        missionProgressText = `E ${this.currentEnergy.toFixed(2)} / 1.22`;
      }
    }

    const snapshot: TelemetrySnapshot = {
      zone: this.currentZone,
      zoneLabel: zoneDisplayName(this.currentZone),
      energy: this.currentEnergy,
      angularMomentum: this.currentAngularMomentum,
      spin: this.spin,
      radiusRg: rRg,
      rHorizon: radii.rHorizon,
      rErgosphere: radii.rErgosphere,
      rIscoPro: radii.rIscoPro,
      rIscoRetro: radii.rIscoRetro,
      orbitMode: this.orbitMode,
      hasBallast: this.ship.hasBallast,
      canPenroseSplit,
      penroseBoosted: this.ship.penroseBoostTimer > 0,
      score: this.score,
      missionIndex: this.missionIndex,
      missionCount: MISSIONS.length,
      missionTitle,
      missionDesc,
      missionProgressText,
      isCounterUnstable,
    };
    this.bus.emit('game:telemetry', snapshot);
  }

  private toScreenX(xRg: number): number {
    return this.centerX + xRg * RG_PX * this.worldScale;
  }

  private toScreenY(yRg: number): number {
    return this.centerY + yRg * RG_PX * this.worldScale;
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
    this.drawWorld();
  }

  private drawWorld(): void {
    const radii = computeKerrRadii(this.spin);
    const pxPerRg = RG_PX * this.worldScale;

    this.drawSpacetimeGrid(radii.rHorizon, radii.rErgosphere, pxPerRg);
    this.drawRelativisticZones(radii, pxPerRg);
    this.drawTrailAndVfx();

    // Update spacecraft transform
    const sx = this.toScreenX(this.ship.x);
    const sy = this.toScreenY(this.ship.y);
    this.shipSprite.setPosition(sx, sy);
    // Sprite faces straight UP (-PI/2), so add +PI/2 to align nose with heading
    this.shipSprite.setRotation(this.ship.heading + Math.PI / 2);

    // Subtle attached ballast indicator tucked behind ship tail
    if (this.ship.hasBallast) {
      const tailDist = 14 * this.worldScale;
      this.shipBallastBadge
        .setVisible(true)
        .setPosition(sx - Math.cos(this.ship.heading) * tailDist, sy - Math.sin(this.ship.heading) * tailDist)
        .setRotation(this.simTime * 1.4);
    } else {
      this.shipBallastBadge.setVisible(false);
    }
  }

  private drawSpacetimeGrid(rHorizon: number, rErgo: number, pxPerRg: number): void {
    const g = this.gridGraphics;
    g.clear();

    const maxR = 11.4;
    const minR = rHorizon * 1.01;
    const numRings = 11;
    const numSpokes = 24;

    // 1. Concentric golden spacetime rings (subtly brighter near Ergosphere)
    for (let i = 0; i < numRings; i++) {
      const frac = i / (numRings - 1);
      const r = minR + frac * (maxR - minR);
      const nearErgo = Math.exp(-Math.pow((r - rErgo) / 1.4, 2));
      const alpha = 0.08 + nearErgo * 0.22;
      g.lineStyle(1, 0xf4c452, alpha);
      g.strokeCircle(this.centerX, this.centerY, r * pxPerRg);
    }

    // 2. Swirling Frame-Dragging radial geodesic lines!
    // Each spoke twists counter-clockwise (prograde) according to omega(r) * spin!
    const samples = 26;
    for (let s = 0; s < numSpokes; s++) {
      const baseAngle = (s / numSpokes) * Math.PI * 2;
      const isMajor = s % 3 === 0;
      g.lineStyle(isMajor ? 1.4 : 0.9, 0xf4c452, isMajor ? 0.34 : 0.16);
      g.beginPath();

      for (let k = 0; k <= samples; k++) {
        const t = k / samples;
        // Dense sampling near the black hole where frame-dragging twist is strongest
        const r = minR + Math.pow(t, 1.55) * (maxR - minR);
        // Frame dragging swirl angle (counter-clockwise on screen = negative angle)
        const omega = frameDraggingOmega(r, this.spin);
        const twist = -(omega * 1.85 + Math.sin(this.gridPhase + r * 0.4) * 0.03 * this.spin) - this.gridPhase * 0.12 * this.spin * (2.5 / (r + 0.8));
        const angle = baseAngle + twist;
        const px = this.centerX + Math.cos(angle) * r * pxPerRg;
        const py = this.centerY + Math.sin(angle) * r * pxPerRg;
        if (k === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.strokePath();
    }
  }

  private drawRelativisticZones(radii: ReturnType<typeof computeKerrRadii>, pxPerRg: number): void {
    const g = this.zoneGraphics;
    g.clear();

    // 1. Counter-Rotating ISCO (dashed coral-amber ring)
    const rRetroPx = radii.rIscoRetro * pxPerRg;
    const dashCount = 48;
    g.lineStyle(1.6, 0xf58a38, 0.55);
    for (let i = 0; i < dashCount; i += 2) {
      const a0 = (i / dashCount) * Math.PI * 2;
      const a1 = ((i + 1) / dashCount) * Math.PI * 2;
      g.beginPath();
      g.arc(this.centerX, this.centerY, rRetroPx, a0, a1, false);
      g.strokePath();
    }
    this.labelIscoRetro.setPosition(this.centerX, this.centerY - rRetroPx - 10);

    // 2. Co-Rotating ISCO (luminous cyan-gold ring)
    const rProPx = radii.rIscoPro * pxPerRg;
    g.lineStyle(2, 0x5ae4ff, 0.65);
    g.strokeCircle(this.centerX, this.centerY, rProPx);
    this.labelIscoPro.setPosition(this.centerX, this.centerY + rProPx + 11);

    // 3. Ergosphere (glowing golden oblate boundary — visible when spin > 0.02!)
    const rErgoPx = radii.rErgosphere * pxPerRg;
    const rHorPx = radii.rHorizon * pxPerRg;
    const oblateness = 1 - this.spin * 0.08; // subtle Kerr equatorial bulge

    if (this.spin > 0.02) {
      const pulse = 0.88 + 0.12 * Math.sin(this.simTime * 3.2);
      // Warm golden translucent fill inside Ergosphere
      g.fillStyle(0xf4c452, 0.16 * pulse);
      g.fillEllipse(this.centerX, this.centerY, rErgoPx * 2, rErgoPx * 2 * oblateness);

      // Glowing outer Ergosphere rim
      g.lineStyle(2.5, 0xffe18c, 0.85 * pulse);
      g.strokeEllipse(this.centerX, this.centerY, rErgoPx * 2, rErgoPx * 2 * oblateness);

      // Animated prograde swirl chevrons inside the Ergosphere showing forced rotation
      const chevCount = 6;
      const midR = (rHorPx + rErgoPx) * 0.52;
      g.lineStyle(1.6, 0xffe18c, 0.65);
      for (let i = 0; i < chevCount; i++) {
        const ang = (i / chevCount) * Math.PI * 2 - this.simTime * (1.2 + this.spin * 1.8);
        const cx = this.centerX + Math.cos(ang) * midR;
        const cy = this.centerY + Math.sin(ang) * midR * oblateness;
        const tanAng = ang - Math.PI / 2; // CCW direction
        const len = 6 * this.worldScale;
        g.beginPath();
        g.moveTo(cx - Math.cos(tanAng - 0.5) * len, cy - Math.sin(tanAng - 0.5) * len);
        g.lineTo(cx, cy);
        g.lineTo(cx - Math.cos(tanAng + 0.5) * len, cy - Math.sin(tanAng + 0.5) * len);
        g.strokePath();
      }
      this.labelErgo.setVisible(true).setPosition(this.centerX, this.centerY - Math.max(rErgoPx * oblateness, rProPx) - 12);
    } else {
      this.labelErgo.setVisible(false);
    }

    // 4. Kerr Black Hole (Dark Ellipsoid Event Horizon + Photon Ring)
    // Outer photon ring glow
    g.lineStyle(4, 0xffb84d, 0.35);
    g.strokeEllipse(this.centerX, this.centerY, (rHorPx + 3) * 2, (rHorPx + 3) * 2 * oblateness);
    g.lineStyle(1.8, 0xfff0c2, 0.9);
    g.strokeEllipse(this.centerX, this.centerY, (rHorPx + 1) * 2, (rHorPx + 1) * 2 * oblateness);

    // Pitch-black obsidian ellipsoid core
    g.fillStyle(0x020308, 1.0);
    g.fillEllipse(this.centerX, this.centerY, rHorPx * 2, rHorPx * 2 * oblateness);
    this.labelHorizon.setPosition(this.centerX, this.centerY).setVisible(rHorPx >= 24);
  }

  private drawTrailAndVfx(): void {
    const tg = this.trailGraphics;
    tg.clear();

    if (this.trailPoints.length > 1) {
      for (let i = 1; i < this.trailPoints.length; i++) {
        const p0 = this.trailPoints[i - 1];
        const p1 = this.trailPoints[i];
        const alpha = (i / this.trailPoints.length) * 0.8;
        const color = p1.boosted ? 0xffe18c : p1.retro ? 0xf58a38 : 0x5ae4ff;
        tg.lineStyle(p1.boosted ? 3.0 : 2.0, color, alpha);
        tg.beginPath();
        tg.moveTo(this.toScreenX(p0.x), this.toScreenY(p0.y));
        tg.lineTo(this.toScreenX(p1.x), this.toScreenY(p1.y));
        tg.strokePath();
      }
    }

    const vg = this.vfxGraphics;
    vg.clear();

    // Shockwaves
    for (const sw of this.shockwaves) {
      vg.lineStyle(2.5, sw.color, Math.max(0, sw.alpha));
      vg.strokeCircle(sw.x, sw.y, sw.radius);
    }

    // Thruster & Penrose particles
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      vg.fillStyle(p.color, a);
      vg.fillCircle(p.x, p.y, p.size * a);
    }

    // Penrose active golden aura around spacecraft
    if (this.ship.penroseBoostTimer > 0) {
      const sx = this.toScreenX(this.ship.x);
      const sy = this.toScreenY(this.ship.y);
      const pulse = 0.55 + 0.35 * Math.sin(this.simTime * 14);
      vg.lineStyle(2.2, 0xffe18c, pulse);
      vg.strokeCircle(sx, sy, 26 * this.worldScale);
    }

    // Touch drag-to-thrust diegetic vector guide
    if (this.pointerDown && this.screen === 'playing' && !this.paused) {
      vg.lineStyle(2, 0xf4c452, 0.55);
      vg.strokeCircle(this.pointerStartX, this.pointerStartY, 24);
      vg.beginPath();
      vg.moveTo(this.pointerStartX, this.pointerStartY);
      vg.lineTo(this.pointerCurrX, this.pointerCurrY);
      vg.strokePath();
      vg.fillStyle(0xffe18c, 0.85);
      vg.fillCircle(this.pointerCurrX, this.pointerCurrY, 6);
    }
  }
}
