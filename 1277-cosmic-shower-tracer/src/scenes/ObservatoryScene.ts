import Phaser from 'phaser';
import {
  angleDiffDeg,
  findNearestGalaxy,
  GALAXY_SOURCES,
  generateShowerEvent,
  GRID_COLS,
  GRID_ROWS,
  normalizeAngle,
  SHIFTS
} from '../data/physicsData';
import type {
  EventReport,
  GalaxySource,
  SaveProfile,
  ScreenMode,
  ShowerEvent,
  StationState
} from '../types';
import { gameAudio } from '../audio';
import type { HudController } from '../ui/HudController';

interface StationVisual {
  index: number;
  sprite: Phaser.GameObjects.Sprite;
  label: Phaser.GameObjects.Text;
  ring: Phaser.GameObjects.Arc;
  baseScale: number;
}

interface GalaxyVisual {
  source: GalaxySource;
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  halo: Phaser.GameObjects.Arc;
  hitZone: Phaser.GameObjects.Zone;
}

interface CascadeBranch {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  alpha: number;
  delay: number;
}

export class ObservatoryScene extends Phaser.Scene {
  private hud!: HudController;
  private onProfileChanged?: (score: number, sourcesTracedDelta: number, shiftCleared: number, tutorialSeen: boolean) => void;

  // Background & world visuals
  private desertTile!: Phaser.GameObjects.TileSprite;
  private gridGfx!: Phaser.GameObjects.Graphics;
  private cascadeGfx!: Phaser.GameObjects.Graphics;
  private vectorGfx!: Phaser.GameObjects.Graphics;
  private domeSprite!: Phaser.GameObjects.Image;
  private cherenkovFlashRing!: Phaser.GameObjects.Arc;
  private stationVisuals: StationVisual[] = [];
  private galaxyVisuals: GalaxyVisual[] = [];

  // Layout geometry
  private centerX = 640;
  private centerY = 360;
  private gridWidthPx = 460;
  private gridHeightPx = 310;
  private compassRadiusPx = 240;

  // Game state
  private screenMode: ScreenMode = 'title';
  private shiftNum = 1;
  private eventInShift = 1;
  private score = 0;
  private streak = 0;
  private tutorialEnabled = true;
  private currentEvent: ShowerEvent | null = null;
  private shiftReports: EventReport[] = [];
  private allRunReports: EventReport[] = [];

  // Player controls state
  private aimAngleRad: number | null = null;
  private selectedSource: GalaxySource | null = null;
  private energyLog = 19.0;
  private isDraggingVector = false;
  private modalOpen = false;
  private traceAnimating = false;
  private traceAnimProgress = 0;
  private traceAnimTargetAngle = 0;

  // Cascade animation
  private cascadeBranches: CascadeBranch[] = [];
  private cascadeClock = 0;
  private ambientDemoTimer = 0;
  private pulseClock = 0;

  // Input keys
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys?: Record<string, Phaser.Input.Keyboard.Key>;
  private gamepadCooldown = 0;

  constructor() {
    super('ObservatoryScene');
  }

  public configure(
    hud: HudController,
    profile: SaveProfile,
    onProfileChanged: (score: number, sourcesTracedDelta: number, shiftCleared: number, tutorialSeen: boolean) => void
  ): void {
    this.hud = hud;
    this.onProfileChanged = onProfileChanged;
    this.hud.setProfileStats(profile);
  }

  preload(): void {
    this.load.image('desert_night', 'assets/backgrounds/desert_night.png');
    this.load.spritesheet('detector_station', 'assets/sprites/detector_station_4x1.png', {
      frameWidth: 256,
      frameHeight: 256
    });
    this.load.image('observatory_dome', 'assets/sprites/observatory_dome.png');
    this.load.image('galaxy_jet', 'assets/sprites/galaxy_jet.png');
  }

  create(): void {
    // Reset singleton scene state cleanly
    this.screenMode = 'title';
    this.isDraggingVector = false;
    this.modalOpen = false;
    this.traceAnimating = false;
    this.cascadeBranches = [];
    this.stationVisuals = [];
    this.galaxyVisuals = [];
    this.ambientDemoTimer = 0.6;
    this.pulseClock = 0;

    // Seamless desert backdrop
    this.desertTile = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, 'desert_night');
    this.desertTile.setOrigin(0, 0);
    this.desertTile.setDepth(0);

    // Subtle coordinate grid & compass graphics
    this.gridGfx = this.add.graphics().setDepth(2);

    // Cherenkov flash expanding ring
    this.cherenkovFlashRing = this.add.circle(0, 0, 20, 0x00f5ff, 0.0);
    this.cherenkovFlashRing.setStrokeStyle(4, 0x00f5ff, 0.0);
    this.cherenkovFlashRing.setBlendMode(Phaser.BlendModes.ADD);
    this.cherenkovFlashRing.setDepth(4);

    // Neon-cyan branching particle cascade layer
    this.cascadeGfx = this.add.graphics().setDepth(5);
    this.cascadeGfx.setBlendMode(Phaser.BlendModes.ADD);

