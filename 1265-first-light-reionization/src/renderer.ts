import { SOURCE_SPECS } from './content';
import type { ReionizationSimulation } from './simulation';
import type { LightSource, ScreenState } from './types';

interface FogParticle {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  r: number;
  vx: number;
  vy: number;
  alpha: number;
}

interface TwinkleStar {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  hue: string;
}

export interface GridViewport {
  x: number;
  y: number;
  tileSize: number;
  width: number;
  height: number;
}

export class CosmosRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private fogCanvas: HTMLCanvasElement;
  private fogCtx: CanvasRenderingContext2D;

  private width = 1280;
  private height = 720;
  private dpr = 1;

  private bgImage: HTMLImageElement;
  private bgLoaded = false;

  private fogParticles: FogParticle[] = [];
  private twinkleStars: TwinkleStar[] = [];

  public gridView: GridViewport = { x: 0, y: 0, tileSize: 64, width: 640, height: 448 };
  public hoveredTile: { col: number; row: number } | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;

    this.fogCanvas = document.createElement('canvas');
    const fCtx = this.fogCanvas.getContext('2d');
    if (!fCtx) throw new Error('Offscreen 2D canvas context unavailable');
    this.fogCtx = fCtx;

    this.bgImage = new Image();
    this.bgImage.onload = () => {
      this.bgLoaded = true;
    };
    this.bgImage.src = 'assets/bg_deep_cosmos.png';

    // Seed ambient drifting fog wisps
    for (let i = 0; i < 65; i++) {
      this.fogParticles.push({
        x: Math.random(),
        y: Math.random(),
        r: 22 + Math.random() * 58,
        vx: (Math.random() - 0.5) * 0.012,
        vy: (Math.random() - 0.5) * 0.009,
        alpha: 0.08 + Math.random() * 0.12,
      });
    }

    // Seed crisp twinkling background stars
    const hues = ['#ffffff', '#a8e6ff', '#7ac8ff', '#ffe9b8', '#c6b8ff'];
    for (let i = 0; i < 90; i++) {
      this.twinkleStars.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.7 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        speed: 1.2 + Math.random() * 2.4,
        hue: hues[i % hues.length],
      });
    }

    this.resize();
  }

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(240, window.innerHeight);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    // Fog canvas at half-res for silky smooth gradients and crisp 60fps on mobile
    const fogScale = 0.5;
    this.fogCanvas.width = Math.max(160, Math.round(this.width * fogScale));
    this.fogCanvas.height = Math.max(120, Math.round(this.height * fogScale));
  }

  public computeGridViewport(sim: ReionizationSimulation): GridViewport {
    const isShort = this.height < 480;
    const isNarrow = this.width < 600;

    // Reserve safe margins for Top HUD bar + optional tutorial banner + Bottom Tool Dock
    const topMargin = isShort
      ? sim.tutorialActive
        ? 114
        : 56
      : sim.tutorialActive
        ? 148
        : 74;
    const bottomMargin = isShort ? 74 : isNarrow ? 112 : 102;
    const sideMargin = isNarrow ? 14 : 28;

    const availW = Math.max(200, this.width - sideMargin * 2);
    const availH = Math.max(150, this.height - topMargin - bottomMargin);

    const tileSize = Math.floor(Math.min(availW / sim.sector.cols, availH / sim.sector.rows));
    const clampedTile = Math.max(24, Math.min(82, tileSize));
    const gridW = clampedTile * sim.sector.cols;
    const gridH = clampedTile * sim.sector.rows;

    const x = Math.round((this.width - gridW) * 0.5);
    const y = Math.round(topMargin + (availH - gridH) * 0.5);

    this.gridView = { x, y, tileSize: clampedTile, width: gridW, height: gridH };
    return this.gridView;
  }

  public screenToTile(
    clientX: number,
    clientY: number,
    sim: ReionizationSimulation
  ): { col: number; row: number } | null {
    const rect = this.canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const gv = this.gridView;
    const col = Math.floor((px - gv.x) / gv.tileSize);
    const row = Math.floor((py - gv.y) / gv.tileSize);
    if (col < 0 || row < 0 || col >= sim.sector.cols || row >= sim.sector.rows) {
      return null;
    }
    return { col, row };
  }

  public render(sim: ReionizationSimulation, screen: ScreenState, dt: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    this.computeGridViewport(sim);

    // Update drifting fog wisps
    for (const p of this.fogParticles) {
      p.x = (p.x + p.vx * dt + 1) % 1;
      p.y = (p.y + p.vy * dt + 1) % 1;
    }

    // 1. Deep space starlight backdrop (what gets revealed beneath the fog!)
    this.drawDeepCosmos(ctx, sim.time);

    if (screen === 'title') {
      this.renderAmbientTitle(ctx, sim);
      ctx.restore();
      return;
    }

    // 2. Render subtle cosmic web filaments & grid frame beneath the fog
    this.drawGridUnderlay(ctx, sim);

    // 3. Render Neutral Hydrogen Fog layer with smooth merged ionization bubble cutouts
    this.drawFogAndCutouts(ctx, sim);

    // 4. Draw glowing sapphire/cyan bubble rims & percolation bridges
    this.drawBubbleRimsAndBridges(ctx, sim.sources, sim.time);

    // 5. Draw crisp grid overlay, terrain hints, & hover/tutorial highlights
    this.drawGridOverlay(ctx, sim);

    // 6. Draw placed primordial light sources (vector animations)
    for (const src of sim.sources) {
      this.drawLightSource(ctx, src, sim.time);
    }

    // 7. Draw floating scientific feedback popups
    this.drawFloatingFX(ctx, sim);

    ctx.restore();
  }

  private drawDeepCosmos(ctx: CanvasRenderingContext2D, time: number): void {
    // Base deep indigo-navy fill
    const bgGrad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.45,
      40,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.85
    );
    bgGrad.addColorStop(0, '#0d2248');
    bgGrad.addColorStop(0.55, '#07132c');
    bgGrad.addColorStop(1, '#030816');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Draw generated deep-space cosmos backdrop with cover scaling
    if (this.bgLoaded && this.bgImage.naturalWidth > 0) {
      const imgAspect = this.bgImage.naturalWidth / this.bgImage.naturalHeight;
      const viewAspect = this.width / this.height;
      let drawW = this.width;
      let drawH = this.height;
      let ox = 0;
      let oy = 0;
      if (viewAspect > imgAspect) {
        drawH = this.width / imgAspect;
        oy = (this.height - drawH) * 0.5;
      } else {
        drawW = this.height * imgAspect;
        ox = (this.width - drawW) * 0.5;
      }
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.drawImage(this.bgImage, ox, oy, drawW, drawH);
      ctx.restore();
    }

    // Subtle twinkling stars layered on top
    for (const st of this.twinkleStars) {
      const tw = 0.45 + 0.55 * Math.sin(time * st.speed + st.phase);
      ctx.fillStyle = st.hue;
      ctx.globalAlpha = tw * 0.85;
      ctx.beginPath();
      ctx.arc(st.x * this.width, st.y * this.height, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private renderAmbientTitle(ctx: CanvasRenderingContext2D, sim: ReionizationSimulation): void {
    const fCtx = this.fogCtx;
    const fw = this.fogCanvas.width;
    const fh = this.fogCanvas.height;
    const sx = fw / this.width;
    const sy = fh / this.height;

    fCtx.save();
    fCtx.globalCompositeOperation = 'source-over';
    fCtx.fillStyle = 'rgba(5, 7, 16, 0.90)';
    fCtx.fillRect(0, 0, fw, fh);

    // Drifting fog wisps
    for (const p of this.fogParticles) {
      const g = fCtx.createRadialGradient(
        p.x * fw,
        p.y * fh,
        1,
        p.x * fw,
        p.y * fh,
        p.r * sx
      );
      g.addColorStop(0, `rgba(20, 26, 52, ${p.alpha})`);
      g.addColorStop(1, 'rgba(5, 7, 16, 0)');
      fCtx.fillStyle = g;
      fCtx.beginPath();
      fCtx.arc(p.x * fw, p.y * fh, p.r * sx, 0, Math.PI * 2);
      fCtx.fill();
    }

    // Cut out ambient bubbles
    fCtx.globalCompositeOperation = 'destination-out';
    const gv = this.gridView;
    for (const s of sim.ambientSources) {
      const cx = (gv.x + (s.col + 0.5) * gv.tileSize) * sx;
      const cy = (gv.y + (s.row + 0.5) * gv.tileSize) * sy;
      const rad = s.currentRadius * gv.tileSize * sx;
      const g = fCtx.createRadialGradient(cx, cy, rad * 0.15, cx, cy, rad);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.65, 'rgba(0,0,0,0.88)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      fCtx.fillStyle = g;
      fCtx.beginPath();
      fCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      fCtx.fill();
    }
    fCtx.restore();

    ctx.drawImage(this.fogCanvas, 0, 0, this.width, this.height);
    this.drawBubbleRimsAndBridges(ctx, sim.ambientSources, sim.time);
    for (const s of sim.ambientSources) {
      this.drawLightSource(ctx, s, sim.time);
    }
  }

  private drawGridUnderlay(ctx: CanvasRenderingContext2D, sim: ReionizationSimulation): void {
    const gv = this.gridView;
    // Soft luminous sapphire tint on ionized tiles
    for (const tile of sim.tiles) {
      const cleared = 1 - Math.min(1, tile.neutralH / tile.initialNeutralH);
      if (cleared > 0.05) {
        const tx = gv.x + tile.col * gv.tileSize;
        const ty = gv.y + tile.row * gv.tileSize;
        ctx.fillStyle =
          tile.overlapCount >= 2
            ? `rgba(74, 210, 255, ${0.14 * cleared})`
            : `rgba(48, 145, 255, ${0.09 * cleared})`;
        ctx.fillRect(tx, ty, gv.tileSize, gv.tileSize);
      }
    }
  }

  private drawFogAndCutouts(ctx: CanvasRenderingContext2D, sim: ReionizationSimulation): void {
    const fCtx = this.fogCtx;
    const fw = this.fogCanvas.width;
    const fh = this.fogCanvas.height;
    const sx = fw / this.width;
    const sy = fh / this.height;
    const gv = this.gridView;

    fCtx.save();
    fCtx.globalCompositeOperation = 'source-over';
    fCtx.clearRect(0, 0, fw, fh);

    // Outer universe fog opacity drops cleanly as Universe Transparency approaches 100%
    const globalFogAlpha = Math.max(0.06, 0.94 - (sim.transparency / 100) * 0.88);
    fCtx.fillStyle = `rgba(6, 8, 18, ${globalFogAlpha.toFixed(3)})`;
    fCtx.fillRect(0, 0, fw, fh);

    // Draw per-tile opaque Neutral Hydrogen fog inside the grid
    for (const tile of sim.tiles) {
      const fogRatio = Math.max(0, Math.min(1, tile.neutralH / tile.initialNeutralH));
      if (fogRatio <= 0.01) continue;
      const cx = (gv.x + (tile.col + 0.5) * gv.tileSize) * sx;
      const cy = (gv.y + (tile.row + 0.5) * gv.tileSize) * sy;
      const rad = gv.tileSize * 0.92 * sx;
      const g = fCtx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
      if (tile.terrain === 'dense') {
        g.addColorStop(0, `rgba(18, 13, 38, ${(0.95 * fogRatio).toFixed(3)})`);
        g.addColorStop(0.7, `rgba(11, 10, 26, ${(0.72 * fogRatio).toFixed(3)})`);
        g.addColorStop(1, 'rgba(6, 8, 18, 0)');
      } else {
        g.addColorStop(0, `rgba(7, 10, 22, ${(0.88 * fogRatio).toFixed(3)})`);
        g.addColorStop(1, 'rgba(6, 8, 18, 0)');
      }
      fCtx.fillStyle = g;
      fCtx.beginPath();
      fCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      fCtx.fill();
    }

    // Drifting charcoal-indigo neutral-hydrogen wisps
    for (const p of this.fogParticles) {
      const g = fCtx.createRadialGradient(
        p.x * fw,
        p.y * fh,
        1,
        p.x * fw,
        p.y * fh,
        p.r * sx
      );
      g.addColorStop(0, `rgba(22, 28, 56, ${(p.alpha * globalFogAlpha).toFixed(3)})`);
      g.addColorStop(1, 'rgba(6, 8, 18, 0)');
      fCtx.fillStyle = g;
      fCtx.beginPath();
      fCtx.arc(p.x * fw, p.y * fh, p.r * sx, 0, Math.PI * 2);
      fCtx.fill();
    }

    // Cut out ionized tiles & expanding ionization bubbles smoothly!
    fCtx.globalCompositeOperation = 'destination-out';

    for (const tile of sim.tiles) {
      const cleared = 1 - Math.max(0, Math.min(1, tile.neutralH / tile.initialNeutralH));
      if (cleared <= 0.04) continue;
      const cx = (gv.x + (tile.col + 0.5) * gv.tileSize) * sx;
      const cy = (gv.y + (tile.row + 0.5) * gv.tileSize) * sy;
      const rad = gv.tileSize * (0.72 + cleared * 0.42) * sx;
      const g = fCtx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
      g.addColorStop(0, `rgba(0, 0, 0, ${Math.min(1, cleared * 1.15).toFixed(3)})`);
      g.addColorStop(0.7, `rgba(0, 0, 0, ${(cleared * 0.72).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      fCtx.fillStyle = g;
      fCtx.beginPath();
      fCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      fCtx.fill();
    }

    for (const src of sim.sources) {
      const cx = (gv.x + (src.col + 0.5) * gv.tileSize) * sx;
      const cy = (gv.y + (src.row + 0.5) * gv.tileSize) * sy;
      const rad = src.currentRadius * gv.tileSize * sx;
      const g = fCtx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
      g.addColorStop(0, 'rgba(0,0,0,0.96)');
      g.addColorStop(0.65, 'rgba(0,0,0,0.68)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      fCtx.fillStyle = g;
      fCtx.beginPath();
      fCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      fCtx.fill();
    }

    fCtx.restore();
    ctx.drawImage(this.fogCanvas, 0, 0, this.width, this.height);
  }

  private drawBubbleRimsAndBridges(
    ctx: CanvasRenderingContext2D,
    sources: LightSource[],
    time: number
  ): void {
    const gv = this.gridView;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Luminous sapphire-cyan ionization bubble halos
    for (const src of sources) {
      const cx = gv.x + (src.col + 0.5) * gv.tileSize;
      const cy = gv.y + (src.row + 0.5) * gv.tileSize;
      const rad = src.currentRadius * gv.tileSize;
      const pulse = 1 + Math.sin(time * 2.2 + src.id) * 0.025;

      const innerGrad = ctx.createRadialGradient(cx, cy, rad * 0.55, cx, cy, rad * pulse);
      if (src.type === 'quasar') {
        innerGrad.addColorStop(0, 'rgba(130, 95, 255, 0)');
        innerGrad.addColorStop(0.82, 'rgba(120, 160, 255, 0.12)');
        innerGrad.addColorStop(0.95, 'rgba(165, 130, 255, 0.34)');
        innerGrad.addColorStop(1, 'rgba(80, 210, 255, 0)');
      } else if (src.type === 'dwarf') {
        innerGrad.addColorStop(0, 'rgba(40, 140, 255, 0)');
        innerGrad.addColorStop(0.82, 'rgba(56, 175, 255, 0.11)');
        innerGrad.addColorStop(0.95, 'rgba(82, 214, 255, 0.30)');
        innerGrad.addColorStop(1, 'rgba(40, 140, 255, 0)');
      } else {
        innerGrad.addColorStop(0, 'rgba(55, 215, 255, 0)');
        innerGrad.addColorStop(0.8, 'rgba(72, 224, 255, 0.12)');
        innerGrad.addColorStop(0.95, 'rgba(120, 240, 255, 0.32)');
        innerGrad.addColorStop(1, 'rgba(55, 215, 255, 0)');
      }

      ctx.fillStyle = innerGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Crisp thin glowing vector ring
      ctx.strokeStyle =
        src.type === 'quasar'
          ? 'rgba(182, 148, 255, 0.45)'
          : src.type === 'dwarf'
            ? 'rgba(92, 185, 255, 0.42)'
            : 'rgba(105, 232, 255, 0.48)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, rad * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Percolation energy bridges between merged bubbles
    for (const a of sources) {
      for (const bId of a.mergedWith) {
        if (bId <= a.id) continue;
        const b = sources.find((s) => s.id === bId);
        if (!b) continue;
        const ax = gv.x + (a.col + 0.5) * gv.tileSize;
        const ay = gv.y + (a.row + 0.5) * gv.tileSize;
        const bx = gv.x + (b.col + 0.5) * gv.tileSize;
        const by = gv.y + (b.row + 0.5) * gv.tileSize;

        const g = ctx.createLinearGradient(ax, ay, bx, by);
        g.addColorStop(0, 'rgba(96, 230, 255, 0.18)');
        g.addColorStop(0.5, 'rgba(150, 245, 255, 0.38)');
        g.addColorStop(1, 'rgba(96, 230, 255, 0.18)');

        ctx.strokeStyle = g;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = -time * 18;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  private drawGridOverlay(ctx: CanvasRenderingContext2D, sim: ReionizationSimulation): void {
    const gv = this.gridView;

    // Outer sector frame
    ctx.strokeStyle = 'rgba(110, 195, 255, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(gv.x - 1, gv.y - 1, gv.width + 2, gv.height + 2);

    // Subtle cosmic grid hairlines
    ctx.strokeStyle = 'rgba(110, 195, 255, 0.11)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 1; c < sim.sector.cols; c++) {
      const x = gv.x + c * gv.tileSize + 0.5;
      ctx.moveTo(x, gv.y);
      ctx.lineTo(x, gv.y + gv.height);
    }
    for (let r = 1; r < sim.sector.rows; r++) {
      const y = gv.y + r * gv.tileSize + 0.5;
      ctx.moveTo(gv.x, y);
      ctx.lineTo(gv.x + gv.width, y);
    }
    ctx.stroke();

    // Terrain indicators: Dense Hydrogen Clouds & Primordial Gas Filaments
    for (const tile of sim.tiles) {
      const cx = gv.x + (tile.col + 0.5) * gv.tileSize;
      const cy = gv.y + (tile.row + 0.5) * gv.tileSize;
      const fogRatio = Math.max(0, Math.min(1, tile.neutralH / tile.initialNeutralH));

      if (tile.terrain === 'dense' && fogRatio > 0.12) {
        // Subtle swirling violet-indigo cloud pocket icon
        ctx.save();
        ctx.strokeStyle = `rgba(155, 118, 255, ${(0.42 * fogRatio).toFixed(3)})`;
        ctx.fillStyle = `rgba(92, 62, 185, ${(0.22 * fogRatio).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        const r = gv.tileSize * 0.28;
        ctx.beginPath();
        ctx.arc(cx - r * 0.3, cy, r * 0.72, 0, Math.PI * 2);
        ctx.arc(cx + r * 0.32, cy + r * 0.1, r * 0.62, 0, Math.PI * 2);
        ctx.arc(cx, cy - r * 0.25, r * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (tile.terrain === 'filament' && tile.sourceId === null) {
        // Delicate glowing teal-gold diamond marker indicating +35% Energy yield
        const pulse = 0.55 + 0.45 * Math.sin(sim.time * 2.5 + tile.col + tile.row);
        ctx.save();
        ctx.strokeStyle = `rgba(112, 245, 200, ${(0.55 * pulse).toFixed(3)})`;
        ctx.fillStyle = `rgba(112, 245, 200, ${(0.18 * pulse).toFixed(3)})`;
        ctx.lineWidth = 1.25;
        const r = gv.tileSize * 0.17;
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r, cy);
        ctx.lineTo(cx, cy + r);
        ctx.lineTo(cx - r, cy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Tutorial target pulsing beacon
    if (sim.tutorialActive && (sim.tutorialStep === 0 || sim.tutorialStep === 1)) {
      const target = sim.tutorialTargets[sim.tutorialStep];
      if (target) {
        const tx = gv.x + target.col * gv.tileSize;
        const ty = gv.y + target.row * gv.tileSize;
        const pulse = 0.5 + 0.5 * Math.sin(sim.time * 5.2);
        ctx.save();
        ctx.strokeStyle = `rgba(102, 242, 255, ${(0.65 + 0.35 * pulse).toFixed(3)})`;
        ctx.fillStyle = `rgba(86, 224, 255, ${(0.14 + 0.12 * pulse).toFixed(3)})`;
        ctx.lineWidth = 2.5;
        ctx.fillRect(tx + 2, ty + 2, gv.tileSize - 4, gv.tileSize - 4);
        ctx.strokeRect(tx + 2, ty + 2, gv.tileSize - 4, gv.tileSize - 4);

        // Expanding target ring
        ctx.beginPath();
        ctx.arc(
          tx + gv.tileSize * 0.5,
          ty + gv.tileSize * 0.5,
          gv.tileSize * (0.28 + pulse * 0.18),
          0,
          Math.PI * 2
        );
        ctx.stroke();
        ctx.restore();
      }
    }

    // Hover reticle & placement radius preview
    if (this.hoveredTile && !sim.sectorComplete) {
      const { col, row } = this.hoveredTile;
      const tx = gv.x + col * gv.tileSize;
      const ty = gv.y + row * gv.tileSize;
      const cx = tx + gv.tileSize * 0.5;
      const cy = ty + gv.tileSize * 0.5;

      if (sim.selectedTool === 'scanner') {
        ctx.save();
        ctx.strokeStyle = '#70f5c8';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 2, ty + 2, gv.tileSize - 4, gv.tileSize - 4);
        // Crosshair ticks
        const tick = gv.tileSize * 0.18;
        ctx.beginPath();
        ctx.moveTo(cx - tick, cy);
        ctx.lineTo(cx + tick, cy);
        ctx.moveTo(cx, cy - tick);
        ctx.lineTo(cx, cy + tick);
        ctx.stroke();
        ctx.restore();
      } else {
        const check = sim.canPlace(sim.selectedTool, col, row);
        const spec = SOURCE_SPECS[sim.selectedTool];
        ctx.save();
        ctx.strokeStyle = check.ok ? spec.accentColor : 'rgba(255, 110, 125, 0.8)';
        ctx.fillStyle = check.ok ? 'rgba(86, 224, 255, 0.12)' : 'rgba(255, 90, 110, 0.12)';
        ctx.lineWidth = 2;
        ctx.fillRect(tx + 2, ty + 2, gv.tileSize - 4, gv.tileSize - 4);
        ctx.strokeRect(tx + 2, ty + 2, gv.tileSize - 4, gv.tileSize - 4);

        // Preview target bubble radius
        ctx.setLineDash([6, 5]);
        ctx.globalAlpha = check.ok ? 0.55 : 0.25;
        ctx.beginPath();
        ctx.arc(cx, cy, spec.targetRadius * gv.tileSize, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    // Active spectrometer scanned tile highlight
    if (sim.lastScan) {
      const tx = gv.x + sim.lastScan.col * gv.tileSize;
      const ty = gv.y + sim.lastScan.row * gv.tileSize;
      ctx.save();
      ctx.strokeStyle = 'rgba(112, 245, 200, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(tx + 3, ty + 3, gv.tileSize - 6, gv.tileSize - 6);
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  private drawLightSource(ctx: CanvasRenderingContext2D, src: LightSource, time: number): void {
    const gv = this.gridView;
    const cx = gv.x + (src.col + 0.5) * gv.tileSize;
    const cy = gv.y + (src.row + 0.5) * gv.tileSize;
    const s = gv.tileSize;

    ctx.save();
    ctx.translate(cx, cy);

    if (src.type === 'pop3') {
      // Population III Star Nursery: radiant cyan-white giant star cluster with 4-pt spikes
      const pulse = 1 + Math.sin(time * 4.0 + src.id) * 0.1;
      const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, s * 0.45 * pulse);
      glow.addColorStop(0, 'rgba(255, 255, 255, 1)');
      glow.addColorStop(0.35, 'rgba(118, 240, 255, 0.85)');
      glow.addColorStop(1, 'rgba(40, 160, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.45 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // 4-point diffraction star spikes
      ctx.fillStyle = '#e8fbff';
      const spike = s * 0.34 * pulse;
      const thick = s * 0.055;
      ctx.beginPath();
      ctx.moveTo(0, -spike);
      ctx.quadraticCurveTo(thick, -thick, spike, 0);
      ctx.quadraticCurveTo(thick, thick, 0, spike);
      ctx.quadraticCurveTo(-thick, thick, -spike, 0);
      ctx.quadraticCurveTo(-thick, -thick, 0, -spike);
      ctx.fill();

      // Companion young stars
      ctx.fillStyle = '#fff5cc';
      ctx.beginPath();
      ctx.arc(s * 0.16, -s * 0.13, s * 0.045, 0, Math.PI * 2);
      ctx.arc(-s * 0.17, s * 0.14, s * 0.038, 0, Math.PI * 2);
      ctx.fill();
    } else if (src.type === 'dwarf') {
      // Early Dwarf Galaxy: luminous rotating sapphire spiral galaxy
      const rot = time * 0.55 + src.id;
      const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, s * 0.5);
      glow.addColorStop(0, 'rgba(235, 248, 255, 0.98)');
      glow.addColorStop(0.35, 'rgba(72, 162, 255, 0.72)');
      glow.addColorStop(1, 'rgba(35, 95, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(rot);
      ctx.strokeStyle = 'rgba(130, 215, 255, 0.85)';
      ctx.lineWidth = Math.max(1.8, s * 0.045);
      for (let arm = 0; arm < 2; arm++) {
        ctx.save();
        ctx.rotate(arm * Math.PI);
        ctx.beginPath();
        for (let t = 0; t <= 12; t++) {
          const frac = t / 12;
          const angle = frac * 2.5;
          const rad = frac * s * 0.34;
          const px = Math.cos(angle) * rad;
          const py = Math.sin(angle) * rad * 0.78;
          if (t === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }
      // Bright galactic core
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.09, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Quasar Beacon: blazing relativistic UV jets + violet-sapphire accretion disk
      ctx.save();
      ctx.rotate(src.jetAngle);
      const jetLen = s * 0.85;
      const jetGrad = ctx.createLinearGradient(0, -jetLen, 0, jetLen);
      jetGrad.addColorStop(0, 'rgba(130, 235, 255, 0)');
      jetGrad.addColorStop(0.42, 'rgba(182, 148, 255, 0.85)');
      jetGrad.addColorStop(0.5, 'rgba(255, 255, 255, 1)');
      jetGrad.addColorStop(0.58, 'rgba(182, 148, 255, 0.85)');
      jetGrad.addColorStop(1, 'rgba(130, 235, 255, 0)');
      ctx.strokeStyle = jetGrad;
      ctx.lineWidth = Math.max(2.5, s * 0.07);
      ctx.beginPath();
      ctx.moveTo(0, -jetLen);
      ctx.lineTo(0, jetLen);
      ctx.stroke();

      // Tilted glowing accretion ring
      ctx.strokeStyle = 'rgba(128, 232, 255, 0.92)';
      ctx.lineWidth = Math.max(2, s * 0.055);
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.28, s * 0.11, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Dark event horizon core with white photon ring
      ctx.fillStyle = '#120826';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.085, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawFloatingFX(ctx: CanvasRenderingContext2D, sim: ReionizationSimulation): void {
    const gv = this.gridView;
    ctx.save();
    ctx.font = '700 13px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    for (const fx of sim.floatingFx) {
      const progress = fx.age / fx.duration;
      const alpha = progress < 0.2 ? progress / 0.2 : Math.max(0, 1 - (progress - 0.2) / 0.8);
      const px = gv.x + fx.x * gv.tileSize;
      const py = gv.y + fx.y * gv.tileSize - progress * 28;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(4, 9, 24, 0.82)';
      ctx.fillText(fx.text, px + 1, py + 1);
      ctx.fillStyle = fx.color;
      ctx.fillText(fx.text, px, py);
    }
    ctx.restore();
  }
}
