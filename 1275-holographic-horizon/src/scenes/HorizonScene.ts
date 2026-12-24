import Phaser from 'phaser';
import { BIT_METADATA } from '../data/education';
import { AudioController } from '../systems/audio';
import { GRID_DIM, HorizonSimulation, PAGE_TIME_T } from '../systems/simulation';

interface LayoutMetrics {
  width: number;
  height: number;
  isPortrait: boolean;
  topSafe: number;
  gridCx: number;
  gridCy: number;
  gridSize: number;
  tileSize: number;
  curveX: number;
  curveY: number;
  curveW: number;
  curveH: number;
}

export class HorizonScene extends Phaser.Scene {
  private sim!: HorizonSimulation;
  private audio!: AudioController;
  private onReadyCallback?: () => void;

  private bgImage?: Phaser.GameObjects.Image;
  private gridGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private curveGfx!: Phaser.GameObjects.Graphics;

  private tileSprites: Map<number, Phaser.GameObjects.Image> = new Map();
  private tileBadges: Map<number, Phaser.GameObjects.Text> = new Map();
  private photonSprites: Map<number, Phaser.GameObjects.Image> = new Map();
  private photonBadges: Map<number, Phaser.GameObjects.Text> = new Map();
  private fallingSprites: Map<number, Phaser.GameObjects.Image> = new Map();
  private calloutTexts: Phaser.GameObjects.Text[] = [];

  // Page Curve static & dynamic labels
  private curveTitleText!: Phaser.GameObjects.Text;
  private curveYAxisText!: Phaser.GameObjects.Text;
  private curveXAxisText!: Phaser.GameObjects.Text;
  private curvePageTimeText!: Phaser.GameObjects.Text;
  private curveLegendClassical!: Phaser.GameObjects.Text;
  private curveLegendQuantum!: Phaser.GameObjects.Text;
  private curveTelemetryText!: Phaser.GameObjects.Text;
  private gridCaptionText!: Phaser.GameObjects.Text;

