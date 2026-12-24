import {
  computeEffectiveWavelength,
  getSlitGeometry,
  HISTOGRAM_BINS,
  type DistributionCache,
} from './physics';
import type { ActiveParticle, ParticleType, ScreenHit, SimParams, WaveRipple } from './types';

export interface RenderState {
  params: SimParams;
  dist: DistributionCache;
  particles: ActiveParticle[];
  hits: ScreenHit[];
  histogram: Int32Array;
  histogramMax: number;
  ripples: WaveRipple[];
  time: number;
  muzzleFlash: number;
  collapseFlash: number;
  isTitleDemo: boolean;
  /** Optional safe bounds from DOM layout */
  safeTop: number;
  safeBottom: number;
}

const PARTICLE_COLORS: Record<ParticleType, { core: string; glow: string; wave: string }> = {
  electron: { core: '#d1fae5', glow: '#10b981', wave: 'rgba(16, 185, 129, 0.36)' },
  photon: { core: '#e0f2fe', glow: '#38bdf8', wave: 'rgba(56, 189, 248, 0.34)' },
  atom: { core: '#ccfbf1', glow: '#2dd4bf', wave: 'rgba(45, 212, 191, 0.34)' },
};

export class BenchRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement;
  private emitterImg: HTMLImageElement;
  private detectorImg: HTMLImageElement;
  private bgReady = false;
  private emitterReady = false;
  private detectorReady = false;
  private cssWidth = 1280;
  private cssHeight = 720;
  private dpr = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Could not initialize 2D canvas context');
    this.ctx = ctx;

    this.bgImg = new Image();
    this.bgImg.onload = () => { this.bgReady = true; };
    this.bgImg.src = 'assets/bg_optics_bench.png';

    this.emitterImg = new Image();
    this.emitterImg.onload = () => { this.emitterReady = true; };
    this.emitterImg.src = 'assets/emitter_gun.png';

    this.detectorImg = new Image();
    this.detectorImg.onload = () => { this.detectorReady = true; };
    this.detectorImg.src = 'assets/detector_sensor.png';

    this.resize();
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.cssWidth = Math.max(320, rect.width || window.innerWidth);
    this.cssHeight = Math.max(240, rect.height || window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.cssWidth * this.dpr);
    this.canvas.height = Math.round(this.cssHeight * this.dpr);
  }

  public render(state: RenderState): void {
    const ctx = this.ctx;
    const w = this.cssWidth;
    const h = this.cssHeight;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Dark Optics Breadboard Backdrop
    this.drawBackdrop(ctx, w, h);

    // Compute usable optical bench region clear of top bar & bottom control deck
    const padX = Math.max(14, Math.min(34, w * 0.025));
    const topY = state.isTitleDemo ? 24 : Math.max(58, state.safeTop + 10);
    const botY = state.isTitleDemo ? h - 24 : Math.min(h - 60, state.safeBottom - 10);
    const benchH = Math.max(140, botY - topY);
    const benchW = Math.max(280, w - padX * 2);
    const centerY = topY + benchH * 0.5;
    const halfScreenH = Math.max(62, benchH * 0.42);

    // Key horizontal coordinates across the optical bench
    const emitterCenterX = padX + benchW * 0.085;
    const nozzleX = padX + benchW * 0.165;
    const slitX = padX + benchW * 0.44;
    const screenX = padX + benchW * 0.74;
    const screenStripW = Math.max(16, Math.min(28, benchW * 0.024));
    const histLeft = screenX + screenStripW + Math.max(10, benchW * 0.015);
    const histWidth = Math.max(60, padX + benchW - histLeft - 8);

    // 2. Subtle Optical Rail, Coordinate Grid & Labels
    this.drawBenchMarkings(ctx, {
      padX,
      topY,
      botY,
      benchW,
      benchH,
      centerY,
      nozzleX,
      slitX,
      screenX,
      histLeft,
      histWidth,
      halfScreenH,
      compact: w < 640 || h < 440,
    });

    const { topSlitY, bottomSlitY, halfSlitHeight } = getSlitGeometry(state.params);
    const topSlitPx = centerY + topSlitY * halfScreenH;
    const botSlitPx = centerY + bottomSlitY * halfScreenH;
    const slitHalfPx = Math.max(4, halfSlitHeight * halfScreenH);

    // 3. Ambient Quantum Wave Field (when detector is OFF) or Classical Beam Guides (when ON)
    this.drawWaveField(ctx, state, {
      nozzleX,
      slitX,
      screenX,
      centerY,
      topSlitPx,
      botSlitPx,
      halfScreenH,
    });

    // 4. Expanding Wave Ripples / Collapse Shockwave
    this.drawRipples(ctx, state, nozzleX, slitX, centerY, benchW);

    // 5. Flying Single Particles
    this.drawActiveParticles(ctx, state, {
      nozzleX,
      slitX,
      screenX,
      centerY,
      topSlitPx,
      botSlitPx,
      halfScreenH,
    });

    // 6. Twin-Slit Optical Barrier Plate
    this.drawSlitBarrier(ctx, state, {
      slitX,
      centerY,
      halfScreenH,
      topSlitPx,
      botSlitPx,
      slitHalfPx,
    });

    // 7. Which-Slit Detector Sensor Module + Laser Probe
    this.drawDetectorSensor(ctx, state, {
      slitX,
      topSlitPx,
      botSlitPx,
      centerY,
      halfScreenH,
      compact: w < 640 || h < 440,
    });

    // 8. Particle Emitter Gun Sprite + Muzzle Glow
    this.drawEmitter(ctx, state, emitterCenterX, nozzleX, centerY, benchW, benchH);

    // 9. Right-Side Phosphor Detection Screen & Accumulated Crisp Dots
    this.drawDetectionScreen(ctx, state, {
      screenX,
      screenStripW,
      centerY,
      halfScreenH,
    });

    // 10. Real-Time Oscilloscope Intensity Histogram & Theoretical Curve
    this.drawHistogramPanel(ctx, state, {
      histLeft,
      histWidth,
      centerY,
      halfScreenH,
      compact: w < 640 || h < 440,
    });

    ctx.restore();
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.fillStyle = '#050a0e';
    ctx.fillRect(0, 0, w, h);

    if (this.bgReady) {
      const imgAspect = this.bgImg.width / this.bgImg.height;
      const canvasAspect = w / h;
      let drawW = w;
      let drawH = h;
      let ox = 0;
      let oy = 0;
      if (canvasAspect > imgAspect) {
        drawH = w / imgAspect;
        oy = (h - drawH) * 0.5;
      } else {
        drawW = h * imgAspect;
        ox = (w - drawW) * 0.5;
      }
      ctx.save();
      ctx.globalAlpha = 0.58;
      ctx.drawImage(this.bgImg, ox, oy, drawW, drawH);
      ctx.restore();
    }

    // Subtle emerald optical bench vignette
    const grad = ctx.createRadialGradient(w * 0.52, h * 0.48, Math.min(w, h) * 0.12, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    grad.addColorStop(0, 'rgba(6, 32, 26, 0.16)');
    grad.addColorStop(0.65, 'rgba(5, 11, 16, 0.42)');
    grad.addColorStop(1, 'rgba(3, 7, 10, 0.82)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  private drawBenchMarkings(
    ctx: CanvasRenderingContext2D,
    geo: {
      padX: number;
      topY: number;
      botY: number;
      benchW: number;
      benchH: number;
      centerY: number;
      nozzleX: number;
      slitX: number;
      screenX: number;
      histLeft: number;
      histWidth: number;
      halfScreenH: number;
      compact: boolean;
    },
  ): void {
    ctx.save();

    // Subtle bench enclosure frame
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(geo.padX, geo.topY, geo.benchW, geo.benchH);

    // Optical center axis dashed line
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.18)';
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(geo.nozzleX, geo.centerY);
    ctx.lineTo(geo.screenX, geo.centerY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Precision millimeter ruler ticks along bottom edge of bench
    const tickY = geo.botY - 6;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const tx = geo.padX + (geo.benchW * i) / steps;
      const major = i % 4 === 0;
      ctx.beginPath();
      ctx.moveTo(tx, tickY);
      ctx.lineTo(tx, tickY - (major ? 7 : 3.5));
      ctx.stroke();
    }

    // Diegetic zone labels along top of bench
    ctx.font = `700 ${geo.compact ? 10 : 11}px ChakraPetch, sans-serif`;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.textAlign = 'center';
    const labelY = geo.topY + 15;
    ctx.fillText('EMITTER', geo.padX + geo.benchW * 0.095, labelY);
    ctx.fillText('TWIN SLITS', geo.slitX, labelY);
    ctx.fillText('SCREEN', geo.screenX + 10, labelY);
    ctx.fillText(geo.compact ? 'I(y)' : 'INTENSITY I(y)', geo.histLeft + geo.histWidth * 0.5, labelY);

    ctx.restore();
  }

  private drawWaveField(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    geo: {
      nozzleX: number;
      slitX: number;
      screenX: number;
      centerY: number;
      topSlitPx: number;
      botSlitPx: number;
      halfScreenH: number;
    },
  ): void {
    const { visualLambda } = computeEffectiveWavelength(state.params);
    const waveSpacing = Math.max(12, Math.min(34, 21 * visualLambda));
    const phase = (state.time * 48) % waveSpacing;
    const pColor = PARTICLE_COLORS[state.params.particleType];

    ctx.save();
    // Clip strictly to the optical chamber
    ctx.beginPath();
    ctx.rect(geo.nozzleX - 4, geo.centerY - geo.halfScreenH - 8, geo.screenX - geo.nozzleX + 6, geo.halfScreenH * 2 + 16);
    ctx.clip();

    const preDist = geo.slitX - geo.nozzleX;
    const postDist = geo.screenX - geo.slitX;

    if (!state.params.detectorOn) {
      // Pre-slit coherent cylindrical wavefronts from emitter nozzle
      ctx.strokeStyle = pColor.wave;
      ctx.lineWidth = 1.6;
      for (let r = phase; r < preDist + waveSpacing; r += waveSpacing) {
        if (r < 8 || r > preDist) continue;
        const alpha = Math.max(0.06, 0.34 * (1 - r / (preDist * 1.15)));
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(geo.nozzleX, geo.centerY, r, -0.52, 0.52);
        ctx.stroke();
      }

      // Post-slit dual-source Huygens interfering wavelets!
      ctx.save();
      ctx.beginPath();
      ctx.rect(geo.slitX + 3, geo.centerY - geo.halfScreenH - 8, postDist, geo.halfScreenH * 2 + 16);
      ctx.clip();

      ctx.globalCompositeOperation = 'lighter';
      ctx.lineWidth = 1.5;
      for (let r = phase; r < postDist * 1.35; r += waveSpacing) {
        if (r < 6) continue;
        const alpha = Math.max(0.03, 0.25 * (1 - r / (postDist * 1.38)));
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = pColor.glow;

        // Top slit wavelet
        ctx.beginPath();
        ctx.arc(geo.slitX, geo.topSlitPx, r, -Math.PI * 0.48, Math.PI * 0.48);
        ctx.stroke();

        // Bottom slit wavelet
        ctx.beginPath();
        ctx.arc(geo.slitX, geo.botSlitPx, r, -Math.PI * 0.48, Math.PI * 0.48);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // Detector ON: Classical localized particle path cones (no interference wavelets)
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.2)';
      ctx.fillStyle = 'rgba(245, 158, 11, 0.05)';
      ctx.lineWidth = 1.2;

      // Subtle beam cone from nozzle to both slits
      ctx.beginPath();
      ctx.moveTo(geo.nozzleX, geo.centerY);
      ctx.lineTo(geo.slitX, geo.topSlitPx);
      ctx.lineTo(geo.slitX, geo.botSlitPx);
      ctx.closePath();
      ctx.fill();

      // Two separate classical band cones behind the slits
      for (const slitY of [geo.topSlitPx, geo.botSlitPx]) {
        const spread = geo.halfScreenH * (0.14 + 0.05 * state.params.slitWidth);
        ctx.beginPath();
        ctx.moveTo(geo.slitX + 4, slitY);
        ctx.lineTo(geo.screenX, slitY - spread);
        ctx.lineTo(geo.screenX, slitY + spread);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private drawRipples(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    nozzleX: number,
    slitX: number,
    centerY: number,
    benchW: number,
  ): void {
    ctx.save();
    for (const rip of state.ripples) {
      const rx = rip.originX === 0 ? nozzleX : slitX;
      const ry = centerY + rip.originY * 60;
      const radiusPx = rip.radius * benchW;
      ctx.strokeStyle = rip.collapsed
        ? `rgba(251, 191, 36, ${rip.alpha.toFixed(3)})`
        : `rgba(52, 211, 153, ${rip.alpha.toFixed(3)})`;
      ctx.lineWidth = rip.collapsed ? 2.4 : 1.5;
      ctx.beginPath();
      ctx.arc(rx, ry, radiusPx, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Collapse flash wave from slits
    if (state.collapseFlash > 0) {
      const r = (1 - state.collapseFlash) * benchW * 0.28 + 12;
      ctx.strokeStyle = `rgba(251, 191, 36, ${(state.collapseFlash * 0.85).toFixed(3)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(slitX, centerY, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawActiveParticles(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    geo: {
      nozzleX: number;
      slitX: number;
      screenX: number;
      centerY: number;
      topSlitPx: number;
      botSlitPx: number;
      halfScreenH: number;
    },
  ): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const p of state.particles) {
      const palette = PARTICLE_COLORS[p.type];
      const targetPx = geo.centerY + p.targetY * geo.halfScreenH;
      const chosenSlitPx = p.slitIndex === 0 ? geo.topSlitPx : geo.botSlitPx;

      let px: number;
      let py: number;

      if (p.progress < 0.5) {
        const t = p.progress / 0.5;
        px = geo.nozzleX + (geo.slitX - geo.nozzleX) * t;
        if (p.collapsed) {
          py = geo.centerY + (chosenSlitPx - geo.centerY) * t;
        } else {
          // Quantum wave packet travels down center with subtle spread
          py = geo.centerY + p.preSlitOffset * geo.halfScreenH * 0.22 * t;
        }
      } else {
        const t = (p.progress - 0.5) / 0.5;
        px = geo.slitX + (geo.screenX - geo.slitX) * t;
        if (p.collapsed) {
          py = chosenSlitPx + (targetPx - chosenSlitPx) * t;
        } else {
          // Smoothly materializes toward the probability landing spot
          const startY = geo.centerY + (p.targetY > 0 ? 1 : -1) * Math.abs(geo.topSlitPx - geo.centerY) * 0.6;
          py = startY + (targetPx - startY) * t;
        }
      }

      const glowColor = p.collapsed ? '#f59e0b' : palette.glow;
      const coreColor = p.collapsed ? '#fef3c7' : palette.core;

      // Soft radial glow
      const radius = p.type === 'atom' ? 8 : 6.5;
      const grad = ctx.createRadialGradient(px, py, 0.5, px, py, radius);
      grad.addColorStop(0, coreColor);
      grad.addColorStop(0.4, glowColor);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();

      // Crisp core dot
      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.arc(px, py, p.type === 'atom' ? 2.4 : 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawSlitBarrier(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    geo: {
      slitX: number;
      centerY: number;
      halfScreenH: number;
      topSlitPx: number;
      botSlitPx: number;
      slitHalfPx: number;
    },
  ): void {
    const barW = 10;
    const x0 = geo.slitX - barW * 0.5;
    const topEdge = geo.centerY - geo.halfScreenH - 8;
    const botEdge = geo.centerY + geo.halfScreenH + 8;

    const topSlitTop = geo.topSlitPx - geo.slitHalfPx;
    const topSlitBot = geo.topSlitPx + geo.slitHalfPx;
    const botSlitTop = geo.botSlitPx - geo.slitHalfPx;
    const botSlitBot = geo.botSlitPx + geo.slitHalfPx;

    const drawSegment = (yStart: number, yEnd: number) => {
      if (yEnd <= yStart) return;
      const grad = ctx.createLinearGradient(x0, 0, x0 + barW, 0);
      grad.addColorStop(0, '#1e293b');
      grad.addColorStop(0.45, '#475569');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(x0, yStart, barW, yEnd - yStart);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x0, yStart, barW, yEnd - yStart);
    };

    ctx.save();
    drawSegment(topEdge, topSlitTop);
    drawSegment(topSlitBot, botSlitTop);
    drawSegment(botSlitBot, botEdge);

    // Glowing edges inside the slits
    const slitGlow = state.params.detectorOn ? 'rgba(251, 191, 36, 0.75)' : 'rgba(52, 211, 153, 0.75)';
    ctx.fillStyle = slitGlow;
    ctx.fillRect(x0 + 1, topSlitTop - 1, barW - 2, 2);
    ctx.fillRect(x0 + 1, topSlitBot - 1, barW - 2, 2);
    ctx.fillRect(x0 + 1, botSlitTop - 1, barW - 2, 2);
    ctx.fillRect(x0 + 1, botSlitBot - 1, barW - 2, 2);
    ctx.restore();
  }

  private drawDetectorSensor(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    geo: {
      slitX: number;
      topSlitPx: number;
      botSlitPx: number;
      centerY: number;
      halfScreenH: number;
      compact: boolean;
    },
  ): void {
    const sensorSize = geo.compact ? 30 : 40;
    const sensorX = geo.slitX + (geo.compact ? 26 : 34);
    const sensorY = geo.centerY - geo.halfScreenH + sensorSize * 0.45;

    ctx.save();

    if (state.params.detectorOn) {
      // Pulsing amber scanning laser beams aimed at both slits
      const pulse = 0.65 + 0.35 * Math.sin(state.time * 10);
      ctx.strokeStyle = `rgba(251, 191, 36, ${(0.55 * pulse).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sensorX, sensorY);
      ctx.lineTo(geo.slitX + 5, geo.topSlitPx);
      ctx.moveTo(sensorX, sensorY);
      ctx.lineTo(geo.slitX + 5, geo.botSlitPx);
      ctx.stroke();

      // Glowing amber sensor halo
      const halo = ctx.createRadialGradient(sensorX, sensorY, 4, sensorX, sensorY, sensorSize * 0.95);
      halo.addColorStop(0, 'rgba(251, 191, 36, 0.45)');
      halo.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sensorX, sensorY, sensorSize * 0.95, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = 0.28;
    }

    if (this.detectorReady) {
      ctx.drawImage(
        this.detectorImg,
        sensorX - sensorSize * 0.5,
        sensorY - sensorSize * 0.5,
        sensorSize,
        sensorSize,
      );
    } else {
      ctx.fillStyle = state.params.detectorOn ? '#f59e0b' : '#475569';
      ctx.beginPath();
      ctx.arc(sensorX, sensorY, sensorSize * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    if (state.params.detectorOn) {
      ctx.globalAlpha = 1;
      ctx.font = `700 ${geo.compact ? 9 : 10}px ChakraPetch, sans-serif`;
      ctx.fillStyle = '#fbbf24';
      ctx.textAlign = 'left';
      ctx.fillText('SENSOR ON', sensorX + sensorSize * 0.52, sensorY + 3);
    }

    ctx.restore();
  }

  private drawEmitter(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    emitterCenterX: number,
    nozzleX: number,
    centerY: number,
    benchW: number,
    benchH: number,
  ): void {
    const palette = PARTICLE_COLORS[state.params.particleType];
    const targetW = Math.max(76, Math.min(148, benchW * 0.145));
    const targetH = targetW * 0.5;
    // Align nozzle tip cleanly at nozzleX and emitter axis at centerY
    const drawX = nozzleX - targetW * 0.92;
    const drawY = centerY - targetH * 0.64;

    ctx.save();
    if (this.emitterReady) {
      ctx.drawImage(this.emitterImg, drawX, drawY, targetW, targetH);
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(emitterCenterX - 30, centerY - 14, 60, 28);
    }

    // Glowing muzzle energy halo
    const flashBoost = state.muzzleFlash > 0 ? state.muzzleFlash * 0.7 : 0;
    const pulse = 0.28 + 0.12 * Math.sin(state.time * 5) + flashBoost;
    const r = Math.max(10, Math.min(24, benchH * 0.06)) * (1 + flashBoost * 0.7);
    const grad = ctx.createRadialGradient(nozzleX, centerY, 1, nozzleX, centerY, r);
    grad.addColorStop(0, palette.core);
    grad.addColorStop(0.45, palette.glow);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = Math.min(1, pulse);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(nozzleX, centerY, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawDetectionScreen(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    geo: {
      screenX: number;
      screenStripW: number;
      centerY: number;
      halfScreenH: number;
    },
  ): void {
    const top = geo.centerY - geo.halfScreenH;
    const height = geo.halfScreenH * 2;

    ctx.save();

    // Phosphor screen housing
    ctx.fillStyle = '#03080b';
    ctx.fillRect(geo.screenX, top, geo.screenStripW, height);
    ctx.strokeStyle = state.params.detectorOn
      ? 'rgba(251, 191, 36, 0.55)'
      : 'rgba(52, 211, 153, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(geo.screenX, top, geo.screenStripW, height);

    // Subtle soft background glow along bright interference fringes from accumulated hits
    ctx.save();
    ctx.beginPath();
    ctx.rect(geo.screenX + 1, top + 1, geo.screenStripW - 2, height - 2);
    ctx.clip();

    // Subtle phosphor afterglow along dense bins so interference stripes glow vividly
    const binH = height / HISTOGRAM_BINS;
    const maxCount = Math.max(4, state.histogramMax);
    for (let b = 0; b < HISTOGRAM_BINS; b++) {
      const c = state.histogram[b];
      if (c <= 0) continue;
      const intensity = Math.min(1, c / maxCount);
      ctx.fillStyle = state.params.detectorOn
        ? `rgba(245, 158, 11, ${(intensity * 0.22).toFixed(3)})`
        : `rgba(16, 185, 129, ${(intensity * 0.24).toFixed(3)})`;
      ctx.fillRect(geo.screenX + 1, top + b * binH, geo.screenStripW - 2, binH + 0.5);
    }

    // Draw each landed particle as a crisp glowing phosphor dot
    const cx = geo.screenX + geo.screenStripW * 0.5;
    const jitterHalf = geo.screenStripW * 0.38;

    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < state.hits.length; i++) {
      const hit = state.hits[i];
      const hx = cx + hit.xJitter * jitterHalf;
      const hy = geo.centerY + hit.y * geo.halfScreenH;
      const fresh = hit.age < 0.28 ? 1 - hit.age / 0.28 : 0;

      if (hit.collapsed) {
        ctx.fillStyle = fresh > 0 ? 'rgba(254, 243, 199, 0.96)' : 'rgba(251, 191, 36, 0.68)';
      } else {
        ctx.fillStyle = fresh > 0 ? 'rgba(209, 250, 229, 0.98)' : 'rgba(52, 211, 153, 0.68)';
      }

      const dotR = fresh > 0 ? 1.5 + fresh * 2.0 : 1.2;
      ctx.beginPath();
      ctx.arc(hx, hy, dotR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    ctx.restore();
  }

  private drawHistogramPanel(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    geo: {
      histLeft: number;
      histWidth: number;
      centerY: number;
      halfScreenH: number;
      compact: boolean;
    },
  ): void {
    const top = geo.centerY - geo.halfScreenH;
    const height = geo.halfScreenH * 2;
    const padInner = 6;
    const usableW = Math.max(24, geo.histWidth - padInner * 2);

    ctx.save();

    // Oscilloscope backing plate
    ctx.fillStyle = 'rgba(4, 11, 16, 0.86)';
    ctx.fillRect(geo.histLeft, top, geo.histWidth, height);
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(geo.histLeft, top, geo.histWidth, height);

    // Subtle oscilloscope gridlines
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.09)';
    ctx.beginPath();
    for (let i = 1; i < 4; i++) {
      const gx = geo.histLeft + (geo.histWidth * i) / 4;
      ctx.moveTo(gx, top);
      ctx.lineTo(gx, top + height);
    }
    for (let j = 1; j < 6; j++) {
      const gy = top + (height * j) / 6;
      ctx.moveTo(geo.histLeft, gy);
      ctx.lineTo(geo.histLeft + geo.histWidth, gy);
    }
    ctx.stroke();

    // Live Histogram Bars from real landed particles
    const binH = height / HISTOGRAM_BINS;
    const maxCount = Math.max(4, state.histogramMax);
    const barColor = state.params.detectorOn
      ? 'rgba(245, 158, 11, 0.72)'
      : 'rgba(16, 185, 129, 0.75)';
    const barEdge = state.params.detectorOn ? '#fbbf24' : '#34d399';

    ctx.fillStyle = barColor;
    for (let i = 0; i < HISTOGRAM_BINS; i++) {
      const count = state.histogram[i];
      if (count <= 0) continue;
      const frac = Math.min(1, count / maxCount);
      const bw = frac * usableW;
      const by = top + i * binH;
      ctx.fillRect(geo.histLeft + 2, by + 0.5, bw, Math.max(1, binH - 1));
    }

    // Smooth glowing polyline connecting histogram tips
    if (state.hits.length > 0) {
      ctx.strokeStyle = barEdge;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < HISTOGRAM_BINS; i++) {
        const frac = Math.min(1, state.histogram[i] / maxCount);
        const px = geo.histLeft + 2 + frac * usableW;
        const py = top + (i + 0.5) * binH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Optional Theoretical Probability Wave Curve P(y)
    if (state.params.showTheoryCurve) {
      ctx.save();
      ctx.strokeStyle = state.params.detectorOn
        ? 'rgba(253, 224, 71, 0.85)'
        : 'rgba(167, 243, 208, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      const bins = state.dist.bins;
      for (let i = 0; i < bins; i++) {
        const px = geo.histLeft + 2 + state.dist.pdf[i] * usableW * 0.94;
        const py = top + ((i + 0.5) / bins) * height;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Small legend at bottom of oscilloscope
    if (!geo.compact) {
      ctx.font = '700 10px ChakraPetch, sans-serif';
      ctx.fillStyle = state.params.detectorOn ? '#fbbf24' : '#34d399';
      ctx.textAlign = 'right';
      ctx.fillText(
        state.params.detectorOn ? '2-BAND COLLAPSE' : 'INTERFERENCE',
        geo.histLeft + geo.histWidth - 6,
        top + height - 6,
      );
    }

    ctx.restore();
  }
}
