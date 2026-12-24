import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import {
  BASE_CELL_PX,
  createInitialGalaxies,
  DEFAULT_HUBBLE,
  EXTRA_SANDBOX_NAMES,
  EXTRA_SPRITE_POOL,
  MAX_SCALE,
  MIN_SCALE,
  MPC_TO_MLY,
  UNIT_TO_MPC,
} from './data';
import type {
  GalaxyNode,
  GameSnapshot,
  MeasurementRecord,
  ScreenState,
  ToolMode,
} from './types';

interface GalaxyVisual {
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  halo: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  subLabel: Phaser.GameObjects.Text;
  hitZone: Phaser.GameObjects.Zone;
}

interface ActiveLaserBeam {
  fromId: string;
  toId: string;
  distanceMly: number;
  speedKmS: number;
  timer: number;
}

export class CosmicScene extends Phaser.Scene {
  public readonly bus: EventEmitter;

  // Simulation State
  private screenState: ScreenState = 'title';
  private galaxies: GalaxyNode[] = createInitialGalaxies();
  private observerSeatId = 'aurora';
  private scaleFactor = 1.0;
  private hubbleRate = DEFAULT_HUBBLE;
  private isExpanding = false;
  private expandDir = 1;
  private showArrows = true;
  private toolMode: ToolMode = 'seat';
  private rulerFirstId: string | null = null;
  private measurements: MeasurementRecord[] = [];
  private nextMeasureId = 1;
  private masterUnlocked = false;
  private sandboxActive = false;
  private tutorialStep = 0;

  // Smooth camera focus in comoving coordinates (u, v)
  private focusU = 0;
  private focusV = 0;
  private targetFocusU = 0;
  private targetFocusV = 0;
  private elapsedSec = 0;
  private lastTickScale = 1.0;

  // Visual objects
  private bgImage!: Phaser.GameObjects.TileSprite;
  private gridGraphics!: Phaser.GameObjects.Graphics;
  private overlayGraphics!: Phaser.GameObjects.Graphics;
  private galaxyVisuals = new Map<string, GalaxyVisual>();
  private laserMidLabel!: Phaser.GameObjects.Text;
  private activeLaser: ActiveLaserBeam | null = null;

  // Responsive viewport center (offsets slightly on desktop so right Hubble panel doesn't crowd center)
  private viewW = 1280;
  private viewH = 720;
  private centerX = 640;
  private centerY = 360;
  private zoomScale = 1.0;

  // Starfield ambient points
  private ambientStars: Array<{ x: number; y: number; r: number; phase: number; alpha: number }> = [];

  constructor(bus: EventEmitter) {
    super({ key: 'CosmicScene' });
    this.bus = bus;
  }

  preload(): void {
    this.load.image('deep_space_bg', 'assets/backgrounds/deep_space_bg.png');
    this.load.image('galaxy_aurora', 'assets/sprites/galaxy_aurora.png');
    this.load.image('galaxy_amber', 'assets/sprites/galaxy_amber.png');
    this.load.image('galaxy_rose', 'assets/sprites/galaxy_rose.png');
    this.load.image('galaxy_emerald', 'assets/sprites/galaxy_emerald.png');
    this.load.image('galaxy_violet', 'assets/sprites/galaxy_violet.png');
  }

