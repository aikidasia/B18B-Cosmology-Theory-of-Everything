import Phaser from 'phaser';
import {
  CONCEPT_NOTES,
  FUSION_SHELLS,
  HEAVY_ELEMENTS_POOL,
  IRON_CORE_DEF,
  VICTORY_FACTS,
} from '../data/astrophysics';
import {
  ConceptNote,
  GameScreen,
  HudSnapshot,
  ShellDef,
  SimPhase,
  SupernovaSummary,
  SurgeEvent,
} from '../types';
import { GameAudio } from '../systems/audio';
import { GameStorage } from '../systems/storage';

interface StarParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: number;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'fusion' | 'neutrino' | 'element' | 'spark';
  reclaimed?: boolean;
  superheated?: boolean;
}

interface BgStar {
  nx: number;
  ny: number;
  size: number;
  phase: number;
  speed: number;
}

export interface StarSceneCallbacks {
  onHudUpdate: (snap: HudSnapshot) => void;
  onConceptNote: (note: ConceptNote) => void;
}

export class StarScene extends Phaser.Scene {
  private audio!: GameAudio;
  private storage!: GameStorage;
  private callbacks!: StarSceneCallbacks;

  // Display objects
  private bgImage!: Phaser.GameObjects.Image;
  private bgStarGfx!: Phaser.GameObjects.Graphics;
  private coronaSprite!: Phaser.GameObjects.Image;
  private starGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private shockwaveSprite!: Phaser.GameObjects.Image;
  private shockwaveSprite2!: Phaser.GameObjects.Image;
  private flashRect!: Phaser.GameObjects.Rectangle;
  private shellLabels: Phaser.GameObjects.Text[] = [];

  // Layout
  private cx = 640;
  private cy = 360;
  private starMaxRadius = 170;
  private bgStars: BgStar[] = [];

  // Simulation state
  private screen: GameScreen = 'title';
  private phase: SimPhase = 'title';
  private simPaused = false;
  private elapsed = 0;

  // Fusion state
  private shellIndex = 0;
  private countdown = FUSION_SHELLS[0].durationSec;
  private shellProgress = 0;
  private equilibrium = 0.5;
  private stability = 100;
  private score = 0;
  private yieldFoe = 0.2;
  private surge: SurgeEvent = { active: false, type: 'gravity_spike', label: '', force: 0, timeLeft: 0 };
  private surgeCooldown = 3.2;

  // Iron Collapse & Supernova Finale state
  private ironTimerMs = 200;
  private bounceRingProgress = 0; // 0 (outer) -> 1 (center), sweet spot 0.68..0.88
  private bounceAttempted = false;
  private bounceRating: SupernovaSummary['bounceRating'] = 'N/A';
  private bounceMultiplier = 1.0;

  private neutrinoCharge = 0;
  private neutrinoTimeLeft = 6.5;

  private shockwaveRadius = 0;
  private shockwaveSpeed = 160;
  private harvestTimeLeft = 7.5;
  private gravityCharges = 3;
  private gravityReverseTimer = 0;
  private particlesReclaimed = 0;
  private summary: SupernovaSummary | null = null;

  // Visual juice
  private hitstopTimer = 0;
  private flashAlpha = 0;
  private bannerText = '';
  private bannerTone: 'warn' | 'info' | '' = '';
  private bannerTimer = 0;
  private hudEmitAccum = 0;
  private shownNotes = new Set<string>();
  private particles: StarParticle[] = [];

