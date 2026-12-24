import { distanceModulus, getSupernovaObs, PRESET_MODELS } from './cosmology';
import { CosmologyParams, DatasetMode, Supernova } from './types';

export interface DiagramViewState {
  zMin: number;
  zMax: number;
  muMin: number;
  muMax: number;
}

const DEFAULT_VIEW: DiagramViewState = {
  zMin: 0.0,
  zMax: 1.25,
  muMin: 33.4,
  muMax: 45.4,
};

interface StarParticle {
  x: number;
  y: number;
  r: number;
  alpha: number;
  speed: number;
}

export class HubbleDiagram {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImage: HTMLImageElement | null = null;
  private bgLoaded = false;

  private view: DiagramViewState = { ...DEFAULT_VIEW };
  private stars: StarParticle[] = [];
  private time = 0;

  // Calibration scanline animation (0 = inactive, >0..1 = sweeping left to right)
  private scanProgress = -1;

  // Pointer interaction state
  private isDragging = false;
  private dragMoved = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragStartView: DiagramViewState = { ...DEFAULT_VIEW };
  private hoveredId: number | null = null;

  // Cached layout rects in CSS pixels
  private width = 800;
  private height = 520;
  private mainRect = { x: 64, y: 24, w: 710, h: 330 };
  private resRect = { x: 64, y: 384, w: 710, h: 96 };

  // Callbacks
  private onSelectSupernova: (id: number | null) => void;
  private getSupernovae: () => Supernova[];
  private getParams: () => CosmologyParams;
  private getDatasetMode: () => DatasetMode;
  private getSelectedId: () => number | null;
  private getShowPresets: () => { gravity: boolean; lambda: boolean };

  constructor(
    canvas: HTMLCanvasElement,
    opts: {
      onSelectSupernova: (id: number | null) => void;
      getSupernovae: () => Supernova[];
      getParams: () => CosmologyParams;
      getDatasetMode: () => DatasetMode;
      getSelectedId: () => number | null;
      getShowPresets: () => { gravity: boolean; lambda: boolean };
    }
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;

    this.onSelectSupernova = opts.onSelectSupernova;
    this.getSupernovae = opts.getSupernovae;
    this.getParams = opts.getParams;
    this.getDatasetMode = opts.getDatasetMode;
    this.getSelectedId = opts.getSelectedId;
    this.getShowPresets = opts.getShowPresets;

    // Seed ambient background stars
    for (let i = 0; i < 48; i++) {
      this.stars.push({
        x: ((i * 73.13) % 100) / 100,
        y: ((i * 41.77) % 100) / 100,
        r: 0.7 + (i % 3) * 0.45,
        alpha: 0.15 + ((i * 19) % 45) / 100,
        speed: 0.002 + (i % 5) * 0.0008,
      });
    }

    // Load subtle observatory backdrop image
    const img = new Image();
    img.onload = () => {
      this.bgImage = img;
      this.bgLoaded = true;
    };
    img.src = 'assets/bg_observatory.png';

    this.bindEvents();
    this.resize();
  }

  public triggerScanSweep(): void {
    this.scanProgress = 0;
  }

  public resetView(): void {
    this.view = { ...DEFAULT_VIEW };
  }

  public zoomBy(factor: number): void {
    const zCenter = (this.view.zMin + this.view.zMax) * 0.5;
    const muCenter = (this.view.muMin + this.view.muMax) * 0.5;
    const zSpan = Math.max(0.22, Math.min(1.3, (this.view.zMax - this.view.zMin) * factor));
    const muSpan = Math.max(2.4, Math.min(13.0, (this.view.muMax - this.view.muMin) * factor));
    this.view.zMin = Math.max(-0.02, zCenter - zSpan * 0.5);
    this.view.zMax = Math.min(1.3, this.view.zMin + zSpan);
    this.view.muMin = Math.max(32.5, muCenter - muSpan * 0.5);
    this.view.muMax = Math.min(46.5, this.view.muMin + muSpan);
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const compact = this.width < 520 || this.height < 340;
    const padLeft = compact ? 48 : 66;
    const padRight = compact ? 14 : 24;
    const padTop = compact ? 18 : 26;
    const padBottom = compact ? 30 : 38;
    const gap = compact ? 22 : 30;

    const availH = Math.max(120, this.height - padTop - padBottom - gap);
    const mainH = Math.round(availH * 0.72);
    const resH = Math.max(44, availH - mainH);
    const plotW = Math.max(120, this.width - padLeft - padRight);

    this.mainRect = { x: padLeft, y: padTop, w: plotW, h: mainH };
    this.resRect = { x: padLeft, y: padTop + mainH + gap, w: plotW, h: resH };
  }

