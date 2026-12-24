import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import {
  clamp,
  computeStarMetrics,
  MAX_H,
  MAX_Z,
  MIN_H,
  MIN_Z,
  runHabitableZoneScan,
} from '../astrophysics';
import { EPOCHS, TUTORIAL_STEPS } from '../education';
import {
  GameScreen,
  HabitableScanResult,
  SaveData,
  ShockwaveState,
  SimulationSnapshot,
  StarMetrics,
  StarPhase,
} from '../types';
import { CosmosAudio } from '../audio';

interface GasParticle {
  angle: number;
  radiusNorm: number; // 0.15 to 1.05
  angularVel: number;
  radialJitter: number;
  size: number;
  kind: 'H' | 'He' | 'metal';
  scatterVel: number;
  alpha: number;
}

interface BgStar {
  xNorm: number;
  yNorm: number;
  size: number;
  twinklePhase: number;
  twinkleSpeed: number;
}

interface PulseRing {
  radius: number;
  maxRadius: number;
  alpha: number;
  color: number;
  lineWidth: number;
}

interface SupernovaSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highestEpoch: 0,
  unlockedMaxZ: 0.0,
  starsForged: 0,
  habitableWorldsFound: 0,
  bestScore: 0,
  seenWizards: [],
  tutorialCompleted: false,
};

export class CosmosScene extends Phaser.Scene {
  public eventsBus = new EventEmitter();
  private audio!: CosmosAudio;

  // Layout state
  private centerX = 640;
  private centerY = 360;
  private simRadius = 210;

  // Simulation state
  private screen: GameScreen = 'title';
  private phase: StarPhase = 'nebula';
  private epochIndex = 0;
  private sandboxMode = false;
  private score = 0;
  private starsForged = 0;
  private habitableWorldsFound = 0;
  private shockwavesCountered = 0;

  private metallicity = 0.0;
  private unlockedMaxZ = 0.0;
  private hydrogenRatio = 0.75;
  private cloudStability = 100;
  private starAgeFraction = 0;
  private collapseProgress = 0;
  private supernovaTimer = 0;
  private simTime = 0;
  private paused = false;

  private metrics: StarMetrics = computeStarMetrics(0, 0.75);
  private scanResult: HabitableScanResult | null = null;
  private scanning = false;
  private scanProgress = 0;

  private shockwave: ShockwaveState = {
    active: false,
    progress: 0,
    intensity: 0.75,
    angle: 0.4,
    cooldown: 16,
    warningAnnounced: false,
  };

  // Educational state
  private tutorialStepIndex = -1;
  private activeWizardId: string | null = null;
  private seenWizards = new Set<string>();
  private tutorialCompleted = false;
  private hasAdjustedRatioInTutorial = false;

  // Visual objects
  private bgImage?: Phaser.GameObjects.Image;
  private nebulaGlow?: Phaser.GameObjects.Image;
  private starCoreGlow?: Phaser.GameObjects.Image;
  private starHaloGlow?: Phaser.GameObjects.Image;
  private gfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;

  private gasParticles: GasParticle[] = [];
  private bgStars: BgStar[] = [];
  private pulseRings: PulseRing[] = [];
  private supernovaSparks: SupernovaSpark[] = [];

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private lastEmitTime = 0;
  private currentSave: SaveData = structuredClone(DEFAULT_SAVE);
  private onPersistCallback?: (save: SaveData) => void;

  constructor() {
    super({ key: 'CosmosScene' });
  }

  public bindServices(
    audio: CosmosAudio,
    initialSave: SaveData,
    onPersist: (save: SaveData) => void
  ): void {
    this.audio = audio;
    this.currentSave = { ...structuredClone(DEFAULT_SAVE), ...initialSave };
    this.onPersistCallback = onPersist;
    this.seenWizards = new Set(this.currentSave.seenWizards || []);
    this.tutorialCompleted = Boolean(this.currentSave.tutorialCompleted);
  }

  preload(): void {
    this.load.image('bg_cosmos', 'assets/bg_primordial_cosmos.png');
  }

  create(): void {
    this.paused = false;
    this.simTime = 0;
    this.pulseRings = [];
    this.supernovaSparks = [];

    // Generate soft radial glow texture (power-of-two 256x256 for crisp mipmapping)
    if (!this.textures.exists('glow_radial')) {
      const tex = this.textures.createCanvas('glow_radial', 256, 256);
      if (tex) {
        const ctx = tex.getContext();
        const grad = ctx.createRadialGradient(128, 128, 2, 128, 128, 128);
        grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
        grad.addColorStop(0.22, 'rgba(224, 246, 255, 0.85)');
        grad.addColorStop(0.55, 'rgba(56, 189, 248, 0.28)');
        grad.addColorStop(1.0, 'rgba(14, 165, 233, 0.0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);
        tex.refresh();
      }
    }

    // Background image
    if (this.textures.exists('bg_cosmos')) {
      this.bgImage = this.add.image(0, 0, 'bg_cosmos').setOrigin(0.5, 0.5).setAlpha(0.72);
    }

    // Primary vector graphics layer
    this.gfx = this.add.graphics();

    // Additive glow sprites
    this.nebulaGlow = this.add
      .image(this.centerX, this.centerY, 'glow_radial')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.32);

    this.starHaloGlow = this.add
      .image(this.centerX, this.centerY, 'glow_radial')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0);

