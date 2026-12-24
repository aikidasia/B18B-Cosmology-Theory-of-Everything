import Phaser from 'phaser';
import {
  GPS_WAYPOINTS,
  PTA_MISSIONS,
  computeRank,
} from '../data/curriculum';
import { gameAudio } from '../audio';
import { gameBus, type HudTelemetry } from '../events';
import {
  DEFAULT_SAVE,
  bindNavigatorAutoSave,
  loadNavigatorSave,
  saveNavigatorProgress,
} from '../storage';
import type {
  GameMode,
  GameScreen,
  GameStateSnapshot,
  PtaPulsar,
  PulsarBeaconData,
  SaveData,
} from '../types';

interface RippleEffect {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: number;
  lineWidth: number;
}

interface WarpStreak {
  angle: number;
  dist: number;
  speed: number;
  length: number;
  alpha: number;
}

interface BackgroundStar {
  nx: number;
  ny: number;
  size: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
}

export class RadarScene extends Phaser.Scene {
  // Core state
  private screenState: GameScreen = 'title';
  private mode: GameMode = 'gps';
  private score = 0;
  private waypointIndex = 0;
  private ptaIndex = 0;
  private saveData: SaveData = { ...DEFAULT_SAVE };
  private unsubAutoSave: (() => void) | null = null;
  private activeConceptId: string | null = null;
  private paused = false;

  // Radar layout
  private radarCx = 480;
  private radarCy = 360;
  private radarRadius = 250;
  private sweepAngle = 0;
  private simTime = 0;
  private lastTickTime = 0;

  // Mode 1: Galactic GPS
  private beacons: PulsarBeaconData[] = [];
  private selectedBeaconIndex = 0;
  private estimatedX = 0;
  private estimatedY = 0;
  private estimatedZ = 0;
  private fixErrorKm = 999;
  private fixAccuracyPct = 0;
  private fixReady = false;
  private fixReadyCelebrated = false;
  private warping = false;
  private warpTimer = 0;
  private tutorialStep = 0; // 0: lock beacon 1, 1: lock remaining beacons, 2: align 3D fix, 3: warp jump, 4: complete
  private isDraggingCraft = false;

  // Mode 2: 60-Pulsar Timing Array
  private ptaPulsars: PtaPulsar[] = [];
  private ptaFilterFreq = 4.0;
  private ptaReticleX = 0;
  private ptaReticleY = 0;
  private ptaSelectedPulsarId = 0;
  private ptaSnrPct = 0;
  private ptaAlignmentPct = 0;
  private ptaCanLock = false;
  private ptaGwDetected = false;
  private ptaDetectAnimTimer = 0;

  // Visual objects
  private bgImage!: Phaser.GameObjects.Image;
  private starGfx!: Phaser.GameObjects.Graphics;
  private radarGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;
  private beaconSprites: Phaser.GameObjects.Image[] = [];
  private beaconLabels: Phaser.GameObjects.Text[] = [];
  private craftSprite!: Phaser.GameObjects.Image;
  private smbhSprite!: Phaser.GameObjects.Image;
  private ripples: RippleEffect[] = [];
  private warpStreaks: WarpStreak[] = [];
  private bgStars: BackgroundStar[] = [];