  public update(dt: number): void {
    this.time += dt;
    if (this.scanProgress >= 0) {
      this.scanProgress += dt * 1.45;
      if (this.scanProgress > 1.15) {
        this.scanProgress = -1;
      }
    }
    const sns = this.getSupernovae();
    for (const sn of sns) {
      const target = sn.calibrated ? 1 : 0;
      if (sn.calibAnim !== target) {
        const diff = target - sn.calibAnim;
        sn.calibAnim += diff * Math.min(1, dt * 7.5);
        if (Math.abs(target - sn.calibAnim) < 0.005) {
          sn.calibAnim = target;
        }
      }
    }
  }

  private zToX(z: number): number {
    const t = (z - this.view.zMin) / (this.view.zMax - this.view.zMin);
    return this.mainRect.x + t * this.mainRect.w;
  }

  private muToY(mu: number): number {
    const t = (mu - this.view.muMin) / (this.view.muMax - this.view.muMin);
    return this.mainRect.y + this.mainRect.h - t * this.mainRect.h;
  }

  private resToY(deltaMu: number): number {
    const maxRes = 1.15;
    const clamped = Math.max(-maxRes, Math.min(maxRes, deltaMu));
    const t = (clamped + maxRes) / (2 * maxRes);
    return this.resRect.y + this.resRect.h - t * this.resRect.h;
  }

