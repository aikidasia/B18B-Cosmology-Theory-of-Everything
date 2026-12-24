import {
  GALACTIC_YEAR_MYR,
  GALAXY_RADIUS_LY,
  ORBIT_MILESTONES,
  SUN_DISTANCE_LY,
  TARGET_NODES,
} from '../data/astronomy';
import type { AtlasState, TargetNode, TargetView } from '../types';

export interface PanelRect {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  scalePxPerLy: number;
}

export interface RippleEffect {
  view: TargetView;
  xLy: number;
  yLy: number;
  color: string;
  age: number;
  maxAge: number;
}

interface BackgroundStar {
  nx: number;
  ny: number;
  size: number;
  alpha: number;
  twinkleSpeed: number;
  phase: number;
  hue: string;
}

interface DustPuff {
  xLy: number;
  yLy: number;
  rLy: number;
  phase: number;
  speed: number;
  tint: string;
}

export class RadarRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private topDownImg: HTMLImageElement;
  private edgeOnImg: HTMLImageElement;
  private topDownReady = false;
  private edgeOnReady = false;

  private stars: BackgroundStar[] = [];
  private dustPuffs: DustPuff[] = [];
  private ripples: RippleEffect[] = [];

  public topDownRect: PanelRect | null = null;
  public edgeOnRect: PanelRect | null = null;

  private width = 1280;
  private height = 720;
  private dpr = 1;
  private topSafePad = 68;
  private bottomSafePad = 86;

  public hoveredTargetId: string | null = null;
  public cursorReadout: { view: TargetView; xLy: number; yLy: number; distLy: number } | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;

    this.topDownImg = new Image();
    this.topDownImg.onload = () => {
      this.topDownReady = true;
    };
    this.topDownImg.src = 'assets/milkyway_topdown.png';

    this.edgeOnImg = new Image();
    this.edgeOnImg.onload = () => {
      this.edgeOnReady = true;
    };
    this.edgeOnImg.src = 'assets/milkyway_edgeon.png';

    this.initProceduralFields();
    this.resize();
  }

  private initProceduralFields(): void {
    const hues = ['#e0f2fe', '#bae6fd', '#fef3c7', '#ddd6fe', '#ffffff'];
    for (let i = 0; i < 160; i++) {
      this.stars.push({
        nx: Math.random(),
        ny: Math.random(),
        size: 0.7 + Math.random() * 1.6,
        alpha: 0.25 + Math.random() * 0.65,
        twinkleSpeed: 0.8 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
        hue: hues[i % hues.length],
      });
    }

    // Cosmic dust clouds obscuring upper-half Scutum-Centaurus & Outer Arm
    const dustTints = ['rgba(146, 64, 14, 0.42)', 'rgba(120, 53, 15, 0.38)', 'rgba(180, 83, 9, 0.30)'];
    for (let i = 0; i < 24; i++) {
      const angle = Math.PI + (Math.random() * 0.96 + 0.02) * Math.PI; // upper hemisphere
      const dist = 12000 + Math.random() * 34000;
      this.dustPuffs.push({
        xLy: Math.cos(angle) * dist,
        yLy: Math.sin(angle) * dist,
        rLy: 7500 + Math.random() * 8500,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 0.7,
        tint: dustTints[i % dustTints.length],
      });
    }
  }

  public resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    this.width = Math.max(320, Math.floor(rect?.width || window.innerWidth));
    this.height = Math.max(320, Math.floor(rect?.height || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    // Safe HUD bands adapt cleanly to portrait/landscape phones and desktop
    const isShortLandscape = this.height < 460;
    this.topSafePad = isShortLandscape ? 54 : 68;
    this.bottomSafePad = isShortLandscape ? 64 : 84;
  }

  public addRipple(view: TargetView, xLy: number, yLy: number, color: string): void {
    this.ripples.push({ view, xLy, yLy, color, age: 0, maxAge: 1.1 });
  }

  public update(dt: number): void {
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      this.ripples[i].age += dt;
      if (this.ripples[i].age >= this.ripples[i].maxAge) {
        this.ripples.splice(i, 1);
      }
    }
  }

  private computePanels(state: AtlasState): void {
    const padX = this.width < 520 ? 10 : 18;
    const usableX = padX;
    const usableY = this.topSafePad;
    const usableW = Math.max(200, this.width - padX * 2);
    const usableH = Math.max(180, this.height - this.topSafePad - this.bottomSafePad);

    if (state.viewMode === 'topdown') {
      const r = Math.min(usableW, usableH) * 0.45;
      this.topDownRect = {
        x: usableX,
        y: usableY,
        w: usableW,
        h: usableH,
        cx: usableX + usableW * 0.5,
        cy: usableY + usableH * 0.5,
        scalePxPerLy: r / GALAXY_RADIUS_LY,
      };
      this.edgeOnRect = null;
      return;
    }

    if (state.viewMode === 'edgeon') {
      const scaleX = (usableW * 0.44) / GALAXY_RADIUS_LY;
      const scaleY = (usableH * 0.40) / 34000;
      this.edgeOnRect = {
        x: usableX,
        y: usableY,
        w: usableW,
        h: usableH,
        cx: usableX + usableW * 0.5,
        cy: usableY + usableH * 0.5,
        scalePxPerLy: Math.min(scaleX, scaleY),
      };
      this.topDownRect = null;
      return;
    }

    // Dual synchronized view: side-by-side in landscape, stacked in portrait
    const gap = this.width < 520 ? 10 : 14;
    if (usableW >= usableH * 1.05) {
      const leftW = Math.floor((usableW - gap) * 0.58);
      const rightW = usableW - gap - leftW;
      const rTop = Math.min(leftW, usableH) * 0.44;
      this.topDownRect = {
        x: usableX,
        y: usableY,
        w: leftW,
        h: usableH,
        cx: usableX + leftW * 0.5,
        cy: usableY + usableH * 0.52,
        scalePxPerLy: rTop / GALAXY_RADIUS_LY,
      };
      const scaleEdgeX = (rightW * 0.45) / GALAXY_RADIUS_LY;
      const scaleEdgeY = (usableH * 0.39) / 32000;
      this.edgeOnRect = {
        x: usableX + leftW + gap,
        y: usableY,
        w: rightW,
        h: usableH,
        cx: usableX + leftW + gap + rightW * 0.5,
        cy: usableY + usableH * 0.52,
        scalePxPerLy: Math.min(scaleEdgeX, scaleEdgeY),
      };
    } else {
      const topH = Math.floor((usableH - gap) * 0.57);
      const botH = usableH - gap - topH;
      const rTop = Math.min(usableW, topH) * 0.43;
      this.topDownRect = {
        x: usableX,
        y: usableY,
        w: usableW,
        h: topH,
        cx: usableX + usableW * 0.5,
        cy: usableY + topH * 0.53,
        scalePxPerLy: rTop / GALAXY_RADIUS_LY,
      };
      const scaleEdgeX = (usableW * 0.44) / GALAXY_RADIUS_LY;
      const scaleEdgeY = (botH * 0.38) / 30000;
      this.edgeOnRect = {
        x: usableX,
        y: usableY + topH + gap,
        w: usableW,
        h: botH,
        cx: usableX + usableW * 0.5,
        cy: usableY + topH + gap + botH * 0.53,
        scalePxPerLy: Math.min(scaleEdgeX, scaleEdgeY),
      };
    }
  }

  public getOrbitSunLy(myr: number): { xLy: number; yLy: number; zLy: number } {
    // 0 Myr = Today at bottom (0, +26,000 ly); orbits clockwise around Sgr A*
    const angle = Math.PI * 0.5 + (myr / GALACTIC_YEAR_MYR) * Math.PI * 2;
    const xLy = Math.cos(angle) * SUN_DISTANCE_LY;
    const yLy = Math.sin(angle) * SUN_DISTANCE_LY;
    // Sun bobs gently above & below the disk ~3.5 times per Galactic Year (~250 ly amplitude, exaggerated slightly for edge-on visibility)
    const zLy = Math.sin((myr / GALACTIC_YEAR_MYR) * Math.PI * 7) * 1800;
    return { xLy, yLy, zLy };
  }

  public screenToGalactic(
    px: number,
    py: number,
  ): { view: TargetView; xLy: number; yLy: number; distLy: number } | null {
    if (
      this.topDownRect &&
      px >= this.topDownRect.x &&
      px <= this.topDownRect.x + this.topDownRect.w &&
      py >= this.topDownRect.y &&
      py <= this.topDownRect.y + this.topDownRect.h
    ) {
      const xLy = (px - this.topDownRect.cx) / this.topDownRect.scalePxPerLy;
      const yLy = (py - this.topDownRect.cy) / this.topDownRect.scalePxPerLy;
      return { view: 'topdown', xLy, yLy, distLy: Math.hypot(xLy, yLy) };
    }
    if (
      this.edgeOnRect &&
      px >= this.edgeOnRect.x &&
      px <= this.edgeOnRect.x + this.edgeOnRect.w &&
      py >= this.edgeOnRect.y &&
      py <= this.edgeOnRect.y + this.edgeOnRect.h
    ) {
      const xLy = (px - this.edgeOnRect.cx) / this.edgeOnRect.scalePxPerLy;
      const yLy = (py - this.edgeOnRect.cy) / this.edgeOnRect.scalePxPerLy;
      return { view: 'edgeon', xLy, yLy, distLy: Math.hypot(xLy, yLy) };
    }
    return null;
  }

  public findTargetAtScreen(
    px: number,
    py: number,
    state: AtlasState,
    isTouch: boolean,
  ): TargetNode | null {
    const pos = this.screenToGalactic(px, py);
    if (!pos) return null;

    const minPixelHit = isTouch ? 42 : 30;
    const rect = pos.view === 'topdown' ? this.topDownRect : this.edgeOnRect;
    if (!rect) return null;

    let best: TargetNode | null = null;
    let bestDistPx = Infinity;

    for (const target of TARGET_NODES) {
      if (target.view !== pos.view) continue;
      if (target.missionIndex > state.missionIndex) continue;
      const tx = rect.cx + target.xLy * rect.scalePxPerLy;
      const ty = rect.cy + target.yLy * rect.scalePxPerLy;
      const distPx = Math.hypot(px - tx, py - ty);
      const tolPx = Math.max(minPixelHit, target.toleranceLy * rect.scalePxPerLy);
      if (distPx <= tolPx && distPx < bestDistPx) {
        best = target;
        bestDistPx = distPx;
      }
    }
    return best;
  }

  public render(state: AtlasState): void {
    this.computePanels(state);

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Deep cosmos backdrop
    const bgGrad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.45,
      40,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.85,
    );
    bgGrad.addColorStop(0, '#071127');
    bgGrad.addColorStop(0.6, '#040814');
    bgGrad.addColorStop(1, '#02040a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle twinkling background stars
    for (const s of this.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(state.time * s.twinkleSpeed + s.phase);
      ctx.globalAlpha = s.alpha * twinkle;
      ctx.fillStyle = s.hue;
      ctx.beginPath();
      ctx.arc(s.nx * this.width, s.ny * this.height, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (this.topDownRect) {
      this.renderTopDownPanel(ctx, this.topDownRect, state);
    }
    if (this.edgeOnRect) {
      this.renderEdgeOnPanel(ctx, this.edgeOnRect, state);
    }

    ctx.restore();
  }

  private drawPanelBackground(ctx: CanvasRenderingContext2D, rect: PanelRect): void {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 9, 22, 0.72)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 1.2;
    this.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawPanelHeader(
    ctx: CanvasRenderingContext2D,
    rect: PanelRect,
    title: string,
    subtitle: string,
    accent: string,
  ): void {
    ctx.save();
    // Crisp panel header pill rendered above the galaxy art
    ctx.fillStyle = 'rgba(6, 14, 32, 0.9)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.lineWidth = 1;
    const pillW = Math.min(rect.w - 20, 232);
    this.roundRect(ctx, rect.x + 10, rect.y + 8, pillW, 24, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(rect.x + 22, rect.y + 20, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#f1f5f9';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, rect.x + 32, rect.y + 20);

    if (rect.w > 340) {
      ctx.font = '400 10px "Space Mono", monospace';
      ctx.fillStyle = '#cbd5e1';
      ctx.textAlign = 'right';
      ctx.fillText(subtitle, rect.x + rect.w - 14, rect.y + 20);
    }
    ctx.restore();
  }

  private renderTopDownPanel(
    ctx: CanvasRenderingContext2D,
    rect: PanelRect,
    state: AtlasState,
  ): void {
    this.drawPanelBackground(ctx, rect);

    ctx.save();
    this.roundRect(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 13);
    ctx.clip();

    const maxR = GALAXY_RADIUS_LY * rect.scalePxPerLy;

    // Luminous Milky Way raster art blended seamlessly
    if (this.topDownReady) {
      ctx.save();
      ctx.globalAlpha = 0.86;
      const imgSize = maxR * 2.24;
      ctx.drawImage(
        this.topDownImg,
        rect.cx - imgSize * 0.5,
        rect.cy - imgSize * 0.5,
        imgSize,
        imgSize,
      );
      ctx.restore();
    } else {
      // Soft procedural fallback glow
      const glow = ctx.createRadialGradient(rect.cx, rect.cy, 6, rect.cx, rect.cy, maxR);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
      glow.addColorStop(0.35, 'rgba(56, 189, 248, 0.25)');
      glow.addColorStop(1, 'rgba(4, 9, 22, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(rect.cx, rect.cy, maxR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Polar radar distance rings (10k - 50k ly)
    ctx.lineWidth = 1;
    for (let ly = 10000; ly <= 50000; ly += 10000) {
      const r = ly * rect.scalePxPerLy;
      ctx.strokeStyle = ly === 30000 ? 'rgba(56, 189, 248, 0.24)' : 'rgba(56, 189, 248, 0.14)';
      ctx.beginPath();
      ctx.arc(rect.cx, rect.cy, r, 0, Math.PI * 2);
      ctx.stroke();

      if (rect.w > 280) {
        ctx.font = '400 10px "Space Mono", monospace';
        ctx.fillStyle = 'rgba(148, 163, 184, 0.78)';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`${ly / 1000}k ly`, rect.cx + 4, rect.cy - r + 12);
      }
    }

    // Galactic coordinate crosshairs
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(rect.cx - maxR, rect.cy);
    ctx.lineTo(rect.cx + maxR, rect.cy);
    ctx.moveTo(rect.cx, rect.cy - maxR);
    ctx.lineTo(rect.cx, rect.cy + maxR);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rotating luminous radar sweep
    ctx.save();
    ctx.translate(rect.cx, rect.cy);
    ctx.rotate(state.radarAngle);
    const sweepGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, maxR);
    sweepGrad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    sweepGrad.addColorStop(1, 'rgba(56, 189, 248, 0.02)');
    ctx.fillStyle = sweepGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, maxR, -0.34, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(maxR, 0);
    ctx.stroke();
    ctx.restore();

    // Central Bar overlay once Sgr A* is plotted
    if (state.plottedIds.includes('sgr-a')) {
      ctx.save();
      ctx.translate(rect.cx, rect.cy);
      ctx.rotate(-0.48); // ~28 deg Milky Way bar tilt
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        13500 * rect.scalePxPerLy,
        4800 * rect.scalePxPerLy,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 21-cm Spiral Arm guide curves as arms are mapped
    this.drawSpiralArmArc(
      ctx,
      rect,
      state.plottedIds.includes('sagittarius-arm'),
      -0.3,
      1.6,
      14000,
      25000,
      '#60a5fa',
    );
    this.drawSpiralArmArc(
      ctx,
      rect,
      state.plottedIds.includes('perseus-arm'),
      0.2,
      2.2,
      24000,
      39000,
      '#818cf8',
    );
    this.drawSpiralArmArc(
      ctx,
      rect,
      state.plottedIds.includes('scutum-arm'),
      2.6,
      4.5,
      15000,
      28000,
      '#f472b6',
    );
    this.drawSpiralArmArc(
      ctx,
      rect,
      state.plottedIds.includes('outer-arm'),
      3.9,
      5.8,
      30000,
      45000,
      '#22d3ee',
    );

    // 26,000 ly Galactic Orbit circle & animated Earth/Sun position
    const earthPlotted = state.plottedIds.includes('earth-orion');
    if (earthPlotted) {
      const orbitR = SUN_DISTANCE_LY * rect.scalePxPerLy;
      ctx.save();
      ctx.strokeStyle = state.orbit.enabled
        ? 'rgba(56, 189, 248, 0.68)'
        : 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = state.orbit.enabled ? 2 : 1.2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(rect.cx, rect.cy, orbitR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw traced progress arc along the 230 Myr orbit
      if (state.orbit.enabled && state.orbit.myr > 0) {
        const startAngle = Math.PI * 0.5;
        const endAngle = startAngle + (state.orbit.myr / GALACTIC_YEAR_MYR) * Math.PI * 2;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(rect.cx, rect.cy, orbitR, startAngle, endAngle);
        ctx.stroke();
      }

      // Orbit milestone pips when orbit mode is unlocked
      if (state.orbit.enabled) {
        for (const m of ORBIT_MILESTONES) {
          if (m.myr === 230) continue; // same point as 0
          const pos = this.getOrbitSunLy(m.myr);
          const mx = rect.cx + pos.xLy * rect.scalePxPerLy;
          const my = rect.cy + pos.yLy * rect.scalePxPerLy;
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(mx, my, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Current Sun position along orbit
      const sunPos = this.getOrbitSunLy(state.orbit.enabled ? state.orbit.myr : 0);
      const sx = rect.cx + sunPos.xLy * rect.scalePxPerLy;
      const sy = rect.cy + sunPos.yLy * rect.scalePxPerLy;

      // Local Supernova Bubble around Sun (slightly magnified for K-12 clarity)
      if (state.plottedIds.includes('local-bubble')) {
        const bubbleR = Math.max(14, 4800 * rect.scalePxPerLy);
        const bGrad = ctx.createRadialGradient(sx, sy, 2, sx, sy, bubbleR);
        bGrad.addColorStop(0, 'rgba(52, 211, 153, 0.08)');
        bGrad.addColorStop(0.75, 'rgba(52, 211, 153, 0.25)');
        bGrad.addColorStop(1, 'rgba(52, 211, 153, 0.0)');
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, bubbleR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(sx, sy, bubbleR * 0.88, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Gaia Parallax triangulation rays from Earth to Sgr A* & nearby stars
      if (state.missionIndex <= 1) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(rect.cx, rect.cy);
        ctx.stroke();
      }

      // Glowing Sun / Earth dot
      const sunGlow = ctx.createRadialGradient(sx, sy, 1, sx, sy, 14);
      sunGlow.addColorStop(0, '#ffffff');
      sunGlow.addColorStop(0.35, '#38bdf8');
      sunGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sx, sy, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Cosmic Dust Storm interference clouds (Mission 3 until cleared)
    if (state.dustStorm.active && !state.dustStorm.cleared) {
      const opacityFactor = Math.max(0.08, 1 - state.dustStorm.lockQuality * 0.92);
      ctx.save();
      for (const puff of this.dustPuffs) {
        const driftX = Math.sin(state.time * puff.speed + puff.phase) * 1600;
        const driftY = Math.cos(state.time * puff.speed * 0.8 + puff.phase) * 1200;
        const px = rect.cx + (puff.xLy + driftX) * rect.scalePxPerLy;
        const py = rect.cy + (puff.yLy + driftY) * rect.scalePxPerLy;
        const pr = puff.rLy * rect.scalePxPerLy;

        const dGrad = ctx.createRadialGradient(px, py, pr * 0.1, px, py, pr);
        dGrad.addColorStop(0, puff.tint);
        dGrad.addColorStop(1, 'rgba(69, 26, 3, 0)');
        ctx.globalAlpha = opacityFactor;
        ctx.fillStyle = dGrad;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = opacityFactor;
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#fbbf24';
      ctx.textAlign = 'center';
      ctx.fillText(
        '⚠ COSMIC DUST STORM — TUNE 21-CM RADIO TO PIERCE',
        rect.cx,
        rect.cy - maxR * 0.42,
      );
      ctx.restore();
    }

    // Draw Top-Down targets & plotted labels
    this.renderTargetsForView(ctx, rect, 'topdown', state);
    this.renderRipples(ctx, rect, 'topdown');

    // Bottom-left coordinate readout
    if (this.cursorReadout && this.cursorReadout.view === 'topdown') {
      this.drawCoordBadge(
        ctx,
        rect.x + 12,
        rect.y + rect.h - 14,
        `DIST FROM SGR A*: ${Math.round(this.cursorReadout.distLy).toLocaleString()} ly`,
      );
    }

    ctx.restore();
    this.drawPanelHeader(
      ctx,
      rect,
      'TOP-DOWN GALACTIC PLANE',
      'SCALE: 10,000 ly / RING',
      '#38bdf8',
    );
  }

  private renderEdgeOnPanel(
    ctx: CanvasRenderingContext2D,
    rect: PanelRect,
    state: AtlasState,
  ): void {
    this.drawPanelBackground(ctx, rect);

    ctx.save();
    this.roundRect(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 13);
    ctx.clip();

    const diskHalfW = GALAXY_RADIUS_LY * rect.scalePxPerLy;

    // Edge-On Milky Way raster art
    if (this.edgeOnReady) {
      ctx.save();
      ctx.globalAlpha = 0.92;
      const drawW = diskHalfW * 2.25;
      const drawH = drawW * (this.edgeOnImg.height / Math.max(1, this.edgeOnImg.width));
      ctx.drawImage(
        this.edgeOnImg,
        rect.cx - drawW * 0.5,
        rect.cy - drawH * 0.5,
        drawW,
        drawH,
      );
      ctx.restore();
    }

    // Horizontal galactic midplane & ±25k ly altitude lines
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.18)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    for (const zLy of [-25000, 0, 25000]) {
      const y = rect.cy + zLy * rect.scalePxPerLy;
      ctx.beginPath();
      ctx.moveTo(rect.x + 12, y);
      ctx.lineTo(rect.x + rect.w - 12, y);
      ctx.stroke();

      ctx.font = '400 10px "Space Mono", monospace';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      const label = zLy === 0 ? '0 ly (DISK)' : `${zLy < 0 ? '+' : '-'}${Math.abs(zLy) / 1000}k ly`;
      ctx.fillText(label, rect.x + 14, y - 3);
    }
    ctx.setLineDash([]);

    // Giant Gamma-Ray Fermi Bubbles (above & below Sgr A*)
    const northPlotted = state.plottedIds.includes('fermi-north');
    const southPlotted = state.plottedIds.includes('fermi-south');
    const showHint = state.missionIndex >= 3;

    if (showHint || northPlotted) {
      this.drawFermiBubbleLobe(ctx, rect, -1, northPlotted ? 1 : 0.34, state.time);
    }
    if (showHint || southPlotted) {
      this.drawFermiBubbleLobe(ctx, rect, 1, southPlotted ? 1 : 0.34, state.time);
    }

    // Synchronized Sun position in Edge-On view!
    if (state.plottedIds.includes('earth-orion')) {
      const sunPos = this.getOrbitSunLy(state.orbit.enabled ? state.orbit.myr : 0);
      // Map top-down radius/x onto edge-on disk: at 0 Myr show Sun at +26k ly right of center, moving smoothly during orbit
      const edgeX = state.orbit.enabled
        ? Math.sin((state.orbit.myr / GALACTIC_YEAR_MYR) * Math.PI * 2 + Math.PI * 0.5) *
          SUN_DISTANCE_LY
        : SUN_DISTANCE_LY;
      const sx = rect.cx + edgeX * rect.scalePxPerLy;
      const sy = rect.cy + sunPos.zLy * rect.scalePxPerLy;

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 16);
      ctx.lineTo(sx, sy + 16);
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#7dd3fc';
      ctx.textAlign = 'center';
      ctx.fillText('SUN', sx, sy - 20);
    }

    // Sgr A* core dot in Edge-On view
    if (state.plottedIds.includes('sgr-a')) {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(rect.cx, rect.cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Edge-On targets
    this.renderTargetsForView(ctx, rect, 'edgeon', state);
    this.renderRipples(ctx, rect, 'edgeon');

    if (this.cursorReadout && this.cursorReadout.view === 'edgeon') {
      const altLy = Math.round(-this.cursorReadout.yLy);
      this.drawCoordBadge(
        ctx,
        rect.x + 12,
        rect.y + rect.h - 14,
        `ALTITUDE: ${altLy >= 0 ? '+' : ''}${altLy.toLocaleString()} ly`,
      );
    }

    ctx.restore();
    this.drawPanelHeader(
      ctx,
      rect,
      'EDGE-ON CROSS-SECTION',
      'DISK + FERMI BUBBLES (±25k ly)',
      '#e879f9',
    );
  }

  private drawFermiBubbleLobe(
    ctx: CanvasRenderingContext2D,
    rect: PanelRect,
    dir: -1 | 1,
    intensity: number,
    time: number,
  ): void {
    const lobeCenterY = rect.cy + dir * 14500 * rect.scalePxPerLy;
    const rx = 11500 * rect.scalePxPerLy;
    const ry = 13500 * rect.scalePxPerLy;
    const pulse = 1 + Math.sin(time * 2.2 + (dir === -1 ? 0 : Math.PI)) * 0.03;

    ctx.save();
    const grad = ctx.createRadialGradient(
      rect.cx,
      lobeCenterY,
      rx * 0.15,
      rect.cx,
      lobeCenterY,
      ry * 1.15,
    );
    grad.addColorStop(0, `rgba(232, 121, 249, ${0.42 * intensity})`);
    grad.addColorStop(0.55, `rgba(168, 85, 247, ${0.26 * intensity})`);
    grad.addColorStop(1, 'rgba(88, 28, 135, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(rect.cx, lobeCenterY, rx * pulse, ry * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(240, 171, 252, ${0.72 * intensity})`;
    ctx.lineWidth = intensity > 0.8 ? 1.8 : 1.2;
    ctx.setLineDash(intensity > 0.8 ? [] : [5, 5]);
    ctx.beginPath();
    ctx.ellipse(rect.cx, lobeCenterY, rx * 0.92 * pulse, ry * 0.92 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  private drawSpiralArmArc(
    ctx: CanvasRenderingContext2D,
    rect: PanelRect,
    revealed: boolean,
    startTheta: number,
    endTheta: number,
    rStartLy: number,
    rEndLy: number,
    color: string,
  ): void {
    if (!revealed) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.62;
    ctx.lineWidth = 3;
    ctx.beginPath();
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const theta = startTheta + (endTheta - startTheta) * t;
      const r = (rStartLy + (rEndLy - rStartLy) * t) * rect.scalePxPerLy;
      const x = rect.cx + Math.cos(theta) * r;
      const y = rect.cy + Math.sin(theta) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  private renderTargetsForView(
    ctx: CanvasRenderingContext2D,
    rect: PanelRect,
    view: TargetView,
    state: AtlasState,
  ): void {
    if (state.screen === 'title') return;
    for (const target of TARGET_NODES) {
      if (target.view !== view) continue;
      if (target.missionIndex > state.missionIndex) continue;

      const isPlotted = state.plottedIds.includes(target.id);
      const isDustBlocked = Boolean(
        target.requiresDustClear && state.dustStorm.active && !state.dustStorm.cleared,
      );
      const x = rect.cx + target.xLy * rect.scalePxPerLy;
      const y = rect.cy + target.yLy * rect.scalePxPerLy;

      if (isPlotted) {
        // Clean pinned astronomical atlas marker
        ctx.save();
        ctx.fillStyle = target.color;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = target.color;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;

        const labelOffsetY = target.id === 'local-bubble' ? 20 : -16;
        this.drawLabelPill(ctx, x, y + labelOffsetY, target.shortName, target.color, true);
        ctx.restore();
      } else if (!isDustBlocked) {
        // Pulsing active target beacon
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 4.2);
        const hovered = this.hoveredTargetId === target.id;
        const rOuter = (hovered ? 22 : 16) + pulse * 7;

        ctx.save();
        ctx.strokeStyle = target.color;
        ctx.lineWidth = hovered ? 2.6 : 2;
        ctx.globalAlpha = 0.45 + pulse * 0.5;
        ctx.beginPath();
        ctx.arc(x, y, rOuter, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = 0.95;
        ctx.fillStyle = target.color;
        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0, Math.PI * 2);
        ctx.fill();

        // Crosshair ticks
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(x - 11, y);
        ctx.lineTo(x - 6, y);
        ctx.moveTo(x + 6, y);
        ctx.lineTo(x + 11, y);
        ctx.moveTo(x, y - 11);
        ctx.lineTo(x, y - 6);
        ctx.moveTo(x, y + 6);
        ctx.lineTo(x, y + 11);
        ctx.stroke();

        const tag =
          target.tool === 'parallax'
            ? `PLOT: ${target.shortName}`
            : target.tool === 'radio21cm'
              ? `21cm: ${target.shortName}`
              : target.tool === 'gamma'
                ? `γ-RAY: ${target.shortName}`
                : `LOCK: ${target.shortName}`;
        this.drawLabelPill(ctx, x, y + 24, tag, target.color, false);
        ctx.restore();
      }
    }
  }

  private drawLabelPill(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    text: string,
    accent: string,
    subtle: boolean,
  ): void {
    ctx.save();
    ctx.font = subtle
      ? '600 11px "Chakra Petch", sans-serif'
      : '700 11px "Chakra Petch", sans-serif';
    const w = ctx.measureText(text).width + 14;
    const h = 20;
    const left = x - w * 0.5;
    const top = y - h * 0.5;

    ctx.fillStyle = subtle ? 'rgba(4, 10, 24, 0.78)' : 'rgba(10, 22, 46, 0.92)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = subtle ? 0.9 : 1.4;
    this.roundRect(ctx, left, top, w, h, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = subtle ? '#e2e8f0' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  private drawCoordBadge(ctx: CanvasRenderingContext2D, x: number, y: number, text: string): void {
    ctx.save();
    ctx.font = '400 10px "Space Mono", monospace';
    const w = ctx.measureText(text).width + 14;
    ctx.fillStyle = 'rgba(4, 10, 24, 0.84)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1;
    this.roundRect(ctx, x, y - 18, w, 20, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#bae6fd';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 7, y - 8);
    ctx.restore();
  }

  private renderRipples(ctx: CanvasRenderingContext2D, rect: PanelRect, view: TargetView): void {
    for (const r of this.ripples) {
      if (r.view !== view) continue;
      const t = r.age / r.maxAge;
      const x = rect.cx + r.xLy * rect.scalePxPerLy;
      const y = rect.cy + r.yLy * rect.scalePxPerLy;
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = (1 - t) * 0.85;
      ctx.lineWidth = 2.4 * (1 - t) + 0.5;
      ctx.beginPath();
      ctx.arc(x, y, 8 + t * 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
}