  // Telemetry emit throttling
  private telemetryAccum = 0;
  private keys?: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    one: Phaser.Input.Keyboard.Key;
    two: Phaser.Input.Keyboard.Key;
    three: Phaser.Input.Keyboard.Key;
    four: Phaser.Input.Keyboard.Key;
  };

  private resizeHandler = () => this.layoutScene();

  constructor() {
    super({ key: 'RadarScene' });
  }

  init(): void {
    this.screenState = 'title';
    this.mode = 'gps';
    this.score = 0;
    this.waypointIndex = 0;
    this.ptaIndex = 0;
    this.activeConceptId = null;
    this.paused = false;
    this.warping = false;
    this.warpTimer = 0;
    this.fixReady = false;
    this.fixReadyCelebrated = false;
    this.ptaGwDetected = false;
    this.tutorialStep = 0;
    this.ripples = [];
    this.warpStreaks = [];
  }

  preload(): void {
    if (!this.textures.exists('deep_space_bg')) {
      this.load.image('deep_space_bg', 'assets/backgrounds/deep_space_bg.png');
    }
    if (!this.textures.exists('spacecraft')) {
      this.load.image('spacecraft', 'assets/sprites/spacecraft.png');
    }
    if (!this.textures.exists('pulsar_beacon')) {
      this.load.image('pulsar_beacon', 'assets/sprites/pulsar_beacon.png');
    }
    if (!this.textures.exists('smbh_binary')) {
      this.load.image('smbh_binary', 'assets/sprites/smbh_binary.png');
    }
  }

  create(): void {
    this.screenState = 'title';
    this.paused = false;
    this.warping = false;
    this.ripples = [];
    this.warpStreaks = [];

    // Seed background stars
    this.bgStars = [];
    for (let i = 0; i < 85; i++) {
      const s = (i * 16807) % 2147483647;
      this.bgStars.push({
        nx: ((s * 0.00013) % 1),
        ny: (((s * 0.00037) + i * 0.19) % 1),
        size: 0.9 + (i % 3) * 0.55,
        baseAlpha: 0.25 + ((i * 17) % 55) / 100,
        twinkleSpeed: 1.1 + (i % 5) * 0.35,
        phase: i * 0.7,
      });
    }

    this.bgImage = this.add.image(0, 0, 'deep_space_bg').setOrigin(0.5).setDepth(0);
    this.starGfx = this.add.graphics().setDepth(1);
    this.radarGfx = this.add.graphics().setDepth(2);

    this.beaconSprites = [];
    this.beaconLabels = [];
    for (let i = 0; i < 4; i++) {
      const sprite = this.add
        .image(0, 0, 'pulsar_beacon')
        .setDepth(4)
        .setInteractive({ useHandCursor: true });
      sprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        pointer.event?.stopPropagation?.();
        if (this.screenState !== 'playing' || this.mode !== 'gps' || this.warping) return;
        this.handleBeaconTap(i);
      });
      this.beaconSprites.push(sprite);

      const lbl = this.add
        .text(0, 0, '', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '11px',
          color: '#F5C542',
          backgroundColor: 'rgba(11,13,18,0.82)',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5, 0)
        .setDepth(6);
      this.beaconLabels.push(lbl);
    }

    this.craftSprite = this.add.image(0, 0, 'spacecraft').setDepth(5);
    this.smbhSprite = this.add
      .image(0, 0, 'smbh_binary')
      .setDepth(5)
      .setVisible(false)
      .setAlpha(0);
    this.overlayGfx = this.add.graphics().setDepth(7);

    // Initialize both modes' data
    this.loadWaypoint(0, false);
    this.loadPtaMission(0, false);

    // Pointer interaction on radar
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.screenState !== 'playing' || this.warping || this.activeConceptId) return;
      gameAudio.unlockAndStartBgm();
      this.handleRadarPointerDown(pointer.x, pointer.y);
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown || this.screenState !== 'playing' || this.warping || this.activeConceptId) return;
      if (this.mode === 'gps' && this.isDraggingCraft) {
        this.updateEstimatedXYFromScreen(pointer.x, pointer.y);
      } else if (this.mode === 'pta') {
        this.updatePtaReticleFromScreen(pointer.x, pointer.y);
      }
    });

    this.input.on('pointerup', () => {
      this.isDraggingCraft = false;
    });

    // Keyboard shortcuts
    if (this.input.keyboard) {
      this.keys = {
        up: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
        down: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
        left: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
        right: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
        w: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        a: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        s: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        d: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        space: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        one: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
        two: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
        three: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
        four: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR),
      };

      this.keys.space.on('down', () => {
        if (this.screenState !== 'playing' || this.activeConceptId || this.warping) return;
        if (this.mode === 'gps') {
          if (this.fixReady) {
            this.triggerWarp();
          } else {
            this.lockSelectedBeacon();
          }
        } else {
          this.lockGwSignature();
        }
      });
      this.keys.one.on('down', () => this.selectBeacon(0));
      this.keys.two.on('down', () => this.selectBeacon(1));
      this.keys.three.on('down', () => this.selectBeacon(2));
      this.keys.four.on('down', () => this.selectBeacon(3));
    }

    this.layoutScene();
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.resizeHandler);
      if (this.unsubAutoSave) {
        this.unsubAutoSave();
        this.unsubAutoSave = null;
      }
    });

    // Hydrate saved state asynchronously (keep active run score separate from lifetime highScore)
    void loadNavigatorSave().then((saved) => {
      this.saveData = saved;
      this.unsubAutoSave = bindNavigatorAutoSave(() => this.saveData);
      this.emitTelemetry();
    });

    this.emitTelemetry();
  }

  private layoutScene(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    // Cover background image
    if (this.bgImage && this.bgImage.texture) {
      const scale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
      this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(scale);
    }

    const isPortraitPhone = w <= 680 && h > w;
    const isCompactLandscape = h <= 440 && w > h;

    if (this.screenState === 'title') {
      this.radarCx = w * 0.5;
      this.radarCy = h * 0.5;
      this.radarRadius = Math.min(w, h) * 0.38;
    } else if (isPortraitPhone) {
      // Leave room for top HUD and bottom instrument dock
      const topPad = 116;
      const bottomPad = Math.max(220, h * 0.39);
      const availH = Math.max(180, h - topPad - bottomPad);
      this.radarCx = w * 0.5;
      this.radarCy = topPad + availH * 0.5;
      this.radarRadius = Math.min(w * 0.41, availH * 0.45);
    } else {
      // Right-hand instrument dock
      const dockW = isCompactLandscape ? 260 : w <= 860 ? 280 : 320;
      const topPad = isCompactLandscape ? 58 : 116;
      const availW = Math.max(240, w - dockW - 24);
      const availH = Math.max(200, h - topPad - 20);
      this.radarCx = availW * 0.5 + 12;
      this.radarCy = topPad + availH * 0.5;
      this.radarRadius = Math.min(availW * 0.42, availH * 0.45);
    }
  }

  // ==================== PUBLIC CONTROLS ====================

  public startMission(mode: GameMode = 'gps'): void {
    gameAudio.unlockAndStartBgm();
    gameAudio.playSfx('ui_click');
    this.screenState = 'playing';
    this.mode = mode;
    this.layoutScene();

    if (mode === 'gps') {
      this.loadWaypoint(this.waypointIndex, true);
    } else {
      this.loadPtaMission(this.ptaIndex, true);
    }
    this.emitTelemetry();
  }

  public switchMode(mode: GameMode): void {
    if (this.warping) return;
    gameAudio.unlockAndStartBgm();
    gameAudio.playSfx('ui_click');
    this.mode = mode;
    if (this.screenState === 'title') {
      this.screenState = 'playing';
    }
    this.layoutScene();
    if (mode === 'gps') {
      this.loadWaypoint(this.waypointIndex, true);
    } else {
      this.loadPtaMission(this.ptaIndex, true);
    }
    this.emitTelemetry();
  }

  public setConceptActive(conceptId: string | null): void {
    this.activeConceptId = conceptId;
    if (conceptId && !this.saveData.seenConcepts.includes(conceptId)) {
      this.saveData.seenConcepts.push(conceptId);
      void saveNavigatorProgress(this.saveData);
    }
    this.emitTelemetry();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public selectBeacon(index: number): void {
    if (this.mode !== 'gps' || index < 0 || index >= this.beacons.length) return;
    this.selectedBeaconIndex = index;
    gameAudio.playSfx('ui_click', { volume: 0.45 });
    this.emitTelemetry();
  }

  public setEstimatedZ(z: number): void {
    this.estimatedZ = Phaser.Math.Clamp(z, -100, 100);
    this.evaluateGpsFix();
    this.emitTelemetry();
  }

  public setPtaFilterFreq(freq: number): void {
    this.ptaFilterFreq = Phaser.Math.Clamp(freq, 2.0, 16.0);
    this.evaluatePtaSignal();
    this.emitTelemetry();
  }

  public lockSelectedBeacon(): void {
    if (this.screenState !== 'playing' || this.mode !== 'gps' || this.warping) return;
    const beacon = this.beacons[this.selectedBeaconIndex];
    if (!beacon) return;
    if (beacon.locked) {
      // Auto-select next unlocked beacon
      const nextIdx = this.beacons.findIndex((b) => !b.locked);
      if (nextIdx !== -1) {
        this.selectedBeaconIndex = nextIdx;
        this.emitTelemetry();
      }
      return;
    }

    const wp = GPS_WAYPOINTS[this.waypointIndex];
    const diff = this.phaseDistance(beacon.phase, beacon.targetPhase);
    if (diff <= wp.lockWindow) {
      beacon.locked = true;
      beacon.lockError = diff;
      this.score += Math.round(120 + (1 - diff / wp.lockWindow) * 80);
      this.saveData.highScore = Math.max(this.saveData.highScore, this.score);

      const pos = this.normToScreen(beacon.x, beacon.y);
      this.spawnGoldRipple(pos.x, pos.y, this.radarRadius * 1.15, 0xffd700, 3.2);
      this.spawnGoldRipple(pos.x, pos.y, this.radarRadius * 0.65, 0xfff0a8, 2.0);
      gameAudio.playSfx('chime_lock');
      navigator.vibrate?.(16);

      const lockedCount = this.beacons.filter((b) => b.locked).length;
      gameBus.emit(
        'toast:show',
        `${beacon.catalogName} LOCKED (${lockedCount}/4)`,
        'gold',
      );

      // Advance tutorial & auto-select next unlocked beacon
      const nextIdx = this.beacons.findIndex((b) => !b.locked);
      if (nextIdx !== -1) {
        this.selectedBeaconIndex = nextIdx;
        if (this.tutorialStep === 0) this.tutorialStep = 1;
      } else {
        // All 4 beacons locked! Show 3D triangulation concept if first time
        if (this.tutorialStep < 2) this.tutorialStep = 2;
        if (!this.saveData.seenConcepts.includes('intro_3d_fix')) {
          this.showConcept('intro_3d_fix');
        }
      }

      this.evaluateGpsFix();
      void saveNavigatorProgress(this.saveData);
      this.emitTelemetry();
    } else {
      gameAudio.playSfx('ui_click', { rate: 0.72, volume: 0.5 });
      gameBus.emit(
        'toast:show',
        'Wait for the white pulse needle to enter the gold sync zone!',
        'warn',
      );
    }
  }

  public triggerWarp(): void {
    if (this.screenState !== 'playing' || this.mode !== 'gps' || !this.fixReady || this.warping) {
      return;
    }
    this.warping = true;
    this.warpTimer = 0;
    this.warpStreaks = [];
    for (let i = 0; i < 64; i++) {
      this.warpStreaks.push({
        angle: (i / 64) * Math.PI * 2 + (i % 3) * 0.04,
        dist: 18 + (i % 7) * 28,
        speed: 320 + (i % 5) * 140,
        length: 14 + (i % 4) * 14,
        alpha: 0.45 + (i % 4) * 0.14,
      });
    }

    const pos = this.normToScreen(this.estimatedX, this.estimatedY);
    this.spawnGoldRipple(pos.x, pos.y, this.radarRadius * 1.5, 0xffd700, 4.0);
    gameAudio.playSfx('warp_jump');
    navigator.vibrate?.([20, 40, 35]);

    this.score += 350;
    this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
    if (!this.saveData.completedWaypoints.includes(this.waypointIndex)) {
      this.saveData.completedWaypoints.push(this.waypointIndex);
    }
    if (this.waypointIndex === 0) {
      this.saveData.tutorialCompleted = true;
    }
    this.tutorialStep = 4;
    void saveNavigatorProgress(this.saveData);
    this.emitTelemetry();
  }

  public lockGwSignature(): void {
    if (this.screenState !== 'playing' || this.mode !== 'pta' || this.ptaGwDetected) return;
    this.evaluatePtaSignal();
    if (!this.ptaCanLock) {
      gameAudio.playSfx('ui_click', { rate: 0.75 });
      gameBus.emit(
        'toast:show',
        'Tune Frequency Filter for high SNR and place reticle over the gold/blue ripple center!',
        'warn',
      );
      return;
    }

    const mission = PTA_MISSIONS[this.ptaIndex];
    this.ptaGwDetected = true;
    this.ptaDetectAnimTimer = 0;
    this.score += 500;
    this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
    if (!this.saveData.completedPtaMissions.includes(this.ptaIndex)) {
      this.saveData.completedPtaMissions.push(this.ptaIndex);
    }
    void saveNavigatorProgress(this.saveData);

    const src = this.normToScreen(mission.sourceX, mission.sourceY);
    this.smbhSprite.setPosition(src.x, src.y).setVisible(true).setAlpha(0).setScale(0.18);
    this.spawnGoldRipple(src.x, src.y, this.radarRadius * 1.35, 0xffd700, 3.6);
    this.spawnGoldRipple(src.x, src.y, this.radarRadius * 0.9, 0x5cc8ff, 2.4);
    gameAudio.playSfx('gw_detect');
    navigator.vibrate?.([25, 30, 40]);

    gameBus.emit('discovery:show', {
      badge: `GRAVITATIONAL WAVE DETECTED • ${mission.name}`,
      title: mission.sourceName,
      body: mission.discoveryNote,
      stats: [
        { label: 'Frequency', value: `${mission.targetFreqNhz.toFixed(1)} nHz` },
        { label: 'Combined Mass', value: `${mission.massBillionSuns}B Suns` },
        { label: 'Orbital Period', value: `${mission.orbitalPeriodYears} Years` },
        { label: 'Distance', value: `${mission.distanceMly} Mly` },
      ],
      ctaLabel:
        this.ptaIndex < PTA_MISSIONS.length - 1
          ? 'NEXT OBSERVATION'
          : 'RETURN TO GALACTIC GPS',
      onContinue: () => {
        if (this.ptaIndex < PTA_MISSIONS.length - 1) {
          this.loadPtaMission(this.ptaIndex + 1, false);
        } else {
          this.waypointIndex = 0;
          this.switchMode('gps');
        }
      },
    });

    this.emitTelemetry();
  }

  // ==================== INTERNAL STATE LOADERS ====================

  private loadWaypoint(index: number, showBriefIfNew: boolean): void {
    this.waypointIndex = Phaser.Math.Clamp(index, 0, GPS_WAYPOINTS.length - 1);
    const wp = GPS_WAYPOINTS[this.waypointIndex];

    this.beacons = wp.beacons.map((b, i) => ({
      id: `beacon_${i}`,
      catalogName: b.catalogName,
      spinHz: b.spinHz,
      distanceLy: b.distanceLy,
      x: b.x,
      y: b.y,
      z: b.z,
      targetPhase: 0.5,
      phase: (i * 0.23) % 1,
      sweepSpeed: b.sweepSpeed,
      locked: false,
      lockError: 1,
    }));

    this.selectedBeaconIndex = 0;
    this.estimatedX = 0;
    this.estimatedY = 0;
    this.estimatedZ = 0;
    this.fixReady = false;
    this.fixReadyCelebrated = false;
    this.warping = false;
    this.warpTimer = 0;
    this.tutorialStep = this.waypointIndex === 0 && !this.saveData.tutorialCompleted ? 0 : 4;

    this.evaluateGpsFix();

    if (showBriefIfNew && wp.conceptBriefId && !this.saveData.seenConcepts.includes(wp.conceptBriefId)) {
      this.showConcept(wp.conceptBriefId);
    }
    this.emitTelemetry();
  }

  private loadPtaMission(index: number, showBriefIfNew: boolean): void {
    this.ptaIndex = Phaser.Math.Clamp(index, 0, PTA_MISSIONS.length - 1);
    const mission = PTA_MISSIONS[this.ptaIndex];

    this.ptaFilterFreq = 3.2;
    this.ptaReticleX = 0;
    this.ptaReticleY = 0;
    this.ptaGwDetected = false;
    this.ptaDetectAnimTimer = 0;
    this.smbhSprite.setVisible(false);

    // Deterministically generate 60 millisecond pulsars across the sky disk (golden-angle spiral + slight jitter)
    this.ptaPulsars = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < 60; i++) {
      const r = 0.14 + 0.8 * Math.sqrt((i + 0.5) / 60);
      const theta = i * goldenAngle + (this.ptaIndex * 0.8);
      const px = Math.cos(theta) * r;
      const py = Math.sin(theta) * r;

      const dx = px - mission.sourceX;
      const dy = py - mission.sourceY;
      const dist = Math.hypot(dx, dy);
      const angleToSrc = Math.atan2(dy, dx);
      // Quadrupolar gravitational wave pattern: cos(2*(angle - polarAngle))
      const quadSign = Math.cos(2 * (angleToSrc - mission.polarAngle));
      const gwStrength = Math.exp(-(dist * dist) / 0.24);

      const raHr = String(Math.floor(((theta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2) * 24)).padStart(2, '0');
      const decDeg = String(Math.floor(Math.abs(py) * 85)).padStart(2, '0');
      const sign = py >= 0 ? '+' : '-';

      this.ptaPulsars.push({
        id: i,
        catalogName: `PSR J${raHr}${String((i * 13) % 60).padStart(2, '0')}${sign}${decDeg}`,
        x: px,
        y: py,
        spinHz: 140 + ((i * 73) % 560),
        noisePhase: i * 1.37,
        noiseFreq: 1.4 + (i % 7) * 0.45,
        noiseAmp: 12 + (i % 5) * 4.5,
        residualNs: 0,
        gwStrength,
        quadSign,
      });
    }

    this.ptaSelectedPulsarId = 0;
    this.evaluatePtaSignal();

    if (showBriefIfNew && !this.saveData.seenConcepts.includes('intro_pta')) {
      this.showConcept('intro_pta');
    }
    this.emitTelemetry();
  }

  private showConcept(conceptId: string): void {
    this.activeConceptId = conceptId;
    gameAudio.playSfx('tutorial_chime');
    gameBus.emit('concept:show', conceptId);
  }

  // ==================== POINTER & INPUT HANDLERS ====================

  private handleBeaconTap(index: number): void {
    if (this.selectedBeaconIndex === index && !this.beacons[index].locked) {
      this.lockSelectedBeacon();
    } else {
      this.selectBeacon(index);
    }
  }

  private handleRadarPointerDown(sx: number, sy: number): void {
    const distFromCenter = Math.hypot(sx - this.radarCx, sy - this.radarCy);
    if (distFromCenter > this.radarRadius * 1.12) return;

    if (this.mode === 'gps') {
      // Check if clicking near a beacon first
      for (let i = 0; i < this.beacons.length; i++) {
        const bp = this.normToScreen(this.beacons[i].x, this.beacons[i].y);
        if (Math.hypot(sx - bp.x, sy - bp.y) < 34) {
          this.handleBeaconTap(i);
          return;
        }
      }
      // Otherwise position the spacecraft triangulation crosshair
      this.isDraggingCraft = true;
      this.updateEstimatedXYFromScreen(sx, sy);
    } else {
      this.updatePtaReticleFromScreen(sx, sy);
    }
  }

  private updateEstimatedXYFromScreen(sx: number, sy: number): void {
    const nx = Phaser.Math.Clamp((sx - this.radarCx) / this.radarRadius, -0.82, 0.82);
    const ny = Phaser.Math.Clamp((sy - this.radarCy) / this.radarRadius, -0.82, 0.82);
    this.estimatedX = nx;
    this.estimatedY = ny;
    this.evaluateGpsFix();
    this.emitTelemetry();
  }

  private updatePtaReticleFromScreen(sx: number, sy: number): void {
    let nx = (sx - this.radarCx) / this.radarRadius;
    let ny = (sy - this.radarCy) / this.radarRadius;
    const len = Math.hypot(nx, ny);
    if (len > 0.92) {
      nx = (nx / len) * 0.92;
      ny = (ny / len) * 0.92;
    }
    this.ptaReticleX = nx;
    this.ptaReticleY = ny;

    // Select nearest pulsar to show on oscilloscope
    let bestId = 0;
    let bestDist = Infinity;
    for (const p of this.ptaPulsars) {
      const d = Math.hypot(p.x - nx, p.y - ny);
      if (d < bestDist) {
        bestDist = d;
        bestId = p.id;
      }
    }
    this.ptaSelectedPulsarId = bestId;
    this.evaluatePtaSignal();
    this.emitTelemetry();
  }

  // ==================== SIMULATION EVALUATION ====================

  private evaluateGpsFix(): void {
    const wp = GPS_WAYPOINTS[this.waypointIndex];
    const allLocked = this.beacons.every((b) => b.locked);

    const dxy = Math.hypot(this.estimatedX - wp.trueX, this.estimatedY - wp.trueY);
    const dz = Math.abs(this.estimatedZ - wp.trueZ);

    // Map error to realistic kilometer readout
    this.fixErrorKm = Math.round(dxy * 850 + dz * 8.5);
    const xyScore = Phaser.Math.Clamp(1 - dxy / 0.55, 0, 1);
    const zScore = Phaser.Math.Clamp(1 - dz / 85, 0, 1);
    this.fixAccuracyPct = Math.round((xyScore * 0.6 + zScore * 0.4) * 100);

    const isAligned = dxy <= wp.fixToleranceXY && dz <= wp.fixToleranceZ;
    this.fixReady = allLocked && isAligned;

    if (this.fixReady && !this.fixReadyCelebrated) {
      this.fixReadyCelebrated = true;
      if (this.tutorialStep < 3) this.tutorialStep = 3;
      const pos = this.normToScreen(wp.trueX, wp.trueY);
      this.spawnGoldRipple(pos.x, pos.y, this.radarRadius * 0.95, 0x7bf1a8, 3.0);
      gameAudio.playSfx('chime_lock', { rate: 1.18 });
      gameBus.emit('toast:show', '3D POSITION FIX LOCKED! Engage Warp Jump!', 'gold');
    } else if (!this.fixReady) {
      this.fixReadyCelebrated = false;
    }
  }

  private evaluatePtaSignal(): void {
    const mission = PTA_MISSIONS[this.ptaIndex];
    const freqDiff = Math.abs(this.ptaFilterFreq - mission.targetFreqNhz);
    // SNR peaks at 100% when tuned within 0.25 nHz
    const freqMatch = Math.exp(-(freqDiff * freqDiff) / 2.2);
    this.ptaSnrPct = Math.round(freqMatch * 100);

    const dist = Math.hypot(this.ptaReticleX - mission.sourceX, this.ptaReticleY - mission.sourceY);
    this.ptaAlignmentPct = Math.round(Phaser.Math.Clamp(1 - dist / 0.65, 0, 1) * 100);
    this.ptaCanLock = !this.ptaGwDetected && this.ptaSnrPct >= 78 && dist <= 0.2;
  }

  private phaseDistance(a: number, b: number): number {
    const d = Math.abs(a - b) % 1;
    return Math.min(d, 1 - d);
  }

  private normToScreen(nx: number, ny: number): { x: number; y: number } {
    return {
      x: this.radarCx + nx * this.radarRadius,
      y: this.radarCy + ny * this.radarRadius,
    };
  }

  private spawnGoldRipple(
    x: number,
    y: number,
    maxRadius: number,
    color = 0xffd700,
    lineWidth = 2.8,
  ): void {
    this.ripples.push({
      x,
      y,
      radius: 10,
      maxRadius,
      alpha: 0.95,
      color,
      lineWidth,
    });
  }

  // ==================== UPDATE & DETERMINISTIC SIM ====================

  public update(_time: number, delta: number): void {
    if (this.paused) return;
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
    this.renderFrame();
  }

  public sim(seconds: number): void {
    const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
    const dt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      this.stepSimulation(dt);
    }
    this.renderFrame();
    this.emitTelemetry();
  }

  private stepSimulation(dt: number): void {
    this.simTime += dt;
    this.sweepAngle = (this.sweepAngle + dt * 0.55) % (Math.PI * 2);

    // Subtle atomic-clock pulsar tick during active gameplay
    if (this.screenState === 'playing' && !this.activeConceptId && !this.warping) {
      if (this.simTime - this.lastTickTime >= 1.25) {
        this.lastTickTime = this.simTime;
        gameAudio.playSfx('pulsar_tick', { volume: 0.16, rate: 0.96 + (this.simTime % 0.08) });
      }
    }

    // Keyboard crosshair nudging (also dismisses an open concept brief if the player starts steering)
    if (this.screenState === 'playing' && !this.warping && this.keys) {
      const moveSpeed = 0.52 * dt;
      let dx = 0;
      let dy = 0;
      if (this.keys.left.isDown || this.keys.a.isDown) dx -= moveSpeed;
      if (this.keys.right.isDown || this.keys.d.isDown) dx += moveSpeed;
      if (this.keys.up.isDown || this.keys.w.isDown) dy -= moveSpeed;
      if (this.keys.down.isDown || this.keys.s.isDown) dy += moveSpeed;
      if (dx !== 0 || dy !== 0) {
        if (this.activeConceptId) {
          window.game?.dismissModal();
        }
        if (this.mode === 'gps') {
          this.estimatedX = Phaser.Math.Clamp(this.estimatedX + dx, -0.82, 0.82);
          this.estimatedY = Phaser.Math.Clamp(this.estimatedY + dy, -0.82, 0.82);
          this.evaluateGpsFix();
        } else {
          this.ptaReticleX = Phaser.Math.Clamp(this.ptaReticleX + dx, -0.88, 0.88);
          this.ptaReticleY = Phaser.Math.Clamp(this.ptaReticleY + dy, -0.88, 0.88);
          this.evaluatePtaSignal();
        }
      }
    }

    // Advance GPS beacon sweep phases
    for (const b of this.beacons) {
      if (!b.locked) {
        b.phase = (b.phase + b.sweepSpeed * dt) % 1;
      }
    }

    // Update PTA 60-pulsar residuals
    const mission = PTA_MISSIONS[this.ptaIndex];
    const freqDiff = Math.abs(this.ptaFilterFreq - mission.targetFreqNhz);
    const filterClarity = Math.exp(-(freqDiff * freqDiff) / 2.2);
    const noiseSuppression = 1 - filterClarity * 0.82;

    for (const p of this.ptaPulsars) {
      const noise =
        Math.sin(this.simTime * p.noiseFreq + p.noisePhase) * p.noiseAmp * noiseSuppression;
      const gwWave =
        Math.sin(this.simTime * 2.6) *
        p.gwStrength *
        p.quadSign *
        (16 + filterClarity * 42);
      p.residualNs = noise + gwWave;
    }

    // Update ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 3.8) + dt * 90;
      r.alpha -= dt * 0.92;
      if (r.alpha <= 0.02 || r.radius >= r.maxRadius) {
        this.ripples.splice(i, 1);
      }
    }

    // Update PTA detection celebration
    if (this.ptaGwDetected) {
      this.ptaDetectAnimTimer += dt;
      this.smbhSprite.setAlpha(Math.min(1, this.ptaDetectAnimTimer * 1.4));
      this.smbhSprite.setScale(0.18 + Math.min(0.24, this.ptaDetectAnimTimer * 0.22));
      this.smbhSprite.rotation += dt * 1.3;
    }

    // Update cinematic warp jump
    if (this.warping) {
      this.warpTimer += dt;
      for (const st of this.warpStreaks) {
        st.dist += st.speed * dt * (1 + this.warpTimer * 2.2);
        st.length += dt * 180;
        if (st.dist > Math.max(this.scale.width, this.scale.height)) {
          st.dist = 18;
          st.length = 20;
        }
      }

      if (this.warpTimer >= 2.15) {
        this.warping = false;
        this.finishWarpJump();
      }
    }

    // Throttle telemetry to ~20 Hz for silky UI updates without DOM churn
    this.telemetryAccum += dt;
    if (this.telemetryAccum >= 0.05) {
      this.telemetryAccum = 0;
      this.emitTelemetry();
    }
  }

  private finishWarpJump(): void {
    const wp = GPS_WAYPOINTS[this.waypointIndex];
    const hasNextWaypoint = this.waypointIndex < GPS_WAYPOINTS.length - 1;

    gameBus.emit('discovery:show', {
      badge: `WARP JUMP COMPLETE • WAYPOINT ${this.waypointIndex + 1}/${GPS_WAYPOINTS.length}`,
      title: `Arrived at ${wp.name}`,
      body: hasNextWaypoint
        ? `Your 4-pulsar Galactic GPS triangulation guided the probe across ${wp.distanceLabel} with atomic-clock precision! Ready for the next deep-space sector?`
        : 'Outstanding navigation! You mastered 4-pulsar Galactic GPS across the Milky Way. Now unlock the 60-Pulsar Timing Array to hunt for Gravitational Waves from Supermassive Black Hole Pairs!',
      stats: [
        { label: 'Sector', value: wp.sector },
        { label: '3D Fix Error', value: `${this.fixErrorKm} km` },
        { label: 'Navigator Score', value: `${this.score}` },
        { label: 'Rank', value: computeRank(this.score) },
      ],
      ctaLabel: hasNextWaypoint ? 'NEXT WAYPOINT' : 'LAUNCH 60-PULSAR ARRAY',
      onContinue: () => {
        if (hasNextWaypoint) {
          this.loadWaypoint(this.waypointIndex + 1, true);
        } else {
          this.switchMode('pta');
        }
      },
    });
  }

  // ==================== RENDERING ====================

  private renderFrame(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    this.starGfx.clear();
    this.radarGfx.clear();
    this.overlayGfx.clear();

    // 1. Subtle animated background stars
    for (const s of this.bgStars) {
      const a = s.baseAlpha * (0.65 + 0.35 * Math.sin(this.simTime * s.twinkleSpeed + s.phase));
      this.starGfx.fillStyle(0xfff1c9, a);
      this.starGfx.fillCircle(s.nx * w, s.ny * h, s.size);
    }

    // 2. Coordinate Radar Plotter base rings & crosshairs
    const cx = this.radarCx;
    const cy = this.radarCy;
    const R = this.radarRadius;

    // Dark obsidian radar well
    this.radarGfx.fillStyle(0x0b0d12, 0.56);
    this.radarGfx.fillCircle(cx, cy, R);

    // Concentric range rings
    for (let i = 1; i <= 4; i++) {
      const rr = (R * i) / 4;
      this.radarGfx.lineStyle(i === 4 ? 1.8 : 1, 0xf5c542, i === 4 ? 0.52 : 0.18);
      this.radarGfx.strokeCircle(cx, cy, rr);
    }

    // Azimuth degree ticks around outer perimeter
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = Phaser.Math.DegToRad(deg);
      const inner = deg % 45 === 0 ? R - 10 : R - 5;
      this.radarGfx.lineStyle(deg % 45 === 0 ? 1.5 : 1, 0xf5c542, deg % 45 === 0 ? 0.5 : 0.24);
      this.radarGfx.beginPath();
      this.radarGfx.moveTo(cx + Math.cos(rad) * inner, cy + Math.sin(rad) * inner);
      this.radarGfx.lineTo(cx + Math.cos(rad) * R, cy + Math.sin(rad) * R);
      this.radarGfx.strokePath();
    }

    // Crosshairs
    this.radarGfx.lineStyle(1, 0xf5c542, 0.16);
    this.radarGfx.beginPath();
    this.radarGfx.moveTo(cx - R, cy);
    this.radarGfx.lineTo(cx + R, cy);
    this.radarGfx.moveTo(cx, cy - R);
    this.radarGfx.lineTo(cx, cy + R);
    this.radarGfx.strokePath();

    // Rotating golden radar sweep wedge
    this.radarGfx.fillStyle(0xf5c542, 0.06);
    this.radarGfx.slice(cx, cy, R, this.sweepAngle - 0.34, this.sweepAngle, false);
    this.radarGfx.fillPath();
    this.radarGfx.lineStyle(1.4, 0xffd700, 0.42);
    this.radarGfx.beginPath();
    this.radarGfx.moveTo(cx, cy);
    this.radarGfx.lineTo(
      cx + Math.cos(this.sweepAngle) * R,
      cy + Math.sin(this.sweepAngle) * R,
    );
    this.radarGfx.strokePath();

    // 3. Mode-specific rendering
    if (this.mode === 'gps' || this.screenState === 'title') {
      this.renderGpsMode();
    } else {
      this.renderPtaMode();
    }

    // 4. Expanding gold lock ripples
    for (const rp of this.ripples) {
      this.overlayGfx.lineStyle(rp.lineWidth, rp.color, Math.max(0, rp.alpha));
      this.overlayGfx.strokeCircle(rp.x, rp.y, rp.radius);
    }

    // 5. Cinematic Warp Jump Starfield Tunnel
    if (this.warping) {
      const intensity = Math.min(1, this.warpTimer / 0.8);
      this.overlayGfx.fillStyle(0xffd700, intensity * 0.08);
      this.overlayGfx.fillRect(0, 0, w, h);

      for (const st of this.warpStreaks) {
        const x1 = cx + Math.cos(st.angle) * st.dist;
        const y1 = cy + Math.sin(st.angle) * st.dist;
        const x2 = cx + Math.cos(st.angle) * (st.dist + st.length);
        const y2 = cy + Math.sin(st.angle) * (st.dist + st.length);
        this.overlayGfx.lineStyle(2.2, 0xffdf70, st.alpha);
        this.overlayGfx.beginPath();
        this.overlayGfx.moveTo(x1, y1);
        this.overlayGfx.lineTo(x2, y2);
        this.overlayGfx.strokePath();
      }
    }
  }

  private renderGpsMode(): void {
    const wp = GPS_WAYPOINTS[this.waypointIndex];
    const craftPos = this.normToScreen(this.estimatedX, this.estimatedY);

    // Hide SMBH sprite
    this.smbhSprite.setVisible(false);

    // Position and animate spacecraft sprite
    this.craftSprite.setVisible(true);
    const craftScale = Phaser.Math.Clamp(this.radarRadius / 920, 0.16, 0.27);
    const warpScaleBoost = this.warping ? 1 + Math.sin(this.warpTimer * 8) * 0.12 : 1;
    this.craftSprite
      .setPosition(craftPos.x, craftPos.y)
      .setScale(craftScale * warpScaleBoost)
      .setRotation(this.screenState === 'title' ? Math.sin(this.simTime * 0.7) * 0.18 : 0);

    // Draw triangulation range rings for locked beacons
    for (let i = 0; i < this.beacons.length; i++) {
      const b = this.beacons[i];
      const bp = this.normToScreen(b.x, b.y);
      const sprite = this.beaconSprites[i];
      const lbl = this.beaconLabels[i];

      const bScale = Phaser.Math.Clamp(this.radarRadius / 860, 0.17, 0.28);
      sprite.setVisible(true).setPosition(bp.x, bp.y).setScale(bScale);
      // Millisecond pulsar rapid lighthouse spin visual
      sprite.rotation += (0.04 + b.spinHz * 0.00025);

      lbl
        .setVisible(this.screenState === 'playing')
        .setPosition(bp.x, bp.y + 24)
        .setText(`${b.catalogName.replace('PSR ', '')} • ${b.spinHz}Hz`)
        .setColor(b.locked ? '#7BF1A8' : i === this.selectedBeaconIndex ? '#FFD700' : '#D5C79C');

      // Highlight selected beacon with pulsing ring & phase arc
      if (this.screenState === 'playing' && i === this.selectedBeaconIndex && !b.locked) {
        const pulseR = 26 + Math.sin(this.simTime * 6) * 3.5;
        this.overlayGfx.lineStyle(2.2, 0xffd700, 0.9);
        this.overlayGfx.strokeCircle(bp.x, bp.y, pulseR);

        // Live sweep indicator dot orbiting beacon
        const angle = b.phase * Math.PI * 2 - Math.PI / 2;
        this.overlayGfx.fillStyle(0xffffff, 0.95);
        this.overlayGfx.fillCircle(
          bp.x + Math.cos(angle) * pulseR,
          bp.y + Math.sin(angle) * pulseR,
          4,
        );
      }

      if (b.locked) {
        // Compute true 3D distance from beacon to true ship position
        const dzTrue = (b.z - wp.trueZ) / 160;
        const trueDist3D = Math.hypot(b.x - wp.trueX, b.y - wp.trueY, dzTrue);

        // Project onto player's current estimated Z-plane
        const dzEst = (b.z - this.estimatedZ) / 160;
        const projected2D = Math.sqrt(Math.max(0.0004, trueDist3D * trueDist3D - dzEst * dzEst));
        const ringPx = projected2D * this.radarRadius;

        // Golden triangulation range arc
        this.radarGfx.lineStyle(
          this.fixReady ? 2.4 : 1.7,
          this.fixReady ? 0x7bf1a8 : 0xf5c542,
          this.fixReady ? 0.72 : 0.48,
        );
        this.radarGfx.strokeCircle(bp.x, bp.y, ringPx);

        // Faint bearing ray from beacon toward spacecraft
        this.radarGfx.lineStyle(1, 0xf5c542, 0.24);
        this.radarGfx.beginPath();
        this.radarGfx.moveTo(bp.x, bp.y);
        this.radarGfx.lineTo(craftPos.x, craftPos.y);
        this.radarGfx.strokePath();

        // Locked badge halo
        this.overlayGfx.lineStyle(1.8, 0x7bf1a8, 0.85);
        this.overlayGfx.strokeCircle(bp.x, bp.y, 22);
      }
    }

    // Target convergence reticle around spacecraft
    if (this.screenState === 'playing') {
      const retColor = this.fixReady ? 0x7bf1a8 : 0xf5c542;
      this.overlayGfx.lineStyle(1.8, retColor, 0.9);
      this.overlayGfx.strokeCircle(craftPos.x, craftPos.y, 20);
      this.overlayGfx.beginPath();
      this.overlayGfx.moveTo(craftPos.x - 28, craftPos.y);
      this.overlayGfx.lineTo(craftPos.x - 14, craftPos.y);
      this.overlayGfx.moveTo(craftPos.x + 14, craftPos.y);
      this.overlayGfx.lineTo(craftPos.x + 28, craftPos.y);
      this.overlayGfx.moveTo(craftPos.x, craftPos.y - 28);
      this.overlayGfx.lineTo(craftPos.x, craftPos.y - 14);
      this.overlayGfx.moveTo(craftPos.x, craftPos.y + 14);
      this.overlayGfx.lineTo(craftPos.x, craftPos.y + 28);
      this.overlayGfx.strokePath();
    }
  }

  private renderPtaMode(): void {
    // Hide GPS sprites
    this.craftSprite.setVisible(false);
    for (let i = 0; i < this.beaconSprites.length; i++) {
      this.beaconSprites[i].setVisible(false);
      this.beaconLabels[i].setVisible(false);
    }

    const mission = PTA_MISSIONS[this.ptaIndex];
    const srcPos = this.normToScreen(mission.sourceX, mission.sourceY);

    // If detected, draw pulsing quadrupolar gravitational wave rings around SMBH pair
    if (this.ptaGwDetected) {
      for (let k = 0; k < 3; k++) {
        const waveR = ((this.simTime * 55 + k * 60) % (this.radarRadius * 0.9)) + 20;
        const alpha = Math.max(0, 0.6 - waveR / (this.radarRadius * 1.1));
        this.radarGfx.lineStyle(2, 0xffd700, alpha);
        this.radarGfx.strokeCircle(srcPos.x, srcPos.y, waveR);
      }
    }

    // Draw all 60 millisecond pulsars with live timing residual halos
    for (const p of this.ptaPulsars) {
      const pos = this.normToScreen(p.x, p.y);
      const mag = Math.min(1, Math.abs(p.residualNs) / 48);
      const isEarly = p.residualNs >= 0;
      const haloColor = isEarly ? 0xffd700 : 0x5cc8ff;

      // Timing residual halo
      if (mag > 0.08) {
        this.radarGfx.fillStyle(haloColor, 0.14 + mag * 0.34);
        this.radarGfx.fillCircle(pos.x, pos.y, 4 + mag * 11);
      }

      // Pulsar star core
      const isSelected = p.id === this.ptaSelectedPulsarId;
      this.radarGfx.fillStyle(isSelected ? 0xffffff : 0xfff3c4, 0.95);
      this.radarGfx.fillCircle(pos.x, pos.y, isSelected ? 4.2 : 2.5);

      if (isSelected) {
        this.overlayGfx.lineStyle(1.6, 0xffd700, 0.9);
        this.overlayGfx.strokeCircle(pos.x, pos.y, 11);
      }
    }

    // Draw GW Source Reticle controlled by player
    const ret = this.normToScreen(this.ptaReticleX, this.ptaReticleY);
    const retColor = this.ptaCanLock || this.ptaGwDetected ? 0x7bf1a8 : 0xffd700;
    this.overlayGfx.lineStyle(2, retColor, 0.92);
    this.overlayGfx.strokeCircle(ret.x, ret.y, 26);
    this.overlayGfx.lineStyle(1.2, retColor, 0.55);
    this.overlayGfx.strokeCircle(ret.x, ret.y, 40);
    this.overlayGfx.beginPath();
    this.overlayGfx.moveTo(ret.x - 34, ret.y);
    this.overlayGfx.lineTo(ret.x - 16, ret.y);
    this.overlayGfx.moveTo(ret.x + 16, ret.y);
    this.overlayGfx.lineTo(ret.x + 34, ret.y);
    this.overlayGfx.moveTo(ret.x, ret.y - 34);
    this.overlayGfx.lineTo(ret.x, ret.y - 16);
    this.overlayGfx.moveTo(ret.x, ret.y + 16);
    this.overlayGfx.lineTo(ret.x, ret.y + 34);
    this.overlayGfx.strokePath();
  }

  // ==================== TELEMETRY & SNAPSHOT ====================

  public getStateSnapshot(): GameStateSnapshot {
    const lockedCount = this.beacons.filter((b) => b.locked).length;
    return {
      screen: this.screenState,
      mode: this.mode,
      score: this.score,
      lives: 3,
      rank: computeRank(this.score),
      waypointIndex: this.waypointIndex,
      ptaIndex: this.ptaIndex,
      lockedBeacons: lockedCount,
      totalBeacons: this.beacons.length,
      fixReady: this.fixReady,
      warping: this.warping,
      gwDetected: this.ptaGwDetected,
      tutorialStep: this.tutorialStep,
      activeConceptId: this.activeConceptId,
      player: {
        x: Math.round(this.estimatedX * 100) / 100,
        y: Math.round(this.estimatedY * 100) / 100,
        z: Math.round(this.estimatedZ),
      },
    };
  }

  private getTutorialHint(): string | null {
    if (this.screenState !== 'playing') return null;
    if (this.mode === 'gps') {
      const lockedCount = this.beacons.filter((b) => b.locked).length;
      if (lockedCount === 0) {
        return 'Step 1: Watch the glowing pulsar’s white pulse needle. Tap LOCK BEACON (or Space) when it enters the gold sync zone!';
      }
      if (lockedCount < 4) {
        return `Step 2: Great lock! Select and lock the remaining millisecond pulsars (${lockedCount}/4 locked) to build your 3D fix.`;
      }
      if (!this.fixReady) {
        return 'Step 3: Drag on the radar to move your ship into the golden ring overlap, and slide Z-Axis Depth until all 4 rings meet!';
      }
      return 'Step 4: 3D Galactic GPS Fix locked! Press ENGAGE WARP JUMP to launch to the next stellar waypoint.';
    }
    if (this.ptaGwDetected) {
      return 'Gravitational Wave signature confirmed! Orbiting Supermassive Black Hole Pair mapped.';
    }
    if (this.ptaSnrPct < 78) {
      return 'Step 1: Slide the Frequency Filter (nHz) until the background noise drops and a gold/blue ripple pattern emerges.';
    }
    return 'Step 2: Tap or drag on the sky map to center the reticle over the correlated ripple, then press LOCK GW SIGNATURE!';
  }

  private buildSelectedResidualSeries(): number[] {
    const p = this.ptaPulsars[this.ptaSelectedPulsarId];
    if (!p) return [];
    const mission = PTA_MISSIONS[this.ptaIndex];
    const freqDiff = Math.abs(this.ptaFilterFreq - mission.targetFreqNhz);
    const clarity = Math.exp(-(freqDiff * freqDiff) / 2.2);
    const noiseSuppression = 1 - clarity * 0.82;

    const samples: number[] = [];
    for (let i = 0; i < 40; i++) {
      const t = this.simTime - (40 - i) * 0.08;
      const noise = Math.sin(t * p.noiseFreq + p.noisePhase) * p.noiseAmp * noiseSuppression;
      const gw = Math.sin(t * 2.6) * p.gwStrength * p.quadSign * (16 + clarity * 42);
      samples.push(noise + gw);
    }
    return samples;
  }

  public emitTelemetry(): void {
    const wp = GPS_WAYPOINTS[this.waypointIndex];
    const ptaMission = PTA_MISSIONS[this.ptaIndex];
    const selectedP = this.ptaPulsars[this.ptaSelectedPulsarId];

    const telemetry: HudTelemetry = {
      snapshot: this.getStateSnapshot(),
      mode: this.mode,
      waypointName: this.mode === 'gps' ? wp.name : ptaMission.name,
      waypointSector: this.mode === 'gps' ? wp.sector : '60-Pulsar All-Sky Array',
      waypointDistance: this.mode === 'gps' ? wp.distanceLabel : `${ptaMission.distanceMly} Mly Target`,
      objective: this.mode === 'gps' ? wp.objective : 'Isolate the correlated nanohertz gravitational wave wobble.',
      beacons: this.beacons.map((b) => ({ ...b })),
      selectedBeaconIndex: this.selectedBeaconIndex,
      estimatedX: this.estimatedX,
      estimatedY: this.estimatedY,
      estimatedZ: this.estimatedZ,
      fixErrorKm: this.fixErrorKm,
      fixAccuracyPct: this.fixAccuracyPct,
      fixReady: this.fixReady,
      warping: this.warping,
      tutorialHint: this.getTutorialHint(),
      ptaMission,
      ptaFilterFreq: this.ptaFilterFreq,
      ptaSnrPct: this.ptaSnrPct,
      ptaAlignmentPct: this.ptaAlignmentPct,
      ptaCanLock: this.ptaCanLock,
      ptaSelectedPulsarName: selectedP ? `${selectedP.catalogName} (${selectedP.spinHz} Hz)` : 'PSR Array',
      ptaSelectedResidualSeries: this.buildSelectedResidualSeries(),
      ptaGwDetected: this.ptaGwDetected,
    };

    gameBus.emit('telemetry:update', telemetry);
  }
}
