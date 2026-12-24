import Phaser from 'phaser';
import {
  ConceptId,
  LabMode,
  LabTelemetry,
  QuantumParams,
  ScreenState,
} from '../types';
import {
  computeMomentumSpread,
  computeTunnelingProbability,
  sampleOscilloscopeWave,
} from '../physics/quantumMath';
import { MODE_CONFIG } from '../data/education';
import { gameEvents } from '../systems/events';
import { LabAudio } from '../systems/audioManager';

interface WavePacket {
  x: number; // normalized 0..1 across chamber track
  vx: number;
  width: number; // spatial width (tied to Δx)
  freq: number; // internal ripple frequency (tied to Δp)
  amplitude: number;
  kind: 'incident' | 'reflected' | 'tunneled';
  hasSplit: boolean;
  probSnapshot: number;
  alive: boolean;
}

interface StrayPacket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  sprite: Phaser.GameObjects.Image;
  pulsePhase: number;
  beingPulled: boolean;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

interface FloatingCallout {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

export class LabScene extends Phaser.Scene {
  private audio!: LabAudio;

  // Screen & simulation state
  public screen: ScreenState = 'title';
  public mode: LabMode = 'stellar';
  public params: QuantumParams = {
    barrierThickness: 0.62,
    particleEnergy: 0.55,
    positionDeltaX: 0.55,
  };

  public score = 0;
  public containment = 100;
  public output = 0;
  public strain = 0;
  public surgeActive = false;
  public autoPulse = false;
  public microchipUnlocked = false;
  public tunneledCount = 0;
  public packetsCollected = 0;
  public tutorialStep = 0; // 0..3, -1 when done/skipped

  private simTime = 0;
  private modalPaused = false;
  private autoPulseTimer = 0;
  private attractPulseTimer = 0;
  private alarmTimer = 0;
  private surgeHeat = 0;
  private nextSurgeThreshold = 26;
  private tunnelChanceAccum = 0;
  private telemetryTimer = 0;
  private seenConcepts = new Set<ConceptId>();
  private hasAdjustedBarrierOrEnergy = false;
  private hasAdjustedDeltaX = false;
  private surgeAlertFlash = 0;

  // Layout bounds (updated on resize)
  private chamberLeft = 90;
  private chamberRight = 1190;
  private chamberTop = 100;
  private chamberBottom = 560;
  private chamberCenterY = 330;

  // Display objects
  private bgStellar!: Phaser.GameObjects.Image;
  private bgMicrochip!: Phaser.GameObjects.Image;
  private darkVeil!: Phaser.GameObjects.Rectangle;
  private gridGfx!: Phaser.GameObjects.Graphics;
  private barrierGfx!: Phaser.GameObjects.Graphics;
  private waveGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;

  private emitterSprite!: Phaser.GameObjects.Image;
  private fusionTargetSprite!: Phaser.GameObjects.Image;
  private stmProbeSprite!: Phaser.GameObjects.Image;
  private collectorSprite!: Phaser.GameObjects.Image;

  private labelEmitter!: Phaser.GameObjects.Text;
  private labelBarrier!: Phaser.GameObjects.Text;
  private labelTarget!: Phaser.GameObjects.Text;
  private labelEnergyLine!: Phaser.GameObjects.Text;
  private labelV0Line!: Phaser.GameObjects.Text;

  // Dynamic entities
  private packets: WavePacket[] = [];
  private strays: StrayPacket[] = [];
  private sparks: Spark[] = [];
  private callouts: FloatingCallout[] = [];

  // Magnetic collector position & controls
  public collectorX = 640;
  public collectorY = 330;
  private targetCollectorX = 640;
  private targetCollectorY = 330;
  private pointerActive = false;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd?: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
  };

  private resizeHandler?: () => void;

  constructor(audio: LabAudio) {
    super({ key: 'LabScene' });
    this.audio = audio;
  }

  public preload(): void {
    this.load.image('bg_stellar', 'assets/backgrounds/stellar_chamber.png');
    this.load.image('bg_microchip', 'assets/backgrounds/microchip_chamber.png');
    this.load.image('emitter', 'assets/sprites/emitter_nozzle.png');
    this.load.image('fusion_target', 'assets/sprites/fusion_target.png');
    this.load.image('stm_probe', 'assets/sprites/stm_probe.png');
    this.load.image('collector', 'assets/sprites/magnetic_collector.png');
    this.load.image('stray_packet', 'assets/sprites/stray_packet.png');
  }