  // Controls state (keyboard + UI buttons + gamepad)
  private inputBoost = false;
  private inputVent = false;
  private uiBoost = false;
  private uiVent = false;
  private gpPrevAction = false;
  private keyW?: Phaser.Input.Keyboard.Key;
  private keyS?: Phaser.Input.Keyboard.Key;
  private keyUp?: Phaser.Input.Keyboard.Key;
  private keyDown?: Phaser.Input.Keyboard.Key;
  private keySpace?: Phaser.Input.Keyboard.Key;
  private keyE?: Phaser.Input.Keyboard.Key;
  private keyG?: Phaser.Input.Keyboard.Key;
  private keyR?: Phaser.Input.Keyboard.Key;

  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'StarScene' });
  }

  public bindServices(audio: GameAudio, storage: GameStorage, callbacks: StarSceneCallbacks): void {
    this.audio = audio;
    this.storage = storage;
    this.callbacks = callbacks;
  }

  public preload(): void {
    this.load.image('bg_nebula', 'assets/backgrounds/deep_space_nebula.png');
    this.load.image('star_corona', 'assets/sprites/star_corona.png');
    this.load.image('shockwave_ring', 'assets/sprites/shockwave_ring.png');
  }

  public init(): void {
    this.screen = 'title';
    this.phase = 'title';
    this.simPaused = false;
    this.hitstopTimer = 0;
    this.flashAlpha = 0;
    this.uiBoost = false;
    this.uiVent = false;
    this.summary = null;
  }

  public create(): void {
    // Reset per-run flags safely (Phaser singleton scene safeguard)
    this.particles = [];
    this.shellLabels = [];
    this.shownNotes.clear();
    this.simPaused = false;
    this.hitstopTimer = 0;
    this.flashAlpha = 0;
    this.uiBoost = false;
    this.uiVent = false;

    // Generate deterministic twinkling background starfield
    this.bgStars = [];
    for (let i = 0; i < 72; i++) {
      this.bgStars.push({
        nx: ((i * 73.13) % 100) / 100,
        ny: ((i * 41.79) % 100) / 100,
        size: 1 + (i % 3) * 0.65,
        phase: i * 0.9,
        speed: 1.2 + (i % 5) * 0.45,
      });
    }

    // Background nebula
    this.bgImage = this.add.image(0, 0, 'bg_nebula').setOrigin(0.5).setDepth(0);
    this.bgStarGfx = this.add.graphics().setDepth(1);

    // Outer plasma corona
    this.coronaSprite = this.add
      .image(0, 0, 'star_corona')
      .setOrigin(0.5)
      .setDepth(2)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.75);

    // Onion-shell star graphics
    this.starGfx = this.add.graphics().setDepth(3);

    // Expanding shockwave rings (hidden until supernova)
    this.shockwaveSprite = this.add
      .image(0, 0, 'shockwave_ring')
      .setOrigin(0.5)
      .setDepth(4)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setScale(0.1);

    this.shockwaveSprite2 = this.add
      .image(0, 0, 'shockwave_ring')
      .setOrigin(0.5)
      .setDepth(4)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setScale(0.1);

    // Particles, arrows, and collapse rings
    this.fxGfx = this.add.graphics().setDepth(5);

    // Radial shell element labels along cutaway line
    const allShells = [...FUSION_SHELLS, IRON_CORE_DEF];
    for (let i = 0; i < allShells.length; i++) {
      const lbl = this.add
        .text(0, 0, allShells[i].symbol, {
          fontFamily: '"Space Mono", monospace',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#030712',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(6);
      this.shellLabels.push(lbl);
    }

    // Screen flash overlay
    this.flashRect = this.add
      .rectangle(0, 0, 100, 100, 0xffffff, 0)
      .setOrigin(0.5)
      .setDepth(10)
      .setBlendMode(Phaser.BlendModes.ADD);

    // Keyboard bindings
    if (this.input.keyboard) {
      this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      this.keyS = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
      this.keyUp = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
      this.keyDown = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
      this.keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.keyE = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
      this.keyG = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.G);
      this.keyR = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);

      this.input.keyboard.on('keydown-SPACE', () => this.handlePrimaryAction());
      this.input.keyboard.on('keydown-E', () => this.handlePrimaryAction());
      this.input.keyboard.on('keydown-G', () => this.handleGravityReverseAction());
      this.input.keyboard.on('keydown-R', () => this.handleGravityReverseAction());
    }

    // Responsive layout
    this.updateLayout(this.scale.width, this.scale.height);
    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.updateLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);
    this.events.once('shutdown', () => {
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
      }
    });

    this.emitHud();
  }

  private updateLayout(w: number, h: number): void {
    const safeW = Math.max(320, w);
    const safeH = Math.max(240, h);
    this.cx = safeW * 0.5;
    // Shift star slightly upward so bottom control console never covers the core
    const verticalOffset = safeH < 500 ? -12 : -22;
    this.cy = safeH * 0.48 + verticalOffset;

    const minDim = Math.min(safeW, safeH);
    this.starMaxRadius = Phaser.Math.Clamp(minDim * 0.27, 88, 195);

    if (this.bgImage) {
      this.bgImage.setPosition(safeW * 0.5, safeH * 0.5);
      const scaleX = safeW / this.bgImage.width;
      const scaleY = safeH / this.bgImage.height;
      this.bgImage.setScale(Math.max(scaleX, scaleY) * 1.04);
    }

    if (this.coronaSprite) {
      this.coronaSprite.setPosition(this.cx, this.cy);
    }

    if (this.shockwaveSprite) {
      this.shockwaveSprite.setPosition(this.cx, this.cy);
      this.shockwaveSprite2.setPosition(this.cx, this.cy);
    }

    if (this.flashRect) {
      this.flashRect.setPosition(safeW * 0.5, safeH * 0.5);
      this.flashRect.setSize(safeW, safeH);
    }
  }

  // --- Public API for HUD & window.game ---

  public startNewMission(showFirstNote: boolean): void {
    this.screen = 'playing';
    this.phase = 'fusion';
    this.simPaused = false;
    this.shellIndex = 0;
    this.countdown = FUSION_SHELLS[0].durationSec;
    this.shellProgress = 0;
    this.equilibrium = 0.5;
    this.stability = 100;
    this.score = 0;
    this.yieldFoe = 0.25;
    this.surge = { active: false, type: 'gravity_spike', label: '', force: 0, timeLeft: 0 };
    this.surgeCooldown = 4.0;
    this.ironTimerMs = 200;
    this.bounceRingProgress = 0;
    this.bounceAttempted = false;
    this.bounceRating = 'N/A';
    this.bounceMultiplier = 1.0;
    this.neutrinoCharge = 0;
    this.neutrinoTimeLeft = 6.5;
    this.shockwaveRadius = 0;
    this.harvestTimeLeft = 7.5;
    this.gravityCharges = 3;
    this.gravityReverseTimer = 0;
    this.particlesReclaimed = 0;
    this.summary = null;
    this.bannerText = '';
    this.bannerTimer = 0;
    this.particles = [];
    this.shownNotes.clear();
    this.shockwaveSprite?.setAlpha(0).setScale(0.1);
    this.shockwaveSprite2?.setAlpha(0).setScale(0.1);

    this.audio?.play('shell_transition', { volume: 0.65 });
    if (showFirstNote) {
      this.maybeTriggerNote('hydrostatic');
    }
    this.emitHud();
  }

  public setPaused(paused: boolean): void {
    this.simPaused = paused;
    if (paused) {
      this.uiBoost = false;
      this.uiVent = false;
    }
    this.emitHud();
  }

  public setBoostHeld(held: boolean): void {
    this.uiBoost = held;
    if (held && this.phase === 'fusion' && !this.simPaused) {
      this.audio?.play('fusion_boost', { volume: 0.45, minGapMs: 220, jitter: 0.08 });
    }
  }

  public setVentHeld(held: boolean): void {
    this.uiVent = held;
    if (held && this.phase === 'fusion' && !this.simPaused) {
      this.audio?.play('vent_heat', { volume: 0.45, minGapMs: 220, jitter: 0.08 });
    }
  }

  public handlePrimaryAction(): void {
    if (this.simPaused || this.screen !== 'playing') return;

    if (this.phase === 'fusion') {
      if (this.shellProgress >= 0.999 || this.countdown <= 0.01) {
        this.advanceShell(true);
      }
      return;
    }

    if (this.phase === 'iron_bounce') {
      this.attemptNeutronBounce();
      return;
    }

    if (this.phase === 'neutrino_wave') {
      this.pumpNeutrinoWave();
      return;
    }

    if (this.phase === 'gravity_harvest') {
      this.handleGravityReverseAction();
    }
  }

  public handleGravityReverseAction(): void {
    if (this.simPaused || this.screen !== 'playing') return;
    if (this.phase !== 'gravity_harvest') return;
    if (this.gravityCharges <= 0 || this.gravityReverseTimer > 0.15) return;

    this.gravityCharges -= 1;
    this.gravityReverseTimer = 1.45;
    this.audio?.play('gravity_reverse', { volume: 0.85 });
    this.cameras.main.shake(180, 0.006);
    this.showBanner('GRAVITY REVERSAL ACTIVE — PULLING MATTER INWARD!', 'info', 1.6);
    this.emitHud();
  }

  public skipToIronCollapseForTest(): void {
    if (this.screen !== 'playing') {
      this.startNewMission(false);
    }
    this.shellIndex = FUSION_SHELLS.length - 1;
    this.enterIronCollapse();
  }

  public getPublicState() {
    return {
      screen: this.screen,
      phase: this.phase,
      score: Math.round(this.score),
      lives: Math.max(0, Math.ceil(this.stability / 34)),
      shellIndex: this.shellIndex,
      stability: Math.round(this.stability),
      equilibrium: Number(this.equilibrium.toFixed(3)),
      countdown: Number(this.countdown.toFixed(2)),
      player: { x: Math.round(this.cx), y: Math.round(this.cy) },
    };
  }

  // --- Main Update Loop ---

  public update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.elapsed += dt;

    // Poll keyboard & hardware gamepad
    this.pollInputs();

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.renderScene(dt);
      return;
    }

    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.9);
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer <= 0) {
        this.bannerText = '';
        this.bannerTone = '';
      }
    }

    if (!this.simPaused && this.screen === 'playing') {
      if (this.phase === 'fusion') {
        this.updateFusionPhase(dt);
      } else if (this.phase === 'iron_bounce') {
        this.updateIronBouncePhase(dt);
      } else if (this.phase === 'neutrino_wave') {
        this.updateNeutrinoWavePhase(dt);
      } else if (this.phase === 'gravity_harvest') {
        this.updateGravityHarvestPhase(dt);
      }
    }

    this.updateParticles(dt);
    this.renderScene(dt);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private pollInputs(): void {
    let gpBoost = false;
    let gpVent = false;
    let gpAction = false;

    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad) continue;
      const axisY = pad.axes[1] ?? 0;
      if (axisY < -0.35 || pad.buttons[12]?.pressed || pad.buttons[7]?.pressed) gpBoost = true;
      if (axisY > 0.35 || pad.buttons[13]?.pressed || pad.buttons[6]?.pressed) gpVent = true;
      if (pad.buttons[0]?.pressed || pad.buttons[2]?.pressed) gpAction = true;
    }

    if (gpAction && !this.gpPrevAction) {
      this.handlePrimaryAction();
    }
    this.gpPrevAction = gpAction;

    this.inputBoost = Boolean(this.uiBoost || this.keyW?.isDown || this.keyUp?.isDown || gpBoost);
    this.inputVent = Boolean(this.uiVent || this.keyS?.isDown || this.keyDown?.isDown || gpVent);
  }

  // --- Phase 1: Concentric Fusion Shells ---

  private updateFusionPhase(dt: number): void {
    const shell = FUSION_SHELLS[this.shellIndex];

    // Countdown accelerates through shells
    if (this.countdown > 0) {
      this.countdown = Math.max(0, this.countdown - dt);
      this.shellProgress = Phaser.Math.Clamp(1 - this.countdown / shell.durationSec, 0, 1);
    }

    // Core surges start from Carbon shell onward (shellIndex >= 2)
    if (this.shellIndex >= 2) {
      if (this.surge.active) {
        this.surge.timeLeft -= dt;
        if (this.surge.timeLeft <= 0) {
          this.surge.active = false;
          this.surgeCooldown = 3.2 - this.shellIndex * 0.25;
        }
      } else {
        this.surgeCooldown -= dt;
        if (this.surgeCooldown <= 0 && this.countdown > 2.0) {
          const isGravity = Math.sin(this.elapsed * 3.7 + this.shellIndex) >= 0;
          this.surge = {
            active: true,
            type: isGravity ? 'gravity_spike' : 'thermal_flare',
            label: isGravity ? 'GRAVITY SPIKE — BOOST FUSION!' : 'THERMAL FLARE — VENT HEAT!',
            force: isGravity ? -0.17 : 0.19,
            timeLeft: 2.3,
          };
          this.audio?.play('warning_chime', { volume: 0.65 });
          this.showBanner(this.surge.label, 'warn', 2.2);
        }
      }
    }

    // Equilibrium physics: gravity pulls toward 0 (left), fusion boost pushes toward 1 (right)
    const naturalOsc = Math.sin(this.elapsed * (1.7 + this.shellIndex * 0.35)) * shell.turbulence;
    let deltaEq = -shell.gravityPull + naturalOsc;
    if (this.surge.active) {
      deltaEq += this.surge.force;
    }
    if (this.inputBoost) {
      deltaEq += 0.44;
      this.spawnFusionParticles(1, shell.colorNum, 1);
    }
    if (this.inputVent) {
      deltaEq -= 0.44;
      this.spawnFusionParticles(1, 0xa78bfa, -1);
    }

    this.equilibrium = Phaser.Math.Clamp(this.equilibrium + deltaEq * dt, 0.02, 0.98);

    const distFromCenter = Math.abs(this.equilibrium - 0.5);
    const inSweet = distFromCenter <= shell.sweetSpotHalfWidth;

    if (inSweet) {
      // Reward balanced hydrostatic equilibrium
      this.stability = Math.min(100, this.stability + 4.5 * dt);
      const mult = 1 + this.shellIndex * 0.35;
      this.score += 48 * mult * dt;
      this.yieldFoe += 0.025 * mult * dt;
    } else {
      // Drain stability proportionally to how far out of balance
      const severity = (distFromCenter - shell.sweetSpotHalfWidth) / (0.5 - shell.sweetSpotHalfWidth);
      this.stability = Math.max(0, this.stability - (11 + severity * 20) * dt);
      if (this.stability < 35 && this.bannerTimer <= 0) {
        this.showBanner(
          this.equilibrium < 0.5 ? 'CORE COMPRESSING — BOOST FUSION!' : 'OVERHEATING — VENT HEAT!',
          'warn',
          1.2,
        );
      }
    }

    // Ambient plasma sparks
    if (Math.random() < 0.32) {
      this.spawnFusionParticles(1, shell.colorNum, 0.6);
    }

    // Check failure
    if (this.stability <= 0) {
      this.triggerFailure(
        this.equilibrium < 0.5
          ? 'Gravity crushed the star before Iron could form! Use BOOST FUSION to push back against inward gravity.'
          : 'Runaway thermal pressure blew the outer shell apart prematurely! Use VENT HEAT to keep temperature balanced.',
      );
      return;
    }

    // Auto-advance if player waits 2.5s after countdown hits 0, or prompt them to press Ignite Next
    if (this.countdown <= 0) {
      if (this.bannerTimer <= 0) {
        this.showBanner(
          this.shellIndex < FUSION_SHELLS.length - 1
            ? 'SHELL COMPLETE — TAP IGNITE NEXT [SPACE]!'
            : 'SILICON EXHAUSTED — IGNITE IRON CORE!',
          'info',
          1.2,
        );
      }
    }
  }

  private advanceShell(manualBonus: boolean): void {
    if (manualBonus) {
      this.score += 180 + this.shellIndex * 60;
      this.yieldFoe += 0.08;
    }
    this.flashAlpha = 0.45;
    this.cameras.main.shake(180, 0.007);
    this.audio?.play('shell_transition', { volume: 0.78 });

    // Burst of shell particles
    const currColor = FUSION_SHELLS[this.shellIndex].colorNum;
    for (let i = 0; i < 24; i++) {
      this.spawnFusionParticles(1, currColor, 1.8);
    }

    this.shellIndex += 1;
    this.surge.active = false;
    this.equilibrium = 0.5;

    if (this.shellIndex < FUSION_SHELLS.length) {
      const next = FUSION_SHELLS[this.shellIndex];
      this.countdown = next.durationSec;
      this.shellProgress = 0;
      this.showBanner(`IGNITED ${next.name.toUpperCase()} (${next.realTimescale})`, 'info', 2.0);
      if (next.noteId) {
        this.maybeTriggerNote(next.noteId);
      }
    } else {
      this.enterIronCollapse();
    }
    this.emitHud();
  }

  // --- Phase 2: Iron Core Collapse & Neutron Degeneracy Bounce (0.2s in Slow-Mo!) ---

  private enterIronCollapse(): void {
    this.phase = 'iron_bounce';
    this.ironTimerMs = 200;
    this.bounceRingProgress = 0.05;
    this.bounceAttempted = false;
    this.bounceRating = 'N/A';
    this.audio?.play('iron_alarm', { volume: 0.85 });
    this.cameras.main.shake(320, 0.011);
    this.showBanner('IRON CORE FORMED — COLLAPSING AT 25% LIGHT SPEED!', 'warn', 2.6);
    this.maybeTriggerNote('iron_collapse');
    this.emitHud();
  }

  private updateIronBouncePhase(dt: number): void {
    // 0.200 seconds dilated into ~4.4 seconds of tense reaction time
    const collapseRate = 1 / 4.4;
    this.bounceRingProgress += dt * collapseRate;
    this.ironTimerMs = Math.max(0, 200 * (1 - this.bounceRingProgress));

    // Inward implosion sparks
    if (Math.random() < 0.75) {
      const angle = Math.random() * Math.PI * 2;
      const dist = this.starMaxRadius * (0.4 + Math.random() * 0.65);
      this.particles.push({
        x: this.cx + Math.cos(angle) * dist,
        y: this.cy + Math.sin(angle) * dist,
        vx: -Math.cos(angle) * 185,
        vy: -Math.sin(angle) * 185,
        radius: 2.2 + Math.random() * 2,
        color: 0xfca5a5,
        alpha: 0.9,
        life: 0,
        maxLife: 0.55,
        kind: 'spark',
      });
    }

    if (this.bounceRingProgress >= 1.0 && !this.bounceAttempted) {
      // Auto-rebound with lower multiplier if player didn't press in time
      this.bounceAttempted = true;
      this.bounceRating = 'MISSED';
      this.bounceMultiplier = 0.85;
      this.completeNeutronBounce();
    }
  }

  private attemptNeutronBounce(): void {
    if (this.bounceAttempted) return;
    this.bounceAttempted = true;

    // Sweet spot centered at 0.78
    const diff = Math.abs(this.bounceRingProgress - 0.78);
    if (diff <= 0.075) {
      this.bounceRating = 'PERFECT';
      this.bounceMultiplier = 1.65;
      this.score += 650;
      this.yieldFoe += 0.45;
      this.showBanner('PERFECT NEUTRON DEGENERACY BOUNCE! (×1.65)', 'info', 2.2);
    } else if (diff <= 0.16) {
      this.bounceRating = 'GREAT';
      this.bounceMultiplier = 1.3;
      this.score += 400;
      this.yieldFoe += 0.28;
      this.showBanner('GREAT CORE REBOUND! (×1.30)', 'info', 2.0);
    } else {
      this.bounceRating = 'GOOD';
      this.bounceMultiplier = 1.05;
      this.score += 200;
      this.yieldFoe += 0.15;
      this.showBanner('CORE REBOUNDED OFF NEUTRON WALL!', 'info', 1.8);
    }

    this.completeNeutronBounce();
  }

  private completeNeutronBounce(): void {
    this.audio?.play('neutron_bounce', { volume: 0.9 });
    this.hitstopTimer = 0.09;
    this.flashAlpha = 0.92;
    this.cameras.main.shake(380, 0.018);

    // Transition to Neutrino-Driven Shockwave phase
    this.phase = 'neutrino_wave';
    this.neutrinoCharge = 0.18;
    this.neutrinoTimeLeft = 6.5;
    this.maybeTriggerNote('neutrino_wave');
    this.emitHud();
  }

  // --- Phase 3: Neutrino-Driven Shockwave ---

  private updateNeutrinoWavePhase(dt: number): void {
    this.neutrinoTimeLeft = Math.max(0, this.neutrinoTimeLeft - dt);
    // Gentle stall decay so player actively taps to break through
    this.neutrinoCharge = Math.max(0.1, this.neutrinoCharge - 0.09 * dt);

    // Emit ghostly cyan neutrino streaks outward
    if (Math.random() < 0.65) {
      const a = Math.random() * Math.PI * 2;
      this.particles.push({
        x: this.cx + Math.cos(a) * 18,
        y: this.cy + Math.sin(a) * 18,
        vx: Math.cos(a) * (240 + Math.random() * 140),
        vy: Math.sin(a) * (240 + Math.random() * 140),
        radius: 2.3,
        color: 0x67e8f9,
        alpha: 0.95,
        life: 0,
        maxLife: 0.65,
        kind: 'neutrino',
      });
    }

    if (this.neutrinoCharge >= 1.0 || this.neutrinoTimeLeft <= 0) {
      this.unleashShockwave();
    }
  }

  private pumpNeutrinoWave(): void {
    this.neutrinoCharge = Math.min(1.0, this.neutrinoCharge + 0.17);
    this.score += 35;
    this.audio?.play('fusion_boost', { volume: 0.6, rate: 1.15 + this.neutrinoCharge * 0.5, minGapMs: 70 });
    this.cameras.main.shake(70, 0.005);

    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      this.particles.push({
        x: this.cx + Math.cos(a) * 20,
        y: this.cy + Math.sin(a) * 20,
        vx: Math.cos(a) * 320,
        vy: Math.sin(a) * 320,
        radius: 3.0,
        color: 0xa5f3fc,
        alpha: 1,
        life: 0,
        maxLife: 0.55,
        kind: 'neutrino',
      });
    }

    if (this.neutrinoCharge >= 1.0) {
      this.unleashShockwave();
    }
    this.emitHud();
  }

  private unleashShockwave(): void {
    this.phase = 'gravity_harvest';
    this.shockwaveRadius = this.starMaxRadius * 0.25;
    this.shockwaveSpeed = 85;
    this.harvestTimeLeft = 7.5;
    this.gravityCharges = 3;
    this.gravityReverseTimer = 0;
    this.particlesReclaimed = 0;

    this.audio?.play('neutrino_shockwave', { volume: 0.95 });
    this.hitstopTimer = 0.08;
    this.flashAlpha = 1.0;
    this.cameras.main.shake(520, 0.024);

    // Spawn burst of heavy-element particles trying to escape outward
    const elemColors = [0xfbbf24, 0xfde047, 0x38bdf8, 0xfb923c, 0xe879f9, 0x34d399];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
      const spd = 95 + Math.random() * 115;
      this.particles.push({
        x: this.cx + Math.cos(a) * (this.starMaxRadius * 0.35),
        y: this.cy + Math.sin(a) * (this.starMaxRadius * 0.35),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: 4.5 + Math.random() * 2.5,
        color: elemColors[i % elemColors.length],
        alpha: 1,
        life: 0,
        maxLife: 8.5,
        kind: 'element',
        reclaimed: false,
        superheated: false,
      });
    }

    this.showBanner('SHOCKWAVE UNLEASHED! USE GRAVITY REVERSAL TO FORGE GOLD!', 'info', 2.5);
    this.maybeTriggerNote('gravity_reversal');
    this.emitHud();
  }

  // --- Phase 4: Gravity Reversal Heavy-Element Harvest ---

  private updateGravityHarvestPhase(dt: number): void {
    this.harvestTimeLeft = Math.max(0, this.harvestTimeLeft - dt);
    this.shockwaveRadius += this.shockwaveSpeed * dt;
    this.shockwaveSpeed = Math.min(180, this.shockwaveSpeed + 10 * dt);

    if (this.gravityReverseTimer > 0) {
      this.gravityReverseTimer = Math.max(0, this.gravityReverseTimer - dt);
    }

    // Spawn occasional extra escaping particles
    if (this.harvestTimeLeft > 1.5 && Math.random() < 0.25) {
      const a = Math.random() * Math.PI * 2;
      this.particles.push({
        x: this.cx + Math.cos(a) * (this.shockwaveRadius * 0.9),
        y: this.cy + Math.sin(a) * (this.shockwaveRadius * 0.9),
        vx: Math.cos(a) * 145,
        vy: Math.sin(a) * 145,
        radius: 4.5,
        color: 0x38bdf8,
        alpha: 1,
        life: 0,
        maxLife: 6.0,
        kind: 'element',
        reclaimed: false,
        superheated: false,
      });
    }

    if (this.harvestTimeLeft <= 0) {
      this.finishVictory();
    }
  }

  private finishVictory(): void {
    this.phase = 'victory';
    this.screen = 'gameover';
    this.audio?.play('victory_fanfare', { volume: 0.85 });

    const finalYield = Number((this.yieldFoe * this.bounceMultiplier).toFixed(2));
    const finalScore = Math.round(this.score * this.bounceMultiplier);

    let grade: SupernovaSummary['grade'] = 'C';
    if (finalScore >= 2400) grade = 'S';
    else if (finalScore >= 1800) grade = 'A';
    else if (finalScore >= 1200) grade = 'B';

    const numElements = Phaser.Math.Clamp(
      4 + Math.floor(this.particlesReclaimed / 5) + (this.bounceRating === 'PERFECT' ? 2 : 0),
      4,
      HEAVY_ELEMENTS_POOL.length,
    );
    const elementsForged = HEAVY_ELEMENTS_POOL.slice(0, numElements);

    const isNewBest = finalScore > this.storage.data.highScore;
    if (isNewBest) {
      this.storage.data.highScore = finalScore;
    }
    if (finalYield > this.storage.data.bestYieldFoe) {
      this.storage.data.bestYieldFoe = finalYield;
    }
    this.storage.data.runsCompleted += 1;
    void this.storage.saveNow();

    const fact = VICTORY_FACTS[this.storage.data.runsCompleted % VICTORY_FACTS.length];

    this.summary = {
      won: true,
      grade,
      title: 'CORE-COLLAPSE SUPERNOVA COMPLETE!',
      message: `Your 20-solar-mass star collapsed in 0.2 seconds, rebounded off Neutron Degeneracy Pressure (${this.bounceRating}), and blasted ${elementsForged.length} heavy elements across the galaxy!`,
      yieldFoe: finalYield,
      bounceRating: this.bounceRating,
      particlesReclaimed: this.particlesReclaimed,
      score: finalScore,
      elementsForged,
      realWorldFact: fact,
      isNewBest,
    };

    this.emitHud();
  }

  private triggerFailure(reason: string): void {
    this.phase = 'failed';
    this.screen = 'gameover';
    this.audio?.play('iron_alarm', { volume: 0.7 });
    this.cameras.main.shake(300, 0.015);

    this.summary = {
      won: false,
      grade: 'F',
      title: 'PREMATURE STELLAR INSTABILITY',
      message: reason,
      yieldFoe: Number(this.yieldFoe.toFixed(2)),
      bounceRating: 'N/A',
      particlesReclaimed: 0,
      score: Math.round(this.score),
      elementsForged: FUSION_SHELLS.slice(0, this.shellIndex + 1).map((s) => `${s.name.split(' ')[0]} (${s.symbol})`),
      realWorldFact: 'Real-World Science: Maintaining Hydrostatic Equilibrium (Gravity vs. Heat) is what lets a massive star live long enough to forge an Iron core!',
      isNewBest: false,
    };
    this.emitHud();
  }

  // --- Particles & Helpers ---

  private spawnFusionParticles(count: number, color: number, speedMult: number): void {
    const activeRadius = this.starMaxRadius * FUSION_SHELLS[Math.min(this.shellIndex, FUSION_SHELLS.length - 1)].radiusRatio;
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 180) break;
      const a = Math.random() * Math.PI * 2;
      const r = activeRadius * (0.75 + Math.random() * 0.25);
      const spd = (32 + Math.random() * 55) * speedMult;
      this.particles.push({
        x: this.cx + Math.cos(a) * r,
        y: this.cy + Math.sin(a) * r,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: 2 + Math.random() * 2.2,
        color,
        alpha: 0.85,
        life: 0,
        maxLife: 0.8 + Math.random() * 0.5,
        kind: 'fusion',
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }

      if (p.kind === 'element' && this.phase === 'gravity_harvest') {
        const dx = this.cx - p.x;
        const dy = this.cy - p.y;
        const dist = Math.hypot(dx, dy) || 1;

        if (this.gravityReverseTimer > 0) {
          // Pull escaping particles forcefully inward!
          const pull = 390;
          p.vx += (dx / dist) * pull * dt;
          p.vy += (dy / dist) * pull * dt;
          // Damping for crisp swirl
          p.vx *= 0.96;
          p.vy *= 0.96;

          if (!p.reclaimed && dist < Math.max(this.shockwaveRadius * 0.95, this.starMaxRadius * 0.85)) {
            p.reclaimed = true;
            p.superheated = true;
            p.color = 0xfde047; // Forged into blazing Gold!
            p.radius = 6.2;
            this.particlesReclaimed += 1;
            this.score += 55;
            this.yieldFoe += 0.04;
          }
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = p.kind === 'element' ? 0.95 : Math.max(0, 1 - p.life / p.maxLife);
    }
  }

  private maybeTriggerNote(noteId: string): void {
    if (!this.storage?.data.autoNotes) return;
    if (this.shownNotes.has(noteId)) return;
    const note = CONCEPT_NOTES[noteId];
    if (!note) return;
    this.shownNotes.add(noteId);
    this.simPaused = true;
    this.callbacks?.onConceptNote(note);
  }

  private showBanner(text: string, tone: 'warn' | 'info', duration: number): void {
    this.bannerText = text;
    this.bannerTone = tone;
    this.bannerTimer = duration;
  }

  // --- Rendering ---

  private renderScene(dt: number): void {
    const w = this.scale.width;
    const h = this.scale.height;

    // 1. Twinkling background stars
    this.bgStarGfx.clear();
    for (const s of this.bgStars) {
      const a = 0.28 + 0.55 * (0.5 + 0.5 * Math.sin(this.elapsed * s.speed + s.phase));
      this.bgStarGfx.fillStyle(0xe2e8f0, a);
      this.bgStarGfx.fillCircle(s.nx * w, s.ny * h, s.size);
    }

    // 2. Outer rotating corona sprite
    const activeShell = this.getActiveShell();
    const eqScale =
      this.phase === 'title' ? 1.34 : this.phase === 'fusion' ? 0.92 + this.equilibrium * 0.18 : 1.0;
    const pulse = 1 + Math.sin(this.elapsed * 3.2) * 0.025;
    const coronaScale = ((this.starMaxRadius * 2.75) / 512) * eqScale * pulse;
    this.coronaSprite.rotation += dt * 0.14;

    if (this.phase === 'gravity_harvest' || this.phase === 'victory') {
      this.coronaSprite.setScale(coronaScale * 1.45);
      this.coronaSprite.setAlpha(0.32);
      this.coronaSprite.setTint(0x38bdf8);
    } else {
      this.coronaSprite.setScale(coronaScale);
      this.coronaSprite.setAlpha(0.75);
      this.coronaSprite.setTint(activeShell.colorNum);
    }

    // 3. Concentric Onion-Shell Star Diagram
    this.starGfx.clear();
    this.fxGfx.clear();

    if (this.phase === 'gravity_harvest' || this.phase === 'victory') {
      this.renderSupernovaRemnant();
    } else {
      this.renderConcentricOnionStar(eqScale);
    }

    // 4. Particles
    for (const p of this.particles) {
      this.fxGfx.fillStyle(p.color, p.alpha);
      this.fxGfx.fillCircle(p.x, p.y, p.radius);
      if (p.superheated) {
        this.fxGfx.lineStyle(1.5, 0xffffff, 0.8);
        this.fxGfx.strokeCircle(p.x, p.y, p.radius + 2.5);
      }
    }

    // 5. Screen flash
    this.flashRect.setAlpha(this.flashAlpha);
  }

  private renderConcentricOnionStar(eqScale: number): void {
    const unlockedCount =
      this.phase === 'title'
        ? FUSION_SHELLS.length
        : Math.min(this.shellIndex + 1, FUSION_SHELLS.length);
    const showIron = this.phase === 'title' || this.phase === 'iron_bounce' || this.phase === 'neutrino_wave';

    // Outer ambient glow
    this.starGfx.fillStyle(this.getActiveShell().colorNum, 0.12);
    this.starGfx.fillCircle(this.cx, this.cy, this.starMaxRadius * 1.24 * eqScale);

    // Draw concentric shells from outermost (Hydrogen) to innermost (Silicon)
    for (let i = 0; i < FUSION_SHELLS.length; i++) {
      const sh = FUSION_SHELLS[i];
      const isUnlocked = i < unlockedCount;
      const isCurrent = this.phase === 'fusion' && i === this.shellIndex;
      const r = this.starMaxRadius * sh.radiusRatio * eqScale;

      if (!isUnlocked && i > 0) continue;

      const fillAlpha = isCurrent ? 0.52 + 0.12 * Math.sin(this.elapsed * 6) : 0.24;
      this.starGfx.fillStyle(sh.colorNum, fillAlpha);
      this.starGfx.fillCircle(this.cx, this.cy, r);

      // Crisp onion-ring perimeter stroke
      const strokeW = isCurrent ? 3.5 : 1.6;
      const strokeAlpha = isCurrent ? 0.98 : 0.62;
      this.starGfx.lineStyle(strokeW, sh.colorNum, strokeAlpha);
      this.starGfx.strokeCircle(this.cx, this.cy, r);

      // Animated fusion arcs on active shell
      if (isCurrent) {
        const arcStart = this.elapsed * 1.5;
        this.starGfx.lineStyle(3, 0xffffff, 0.72);
        this.starGfx.beginPath();
        this.starGfx.arc(this.cx, this.cy, r - 3, arcStart, arcStart + 1.15);
        this.starGfx.strokePath();
        this.starGfx.beginPath();
        this.starGfx.arc(this.cx, this.cy, r - 3, arcStart + Math.PI, arcStart + Math.PI + 1.15);
        this.starGfx.strokePath();
      }
    }

    // Center Core (bright plasma core during fusion, or imploding Iron Core during collapse)
    const coreBaseR = this.starMaxRadius * IRON_CORE_DEF.radiusRatio * eqScale;
    if (showIron) {
      const shrink =
        this.phase === 'iron_bounce' ? Math.max(0.28, 1 - this.bounceRingProgress * 0.72) : 1.0;
      const ironR = coreBaseR * shrink;
      this.starGfx.fillStyle(0x334155, 0.95);
      this.starGfx.fillCircle(this.cx, this.cy, ironR);
      this.starGfx.lineStyle(3, 0xef4444, 0.95);
      this.starGfx.strokeCircle(this.cx, this.cy, ironR);

      // White-hot Neutron Degeneracy core center
      this.starGfx.fillStyle(0xffffff, 0.92);
      this.starGfx.fillCircle(this.cx, this.cy, Math.max(8, ironR * 0.35));
    } else {
      this.starGfx.fillStyle(0xffffff, 0.9);
      this.starGfx.fillCircle(this.cx, this.cy, coreBaseR * 0.55);
    }

    // Position crisp element labels along the right-side cutaway axis
    for (let i = 0; i < this.shellLabels.length; i++) {
      const lbl = this.shellLabels[i];
      if (i < FUSION_SHELLS.length) {
        const visible = i < unlockedCount;
        lbl.setVisible(visible);
        if (visible) {
          const rOuter = this.starMaxRadius * FUSION_SHELLS[i].radiusRatio * eqScale;
          const rInner =
            i + 1 < FUSION_SHELLS.length
              ? this.starMaxRadius * FUSION_SHELLS[i + 1].radiusRatio * eqScale
              : coreBaseR;
          const midR = (rOuter + rInner) * 0.5;
          // Fan labels slightly up/down along the right cutaway so they never overlap
          const angle = -0.35 + i * 0.13;
          lbl.setPosition(this.cx + Math.cos(angle) * midR, this.cy + Math.sin(angle) * midR);
          lbl.setColor(this.phase === 'fusion' && i === this.shellIndex ? '#ffffff' : '#cbd5e1');
        }
      } else {
        // Iron center label
        lbl.setVisible(showIron);
        lbl.setPosition(this.cx, this.cy);
        lbl.setColor('#fecaca');
      }
    }

    // Visual Force Arrows (Gravity Inward vs Thermal Pressure Outward) during Fusion
    if (this.phase === 'fusion') {
      this.renderForceVectors(eqScale);
    }

    // Iron Bounce Timing Ring
    if (this.phase === 'iron_bounce') {
      const targetR = this.starMaxRadius * 0.28;
      // Golden target zone ring
      this.fxGfx.lineStyle(10, 0xfbbf24, 0.32);
      this.fxGfx.strokeCircle(this.cx, this.cy, targetR);
      this.fxGfx.lineStyle(2.5, 0xfde047, 0.95);
      this.fxGfx.strokeCircle(this.cx, this.cy, targetR);

      // Converging collapsing shock ring
      const currentR = Phaser.Math.Linear(this.starMaxRadius * 1.12, targetR * 0.5, this.bounceRingProgress);
      const inWindow = Math.abs(this.bounceRingProgress - 0.78) <= 0.12;
      this.fxGfx.lineStyle(4.5, inWindow ? 0x34d399 : 0xfb7185, 0.98);
      this.fxGfx.strokeCircle(this.cx, this.cy, currentR);
    }

    // Neutrino Wave Charge Ring
    if (this.phase === 'neutrino_wave') {
      const chargeR = this.starMaxRadius * (0.28 + this.neutrinoCharge * 0.65);
      this.fxGfx.lineStyle(6, 0x22d3ee, 0.85);
      this.fxGfx.strokeCircle(this.cx, this.cy, chargeR);
      this.fxGfx.lineStyle(2, 0xffffff, 0.9);
      this.fxGfx.strokeCircle(this.cx, this.cy, chargeR * 0.92);
    }
  }

  private renderForceVectors(eqScale: number): void {
    const outerR = this.starMaxRadius * eqScale;
    const gravLen = 22 + (1 - this.equilibrium) * 34;
    const heatLen = 22 + this.equilibrium * 34;

    // 6 inward gravity arrows (violet) around perimeter
    this.fxGfx.lineStyle(2.5, 0xa78bfa, 0.75);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.25;
      const startR = outerR + 18 + gravLen;
      const endR = outerR + 12;
      const x1 = this.cx + Math.cos(a) * startR;
      const y1 = this.cy + Math.sin(a) * startR;
      const x2 = this.cx + Math.cos(a) * endR;
      const y2 = this.cy + Math.sin(a) * endR;
      this.fxGfx.lineBetween(x1, y1, x2, y2);
      // Arrowhead pointing inward
      const head = 7;
      this.fxGfx.lineBetween(x2, y2, x2 + Math.cos(a + 0.5) * head, y2 + Math.sin(a + 0.5) * head);
      this.fxGfx.lineBetween(x2, y2, x2 + Math.cos(a - 0.5) * head, y2 + Math.sin(a - 0.5) * head);
    }

    // 6 outward thermal pressure arrows (gold/cyan) offset by 30 deg
    this.fxGfx.lineStyle(2.5, 0xfbbf24, 0.78);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6 + 0.25;
      const startR = outerR * 0.72;
      const endR = outerR * 0.72 + heatLen;
      const x1 = this.cx + Math.cos(a) * startR;
      const y1 = this.cy + Math.sin(a) * startR;
      const x2 = this.cx + Math.cos(a) * endR;
      const y2 = this.cy + Math.sin(a) * endR;
      this.fxGfx.lineBetween(x1, y1, x2, y2);
      const head = 7;
      this.fxGfx.lineBetween(x2, y2, x2 - Math.cos(a + 0.5) * head, y2 - Math.sin(a + 0.5) * head);
      this.fxGfx.lineBetween(x2, y2, x2 - Math.cos(a - 0.5) * head, y2 - Math.sin(a - 0.5) * head);
    }
  }

  private renderSupernovaRemnant(): void {
    // Hide shell element labels during explosion
    for (const lbl of this.shellLabels) {
      lbl.setVisible(false);
    }

    // Brilliant expanding shockwave sprites
    const normScale = (this.shockwaveRadius * 2.5) / 512;
    this.shockwaveSprite
      .setAlpha(Phaser.Math.Clamp(1.0 - this.shockwaveRadius / 900, 0.2, 0.95))
      .setScale(Math.max(0.25, normScale))
      .setRotation(this.elapsed * 0.35);

    this.shockwaveSprite2
      .setAlpha(Phaser.Math.Clamp(0.85 - this.shockwaveRadius / 1000, 0.15, 0.75))
      .setScale(Math.max(0.18, normScale * 0.72))
      .setRotation(-this.elapsed * 0.55)
      .setTint(0xfde047);

    // Glowing Neutron Star Pulsar left in the center
    const pulsarPulse = 1 + Math.sin(this.elapsed * 16) * 0.18;
    this.starGfx.fillStyle(0x38bdf8, 0.32);
    this.starGfx.fillCircle(this.cx, this.cy, 34 * pulsarPulse);
    this.starGfx.fillStyle(0xffffff, 0.98);
    this.starGfx.fillCircle(this.cx, this.cy, 12 * pulsarPulse);

    // Gravity Reversal visual vortex rings
    if (this.gravityReverseTimer > 0) {
      const t = (this.elapsed * 2.5) % 1;
      for (let k = 0; k < 3; k++) {
        const r = Math.max(24, this.shockwaveRadius * (1.2 - ((t + k * 0.33) % 1)));
        this.fxGfx.lineStyle(3, 0xc084fc, 0.75);
        this.fxGfx.strokeCircle(this.cx, this.cy, r);
      }
    }
  }

  private getActiveShell(): ShellDef {
    if (this.phase === 'iron_bounce' || this.phase === 'neutrino_wave' || this.phase === 'gravity_harvest') {
      return IRON_CORE_DEF;
    }
    return FUSION_SHELLS[Math.min(this.shellIndex, FUSION_SHELLS.length - 1)];
  }

  private emitHud(): void {
    const shell = this.getActiveShell();
    const inSweetSpot = Math.abs(this.equilibrium - 0.5) <= shell.sweetSpotHalfWidth;
    this.callbacks?.onHudUpdate({
      screen: this.screen,
      phase: this.phase,
      paused: this.simPaused,
      shellIndex: this.shellIndex,
      shell,
      countdown: this.countdown,
      shellProgress: this.shellProgress,
      canIgniteNext: this.phase === 'fusion' && this.countdown <= 0.01,
      equilibrium: this.equilibrium,
      sweetSpotHalf: shell.sweetSpotHalfWidth,
      inSweetSpot,
      stability: this.stability,
      score: Math.round(this.score),
      yieldFoe: this.yieldFoe,
      ironTimerMs: this.ironTimerMs,
      bounceRingProgress: this.bounceRingProgress,
      bounceInWindow: Math.abs(this.bounceRingProgress - 0.78) <= 0.12,
      neutrinoCharge: this.neutrinoCharge,
      gravityCharges: this.gravityCharges,
      gravityReversing: this.gravityReverseTimer > 0,
      particlesReclaimed: this.particlesReclaimed,
      bannerText: this.bannerText,
      bannerTone: this.bannerTone,
      summary: this.summary,
    });
  }
}
