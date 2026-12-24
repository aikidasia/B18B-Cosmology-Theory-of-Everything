import {
  CONSTRAINTS,
  LOG_F_MAX,
  LOG_F_MIN,
  LOG_M_MAX,
  LOG_M_MIN,
  MASS_ANCHORS,
  VIABLE_WINDOW,
  describeMassComparison,
  formatDarkMatterPercent,
  formatPowerOfTen,
  getRulingConstraints,
  isInViableAsteroidWindow,
} from './data/constraints';
import type { ConstraintId, ProbePoint } from './types';

export interface PlotRect {
  left: number;
  top: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

export interface RenderState {
  time: number;
  activeConstraints: Set<ConstraintId>;
  revealProgress: Record<ConstraintId, number>;
  hoverLog: { logM: number; logF: number } | null;
  probe: ProbePoint | null;
  highlightWindow: boolean;
  isTitleScreen: boolean;
  isCoarsePointer: boolean;
}

interface StarParticle {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
}

export class ExclusionPlotRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private bgImage: HTMLImageElement | null = null;
  private bgLoaded = false;
  private width = 800;
  private height = 500;
  private dpr = 1;
  private plotRect: PlotRect = { left: 72, top: 44, width: 680, height: 380, right: 752, bottom: 424 };
  private readonly stars: StarParticle[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;

    // Subtle ambient star particles for cosmic observatory feel
    for (let i = 0; i < 42; i++) {
      this.stars.push({
        x: ((i * 73.13) % 100) / 100,
        y: ((i * 41.77 + 17) % 100) / 100,
        r: 0.7 + (i % 3) * 0.45,
        phase: i * 1.17,
        speed: 0.6 + (i % 4) * 0.25,
      });
    }

    const img = new Image();
    img.src = 'assets/bg_observatory.png';
    img.onload = () => {
      this.bgImage = img;
      this.bgLoaded = true;
    };
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(260, Math.floor(rect.width));
    const h = Math.max(200, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);

    const compact = w < 520 || h < 340;
    const padLeft = compact ? 54 : 74;
    const padRight = compact ? 16 : 26;
    const padTop = compact ? 44 : 56;
    const padBottom = compact ? 50 : 62;

    const plotW = Math.max(120, w - padLeft - padRight);
    const plotH = Math.max(100, h - padTop - padBottom);
    this.plotRect = {
      left: padLeft,
      top: padTop,
      width: plotW,
      height: plotH,
      right: padLeft + plotW,
      bottom: padTop + plotH,
    };
  }

  public getPlotRect(): PlotRect {
    return this.plotRect;
  }

  public logToScreen(logM: number, logF: number): { x: number; y: number } {
    const { left, top, width, height } = this.plotRect;
    const nx = (logM - LOG_M_MIN) / (LOG_M_MAX - LOG_M_MIN);
    const ny = (LOG_F_MAX - logF) / (LOG_F_MAX - LOG_F_MIN);
    return {
      x: left + nx * width,
      y: top + ny * height,
    };
  }

  public screenToLog(px: number, py: number): { logM: number; logF: number } | null {
    const { left, top, width, height, right, bottom } = this.plotRect;
    if (px < left || px > right || py < top || py > bottom) return null;
    const nx = (px - left) / width;
    const ny = (py - top) / height;
    const logM = LOG_M_MIN + nx * (LOG_M_MAX - LOG_M_MIN);
    const logF = LOG_F_MAX - ny * (LOG_F_MAX - LOG_F_MIN);
    return {
      logM: Math.max(LOG_M_MIN, Math.min(LOG_M_MAX, logM)),
      logF: Math.max(LOG_F_MIN, Math.min(LOG_F_MAX, logF)),
    };
  }

  public render(state: RenderState): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    this.drawBackdrop(ctx, state.time);
    this.drawPlotFrameAndGrid(ctx, state);
    this.drawExclusionCurves(ctx, state);