  public create(): void {
    // Reset arrays on scene start/restart
    this.packets = [];
    this.strays = [];
    this.sparks = [];
    this.callouts = [];

    this.bgStellar = this.add.image(0, 0, 'bg_stellar').setOrigin(0.5);
    this.bgMicrochip = this.add.image(0, 0, 'bg_microchip').setOrigin(0.5).setVisible(false);
    this.darkVeil = this.add.rectangle(0, 0, 1280, 720, 0x040817, 0.56).setOrigin(0);

    this.gridGfx = this.add.graphics();
    this.barrierGfx = this.add.graphics();
    this.waveGfx = this.add.graphics();
    this.fxGfx = this.add.graphics();

    this.emitterSprite = this.add.image(0, 0, 'emitter').setOrigin(0.5);
    this.fusionTargetSprite = this.add.image(0, 0, 'fusion_target').setOrigin(0.5);
    this.stmProbeSprite = this.add.image(0, 0, 'stm_probe').setOrigin(0.5).setVisible(false);

    this.collectorSprite = this.add
      .image(0, 0, 'collector')
      .setOrigin(0.5)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.72)
      .setDepth(15);

    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '12px',
      color: '#9cb3d1',
      backgroundColor: 'rgba(6, 12, 28, 0.72)',
      padding: { x: 6, y: 3 },
    };

    this.labelEmitter = this.add.text(0, 0, 'EMITTER', labelStyle).setOrigin(0.5).setDepth(12);
    this.labelBarrier = this.add
      .text(0, 0, 'ENERGY BARRIER', { ...labelStyle, color: '#f472ff' })
      .setOrigin(0.5)
      .setDepth(12);
    this.labelTarget = this.add
      .text(0, 0, 'FUSION CORE', { ...labelStyle, color: '#ffd166' })
      .setOrigin(0.5)
      .setDepth(12);
    this.labelV0Line = this.add
      .text(0, 0, 'V₀ BARRIER', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: '#f472ff',
      })
      .setOrigin(0, 0.5)
      .setDepth(12);
    this.labelEnergyLine = this.add
      .text(0, 0, 'E PARTICLE', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: '#ffd166',
      })
      .setOrigin(0, 0.5)
      .setDepth(12);

    this.layoutChamber();
    this.collectorX = (this.chamberLeft + this.chamberRight) * 0.5;
    this.collectorY = this.chamberCenterY;
    this.targetCollectorX = this.collectorX;
    this.targetCollectorY = this.collectorY;
    this.collectorSprite.setPosition(this.collectorX, this.collectorY);

    // Input setup: pointer drag/move steers magnetic field directly
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.audio.unlockAndStartBgm();
      this.pointerActive = true;
      this.updateCollectorTargetFromPointer(pointer.x, pointer.y);
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown || !pointer.wasTouch) {
        this.pointerActive = true;
        this.updateCollectorTargetFromPointer(pointer.x, pointer.y);
      }
    });

    this.input.on('pointerup', () => {
      this.pointerActive = false;
    });

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        SPACE: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      };
      this.wasd.SPACE.on('down', () => {
        if (this.screen === 'playing' && !this.modalPaused) {
          this.launchWave();
        }
      });
    }

    this.resizeHandler = () => this.layoutChamber();
    this.scale.on('resize', this.resizeHandler);

    this.bindUiEvents();

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      this.unbindUiEvents();
    });

    // Launch one ambient wave immediately so title screen looks alive
    this.spawnWavePacket();
    this.emitTelemetry();
  }

  private onUiStart = (): void => {
    this.audio.unlockAndStartBgm();
    this.audio.playSfx('click');
    this.startGame();
  };

  private onUiParams = (partial: Partial<QuantumParams>): void => {
    this.setParams(partial);
  };

  private onUiLaunch = (): void => {
    this.audio.unlockAndStartBgm();
    if (this.screen === 'playing' && !this.modalPaused) {
      this.launchWave();
    }
  };

  private onUiToggleAuto = (): void => {
    this.audio.unlockAndStartBgm();
    this.audio.playSfx('click');
    this.autoPulse = !this.autoPulse;
    this.emitTelemetry();
  };

  private onUiSwitchMode = (nextMode: LabMode): void => {
    this.audio.unlockAndStartBgm();
    this.audio.playSfx('click');
    this.setMode(nextMode);
  };

  private onUiReplay = (): void => {
    this.audio.unlockAndStartBgm();
    this.audio.playSfx('click');
    this.resetChamber(this.mode);
  };

  private onUiPauseModal = (paused: boolean): void => {
    this.modalPaused = paused;
  };

  private onUiSkipTutorial = (): void => {
    this.audio.playSfx('click');
    this.tutorialStep = -1;
    this.emitTelemetry();
  };

  private onUiToggleMute = (): void => {
    const muted = this.audio.toggleMute();
    gameEvents.emit('sim:mute-changed', muted);
  };

  private bindUiEvents(): void {
    gameEvents.on('ui:start', this.onUiStart);
    gameEvents.on('ui:params', this.onUiParams);
    gameEvents.on('ui:launch', this.onUiLaunch);
    gameEvents.on('ui:toggle-auto', this.onUiToggleAuto);
    gameEvents.on('ui:switch-mode', this.onUiSwitchMode);
    gameEvents.on('ui:replay', this.onUiReplay);
    gameEvents.on('ui:pause-modal', this.onUiPauseModal);
    gameEvents.on('ui:skip-tutorial', this.onUiSkipTutorial);
    gameEvents.on('ui:toggle-mute', this.onUiToggleMute);
  }

  private unbindUiEvents(): void {
    gameEvents.off('ui:start', this.onUiStart);
    gameEvents.off('ui:params', this.onUiParams);
    gameEvents.off('ui:launch', this.onUiLaunch);
    gameEvents.off('ui:toggle-auto', this.onUiToggleAuto);
    gameEvents.off('ui:switch-mode', this.onUiSwitchMode);
    gameEvents.off('ui:replay', this.onUiReplay);
    gameEvents.off('ui:pause-modal', this.onUiPauseModal);
    gameEvents.off('ui:skip-tutorial', this.onUiSkipTutorial);
    gameEvents.off('ui:toggle-mute', this.onUiToggleMute);
  }

  public startGame(): void {
    this.resetChamber('stellar');
  }

  public resetChamber(mode: LabMode): void {
    this.mode = mode;
    this.screen = 'playing';
    this.modalPaused = false;
    this.score = mode === 'stellar' ? 0 : this.score;
    this.containment = 100;
    this.output = 0;
    this.strain = 0;
    this.surgeActive = false;
    this.surgeHeat = 0;
    this.nextSurgeThreshold = 24;
    this.tunnelChanceAccum = 0;
    this.tunneledCount = 0;
    this.packetsCollected = 0;
    this.autoPulseTimer = 0;
    this.alarmTimer = 0;
    this.surgeAlertFlash = 0;

    // Clear existing dynamic entities
    this.packets = [];
    for (const s of this.strays) s.sprite.destroy();
    this.strays = [];
    for (const c of this.callouts) c.text.destroy();
    this.callouts = [];
    this.sparks = [];

    this.applyModeVisuals();
    this.layoutChamber();

    if (mode === 'microchip') {
      this.tutorialStep = -1;
      this.triggerConceptOnce('microchip_stm');
    }

    this.emitTelemetry();
  }

  public setMode(mode: LabMode): void {
    if (mode === 'microchip') {
      this.microchipUnlocked = true;
    }
    this.resetChamber(mode);
  }

  public setParams(partial: Partial<QuantumParams>): void {
    const prevDx = this.params.positionDeltaX;
    const prevL = this.params.barrierThickness;
    const prevE = this.params.particleEnergy;

    if (typeof partial.barrierThickness === 'number') {
      this.params.barrierThickness = Phaser.Math.Clamp(partial.barrierThickness, 0.15, 1.0);
    }
    if (typeof partial.particleEnergy === 'number') {
      this.params.particleEnergy = Phaser.Math.Clamp(partial.particleEnergy, 0.18, 0.9);
    }
    if (typeof partial.positionDeltaX === 'number') {
      this.params.positionDeltaX = Phaser.Math.Clamp(partial.positionDeltaX, 0.18, 1.0);
    }

    if (
      Math.abs(this.params.barrierThickness - prevL) > 0.03 ||
      Math.abs(this.params.particleEnergy - prevE) > 0.03
    ) {
      this.hasAdjustedBarrierOrEnergy = true;
    }

    if (Math.abs(this.params.positionDeltaX - prevDx) > 0.04) {
      this.hasAdjustedDeltaX = true;
      if (this.screen === 'playing' && this.params.positionDeltaX < 0.42) {
        this.triggerConceptOnce('heisenberg');
      }
    }

    // Check tutorial step progression
    const prob = computeTunnelingProbability(this.params);
    if (this.screen === 'playing') {
      if (this.tutorialStep === 1 && this.hasAdjustedBarrierOrEnergy && prob >= 0.3) {
        this.tutorialStep = 2;
      } else if (this.tutorialStep === 2 && this.hasAdjustedDeltaX && this.params.positionDeltaX <= 0.42) {
        this.tutorialStep = 3;
        if (!this.surgeActive) {
          this.triggerThermalSurge();
        }
      }
    }

    this.emitTelemetry();
  }

  public launchWave(): void {
    if (this.screen !== 'playing') return;
    this.spawnWavePacket();
    this.audio.playSfx('launch', {
      volume: 0.48,
      rate: 0.9 + this.params.particleEnergy * 0.35,
      jitter: 0.05,
    });

    if (this.tutorialStep === 0) {
      this.tutorialStep = 1;
      this.emitTelemetry();
    }
  }

  private spawnWavePacket(): void {
    const prob = computeTunnelingProbability(this.params);
    const deltaP = computeMomentumSpread(this.params.positionDeltaX);
    this.packets.push({
      x: 0.06,
      vx: 0.36 + this.params.particleEnergy * 0.22,
      width: 0.035 + this.params.positionDeltaX * 0.09,
      freq: 22 + deltaP * 9,
      amplitude: 1.0,
      kind: 'incident',
      hasSplit: false,
      probSnapshot: prob,
      alive: true,
    });
  }

  public triggerThermalSurge(): void {
    if (this.screen !== 'playing' || this.surgeActive) return;
    this.surgeActive = true;
    this.surgeAlertFlash = 1.0;
    this.alarmTimer = 0;
    this.audio.playSfx('alarm', { volume: 0.52 });

    const count = this.mode === 'stellar' ? 5 : 6;
    const cx = (this.chamberLeft + this.chamberRight) * 0.5;
    const cy = this.chamberCenterY;
    const spanX = this.chamberRight - this.chamberLeft;
    const spanY = this.chamberBottom - this.chamberTop;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const dist = 60 + Math.random() * Math.min(spanX, spanY) * 0.24;
      const sx = Phaser.Math.Clamp(cx + Math.cos(angle) * dist, this.chamberLeft + 44, this.chamberRight - 44);
      const sy = Phaser.Math.Clamp(cy + Math.sin(angle) * dist, this.chamberTop + 44, this.chamberBottom - 44);
      const speed = 55 + Math.random() * 65;

      const sprite = this.add
        .image(sx, sy, 'stray_packet')
        .setOrigin(0.5)
        .setScale(this.getStrayScale())
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(14);

      this.strays.push({
        x: sx,
        y: sy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        sprite,
        pulsePhase: Math.random() * Math.PI * 2,
        beingPulled: false,
      });
    }

    this.spawnCallout(cx, this.chamberTop + 42, 'THERMAL SURGE!', '#ff4d6d');
    this.triggerConceptOnce('thermal_surge');
    this.emitTelemetry();
  }

  private triggerConceptOnce(id: ConceptId): void {
    if (this.seenConcepts.has(id)) return;
    this.seenConcepts.add(id);
    gameEvents.emit('sim:concept', id);
  }

  private applyModeVisuals(): void {
    const isStellar = this.mode === 'stellar';
    this.bgStellar.setVisible(isStellar);
    this.bgMicrochip.setVisible(!isStellar);
    this.fusionTargetSprite.setVisible(isStellar);
    this.stmProbeSprite.setVisible(!isStellar);
    this.labelTarget.setText(isStellar ? 'FUSION CORE' : 'STM PROBE');
    this.labelTarget.setColor(isStellar ? '#ffd166' : '#38f6ff');
  }

  private getStrayScale(): number {
    const minDim = Math.min(this.scale.width, this.scale.height);
    return Phaser.Math.Clamp((minDim * 0.075) / 1024, 0.036, 0.068);
  }

  private layoutChamber(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const isCompactH = h < 450;
    const isPortrait = w < 560;

    // Cover backgrounds
    for (const bg of [this.bgStellar, this.bgMicrochip]) {
      const scale = Math.max(w / bg.width, h / bg.height);
      bg.setPosition(w * 0.5, h * 0.5).setScale(scale);
    }
    this.darkVeil.setSize(w, h);

    // Safe chamber viewport clear of top HUD & bottom sliders
    const topReserve = isCompactH ? 56 : isPortrait ? 156 : 82;
    const bottomReserve = isCompactH ? 76 : isPortrait ? 225 : 118;
    const sideReserve = isPortrait ? 20 : Math.max(36, w * 0.045);

    this.chamberLeft = sideReserve;
    this.chamberRight = Math.max(this.chamberLeft + 240, w - sideReserve);
    this.chamberTop = topReserve;
    this.chamberBottom = Math.max(this.chamberTop + 140, h - bottomReserve);
    this.chamberCenterY = (this.chamberTop + this.chamberBottom) * 0.5;

    const chamberH = this.chamberBottom - this.chamberTop;
    const propSize = Phaser.Math.Clamp(Math.min(w * 0.13, chamberH * 0.42), 54, 128);
    const propScale = propSize / 1024;

    this.emitterSprite
      .setPosition(this.chamberLeft + propSize * 0.45, this.chamberCenterY)
      .setScale(propScale);

    const targetX = this.chamberRight - propSize * 0.48;
    this.fusionTargetSprite.setPosition(targetX, this.chamberCenterY).setScale(propScale * 1.12);
    this.stmProbeSprite.setPosition(targetX, this.chamberCenterY).setScale(propScale * 1.05);

    const collectorSize = Phaser.Math.Clamp(Math.min(w, chamberH) * 0.25, 68, 124);
    this.collectorSprite.setScale(collectorSize / 1024);

    // Clamp collector inside chamber
    this.collectorX = Phaser.Math.Clamp(this.collectorX, this.chamberLeft + 30, this.chamberRight - 30);
    this.collectorY = Phaser.Math.Clamp(this.collectorY, this.chamberTop + 30, this.chamberBottom - 30);
    this.targetCollectorX = Phaser.Math.Clamp(
      this.targetCollectorX,
      this.chamberLeft + 30,
      this.chamberRight - 30
    );
    this.targetCollectorY = Phaser.Math.Clamp(
      this.targetCollectorY,
      this.chamberTop + 30,
      this.chamberBottom - 30
    );

    const labelY = this.chamberTop + 14;
    this.labelEmitter.setPosition(this.chamberLeft + propSize * 0.55, labelY);
    this.labelBarrier.setPosition((this.chamberLeft + this.chamberRight) * 0.5, labelY);
    this.labelTarget.setPosition(this.chamberRight - propSize * 0.55, labelY);

    for (const s of this.strays) {
      s.sprite.setScale(this.getStrayScale());
    }
  }

  private updateCollectorTargetFromPointer(px: number, py: number): void {
    this.targetCollectorX = Phaser.Math.Clamp(px, this.chamberLeft + 24, this.chamberRight - 24);
    this.targetCollectorY = Phaser.Math.Clamp(py, this.chamberTop + 24, this.chamberBottom - 24);
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.simTime += dt;

    // Gentle animations on props
    this.fusionTargetSprite.rotation += dt * 0.28;
    this.collectorSprite.rotation -= dt * (this.surgeActive ? 1.8 : 0.45);

    // Title attract mode keeps waves flowing softly
    if (this.screen === 'title') {
      this.attractPulseTimer += dt;
      if (this.attractPulseTimer >= 1.7) {
        this.attractPulseTimer = 0;
        this.spawnWavePacket();
      }
      this.updatePackets(dt, true);
      this.updateSparks(dt);
      this.renderChamber();
      return;
    }

    if (this.screen !== 'playing') {
      this.updateSparks(dt);
      this.updateCallouts(dt);
      this.renderChamber();
      return;
    }

    if (this.modalPaused) {
      this.renderChamber();
      return;
    }

    // Auto-pulse wave emission
    if (this.autoPulse) {
      this.autoPulseTimer += dt;
      if (this.autoPulseTimer >= 1.05) {
        this.autoPulseTimer = 0;
        this.launchWave();
      }
    }

    this.updateCollectorMovement(dt);
    this.updatePackets(dt, false);
    this.updateStrayPackets(dt);
    this.updateSparks(dt);
    this.updateCallouts(dt);

    // Thermal surge alarm & containment drain
    if (this.surgeActive) {
      this.surgeAlertFlash = 0.5 + 0.5 * Math.sin(this.simTime * 7.5);
      this.alarmTimer += dt;
      if (this.alarmTimer >= 2.2) {
        this.alarmTimer = 0;
        this.audio.playSfx('alarm', { volume: 0.35 });
      }
      const strainRate = 2.6 + this.strays.length * 1.15;
      this.strain = Math.min(100, this.strain + strainRate * dt);
      const drainRate = 2.2 + (this.strain / 100) * 5.2;
      this.containment = Math.max(0, this.containment - drainRate * dt);

      if (this.containment <= 0) {
        this.containment = 0;
        this.screen = 'gameover';
        this.emitTelemetry();
        gameEvents.emit('sim:gameover', this.getTelemetry());
      }
    } else {
      this.surgeAlertFlash = Math.max(0, this.surgeAlertFlash - dt * 2.5);
      this.strain = Math.max(0, this.strain - 6.5 * dt);
      this.containment = Math.min(100, this.containment + 1.4 * dt);
    }

    this.telemetryTimer += dt;
    if (this.telemetryTimer >= 0.08) {
      this.telemetryTimer = 0;
      this.emitTelemetry();
    }

    this.renderChamber();
  }

  private updateCollectorMovement(dt: number): void {
    const moveSpeed = 480;
    let kx = 0;
    let ky = 0;

    if (this.cursors?.left.isDown || this.wasd?.A.isDown) kx -= 1;
    if (this.cursors?.right.isDown || this.wasd?.D.isDown) kx += 1;
    if (this.cursors?.up.isDown || this.wasd?.W.isDown) ky -= 1;
    if (this.cursors?.down.isDown || this.wasd?.S.isDown) ky += 1;

    // Hardware gamepad support
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads && pads[0];
    if (pad) {
      if (Math.abs(pad.axes[0] || 0) > 0.2) kx += pad.axes[0];
      if (Math.abs(pad.axes[1] || 0) > 0.2) ky += pad.axes[1];
      if (pad.buttons[0]?.pressed && this.autoPulseTimer <= 0) {
        this.launchWave();
        this.autoPulseTimer = 0.25;
      }
    }

    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky);
      this.targetCollectorX = Phaser.Math.Clamp(
        this.collectorX + (kx / Math.max(1, len)) * moveSpeed * dt,
        this.chamberLeft + 24,
        this.chamberRight - 24
      );
      this.targetCollectorY = Phaser.Math.Clamp(
        this.collectorY + (ky / Math.max(1, len)) * moveSpeed * dt,
        this.chamberTop + 24,
        this.chamberBottom - 24
      );
    }

    const lerp = 1 - Math.exp(-16 * dt);
    this.collectorX += (this.targetCollectorX - this.collectorX) * lerp;
    this.collectorY += (this.targetCollectorY - this.collectorY) * lerp;
    this.collectorSprite.setPosition(this.collectorX, this.collectorY);
    this.collectorSprite.setAlpha(this.surgeActive || this.pointerActive ? 0.96 : 0.55);
  }

  private getBarrierBoundsNorm(): { left: number; right: number } {
    const halfWidth = 0.025 + this.params.barrierThickness * 0.115;
    return {
      left: 0.5 - halfWidth,
      right: 0.5 + halfWidth,
    };
  }

  private updatePackets(dt: number, attractOnly: boolean): void {
    const { left: bLeft, right: bRight } = this.getBarrierBoundsNorm();
    const trackLeft = this.chamberLeft + 56;
    const trackRight = this.chamberRight - 56;
    const trackW = trackRight - trackLeft;

    for (const p of this.packets) {
      p.x += p.vx * dt;

      if (p.kind === 'incident' && !p.hasSplit && p.x >= bLeft) {
        p.hasSplit = true;
        const prob = p.probSnapshot;
        const rAmp = Math.sqrt(Math.max(0.05, 1 - prob));
        const tAmp = Math.sqrt(prob);

        // Spawn reflected wave packet heading back left
        this.packets.push({
          x: bLeft - 0.01,
          vx: -p.vx * 0.85,
          width: p.width * 1.05,
          freq: p.freq,
          amplitude: rAmp * 0.8,
          kind: 'reflected',
          hasSplit: true,
          probSnapshot: prob,
          alive: true,
        });

        // Fair accumulator so players experience tunneling proportional to T(E,L,Δx)
        this.tunnelChanceAccum += prob;
        const didTunnel = attractOnly ? prob > 0.15 : this.tunnelChanceAccum >= 0.65 || Math.random() < prob;
        if (didTunnel) {
          this.tunnelChanceAccum = Math.max(0, this.tunnelChanceAccum - 1.0);
          this.packets.push({
            x: bRight + 0.01,
            vx: p.vx * 0.96,
            width: p.width * 0.92,
            freq: p.freq * 1.1,
            amplitude: Math.max(0.32, tAmp),
            kind: 'tunneled',
            hasSplit: true,
            probSnapshot: prob,
            alive: true,
          });
          if (!attractOnly) {
            this.audio.playSfx('tunnel', { volume: 0.45, rate: 0.95 + prob * 0.35 });
            this.spawnSparkBurst(
              trackLeft + bRight * trackW,
              this.chamberCenterY,
              this.mode === 'stellar' ? 0xffd166 : 0xf472ff,
              10
            );
          }
        }
        p.alive = false;
      }

      if (p.kind === 'reflected' && p.x <= 0.04) {
        p.alive = false;
      }

      if (p.kind === 'tunneled' && p.x >= 0.92) {
        p.alive = false;
        if (!attractOnly) {
          this.handleTunneledImpact(trackRight, this.chamberCenterY, p.probSnapshot);
        }
      }
    }

    this.packets = this.packets.filter((p) => p.alive);
  }

  private handleTunneledImpact(hitX: number, hitY: number, prob: number): void {
    const cfg = MODE_CONFIG[this.mode];
    this.tunneledCount += 1;

    const gain = cfg.outputPerTunnel * (0.75 + prob * 0.65);
    this.output = Math.min(100, this.output + gain);
    const pts = Math.round(100 + prob * 140);
    this.score += pts;

    this.audio.playSfx('fusion', { volume: 0.5, rate: 0.95 + (this.output / 100) * 0.25 });
    this.spawnSparkBurst(hitX, hitY, this.mode === 'stellar' ? 0xffd166 : 0x38f6ff, 18);
    this.spawnCallout(
      hitX - 36,
      hitY - 28,
      this.mode === 'stellar' ? `+FUSION +${pts}` : `+STM SIGNAL +${pts}`,
      this.mode === 'stellar' ? '#ffd166' : '#38f6ff'
    );

    // Subtle target pulse
    const targetSprite = this.mode === 'stellar' ? this.fusionTargetSprite : this.stmProbeSprite;
    const baseScale = targetSprite.scaleX;
    this.tweens.add({
      targets: targetSprite,
      scaleX: baseScale * 1.16,
      scaleY: baseScale * 1.16,
      duration: 90,
      yoyo: true,
    });

    // Educational concept triggers
    if (this.tunneledCount === 1) {
      this.triggerConceptOnce('tunneling');
    } else if (this.mode === 'stellar' && this.tunneledCount === 3) {
      this.triggerConceptOnce('fusion');
    }

    // Build thermal surge heat
    this.surgeHeat += gain;
    if (!this.surgeActive && this.surgeHeat >= this.nextSurgeThreshold && this.output < 96) {
      this.surgeHeat = 0;
      this.nextSurgeThreshold = 28 + Math.random() * 8;
      this.triggerThermalSurge();
    }

    // Check stage completion!
    if (this.output >= 100) {
      this.output = 100;
      this.surgeActive = false;
      for (const s of this.strays) s.sprite.destroy();
      this.strays = [];
      if (this.mode === 'stellar') {
        this.microchipUnlocked = true;
      }
      this.screen = 'victory';
      this.audio.playSfx('unlock', { volume: 0.6 });
      this.emitTelemetry();
      gameEvents.emit('sim:victory', this.getTelemetry());
      return;
    }

    this.emitTelemetry();
  }

  private updateStrayPackets(dt: number): void {
    const collectorRadius = Math.max(46, this.collectorSprite.displayWidth * 0.56);
    const pullRadius = collectorRadius * 2.1;

    for (let i = this.strays.length - 1; i >= 0; i--) {
      const s = this.strays[i];
      s.pulsePhase += dt * 6;
      const dx = this.collectorX - s.x;
      const dy = this.collectorY - s.y;
      const dist = Math.hypot(dx, dy);

      if (dist < pullRadius) {
        s.beingPulled = true;
        const pull = 620 * (1 - dist / pullRadius + 0.35);
        s.vx += (dx / Math.max(1, dist)) * pull * dt;
        s.vy += (dy / Math.max(1, dist)) * pull * dt;
      } else {
        s.beingPulled = false;
      }

      // Gentle damping so pulled packets don't overshoot wildly
      s.vx *= Math.pow(0.88, dt * 10);
      s.vy *= Math.pow(0.88, dt * 10);

      // Keep drifting if idle
      const speed = Math.hypot(s.vx, s.vy);
      if (speed < 48 && !s.beingPulled) {
        const ang = Math.atan2(s.vy || 0.2, s.vx || 1) + (Math.random() - 0.5) * 0.4;
        s.vx = Math.cos(ang) * 58;
        s.vy = Math.sin(ang) * 58;
      }

      s.x += s.vx * dt;
      s.y += s.vy * dt;

      // Bounce inside chamber bounds
      const pad = 28;
      if (s.x < this.chamberLeft + pad) {
        s.x = this.chamberLeft + pad;
        s.vx = Math.abs(s.vx);
      } else if (s.x > this.chamberRight - pad) {
        s.x = this.chamberRight - pad;
        s.vx = -Math.abs(s.vx);
      }
      if (s.y < this.chamberTop + pad) {
        s.y = this.chamberTop + pad;
        s.vy = Math.abs(s.vy);
      } else if (s.y > this.chamberBottom - pad) {
        s.y = this.chamberBottom - pad;
        s.vy = -Math.abs(s.vy);
      }

      s.sprite.setPosition(s.x, s.y);
      const baseSc = this.getStrayScale();
      const pulse = 1 + Math.sin(s.pulsePhase) * 0.08;
      s.sprite.setScale(baseSc * pulse);

      // Collect when inside magnetic field ring
      if (dist <= collectorRadius * 0.78) {
        s.sprite.destroy();
        this.strays.splice(i, 1);
        this.packetsCollected += 1;
        this.score += 150;
        this.containment = Math.min(100, this.containment + 6);
        this.strain = Math.max(0, this.strain - 15);
        this.audio.playSfx('collect', { volume: 0.5, jitter: 0.1 });
        this.spawnSparkBurst(s.x, s.y, 0x38f6ff, 12);
        this.spawnCallout(s.x, s.y - 16, '+CONTAINED +150', '#38f6ff');

        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(12);
        }

        if (this.strays.length === 0 && this.surgeActive) {
          this.surgeActive = false;
          this.strain = Math.max(0, this.strain - 25);
          this.score += 300;
          this.audio.playSfx('unlock', { volume: 0.35, rate: 1.18 });
          this.spawnCallout(
            (this.chamberLeft + this.chamberRight) * 0.5,
            this.chamberCenterY - 40,
            'SURGE STABILIZED! +300',
            '#34d399'
          );
          if (this.tutorialStep === 3) {
            this.tutorialStep = -1;
          }
          this.emitTelemetry();
        }
      }
    }
  }

  private spawnSparkBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 190;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        color,
        size: 2.2 + Math.random() * 2.8,
      });
    }
  }

  private spawnCallout(x: number, y: number, msg: string, color: string): void {
    const txt = this.add
      .text(x, y, msg, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color,
        stroke: '#040814',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.callouts.push({ text: txt, vy: -38, life: 1.05, maxLife: 1.05 });
  }

  private updateSparks(dt: number): void {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= Math.pow(0.25, dt);
      sp.vy *= Math.pow(0.25, dt);
      sp.life -= dt;
      if (sp.life <= 0) {
        this.sparks.splice(i, 1);
      }
    }
  }

  private updateCallouts(dt: number): void {
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life -= dt;
      c.text.y += c.vy * dt;
      c.text.setAlpha(Math.max(0, c.life / c.maxLife));
      if (c.life <= 0) {
        c.text.destroy();
        this.callouts.splice(i, 1);
      }
    }
  }

  private renderChamber(): void {
    const L = this.chamberLeft;
    const R = this.chamberRight;
    const T = this.chamberTop;
    const B = this.chamberBottom;
    const W = R - L;
    const H = B - T;
    const cy = this.chamberCenterY;

    // 1. Oscilloscope grid & chamber border
    this.gridGfx.clear();
    this.gridGfx.fillStyle(0x050b1c, 0.42);
    this.gridGfx.fillRoundedRect(L, T, W, H, 14);

    // Subtle oscilloscope divisions
    this.gridGfx.lineStyle(1, 0x38f6ff, 0.11);
    const cols = 12;
    for (let i = 1; i < cols; i++) {
      const gx = L + (W * i) / cols;
      this.gridGfx.lineBetween(gx, T + 4, gx, B - 4);
    }
    const rows = 6;
    for (let j = 1; j < rows; j++) {
      const gy = T + (H * j) / rows;
      this.gridGfx.lineBetween(L + 4, gy, R - 4, gy);
    }

    // Center zero-axis
    this.gridGfx.lineStyle(1.5, 0x38f6ff, 0.25);
    this.gridGfx.lineBetween(L + 12, cy, R - 12, cy);

    // Outer frame (flashes crimson during Thermal Surge!)
    const borderCol = this.surgeActive ? 0xff4d6d : this.mode === 'stellar' ? 0x38f6ff : 0xf472ff;
    const borderAlpha = this.surgeActive ? 0.55 + this.surgeAlertFlash * 0.45 : 0.42;
    this.gridGfx.lineStyle(this.surgeActive ? 3 : 1.5, borderCol, borderAlpha);
    this.gridGfx.strokeRoundedRect(L, T, W, H, 14);

    // 2. Translucent Shimmering Energy Barrier
    const { left: bLeftN, right: bRightN } = this.getBarrierBoundsNorm();
    const trackLeft = L + 56;
    const trackRight = R - 56;
    const trackW = trackRight - trackLeft;
    const bx1 = trackLeft + bLeftN * trackW;
    const bx2 = trackLeft + bRightN * trackW;
    const bw = bx2 - bx1;

    const maxAmp = Math.min(H * 0.34, 115);
    const v0Y = cy - maxAmp * 0.92;
    const energyY = cy - maxAmp * (0.12 + this.params.particleEnergy * 0.8);

    this.barrierGfx.clear();
    const barrierColor = this.mode === 'stellar' ? 0xf472ff : 0xa855f7;

    // Translucent barrier body
    this.barrierGfx.fillStyle(barrierColor, 0.16 + 0.04 * Math.sin(this.simTime * 4));
    this.barrierGfx.fillRect(bx1, T + 26, bw, H - 36);

    // Shimmering energy stripes inside barrier
    this.barrierGfx.lineStyle(1, barrierColor, 0.24);
    const stripeSpacing = 14;
    const offset = (this.simTime * 28) % stripeSpacing;
    for (let y = T + 28 + offset; y < B - 12; y += stripeSpacing) {
      this.barrierGfx.lineBetween(bx1 + 2, y, bx2 - 2, y);
    }

    // Glowing barrier edges
    this.barrierGfx.lineStyle(3, barrierColor, 0.85);
    this.barrierGfx.lineBetween(bx1, T + 26, bx1, B - 10);
    this.barrierGfx.lineBetween(bx2, T + 26, bx2, B - 10);
    this.barrierGfx.lineStyle(8, barrierColor, 0.22);
    this.barrierGfx.lineBetween(bx1, T + 26, bx1, B - 10);
    this.barrierGfx.lineBetween(bx2, T + 26, bx2, B - 10);

    // V0 barrier ceiling line & E particle energy line
    this.barrierGfx.lineStyle(1.5, 0xf472ff, 0.6);
    this.barrierGfx.lineBetween(bx1 - 14, v0Y, bx2 + 14, v0Y);
    this.labelV0Line.setPosition(bx2 + 18, v0Y);

    this.barrierGfx.lineStyle(1.5, 0xffd166, 0.72);
    for (let dx = trackLeft; dx < bx1 - 4; dx += 14) {
      this.barrierGfx.lineBetween(dx, energyY, Math.min(dx + 8, bx1 - 4), energyY);
    }
    this.labelEnergyLine.setPosition(trackLeft + 6, energyY - 12);

    // 3. Continuous Glowing Probability Wave Function (Oscilloscope Trace)
    this.waveGfx.clear();
    const prob = computeTunnelingProbability(this.params);
    const steps = 150;
    const tunneledColor = this.mode === 'stellar' ? 0xffd166 : 0x38f6ff;

    // Draw background probability envelope fill + glowing wave stroke
    let prevX = trackLeft;
    let prevY = cy;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const sample = sampleOscilloscopeWave(u, this.simTime, this.params, bLeftN, bRightN, prob);
      const px = trackLeft + u * trackW;
      const py = cy - sample.yNorm * maxAmp * 0.78;
      const col =
        sample.region === 'incident'
          ? 0x38f6ff
          : sample.region === 'barrier'
            ? 0xf472ff
            : tunneledColor;

      if (i > 0) {
        // Outer glow stroke
        this.waveGfx.lineStyle(6, col, 0.16);
        this.waveGfx.lineBetween(prevX, prevY, px, py);
        // Crisp luminous inner wave
        this.waveGfx.lineStyle(2.2, col, 0.85);
        this.waveGfx.lineBetween(prevX, prevY, px, py);
      }
      prevX = px;
      prevY = py;
    }

    // 4. Discrete Launched Wave Packets (Gaussian envelopes with Δx width & Δp ripples)
    for (const p of this.packets) {
      const pCol =
        p.kind === 'incident'
          ? 0x5efcff
          : p.kind === 'reflected'
            ? 0x60a5fa
            : tunneledColor;

      const halfSpan = p.width * 2.2;
      const segs = 32;
      let lastX = 0;
      let lastY = 0;
      let hasLast = false;

      for (let s = 0; s <= segs; s++) {
        const local = -halfSpan + (2 * halfSpan * s) / segs;
        const u = p.x + local;
        if (u < 0.02 || u > 0.96) continue;
        const gauss = Math.exp(-(local * local) / (2 * p.width * p.width * 0.35));
        const ripple = Math.sin(local * p.freq * 6 - this.simTime * 14);
        const px = trackLeft + u * trackW;
        const py = cy - gauss * ripple * maxAmp * 0.92 * p.amplitude;

        if (hasLast) {
          this.waveGfx.lineStyle(9, pCol, 0.25 * gauss);
          this.waveGfx.lineBetween(lastX, lastY, px, py);
          this.waveGfx.lineStyle(3, 0xffffff, 0.85 * gauss);
          this.waveGfx.lineBetween(lastX, lastY, px, py);
        }
        lastX = px;
        lastY = py;
        hasLast = true;
      }

      // Bright core node at packet center
      const cxP = trackLeft + p.x * trackW;
      this.waveGfx.fillStyle(pCol, 0.32 * p.amplitude);
      this.waveGfx.fillCircle(cxP, cy, 14 + (1 - this.params.positionDeltaX) * 6);
      this.waveGfx.fillStyle(0xffffff, 0.9 * p.amplitude);
      this.waveGfx.fillCircle(cxP, cy, 4.5);
    }

    // 5. Magnetic Tether Beams & Sparks
    this.fxGfx.clear();
    for (const s of this.strays) {
      if (s.beingPulled) {
        this.fxGfx.lineStyle(3, 0x38f6ff, 0.65);
        this.fxGfx.lineBetween(this.collectorX, this.collectorY, s.x, s.y);
      }
    }
    for (const sp of this.sparks) {
      const a = Math.max(0, sp.life / sp.maxLife);
      this.fxGfx.fillStyle(sp.color, a);
      this.fxGfx.fillCircle(sp.x, sp.y, sp.size * a);
    }
  }

  public getTelemetry(): LabTelemetry {
    return {
      screen: this.screen,
      mode: this.mode,
      score: this.score,
      containment: Math.round(this.containment),
      output: Math.round(this.output),
      strain: Math.round(this.strain),
      tunnelProbability: computeTunnelingProbability(this.params),
      momentumSpread: computeMomentumSpread(this.params.positionDeltaX),
      surgeActive: this.surgeActive,
      strayCount: this.strays.length,
      autoPulse: this.autoPulse,
      microchipUnlocked: this.microchipUnlocked,
      tunneledCount: this.tunneledCount,
      packetsCollected: this.packetsCollected,
      tutorialStep: this.tutorialStep,
      params: { ...this.params },
    };
  }

  private emitTelemetry(): void {
    gameEvents.emit('sim:telemetry', this.getTelemetry());
  }
}
