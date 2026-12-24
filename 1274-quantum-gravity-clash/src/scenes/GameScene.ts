import Phaser from 'phaser';
import { ZONES } from '../data/education';
import {
  EQUATIONS,
  GROUND_Y,
  PLATFORMS,
  SINGULARITY_CORE_POS,
  SPIN_NODES,
  STRING_RIFTS,
  WISPS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../data/levels';
import { gameAudio } from '../systems/audio';
import { attachAutoSave, markConceptDiscovered, recordRunResult } from '../systems/storage';
import type {
  ConceptId,
  EquationDef,
  GameStateSnapshot,
  ScreenMode,
  SpinNodeDef,
  StringRiftDef,
  TheoryMode,
} from '../types';
import { gameBus, type HudController } from '../ui/hud';

interface AnimMeta {
  origin: [number, number];
  cycleSeconds: number;
  strideHeights: number;
  durationSeconds: number;
}

interface SpinNodeRuntime {
  def: SpinNodeDef;
  sprite: Phaser.GameObjects.Image;
  linked: boolean;
  shielded: boolean;
  scrambledTimer: number;
  pulsePhase: number;
}

interface StringRiftRuntime {
  def: StringRiftDef;
  currentHarmonic: number; // 0 = untuned chaos, 1..3 = harmonic overtone
  stabilized: boolean;
  hitZone: Phaser.GameObjects.Zone;
  labelText: Phaser.GameObjects.Text;
  phase: number;
}

interface EquationRuntime {
  def: EquationDef;
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  collected: boolean;
  baseY: number;
  phase: number;
}

interface WispRuntime {
  sprite: Phaser.GameObjects.Sprite;
  originX: number;
  originY: number;
  patrolWidth: number;
  speed: number;
  dir: number;
  surgeCooldown: number;
  surging: boolean;
}

interface ProbabilityWave {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  phase: number;
  active: boolean;
  hitPlayerCooldown: number;
}

const PLAYER_BODY_W = 22;
const PLAYER_BODY_H = 84;
const PLAYER_MOVE_SPEED = 275;
const PLAYER_JUMP_VEL = -540;
const LINK_RANGE = 165;
const RIFT_RANGE = 175;

export class GameScene extends Phaser.Scene {
  private hud!: HudController;

  // Background layers
  private bgSpacetime!: Phaser.GameObjects.TileSprite;
  private bgQuantumFoam!: Phaser.GameObjects.TileSprite;
  private worldGridGfx!: Phaser.GameObjects.Graphics;
  private linkGfx!: Phaser.GameObjects.Graphics;
  private waveGfx!: Phaser.GameObjects.Graphics;

  // Entities
  private platformsGroup!: Phaser.Physics.Arcade.StaticGroup;
  private player!: Phaser.Physics.Arcade.Sprite;
  private singularityCore!: Phaser.GameObjects.Image;
  private spinNodes: SpinNodeRuntime[] = [];
  private stringRifts: StringRiftRuntime[] = [];
  private equations: EquationRuntime[] = [];
  private wisps: WispRuntime[] = [];
  private probWaves: ProbabilityWave[] = [];
  private emitter!: Phaser.GameObjects.Particles.ParticleEmitter;

  // Animation metadata cache
  private animMeta: Record<string, AnimMeta> = {};

  // Input
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;
  private keyE!: Phaser.Input.Keyboard.Key;
  private key1!: Phaser.Input.Keyboard.Key;
  private key2!: Phaser.Input.Keyboard.Key;

  // Gameplay state
  private screenMode: ScreenMode = 'title';
  private pausedByModal = false;
  private theoryMode: TheoryMode = 'lqg';
  private score = 0;
  private lives = 3;
  private stability = 100;
  private balance = 0; // -100 Smooth Relativity .. +100 Quantum Foam
  private equationsCollected = 0;
  private maxHarmonicUnlocked = 1;
  private unlockedWorkflows: string[] = [];
  private zoneIndex = 0;
  private tutorialStep = 0; // 0..3, -1 when finished
  private tutorialMovedDist = 0;
  private singularityTamed = false;

  // Timers & state flags
  private elapsed = 0;
  private waveSpawnTimer = 5.5;
  private castTimer = 0;
  private hurtTimer = 0;
  private invulnTimer = 0;
  private airborneFrames = 0;
  private currentPlayerAnim = '';
  private shownConcepts = new Set<ConceptId>();
  private hudSyncTimer = 0;
  private prevGamepadJump = false;
  private prevGamepadAction = false;
  private prevGamepadSwitch = false;
  private unsubAutoSave: (() => void) | null = null;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  // Bound event bus handlers for clean shutdown
  private onUiStart = () => this.startGame();
  private onUiRestart = () => this.restartRun();
  private onUiSetTheory = (mode: TheoryMode) => this.setTheory(mode);
  private onUiToggleTheory = () => this.setTheory(this.theoryMode === 'lqg' ? 'string' : 'lqg');
  private onUiModalPaused = (paused: boolean) => {
    this.pausedByModal = paused;
  };
  private onUiSkipTutorial = () => {
    this.tutorialStep = -1;
    this.syncHud();
  };

  constructor() {
    super({ key: 'GameScene' });
  }

  public init(): void {
    this.screenMode = 'title';
    this.pausedByModal = false;
    this.theoryMode = 'lqg';
    this.score = 0;
    this.lives = 3;
    this.stability = 100;
    this.balance = -12;
    this.equationsCollected = 0;
    this.maxHarmonicUnlocked = 1;
    this.unlockedWorkflows = [];
    this.zoneIndex = 0;
    this.tutorialStep = 0;
    this.tutorialMovedDist = 0;
    this.singularityTamed = false;
    this.elapsed = 0;
    this.waveSpawnTimer = 6.0;
    this.castTimer = 0;
    this.hurtTimer = 0;
    this.invulnTimer = 0;
    this.airborneFrames = 0;
    this.currentPlayerAnim = '';
    this.shownConcepts = new Set<ConceptId>();
    this.spinNodes = [];
    this.stringRifts = [];
    this.equations = [];
    this.wisps = [];
    this.probWaves = [];
  }

  public create(): void {
    this.hud = this.registry.get('hud') as HudController;
    this.loadAnimMetadata();

    // World bounds
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // 1. Seamless parallax backgrounds (Smooth Relativity -> Quantum Foam crossfade)
    const vw = this.scale.width;
    const vh = this.scale.height;
    this.bgSpacetime = this.add
      .tileSprite(0, 0, vw, vh, 'bg_spacetime')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-30);
    this.bgQuantumFoam = this.add
      .tileSprite(0, 0, vw, vh, 'bg_quantum_foam')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setAlpha(0)
      .setDepth(-29);

    // 2. Dynamic atmospheric grid / quantum foam overlay & gameplay link graphics
    this.worldGridGfx = this.add.graphics().setDepth(-20);
    this.linkGfx = this.add.graphics().setDepth(15);
    this.waveGfx = this.add.graphics().setDepth(28);

    // 3. Particle emitter for bursts on energy surges, equation pickups, and theory tests
    this.emitter = this.add.particles(0, 0, 'spark_dot', {
      emitting: false,
      lifespan: { min: 320, max: 680 },
      speed: { min: 65, max: 210 },
      scale: { start: 0.75, end: 0 },
      alpha: { start: 0.95, end: 0 },
      blendMode: 'ADD',
    });
    this.emitter.setDepth(35);

    // 4. Platforms
    this.buildPlatforms();

    // 5. Singularity Core at Planck Scale finale
    this.singularityCore = this.add
      .image(SINGULARITY_CORE_POS.x, SINGULARITY_CORE_POS.y, 'singularity_core')
      .setDisplaySize(230, 230)
      .setDepth(4);

    // 6. Interactive physics elements: Spin Nodes (LQG), String Rifts (String Theory), Equations, Wisps
    this.buildSpinNodes();
    this.buildStringRifts();
    this.buildEquations();
    this.buildWisps();

    // 7. Player character (animated physicist)
    this.buildPlayer();

    // 8. Camera
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.12);
    this.cameras.main.setFollowOffset(-80, 30);

    // 9. Input setup
    this.setupInputs();

    // 10. Resize handler
    this.resizeHandler = (size: Phaser.Structs.Size) => this.handleResize(size.width, size.height);
    this.scale.on('resize', this.resizeHandler);
    this.handleResize(this.scale.width, this.scale.height);

    // 11. Event bus bindings
    gameBus.on('ui:start', this.onUiStart);
    gameBus.on('ui:restart', this.onUiRestart);
    gameBus.on('ui:setTheory', this.onUiSetTheory);
    gameBus.on('ui:toggleTheory', this.onUiToggleTheory);
    gameBus.on('ui:modalPaused', this.onUiModalPaused);
    gameBus.on('ui:skipTutorial', this.onUiSkipTutorial);

    this.unsubAutoSave = attachAutoSave();

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      gameBus.off('ui:start', this.onUiStart);
      gameBus.off('ui:restart', this.onUiRestart);
      gameBus.off('ui:setTheory', this.onUiSetTheory);
      gameBus.off('ui:toggleTheory', this.onUiToggleTheory);
      gameBus.off('ui:modalPaused', this.onUiModalPaused);
      gameBus.off('ui:skipTutorial', this.onUiSkipTutorial);
      this.unsubAutoSave?.();
      this.unsubAutoSave = null;
    });

    // 12. Expose deterministic window.game handle
    this.registerWindowHandle();
    this.syncHud();
    this.hud.markSceneReady();
  }

  private loadAnimMetadata(): void {
    const names = [
      'physicist_idle',
      'physicist_run',
      'physicist_jump',
      'physicist_cast',
      'physicist_hurt',
      'wisp_hover',
      'wisp_surge',
    ];
    for (const key of names) {
      const json = this.cache.json.get(`${key}__anims`) as Record<string, unknown> | undefined;
      const originRaw = Array.isArray(json?.origin) ? (json.origin as number[]) : [0.5, 0.94];
      const cycleSeconds = typeof json?.cycleSeconds === 'number' ? json.cycleSeconds : 0.7;
      const strideHeights = typeof json?.strideHeights === 'number' ? json.strideHeights : 1.7;
      const durationSeconds = typeof json?.durationSeconds === 'number' ? json.durationSeconds : 0.45;
      this.animMeta[key] = {
        origin: [originRaw[0] ?? 0.5, originRaw[1] ?? 0.94],
        cycleSeconds,
        strideHeights,
        durationSeconds,
      };
    }
  }

  private buildPlatforms(): void {
    this.platformsGroup = this.physics.add.staticGroup();
    for (const p of PLATFORMS) {
      const segCount = Math.max(1, Math.round(p.width / 220));
      const segW = p.width / segCount;
      for (let i = 0; i < segCount; i++) {
        const segX = p.x + segW * (i + 0.5);
        const img = this.add.image(segX, p.y + 18, 'platform_tile');
        img.setDisplaySize(segW + 4, 52);
        img.setDepth(5);
        if (p.zone === 2) img.setTint(0xcce4ff);
        if (p.zone === 3) img.setTint(0xd9c2ff);
      }

      // Align collision top with the visible glowing cyan deck surface (offset +10 from p.y)
      const zone = this.add.zone(p.x + p.width / 2, p.y + 24, p.width, 28);
      this.physics.add.existing(zone, true);
      this.platformsGroup.add(zone);
    }
  }

  private buildSpinNodes(): void {
    for (const def of SPIN_NODES) {
      const spr = this.add
        .image(def.x, def.y, 'spin_node')
        .setDisplaySize(54, 54)
        .setDepth(18)
        .setInteractive({ useHandCursor: true });

      const runtime: SpinNodeRuntime = {
        def,
        sprite: spr,
        linked: false,
        shielded: false,
        scrambledTimer: 0,
        pulsePhase: Math.random() * Math.PI * 2,
      };

      spr.on('pointerdown', () => {
        if (this.screenMode !== 'playing' || this.pausedByModal) return;
        this.tryInteractWithNode(runtime, true);
      });

      this.spinNodes.push(runtime);
    }
  }

  private buildStringRifts(): void {
    for (const def of STRING_RIFTS) {
      const hitZone = this.add
        .zone(def.x, def.y, 136, 86)
        .setInteractive({ useHandCursor: true })
        .setDepth(20);

      const labelText = this.add
        .text(def.x, def.y - 44, `${def.label} · Target: ${def.targetHarmonic}x`, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#ffbe4d',
          stroke: '#070b1e',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(22);

      const runtime: StringRiftRuntime = {
        def,
        currentHarmonic: 0,
        stabilized: false,
        hitZone,
        labelText,
        phase: Math.random() * Math.PI * 2,
      };

      hitZone.on('pointerdown', () => {
        if (this.screenMode !== 'playing' || this.pausedByModal) return;
        this.tryInteractWithRift(runtime, true);
      });

      this.stringRifts.push(runtime);
    }
  }

  private buildEquations(): void {
    for (const def of EQUATIONS) {
      const spr = this.add
        .image(def.x, def.y, 'equation_orb')
        .setDisplaySize(50, 50)
        .setDepth(19);

      const label = this.add
        .text(def.x, def.y - 34, def.formula, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#ffe08a',
          stroke: '#070b1e',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(21);

      this.equations.push({
        def,
        sprite: spr,
        label,
        collected: false,
        baseY: def.y,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private buildWisps(): void {
    const hasHoverAnim = this.anims.exists('wisp_hover');
    const initialTex = this.textures.exists('wisp_hover__f000') ? 'wisp_hover__f000' : 'wisp_fallback';

    for (const w of WISPS) {
      const spr = this.add.sprite(w.x, w.y, initialTex).setDepth(22);
      const meta = this.animMeta['wisp_hover'] ?? { origin: [0.5, 0.5] };
      spr.setOrigin(meta.origin[0], meta.origin[1]);
      if (hasHoverAnim) {
        spr.play('wisp_hover');
      }
      this.wisps.push({
        sprite: spr,
        originX: w.x,
        originY: w.y,
        patrolWidth: w.patrolWidth,
        speed: w.speed,
        dir: -1,
        surgeCooldown: 2.5 + Math.random() * 2.5,
        surging: false,
      });
    }
  }

  private buildPlayer(): void {
    const hasIdle = this.anims.exists('physicist_idle');
    const initialTex = this.textures.exists('physicist_idle__f000')
      ? 'physicist_idle__f000'
      : 'physicist_fallback';

    this.player = this.physics.add.sprite(160, GROUND_Y - 12, initialTex);
    this.player.setDepth(25);
    this.player.setCollideWorldBounds(true);

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setGravityY(1080);
    body.setMaxVelocity(360, 760);
    body.setSize(PLAYER_BODY_W, PLAYER_BODY_H, false);

    this.physics.add.collider(this.player, this.platformsGroup);

    if (hasIdle) {
      this.playPlayerAnim('physicist_idle');
    } else {
      this.player.setOrigin(0.5, 1.0);
      this.syncPlayerBodyOffset(0.5, 1.0);
    }
  }

  private playPlayerAnim(key: string, ignoreIfPlaying = true): void {
    if (ignoreIfPlaying && this.currentPlayerAnim === key) return;
    if (!this.anims.exists(key)) return;

    this.currentPlayerAnim = key;
    const meta = this.animMeta[key] ?? { origin: [0.5, 0.94], cycleSeconds: 0.7, strideHeights: 1.7, durationSeconds: 0.45 };
    this.player.setOrigin(meta.origin[0], meta.origin[1]);
    this.player.anims.timeScale = 1;
    this.player.play(key, ignoreIfPlaying);
    this.syncPlayerBodyOffset(meta.origin[0], meta.origin[1]);
  }

  private syncPlayerBodyOffset(_ox: number, oy: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (!body || !this.player.frame) return;
    const fw = this.player.frame.width;
    const fh = this.player.frame.height;
    body.setSize(PLAYER_BODY_W, PLAYER_BODY_H, false);
    body.setOffset((fw - PLAYER_BODY_W) / 2, oy * fh - PLAYER_BODY_H);
  }

  private setupInputs(): void {
    const kb = this.input.keyboard;
    if (kb) {
      this.cursors = kb.createCursorKeys();
      this.keyA = kb.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyD = kb.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.keyW = kb.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      this.keySpace = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.keyE = kb.addKey(Phaser.Input.Keyboard.KeyCodes.E);
      this.key1 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ONE);
      this.key2 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.TWO);
    }
  }

  private handleResize(width: number, height: number): void {
    if (!this.cameras || !this.cameras.main) return;
    // Responsive zoom so both desktop (1280x720), landscape phone (844x390), and portrait phone (390x844) look balanced
    const targetVisibleHeight = width < 520 ? 640 : 620;
    const zoom = Phaser.Math.Clamp(height / targetVisibleHeight, 0.62, 1.25);
    this.cameras.main.setZoom(zoom);

    const coverW = Math.ceil(width / zoom) + 8;
    const coverH = Math.ceil(height / zoom) + 8;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const scaleBg = Math.max(coverW / 2048, coverH / 1024);

    if (this.bgSpacetime) {
      this.bgSpacetime.setOrigin(0.5, 0.5).setPosition(cx, cy).setSize(coverW, coverH).setTileScale(scaleBg, scaleBg);
    }
    if (this.bgQuantumFoam) {
      this.bgQuantumFoam.setOrigin(0.5, 0.5).setPosition(cx, cy).setSize(coverW, coverH).setTileScale(scaleBg, scaleBg);
    }
  }

  public startGame(): void {
    if (this.screenMode === 'playing') return;
    this.screenMode = 'playing';
    this.pausedByModal = false;
    gameAudio.unlockAndStartBgm();
    this.hud.showBanner('EVENT HORIZON RIM · 10⁴ m', false, 2400);
    this.triggerConcept('smooth_vs_quantum', false); // mark discovered without interrupting very first step
    this.syncHud();
  }

  public restartRun(): void {
    this.scene.restart();
    // Immediately enter playing on restart
    this.time.delayedCall(30, () => {
      this.startGame();
    });
  }

  public setTheory(mode: TheoryMode): void {
    if (this.theoryMode === mode) return;
    this.theoryMode = mode;
    gameAudio.playSfx('switch');
    const color = mode === 'lqg' ? 0x4de8ff : 0xffbe4d;
    this.burstParticles(this.player.x, this.player.y - 44, color, 14);
    this.hud.showBanner(
      mode === 'lqg' ? 'MODE 1: LOOP QUANTUM GRAVITY (Connect Spin Nodes)' : 'MODE 2: STRING THEORY (Tune 1D Harmonics)',
      false,
      1900,
    );
    if (mode === 'string' && this.tutorialStep === 2) {
      this.triggerConcept('vibrating_strings', true);
    }
    this.syncHud();
  }

  private triggerConcept(id: ConceptId, openWizard = true): void {
    if (this.shownConcepts.has(id)) return;
    this.shownConcepts.add(id);
    markConceptDiscovered(id);
    if (openWizard && this.screenMode === 'playing') {
      this.hud.showConceptModal(id);
    }
  }

  public update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.elapsed += dt;

    // Gentle live world animation even on title screen
    this.singularityCore.rotation += dt * 0.42;
    this.updateBackgroundCrossfade(dt);
    this.drawDynamicSpacetimeGrid();

    if (this.screenMode !== 'playing' || this.pausedByModal) {
      const body = this.player.body as Phaser.Physics.Arcade.Body;
      body.setVelocityX(0);
      this.drawLinksAndRifts();
      this.drawProbabilityWaves();
      return;
    }

    this.handlePlayerMovement(dt);
    this.updateEquations(dt);
    this.updateWisps(dt);
    this.updateProbabilityWaves(dt);
    this.updateZoneAndScale();
    this.updateBalanceAndStability(dt);
    this.drawLinksAndRifts();
    this.drawProbabilityWaves();

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.syncHud();
    }
  }

  private updateBackgroundCrossfade(dt: number): void {
    const progress = Phaser.Math.Clamp(this.player.x / (WORLD_WIDTH - 400), 0, 1);
    // Smoothly transition from smooth indigo Relativity grid to glowing Planck Quantum Foam
    this.bgQuantumFoam.setAlpha(Phaser.Math.SmoothStep(progress, 0.18, 0.85));

    const camX = this.cameras.main.scrollX;
    this.bgSpacetime.tilePositionX = camX * 0.18 + this.elapsed * 6;
    this.bgQuantumFoam.tilePositionX = camX * 0.28 + this.elapsed * 12;
    void dt;
  }

  private drawDynamicSpacetimeGrid(): void {
    const gfx = this.worldGridGfx;
    gfx.clear();

    const cam = this.cameras.main;
    const startX = Math.floor(cam.worldView.left / 80) * 80 - 80;
    const endX = cam.worldView.right + 160;
    const progress = Phaser.Math.Clamp(this.player.x / (WORLD_WIDTH - 400), 0, 1);

    // Smooth curved spacetime lines fade into discrete glowing Planck foam hexagons
    const gridAlpha = Math.max(0.06, 0.22 * (1 - progress * 0.6));
    gfx.lineStyle(1, 0x4de8ff, gridAlpha);

    for (let x = startX; x <= endX; x += 80) {
      const jitter = progress > 0.35 ? Math.sin(this.elapsed * 4 + x * 0.05) * progress * 7 : 0;
      gfx.beginPath();
      gfx.moveTo(x + jitter, 140);
      gfx.lineTo(x - jitter * 0.6, GROUND_Y + 80);
      gfx.strokePath();
    }

    for (let y = 200; y <= GROUND_Y + 40; y += 80) {
      gfx.beginPath();
      let first = true;
      for (let x = startX; x <= endX; x += 80) {
        const warp = Math.sin(x * 0.004 + this.elapsed * 1.1) * (10 + progress * 14);
        const py = y + warp;
        if (first) {
          gfx.moveTo(x, py);
          first = false;
        } else {
          gfx.lineTo(x, py);
        }
      }
      gfx.strokePath();
    }
  }

  private handlePlayerMovement(dt: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const touch = this.hud.touchState;

    // Hardware gamepad polling
    let gpAxisX = 0;
    let gpJump = false;
    let gpAction = false;
    let gpSwitch = false;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads?.[0];
    if (pad) {
      if (Math.abs(pad.axes[0] ?? 0) > 0.25) gpAxisX = pad.axes[0];
      const jumpNow = Boolean(pad.buttons[0]?.pressed);
      const actNow = Boolean(pad.buttons[2]?.pressed || pad.buttons[1]?.pressed);
      const swNow = Boolean(pad.buttons[3]?.pressed || pad.buttons[4]?.pressed || pad.buttons[5]?.pressed);
      gpJump = jumpNow && !this.prevGamepadJump;
      gpAction = actNow && !this.prevGamepadAction;
      gpSwitch = swNow && !this.prevGamepadSwitch;
      this.prevGamepadJump = jumpNow;
      this.prevGamepadAction = actNow;
      this.prevGamepadSwitch = swNow;
    }

    if (this.key1 && Phaser.Input.Keyboard.JustDown(this.key1)) this.setTheory('lqg');
    if (this.key2 && Phaser.Input.Keyboard.JustDown(this.key2)) this.setTheory('string');
    if (gpSwitch) this.setTheory(this.theoryMode === 'lqg' ? 'string' : 'lqg');

    const moveLeft = Boolean(this.cursors?.left.isDown || this.keyA?.isDown || touch.left || gpAxisX < -0.25);
    const moveRight = Boolean(this.cursors?.right.isDown || this.keyD?.isDown || touch.right || gpAxisX > 0.25);
    const jumpPressed = Boolean(
      (this.cursors?.up && Phaser.Input.Keyboard.JustDown(this.cursors.up)) ||
        (this.keyW && Phaser.Input.Keyboard.JustDown(this.keyW)) ||
        (this.keySpace && Phaser.Input.Keyboard.JustDown(this.keySpace)) ||
        touch.jumpJustPressed ||
        gpJump,
    );
    const actionPressed = Boolean(
      (this.keyE && Phaser.Input.Keyboard.JustDown(this.keyE)) || touch.actionJustPressed || gpAction,
    );

    // Consume one-shot touch triggers
    touch.jumpJustPressed = false;
    touch.actionJustPressed = false;

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.castTimer > 0) this.castTimer = Math.max(0, this.castTimer - dt);
    if (this.hurtTimer > 0) this.hurtTimer = Math.max(0, this.hurtTimer - dt);

    // Horizontal motion (reduced control briefly during hurt knockback)
    if (this.hurtTimer <= 0) {
      let vx = 0;
      if (moveLeft) vx -= PLAYER_MOVE_SPEED;
      if (moveRight) vx += PLAYER_MOVE_SPEED;
      body.setVelocityX(vx);

      if (vx < -5) this.player.setFlipX(true);
      else if (vx > 5) this.player.setFlipX(false);

      if (Math.abs(vx) > 10) {
        this.tutorialMovedDist += Math.abs(vx) * dt;
        if (this.tutorialStep === 0 && this.tutorialMovedDist > 180) {
          this.tutorialStep = 1;
          this.triggerConcept('spin_networks', true);
          this.syncHud();
        }
      }
    }

    const onGround = body.blocked.down || body.touching.down;
    if (onGround) {
      this.airborneFrames = 0;
    } else {
      this.airborneFrames += 1;
    }

    // Jump / anti-gravity boost
    if (jumpPressed && (onGround || this.airborneFrames < 6)) {
      body.setVelocityY(PLAYER_JUMP_VEL);
      gameAudio.playSfx('jump');
      this.burstParticles(this.player.x, this.player.y, 0x4de8ff, 10);
      this.playPlayerAnim('physicist_jump', false);
    }

    // Fall safety (respawn cleanly on nearest bridge if falling into gap)
    if (this.player.y > WORLD_HEIGHT - 16) {
      this.player.setPosition(Math.max(120, this.player.x - 140), GROUND_Y - 120);
      body.setVelocity(0, 0);
      this.applyStabilityDelta(-8);
      gameAudio.playSfx('wave_hit');
    }

    // Activate Theory Tool (E / Action button)
    if (actionPressed) {
      this.activateNearestTool();
    }

    // Choose character animation
    if (this.hurtTimer > 0) {
      this.playPlayerAnim('physicist_hurt');
    } else if (this.castTimer > 0) {
      this.playPlayerAnim('physicist_cast');
    } else if (this.airborneFrames >= 4) {
      this.playPlayerAnim('physicist_jump');
    } else if (Math.abs(body.velocity.x) > 20) {
      this.playPlayerAnim('physicist_run');
      // Synchronize gait playback speed to horizontal velocity
      const meta = this.animMeta['physicist_run'];
      if (meta) {
        const rate = Phaser.Math.Clamp(
          (Math.abs(body.velocity.x) * meta.cycleSeconds) / (meta.strideHeights * 96),
          0.7,
          1.8,
        );
        this.player.anims.timeScale = rate;
      }
    } else {
      this.playPlayerAnim('physicist_idle');
    }
  }

  private activateNearestTool(): void {
    if (this.theoryMode === 'lqg') {
      let best: SpinNodeRuntime | null = null;
      let bestDist = LINK_RANGE;
      for (const n of this.spinNodes) {
        if (n.linked && n.scrambledTimer <= 0) continue;
        const d = Phaser.Math.Distance.Between(this.player.x, this.player.y - 44, n.def.x, n.def.y);
        if (d < bestDist) {
          bestDist = d;
          best = n;
        }
      }
      if (best) {
        this.tryInteractWithNode(best, false);
      } else {
        this.hud.showBanner('Move closer to an unlinked cyan Spin Node to connect it!', false, 1500);
      }
    } else {
      let bestRift: StringRiftRuntime | null = null;
      let bestDist = RIFT_RANGE;
      for (const r of this.stringRifts) {
        if (r.stabilized) continue;
        const d = Phaser.Math.Distance.Between(this.player.x, this.player.y - 44, r.def.x, r.def.y);
        if (d < bestDist) {
          bestDist = d;
          bestRift = r;
        }
      }
      if (bestRift) {
        this.tryInteractWithRift(bestRift, false);
      } else {
        this.hud.showBanner('Approach an amber Infinity Rift to tune its 1D String!', false, 1500);
      }
    }
  }

  private tryInteractWithNode(node: SpinNodeRuntime, fromClick: boolean): void {
    const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y - 44, node.def.x, node.def.y);
    if (dist > LINK_RANGE + (fromClick ? 90 : 0)) {
      this.hud.showBanner('Move closer to link this Spin Network node!', false, 1400);
      return;
    }

    if (this.theoryMode !== 'lqg') {
      if (fromClick) {
        this.setTheory('lqg');
      } else {
        this.hud.showBanner('Switch to Mode 1 (LQG) to link Spin Nodes!', false, 1500);
        return;
      }
    }

    node.linked = true;
    node.scrambledTimer = 0;
    this.castTimer = 0.35;
    this.playPlayerAnim('physicist_cast', false);
    gameAudio.playSfx('node_link', { jitter: 0.08 });
    this.burstParticles(node.def.x, node.def.y, 0x4de8ff, 22);
    navigator.vibrate?.(15);

    this.score += 120;
    this.balance = Phaser.Math.Clamp(this.balance + 18, -100, 100);
    this.applyStabilityDelta(8);

    // Check if the entire cluster is now linked -> activate Spin-Foam Shield!
    const cluster = this.spinNodes.filter((n) => n.def.clusterId === node.def.clusterId);
    const allLinked = cluster.every((n) => n.linked && n.scrambledTimer <= 0);
    if (allLinked) {
      for (const n of cluster) n.shielded = true;
      this.score += 250;
      this.applyStabilityDelta(12);
      gameAudio.playSfx('surge_clear', { volume: 0.65 });
      this.hud.showBanner('SPIN-FOAM SHIELD ACTIVE! Cluster protected from Probability Waves!', false, 2300);
      for (const n of cluster) {
        this.burstParticles(n.def.x, n.def.y, 0x4effb8, 24);
      }
    }

    if (this.tutorialStep === 1) {
      this.tutorialStep = 2;
    }

    this.checkSingularityVictory();
    this.syncHud();
  }

  private tryInteractWithRift(rift: StringRiftRuntime, fromClick: boolean): void {
    const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y - 44, rift.def.x, rift.def.y);
    if (dist > RIFT_RANGE + (fromClick ? 90 : 0)) {
      this.hud.showBanner('Move closer to tune this 1D Vibrating String!', false, 1400);
      return;
    }

    if (this.theoryMode !== 'string') {
      if (fromClick) {
        this.setTheory('string');
      } else {
        this.hud.showBanner('Switch to Mode 2 (String Theory) to tune Infinity Rifts!', false, 1500);
        return;
      }
    }

    if (rift.def.targetHarmonic > this.maxHarmonicUnlocked) {
      this.hud.showBanner(
        `Collect more Golden Equations to unlock ${rift.def.targetHarmonic}x String Harmonics!`,
        true,
        2400,
      );
      gameAudio.playSfx('wave_hit', { volume: 0.45 });
      return;
    }

    this.castTimer = 0.35;
    this.playPlayerAnim('physicist_cast', false);

    // Tune up to target harmonic
    rift.currentHarmonic = Math.min(rift.def.targetHarmonic, rift.currentHarmonic + 1);
    const pitchRate = 0.85 + rift.currentHarmonic * 0.2;
    gameAudio.playSfx('string_tune', { rate: pitchRate });
    this.burstParticles(rift.def.x, rift.def.y, 0xffbe4d, 22);
    navigator.vibrate?.(15);

    if (rift.currentHarmonic >= rift.def.targetHarmonic) {
      rift.stabilized = true;
      rift.labelText.setText(`${rift.def.label} · HARMONIZED ✓`);
      rift.labelText.setColor('#4effb8');
      this.score += 300;
      this.balance = Phaser.Math.Clamp(this.balance - 24, -100, 100);
      this.applyStabilityDelta(15);
      gameAudio.playSfx('surge_clear', { volume: 0.7 });
      this.burstParticles(rift.def.x, rift.def.y, 0x4effb8, 30);
      this.hud.showBanner('INFINITY SMOOTHED! 1D String Harmonic Resonance Achieved!', false, 2200);

      if (this.tutorialStep === 2) {
        this.tutorialStep = 3;
      }
      this.checkSingularityVictory();
    } else {
      rift.labelText.setText(`${rift.def.label} · ${rift.currentHarmonic}x / ${rift.def.targetHarmonic}x (Tune Again)`);
      this.score += 60;
      this.balance = Phaser.Math.Clamp(this.balance - 10, -100, 100);
    }

    this.syncHud();
  }

  private updateEquations(dt: number): void {
    for (const eq of this.equations) {
      if (eq.collected) continue;
      eq.phase += dt * 2.6;
      eq.sprite.y = eq.baseY + Math.sin(eq.phase) * 7;
      eq.label.y = eq.sprite.y - 34;

      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y - 44, eq.sprite.x, eq.sprite.y);
      if (d < 52) {
        eq.collected = true;
        eq.sprite.setVisible(false);
        eq.label.setVisible(false);
        this.equationsCollected += 1;
        this.score += 200;
        this.applyStabilityDelta(10);
        this.unlockedWorkflows.push(eq.def.workflowName);

        // Unlock higher string harmonics as equations are collected
        if (this.equationsCollected >= 2) this.maxHarmonicUnlocked = Math.max(this.maxHarmonicUnlocked, 2);
        if (this.equationsCollected >= 4) this.maxHarmonicUnlocked = Math.max(this.maxHarmonicUnlocked, 3);

        gameAudio.playSfx('equation');
        this.burstParticles(eq.sprite.x, eq.sprite.y, 0xffbe4d, 28);
        navigator.vibrate?.(20);
        this.hud.showBanner(`EQUATION: ${eq.def.formula} · ${eq.def.unlockTitle}!`, false, 3000);

        if (this.equationsCollected === 3) {
          this.triggerConcept('real_world_experiments', true);
        }
        this.syncHud();
      }
    }
  }

  private updateWisps(dt: number): void {
    for (const w of this.wisps) {
      w.sprite.x += w.dir * w.speed * dt;
      w.sprite.y = w.originY + Math.sin(this.elapsed * 3 + w.originX * 0.01) * 16;

      if (w.sprite.x < w.originX - w.patrolWidth / 2) {
        w.dir = 1;
        w.sprite.setFlipX(true);
      } else if (w.sprite.x > w.originX + w.patrolWidth / 2) {
        w.dir = -1;
        w.sprite.setFlipX(false);
      }

      w.surgeCooldown -= dt;
      if (w.surgeCooldown <= 0 && !w.surging) {
        w.surging = true;
        w.surgeCooldown = 3.5 + Math.random() * 2;
        if (this.anims.exists('wisp_surge')) {
          w.sprite.play('wisp_surge');
          w.sprite.once('animationcomplete', () => {
            w.surging = false;
            if (this.anims.exists('wisp_hover')) w.sprite.play('wisp_hover');
          });
        } else {
          w.surging = false;
        }
      }

      // Check collision with player
      if (this.invulnTimer <= 0) {
        const d = Phaser.Math.Distance.Between(this.player.x, this.player.y - 44, w.sprite.x, w.sprite.y);
        if (d < 44) {
          this.hitPlayerByQuantumHazard(w.sprite.x, 'Quantum Anomaly bump! Stability -10%');
        }
      }
    }
  }

  private updateProbabilityWaves(dt: number): void {
    // Spawn rolling probability waves once player passes tutorial area
    if (this.player.x > 950) {
      this.waveSpawnTimer -= dt;
      if (this.waveSpawnTimer <= 0) {
        this.waveSpawnTimer = 7.5 - this.zoneIndex * 0.8;
        const spawnX = Math.min(WORLD_WIDTH - 80, this.player.x + 640);
        this.probWaves.push({
          x: spawnX,
          y: GROUND_Y - 56,
          width: 44,
          height: 112,
          speed: 235 + this.zoneIndex * 24,
          phase: 0,
          active: true,
          hitPlayerCooldown: 0,
        });
        this.hud.showBanner('⚠ QUANTUM TIDE PROBABILITY WAVE INCOMING — JUMP!', true, 2000);
        this.triggerConcept('probability_waves', true);
      }
    }

    for (const wave of this.probWaves) {
      if (!wave.active) continue;
      wave.x -= wave.speed * dt;
      wave.phase += dt * 8;
      if (wave.hitPlayerCooldown > 0) wave.hitPlayerCooldown -= dt;

      if (wave.x < this.player.x - 750 || wave.x < -80) {
        wave.active = false;
        continue;
      }

      // Check scrambling unshielded spin nodes
      for (const n of this.spinNodes) {
        if (n.linked && !n.shielded && n.scrambledTimer <= 0) {
          if (Math.abs(wave.x - n.def.x) < 28 && Math.abs(wave.y - n.def.y) < 95) {
            n.linked = false;
            n.scrambledTimer = 3.5;
            this.burstParticles(n.def.x, n.def.y, 0xf466d8, 18);
            this.hud.showBanner('Probability Wave scrambled an unshielded Spin Node!', true, 1900);
          }
        }
      }

      // Check player hit (jump over wave to dodge!)
      if (wave.hitPlayerCooldown <= 0 && this.invulnTimer <= 0) {
        const dx = Math.abs(this.player.x - wave.x);
        const playerBottom = this.player.y;
        const waveTop = wave.y - wave.height / 2 + 12;
        if (dx < 28 && playerBottom > waveTop) {
          wave.hitPlayerCooldown = 1.0;
          this.hitPlayerByQuantumHazard(wave.x, 'Hit by Probability Wave! Jump over rolling tides!');
        }
      }
    }

    // Tick scrambled timers
    for (const n of this.spinNodes) {
      if (n.scrambledTimer > 0) {
        n.scrambledTimer = Math.max(0, n.scrambledTimer - dt);
      }
    }

    this.probWaves = this.probWaves.filter((w) => w.active);
  }

  private hitPlayerByQuantumHazard(hazardX: number, msg: string): void {
    this.hurtTimer = 0.42;
    this.invulnTimer = 1.25;
    this.playPlayerAnim('physicist_hurt', false);
    gameAudio.playSfx('wave_hit');
    this.burstParticles(this.player.x, this.player.y - 44, 0xf466d8, 20);
    navigator.vibrate?.(35);

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const knockDir = this.player.x < hazardX ? -1 : 1;
    body.setVelocity(knockDir * 210, -240);

    // Phaser 4 safe fill tint flash
    this.player.setTint(0xff66cc).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(140, () => {
      if (this.player && this.player.active) {
        this.player.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }
    });

    this.applyStabilityDelta(-11);
    this.balance = Phaser.Math.Clamp(this.balance + 14, -100, 100);
    this.hud.showBanner(msg, true, 1800);
    this.syncHud();
  }

  private updateZoneAndScale(): void {
    let newZone = 0;
    for (const z of ZONES) {
      if (this.player.x >= z.startX) {
        newZone = z.index;
      }
    }
    if (newZone !== this.zoneIndex) {
      this.zoneIndex = newZone;
      const info = ZONES[newZone];
      this.hud.showBanner(`${info.name} · SCALE ${info.scaleLabel}`, false, 2600);
      if (newZone === 3) {
        this.triggerConcept('planck_length', true);
      }
    }
  }

  private updateBalanceAndStability(dt: number): void {
    // Deeper zones gently push equations out of balance toward quantum foam chaos unless stabilized
    const drift = (0.8 + this.zoneIndex * 0.9) * dt;
    const unstabilizedRifts = this.stringRifts.filter((r) => !r.stabilized).length;
    if (unstabilizedRifts > 0) {
      this.balance = Phaser.Math.Clamp(this.balance + drift * (this.zoneIndex >= 2 ? 1.15 : 0.4), -100, 100);
    }

    // If severely out of balance (|balance| > 62), stability slowly drains from infinity surges
    if (Math.abs(this.balance) > 62) {
      this.applyStabilityDelta(-2.6 * dt);
    } else if (Math.abs(this.balance) <= 24) {
      // Reward keeping balance near the sweet spot
      this.applyStabilityDelta(0.8 * dt);
    }

    if (this.stability <= 0 && this.screenMode === 'playing') {
      this.finishRun(false);
    }
  }

  private applyStabilityDelta(delta: number): void {
    this.stability = Phaser.Math.Clamp(this.stability + delta, 0, 100);
  }

  private checkSingularityVictory(): void {
    const coreNodes = this.spinNodes.filter((n) => n.def.clusterId === 'cluster_core');
    const coreRift = this.stringRifts.find((r) => r.def.id === 'r_core');
    const allCoreNodesLinked = coreNodes.every((n) => n.linked);
    const coreStringTuned = Boolean(coreRift?.stabilized);

    if (allCoreNodesLinked && coreStringTuned && !this.singularityTamed) {
      this.singularityTamed = true;
      this.score += 1000 + Math.round(this.stability * 5);
      this.balance = 0;
      gameAudio.playSfx('surge_clear', { volume: 0.95 });
      this.burstParticles(SINGULARITY_CORE_POS.x, SINGULARITY_CORE_POS.y, 0x4effb8, 50);
      this.burstParticles(SINGULARITY_CORE_POS.x, SINGULARITY_CORE_POS.y, 0xffbe4d, 40);
      this.time.delayedCall(650, () => {
        if (this.screenMode === 'playing') {
          this.finishRun(true);
        }
      });
    }
  }

  private finishRun(victory: boolean): void {
    this.screenMode = victory ? 'victory' : 'gameover';
    recordRunResult(this.score, this.stability, victory);
    this.syncHud();
    this.hud.showEndReport({
      victory,
      score: this.score,
      stability: this.stability,
      equationsCollected: this.equationsCollected,
      totalEquations: EQUATIONS.length,
      workflows: [...new Set(this.unlockedWorkflows)],
    });
  }

  private drawLinksAndRifts(): void {
    const gfx = this.linkGfx;
    gfx.clear();

    // 1. Draw LQG Spin Network cluster links
    const clusters = new Map<string, SpinNodeRuntime[]>();
    for (const n of this.spinNodes) {
      n.pulsePhase += 0.05;
      const list = clusters.get(n.def.clusterId) ?? [];
      list.push(n);
      clusters.set(n.def.clusterId, list);

      // Visual state on node sprite
      if (n.scrambledTimer > 0) {
        n.sprite.setTint(0xf466d8);
      } else if (n.shielded) {
        n.sprite.setTint(0x6fffc6);
      } else if (n.linked) {
        n.sprite.setTint(0x4de8ff);
      } else {
        n.sprite.clearTint();
      }
      const scalePulse = 1 + Math.sin(n.pulsePhase) * 0.05;
      n.sprite.setDisplaySize(54 * scalePulse, 54 * scalePulse);
    }

    for (const [, nodes] of clusters) {
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          if (a.linked && b.linked) {
            const color = a.shielded && b.shielded ? 0x4effb8 : 0x4de8ff;
            gfx.lineStyle(5, color, 0.35);
            gfx.lineBetween(a.def.x, a.def.y, b.def.x, b.def.y);
            gfx.lineStyle(2, 0xffffff, 0.9);
            gfx.lineBetween(a.def.x, a.def.y, b.def.x, b.def.y);
          } else {
            // Subtle dashed guide showing potential LQG lattice bond
            gfx.lineStyle(1.5, 0x4de8ff, 0.22);
            gfx.lineBetween(a.def.x, a.def.y, b.def.x, b.def.y);
          }
        }
      }
    }

    // 2. Draw String Theory 1D Vibrating Strings over Infinity Rifts
    for (const r of this.stringRifts) {
      r.phase += 0.1;
      const x0 = r.def.x - 58;
      const x1 = r.def.x + 58;
      const yMid = r.def.y;
      const color = r.stabilized ? 0x4effb8 : r.currentHarmonic > 0 ? 0xffbe4d : 0xf466d8;

      // Anchor pins
      gfx.fillStyle(color, 0.9);
      gfx.fillCircle(x0, yMid, 5);
      gfx.fillCircle(x1, yMid, 5);

      // Vibrating 1D string standing wave
      gfx.lineStyle(4, color, 0.35);
      this.strokeVibratingString(gfx, x0, x1, yMid, r);
      gfx.lineStyle(2, 0xffffff, 0.92);
      this.strokeVibratingString(gfx, x0, x1, yMid, r);
    }
  }

  private strokeVibratingString(
    gfx: Phaser.GameObjects.Graphics,
    x0: number,
    x1: number,
    yMid: number,
    r: StringRiftRuntime,
  ): void {
    const segs = 28;
    const harmonic = r.currentHarmonic > 0 ? r.currentHarmonic : 1;
    gfx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = Phaser.Math.Linear(x0, x1, t);
      const envelope = Math.sin(Math.PI * t);
      let yOff = 0;
      if (r.currentHarmonic === 0) {
        // Chaotic infinity spike
        yOff = envelope * (Math.sin(t * 18 + r.phase * 2.4) * 18 + Math.cos(t * 31 - r.phase * 3) * 9);
      } else {
        // Clean harmonic standing wave (1st, 2nd, or 3rd overtone)
        yOff = Math.sin(Math.PI * harmonic * t) * Math.sin(r.phase * 1.6) * (r.stabilized ? 15 : 22);
      }
      if (i === 0) gfx.moveTo(x, yMid + yOff);
      else gfx.lineTo(x, yMid + yOff);
    }
    gfx.strokePath();
  }

  private drawProbabilityWaves(): void {
    const gfx = this.waveGfx;
    gfx.clear();

    for (const w of this.probWaves) {
      if (!w.active) continue;
      // Glowing violet-cyan rolling probability tide crest
      gfx.fillStyle(0xb94dff, 0.24);
      gfx.fillRoundedRect(w.x - w.width / 2, w.y - w.height / 2, w.width, w.height, 14);

      gfx.lineStyle(3, 0xf466d8, 0.9);
      gfx.beginPath();
      const steps = 18;
      for (let i = 0; i <= steps; i++) {
        const ty = i / steps;
        const py = w.y - w.height / 2 + ty * w.height;
        const px = w.x + Math.sin(ty * Math.PI * 3 + w.phase) * 14;
        if (i === 0) gfx.moveTo(px, py);
        else gfx.lineTo(px, py);
      }
      gfx.strokePath();
    }
  }

  private burstParticles(x: number, y: number, tint: number, count: number): void {
    if (!this.emitter) return;
    this.emitter.setParticleTint(tint);
    this.emitter.explode(count, x, y);
  }

  private getSnapshot(): GameStateSnapshot {
    const body = this.player?.body as Phaser.Physics.Arcade.Body | undefined;
    const zone = ZONES[this.zoneIndex] ?? ZONES[0];
    return {
      screen: this.screenMode,
      score: Math.round(this.score),
      lives: this.lives,
      stability: Math.round(this.stability),
      balance: Math.round(this.balance),
      theoryMode: this.theoryMode,
      equationsCollected: this.equationsCollected,
      totalEquations: EQUATIONS.length,
      maxHarmonicUnlocked: this.maxHarmonicUnlocked,
      zoneIndex: this.zoneIndex,
      scaleLabel: zone.scaleLabel,
      tutorialStep: this.tutorialStep,
      singularityTamed: this.singularityTamed,
      player: {
        x: Math.round(this.player?.x ?? 0),
        y: Math.round(this.player?.y ?? 0),
        vx: Math.round(body?.velocity.x ?? 0),
        vy: Math.round(body?.velocity.y ?? 0),
        onGround: Boolean(body?.blocked.down || body?.touching.down),
      },
    };
  }

  private syncHud(): void {
    const snap = this.getSnapshot();
    this.hud.syncState(snap);
    if (window.game) {
      window.game.state = snap;
    }
  }

  private registerWindowHandle(): void {
    window.game = {
      state: this.getSnapshot(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(dt);
        }
        this.syncHud();
      },
      pause: () => {
        this.pausedByModal = true;
      },
      resume: () => {
        this.pausedByModal = false;
      },
      startGame: () => this.startGame(),
      setTheory: (mode: TheoryMode) => this.setTheory(mode),
    };
  }
}