  public render(): void {
    const ctx = this.ctx;
    const W = this.width;
    const H = this.height;

    // 1. Obsidian base fill
    ctx.fillStyle = '#090D12';
    ctx.fillRect(0, 0, W, H);

    // 2. Subtle observatory backdrop image
    if (this.bgLoaded && this.bgImage) {
      ctx.save();
      ctx.globalAlpha = 0.24;
      const imgRatio = this.bgImage.width / this.bgImage.height;
      const canvasRatio = W / H;
      let dw = W;
      let dh = H;
      let dx = 0;
      let dy = 0;
      if (canvasRatio > imgRatio) {
        dh = W / imgRatio;
        dy = (H - dh) * 0.5;
      } else {
        dw = H * imgRatio;
        dx = (W - dw) * 0.5;
      }
      ctx.drawImage(this.bgImage, dx, dy, dw, dh);
      ctx.restore();
    }

    // 3. Soft drifting background starfield
    ctx.save();
    for (const s of this.stars) {
      const sx = ((s.x + this.time * s.speed * 0.12) % 1) * W;
      const sy = s.y * H;
      const twinkle = 0.7 + 0.3 * Math.sin(this.time * 1.8 + s.x * 20);
      ctx.fillStyle = `rgba(167, 243, 208, ${s.alpha * twinkle})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const m = this.mainRect;
    const r = this.resRect;

    // 4. Plot panel dark glass plates
    this.drawPanelPlate(m.x, m.y, m.w, m.h);
    this.drawPanelPlate(r.x, r.y, r.w, r.h);

    // 5. Gridlines & ticks
    this.drawMainGrid();
    this.drawResidualGrid();

    // 6. Clipped main diagram content (curves + supernovae + scanline)
    ctx.save();
    ctx.beginPath();
    ctx.rect(m.x + 1, m.y + 1, m.w - 2, m.h - 2);
    ctx.clip();

    const presets = this.getShowPresets();
    if (presets.gravity) {
      this.drawCosmologyCurve(PRESET_MODELS.gravity.params, 'rgba(239, 68, 68, 0.72)', 2, [6, 5], 'Gravity Only');
    }
    if (presets.lambda) {
      this.drawCosmologyCurve(PRESET_MODELS.lambdaCDM.params, 'rgba(52, 211, 153, 0.5)', 1.8, [4, 4], 'ΛCDM (w=-1)');
    }

    const activeParams = this.getParams();
    this.drawCosmologyCurve(activeParams, '#10B981', 3.0, [], 'Your Model', true);

    this.drawSupernovaeMain();

    // Calibration emerald scanline sweep
    if (this.scanProgress >= 0 && this.scanProgress <= 1.05) {
      const sx = m.x + this.scanProgress * m.w;
      const grad = ctx.createLinearGradient(sx - 60, 0, sx + 12, 0);
      grad.addColorStop(0, 'rgba(16, 185, 129, 0)');
      grad.addColorStop(0.8, 'rgba(16, 185, 129, 0.22)');
      grad.addColorStop(1, 'rgba(52, 211, 153, 0.85)');
      ctx.fillStyle = grad;
      ctx.fillRect(sx - 60, m.y, 72, m.h);
    }

    ctx.restore();

    // 7. Clipped residual plot content
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    ctx.clip();
    this.drawSupernovaeResiduals();
    ctx.restore();

    // 8. Axis labels
    this.drawAxisLabels();

    // 9. Hover tooltip (desktop)
    if (this.hoveredId !== null) {
      this.drawHoverTooltip(this.hoveredId);
    }
  }

  private drawPanelPlate(x: number, y: number, w: number, h: number): void {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(11, 17, 24, 0.84)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.26)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  private drawMainGrid(): void {
    const ctx = this.ctx;
    const m = this.mainRect;
    const compact = this.width < 520;

    ctx.save();
    ctx.font = compact ? '10px "SpaceMono", monospace' : '11px "SpaceMono", monospace';
    ctx.fillStyle = '#8FA6B8';

    // Vertical redshift lines
    const zStep = this.view.zMax - this.view.zMin < 0.55 ? 0.1 : 0.2;
    const zStart = Math.ceil(this.view.zMin / zStep) * zStep;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    for (let z = zStart; z <= this.view.zMax + 0.001; z += zStep) {
      const x = this.zToX(z);
      if (x < m.x + 4 || x > m.x + m.w - 4) continue;
      ctx.strokeStyle = 'rgba(30, 45, 61, 0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, m.y);
      ctx.lineTo(x, m.y + m.h);
      ctx.stroke();

      ctx.fillText(z.toFixed(1), x, m.y + m.h + 5);
    }

    // Horizontal distance modulus lines
    const muStep = this.view.muMax - this.view.muMin < 5 ? 1.0 : 2.0;
    const muStart = Math.ceil(this.view.muMin / muStep) * muStep;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (let mu = muStart; mu <= this.view.muMax + 0.001; mu += muStep) {
      const y = this.muToY(mu);
      if (y < m.y + 4 || y > m.y + m.h - 4) continue;
      ctx.strokeStyle = 'rgba(30, 45, 61, 0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(m.x, y);
      ctx.lineTo(m.x + m.w, y);
      ctx.stroke();

      ctx.fillText(mu.toFixed(0), m.x - 8, y);
    }

    ctx.restore();
  }

  private drawResidualGrid(): void {
    const ctx = this.ctx;
    const r = this.resRect;
    const compact = this.width < 520;

    ctx.save();
    ctx.font = compact ? '9px "SpaceMono", monospace' : '10px "SpaceMono", monospace';

    // Zero line
    const y0 = this.resToY(0);
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(r.x, y0);
    ctx.lineTo(r.x + r.w, y0);
    ctx.stroke();
    ctx.setLineDash([]);

    // +/- 0.5 guide lines
    for (const val of [-0.5, 0.5]) {
      const y = this.resToY(val);
      ctx.strokeStyle = 'rgba(30, 45, 61, 0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(r.x, y);
      ctx.lineTo(r.x + r.w, y);
      ctx.stroke();
    }

    ctx.fillStyle = '#8FA6B8';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('+0.5', r.x - 8, this.resToY(0.5));
    ctx.fillText('0.0', r.x - 8, y0);
    ctx.fillText('-0.5', r.x - 8, this.resToY(-0.5));

    // Strip title badge
    ctx.fillStyle = 'rgba(143, 166, 184, 0.85)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('RESIDUALS Δμ (obs − model)  •  Above 0 = Dimmer than predicted', r.x + 8, r.y + 5);

    ctx.restore();
  }

  private drawCosmologyCurve(
    params: CosmologyParams,
    color: string,
    lineWidth: number,
    dash: number[],
    label: string,
    glow = false
  ): void {
    const ctx = this.ctx;
    const steps = 110;
    const zMin = Math.max(0.008, this.view.zMin);
    const zMax = Math.max(zMin + 0.05, this.view.zMax);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.setLineDash(dash);
    if (glow) {
      ctx.shadowColor = 'rgba(16, 185, 129, 0.65)';
      ctx.shadowBlur = 10;
    }

    ctx.beginPath();
    let lastX = 0;
    let lastY = 0;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const z = zMin + t * (zMax - zMin);
      const mu = distanceModulus(z, params);
      const x = this.zToX(z);
      const y = this.muToY(mu);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      if (i === Math.floor(steps * 0.86)) {
        lastX = x;
        lastY = y;
      }
    }
    ctx.stroke();

    // Inline curve label near right side
    if (label && this.width >= 420) {
      ctx.shadowBlur = 0;
      ctx.setLineDash([]);
      ctx.font = 'bold 11px "ChakraPetch", sans-serif';
      ctx.fillStyle = color;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      const yOff = label === 'Gravity Only' ? 16 : -7;
      ctx.fillText(label, Math.min(this.mainRect.x + this.mainRect.w - 8, lastX + 40), lastY + yOff);
    }

    ctx.restore();
  }

  private drawSupernovaeMain(): void {
    const ctx = this.ctx;
    const sns = this.getSupernovae();
    const mode = this.getDatasetMode();
    const selectedId = this.getSelectedId();

    for (const sn of sns) {
      const { mu, sigma } = getSupernovaObs(sn, mode);
      const x = this.zToX(sn.z);
      const y = this.muToY(mu);
      const yTop = this.muToY(mu + sigma);
      const yBot = this.muToY(mu - sigma);

      const isSelected = sn.id === selectedId;
      const isHovered = sn.id === this.hoveredId;

      let dotColor = '#34D399';
      let barColor = 'rgba(52, 211, 153, 0.55)';
      if (sn.excluded) {
        dotColor = '#64748B';
        barColor = 'rgba(100, 116, 139, 0.25)';
      } else if (sn.isOutlier) {
        dotColor = '#EF4444';
        barColor = 'rgba(239, 68, 68, 0.78)';
      } else if (!sn.calibrated && sn.hazeLevel === 'heavy') {
        dotColor = '#EF4444';
        barColor = 'rgba(239, 68, 68, 0.72)';
      } else if (!sn.calibrated && sn.hazeLevel === 'moderate') {
        dotColor = '#F59E0B';
        barColor = 'rgba(245, 158, 11, 0.72)';
      }

      // Error bar
      ctx.save();
      ctx.strokeStyle = barColor;
      ctx.lineWidth = isSelected || isHovered ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x, yTop);
      ctx.lineTo(x, yBot);
      ctx.moveTo(x - 3.5, yTop);
      ctx.lineTo(x + 3.5, yTop);
      ctx.moveTo(x - 3.5, yBot);
      ctx.lineTo(x + 3.5, yBot);
      ctx.stroke();

      // Selected pulsing reticle
      if (isSelected) {
        const pulse = 9 + Math.sin(this.time * 5.2) * 2.5;
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(x, y, pulse, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Data point dot
      const r = isSelected ? 5.6 : isHovered ? 5.2 : 4.2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      if (sn.excluded) {
        ctx.fillStyle = '#090D12';
        ctx.fill();
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else {
        ctx.fillStyle = dotColor;
        ctx.shadowColor = dotColor;
        ctx.shadowBlur = isSelected ? 12 : 5;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#090D12';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawSupernovaeResiduals(): void {
    const ctx = this.ctx;
    const sns = this.getSupernovae();
    const params = this.getParams();
    const mode = this.getDatasetMode();
    const selectedId = this.getSelectedId();

    for (const sn of sns) {
      const { mu, sigma } = getSupernovaObs(sn, mode);
      const modelMu = distanceModulus(sn.z, params);
      const diff = mu - modelMu;

      const x = this.zToX(sn.z);
      const y = this.resToY(diff);
      const yTop = this.resToY(diff + sigma);
      const yBot = this.resToY(diff - sigma);

      const isSelected = sn.id === selectedId;
      let color = '#34D399';
      if (sn.excluded) color = 'rgba(100, 116, 139, 0.35)';
      else if (sn.isOutlier || (!sn.calibrated && sn.hazeLevel === 'heavy')) color = '#EF4444';
      else if (!sn.calibrated && sn.hazeLevel === 'moderate') color = '#F59E0B';

      ctx.save();
      ctx.strokeStyle = sn.excluded ? 'rgba(100,116,139,0.22)' : color;
      ctx.globalAlpha = sn.excluded ? 0.45 : 0.65;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, yTop);
      ctx.lineTo(x, yBot);
      ctx.stroke();

      ctx.globalAlpha = sn.excluded ? 0.45 : 1;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, isSelected ? 4.4 : 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawAxisLabels(): void {
    const ctx = this.ctx;
    const m = this.mainRect;
    const r = this.resRect;
    const compact = this.width < 520;

    ctx.save();
    ctx.fillStyle = '#B8D0DF';
    ctx.font = compact ? 'bold 11px "ChakraPetch", sans-serif' : 'bold 12px "ChakraPetch", sans-serif';

    // X-axis label under residual strip
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(
      'REDSHIFT z  (Cosmic Stretch & Distance Back in Time →)',
      r.x + r.w * 0.5,
      this.height - 6
    );

    // Y-axis label rotated
    ctx.save();
    ctx.translate(compact ? 14 : 18, m.y + m.h * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('DIMNESS  (Distance Modulus μ ↑)', 0, 0);
    ctx.restore();

    ctx.restore();
  }

  private drawHoverTooltip(id: number): void {
    const sn = this.getSupernovae().find((s) => s.id === id);
    if (!sn) return;
    const mode = this.getDatasetMode();
    const { mu, sigma } = getSupernovaObs(sn, mode);
    const x = this.zToX(sn.z);
    const y = this.muToY(mu);

    const ctx = this.ctx;
    const label = `${sn.name}  z=${sn.z.toFixed(2)}  μ=${mu.toFixed(2)}±${sigma.toFixed(2)}`;
    ctx.save();
    ctx.font = '11px "SpaceMono", monospace';
    const tw = ctx.measureText(label).width + 18;
    const th = 26;
    const tx = Math.min(this.mainRect.x + this.mainRect.w - tw - 6, Math.max(this.mainRect.x + 6, x - tw * 0.5));
    const ty = Math.max(this.mainRect.y + 6, y - 38);

    ctx.fillStyle = 'rgba(9, 13, 18, 0.94)';
    ctx.strokeStyle = sn.isOutlier ? '#EF4444' : '#10B981';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw, th, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E8F1F5';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, tx + 9, ty + th * 0.5);
    ctx.restore();
  }

  private findClosestSupernova(px: number, py: number, maxDist: number): Supernova | null {
    const sns = this.getSupernovae();
    const mode = this.getDatasetMode();
    let best: Supernova | null = null;
    let bestD2 = maxDist * maxDist;

    for (const sn of sns) {
      const { mu } = getSupernovaObs(sn, mode);
      const sx = this.zToX(sn.z);
      const sy = this.muToY(mu);
      const dx = px - sx;
      const dy = py - sy;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = sn;
      }
    }
    return best;
  }

  private getCanvasPoint(ev: PointerEvent | WheelEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  }

  private bindEvents(): void {
    this.canvas.addEventListener('pointerdown', (ev) => {
      const p = this.getCanvasPoint(ev);
      this.isDragging = true;
      this.dragMoved = false;
      this.dragStartX = p.x;
      this.dragStartY = p.y;
      this.dragStartView = { ...this.view };
      this.canvas.setPointerCapture(ev.pointerId);
    });

    this.canvas.addEventListener('pointermove', (ev) => {
      const p = this.getCanvasPoint(ev);
      if (this.isDragging) {
        const dx = p.x - this.dragStartX;
        const dy = p.y - this.dragStartY;
        if (Math.hypot(dx, dy) > 6) {
          this.dragMoved = true;
        }
        if (this.dragMoved) {
          const zSpan = this.dragStartView.zMax - this.dragStartView.zMin;
          const muSpan = this.dragStartView.muMax - this.dragStartView.muMin;
          const dz = -(dx / this.mainRect.w) * zSpan;
          const dmu = (dy / this.mainRect.h) * muSpan;

          const nextZMin = Math.max(-0.02, Math.min(1.25 - zSpan, this.dragStartView.zMin + dz));
          const nextMuMin = Math.max(32.5, Math.min(46.5 - muSpan, this.dragStartView.muMin + dmu));
          this.view.zMin = nextZMin;
          this.view.zMax = nextZMin + zSpan;
          this.view.muMin = nextMuMin;
          this.view.muMax = nextMuMin + muSpan;
        }
        return;
      }

      // Hover detection
      const hit = this.findClosestSupernova(p.x, p.y, 18);
      this.hoveredId = hit ? hit.id : null;
      this.canvas.style.cursor = hit ? 'pointer' : 'grab';
    });

    this.canvas.addEventListener('pointerup', (ev) => {
      const p = this.getCanvasPoint(ev);
      if (this.isDragging && !this.dragMoved) {
        const hitRadius = ev.pointerType === 'touch' ? 28 : 20;
        const hit = this.findClosestSupernova(p.x, p.y, hitRadius);
        this.onSelectSupernova(hit ? hit.id : null);
      }
      this.isDragging = false;
      this.dragMoved = false;
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.hoveredId = null;
      this.isDragging = false;
    });

    this.canvas.addEventListener(
      'wheel',
      (ev) => {
        ev.preventDefault();
        const factor = ev.deltaY > 0 ? 1.12 : 0.89;
        this.zoomBy(factor);
      },
      { passive: false }
    );
  }
}