  create(): void {
    this.galaxyVisuals.clear();
    this.activeLaser = null;
    this.ambientStars = [];

    for (let i = 0; i < 65; i++) {
      this.ambientStars.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.8 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.25 + Math.random() * 0.55,
      });
    }

    this.bgImage = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, 'deep_space_bg').setOrigin(0, 0);
    this.bgImage.setDepth(0);

    this.gridGraphics = this.add.graphics().setDepth(2);
    this.overlayGraphics = this.add.graphics().setDepth(12);

    this.laserMidLabel = this.add
      .text(0, 0, '', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '12px',
        color: '#ffffff',
        backgroundColor: 'rgba(9, 17, 38, 0.92)',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(20)
      .setVisible(false);

    // Rebuild galaxy visuals
    for (const g of this.galaxies) {
      this.createGalaxyVisual(g);
    }

    // Background click handler for Sandbox "+ Add Galaxy"
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
      if (this.screenState === 'title') return;
      if (currentlyOver.length > 0) return;
      if (this.toolMode === 'add_galaxy' && this.sandboxActive) {
        this.addSandboxGalaxyAtScreen(pointer.x, pointer.y);
      }
    });

    this.updateLayout(this.scale.width, this.scale.height);
    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.updateLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);

    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
    });

    this.emitSnapshot();
    this.bus.emit('scene:ready');
  }

  private updateLayout(width: number, height: number): void {
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(320, height);
    if (this.bgImage) {
      this.bgImage.setSize(this.viewW, this.viewH);
    }

    // Shift visual center slightly left on wide screens where Hubble panel sits on the right
    const hasRightPanel = this.viewW > 720 && this.screenState !== 'title';
    const rightPanelOffset = hasRightPanel ? (this.viewW > 960 ? 130 : 100) : 0;
    this.centerX = (this.viewW - rightPanelOffset) * 0.5;
    this.centerY = this.viewH * 0.49;

    // Fit 5 galaxies nicely on both desktop and portrait phones
    const minDim = Math.min(this.viewW - rightPanelOffset, this.viewH);
    this.zoomScale = Phaser.Math.Clamp(minDim / 640, 0.54, 1.15);
  }

  private createGalaxyVisual(g: GalaxyNode): void {
    const container = this.add.container(this.centerX, this.centerY).setDepth(8);

    const halo = this.add.circle(0, 0, 44, g.colorInt, 0.16);
    halo.setStrokeStyle(2.2, g.colorInt, 0.78);

    const sprite = this.add.image(0, 0, g.spriteKey);
    sprite.setDisplaySize(76, 76);

    const label = this.add
      .text(0, 44, g.name, {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#eef5ff',
        backgroundColor: 'rgba(8, 14, 32, 0.82)',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5, 0);

    const subLabel = this.add
      .text(0, -48, '', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#5ce1ff',
        backgroundColor: 'rgba(8, 14, 32, 0.88)',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setVisible(false);

    const hitZone = this.add.zone(0, 0, 92, 92).setInteractive({ useHandCursor: true });
    hitZone.on('pointerdown', () => {
      this.handleGalaxyClick(g.id);
    });
    hitZone.on('pointerover', () => {
      sprite.setScale(sprite.scaleX * 1.08);
    });
    hitZone.on('pointerout', () => {
      sprite.setDisplaySize(76, 76);
    });

    container.add([halo, sprite, label, subLabel, hitZone]);
    this.galaxyVisuals.set(g.id, { container, sprite, halo, label, subLabel, hitZone });
  }

  private galaxyToScreen(u: number, v: number): { x: number; y: number } {
    const cellPx = BASE_CELL_PX * this.scaleFactor * this.zoomScale;
    return {
      x: this.centerX + (u - this.focusU) * cellPx,
      y: this.centerY + (v - this.focusV) * cellPx,
    };
  }

  private screenToComoving(sx: number, sy: number): { u: number; v: number } {
    const cellPx = BASE_CELL_PX * this.scaleFactor * this.zoomScale;
    return {
      u: this.focusU + (sx - this.centerX) / cellPx,
      v: this.focusV + (sy - this.centerY) / cellPx,
    };
  }

  private handleGalaxyClick(galaxyId: string): void {
    if (this.screenState === 'title') return;

    if (this.toolMode === 'ruler') {
      if (!this.rulerFirstId) {
        this.rulerFirstId = galaxyId;
        this.bus.emit('sfx:click');
        this.emitSnapshot();
        return;
      }
      if (this.rulerFirstId === galaxyId) {
        // Deselect if same galaxy tapped twice
        this.rulerFirstId = null;
        this.bus.emit('sfx:click');
        this.emitSnapshot();
        return;
      }
      this.measurePair(this.rulerFirstId, galaxyId);
      this.rulerFirstId = null;
      return;
    }

    // Default: shift Observer Seat
    this.selectSeat(galaxyId);
  }

  public startMission(openSandbox = false): void {
    this.screenState = openSandbox ? 'sandbox' : 'playing';
    this.sandboxActive = openSandbox || this.masterUnlocked;
    this.isExpanding = false;
    this.scaleFactor = 1.0;
    this.updateLayout(this.scale.width, this.scale.height);
    this.emitSnapshot();
  }

  public resetMission(): void {
    this.galaxies = createInitialGalaxies();
    this.rebuildAllGalaxyVisuals();
    this.observerSeatId = 'aurora';
    this.focusU = 0;
    this.focusV = 0;
    this.targetFocusU = 0;
    this.targetFocusV = 0;
    this.scaleFactor = 1.0;
    this.hubbleRate = DEFAULT_HUBBLE;
    this.isExpanding = false;
    this.toolMode = 'seat';
    this.rulerFirstId = null;
    this.measurements = [];
    this.activeLaser = null;
    this.tutorialStep = 0;
    this.screenState = 'playing';
    this.updateLayout(this.scale.width, this.scale.height);
    this.emitSnapshot();
  }

  public resetSandboxGrid(): void {
    this.galaxies = createInitialGalaxies();
    for (const g of this.galaxies) {
      g.visited = true;
    }
    this.rebuildAllGalaxyVisuals();
    this.observerSeatId = 'aurora';
    this.targetFocusU = 0;
    this.targetFocusV = 0;
    this.scaleFactor = 1.0;
    this.hubbleRate = DEFAULT_HUBBLE;
    this.rulerFirstId = null;
    this.activeLaser = null;
    this.measurements = [];
    this.emitSnapshot();
  }

  private rebuildAllGalaxyVisuals(): void {
    for (const vis of this.galaxyVisuals.values()) {
      vis.container.destroy();
    }
    this.galaxyVisuals.clear();
    for (const g of this.galaxies) {
      this.createGalaxyVisual(g);
    }
  }

  public selectSeat(galaxyId: string): void {
    const target = this.galaxies.find((g) => g.id === galaxyId);
    if (!target) return;

    const changed = this.observerSeatId !== galaxyId;
    this.observerSeatId = galaxyId;
    target.visited = true;
    this.targetFocusU = target.u;
    this.targetFocusV = target.v;

    if (changed) {
      this.bus.emit('sfx:seatShift');
      if (this.tutorialStep === 1) {
        this.tutorialStep = 2;
        this.bus.emit('tutorial:advance', 2);
      }
    } else {
      this.bus.emit('sfx:click');
    }

    this.checkMasterUnlock();
    this.emitSnapshot();
  }

  public setToolMode(mode: ToolMode): void {
    this.toolMode = mode;
    if (mode !== 'ruler') {
      this.rulerFirstId = null;
    }
    this.emitSnapshot();
  }

  public toggleArrows(): void {
    this.showArrows = !this.showArrows;
    this.emitSnapshot();
  }

  public setExpanding(expanding: boolean): void {
    this.isExpanding = expanding;
    if (expanding && this.tutorialStep === 0) {
      this.tutorialStep = 1;
      this.bus.emit('tutorial:advance', 1);
    }
    this.emitSnapshot();
  }

  public stepExpansion(): void {
    this.isExpanding = false;
    let next = this.scaleFactor + 0.25;
    if (next > MAX_SCALE) next = MIN_SCALE + 0.2;
    this.setScaleFactor(next, true);
  }

  public setScaleFactor(val: number, fromUser = false): void {
    const clamped = Phaser.Math.Clamp(val, MIN_SCALE, MAX_SCALE);
    this.scaleFactor = clamped;

    if (fromUser && Math.abs(clamped - this.lastTickScale) >= 0.08) {
      this.lastTickScale = clamped;
      this.bus.emit('sfx:expandTick');
    }

    if (fromUser && this.tutorialStep === 0 && Math.abs(clamped - 1.0) >= 0.14) {
      this.tutorialStep = 1;
      this.bus.emit('tutorial:advance', 1);
    }

    // Update active laser beam readout dynamically as space stretches
    if (this.activeLaser) {
      const gA = this.galaxies.find((g) => g.id === this.activeLaser!.fromId);
      const gB = this.galaxies.find((g) => g.id === this.activeLaser!.toId);
      if (gA && gB) {
        const dComoving = Math.hypot(gB.u - gA.u, gB.v - gA.v);
        const dMpc = dComoving * this.scaleFactor * UNIT_TO_MPC;
        this.activeLaser.distanceMly = dMpc * MPC_TO_MLY;
        this.activeLaser.speedKmS = this.hubbleRate * dMpc;
      }
    }

    this.emitSnapshot();
  }

  public setHubbleRate(h: number): void {
    this.hubbleRate = Phaser.Math.Clamp(h, 30, 120);
    if (this.activeLaser) {
      const gA = this.galaxies.find((g) => g.id === this.activeLaser!.fromId);
      const gB = this.galaxies.find((g) => g.id === this.activeLaser!.toId);
      if (gA && gB) {
        const dComoving = Math.hypot(gB.u - gA.u, gB.v - gA.v);
        const dMpc = dComoving * this.scaleFactor * UNIT_TO_MPC;
        this.activeLaser.speedKmS = this.hubbleRate * dMpc;
      }
    }
    this.emitSnapshot();
  }

  public measurePair(idA: string, idB: string): void {
    if (idA === idB) return;
    const gA = this.galaxies.find((g) => g.id === idA);
    const gB = this.galaxies.find((g) => g.id === idB);
    const seat = this.galaxies.find((g) => g.id === this.observerSeatId) ?? this.galaxies[0];
    if (!gA || !gB) return;

    const dComoving = Math.hypot(gB.u - gA.u, gB.v - gA.v);
    const distanceMpc = dComoving * this.scaleFactor * UNIT_TO_MPC;
    const distanceMly = distanceMpc * MPC_TO_MLY;
    const speedKmS = this.hubbleRate * distanceMpc;

    const rec: MeasurementRecord = {
      id: this.nextMeasureId++,
      fromId: gA.id,
      fromName: gA.shortName,
      toId: gB.id,
      toName: gB.shortName,
      observerSeatId: seat.id,
      observerColorHex: seat.colorHex,
      scaleAtMeasure: this.scaleFactor,
      distanceMly,
      distanceMpc,
      speedKmS,
    };

    this.measurements.push(rec);
    if (this.measurements.length > 24) {
      this.measurements.shift();
    }

    this.activeLaser = {
      fromId: gA.id,
      toId: gB.id,
      distanceMly,
      speedKmS,
      timer: 5.5,
    };

    this.bus.emit('sfx:laserPing');

    if (this.tutorialStep === 2) {
      this.tutorialStep = 3;
      this.bus.emit('tutorial:advance', 3);
    }

    this.checkMasterUnlock();
    this.emitSnapshot();
  }

  private addSandboxGalaxyAtScreen(sx: number, sy: number): void {
    if (this.galaxies.length >= 12) return;
    const { u, v } = this.screenToComoving(sx, sy);
    const extraIdx = this.galaxies.length - 5;
    const style = EXTRA_SPRITE_POOL[extraIdx % EXTRA_SPRITE_POOL.length];
    const name = EXTRA_SANDBOX_NAMES[extraIdx % EXTRA_SANDBOX_NAMES.length] ?? `Nova-${this.galaxies.length + 1}`;
    const newGalaxy: GalaxyNode = {
      id: `custom_${Date.now()}_${extraIdx}`,
      name,
      shortName: name.split(' ')[0],
      spriteKey: style.spriteKey,
      colorHex: style.colorHex,
      colorInt: style.colorInt,
      u,
      v,
      isCore: false,
      visited: true,
      rotationSpeed: (extraIdx % 2 === 0 ? 1 : -1) * 0.12,
    };
    this.galaxies.push(newGalaxy);
    this.createGalaxyVisual(newGalaxy);
    this.bus.emit('sfx:cardChime');
    this.emitSnapshot();
  }

  private checkMasterUnlock(): void {
    if (this.masterUnlocked) return;
    const coreGalaxies = this.galaxies.filter((g) => g.isCore);
    const visitedCore = coreGalaxies.filter((g) => g.visited).length;
    if (visitedCore >= coreGalaxies.length && this.measurements.length >= 3) {
      this.masterUnlocked = true;
      this.sandboxActive = true;
      this.emitSnapshot();
      this.bus.emit('master:unlocked');
    }
  }

  public hydrateProgress(masterUnlocked: boolean, visitedCoreIds: string[]): void {
    this.masterUnlocked = masterUnlocked;
    this.sandboxActive = masterUnlocked;
    for (const g of this.galaxies) {
      if (visitedCoreIds.includes(g.id)) {
        g.visited = true;
      }
    }
    this.emitSnapshot();
  }

  public enterSandboxMode(): void {
    this.sandboxActive = true;
    this.screenState = 'sandbox';
    this.emitSnapshot();
  }

  public stepSimulation(dtSec: number): void {
    this.elapsedSec += dtSec;

    // Gentle living title-screen expansion animation
    if (this.screenState === 'title') {
      this.scaleFactor = 1.05 + Math.sin(this.elapsedSec * 0.45) * 0.35;
    } else if (this.isExpanding) {
      this.scaleFactor += this.expandDir * 0.24 * dtSec;
      if (this.scaleFactor >= MAX_SCALE) {
        this.scaleFactor = MAX_SCALE;
        this.expandDir = -1;
      } else if (this.scaleFactor <= MIN_SCALE + 0.1) {
        this.scaleFactor = MIN_SCALE + 0.1;
        this.expandDir = 1;
      }
      this.emitSnapshot();
    }

    // Smooth camera seat glide
    const lerpAlpha = 1 - Math.exp(-7.5 * dtSec);
    this.focusU += (this.targetFocusU - this.focusU) * lerpAlpha;
    this.focusV += (this.targetFocusV - this.focusV) * lerpAlpha;

    // Subtle parallax scroll of deep space background
    if (this.bgImage) {
      this.bgImage.tilePositionX = this.focusU * 26 + this.elapsedSec * 2.5;
      this.bgImage.tilePositionY = this.focusV * 26 + this.elapsedSec * 1.2;
    }

    if (this.activeLaser) {
      this.activeLaser.timer -= dtSec;
      if (this.activeLaser.timer <= 0) {
        this.activeLaser = null;
      }
    }

    this.renderCosmos(dtSec);
  }

  update(_time: number, delta: number): void {
    const dtSec = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dtSec);
  }

  private renderCosmos(dtSec: number): void {
    const g = this.gridGraphics;
    const ov = this.overlayGraphics;
    g.clear();
    ov.clear();

    // 1. Twinkling background starfield
    for (const s of this.ambientStars) {
      const a = s.alpha * (0.65 + 0.35 * Math.sin(this.elapsedSec * 1.8 + s.phase));
      g.fillStyle(0xd8ecff, a);
      g.fillCircle(s.x * this.viewW, s.y * this.viewH, s.r);
    }

    // 2. Infinite Expanding Elastic Cosmic Grid
    const cellPx = BASE_CELL_PX * this.scaleFactor * this.zoomScale;
    const uMin = Math.floor(this.focusU - this.centerX / cellPx) - 1;
    const uMax = Math.ceil(this.focusU + (this.viewW - this.centerX) / cellPx) + 1;
    const vMin = Math.floor(this.focusV - this.centerY / cellPx) - 1;
    const vMax = Math.ceil(this.focusV + (this.viewH - this.centerY) / cellPx) + 1;

    // Minor elastic grid lines
    g.lineStyle(1, 0x3a64a8, 0.34);
    for (let u = uMin; u <= uMax; u++) {
      const x = this.centerX + (u - this.focusU) * cellPx;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, this.viewH);
      g.strokePath();
    }
    for (let v = vMin; v <= vMax; v++) {
      const y = this.centerY + (v - this.focusV) * cellPx;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(this.viewW, y);
      g.strokePath();
    }

    // Glowing elastic grid intersection dots (like rising dough markers)
    g.fillStyle(0x63d7ff, 0.32);
    for (let u = uMin; u <= uMax; u++) {
      const x = this.centerX + (u - this.focusU) * cellPx;
      for (let v = vMin; v <= vMax; v++) {
        const y = this.centerY + (v - this.focusV) * cellPx;
        g.fillCircle(x, y, 2.1);
      }
    }

    // 3. Concentric Radial Symmetry Rings centered on Current Observer Seat
    const observer = this.galaxies.find((gal) => gal.id === this.observerSeatId) ?? this.galaxies[0];
    const obsPos = this.galaxyToScreen(observer.u, observer.v);

    for (let ring = 1; ring <= 4; ring++) {
      const rad = ring * cellPx * 1.15;
      g.lineStyle(1.2, observer.colorInt, 0.16);
      g.strokeCircle(obsPos.x, obsPos.y, rad);
    }

    // 4. Update Galaxy Positions, Sprites & Recession Velocity Arrows
    for (const gal of this.galaxies) {
      const pos = this.galaxyToScreen(gal.u, gal.v);
      const vis = this.galaxyVisuals.get(gal.id);
      if (!vis) continue;

      vis.container.setPosition(pos.x, pos.y);
      // Galaxies stay bound by gravity — they do NOT stretch with space!
      const spriteDisplayPx = 68 * Phaser.Math.Clamp(this.zoomScale, 0.72, 1.08);
      vis.sprite.setDisplaySize(spriteDisplayPx, spriteDisplayPx);
      vis.sprite.rotation += gal.rotationSpeed * dtSec;

      const isObserver = gal.id === this.observerSeatId;
      const isRulerFirst = gal.id === this.rulerFirstId;

      if (isObserver) {
        const pulse = 1 + Math.sin(this.elapsedSec * 3.4) * 0.08;
        vis.halo.setRadius(spriteDisplayPx * 0.62 * pulse);
        vis.halo.setFillStyle(gal.colorInt, 0.22);
        vis.halo.setStrokeStyle(2.6, 0xffffff, 0.92);
        vis.subLabel.setText('★ OBSERVER SEAT');
        vis.subLabel.setColor('#5ce1ff');
        vis.subLabel.setVisible(this.screenState !== 'title');
      } else if (isRulerFirst) {
        const pulse = 1 + Math.sin(this.elapsedSec * 6.0) * 0.12;
        vis.halo.setRadius(spriteDisplayPx * 0.65 * pulse);
        vis.halo.setFillStyle(0xffbe55, 0.25);
        vis.halo.setStrokeStyle(2.6, 0xffbe55, 1.0);
        vis.subLabel.setText('RULER POINT A');
        vis.subLabel.setColor('#ffbe55');
        vis.subLabel.setVisible(true);
      } else {
        vis.halo.setRadius(spriteDisplayPx * 0.54);
        vis.halo.setFillStyle(gal.colorInt, 0.09);
        vis.halo.setStrokeStyle(1.4, gal.colorInt, gal.visited ? 0.65 : 0.35);
        if (gal.visited && gal.isCore && this.screenState !== 'title') {
          vis.subLabel.setText('✓ VISITED');
          vis.subLabel.setColor('#44e5a0');
          vis.subLabel.setVisible(true);
        } else {
          vis.subLabel.setVisible(false);
        }
      }

      vis.label.setY(spriteDisplayPx * 0.54 + 4);
      vis.subLabel.setY(-(spriteDisplayPx * 0.54 + 6));

      // Draw Hubble Recession Velocity Arrow radiating outward from Observer Seat
      if (this.showArrows && !isObserver) {
        const dx = pos.x - obsPos.x;
        const dy = pos.y - obsPos.y;
        const distPx = Math.hypot(dx, dy);
        if (distPx > 12) {
          const nx = dx / distPx;
          const ny = dy / distPx;
          // Arrow length proportional to v = H * d
          const dComoving = Math.hypot(gal.u - observer.u, gal.v - observer.v);
          const speedFactor = (this.hubbleRate / DEFAULT_HUBBLE) * this.scaleFactor;
          const arrowLen = Phaser.Math.Clamp(dComoving * 22 * speedFactor * this.zoomScale, 20, 128);

          const startX = pos.x + nx * (spriteDisplayPx * 0.52);
          const startY = pos.y + ny * (spriteDisplayPx * 0.52);
          const endX = startX + nx * arrowLen;
          const endY = startY + ny * arrowLen;

          // Subtle radial sightline from observer
          ov.lineStyle(1, gal.colorInt, 0.16);
          ov.beginPath();
          ov.moveTo(obsPos.x, obsPos.y);
          ov.lineTo(pos.x, pos.y);
          ov.strokePath();

          // Glowing velocity vector shaft
          ov.lineStyle(3, gal.colorInt, 0.88);
          ov.beginPath();
          ov.moveTo(startX, startY);
          ov.lineTo(endX, endY);
          ov.strokePath();

          // Arrowhead
          const headSize = 10;
          const angle = Math.atan2(ny, nx);
          ov.fillStyle(gal.colorInt, 0.95);
          ov.fillTriangle(
            endX + nx * 4,
            endY + ny * 4,
            endX - Math.cos(angle - 0.5) * headSize,
            endY - Math.sin(angle - 0.5) * headSize,
            endX - Math.cos(angle + 0.5) * headSize,
            endY - Math.sin(angle + 0.5) * headSize
          );
        }
      }
    }

    // 5. Render Active Laser Distance Ruler Beam
    if (this.activeLaser) {
      const gA = this.galaxies.find((gal) => gal.id === this.activeLaser!.fromId);
      const gB = this.galaxies.find((gal) => gal.id === this.activeLaser!.toId);
      if (gA && gB) {
        const pA = this.galaxyToScreen(gA.u, gA.v);
        const pB = this.galaxyToScreen(gB.u, gB.v);
        const alpha = Phaser.Math.Clamp(this.activeLaser.timer / 0.8, 0, 1);

        // Outer glow
        ov.lineStyle(7, 0x5ce1ff, 0.25 * alpha);
        ov.beginPath();
        ov.moveTo(pA.x, pA.y);
        ov.lineTo(pB.x, pB.y);
        ov.strokePath();

        // Crisp core beam
        ov.lineStyle(2.4, 0xffbe55, 0.95 * alpha);
        ov.beginPath();
        ov.moveTo(pA.x, pA.y);
        ov.lineTo(pB.x, pB.y);
        ov.strokePath();

        // Endpoint rings
        ov.lineStyle(2.2, 0xffbe55, alpha);
        ov.strokeCircle(pA.x, pA.y, 12);
        ov.strokeCircle(pB.x, pB.y, 12);

        // Midpoint telemetry badge
        const midX = (pA.x + pB.x) * 0.5;
        const midY = (pA.y + pB.y) * 0.5 - 16;
        this.laserMidLabel.setPosition(midX, midY);
        this.laserMidLabel.setText(
          `d = ${this.activeLaser.distanceMly.toFixed(0)} Mly  |  v = ${this.activeLaser.speedKmS.toFixed(0)} km/s`
        );
        this.laserMidLabel.setAlpha(alpha);
        this.laserMidLabel.setVisible(true);
      } else {
        this.laserMidLabel.setVisible(false);
      }
    } else {
      this.laserMidLabel.setVisible(false);
    }
  }

  public getSnapshot(): GameSnapshot {
    const coreGalaxies = this.galaxies.filter((g) => g.isCore);
    return {
      screen: this.screenState,
      scaleFactor: this.scaleFactor,
      hubbleRate: this.hubbleRate,
      isExpanding: this.isExpanding,
      showArrows: this.showArrows,
      toolMode: this.toolMode,
      observerSeatId: this.observerSeatId,
      rulerFirstId: this.rulerFirstId,
      galaxies: this.galaxies.map((g) => ({ ...g })),
      measurements: [...this.measurements],
      visitedCoreCount: coreGalaxies.filter((g) => g.visited).length,
      totalCoreCount: coreGalaxies.length,
      masterUnlocked: this.masterUnlocked,
      sandboxActive: this.sandboxActive,
      tutorialStep: this.tutorialStep,
    };
  }

  private emitSnapshot(): void {
    this.bus.emit('state:update', this.getSnapshot());
  }
}