    // Observatory fluorescence telescope dome
    this.domeSprite = this.add.image(0, 0, 'observatory_dome').setDepth(6);

    // Build 6x5 desert detector stations
    const totalStations = GRID_COLS * GRID_ROWS;
    for (let i = 0; i < totalStations; i++) {
      const ring = this.add.circle(0, 0, 24, 0x00f5ff, 0.0);
      ring.setStrokeStyle(2.5, 0x00f5ff, 0.0);
      ring.setDepth(7);

      const sprite = this.add.sprite(0, 0, 'detector_station', 0);
      sprite.setDepth(8);
      sprite.setInteractive({ useHandCursor: true });
      sprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (this.screenMode !== 'playing' || this.modalOpen || this.traceAnimating) return;
        const handled = this.handleStationClick(i);
        if (!handled) {
          this.startVectorDrag(pointer.x, pointer.y);
        }
      });

      const label = this.add.text(0, 0, '', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#eef7ff',
        backgroundColor: 'rgba(6, 14, 32, 0.82)',
        padding: { x: 4, y: 2 }
      });
      label.setOrigin(0.5, 0);
      label.setDepth(12);
      label.setVisible(false);

      this.stationVisuals.push({
        index: i,
        sprite,
        label,
        ring,
        baseScale: 0.2
      });
    }

    // Build 6 distant Active Galaxy Jets around sky compass
    for (const source of GALAXY_SOURCES) {
      const halo = this.add.circle(0, 0, 28, source.colorNum, 0.14);
      halo.setStrokeStyle(2, source.colorNum, 0.55);
      halo.setDepth(9);

      const sprite = this.add.image(0, 0, 'galaxy_jet');
      sprite.setTint(source.colorNum);
      sprite.setDepth(10);

      const label = this.add.text(0, 0, source.shortName, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: 'rgba(6, 13, 30, 0.86)',
        padding: { x: 6, y: 2 }
      });
      label.setOrigin(0.5, 0);
      label.setDepth(13);

      const hitZone = this.add.zone(0, 0, 72, 72).setInteractive({ useHandCursor: true });
      hitZone.setDepth(14);
      hitZone.on('pointerdown', () => {
        if (this.screenMode !== 'playing' || this.modalOpen || this.traceAnimating) return;
        this.selectGalaxySource(source);
      });

      this.galaxyVisuals.push({ source, sprite, label, halo, hitZone });
    }

    // Arrival vector overlay graphics
    this.vectorGfx = this.add.graphics().setDepth(11);

    // Pointer drag aiming across the desert array
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
      if (this.screenMode !== 'playing' || this.modalOpen || this.traceAnimating) return;
      if (currentlyOver.length === 0) {
        this.startVectorDrag(pointer.x, pointer.y);
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.isDraggingVector || this.screenMode !== 'playing' || this.modalOpen || this.traceAnimating) return;
      this.updateVectorFromPointer(pointer.x, pointer.y);
    });

    this.input.on('pointerup', () => {
      this.isDraggingVector = false;
    });

    // Keyboard controls
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keys = {
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        E: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E),
        SPACE: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        ENTER: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER)
      };

      this.keys.E.on('down', () => this.autoHandleNextFlaggedStation());
      this.keys.SPACE.on('down', () => this.handlePrimaryKeyAction());
      this.keys.ENTER.on('down', () => this.handlePrimaryKeyAction());
    }

    // Responsive layout
    this.layoutScene(this.scale.width, this.scale.height);
    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
    });

    // Kick off ambient title-screen demo shower immediately
    this.spawnDemoCascade();
  }

  public layoutScene(width: number, height: number): void {
    const w = Math.max(320, width);
    const h = Math.max(320, height);

    this.desertTile.setSize(w, h);

    // Reserve safe vertical margins for top HUD and bottom reconstruction console
    const isNarrow = w < 620;
    const isShortLandscape = h < 450;
    const topSafe = isShortLandscape ? 54 : isNarrow ? 64 : 74;
    const bottomSafe = isShortLandscape ? 92 : isNarrow ? 176 : 138;
    const usableH = Math.max(180, h - topSafe - bottomSafe);
    const usableW = Math.max(260, w - (isNarrow ? 24 : 64));

    this.centerX = w * 0.5;
    this.centerY = topSafe + usableH * 0.5;

    // Compass ring radius fits comfortably with room for galaxy icons + labels
    const maxRadius = Math.min(usableW * (isNarrow ? 0.37 : 0.44), usableH * 0.42);
    this.compassRadiusPx = Math.max(100, Math.min(275, maxRadius));

    // Detector grid sits cleanly inside the compass ring
    this.gridWidthPx = this.compassRadiusPx * 1.24;
    this.gridHeightPx = this.compassRadiusPx * 0.94;

    // Position observatory dome at bottom-left edge of compass ring
    const domeAngle = Math.PI * 0.82;
    const domeDist = this.compassRadiusPx * 0.86;
    this.domeSprite.setPosition(
      this.centerX + Math.cos(domeAngle) * domeDist,
      this.centerY + Math.sin(domeAngle) * domeDist
    );
    const domeScale = Math.max(0.14, Math.min(0.28, this.compassRadiusPx / 880));
    this.domeSprite.setScale(domeScale);

    // Position stations
    const stationScale = Math.max(0.11, Math.min(0.21, this.gridWidthPx / 2150));
    const cellW = this.gridWidthPx / (GRID_COLS - 1);
    const cellH = this.gridHeightPx / (GRID_ROWS - 1);

    for (let i = 0; i < this.stationVisuals.length; i++) {
      const sv = this.stationVisuals[i];
      const col = i % GRID_COLS;
      const row = Math.floor(i / GRID_COLS);
      const sx = this.centerX - this.gridWidthPx * 0.5 + col * cellW;
      const sy = this.centerY - this.gridHeightPx * 0.5 + row * cellH;
      sv.baseScale = stationScale;
      sv.sprite.setPosition(sx, sy);
      sv.sprite.setScale(stationScale);
      sv.ring.setPosition(sx, sy);
      sv.ring.setRadius(Math.max(14, stationScale * 135));
      sv.label.setPosition(sx, sy + Math.max(14, stationScale * 118));
      sv.label.setFontSize(isNarrow ? '10px' : '12px');
    }

    // Position Active Galaxy Jets on outer compass ring
    const galaxyScale = Math.max(0.14, Math.min(0.24, this.compassRadiusPx / 980));
    const galaxyOrbit = this.compassRadiusPx + (isNarrow ? 12 : 18);
    for (const gv of this.galaxyVisuals) {
      const gx = this.centerX + Math.cos(gv.source.angleRad) * galaxyOrbit;
      const gy = this.centerY + Math.sin(gv.source.angleRad) * galaxyOrbit;
      gv.sprite.setPosition(gx, gy);
      gv.sprite.setScale(galaxyScale);
      gv.halo.setPosition(gx, gy);
      gv.halo.setRadius(Math.max(18, galaxyScale * 135));
      gv.hitZone.setPosition(gx, gy);
      gv.label.setPosition(gx, gy + Math.max(17, galaxyScale * 125));
      gv.label.setFontSize(isNarrow ? '10px' : '12px');
    }

    this.drawGridAndCompass();
    this.redrawVector();
  }

  private drawGridAndCompass(): void {
    const g = this.gridGfx;
    g.clear();

    // Outer compass ring
    g.lineStyle(1.5, 0x00f5ff, 0.24);
    g.strokeCircle(this.centerX, this.centerY, this.compassRadiusPx);
    g.lineStyle(1, 0x4ea8ff, 0.14);
    g.strokeCircle(this.centerX, this.centerY, this.compassRadiusPx * 0.68);

    // Compass tick marks every 15 degrees
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const inner = deg % 45 === 0 ? this.compassRadiusPx - 9 : this.compassRadiusPx - 4;
      const outer = this.compassRadiusPx + 3;
      g.lineStyle(deg % 45 === 0 ? 1.5 : 1, 0x00f5ff, deg % 45 === 0 ? 0.35 : 0.16);
      g.beginPath();
      g.moveTo(this.centerX + Math.cos(rad) * inner, this.centerY + Math.sin(rad) * inner);
      g.lineTo(this.centerX + Math.cos(rad) * outer, this.centerY + Math.sin(rad) * outer);
      g.strokePath();
    }

    // Subtle detector array interconnect lines
    const left = this.centerX - this.gridWidthPx * 0.5;
    const top = this.centerY - this.gridHeightPx * 0.5;
    const cellW = this.gridWidthPx / (GRID_COLS - 1);
    const cellH = this.gridHeightPx / (GRID_ROWS - 1);

    g.lineStyle(1, 0x3b82f6, 0.16);
    for (let c = 0; c < GRID_COLS; c++) {
      const x = left + c * cellW;
      g.beginPath();
      g.moveTo(x, top);
      g.lineTo(x, top + this.gridHeightPx);
      g.strokePath();
    }
    for (let r = 0; r < GRID_ROWS; r++) {
      const y = top + r * cellH;
      g.beginPath();
      g.moveTo(left, y);
      g.lineTo(left + this.gridWidthPx, y);
      g.strokePath();
    }
  }

  // ---------- PUBLIC FLOW CONTROL ----------

  public startNewRun(tutorialEnabled: boolean): void {
    gameAudio.unlockAndStartBgm();
    this.tutorialEnabled = tutorialEnabled;
    this.screenMode = 'playing';
    this.shiftNum = 1;
    this.eventInShift = 1;
    this.score = 0;
    this.streak = 0;
    this.shiftReports = [];
    this.allRunReports = [];
    this.hud.showGameplayHud();

    this.loadCurrentEvent();

    if (this.tutorialEnabled) {
      this.hud.showTutorial();
    }
  }

  public setModalOpen(open: boolean): void {
    this.modalOpen = open;
    if (open) {
      this.isDraggingVector = false;
    }
  }

  public replayCurrentFlash(): void {
    if (this.screenMode !== 'playing' || !this.currentEvent || this.traceAnimating) return;
    this.triggerCascadeVisuals(this.currentEvent);
  }

  public setEnergyLog(logVal: number): void {
    const prev = this.energyLog;
    this.energyLog = Math.max(18.0, Math.min(20.5, Math.round(logVal * 10) / 10));
    if (Math.abs(this.energyLog - prev) >= 0.19 && this.screenMode === 'playing') {
      const rate = 0.8 + ((this.energyLog - 18.0) / 2.5) * 0.75;
      gameAudio.playSfx('energy_spike', { volume: 0.35, rate });
    }
  }

  public selectGalaxyById(sourceId: string): void {
    const found = GALAXY_SOURCES.find((g) => g.id === sourceId);
    if (found) {
      this.selectGalaxySource(found);
    }
  }

  public loadCurrentEvent(): void {
    const ev = generateShowerEvent(this.shiftNum, this.eventInShift, Math.floor(Math.random() * 6));
    this.currentEvent = ev;
    this.aimAngleRad = null;
    this.selectedSource = null;
    this.traceAnimating = false;
    this.energyLog = 19.0;
    this.hud.setEnergyValue(this.energyLog, false);

    this.hud.updateHudMetrics(
      this.shiftNum,
      this.eventInShift,
      ev.eventsInShift,
      this.score,
      this.streak
    );
    this.hud.updateAimStatus(null, null);
    this.refreshStationVisuals();
    this.triggerCascadeVisuals(ev);

    // Trigger shift concept intro on first event of shifts with new mechanics
    const shiftCfg = SHIFTS[Math.min(this.shiftNum - 1, SHIFTS.length - 1)];
    if (this.eventInShift === 1 && shiftCfg.introConcept) {
      this.hud.showConceptPopup(shiftCfg.introConcept);
    }
  }

  public advanceAfterReport(): void {
    if (!this.currentEvent) return;
    if (this.eventInShift < this.currentEvent.eventsInShift) {
      this.eventInShift++;
      this.loadCurrentEvent();
    } else {
      // Shift complete!
      const isCampaignComplete = this.shiftNum >= SHIFTS.length;
      if (isCampaignComplete) {
        this.screenMode = 'gameover';
      }
      this.onProfileChanged?.(this.score, 0, this.shiftNum, true);
      this.hud.showShiftSummary(
        this.shiftNum,
        isCampaignComplete ? this.allRunReports : this.shiftReports,
        this.score,
        isCampaignComplete
      );
    }
  }

  public startNextShift(): void {
    this.shiftNum = Math.min(SHIFTS.length, this.shiftNum + 1);
    this.eventInShift = 1;
    this.shiftReports = [];
    this.screenMode = 'playing';
    this.loadCurrentEvent();
  }

  // ---------- STATION & VECTOR INTERACTION ----------

  private handleStationClick(stationIndex: number): boolean {
    if (!this.currentEvent) return false;
    const st = this.currentEvent.stations[stationIndex];
    if (!st) return false;

    if (st.kind === 'noise' && !st.filtered) {
      st.filtered = true;
      gameAudio.playSfx('filter', { volume: 0.75 });
      navigator.vibrate?.(15);
      this.playStationBurst(stationIndex, 0xff4fd8);
      this.refreshStationVisuals();
      return true;
    }

    if (st.kind === 'drift' && !st.calibrated) {
      st.calibrated = true;
      gameAudio.playSfx('calibrate', { volume: 0.8 });
      navigator.vibrate?.(18);
      this.playStationBurst(stationIndex, 0x3dff9e);
      this.refreshStationVisuals();
      return true;
    }

    if (st.kind === 'signal' || (st.kind === 'drift' && st.calibrated)) {
      gameAudio.playSfx('chime', {
        volume: 0.55,
        rate: Math.max(0.75, 1.3 - st.timingNs / 900)
      });
    }
    return false;
  }

  private autoHandleNextFlaggedStation(): void {
    if (this.screenMode !== 'playing' || this.modalOpen || !this.currentEvent) return;
    const flagged = this.currentEvent.stations.find(
      (s) => (s.kind === 'noise' && !s.filtered) || (s.kind === 'drift' && !s.calibrated)
    );
    if (flagged) {
      this.handleStationClick(flagged.index);
    }
  }

  private handlePrimaryKeyAction(): void {
    if (this.screenMode === 'title') {
      this.startNewRun(true);
      return;
    }
    if (this.modalOpen) {
      this.hud.dismissActiveModal();
      return;
    }
    if (this.screenMode === 'playing' && this.aimAngleRad !== null && !this.traceAnimating) {
      this.submitReconstruction();
    }
  }

  private startVectorDrag(px: number, py: number): void {
    this.isDraggingVector = true;
    this.updateVectorFromPointer(px, py);
  }

  private updateVectorFromPointer(px: number, py: number): void {
    const corePos = this.getShowerCoreWorldPos();
    const dx = px - corePos.x;
    const dy = py - corePos.y;
    if (Math.hypot(dx, dy) < 12) return;

    this.aimAngleRad = Math.atan2(dy, dx);
    const nearest = findNearestGalaxy(this.aimAngleRad);
    if (!this.selectedSource || this.selectedSource.id !== nearest.id) {
      this.selectedSource = nearest;
      gameAudio.playSfx('chime', { volume: 0.4, rate: 1.15 });
    }
    const deg = Math.round(((this.aimAngleRad * 180) / Math.PI + 360) % 360);
    this.hud.updateAimStatus(nearest.name, deg);
    this.redrawVector();
  }

  private selectGalaxySource(source: GalaxySource): void {
    this.aimAngleRad = source.angleRad;
    this.selectedSource = source;
    gameAudio.playSfx('chime', { volume: 0.6, rate: 1.2 });
    const deg = Math.round(((source.angleRad * 180) / Math.PI + 360) % 360);
    this.hud.updateAimStatus(source.name, deg);
    this.redrawVector();
  }

  public submitReconstruction(): void {
    if (!this.currentEvent || this.aimAngleRad === null || this.traceAnimating) return;

    const ev = this.currentEvent;
    const guessedSource = this.selectedSource ?? findNearestGalaxy(this.aimAngleRad);
    const sourceMatched = guessedSource.id === ev.source.id;
    const errDeg = angleDiffDeg(this.aimAngleRad, ev.trueSourceAngleRad);

    const energyDiff = Math.abs(this.energyLog - ev.trueEnergyLog);
    const energyAccuracyPct = Math.max(0, Math.round((1 - energyDiff / 1.5) * 100));

    const noiseCleared = ev.stations.filter((s) => s.kind === 'noise' && s.filtered).length;
    const driftCalibrated = ev.stations.filter((s) => s.kind === 'drift' && s.calibrated).length;

    let points = 0;
    points += sourceMatched ? 220 : Math.max(30, 140 - errDeg * 2);
    points += Math.round(energyAccuracyPct * 1.8);
    points += noiseCleared * 35 + driftCalibrated * 45;
    if (ev.isOmgEvent && sourceMatched) points += 200;

    if (sourceMatched && energyAccuracyPct >= 70) {
      this.streak++;
      points += Math.min(150, (this.streak - 1) * 30);
      gameAudio.playSfx('success', { volume: 0.85 });
      navigator.vibrate?.(25);
    } else {
      this.streak = 0;
      gameAudio.playSfx(sourceMatched ? 'chime' : 'error', { volume: 0.75 });
    }

    this.score += points;
    this.hud.updateHudMetrics(
      this.shiftNum,
      this.eventInShift,
      ev.eventsInShift,
      this.score,
      this.streak
    );
    this.onProfileChanged?.(this.score, sourceMatched ? 1 : 0, 0, true);

    const report: EventReport = {
      eventId: ev.id,
      sourceName: ev.source.name,
      selectedSourceName: guessedSource.name,
      sourceMatched,
      angleErrorDeg: errDeg,
      energyAccuracyPct,
      trueEnergyLog: ev.trueEnergyLog,
      guessedEnergyLog: this.energyLog,
      noiseCleared,
      noiseTotal: ev.noiseCount,
      driftCalibrated,
      driftTotal: ev.driftCount,
      pointsEarned: points,
      fact: ev.source.fact,
      isOmgEvent: ev.isOmgEvent
    };

    this.shiftReports.push(report);
    this.allRunReports.push(report);

    // Launch neon trace pulse toward target galaxy, then show report modal
    this.traceAnimating = true;
    this.traceAnimProgress = 0;
    this.traceAnimTargetAngle = ev.trueSourceAngleRad;
    gameAudio.playSfx('energy_spike', { volume: 0.7, rate: 1.15 });

    const isLastInShift = this.eventInShift >= ev.eventsInShift;
    this.time.delayedCall(760, () => {
      this.traceAnimating = false;
      this.hud.showEventReport(report, isLastInShift);
    });
  }

  // ---------- VISUAL RENDERING ----------

  private getShowerCoreWorldPos(): { x: number; y: number } {
    if (!this.currentEvent) return { x: this.centerX, y: this.centerY };
    return {
      x: this.centerX + this.currentEvent.coreNx * (this.gridWidthPx * 0.5),
      y: this.centerY + this.currentEvent.coreNy * (this.gridHeightPx * 0.5)
    };
  }

  private refreshStationVisuals(): void {
    const ev = this.currentEvent;
    if (!ev) return;

    let remainingNoise = 0;
    let remainingDrift = 0;

    for (let i = 0; i < this.stationVisuals.length; i++) {
      const sv = this.stationVisuals[i];
      const st = ev.stations[i];
      if (!st) continue;

      if (st.kind === 'idle' || (st.kind === 'noise' && st.filtered)) {
        sv.sprite.setFrame(0);
        sv.sprite.setAlpha(0.75);
        sv.sprite.clearTint();
        sv.ring.setStrokeStyle(2, 0x00f5ff, 0.0);
        sv.label.setVisible(false);
      } else if (st.kind === 'noise' && !st.filtered) {
        remainingNoise++;
        sv.sprite.setFrame(1);
        sv.sprite.setAlpha(1);
        sv.sprite.setTint(0xff4fd8);
        sv.ring.setStrokeStyle(3, 0xff4fd8, 0.9);
        sv.label.setText(`NOISE ${st.timingNs}ns`);
        sv.label.setColor('#ff8ae6');
        sv.label.setVisible(true);
      } else if (st.kind === 'drift' && !st.calibrated) {
        remainingDrift++;
        sv.sprite.setFrame(2);
        sv.sprite.setAlpha(1);
        sv.sprite.clearTint();
        sv.ring.setStrokeStyle(3, 0xffb02e, 0.95);
        const badNs = st.timingNs + st.driftOffsetNs;
        sv.label.setText(`DRIFT ${badNs >= 0 ? '+' : ''}${badNs}ns`);
        sv.label.setColor('#ffd17a');
        sv.label.setVisible(true);
      } else {
        // Active signal (or calibrated drift)
        sv.sprite.setFrame(1);
        sv.sprite.setAlpha(1);
        sv.sprite.clearTint();
        const isFirst = st.timingNs <= 25;
        const ringColor = isFirst ? 0xffffff : st.timingNs < 180 ? 0x00f5ff : 0x3b82f6;
        sv.ring.setStrokeStyle(isFirst ? 3.5 : 2.5, ringColor, 0.95);
        sv.label.setText(isFirst ? '0 ns ★' : `+${st.timingNs} ns`);
        sv.label.setColor(isFirst ? '#ffef99' : '#7ffaff');
        sv.label.setVisible(true);
      }
    }

    this.hud.updateEventClues(ev, remainingNoise, remainingDrift);
  }

  private playStationBurst(stationIndex: number, color: number): void {
    const sv = this.stationVisuals[stationIndex];
    if (!sv) return;
    const burst = this.add.circle(sv.sprite.x, sv.sprite.y, 12, color, 0.35);
    burst.setStrokeStyle(3, color, 0.95);
    burst.setBlendMode(Phaser.BlendModes.ADD);
    burst.setDepth(15);
    this.tweens.add({
      targets: burst,
      radius: 44,
      alpha: 0,
      duration: 320,
      ease: 'Quad.easeOut',
      onComplete: () => burst.destroy()
    });
  }

  private triggerCascadeVisuals(ev: ShowerEvent): void {
    const core = this.getShowerCoreWorldPos();
    this.cascadeBranches = [];
    this.cascadeClock = 0;

    // Point fluorescence dome toward the shower core
    const domeAngle = Math.atan2(core.y - this.domeSprite.y, core.x - this.domeSprite.x);
    this.domeSprite.setRotation(domeAngle + Math.PI * 0.5);

    // Build dramatic neon-cyan branching cascade from incoming sky edge to hit stations
    const entryDist = this.compassRadiusPx * 1.1;
    const startX = core.x + Math.cos(ev.trueSourceAngleRad) * entryDist;
    const startY = core.y + Math.sin(ev.trueSourceAngleRad) * entryDist;

    const midX = (startX + core.x) * 0.5 + (Math.random() - 0.5) * 28;
    const midY = (startY + core.y) * 0.5 + (Math.random() - 0.5) * 28;

    this.cascadeBranches.push({
      x1: startX,
      y1: startY,
      x2: midX,
      y2: midY,
      width: ev.isOmgEvent ? 5 : 3.5,
      alpha: 0.95,
      delay: 0
    });
    this.cascadeBranches.push({
      x1: midX,
      y1: midY,
      x2: core.x,
      y2: core.y,
      width: ev.isOmgEvent ? 4.5 : 3,
      alpha: 0.9,
      delay: 0.06
    });

    // Branch out from core to every triggered signal station
    for (const st of ev.stations) {
      if (st.kind === 'signal' || st.kind === 'drift') {
        const sv = this.stationVisuals[st.index];
        if (!sv) continue;
        const jx = (core.x + sv.sprite.x) * 0.5 + (Math.random() - 0.5) * 22;
        const jy = (core.y + sv.sprite.y) * 0.5 + (Math.random() - 0.5) * 22;
        const d = 0.08 + (st.timingNs / 800) * 0.28;
        this.cascadeBranches.push({
          x1: core.x,
          y1: core.y,
          x2: jx,
          y2: jy,
          width: 2.2,
          alpha: 0.78,
          delay: d
        });
        this.cascadeBranches.push({
          x1: jx,
          y1: jy,
          x2: sv.sprite.x,
          y2: sv.sprite.y,
          width: 1.6,
          alpha: 0.68,
          delay: d + 0.04
        });
      }
    }

    // Cherenkov blue flash shockwave
    this.cherenkovFlashRing.setPosition(core.x, core.y);
    this.cherenkovFlashRing.setRadius(16);
    this.cherenkovFlashRing.setFillStyle(0x00f5ff, ev.isOmgEvent ? 0.34 : 0.22);
    this.cherenkovFlashRing.setStrokeStyle(ev.isOmgEvent ? 5 : 3, 0x7ffaff, 0.95);
    this.cherenkovFlashRing.setAlpha(1);
    this.tweens.killTweensOf(this.cherenkovFlashRing);
    this.tweens.add({
      targets: this.cherenkovFlashRing,
      radius: this.compassRadiusPx * (ev.isOmgEvent ? 1.15 : 0.85),
      alpha: 0,
      duration: ev.isOmgEvent ? 950 : 680,
      ease: 'Cubic.easeOut'
    });

    if (this.screenMode === 'playing') {
      gameAudio.playSfx('cascade', { volume: ev.isOmgEvent ? 0.9 : 0.68 });
    }
  }

  private spawnDemoCascade(): void {
    const demoEv = generateShowerEvent(4, 2, Math.floor(Math.random() * 6));
    this.currentEvent = demoEv;
    this.triggerCascadeVisuals(demoEv);
    for (let i = 0; i < this.stationVisuals.length; i++) {
      const sv = this.stationVisuals[i];
      const st = demoEv.stations[i];
      sv.label.setVisible(false);
      if (st && st.kind === 'signal') {
        sv.sprite.setFrame(1);
        sv.sprite.clearTint();
        sv.ring.setStrokeStyle(2, 0x00f5ff, 0.55);
      } else {
        sv.sprite.setFrame(0);
        sv.sprite.clearTint();
        sv.ring.setStrokeStyle(2, 0x00f5ff, 0);
      }
    }
  }

  private redrawVector(): void {
    const g = this.vectorGfx;
    g.clear();

    // Update galaxy halo highlights
    for (const gv of this.galaxyVisuals) {
      const isSelected = this.selectedSource?.id === gv.source.id;
      gv.halo.setFillStyle(gv.source.colorNum, isSelected ? 0.38 : 0.12);
      gv.halo.setStrokeStyle(isSelected ? 3.5 : 1.5, gv.source.colorNum, isSelected ? 1 : 0.45);
      gv.label.setColor(isSelected ? '#00f5ff' : '#dbeafe');
    }

    if (this.screenMode !== 'playing' || this.aimAngleRad === null) return;

    const core = this.getShowerCoreWorldPos();
    const len = this.compassRadiusPx + 10;
    const tipX = core.x + Math.cos(this.aimAngleRad) * len;
    const tipY = core.y + Math.sin(this.aimAngleRad) * len;
    const backX = core.x - Math.cos(this.aimAngleRad) * (this.compassRadiusPx * 0.42);
    const backY = core.y - Math.sin(this.aimAngleRad) * (this.compassRadiusPx * 0.42);

    // Subtle tail line through shower
    g.lineStyle(2, 0x00f5ff, 0.32);
    g.beginPath();
    g.moveTo(backX, backY);
    g.lineTo(core.x, core.y);
    g.strokePath();

    // Bright aiming ray pointing back to source galaxy
    g.lineStyle(3.5, 0x00f5ff, 0.92);
    g.beginPath();
    g.moveTo(core.x, core.y);
    g.lineTo(tipX, tipY);
    g.strokePath();

    // Arrowhead at tip
    const headLen = 14;
    const a1 = this.aimAngleRad + Math.PI * 0.82;
    const a2 = this.aimAngleRad - Math.PI * 0.82;
    g.fillStyle(0x00f5ff, 1);
    g.fillTriangle(
      tipX,
      tipY,
      tipX + Math.cos(a1) * headLen,
      tipY + Math.sin(a1) * headLen,
      tipX + Math.cos(a2) * headLen,
      tipY + Math.sin(a2) * headLen
    );

    // Core pivot ring
    g.lineStyle(2.5, 0xffffff, 0.9);
    g.strokeCircle(core.x, core.y, 8);
  }

  // ---------- FRAME UPDATE ----------

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.pulseClock += dt;
    this.cascadeClock += dt;

    // Gentle rotation on active galaxy icons
    for (const gv of this.galaxyVisuals) {
      gv.sprite.rotation += dt * 0.22;
    }

    // Ambient live air-showers on Title Screen
    if (this.screenMode === 'title') {
      this.ambientDemoTimer -= dt;
      if (this.ambientDemoTimer <= 0) {
        this.ambientDemoTimer = 2.8;
        this.spawnDemoCascade();
      }
    }

    // Pulse flagged noise & drift stations
    if (this.screenMode === 'playing' && this.currentEvent) {
      const pulse = 0.88 + Math.sin(this.pulseClock * 7.5) * 0.14;
      for (const st of this.currentEvent.stations) {
        const sv = this.stationVisuals[st.index];
        if (!sv) continue;
        if ((st.kind === 'noise' && !st.filtered) || (st.kind === 'drift' && !st.calibrated)) {
          sv.ring.setScale(pulse);
        } else if (st.kind === 'signal' && st.timingNs <= 25) {
          sv.ring.setScale(0.95 + Math.sin(this.pulseClock * 5) * 0.08);
        } else {
          sv.ring.setScale(1);
        }
      }
    }

    // Render branching neon-cyan cascade decay + trace pulse
    this.renderCascadeAndTrace(dt);

    // Keyboard & Hardware Gamepad continuous controls
    if (this.screenMode === 'playing' && !this.modalOpen && !this.traceAnimating) {
      this.handleContinuousInputs(dt);
    }
  }

  private renderCascadeAndTrace(dt: number): void {
    const g = this.cascadeGfx;
    g.clear();

    // Branching neon-cyan shower (bright on arrival, settles into subtle faint glow)
    const decay = this.screenMode === 'title'
      ? Math.max(0, 1 - this.cascadeClock / 2.2)
      : Math.max(0.16, 1 - this.cascadeClock / 1.8);

    if (decay > 0.01) {
      for (const b of this.cascadeBranches) {
        if (this.cascadeClock < b.delay) continue;
        const segAlpha = b.alpha * decay;
        // Outer glow stroke
        g.lineStyle(b.width * 2.4, 0x00d9ff, segAlpha * 0.26);
        g.beginPath();
        g.moveTo(b.x1, b.y1);
        g.lineTo(b.x2, b.y2);
        g.strokePath();

        // Bright core stroke
        g.lineStyle(b.width, 0x99fbff, segAlpha);
        g.beginPath();
        g.moveTo(b.x1, b.y1);
        g.lineTo(b.x2, b.y2);
        g.strokePath();
      }
    }

    // Reconstructed trace beam surging to the true galaxy jet
    if (this.traceAnimating) {
      this.traceAnimProgress = Math.min(1, this.traceAnimProgress + dt * 1.55);
      const core = this.getShowerCoreWorldPos();
      const totalLen = this.compassRadiusPx + 24;
      const curLen = totalLen * this.traceAnimProgress;
      const ex = core.x + Math.cos(this.traceAnimTargetAngle) * curLen;
      const ey = core.y + Math.sin(this.traceAnimTargetAngle) * curLen;

      g.lineStyle(9, 0x00f5ff, 0.35);
      g.beginPath();
      g.moveTo(core.x, core.y);
      g.lineTo(ex, ey);
      g.strokePath();

      g.lineStyle(3.5, 0xffffff, 0.98);
      g.beginPath();
      g.moveTo(core.x, core.y);
      g.lineTo(ex, ey);
      g.strokePath();

      g.fillStyle(0xffcf33, 1);
      g.fillCircle(ex, ey, 7);
    }
  }

  private handleContinuousInputs(dt: number): void {
    let rotInput = 0;
    let energyInput = 0;

    if (this.cursors?.left.isDown || this.keys?.A.isDown) rotInput -= 1;
    if (this.cursors?.right.isDown || this.keys?.D.isDown) rotInput += 1;
    if (this.cursors?.up.isDown || this.keys?.W.isDown) energyInput += 1;
    if (this.cursors?.down.isDown || this.keys?.S.isDown) energyInput -= 1;

    // Hardware gamepad support via navigator.getGamepads()
    this.gamepadCooldown = Math.max(0, this.gamepadCooldown - dt);
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads?.[0];
    if (pad) {
      if (Math.abs(pad.axes[0]) > 0.25) rotInput += pad.axes[0];
      if (Math.abs(pad.axes[1]) > 0.25) energyInput -= pad.axes[1];
      if (pad.buttons[0]?.pressed && this.gamepadCooldown <= 0) {
        this.gamepadCooldown = 0.35;
        this.handlePrimaryKeyAction();
      }
      if (pad.buttons[2]?.pressed && this.gamepadCooldown <= 0) {
        this.gamepadCooldown = 0.3;
        this.autoHandleNextFlaggedStation();
      }
    }

    if (rotInput !== 0) {
      const base = this.aimAngleRad ?? -Math.PI * 0.5;
      this.aimAngleRad = normalizeAngle(base + rotInput * dt * 2.1);
      const nearest = findNearestGalaxy(this.aimAngleRad);
      this.selectedSource = nearest;
      const deg = Math.round(((this.aimAngleRad * 180) / Math.PI + 360) % 360);
      this.hud.updateAimStatus(nearest.name, deg);
      this.redrawVector();
    }

    if (energyInput !== 0) {
      const next = Math.max(18.0, Math.min(20.5, this.energyLog + energyInput * dt * 1.1));
      if (Math.abs(next - this.energyLog) >= 0.05) {
        this.energyLog = next;
        this.hud.setEnergyValue(next, false);
      }
    }
  }

  // ---------- DEBUG / PLAYTEST SNAPSHOT ----------

  public getStateSnapshot() {
    const ev = this.currentEvent;
    const remainingNoise = ev
      ? ev.stations.filter((s) => s.kind === 'noise' && !s.filtered).length
      : 0;
    const remainingDrift = ev
      ? ev.stations.filter((s) => s.kind === 'drift' && !s.calibrated).length
      : 0;

    return {
      screen: this.screenMode,
      score: this.score,
      lives: 1,
      shift: this.shiftNum,
      eventIndex: this.eventInShift,
      streak: this.streak,
      aimAngleRad: this.aimAngleRad,
      selectedSourceId: this.selectedSource?.id ?? null,
      energyLog: this.energyLog,
      remainingNoise,
      remainingDrift,
      modalOpen: this.modalOpen,
      player: {
        shift: this.shiftNum,
        score: this.score,
        streak: this.streak
      }
    };
  }
}