  private layout!: LayoutMetrics;
  private animTime = 0;
  private pointerX = 0;
  private pointerY = 0;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super('HorizonScene');
  }

  public bindExternal(
    sim: HorizonSimulation,
    audio: AudioController,
    onReady?: () => void,
  ): void {
    this.sim = sim;
    this.audio = audio;
    this.onReadyCallback = onReady;
  }

  preload(): void {
    this.load.image('cosmic_bg', 'assets/backgrounds/cosmic_horizon_bg.png');
    this.load.image('bit_amber', 'assets/sprites/bit_amber.png');
    this.load.image('bit_magenta', 'assets/sprites/bit_magenta.png');
    this.load.image('bit_cyan', 'assets/sprites/bit_cyan.png');
    this.load.image('bit_violet', 'assets/sprites/bit_violet.png');
    this.load.image('photon_hawking', 'assets/sprites/photon_hawking.png');
  }

  create(): void {
    this.pointerX = 0;
    this.pointerY = 0;
    this.animTime = 0;
    this.tileSprites.clear();
    this.tileBadges.clear();
    this.photonSprites.clear();
    this.photonBadges.clear();
    this.fallingSprites.clear();
    this.calloutTexts = [];

    // Cosmic background
    this.bgImage = this.add.image(0, 0, 'cosmic_bg').setOrigin(0.5, 0.5).setDepth(0);

    // Layered graphics
    this.gridGfx = this.add.graphics().setDepth(2);
    this.fxGfx = this.add.graphics().setDepth(8);
    this.curveGfx = this.add.graphics().setDepth(4);

    // Caption under the 2D Horizon Grid
    this.gridCaptionText = this.add
      .text(0, 0, '2D HOLOGRAPHIC EVENT HORIZON', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#7eeeff',
        letterSpacing: 2,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(6);

    // Page Curve text labels
    this.curveTitleText = this.add
      .text(0, 0, 'LIVE PAGE CURVE  •  ENTANGLEMENT ENTROPY', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#00f0ff',
      })
      .setOrigin(0, 0)
      .setDepth(6);

    this.curveYAxisText = this.add
      .text(0, 0, 'Entropy (S)', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '11px',
        color: '#9db6d3',
      })
      .setOrigin(0.5, 0.5)
      .setRotation(-Math.PI / 2)
      .setDepth(6);

    this.curveXAxisText = this.add
      .text(0, 0, 'Evaporation Time (t)  →', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '11px',
        color: '#9db6d3',
      })
      .setOrigin(0.5, 0)
      .setDepth(6);

    this.curvePageTimeText = this.add
      .text(0, 0, 'PAGE TIME', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ffb703',
      })
      .setOrigin(0.5, 0)
      .setDepth(6);

    this.curveLegendClassical = this.add
      .text(0, 0, '--- Classical Hawking', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '11px',
        color: '#ff6ba9',
      })
      .setOrigin(0, 0)
      .setDepth(6);

    this.curveLegendQuantum = this.add
      .text(0, 0, '─── Quantum Page Curve', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '11px',
        color: '#00f0ff',
      })
      .setOrigin(0, 0)
      .setDepth(6);

    this.curveTelemetryText = this.add
      .text(0, 0, 'S = 0.00   |   t = 0%   |   R = 100%', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '12px',
        color: '#e6f6ff',
      })
      .setOrigin(0, 0)
      .setDepth(6);

    // Compute initial layout
    this.computeLayout(this.scale.width, this.scale.height);

    // Subscribe to Phaser ScaleManager resize and unsubscribe cleanly on shutdown
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.computeLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    // Pointer / touch input
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.pointerX = pointer.x;
      this.pointerY = pointer.y;
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.audio.unlockAndStartBgm();
      this.pointerX = pointer.x;
      this.pointerY = pointer.y;
      this.handleCanvasTap(pointer.x, pointer.y);
    });

    // Notify bootstrap that scene is ready so Start CTA unlocks cleanly
    this.onReadyCallback?.();
  }

  private computeLayout(width: number, height: number): void {
    const isPortrait = height > width * 1.05;
    const topSafe = width < 720 ? 96 : 86; // Room for Top HUD + Hint strip
    const pad = isPortrait ? 14 : 22;
    const usableH = Math.max(240, height - topSafe - pad);

    let gridCx: number;
    let gridCy: number;
    let gridSize: number;
    let curveX: number;
    let curveY: number;
    let curveW: number;
    let curveH: number;

    if (isPortrait) {
      // Top ~57%: 2D Horizon Grid; Bottom ~37%: Live Page Curve Panel
      const gridZoneH = usableH * 0.58;
      gridSize = Math.min(width * 0.64, gridZoneH * 0.68, 310);
      gridCx = width * 0.5;
      gridCy = topSafe + gridZoneH * 0.48;

      curveW = width - pad * 2;
      curveH = Math.max(150, usableH * 0.37);
      curveX = pad;
      curveY = height - curveH - pad;
    } else {
      // Landscape / Desktop: Left-Center 58% Grid; Right 38% Page Curve
      const leftZoneW = width * 0.58;
      gridSize = Math.min(leftZoneW * 0.56, usableH * 0.66, 380);
      gridCx = leftZoneW * 0.5;
      gridCy = topSafe + usableH * 0.5;

      curveW = Math.min(460, Math.max(260, width * 0.37));
      curveH = Math.min(420, Math.max(220, usableH * 0.78));
      curveX = width - curveW - pad;
      curveY = topSafe + (usableH - curveH) * 0.5;
    }

    this.layout = {
      width,
      height,
      isPortrait,
      topSafe,
      gridCx,
      gridCy,
      gridSize,
      tileSize: gridSize / GRID_DIM,
      curveX,
      curveY,
      curveW,
      curveH,
    };

    // Scale cosmic backdrop to cover viewport cleanly from viewport center
    if (this.bgImage) {
      this.bgImage.setPosition(width * 0.5, height * 0.5);
      const texW = this.bgImage.width || 2048;
      const texH = this.bgImage.height || 1024;
      const coverScale = Math.max(width / texW, height / texH) * 1.18;
      this.bgImage.setScale(coverScale);
    }

    // Position grid caption
    const captionY = gridCy + gridSize * 0.5 + (isPortrait ? 20 : 28);
    this.gridCaptionText.setPosition(gridCx, Math.min(captionY, isPortrait ? curveY - 14 : height - 16));
    this.gridCaptionText.setFontSize(isPortrait ? '11px' : '13px');
  }

  public getTileCenter(tileId: number): { x: number; y: number } {
    const row = Math.floor(tileId / GRID_DIM);
    const col = tileId % GRID_DIM;
    const { gridCx, gridCy, gridSize, tileSize } = this.layout;
    const left = gridCx - gridSize / 2;
    const top = gridCy - gridSize / 2;
    return {
      x: left + (col + 0.5) * tileSize,
      y: top + (row + 0.5) * tileSize,
    };
  }

  private handleCanvasTap(px: number, py: number): void {
    if (this.sim.screen !== 'playing' || this.sim.paused) return;

    // 1. Check Hawking photons first (generous 36px touch-friendly hit radius)
    let closestPhotonId: number | null = null;
    let closestDist = 38;
    for (const p of this.sim.photons) {
      const d = Math.hypot(px - p.screenX, py - p.screenY);
      if (d < closestDist) {
        closestDist = d;
        closestPhotonId = p.id;
      }
    }
    if (closestPhotonId !== null) {
      this.sim.handlePhotonClick(closestPhotonId, (tid) => this.getTileCenter(tid));
      return;
    }

    // 2. Check 2D Holographic Grid tiles
    const { gridCx, gridCy, gridSize, tileSize } = this.layout;
    const left = gridCx - gridSize / 2;
    const top = gridCy - gridSize / 2;
    if (px >= left && px <= left + gridSize && py >= top && py <= top + gridSize) {
      const col = Math.floor((px - left) / tileSize);
      const row = Math.floor((py - top) / tileSize);
      if (row >= 0 && row < GRID_DIM && col >= 0 && col < GRID_DIM) {
        const tileId = row * GRID_DIM + col;
        this.sim.handleTileClick(tileId, (tid) => this.getTileCenter(tid));
      }
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.animTime += dt;

    // Subtle cosmic backdrop breathing
    if (this.bgImage) {
      this.bgImage.setRotation(Math.sin(this.animTime * 0.08) * 0.04);
    }

    // Step simulation
    this.sim.step(dt);

    // Render all dynamic visual layers
    this.fxGfx.clear();
    this.renderHorizonGrid();
    this.renderFallingBits();
    this.renderPhotons();
    this.renderEffects();
    this.renderPageCurve();
  }

  private renderHorizonGrid(): void {
    const g = this.gridGfx;
    g.clear();

    const { gridCx, gridCy, gridSize, tileSize } = this.layout;
    const left = gridCx - gridSize / 2;
    const top = gridCy - gridSize / 2;
    const radiusNorm = this.sim.getHorizonRadiusNorm();
    const horizonPx = (gridSize * 0.56) * radiusNorm;

    // Tutorial spotlight glow on grid
    if (this.sim.tutorialHighlight === 'grid') {
      const pulse = 0.55 + 0.35 * Math.sin(this.animTime * 5);
      g.lineStyle(3, 0x00f0ff, pulse);
      g.strokeRoundedRect(left - 14, top - 14, gridSize + 28, gridSize + 28, 14);
    }

    // Dark translucent event horizon core disc
    g.fillStyle(0x040712, 0.72);
    g.fillCircle(gridCx, gridCy, horizonPx);

    // Shrinking Event Horizon glowing boundary rings
    const ringPulse = 0.72 + 0.25 * Math.sin(this.animTime * 3.2);
    const ringColor = this.sim.phase === 'late' ? 0xff4d94 : this.sim.phase === 'page_time' ? 0xffb703 : 0x00f0ff;
    g.lineStyle(6, ringColor, 0.14 * ringPulse);
    g.strokeCircle(gridCx, gridCy, horizonPx + 5);
    g.lineStyle(2.2, ringColor, 0.85 * ringPulse);
    g.strokeCircle(gridCx, gridCy, horizonPx);

    // Subtle orbital guide ring where Hawking photons emerge
    g.lineStyle(1, 0x00f0ff, 0.16);
    g.strokeCircle(gridCx, gridCy, gridSize * 0.66);

    // Draw 6x6 holographic tiles & sync sprites
    const activeTileIds = new Set<number>();
    const selectedPhoton = this.sim.photons.find((p) => p.id === this.sim.selectedPhotonId);

    for (const tile of this.sim.tiles) {
      const tx = left + tile.col * tileSize;
      const ty = top + tile.row * tileSize;
      const cx = tx + tileSize / 2;
      const cy = ty + tileSize / 2;
      const inset = 2.5;
      const w = tileSize - inset * 2;

      if (!tile.active && !tile.bitKind) {
        // Evaporated outer tile: very faint ghost outline
        g.lineStyle(1, 0x1a3052, 0.18);
        g.strokeRoundedRect(tx + inset, ty + inset, w, w, 5);
      } else {
        // Active holographic surface tile
        let fillAlpha = 0.36;
        let fillColor = 0x08162c;
        let borderColor = 0x00f0ff;
        let borderAlpha = tile.active ? 0.34 : 0.15;

        if (tile.recovered) {
          fillColor = 0x0b2d36;
          fillAlpha = 0.5;
          borderColor = 0x34d399;
          borderAlpha = 0.55;
        } else if (tile.bitKind) {
          const meta = BIT_METADATA[tile.bitKind];
          fillColor = meta.colorNum;
          fillAlpha = 0.14 + tile.pulseEnergy * 0.28;
          borderColor = meta.colorNum;
          borderAlpha = 0.72;
        }

        // Highlight matching tiles when a correlated photon is selected!
        const isMatchHint =
          selectedPhoton?.correlated &&
          selectedPhoton.bitKind === tile.bitKind &&
          !tile.recovered;

        if (tile.id === this.sim.selectedTileId || isMatchHint) {
          const glow = 0.65 + 0.35 * Math.sin(this.animTime * 8);
          g.lineStyle(2.8, 0xffffff, glow);
          g.strokeRoundedRect(tx + inset - 1, ty + inset - 1, w + 2, w + 2, 6);
        }

        if (tile.warningPulse > 0) {
          g.lineStyle(2.5, 0xff4d6d, tile.warningPulse * 0.85);
          g.strokeRoundedRect(tx + inset - 2, ty + inset - 2, w + 4, w + 4, 6);
        }

        g.fillStyle(fillColor, fillAlpha);
        g.fillRoundedRect(tx + inset, ty + inset, w, w, 5);
        g.lineStyle(1.3, borderColor, borderAlpha + tile.pulseEnergy * 0.3);
        g.strokeRoundedRect(tx + inset, ty + inset, w, w, 5);
      }

      // Sync imprinted quantum bit sprite on tile
      if (tile.bitKind) {
        activeTileIds.add(tile.id);
        const meta = BIT_METADATA[tile.bitKind];
        let sprite = this.tileSprites.get(tile.id);
        if (!sprite) {
          sprite = this.add.image(cx, cy, meta.textureKey).setDepth(5);
          this.tileSprites.set(tile.id, sprite);
        } else if (sprite.texture.key !== meta.textureKey) {
          sprite.setTexture(meta.textureKey);
        }

        const bob = Math.sin(this.animTime * 2.8 + tile.id * 0.7) * 1.4;
        const targetDisplay = tileSize * (tile.recovered ? 0.42 : 0.68);
        const scale = targetDisplay / 256;
        sprite.setPosition(cx, cy + bob);
        sprite.setScale(scale * (1 + tile.pulseEnergy * 0.16));
        sprite.setAlpha(tile.recovered ? 0.38 : 0.96);

        // Crisp symbol badge for high readability & colorblind accessibility
        let badge = this.tileBadges.get(tile.id);
        if (!badge) {
          badge = this.add
            .text(cx, cy, meta.symbol, {
              fontFamily: 'Space Mono, monospace',
              fontSize: '12px',
              fontStyle: 'bold',
              color: '#ffffff',
              stroke: '#040814',
              strokeThickness: 3,
            })
            .setOrigin(0.5, 0.5)
            .setDepth(6);
          this.tileBadges.set(tile.id, badge);
        }
        badge.setText(tile.recovered ? '✓' : meta.symbol);
        badge.setColor(tile.recovered ? '#34d399' : '#ffffff');
        badge.setPosition(cx + tileSize * 0.25, cy - tileSize * 0.25);
        badge.setAlpha(tile.recovered ? 0.9 : 0.95);
      }
    }

    // Cleanup sprites for tiles no longer holding a bit
    for (const [tid, sp] of this.tileSprites.entries()) {
      if (!activeTileIds.has(tid)) {
        sp.destroy();
        this.tileSprites.delete(tid);
        this.tileBadges.get(tid)?.destroy();
        this.tileBadges.delete(tid);
      }
    }
  }

  private renderFallingBits(): void {
    const activeIds = new Set<number>();
    const { gridCx, gridCy, gridSize, tileSize } = this.layout;

    for (const fb of this.sim.fallingBits) {
      activeIds.add(fb.id);
      const target = this.getTileCenter(fb.targetTileId);
      const sx = gridCx + fb.startX * (gridSize * 0.55);
      const sy = gridCy + fb.startY * (gridSize * 0.55);
      const t = Phaser.Math.Easing.Cubic.InOut(Math.min(1, fb.progress));
      const x = Phaser.Math.Linear(sx, target.x, t);
      const y = Phaser.Math.Linear(sy, target.y, t);

      const meta = BIT_METADATA[fb.kind];
      // Subtle infall trail
      this.fxGfx.lineStyle(2, meta.colorNum, 0.45 * (1 - t * 0.5));
      this.fxGfx.lineBetween(x, y, Phaser.Math.Linear(sx, target.x, Math.max(0, t - 0.18)), Phaser.Math.Linear(sy, target.y, Math.max(0, t - 0.18)));

      let sprite = this.fallingSprites.get(fb.id);
      if (!sprite) {
        sprite = this.add.image(x, y, meta.textureKey).setDepth(7);
        this.fallingSprites.set(fb.id, sprite);
      }
      sprite.setPosition(x, y);
      const sc = (tileSize * (0.95 - t * 0.28)) / 256;
      sprite.setScale(sc);
      sprite.setRotation(t * Math.PI * 0.5);
    }

    for (const [id, sp] of this.fallingSprites.entries()) {
      if (!activeIds.has(id)) {
        sp.destroy();
        this.fallingSprites.delete(id);
      }
    }
  }

  private renderPhotons(): void {
    const activeIds = new Set<number>();
    const { gridCx, gridCy, gridSize, isPortrait } = this.layout;
    const baseRadius = gridSize * 0.52;
    const photonDisplay = isPortrait ? 38 : 44;

    for (const p of this.sim.photons) {
      activeIds.add(p.id);
      const r = baseRadius * p.orbitNorm;
      p.screenX = gridCx + Math.cos(p.angle) * r;
      p.screenY = gridCy + Math.sin(p.angle) * r;

      const isSelected = this.sim.selectedPhotonId === p.id;
      const ringColor =
        p.correlated && p.bitKind ? BIT_METADATA[p.bitKind].colorNum : 0x00f0ff;

      // Tutorial highlight ring on photons
      if (this.sim.tutorialHighlight === 'photons') {
        const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 6);
        this.fxGfx.lineStyle(2.5, 0xffb703, pulse);
        this.fxGfx.strokeCircle(p.screenX, p.screenY, photonDisplay * 0.72);
      }

      // Luminous correlation halo around Hawking photon
      const haloPulse = 1 + 0.12 * Math.sin(this.animTime * 5 + p.id);
      this.fxGfx.fillStyle(ringColor, isSelected ? 0.34 : 0.16);
      this.fxGfx.fillCircle(p.screenX, p.screenY, photonDisplay * 0.56 * haloPulse);
      this.fxGfx.lineStyle(isSelected ? 3 : 1.8, isSelected ? 0xffffff : ringColor, 0.92);
      this.fxGfx.strokeCircle(p.screenX, p.screenY, photonDisplay * 0.5 * haloPulse);

      // Selected tether line toward pointer
      if (isSelected) {
        this.fxGfx.lineStyle(2, ringColor, 0.65);
        this.fxGfx.lineBetween(p.screenX, p.screenY, this.pointerX, this.pointerY);
      }

      let sprite = this.photonSprites.get(p.id);
      if (!sprite) {
        sprite = this.add.image(p.screenX, p.screenY, 'photon_hawking').setDepth(7);
        this.photonSprites.set(p.id, sprite);
      }
      sprite.setPosition(p.screenX, p.screenY);
      sprite.setScale((photonDisplay / 256) * (isSelected ? 1.15 : 1.0));
      sprite.setRotation(this.animTime * 1.4 + p.id);
      if (p.correlated && p.bitKind) {
        sprite.setTint(BIT_METADATA[p.bitKind].colorNum);
      } else {
        sprite.clearTint();
      }

      // Crisp symbol badge (?, ↑, ↓, +, −)
      const label = p.correlated && p.bitKind ? BIT_METADATA[p.bitKind].symbol : '?';
      let badge = this.photonBadges.get(p.id);
      if (!badge) {
        badge = this.add
          .text(p.screenX, p.screenY, label, {
            fontFamily: 'Space Mono, monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#040814',
            strokeThickness: 4,
          })
          .setOrigin(0.5, 0.5)
          .setDepth(9);
        this.photonBadges.set(p.id, badge);
      }
      badge.setText(label);
      badge.setPosition(p.screenX, p.screenY);
    }

    for (const [id, sp] of this.photonSprites.entries()) {
      if (!activeIds.has(id)) {
        sp.destroy();
        this.photonSprites.delete(id);
        this.photonBadges.get(id)?.destroy();
        this.photonBadges.delete(id);
      }
    }
  }

  private renderEffects(): void {
    const fx = this.fxGfx;
    // Note: fx.clear() is called at start of frame? Wait—renderFallingBits & renderPhotons already drew onto fx!
    // Let's clear fxGfx at the very beginning of update? Better: clear fxGfx in renderHorizonGrid or right before renderFallingBits!
    // Wait: let's fix that cleanly—we'll clear fxGfx at the start of renderFallingBits!
    // Draw ripples
    for (const r of this.sim.ripples) {
      fx.lineStyle(3 * r.alpha + 0.6, r.colorNum, r.alpha * 0.88);
      fx.strokeCircle(r.x, r.y, r.radius);
    }

    // Draw energy link beams
    for (const b of this.sim.beams) {
      const a = Math.max(0, b.life / b.maxLife);
      fx.lineStyle(7 * a, b.colorNum, a * 0.35);
      fx.lineBetween(b.x1, b.y1, b.x2, b.y2);
      fx.lineStyle(2.4, 0xffffff, a * 0.95);
      fx.lineBetween(b.x1, b.y1, b.x2, b.y2);
    }

    // Render floating callout texts
    while (this.calloutTexts.length < this.sim.callouts.length) {
      const txt = this.add
        .text(0, 0, '', {
          fontFamily: 'Chakra Petch, sans-serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#040814',
          strokeThickness: 4,
        })
        .setOrigin(0.5, 0.5)
        .setDepth(12);
      this.calloutTexts.push(txt);
    }

    for (let i = 0; i < this.calloutTexts.length; i++) {
      const txt = this.calloutTexts[i];
      const c = this.sim.callouts[i];
      if (c) {
        txt.setVisible(true);
        txt.setPosition(c.x, c.y);
        txt.setText(c.text);
        txt.setColor(c.colorHex);
        txt.setAlpha(Math.min(1, (c.life / c.maxLife) * 1.4));
      } else {
        txt.setVisible(false);
      }
    }
  }

  private renderPageCurve(): void {
    const g = this.curveGfx;
    g.clear();
    // Also clear fxGfx at the end? No, clear fxGfx BEFORE renderFallingBits! Let's ensure update() clears fxGfx first.

    const { curveX, curveY, curveW, curveH, isPortrait } = this.layout;

    // Panel backdrop
    g.fillStyle(0x070d1e, 0.86);
    g.fillRoundedRect(curveX, curveY, curveW, curveH, 14);

    // Tutorial spotlight highlight on Page Curve
    if (this.sim.tutorialHighlight === 'curve') {
      const pulse = 0.55 + 0.4 * Math.sin(this.animTime * 5);
      g.lineStyle(3, 0x00f0ff, pulse);
      g.strokeRoundedRect(curveX - 4, curveY - 4, curveW + 8, curveH + 8, 16);
    } else {
      g.lineStyle(1.4, 0x00f0ff, 0.36);
      g.strokeRoundedRect(curveX, curveY, curveW, curveH, 14);
    }

    const padL = isPortrait ? 38 : 44;
    const padR = 18;
    const padT = isPortrait ? 32 : 44;
    const padB = isPortrait ? 46 : 64;

    const plotX = curveX + padL;
    const plotY = curveY + padT;
    const plotW = Math.max(80, curveW - padL - padR);
    const plotH = Math.max(60, curveH - padT - padB);

    // Position panel typography
    this.curveTitleText
      .setText(curveW < 360 ? 'PAGE CURVE • ENTROPY (S)' : 'LIVE PAGE CURVE  •  ENTANGLEMENT ENTROPY')
      .setPosition(curveX + 14, curveY + (isPortrait ? 8 : 12))
      .setFontSize(isPortrait || curveW < 360 ? '12px' : '14px');

    this.curveYAxisText.setPosition(curveX + 14, plotY + plotH * 0.5);
    this.curveXAxisText.setPosition(plotX + plotW * 0.5, plotY + plotH + 6);

    // Subtle horizontal & vertical graph gridlines
    g.lineStyle(1, 0x1a3357, 0.45);
    for (let i = 0; i <= 4; i++) {
      const gy = plotY + (plotH * i) / 4;
      g.lineBetween(plotX, gy, plotX + plotW, gy);
    }
    for (let i = 0; i <= 4; i++) {
      const gx = plotX + (plotW * i) / 4;
      g.lineBetween(gx, plotY, gx, plotY + plotH);
    }

    // Axes
    g.lineStyle(1.6, 0x7aa4cc, 0.7);
    g.lineBetween(plotX, plotY, plotX, plotY + plotH);
    g.lineBetween(plotX, plotY + plotH, plotX + plotW, plotY + plotH);

    // Vertical Page Time marker line (dashed amber)
    const ptX = plotX + PAGE_TIME_T * plotW;
    g.lineStyle(1.4, 0xffb703, 0.6);
    for (let y = plotY; y < plotY + plotH; y += 9) {
      g.lineBetween(ptX, y, ptX, Math.min(plotY + plotH, y + 5));
    }
    this.curvePageTimeText.setPosition(ptX, plotY + 2);

    // Reference faint dashed Classical Hawking Curve across entire domain (predicts paradox)
    g.lineStyle(1.6, 0xff006e, 0.45);
    const steps = 36;
    for (let i = 0; i < steps; i += 2) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const x0 = plotX + t0 * plotW;
      const y0 = plotY + (1 - this.sim.computeClassicalEntropy(t0)) * plotH;
      const x1 = plotX + t1 * plotW;
      const y1 = plotY + (1 - this.sim.computeClassicalEntropy(t1)) * plotH;
      g.lineBetween(x0, y0, x1, y1);
    }

    // Reference faint ideal Quantum Page Curve guide
    g.lineStyle(1.2, 0x00f0ff, 0.2);
    g.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = plotX + t * plotW;
      const y = plotY + (1 - this.sim.computeIdealPageEntropy(t)) * plotH;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokePath();

    // Live glowing Player Quantum Page Curve
    const samples = this.sim.curveSamples;
    if (samples.length >= 2) {
      // Translucent cyan fill under live curve
      g.fillStyle(0x00f0ff, 0.14);
      g.beginPath();
      g.moveTo(plotX + samples[0].t * plotW, plotY + plotH);
      for (const s of samples) {
        g.lineTo(plotX + s.t * plotW, plotY + (1 - s.playerS) * plotH);
      }
      const last = samples[samples.length - 1];
      g.lineTo(plotX + last.t * plotW, plotY + plotH);
      g.closePath();
      g.fillPath();

      // Outer glow stroke
      g.lineStyle(5, 0x00f0ff, 0.25);
      g.beginPath();
      samples.forEach((s, idx) => {
        const sx = plotX + s.t * plotW;
        const sy = plotY + (1 - s.playerS) * plotH;
        if (idx === 0) g.moveTo(sx, sy);
        else g.lineTo(sx, sy);
      });
      g.strokePath();

      // Crisp core stroke
      g.lineStyle(2.4, 0x7ef9ff, 0.98);
      g.beginPath();
      samples.forEach((s, idx) => {
        const sx = plotX + s.t * plotW;
        const sy = plotY + (1 - s.playerS) * plotH;
        if (idx === 0) g.moveTo(sx, sy);
        else g.lineTo(sx, sy);
      });
      g.strokePath();

      // Pulsing live dot at current (t, S)
      const lx = plotX + last.t * plotW;
      const ly = plotY + (1 - last.playerS) * plotH;
      const dotR = 4.5 + Math.sin(this.animTime * 6) * 1.4;
      g.fillStyle(0x00f0ff, 0.35);
      g.fillCircle(lx, ly, dotR + 4);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(lx, ly, dotR);
    }

    // Legend & live telemetry
    const legendY = isPortrait ? curveY + curveH - 18 : curveY + curveH - 22;
    this.curveLegendQuantum.setPosition(curveX + 14, legendY - (isPortrait ? 0 : 16));
    this.curveLegendClassical.setPosition(
      isPortrait ? curveX + curveW * 0.5 : curveX + 14,
      legendY,
    );

    const entropyStr = this.sim.computeCurrentPlayerEntropy().toFixed(2);
    const evapPct = Math.round(this.sim.evaporationT * 100);
    const radiusPct = Math.round(this.sim.getHorizonRadiusNorm() * 100);
    this.curveTelemetryText
      .setText(`S=${entropyStr}  t=${evapPct}%  R=${radiusPct}%`)
      .setPosition(
        isPortrait ? curveX + curveW - 14 : curveX + curveW - 14,
        isPortrait ? curveY + 9 : legendY - 8,
      )
      .setOrigin(1, 0)
      .setFontSize(isPortrait ? '10px' : '11.5px');
  }
}