    if (state.highlightWindow || state.isTitleScreen) {
      this.drawViableWindowHighlight(ctx, state.time, state.isTitleScreen);
    }

    this.drawScaleAnchors(ctx);

    if (!state.isTitleScreen && state.probe) {
      this.drawProbeMarker(ctx, state.probe, state.time);
    }

    if (!state.isTitleScreen && state.hoverLog) {
      this.drawCrosshair(ctx, state.hoverLog.logM, state.hoverLog.logF, state.activeConstraints);
    }

    ctx.restore();
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, time: number): void {
    const w = this.width;
    const h = this.height;

    // Deep dark-indigo base
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#070b1c');
    grad.addColorStop(0.55, '#0b122b');
    grad.addColorStop(1, '#080d22');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle observatory cosmic backdrop image blended softly
    if (this.bgLoaded && this.bgImage) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      const imgAspect = this.bgImage.width / this.bgImage.height;
      const viewAspect = w / h;
      let drawW = w;
      let drawH = h;
      let drawX = 0;
      let drawY = 0;
      if (viewAspect > imgAspect) {
        drawH = w / imgAspect;
        drawY = (h - drawH) * 0.5;
      } else {
        drawW = h * imgAspect;
        drawX = (w - drawW) * 0.5;
      }
      ctx.drawImage(this.bgImage, drawX, drawY, drawW, drawH);
      ctx.restore();
    }

    // Subtle twinkling stars
    for (const s of this.stars) {
      const alpha = 0.16 + 0.22 * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));
      ctx.fillStyle = `rgba(186, 224, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawPlotFrameAndGrid(ctx: CanvasRenderingContext2D, _state: RenderState): void {
    const { left, top, width, height, right, bottom } = this.plotRect;
    const compact = this.width < 520 || this.height < 340;

    // Plot interior dark plate
    ctx.fillStyle = 'rgba(8, 14, 34, 0.84)';
    ctx.fillRect(left, top, width, height);

    // Vertical gridlines (every 2 decades, or every 4 on very narrow screens)
    const xStep = this.width < 460 ? 4 : 2;
    ctx.font = `${compact ? 10 : 12}px "SpaceMono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    for (let m = LOG_M_MIN; m <= LOG_M_MAX; m += 1) {
      const { x } = this.logToScreen(m, LOG_F_MIN);
      const isMajor = (m - LOG_M_MIN) % xStep === 0;
      ctx.strokeStyle = isMajor ? 'rgba(99, 132, 220, 0.22)' : 'rgba(99, 132, 220, 0.08)';
      ctx.lineWidth = isMajor ? 1 : 0.75;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, bottom);
      ctx.stroke();

      if (isMajor) {
        ctx.fillStyle = '#9db4e6';
        this.drawPowerOfTen(ctx, m, x, bottom + 7, compact ? 10 : 12);
      }
    }

    // Horizontal gridlines (every decade of f_PBH: 10^-4 .. 10^0)
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const yLabels: Record<number, string> = {
      0: '100%',
      [-1]: '10%',
      [-2]: '1%',
      [-3]: '0.1%',
      [-4]: '0.01%',
    };

    for (let f = LOG_F_MIN; f <= LOG_F_MAX; f += 1) {
      const { y } = this.logToScreen(LOG_M_MIN, f);
      const isTop = f === 0;
      ctx.strokeStyle = isTop ? 'rgba(16, 185, 129, 0.55)' : 'rgba(99, 132, 220, 0.22)';
      ctx.lineWidth = isTop ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();

      ctx.fillStyle = isTop ? '#6ee7b7' : '#9db4e6';
      ctx.fillText(yLabels[f] ?? `10^${f}`, left - 8, y);
    }

    // Plot outer border
    ctx.strokeStyle = 'rgba(130, 165, 255, 0.48)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(left, top, width, height);

    // X-axis title
    ctx.fillStyle = '#cfe0ff';
    ctx.font = `700 ${compact ? 11 : 13}px "ChakraPetch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('Primordial Black Hole Mass (grams)', left + width * 0.5, this.height - (compact ? 6 : 10));

    // Y-axis title (rotated)
    ctx.save();
    ctx.translate(compact ? 13 : 18, top + height * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#cfe0ff';
    ctx.fillText(compact ? 'Dark Matter f_PBH' : 'Dark Matter Fraction (f_PBH)', 0, 0);
    ctx.restore();

    // Top 100% DM reference caption positioned cleanly above the scale anchors row
    ctx.font = `700 ${compact ? 10 : 11}px "ChakraPetch", sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#6ee7b7';
    ctx.fillText('Top Line: f_PBH = 1 (100% of Dark Matter)', right, top - (compact ? 22 : 27));
  }

  private drawExclusionCurves(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const { left, top, width, height } = this.plotRect;
    const compact = this.width < 520 || this.height < 340;

    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, width, height);
    ctx.clip();

    for (const c of CONSTRAINTS) {
      const progress = state.isTitleScreen ? 0.85 : state.revealProgress[c.id];
      if (progress <= 0.01) continue;

      const pts = c.points.map((p) => {
        const sp = this.logToScreen(p.logM, p.logF);
        // Animate dropping down from top edge (logF = 0)
        const animatedY = top + (sp.y - top) * progress;
        return { x: sp.x, y: animatedY };
      });

      if (pts.length < 2) continue;

      // Build closed polygon up to top edge (f_PBH = 1)
      ctx.beginPath();
      ctx.moveTo(pts[0].x, top);
      for (const pt of pts) {
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.lineTo(pts[pts.length - 1].x, top);
      ctx.closePath();

      // Translucent fill
      ctx.save();
      ctx.globalAlpha = state.isTitleScreen ? 0.55 : progress;
      ctx.fillStyle = c.fillRgba;
      ctx.fill();

      // Crisp diagonal hatching inside the excluded polygon
      ctx.clip();
      ctx.strokeStyle = c.hatchRgba;
      ctx.lineWidth = 1;
      const minX = pts[0].x;
      const maxX = pts[pts.length - 1].x;
      const spacing = compact ? 12 : 14;
      ctx.beginPath();
      for (let x = minX - height; x < maxX + height; x += spacing) {
        ctx.moveTo(x, top);
        ctx.lineTo(x + height, top + height);
      }
      ctx.stroke();
      ctx.restore();

      // Glowing boundary curve stroke
      ctx.save();
      ctx.globalAlpha = state.isTitleScreen ? 0.72 : progress;
      ctx.strokeStyle = c.color;
      ctx.lineWidth = compact ? 2 : 2.6;
      ctx.shadowColor = c.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
      ctx.restore();

      // Clean label inside the shaded region when fully revealed (clamped so it never clips)
      if (progress > 0.65 && !state.isTitleScreen) {
        const midPt = pts[Math.floor(pts.length * 0.45)];
        const rawLabelX =
          c.id === 'hawking'
            ? (pts[0].x + pts[pts.length - 1].x) * 0.48
            : c.id === 'cmb'
              ? (pts[0].x + pts[pts.length - 1].x) * 0.52
              : midPt.x;
        const labelY = top + Math.min(height * 0.34, Math.max(26, (midPt.y - top) * 0.45));

        ctx.save();
        ctx.globalAlpha = Math.min(1, (progress - 0.5) * 2);
        ctx.font = `700 ${compact ? 10 : 11.5}px "ChakraPetch", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const badgeLabels: Record<ConstraintId, string> = {
          hawking: 'HAWKING',
          microlensing: 'MICROLENSING',
          cmb: 'CMB (PLANCK)',
        };
        const text = badgeLabels[c.id];
        const metrics = ctx.measureText(text);
        const padX = 7;
        const boxW = metrics.width + padX * 2;
        const boxH = compact ? 18 : 22;
        const labelX = Math.max(left + boxW / 2 + 6, Math.min(left + width - boxW / 2 - 6, rawLabelX));

        ctx.fillStyle = 'rgba(7, 11, 28, 0.86)';
        ctx.strokeStyle = c.color;
        ctx.lineWidth = 1;
        this.roundRect(ctx, labelX - boxW / 2, labelY - boxH / 2, boxW, boxH, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.fillText(text, labelX, labelY + 0.5);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private drawViableWindowHighlight(ctx: CanvasRenderingContext2D, time: number, subtle: boolean): void {
    const { top, height } = this.plotRect;
    const compact = this.width < 520 || this.height < 340;
    const pLeft = this.logToScreen(VIABLE_WINDOW.logMMin, LOG_F_MAX);
    const pRight = this.logToScreen(VIABLE_WINDOW.logMMax, VIABLE_WINDOW.logFMinForFullDM);
    const w = pRight.x - pLeft.x;
    const h = Math.max(36, pRight.y - top);
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.2);

    ctx.save();
    // Subtle full-column emerald guide
    const colGrad = ctx.createLinearGradient(0, top, 0, top + height);
    colGrad.addColorStop(0, `rgba(16, 185, 129, ${(subtle ? 0.14 : 0.24 + pulse * 0.12).toFixed(3)})`);
    colGrad.addColorStop(0.45, `rgba(16, 185, 129, ${(subtle ? 0.04 : 0.09).toFixed(3)})`);
    colGrad.addColorStop(1, 'rgba(16, 185, 129, 0.01)');
    ctx.fillStyle = colGrad;
    ctx.fillRect(pLeft.x, top, w, height);

    // Target 100% DM corridor box
    ctx.strokeStyle = `rgba(52, 211, 153, ${(subtle ? 0.5 : 0.72 + pulse * 0.28).toFixed(3)})`;
    ctx.lineWidth = subtle ? 1.5 : 2.2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(pLeft.x + 1, top + 2, w - 2, h);
    ctx.setLineDash([]);

    if (!subtle) {
      const cx = pLeft.x + w * 0.5;
      const badgeY = top + h + (compact ? 18 : 24);
      const label = compact ? 'VIABLE WINDOW' : 'VIABLE ASTEROID WINDOW';
      ctx.font = `700 ${compact ? 10 : 12}px "ChakraPetch", sans-serif`;
      const tw = ctx.measureText(label).width;
      const bw = tw + 16;
      const bh = compact ? 20 : 24;

      ctx.fillStyle = 'rgba(6, 40, 32, 0.92)';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1.25;
      this.roundRect(ctx, cx - bw / 2, badgeY - bh / 2, bw, bh, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#a7f3d0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx, badgeY + 0.5);
    }
    ctx.restore();
  }

  private drawScaleAnchors(ctx: CanvasRenderingContext2D): void {
    const { top, bottom } = this.plotRect;
    const compact = this.width < 520 || this.height < 340;

    ctx.save();
    ctx.font = `700 ${compact ? 9 : 11}px "ChakraPetch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    for (const anchor of MASS_ANCHORS) {
      const { x } = this.logToScreen(anchor.logM, LOG_F_MAX);

      // Subtle dashed anchor line
      ctx.strokeStyle = 'rgba(186, 214, 255, 0.16)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, bottom);
      ctx.stroke();
      ctx.setLineDash([]);

      // Small diamond tick at top border
      ctx.fillStyle = anchor.logM === 20.0 ? '#34d399' : '#93c5fd';
      ctx.beginPath();
      ctx.moveTo(x, top - 4);
      ctx.lineTo(x + 3.5, top);
      ctx.lineTo(x, top + 4);
      ctx.lineTo(x - 3.5, top);
      ctx.closePath();
      ctx.fill();

      // Label above top border
      const label = compact ? anchor.shortLabel : anchor.label;
      ctx.fillStyle = anchor.logM === 20.0 ? '#6ee7b7' : '#cbd5e1';
      ctx.fillText(label, x, top - 8);
    }
    ctx.restore();
  }

  private drawProbeMarker(ctx: CanvasRenderingContext2D, probe: ProbePoint, time: number): void {
    const { x, y } = this.logToScreen(probe.logM, probe.logF);
    const pulse = (time * 1.6) % 1;
    const color = probe.viable ? '#10b981' : '#f43f5e';

    ctx.save();
    // Expanding radar ring
    ctx.strokeStyle = probe.viable
      ? `rgba(52, 211, 153, ${(1 - pulse) * 0.85})`
      : `rgba(251, 113, 133, ${(1 - pulse) * 0.85})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 8 + pulse * 20, 0, Math.PI * 2);
    ctx.stroke();

    // Inner glowing pin
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(x, y, 6.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 6.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawCrosshair(
    ctx: CanvasRenderingContext2D,
    logM: number,
    logF: number,
    activeConstraints: Set<ConstraintId>,
  ): void {
    const { left, top, right, bottom } = this.plotRect;
    const { x, y } = this.logToScreen(logM, logF);
    const ruledBy = getRulingConstraints(logM, logF, activeConstraints);
    const viableWindow = ruledBy.length === 0 && isInViableAsteroidWindow(logM, logF);
    const accent = ruledBy.length > 0 ? '#fb7185' : viableWindow ? '#34d399' : '#38bdf8';

    ctx.save();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Reticle dot
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Floating compact tooltip inside plot (desktop / large enough plot)
    if (this.width >= 480) {
      const statusText =
        ruledBy.length > 0
          ? 'RULED OUT'
          : viableWindow && activeConstraints.size === 3
            ? 'VIABLE 100% DM WINDOW'
            : 'OPEN REGION';
      const expStr = (Math.round(logM * 10) / 10).toFixed(1).replace(/\.0$/, '');
      const line1 = `M = 10^${expStr} g  •  f_PBH = ${formatDarkMatterPercent(logF)}`;
      const line2 = describeMassComparison(logM);

      ctx.font = '700 11px "SpaceMono", monospace';
      const w1 = ctx.measureText(line1).width;
      ctx.font = '400 11px "ChakraPetch", sans-serif';
      const w2 = ctx.measureText(line2).width;
      const boxW = Math.max(w1, w2, 130) + 20;
      const boxH = 56;

      let tx = x + 14;
      let ty = y - boxH - 12;
      if (tx + boxW > right - 6) tx = x - boxW - 14;
      if (ty < top + 6) ty = y + 14;
      if (ty + boxH > bottom - 6) ty = bottom - boxH - 6;

      ctx.fillStyle = 'rgba(7, 12, 30, 0.94)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.25;
      this.roundRect(ctx, tx, ty, boxW, boxH, 7);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = accent;
      ctx.font = '700 10px "ChakraPetch", sans-serif';
      ctx.fillText(statusText, tx + 10, ty + 7);

      ctx.fillStyle = '#f1f5f9';
      ctx.font = '700 11px "SpaceMono", monospace';
      ctx.fillText(line1, tx + 10, ty + 21);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '400 11px "ChakraPetch", sans-serif';
      ctx.fillText(line2, tx + 10, ty + 37);
    }

    ctx.restore();
  }

  private drawPowerOfTen(
    ctx: CanvasRenderingContext2D,
    exp: number,
    cx: number,
    topY: number,
    baseSize: number,
  ): void {
    const expStr = String(exp);
    ctx.save();
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    ctx.font = `400 ${baseSize}px "SpaceMono", monospace`;
    const baseW = ctx.measureText('10').width;
    const expSize = Math.max(8, Math.round(baseSize * 0.72));
    ctx.font = `400 ${expSize}px "SpaceMono", monospace`;
    const expW = ctx.measureText(expStr).width;

    const startX = cx - (baseW + expW) * 0.5;
    ctx.font = `400 ${baseSize}px "SpaceMono", monospace`;
    ctx.fillText('10', startX, topY + 2);

    ctx.font = `400 ${expSize}px "SpaceMono", monospace`;
    ctx.fillText(expStr, startX + baseW + 0.5, topY - 1);
    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
