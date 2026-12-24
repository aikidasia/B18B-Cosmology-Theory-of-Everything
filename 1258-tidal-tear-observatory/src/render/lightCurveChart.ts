import { computeFallbackMonths, evaluateTdeFlux } from '../data/cases';
import { TdeSimulation } from '../sim/tdeSimulation';

const MAX_MONTHS = 16;
const MAX_FLUX = 10;

export class LightCurveChart {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 310;
  private height = 156;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize chart 2D context');
    }
    this.ctx = ctx;
    this.resize();
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(200, rect.width || 300);
    this.height = Math.max(90, rect.height || 140);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public render(sim: TdeSimulation, candidateMassMillionSolar: number): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    const padL = 36;
    const padR = 12;
    const padT = 14;
    const padB = 24;
    const plotW = Math.max(40, w - padL - padR);
    const plotH = Math.max(30, h - padT - padB);

    const toX = (month: number) => padL + (Math.min(MAX_MONTHS, Math.max(0, month)) / MAX_MONTHS) * plotW;
    const toY = (flux: number) => padT + plotH - (Math.min(MAX_FLUX, Math.max(0, flux)) / MAX_FLUX) * plotH;

    // Clear background
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(4, 7, 18, 0.9)';
    ctx.fillRect(0, 0, w, h);

    // Subtle gridlines
    ctx.strokeStyle = 'rgba(148, 175, 224, 0.12)';
    ctx.lineWidth = 1;
    for (let m = 0; m <= MAX_MONTHS; m += 4) {
      const x = toX(m);
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + plotH);
      ctx.stroke();
    }
    for (let f = 0; f <= MAX_FLUX; f += 2.5) {
      const y = toY(f);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = 'rgba(148, 175, 224, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.lineTo(padL + plotW, padT + plotH);
    ctx.stroke();

    // Axis Labels
    ctx.font = '400 10px "Space Mono", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    for (let m = 0; m <= MAX_MONTHS; m += 4) {
      ctx.fillText(`${m}m`, toX(m), padT + plotH + 14);
    }

    ctx.save();
    ctx.translate(12, padT + plotH * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#a6b4cf';
    ctx.fillText('UV/X-RAY', 0, 0);
    ctx.restore();

    const hasData = sim.lightCurve.length > 1;

    // 1. Model t^(-5/3) curve (Gold Dashed) — always previewed once flare starts!
    if (hasData) {
      ctx.save();
      ctx.strokeStyle = 'rgba(246, 193, 92, 0.92)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      const samples = 80;
      for (let i = 0; i <= samples; i++) {
        const m = (i / samples) * MAX_MONTHS;
        const val = evaluateTdeFlux(m, candidateMassMillionSolar, sim.star, sim.activeBeta);
        const x = toX(m);
        const y = toY(val);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Mark candidate peak time
      const candPeakM = computeFallbackMonths(candidateMassMillionSolar, sim.star);
      if (candPeakM <= MAX_MONTHS) {
        const px = toX(candPeakM);
        ctx.strokeStyle = 'rgba(246, 193, 92, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, padT);
        ctx.lineTo(px, padT + plotH);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Observed UV/X-Ray Data Curve (Electric Cyan)
    if (hasData) {
      ctx.save();
      // Area glow under curve
      const areaGrad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
      areaGrad.addColorStop(0, 'rgba(56, 242, 255, 0.28)');
      areaGrad.addColorStop(1, 'rgba(56, 242, 255, 0.0)');
      ctx.fillStyle = areaGrad;
      ctx.beginPath();
      ctx.moveTo(toX(sim.lightCurve[0].month), padT + plotH);
      for (const pt of sim.lightCurve) {
        ctx.lineTo(toX(pt.month), toY(pt.observedFlux));
      }
      const lastPt = sim.lightCurve[sim.lightCurve.length - 1];
      ctx.lineTo(toX(lastPt.month), padT + plotH);
      ctx.closePath();
      ctx.fill();

      // Glowing cyan curve line
      ctx.strokeStyle = '#38f2ff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      sim.lightCurve.forEach((pt, idx) => {
        const x = toX(pt.month);
        const y = toY(pt.observedFlux);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Sparse telescope measurement dots
      ctx.fillStyle = '#d8fbff';
      for (let i = 0; i < sim.lightCurve.length; i += 3) {
        const pt = sim.lightCurve[i];
        ctx.beginPath();
        ctx.arc(toX(pt.month), toY(pt.observedFlux), 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Legend in top-right of chart
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#38f2ff';
      ctx.fillText('● DATA', padL + plotW - 2, padT + 10);
      ctx.fillStyle = '#f6c15c';
      ctx.fillText('-- MODEL', padL + plotW - 2, padT + 22);
      ctx.restore();
    } else {
      // Dormant prompt inside chart
      ctx.font = '400 11px "Space Mono", monospace';
      ctx.fillStyle = 'rgba(166, 180, 207, 0.65)';
      ctx.textAlign = 'center';
      ctx.fillText('AWAITING STELLAR FLARE...', padL + plotW * 0.5, padT + plotH * 0.52);
    }
  }
}