    this.starCoreGlow = this.add
      .image(this.centerX, this.centerY, 'glow_radial')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0);

    // Foreground scanner / shockwave overlay layer
    this.overlayGfx = this.add.graphics();

    this.initStarfield();
    this.initGasParticles();
    this.updateLayout(this.scale.width, this.scale.height);

    // Direct canvas interaction: clicking/tapping the nebula stabilizes during shockwaves or ripples gas
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.activeWizardId) return;
      this.audio?.unlockAndStartBgm();
      const dx = pointer.x - this.centerX;
      const dy = pointer.y - this.centerY;
      const dist = Math.hypot(dx, dy);
      if (dist <= this.simRadius * 1.45) {
        if (this.shockwave.active || this.cloudStability < 98) {
          this.stabilizeCloud();
        } else {
          this.spawnPulseRing(0x38bdf8, this.simRadius * 0.75, 2);
          this.audio?.playUiClick();
        }
      }
    });

    // Keyboard shortcuts (Space = Ignite/Stabilize, Enter = Ignite/Seed, Arrows/AD = tune sliders)
    this.input.keyboard?.on('keydown-SPACE', () => {
      if (this.screen !== 'playing' || this.activeWizardId) return;
      if (this.shockwave.active || this.cloudStability < 90) {
        this.stabilizeCloud();
      } else if (this.phase === 'nebula') {
        this.igniteStar();
      } else if (this.phase === 'star') {
        this.triggerSeedNebula();
      }
    });
    this.input.keyboard?.on('keydown-ENTER', () => {
      if (this.screen !== 'playing' || this.activeWizardId) return;
      if (this.phase === 'nebula') {
        this.igniteStar();
      } else if (this.phase === 'star') {
        this.triggerSeedNebula();
      }
    });
    this.input.keyboard?.on('keydown-RIGHT', () => {
      if (this.screen !== 'playing' || this.activeWizardId || this.phase !== 'nebula') return;
      if (this.unlockedMaxZ > 0) {
        this.setMetallicity(this.metallicity + 0.001);
      } else {
        this.setHydrogenRatio(this.hydrogenRatio + 0.01);
      }
    });
    this.input.keyboard?.on('keydown-LEFT', () => {
      if (this.screen !== 'playing' || this.activeWizardId || this.phase !== 'nebula') return;
      if (this.unlockedMaxZ > 0) {
        this.setMetallicity(this.metallicity - 0.001);
      } else {
        this.setHydrogenRatio(this.hydrogenRatio - 0.01);
      }
    });
    this.input.keyboard?.on('keydown-D', () => {
      if (this.screen !== 'playing' || this.activeWizardId || this.phase !== 'nebula') return;
      this.setHydrogenRatio(this.hydrogenRatio + 0.01);
    });
    this.input.keyboard?.on('keydown-A', () => {
      if (this.screen !== 'playing' || this.activeWizardId || this.phase !== 'nebula') return;
      this.setHydrogenRatio(this.hydrogenRatio - 0.01);
    });

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.updateLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
    });

    this.metrics = computeStarMetrics(this.metallicity, this.hydrogenRatio);
    this.emitSnapshot(true);
    this.eventsBus.emit('scene_ready');
  }

  private initStarfield(): void {
    this.bgStars = [];
    for (let i = 0; i < 95; i++) {
      this.bgStars.push({
        xNorm: Math.random(),
        yNorm: Math.random(),
        size: 0.7 + Math.random() * 1.6,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.7 + Math.random() * 1.8,
      });
    }
  }

  private initGasParticles(): void {
    this.gasParticles = [];
    const count = 210;
    for (let i = 0; i < count; i++) {
      const r = 0.14 + Math.pow(Math.random(), 0.72) * 0.92;
      const kind: 'H' | 'He' | 'metal' =
        i % 10 === 0 ? 'metal' : i % 4 === 0 ? 'He' : 'H';
      this.gasParticles.push({
        angle: Math.random() * Math.PI * 2,
        radiusNorm: r,
        angularVel: (0.16 + (1 - r) * 0.45) * (Math.random() > 0.08 ? 1 : -0.6),
        radialJitter: Math.random() * Math.PI * 2,
        size: kind === 'metal' ? 2.4 : 1.5 + Math.random() * 2.2,
        kind,
        scatterVel: 0,
        alpha: 0.42 + Math.random() * 0.5,
      });
    }
  }

  private updateLayout(width: number, height: number): void {
    const w = Math.max(320, width);
    const h = Math.max(320, height);

    if (this.bgImage) {
      this.bgImage.setPosition(w * 0.5, h * 0.5);
      const scaleX = w / this.bgImage.width;
      const scaleY = h / this.bgImage.height;
      this.bgImage.setScale(Math.max(scaleX, scaleY));
    }

    if (w >= 960) {
      // Desktop wide: left lab deck ~310px, right objective card ~270px
      this.centerX = w * 0.52;
      this.centerY = h * 0.51;
      this.simRadius = Math.min((w - 600) * 0.42, (h - 120) * 0.40, 235);
    } else if (w >= 680 && h >= 480) {
      // Editor pane / tablet
      this.centerX = w * 0.63;
      this.centerY = h * 0.49;
      this.simRadius = Math.min((w - 310) * 0.40, (h - 120) * 0.38, 195);
    } else if (h > w) {
      // Portrait phone: bottom deck occupies lower ~43%, top bar ~56px
      this.centerX = w * 0.5;
      this.centerY = Math.max(155, h * 0.29);
      this.simRadius = Math.min(w * 0.36, h * 0.175, 145);
    } else {
      // Landscape phone: left compact deck ~260px
      this.centerX = 265 + (w - 265) * 0.5;
      this.centerY = h * 0.54;
      this.simRadius = Math.min((w - 285) * 0.37, (h - 72) * 0.37, 130);
    }
    this.simRadius = Math.max(85, this.simRadius);

    this.nebulaGlow?.setPosition(this.centerX, this.centerY);
    this.starHaloGlow?.setPosition(this.centerX, this.centerY);
    this.starCoreGlow?.setPosition(this.centerX, this.centerY);
  }

  // ---- Public Game Actions ----

  public startNewGame(continueProgress = false): void {
    this.audio?.unlockAndStartBgm();
    this.audio?.playUiClick();

    this.screen = 'playing';
    this.phase = 'nebula';
    this.cloudStability = 100;
    this.starAgeFraction = 0;
    this.scanResult = null;
    this.scanning = false;
    this.scanProgress = 0;
    this.shockwave = {
      active: false,
      progress: 0,
      intensity: 0.7,
      angle: 0.4,
      cooldown: 19,
      warningAnnounced: false,
    };

    if (continueProgress && this.currentSave.highestEpoch > 0) {
      this.epochIndex = Math.min(EPOCHS.length - 1, this.currentSave.highestEpoch);
      this.unlockedMaxZ = Math.max(
        EPOCHS[this.epochIndex].maxMetallicityZ,
        this.currentSave.unlockedMaxZ
      );
      this.metallicity = Math.min(this.unlockedMaxZ, EPOCHS[this.epochIndex].targetMinZ);
      this.starsForged = this.currentSave.starsForged;
      this.habitableWorldsFound = this.currentSave.habitableWorldsFound;
      this.score = this.currentSave.bestScore;
      this.sandboxMode = this.currentSave.habitableWorldsFound > 0;
      this.tutorialStepIndex = -1;
    } else {
      this.epochIndex = 0;
      this.sandboxMode = false;
      this.unlockedMaxZ = EPOCHS[0].maxMetallicityZ;
      this.metallicity = 0.0;
      this.hydrogenRatio = 0.75;
      this.score = 0;
      this.starsForged = 0;
      this.habitableWorldsFound = 0;
      this.shockwavesCountered = 0;
      this.hasAdjustedRatioInTutorial = false;
      this.tutorialStepIndex = 0;
      this.activeWizardId = null;
    }

    this.metrics = computeStarMetrics(this.metallicity, this.hydrogenRatio);
    this.emitSnapshot(true);
  }

  public setMetallicity(z: number): void {
    const cap = this.sandboxMode ? MAX_Z : this.unlockedMaxZ;
    const nextZ = clamp(z, MIN_Z, cap);
    if (Math.abs(nextZ - this.metallicity) < 0.00001) return;
    this.metallicity = Math.round(nextZ * 10000) / 10000;
    this.metrics = computeStarMetrics(this.metallicity, this.hydrogenRatio);
    this.audio?.playSliderTick(this.metallicity / MAX_Z);

    // Tutorial step 4 completion: player dragged Metallicity slider in Epoch 2
    if (this.tutorialStepIndex === 3 && this.metallicity >= 0.001) {
      this.tutorialStepIndex = -1;
      this.tutorialCompleted = true;
      this.persistProgress();
    }
    this.emitSnapshot(true);
  }

  public setHydrogenRatio(h: number): void {
    const nextH = clamp(h, MIN_H, MAX_H);
    if (Math.abs(nextH - this.hydrogenRatio) < 0.0005) return;
    this.hydrogenRatio = Math.round(nextH * 1000) / 1000;
    this.metrics = computeStarMetrics(this.metallicity, this.hydrogenRatio);
    this.audio?.playSliderTick((this.hydrogenRatio - MIN_H) / (MAX_H - MIN_H));

    if (this.tutorialStepIndex === 0 && !this.hasAdjustedRatioInTutorial) {
      this.hasAdjustedRatioInTutorial = true;
      this.tutorialStepIndex = 1;
    }
    this.emitSnapshot(true);
  }

  public igniteStar(): void {
    if (this.screen !== 'playing' || this.phase !== 'nebula') return;
    this.audio?.unlockAndStartBgm();

    if (this.cloudStability < 20) {
      // Cloud too scattered — gently restore a little and prompt stabilize
      this.stabilizeCloud();
      return;
    }

    this.phase = 'collapsing';
    this.collapseProgress = 0;
    this.starAgeFraction = 0;
    this.scanResult = null;
    this.scanning = false;
    this.scanProgress = 0;

    // If a shockwave was incoming, clever timed ignition neutralizes it!
    if (this.shockwave.active) {
      this.shockwave.active = false;
      this.shockwave.cooldown = 18;
      this.score += 150;
      this.shockwavesCountered += 1;
    }

    this.metrics = computeStarMetrics(this.metallicity, this.hydrogenRatio);
    this.audio?.playIgnite(this.metrics.starMassSolar);
    this.spawnPulseRing(this.metrics.glowColorHex, this.simRadius * 1.15, 3);

    if (this.tutorialStepIndex <= 1 && this.tutorialStepIndex >= 0) {
      this.tutorialStepIndex = 2;
    }
    this.emitSnapshot(true);
  }

  public stabilizeCloud(): void {
    if (this.screen !== 'playing') return;
    this.audio?.unlockAndStartBgm();
    this.audio?.playStabilize();

    this.cloudStability = clamp(this.cloudStability + 38, 0, 100);
    for (const p of this.gasParticles) {
      p.scatterVel *= 0.25;
      p.radiusNorm = clamp(p.radiusNorm * 0.9, 0.14, 1.0);
    }

    if (this.shockwave.active) {
      this.shockwave.active = false;
      this.shockwave.progress = 0;
      this.shockwave.cooldown = 16 + Math.random() * 8;
      this.shockwavesCountered += 1;
      this.score += 120;
      this.spawnPulseRing(0x38bdf8, this.simRadius * 1.45, 4);
      this.spawnPulseRing(0xfef08a, this.simRadius * 1.1, 2);
    } else {
      this.spawnPulseRing(0x38bdf8, this.simRadius * 0.95, 2.5);
    }
    this.emitSnapshot(true);
  }

  public triggerHabitableScan(): void {
    if (this.screen !== 'playing' || this.phase !== 'star') return;
    if (this.epochIndex < 2 && !this.sandboxMode) return;
    if (this.scanning) return;

    this.audio?.unlockAndStartBgm();
    this.audio?.playUiClick();
    this.scanning = true;
    this.scanProgress = 0;
    this.scanResult = null;
    this.emitSnapshot(true);
  }

  public triggerSeedNebula(): void {
    if (this.screen !== 'playing' || this.phase !== 'star') return;
    this.audio?.unlockAndStartBgm();
    this.beginSupernova();
  }

  public dismissWizard(): void {
    this.audio?.playUiClick();
    if (this.activeWizardId) {
      this.seenWizards.add(this.activeWizardId);
      this.activeWizardId = null;
      this.persistProgress();
      this.emitSnapshot(true);
    }
  }

  public skipTutorial(): void {
    this.audio?.playUiClick();
    this.tutorialStepIndex = -1;
    this.tutorialCompleted = true;
    this.persistProgress();
    this.emitSnapshot(true);
  }

  public replayTutorial(): void {
    this.audio?.playUiClick();
    this.tutorialStepIndex = 0;
    this.hasAdjustedRatioInTutorial = false;
    this.emitSnapshot(true);
  }

  public triggerShockwaveNow(): void {
    if (this.screen !== 'playing' || this.phase !== 'nebula') return;
    this.shockwave.active = true;
    this.shockwave.progress = 0;
    this.shockwave.intensity = 0.85;
    this.shockwave.angle = Math.random() * Math.PI * 2;
    this.shockwave.warningAnnounced = true;
    this.audio?.playShockwaveWarning();
    if (!this.seenWizards.has('shockwave')) {
      this.triggerWizard('shockwave', false);
    }
    this.emitSnapshot(true);
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public sim(seconds: number): void {
    const dt = 1 / 60;
    const steps = Math.max(1, Math.round(seconds / dt));
    for (let i = 0; i < steps; i++) {
      this.stepSimulation(dt);
    }
    this.renderCosmos();
    this.emitSnapshot(true);
  }

  public getSnapshot(): SimulationSnapshot {
    return {
      screen: this.screen,
      phase: this.phase,
      epochIndex: this.epochIndex,
      sandboxMode: this.sandboxMode,
      score: this.score,
      starsForged: this.starsForged,
      habitableWorldsFound: this.habitableWorldsFound,
      metallicity: this.metallicity,
      unlockedMaxZ: this.sandboxMode ? MAX_Z : this.unlockedMaxZ,
      hydrogenRatio: this.hydrogenRatio,
      cloudStability: Math.round(this.cloudStability),
      starAgeFraction: this.starAgeFraction,
      shockwave: { ...this.shockwave },
      metrics: { ...this.metrics },
      scanResult: this.scanResult,
      scanProgress: this.scanProgress,
      scanning: this.scanning,
      tutorialStepIndex: this.tutorialStepIndex,
      activeWizardId: this.activeWizardId,
      shockwavesCountered: this.shockwavesCountered,
      muted: this.audio ? this.audio.isMuted() : false,
    };
  }

  // ---- Internal Simulation Loop ----

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    if (!this.paused) {
      this.stepSimulation(dt);
    }
    this.renderCosmos();

    this.lastEmitTime += dt;
    if (this.lastEmitTime >= 0.12) {
      this.lastEmitTime = 0;
      this.emitSnapshot(false);
    }
  }

  private stepSimulation(dt: number): void {
    this.simTime += dt;

    // Gentle ambient particle swirl even on Title screen
    const coolingScale = 1.0 - (this.metrics.coolingEfficiency / 100) * 0.42;
    for (const p of this.gasParticles) {
      p.angle += p.angularVel * dt * (this.phase === 'collapsing' ? 3.5 : 1.0);
      if (this.phase === 'collapsing') {
        p.radiusNorm = Math.max(0.02, p.radiusNorm - dt * 0.72);
      } else if (this.phase === 'nebula') {
        const targetMax = 0.22 + coolingScale * 0.85;
        if (p.scatterVel > 0.001) {
          p.radiusNorm += p.scatterVel * dt;
          p.scatterVel *= Math.max(0, 1 - dt * 2.2);
        } else {
          // Drift smoothly back toward cloud radius
          if (p.radiusNorm > targetMax) {
            p.radiusNorm -= dt * 0.16;
          }
        }
      }
    }

    // Update pulse rings
    for (let i = this.pulseRings.length - 1; i >= 0; i--) {
      const r = this.pulseRings[i];
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 4.5) + dt * 40;
      r.alpha -= dt * 1.15;
      if (r.alpha <= 0.01) {
        this.pulseRings.splice(i, 1);
      }
    }

    // Update supernova sparks
    for (let i = this.supernovaSparks.length - 1; i >= 0; i--) {
      const s = this.supernovaSparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= Math.max(0, 1 - dt * 1.2);
      s.vy *= Math.max(0, 1 - dt * 1.2);
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.supernovaSparks.splice(i, 1);
      }
    }

    // Orbit scanned exoplanets
    if (this.scanResult) {
      for (const pl of this.scanResult.planets) {
        pl.angle += pl.speed * dt * 0.6;
      }
    }

    if (this.screen !== 'playing' || this.activeWizardId) return;

    // Collapsing phase -> Star ignition
    if (this.phase === 'collapsing') {
      this.collapseProgress += dt * 1.15;
      if (this.collapseProgress >= 1) {
        this.phase = 'star';
        this.starAgeFraction = 0;
        this.starsForged += 1;
        this.score += 250;
        this.cameras.main.shake(180, 0.004);
        this.spawnPulseRing(this.metrics.coreColorHex, this.simRadius * 1.35, 3);
        this.persistProgress();
        this.emitSnapshot(true);
      }
      return;
    }

    // Active Star phase
    if (this.phase === 'star') {
      // Short-lived Pop III titans age noticeably faster than 10 Gyr Sun-like stars!
      const ageSpeed =
        this.metrics.starMassSolar >= 80
          ? 0.065
          : this.metrics.starMassSolar >= 20
            ? 0.038
            : this.metrics.starMassSolar >= 5
              ? 0.02
              : 0.006;

      this.starAgeFraction = Math.min(1, this.starAgeFraction + dt * ageSpeed);

      if (this.scanning) {
        this.scanProgress += dt * 0.75;
        if (this.scanProgress >= 1) {
          this.scanning = false;
          this.scanProgress = 1;
          this.scanResult = runHabitableZoneScan(this.metrics);
          this.audio?.playScanChime(this.scanResult.isHabitable);
          this.score += this.scanResult.isHabitable ? 500 : 180;
          if (this.scanResult.isHabitable) {
            this.habitableWorldsFound += 1;
            if (this.epochIndex === EPOCHS.length - 1 && !this.sandboxMode) {
              this.sandboxMode = true;
              this.unlockedMaxZ = MAX_Z;
              this.audio?.playEpochUnlock();
              this.triggerWizard('mission_complete', false);
            }
          }
          this.persistProgress();
          this.emitSnapshot(true);
        }
      }

      // Massive Population III stars auto-detonate when age reaches 100%
      if (this.starAgeFraction >= 1 && this.metrics.starMassSolar >= 25) {
        this.beginSupernova();
      }
      return;
    }

    // Supernova seeding phase
    if (this.phase === 'supernova') {
      this.supernovaTimer += dt;
      if (this.supernovaTimer >= 1.55) {
        this.finishSupernovaAndReturnToNebula();
      }
      return;
    }

    // Nebula phase: Shockwave disruptions (enabled after first star or after tutorial step 2)
    if (this.phase === 'nebula' && (this.epochIndex >= 1 || this.starsForged >= 1)) {
      if (!this.shockwave.active) {
        this.shockwave.cooldown -= dt;
        // Slowly recover stability when calm
        this.cloudStability = clamp(this.cloudStability + dt * 2.5, 0, 100);
        if (this.shockwave.cooldown <= 0) {
          this.triggerShockwaveNow();
        }
      } else {
        this.shockwave.progress += dt * 0.22;
        if (this.shockwave.progress >= 1) {
          // Shockwave impacts the unignited nebula!
          this.shockwave.active = false;
          this.shockwave.progress = 0;
          this.shockwave.cooldown = 16 + Math.random() * 8;
          this.cloudStability = clamp(this.cloudStability - 32, 10, 100);
          this.cameras.main.shake(220, 0.006);
          this.spawnPulseRing(0x0ea5e9, this.simRadius * 1.4, 3.5);
          for (const p of this.gasParticles) {
            p.scatterVel = 0.4 + Math.random() * 0.65;
          }
          this.emitSnapshot(true);
        }
      }
    }
  }

  private beginSupernova(): void {
    this.phase = 'supernova';
    this.supernovaTimer = 0;
    this.scanning = false;
    this.audio?.playSupernova();
    this.cameras.main.shake(320, 0.009);

    this.spawnPulseRing(0xffffff, this.simRadius * 1.7, 5);
    this.spawnPulseRing(0x38bdf8, this.simRadius * 1.5, 3.5);
    this.spawnPulseRing(0xfbbf24, this.simRadius * 1.25, 2.5);

    // Burst heavy-element seeding sparks
    for (let i = 0; i < 65; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 210;
      this.supernovaSparks.push({
        x: this.centerX,
        y: this.centerY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0,
        maxLife: 1.0 + Math.random() * 0.7,
        color: i % 3 === 0 ? 0xfbbf24 : i % 3 === 1 ? 0x38bdf8 : 0xe0f2fe,
        size: 2 + Math.random() * 2.5,
      });
    }
    this.emitSnapshot(true);
  }

  private finishSupernovaAndReturnToNebula(): void {
    this.phase = 'nebula';
    this.starAgeFraction = 0;
    this.cloudStability = 100;
    this.scanResult = null;
    this.scanning = false;

    // Reset gas particles smoothly
    for (const p of this.gasParticles) {
      p.radiusNorm = 0.16 + Math.pow(Math.random(), 0.72) * 0.88;
      p.scatterVel = 0;
    }

    // Seed heavy elements & check epoch progression
    const currentEpoch = EPOCHS[this.epochIndex];
    const metRequirements =
      this.metrics.metallicity >= currentEpoch.targetMinZ - 0.0001 &&
      this.metrics.starMassSolar <= currentEpoch.targetMaxMassSolar + 0.5 &&
      (!currentEpoch.requireScan || this.scanResult !== null || this.epochIndex === 2);

    this.score += 300;

    if (this.epochIndex < EPOCHS.length - 1 && metRequirements) {
      this.epochIndex += 1;
      const nextEpoch = EPOCHS[this.epochIndex];
      this.unlockedMaxZ = Math.max(this.unlockedMaxZ, nextEpoch.maxMetallicityZ);
      this.audio?.playEpochUnlock();
      if (this.tutorialStepIndex === 2) {
        this.tutorialStepIndex = 3;
      }
      this.triggerWizard(nextEpoch.wizardId, false);
    } else {
      // Still raise unlockedMaxZ gently up to current epoch cap
      this.unlockedMaxZ = Math.min(
        MAX_Z,
        Math.max(this.unlockedMaxZ, currentEpoch.maxMetallicityZ)
      );
    }

    this.persistProgress();
    this.emitSnapshot(true);
  }

  private triggerWizard(wizardId: string, force: boolean): void {
    if (!force && this.seenWizards.has(wizardId)) return;
    this.activeWizardId = wizardId;
    this.emitSnapshot(true);
  }

  private spawnPulseRing(color: number, maxRadius: number, lineWidth: number): void {
    this.pulseRings.push({
      radius: 16,
      maxRadius,
      alpha: 0.95,
      color,
      lineWidth,
    });
  }

  private persistProgress(): void {
    this.currentSave = {
      schemaVersion: 1,
      highestEpoch: Math.max(this.currentSave.highestEpoch, this.epochIndex),
      unlockedMaxZ: Math.max(this.currentSave.unlockedMaxZ, this.unlockedMaxZ),
      starsForged: Math.max(this.currentSave.starsForged, this.starsForged),
      habitableWorldsFound: Math.max(
        this.currentSave.habitableWorldsFound,
        this.habitableWorldsFound
      ),
      bestScore: Math.max(this.currentSave.bestScore, this.score),
      seenWizards: Array.from(this.seenWizards),
      tutorialCompleted: this.tutorialCompleted,
    };
    this.onPersistCallback?.(this.currentSave);
  }

  private emitSnapshot(force: boolean): void {
    void force;
    this.eventsBus.emit('state_update', this.getSnapshot());
  }

  // ---- Radiant Vector Cosmos Renderer ----

  private renderCosmos(): void {
    const g = this.gfx;
    const og = this.overlayGfx;
    g.clear();
    og.clear();

    const w = this.scale.width;
    const h = this.scale.height;
    const cx = this.centerX;
    const cy = this.centerY;
    const R = this.simRadius;

    // 1. Twinkling background vector stars
    for (const s of this.bgStars) {
      const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(this.simTime * s.twinkleSpeed + s.twinklePhase));
      g.fillStyle(0xe0f2fe, a);
      g.fillCircle(s.xNorm * w, s.yNorm * h, s.size);
    }

    // 2. Astrophysics coordinate reticle rings
    g.lineStyle(1, 0x38bdf8, 0.13);
    g.strokeCircle(cx, cy, R * 0.45);
    g.strokeCircle(cx, cy, R * 0.85);
    g.strokeCircle(cx, cy, R * 1.22);

    // Subtle crosshairs & degree ticks
    g.lineStyle(1, 0x7dd3fc, 0.1);
    g.lineBetween(cx - R * 1.32, cy, cx + R * 1.32, cy);
    g.lineBetween(cx, cy - R * 1.32, cx, cy + R * 1.32);

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const r1 = R * 1.18;
      const r2 = R * 1.25;
      g.lineStyle(1.2, 0x38bdf8, 0.22);
      g.lineBetween(
        cx + Math.cos(ang) * r1,
        cy + Math.sin(ang) * r1,
        cx + Math.cos(ang) * r2,
        cy + Math.sin(ang) * r2
      );
    }

    // 3. Nebula gas particles (visible during nebula & collapsing)
    const metalVisFrac = clamp(this.metallicity / MAX_Z, 0, 1);
    if (this.phase === 'nebula' || this.phase === 'collapsing') {
      const cloudCompression = 1.0 - (this.metrics.coolingEfficiency / 100) * 0.34;
      const visualCloudR = R * (0.72 + cloudCompression * 0.34);

      this.nebulaGlow?.setVisible(true);
      this.nebulaGlow?.setTint(this.metrics.glowColorHex);
      const glowScale = (visualCloudR * 2.5) / 256;
      this.nebulaGlow?.setScale(glowScale);
      this.nebulaGlow?.setAlpha(0.28 + 0.06 * Math.sin(this.simTime * 2.2));

      this.starCoreGlow?.setAlpha(this.phase === 'collapsing' ? this.collapseProgress * 0.9 : 0);
      this.starHaloGlow?.setAlpha(0);

      for (let i = 0; i < this.gasParticles.length; i++) {
        const p = this.gasParticles[i];
        // Show golden/violet metal dust specks proportionally to Z
        if (p.kind === 'metal' && i / this.gasParticles.length > metalVisFrac * 1.15) {
          continue;
        }
        const wobble = Math.sin(this.simTime * 1.8 + p.radialJitter) * 6;
        const rad = p.radiusNorm * visualCloudR + wobble;
        const px = cx + Math.cos(p.angle) * rad;
        const py = cy + Math.sin(p.angle) * rad * 0.88;

        const color =
          p.kind === 'metal'
            ? 0xfbbf24
            : p.kind === 'He'
              ? 0xe0f2fe
              : 0x38bdf8;
        g.fillStyle(color, p.alpha);
        g.fillCircle(px, py, p.size);
      }

      // Inner proto-core condensation glow
      const coreR = this.phase === 'collapsing' ? 14 + this.collapseProgress * 26 : 10 + (1 - cloudCompression) * 14;
      g.fillStyle(0xe0f2fe, 0.35);
      g.fillCircle(cx, cy, coreR);
    }

    // 4. Formed Star & Animated Radiant Corona
    if (this.phase === 'star') {
      this.nebulaGlow?.setVisible(false);

      // Visual radius reflects star mass: ~200 M_sun Blue Titan is massive; 1 M_sun is compact & cozy
      const massNorm = clamp(Math.log10(Math.max(0.8, this.metrics.starMassSolar)) / 2.35, 0.05, 1);
      const starR = R * (0.16 + massNorm * 0.34);
      const pulse = 1 + 0.025 * Math.sin(this.simTime * (this.metrics.starMassSolar > 40 ? 6.5 : 2.6));
      const drawR = starR * pulse;

      // Halo + Core additive glows
      this.starHaloGlow?.setTint(this.metrics.glowColorHex);
      this.starHaloGlow?.setScale((drawR * 5.2) / 256);
      this.starHaloGlow?.setAlpha(0.58 + 0.08 * Math.sin(this.simTime * 3.1));

      this.starCoreGlow?.setTint(this.metrics.coreColorHex);
      this.starCoreGlow?.setScale((drawR * 2.7) / 256);
      this.starCoreGlow?.setAlpha(0.92);

      // Radiant starburst spikes for electric-white-blue vector aesthetic
      const spikeLen = drawR * (1.8 + massNorm * 0.85);
      g.lineStyle(2.2, this.metrics.coreColorHex, 0.55);
      g.lineBetween(cx - spikeLen, cy, cx + spikeLen, cy);
      g.lineBetween(cx, cy - spikeLen, cx, cy + spikeLen);
      g.lineStyle(1.4, this.metrics.glowColorHex, 0.35);
      const diag = spikeLen * 0.62;
      g.lineBetween(cx - diag, cy - diag, cx + diag, cy + diag);
      g.lineBetween(cx - diag, cy + diag, cx + diag, cy - diag);

      // Layered plasma rings
      g.fillStyle(this.metrics.glowColorHex, 0.32);
      g.fillCircle(cx, cy, drawR * 1.18);
      g.fillStyle(this.metrics.coreColorHex, 0.96);
      g.fillCircle(cx, cy, drawR);
      g.fillStyle(0xffffff, 0.85);
      g.fillCircle(cx, cy, drawR * 0.72);

      // Animated coronal prominence arcs
      for (let i = 0; i < 4; i++) {
        const startA = this.simTime * (0.55 + i * 0.12) + i * 1.57;
        g.lineStyle(2, this.metrics.glowColorHex, 0.55);
        g.beginPath();
        g.arc(cx, cy, drawR * (1.08 + i * 0.05), startA, startA + 0.85, false);
        g.strokePath();
      }
    }

    // 5. Supernova Seeding Flash & Sparks
    if (this.phase === 'supernova') {
      const flashAlpha = Math.max(0, 1 - this.supernovaTimer * 1.1);
      this.starHaloGlow?.setTint(0x38bdf8);
      this.starHaloGlow?.setScale((R * (1.5 + this.supernovaTimer * 3.5)) / 256);
      this.starHaloGlow?.setAlpha(flashAlpha * 0.85);
      this.starCoreGlow?.setAlpha(flashAlpha);

      for (const s of this.supernovaSparks) {
        const a = Math.max(0, 1 - s.life / s.maxLife);
        og.fillStyle(s.color, a);
        og.fillCircle(s.x, s.y, s.size);
      }
    }

    // 6. Habitable Zone Radar Sweep & Orbital Bands
    if (this.phase === 'star' && (this.scanning || this.scanResult)) {
      const hzInnerR = R * 0.54;
      const hzOuterR = R * 0.76;

      if (this.scanning) {
        const sweepAngle = this.scanProgress * Math.PI * 2 - Math.PI / 2;
        og.fillStyle(0x22d3ee, 0.14);
        og.slice(cx, cy, R * 1.15, sweepAngle - 0.55, sweepAngle, false);
        og.fillPath();
        og.lineStyle(2.5, 0x38bdf8, 0.9);
        og.lineBetween(
          cx,
          cy,
          cx + Math.cos(sweepAngle) * R * 1.15,
          cy + Math.sin(sweepAngle) * R * 1.15
        );
      }

      if (this.scanResult) {
        const hzColor = this.scanResult.isHabitable ? 0x34d399 : 0x38bdf8;
        // Inner scorched orbit ring
        og.lineStyle(1.4, 0xf97316, 0.4);
        og.strokeCircle(cx, cy, R * 0.34);

        // Glowing Habitable ("Goldilocks") Zone band
        og.lineStyle(hzOuterR - hzInnerR, hzColor, this.scanResult.isHabitable ? 0.18 : 0.09);
        og.strokeCircle(cx, cy, (hzInnerR + hzOuterR) * 0.5);
        og.lineStyle(1.8, hzColor, 0.75);
        og.strokeCircle(cx, cy, hzInnerR);
        og.strokeCircle(cx, cy, hzOuterR);

        // Outer frozen orbit ring
        og.lineStyle(1.2, 0x93c5fd, 0.35);
        og.strokeCircle(cx, cy, R * 0.88);

        // Orbiting exoplanet candidates
        for (const pl of this.scanResult.planets) {
          const orbitR = R * pl.orbitRadiusNorm;
          const px = cx + Math.cos(pl.angle) * orbitR;
          const py = cy + Math.sin(pl.angle) * orbitR;
          const pColor =
            pl.type === 'Temperate Rocky'
              ? 0x34d399
              : pl.type === 'Scorched Rock'
                ? 0xfb923c
                : pl.type === 'Frozen World'
                  ? 0x93c5fd
                  : 0xc084fc;
          og.fillStyle(pColor, 0.32);
          og.fillCircle(px, py, pl.inHabitableZone ? 11 : 8);
          og.fillStyle(pColor, 1);
          og.fillCircle(px, py, pl.inHabitableZone ? 5.5 : 4);
        }
      }
    }

    // 7. Electric-Blue Shockwave Ripple Distortions!
    if (this.shockwave.active) {
      const distFromCenter = R * (1.85 - this.shockwave.progress * 1.45);
      const waveAngle = this.shockwave.angle;
      for (let k = 0; k < 3; k++) {
        const ringR = Math.max(20, distFromCenter + k * 18);
        const rippleWobble = Math.sin(this.simTime * 16 + k * 2) * 3;
        og.lineStyle(3.2 - k * 0.7, k === 0 ? 0xe0f2fe : 0x0ea5e9, 0.9 - k * 0.24);
        og.beginPath();
        og.arc(
          cx,
          cy,
          ringR + rippleWobble,
          waveAngle - 0.85,
          waveAngle + 0.85,
          false
        );
        og.strokePath();
      }
      // Subtle full-perimeter electric distortion shimmer
      og.lineStyle(1.5, 0x38bdf8, 0.3 + 0.25 * Math.sin(this.simTime * 14));
      og.strokeCircle(cx, cy, Math.max(24, distFromCenter));
    }

    // 8. Expanding Pulse Rings (Stabilize / Ignition / Supernova)
    for (const r of this.pulseRings) {
      og.lineStyle(r.lineWidth, r.color, Math.max(0, r.alpha));
      og.strokeCircle(cx, cy, r.radius);
    }
  }
}
