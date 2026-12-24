import { CosmicEvent, EventMeasurement, MissionPhase, ScreenState } from '../types';
import { computeVelocityKmS } from '../data/events';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ObservatoryLayout {
  width: number;
  height: number;
  isCompact: boolean;
  skyRect: Rect;
  hubbleRect: Rect | null;
  scopeRect: Rect;
}

export interface KilonovaParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface RenderAssets {
  bgSpace: HTMLImageElement | null;
  kilonova: HTMLImageElement | null;
  neutronStars: HTMLImageElement | null;
  hostGalaxy: HTMLImageElement | null;
}

export interface RenderState {
  screen: ScreenState;
  time: number;
  event: CosmicEvent;
  phase: MissionPhase;
  dragX: number; // 0..1 inside scopeRect
  dragY: number; // 0..1 inside scopeRect (0.5 = center)
  redshiftSlider: number; // 0..1 normalized redshift offset
  coherence: number; // 0..1
  isDragging: boolean;
  isRewinding: boolean;
  rewindProgress: number; // 0..1
  kilonovaBurstProgress: number; // 0..1
  showTutorialHint: boolean;
  measurements: EventMeasurement[];
  particles: KilonovaParticle[];
}

export class ObservatoryRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private assets: RenderAssets = {
    bgSpace: null,
    kilonova: null,
    neutronStars: null,
    hostGalaxy: null,
  };
  private layout: ObservatoryLayout;
  private dpr = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D rendering context');
    }
    this.ctx = ctx;
    this.layout = this.computeLayout(window.innerWidth, window.innerHeight);
    this.resize();
  }

  async loadAssets(): Promise<void> {
    const loadImg = (src: string): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    const [bgSpace, kilonova, neutronStars, hostGalaxy] = await Promise.all([
      loadImg('assets/backgrounds/space_observatory_bg.png'),
      loadImg('assets/sprites/kilonova_burst.png'),
      loadImg('assets/sprites/neutron_stars_pair.png'),
      loadImg('assets/sprites/host_galaxy.png'),
    ]);

    this.assets = { bgSpace, kilonova, neutronStars, hostGalaxy };
  }

  resize(): void {
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(300, window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.layout = this.computeLayout(w, h);
  }

  getLayout(): ObservatoryLayout {
    return this.layout;
  }

  private computeLayout(width: number, height: number): ObservatoryLayout {
    const isCompact = width < 720 || height < 480;
    const padX = isCompact ? 10 : 18;

    let topSafe = isCompact ? 106 : 124;
    let bottomSafe = isCompact ? 82 : 88;

    const guideEl = document.getElementById('guide-banner');
    const topEl = document.getElementById('hud-top');
    const bottomEl = document.getElementById('hud-bottom');

    if (guideEl && !guideEl.classList.contains('hidden')) {
      const r = guideEl.getBoundingClientRect();
      if (r.bottom > 0) topSafe = Math.max(topSafe, Math.ceil(r.bottom + 8));
    } else if (topEl && !topEl.classList.contains('hidden')) {
      const r = topEl.getBoundingClientRect();
      if (r.bottom > 0) topSafe = Math.max(topSafe, Math.ceil(r.bottom + 8));
    }

    if (bottomEl && !bottomEl.classList.contains('hidden')) {
      const r = bottomEl.getBoundingClientRect();
      if (r.top > 0) bottomSafe = Math.max(bottomSafe, Math.ceil(height - r.top + 8));
    }

    const availH = Math.max(150, height - topSafe - bottomSafe);
    const availW = width - padX * 2;
    const gap = isCompact ? 8 : 14;

    const topRowH = Math.max(66, Math.min(availH * 0.40, isCompact ? 145 : 245));
    const scopeH = Math.max(104, availH - topRowH - gap);

    const showHubbleSide = width >= 760 && height >= 460;
    const skyW = showHubbleSide ? Math.floor(availW * 0.61) : availW;
    const hubbleW = showHubbleSide ? availW - skyW - gap : 0;

    return {
      width,
      height,
      isCompact,
      skyRect: { x: padX, y: topSafe, w: skyW, h: topRowH },
      hubbleRect: showHubbleSide
        ? { x: padX + skyW + gap, y: topSafe, w: hubbleW, h: topRowH }
        : null,
      scopeRect: { x: padX, y: topSafe + topRowH + gap, w: availW, h: scopeH },
    };
  }

  render(state: RenderState): void {
    const ctx = this.ctx;
    const { width, height } = this.layout;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Deep space observatory backdrop
    this.drawBackdrop(ctx, width, height, state.time);

    // If on title screen, draw a luminous live preview of neutron stars + waves
    if (state.screen === 'title') {
      this.drawTitleLiveBackdrop(ctx, width, height, state.time);
      ctx.restore();
      return;
    }

    // 2. Sky Alert Viewport (LIGO sky localization + neutron stars + host galaxy)
    this.drawSkyAlertPanel(ctx, this.layout.skyRect, state);

    // 3. Live Hubble Expansion Graph (on wide screens)
    if (this.layout.hubbleRect) {
      this.drawHubblePanel(ctx, this.layout.hubbleRect, state);
    }

    // 4. Main Optics Oscilloscope or Optical Spectrometer
    if (state.phase === 'align_wave') {
      this.drawOscilloscopePanel(ctx, this.layout.scopeRect, state);
    } else if (state.phase === 'calibrate_redshift') {
      this.drawSpectrometerPanel(ctx, this.layout.scopeRect, state);
    } else {
      // During kilonova burst, keep oscilloscope glowing golden beneath
      this.drawOscilloscopePanel(ctx, this.layout.scopeRect, state);
    }

    // 5. Gentle Cosmic Rewind Sweep VFX
    if (state.isRewinding) {
      this.drawRewindSweep(ctx, this.layout.scopeRect, state.rewindProgress);
    }

    // 6. Golden Kilonova Burst Celebration
    if (state.kilonovaBurstProgress > 0) {
      this.drawKilonovaCelebration(ctx, width, height, state.kilonovaBurstProgress, state.time);
    }

    // 7. Particles (sparks, golden ejecta, alignment glints)
    this.drawParticles(ctx, state.particles);

    ctx.restore();
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, time: number): void {
    ctx.fillStyle = '#060916';
    ctx.fillRect(0, 0, w, h);

    if (this.assets.bgSpace) {
      const img = this.assets.bgSpace;
      const scale = Math.max(w / img.width, h / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      const dx = (w - dw) * 0.5;
      const dy = (h - dh) * 0.5;
      ctx.globalAlpha = 0.88;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.globalAlpha = 1;
    }

    // Subtle animated starlight twinkle
    ctx.save();
    for (let i = 0; i < 28; i++) {
      const sx = ((i * 197.3) % 1) * w;
      const sy = ((i * 311.7) % 1) * h;
      const pulse = 0.35 + 0.65 * Math.sin(time * 1.4 + i * 2.1);
      ctx.fillStyle = i % 3 === 0 ? `rgba(72,229,255,${pulse * 0.6})` : `rgba(255,220,150,${pulse * 0.5})`;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 5 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawTitleLiveBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, time: number): void {
    // Glowing animated neutron star pair & golden kilonova aura behind title card
    const cx = w * 0.5;
    const cy = h * 0.45;
    const minDim = Math.min(w, h);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    if (this.assets.neutronStars) {
      const size = minDim * 0.62;
      ctx.save();
      ctx.translate(cx - minDim * 0.22, cy);
      ctx.rotate(time * 0.35);
      ctx.globalAlpha = 0.55;
      ctx.drawImage(this.assets.neutronStars, -size * 0.5, -size * 0.5, size, size);
      ctx.restore();
    }

    if (this.assets.kilonova) {
      const size = minDim * 0.56 * (0.96 + 0.05 * Math.sin(time * 2));
      ctx.save();
      ctx.translate(cx + minDim * 0.24, cy);
      ctx.rotate(-time * 0.12);
      ctx.globalAlpha = 0.48;
      ctx.drawImage(this.assets.kilonova, -size * 0.5, -size * 0.5, size, size);
      ctx.restore();
    }
    ctx.restore();

    // Animated dual chirp preview wave across bottom third
    const waveY = h * 0.82;
    ctx.save();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(72, 229, 255, 0.55)';
    ctx.shadowColor = '#48e5ff';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 4) {
      const u = x / w;
      const env = Math.exp(-Math.pow((u - 0.52) / 0.25, 2));
      const freq = 14 + u * 45;
      const y = waveY + Math.sin(u * freq - time * 3.2) * 34 * env;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 190, 59, 0.55)';
    ctx.shadowColor = '#ffbe3b';
    ctx.beginPath();
    for (let x = 0; x <= w; x += 4) {
      const u = x / w;
      const env = Math.exp(-Math.pow((u - 0.58) / 0.14, 2));
      const y = waveY + Math.cos(u * 38 - time * 2.4) * 28 * env;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawPanelFrame(ctx: CanvasRenderingContext2D, r: Rect, title: string, accent = '#48e5ff'): void {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 14, 34, 0.68)';
    this.roundRectPath(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.fill();

    ctx.strokeStyle = 'rgba(72, 229, 255, 0.28)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Header label pill
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.fillStyle = accent;
    ctx.fillText(title, r.x + 12, r.y + 18);
    ctx.restore();
  }

  private drawSkyAlertPanel(ctx: CanvasRenderingContext2D, r: Rect, state: RenderState): void {
    const ev = state.event;
    const skyHeader =
      r.w < 460
        ? `SKY ALERT • ${ev.hostGalaxy}`
        : `SKY ALERT • ${ev.hostGalaxy} (${ev.constellation}) • ${ev.dateLabel}`;
    this.drawPanelFrame(ctx, r, skyHeader, '#ffbe3b');

    ctx.save();
    this.roundRectPath(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 13);
    ctx.clip();

    // Subtle celestial RA/Dec coordinate grid
    ctx.strokeStyle = 'rgba(72, 229, 255, 0.09)';
    ctx.lineWidth = 1;
    const cols = 6;
    const rows = 3;
    for (let i = 1; i < cols; i++) {
      const gx = r.x + (r.w * i) / cols;
      ctx.beginPath();
      ctx.moveTo(gx, r.y + 24);
      ctx.lineTo(gx, r.y + r.h);
      ctx.stroke();
    }
    for (let j = 1; j < rows; j++) {
      const gy = r.y + 24 + ((r.h - 24) * j) / rows;
      ctx.beginPath();
      ctx.moveTo(r.x, gy);
      ctx.lineTo(r.x + r.w, gy);
      ctx.stroke();
    }

    const cx = r.x + r.w * ev.skyPos.x;
    const cy = r.y + 22 + (r.h - 24) * ev.skyPos.y;
    const minSky = Math.min(r.w, r.h - 24);

    // Host galaxy sprite (screen blend eliminates any dark outer feathering)
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    if (this.assets.hostGalaxy) {
      const gSize = minSky * (state.phase === 'calibrate_redshift' ? 0.92 : 0.68);
      ctx.globalAlpha = state.phase === 'calibrate_redshift' ? 0.96 : 0.45 + state.coherence * 0.5;
      ctx.drawImage(this.assets.hostGalaxy, cx - gSize * 0.5, cy - gSize * 0.5, gSize, gSize);
    }

    // Orbiting neutron star binary indicator
    if (this.assets.neutronStars && state.phase === 'align_wave') {
      const nSize = minSky * 0.54;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(state.time * (0.9 + state.coherence * 4.5));
      ctx.globalAlpha = 0.5 + state.coherence * 0.45;
      ctx.drawImage(this.assets.neutronStars, -nSize * 0.5, -nSize * 0.5, nSize, nSize);
      ctx.restore();
    }
    ctx.restore();

    // LIGO sky localization contour ellipse (tightens as alignment improves!)
    const spread = 1.35 - state.coherence * 0.72;
    const rx = minSky * 0.48 * spread;
    const ry = minSky * 0.24 * spread;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.32);
    ctx.strokeStyle = state.coherence > 0.78 ? '#ffbe3b' : '#48e5ff';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Outer violet 90% confidence contour
    ctx.strokeStyle = 'rgba(168, 107, 255, 0.55)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 1.35, ry * 1.35, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Pulsing golden Fermi gamma-ray / optical alert reticle
    const pulse = (state.time * 1.2) % 1;
    ctx.strokeStyle = `rgba(255, 190, 59, ${(1 - pulse) * 0.85})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 10 + pulse * minSky * 0.32, 0, Math.PI * 2);
    ctx.stroke();

    // Status tag in top-right of sky panel
    const statusText =
      state.phase === 'align_wave'
        ? state.coherence > 0.78
          ? 'SKY LOCK READY'
          : 'LIGO + FERMI ALERT'
        : '70 TELESCOPES LOCKED';
    ctx.font = '700 11px "Space Mono", monospace';
    const tw = ctx.measureText(statusText).width;
    ctx.fillStyle = state.phase === 'calibrate_redshift' || state.coherence > 0.78 ? '#ffbe3b' : '#48e5ff';
    ctx.fillText(statusText, r.x + r.w - tw - 12, r.y + 18);

    ctx.restore();
  }

  private drawHubblePanel(ctx: CanvasRenderingContext2D, r: Rect, state: RenderState): void {
    this.drawPanelFrame(ctx, r, 'COSMIC EXPANSION (HUBBLE PLOT)', '#48e5ff');

    const padL = 44;
    const padR = 16;
    const padT = 32;
    const padB = 28;
    const gx = r.x + padL;
    const gy = r.y + padT;
    const gw = Math.max(40, r.w - padL - padR);
    const gh = Math.max(40, r.h - padT - padB);

    const maxD = 165; // Mpc
    const maxV = 12000; // km/s

    ctx.save();
    // Axes
    ctx.strokeStyle = 'rgba(157, 183, 216, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, gy + gh);
    ctx.lineTo(gx + gw, gy + gh);
    ctx.stroke();

    // Reference H0 = 70 km/s/Mpc line
    ctx.strokeStyle = 'rgba(72, 229, 255, 0.45)';
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(gx, gy + gh);
    const endX = gx + (maxD / maxD) * gw;
    const endY = gy + gh - ((70 * maxD) / maxV) * gh;
    ctx.lineTo(endX, Math.max(gy, endY));
    ctx.stroke();
    ctx.setLineDash([]);

    // Axis labels
    ctx.font = '700 10px "Space Mono", monospace';
    ctx.fillStyle = '#9db7d8';
    ctx.fillText('v (km/s)', r.x + 8, gy + 10);
    ctx.fillText('Distance (Mpc)', gx + gw - 84, gy + gh + 18);
    ctx.fillStyle = 'rgba(72, 229, 255, 0.8)';
    ctx.fillText('H₀ ≈ 70', gx + gw - 52, Math.max(gy + 12, endY + 12));

    // Plot completed standard siren measurements
    for (const m of state.measurements) {
      const px = gx + Math.min(1, m.distanceMpc / maxD) * gw;
      const py = gy + gh - Math.min(1, m.velocityKmS / maxV) * gh;
      ctx.fillStyle = '#ffbe3b';
      ctx.shadowColor = '#ffbe3b';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#edf6ff';
      ctx.font = '700 9px "Space Mono", monospace';
      ctx.fillText(m.code, px + 7, py + 3);
    }

    // Live preview point during redshift calibration
    if (state.phase === 'calibrate_redshift') {
      const currentZ = 0.004 + state.redshiftSlider * 0.036;
      const currentV = computeVelocityKmS(currentZ);
      const px = gx + Math.min(1, state.event.distanceMpc / maxD) * gw;
      const py = gy + gh - Math.min(1, currentV / maxV) * gh;
      ctx.strokeStyle = '#48e5ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 6 + Math.sin(state.time * 6) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawOscilloscopePanel(ctx: CanvasRenderingContext2D, r: Rect, state: RenderState): void {
    const ev = state.event;
    const modeLabel =
      r.w < 520
        ? ev.requiresAmplitudeMatch
          ? 'OSCILLOSCOPE • DRAG TIME & HEIGHT'
          : 'OSCILLOSCOPE • DRAG GOLDEN SIGNAL'
        : ev.requiresAmplitudeMatch
          ? 'OPTICS WAVE OSCILLOSCOPE • DRAG HORIZONTALLY (TIME) & VERTICALLY (AMPLITUDE)'
          : 'OPTICS WAVE OSCILLOSCOPE • DRAG GOLDEN FERMI SIGNAL TO LIGO CHIRP PEAK';
    this.drawPanelFrame(ctx, r, modeLabel, '#48e5ff');

    const padX = 16;
    const padTop = 30;
    const padBot = 24;
    const inner: Rect = {
      x: r.x + padX,
      y: r.y + padTop,
      w: r.w - padX * 2,
      h: Math.max(60, r.h - padTop - padBot),
    };
    const midY = inner.y + inner.h * 0.5;
    const maxWaveH = inner.h * 0.42;

    ctx.save();
    // Graticule grid
    ctx.strokeStyle = 'rgba(72, 229, 255, 0.11)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 8; i++) {
      const gx = inner.x + (inner.w * i) / 8;
      ctx.beginPath();
      ctx.moveTo(gx, inner.y);
      ctx.lineTo(gx, inner.y + inner.h);
      ctx.stroke();
    }
    for (let j = 0; j <= 4; j++) {
      const gy = inner.y + (inner.h * j) / 4;
      ctx.beginPath();
      ctx.moveTo(inner.x, gy);
      ctx.lineTo(inner.x + inner.w, gy);
      ctx.stroke();
    }

    // Center axis
    ctx.strokeStyle = 'rgba(157, 183, 216, 0.25)';
    ctx.beginPath();
    ctx.moveTo(inner.x, midY);
    ctx.lineTo(inner.x + inner.w, midY);
    ctx.stroke();

    // Target LIGO Merger Peak + 1.7s window marker
    const targetX = inner.x + inner.w * ev.targetTimeNorm;
    const targetY = ev.requiresAmplitudeMatch
      ? inner.y + inner.h * (0.5 - (ev.targetAmpNorm - 0.5) * 0.65)
      : midY;

    // Subtle target correlation zone band
    ctx.fillStyle =
      state.coherence > 0.78 ? 'rgba(255, 190, 59, 0.16)' : 'rgba(72, 229, 255, 0.08)';
    ctx.fillRect(targetX - 24, inner.y, 48, inner.h);

    ctx.strokeStyle =
      state.coherence > 0.78 ? 'rgba(255, 190, 59, 0.85)' : 'rgba(72, 229, 255, 0.45)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(targetX, inner.y);
    ctx.lineTo(targetX, inner.y + inner.h);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '700 10px "Space Mono", monospace';
    ctx.fillStyle = '#8af1ff';
    ctx.textAlign = 'center';
    ctx.fillText(`+${ev.gammaDelaySec.toFixed(1)}s TARGET`, targetX, inner.y + 13);
    ctx.textAlign = 'left';

    // 1) LIGO Gravitational-Wave Chirp (Cyan / Violet)
    const ligoPeakX = ev.targetTimeNorm - 0.06; // Chirp peaks just before the +1.7s gamma-ray flash
    ctx.save();
    ctx.beginPath();
    const steps = Math.max(120, Math.floor(inner.w / 2.5));
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const px = inner.x + u * inner.w;
      const val = this.evalLigoChirp(u, ligoPeakX, ev.chirpAmplitude, ev.noiseLevel, state.time);
      const py = midY - val * maxWaveH;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = '#a86bff';
    ctx.lineWidth = 4.5;
    ctx.globalAlpha = 0.35;
    ctx.stroke();

    ctx.strokeStyle = '#48e5ff';
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = 0.96;
    ctx.shadowColor = '#48e5ff';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.restore();

    // 2) Draggable Fermi Gamma-Ray + Optical Kilonova Signal (Amber / Gold)
    const handleX = inner.x + state.dragX * inner.w;
    const userAmpScale = ev.requiresAmplitudeMatch
      ? Math.max(0.22, Math.min(1.0, 0.5 + (0.5 - state.dragY) * 1.15))
      : ev.chirpAmplitude;
    const handleY = ev.requiresAmplitudeMatch ? inner.y + state.dragY * inner.h : midY;

    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const px = inner.x + u * inner.w;
      const val = this.evalFermiSignal(u, state.dragX, userAmpScale, state.time);
      const py = midY - val * maxWaveH;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }

    // Outer golden glow
    ctx.strokeStyle = state.coherence > 0.78 ? '#ffe27a' : '#ff8c2e';
    ctx.lineWidth = 5.5;
    ctx.globalAlpha = 0.3 + state.coherence * 0.25;
    ctx.stroke();

    // Crisp core golden trace
    ctx.strokeStyle = state.coherence > 0.78 ? '#fff0a6' : '#ffbe3b';
    ctx.lineWidth = 2.6;
    ctx.globalAlpha = 1;
    ctx.shadowColor = '#ffbe3b';
    ctx.shadowBlur = 12 + state.coherence * 10;
    ctx.stroke();
    ctx.restore();

    // If amplitude matching is active, show subtle target amplitude reticle
    if (ev.requiresAmplitudeMatch) {
      ctx.save();
      ctx.strokeStyle = 'rgba(72, 229, 255, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(targetX, targetY, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Tactile Drag Handle on the Golden Signal
    ctx.save();
    const radius = state.isDragging ? 22 : 19;
    const pulseR = radius + 5 + Math.sin(state.time * 5) * 3;

    ctx.strokeStyle = state.coherence > 0.78 ? 'rgba(255, 240, 150, 0.9)' : 'rgba(255, 190, 59, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(handleX, handleY, pulseR, 0, Math.PI * 2);
    ctx.stroke();

    const grad = ctx.createRadialGradient(handleX, handleY, 2, handleX, handleY, radius);
    grad.addColorStop(0, '#fff7cc');
    grad.addColorStop(0.55, '#ffbe3b');
    grad.addColorStop(1, 'rgba(255, 140, 46, 0.85)');
    ctx.fillStyle = grad;
    ctx.shadowColor = '#ffbe3b';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(handleX, handleY, radius, 0, Math.PI * 2);
    ctx.fill();

    // Left/Right arrows inside handle
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#091022';
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ev.requiresAmplitudeMatch ? '✛' : '↔', handleX, handleY + 0.5);

    ctx.fillStyle = '#ffd778';
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.fillText('FERMI GRB', handleX, Math.max(inner.y + 12, handleY - radius - 10));
    ctx.restore();

    // Animated Tutorial Ghost Arrow on Event 1 before aligned
    if (state.showTutorialHint && state.coherence < 0.78 && !state.isDragging) {
      this.drawTutorialArrow(ctx, handleX + 28, handleY, targetX - 18, targetY, state.time);
    }

    // Legend tags
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.fillStyle = '#48e5ff';
    ctx.fillText('— LIGO CHIRP (GRAVITY)', inner.x, inner.y + inner.h + 15);
    ctx.fillStyle = '#ffbe3b';
    const legR = '— FERMI + OPTICAL';
    ctx.fillText(legR, inner.x + inner.w - ctx.measureText(legR).width, inner.y + inner.h + 15);

    ctx.restore();
  }

  private drawSpectrometerPanel(ctx: CanvasRenderingContext2D, r: Rect, state: RenderState): void {
    const ev = state.event;
    const specTitle =
      r.w < 540
        ? 'SPECTROMETER • MATCH REDSHIFT BANDS'
        : 'OPTICAL SPECTROMETER • DRAG CYAN REFERENCE LINES ONTO REDSHIFTED GALAXY BANDS';
    this.drawPanelFrame(ctx, r, specTitle, '#ffbe3b');

    const padX = 20;
    const padTop = 34;
    const padBot = 28;
    const inner: Rect = {
      x: r.x + padX,
      y: r.y + padTop,
      w: r.w - padX * 2,
      h: Math.max(66, r.h - padTop - padBot),
    };

    const bandH = Math.min(62, inner.h * 0.48);
    const bandY = inner.y + (inner.h - bandH) * 0.45;

    ctx.save();
    // Luminous visible light rainbow spectrum
    const specGrad = ctx.createLinearGradient(inner.x, 0, inner.x + inner.w, 0);
    specGrad.addColorStop(0.0, '#4322a8');
    specGrad.addColorStop(0.18, '#2868f0');
    specGrad.addColorStop(0.36, '#1fd4e8');
    specGrad.addColorStop(0.54, '#39dc7c');
    specGrad.addColorStop(0.70, '#f0d838');
    specGrad.addColorStop(0.84, '#f57e25');
    specGrad.addColorStop(1.0, '#c82032');

    this.roundRectPath(ctx, inner.x, bandY, inner.w, bandH, 10);
    ctx.fillStyle = specGrad;
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Base rest-frame line positions (normalized 0..1)
    const restLines = [0.22, 0.44, 0.61, 0.74];
    const lineNames = ['H-β', 'O-III', 'Na-D', 'H-α (Au)'];

    // Target redshift offset based on ev.redshiftZ (0.004..0.040 -> 0..0.20 screen shift)
    const targetNorm = Math.max(0.06, Math.min(0.94, (ev.redshiftZ - 0.004) / 0.036));
    const maxShift = 0.21;
    const targetShift = targetNorm * maxShift;
    const userShift = state.redshiftSlider * maxShift;

    // Draw Observed Redshifted Galaxy Absorption Bands (dark dips + gold markers)
    for (let i = 0; i < restLines.length; i++) {
      const ox = inner.x + (restLines[i] + targetShift) * inner.w;
      ctx.fillStyle = 'rgba(6, 9, 22, 0.88)';
      ctx.fillRect(ox - 3.5, bandY, 7, bandH);

      // Gold target diamond above band
      ctx.fillStyle = '#ffbe3b';
      ctx.beginPath();
      ctx.moveTo(ox, bandY - 4);
      ctx.lineTo(ox - 5, bandY - 12);
      ctx.lineTo(ox + 5, bandY - 12);
      ctx.closePath();
      ctx.fill();
    }

    // Draw Draggable Reference Template Lines (glowing cyan)
    for (let i = 0; i < restLines.length; i++) {
      const ux = inner.x + (restLines[i] + userShift) * inner.w;
      ctx.strokeStyle = state.coherence > 0.8 ? '#fff0a6' : '#48e5ff';
      ctx.lineWidth = 3;
      ctx.shadowColor = state.coherence > 0.8 ? '#ffbe3b' : '#48e5ff';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(ux, bandY - 8);
      ctx.lineTo(ux, bandY + bandH + 10);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.font = '700 10px "Space Mono", monospace';
      ctx.fillStyle = '#edf6ff';
      ctx.textAlign = 'center';
      ctx.fillText(lineNames[i], ux, bandY + bandH + 22);
    }

    // Tactile drag handle below spectrum bar
    const handleX = inner.x + (restLines[1] + userShift) * inner.w;
    const handleY = bandY + bandH * 0.5;
    ctx.fillStyle = state.coherence > 0.8 ? '#ffbe3b' : '#48e5ff';
    ctx.shadowColor = '#48e5ff';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(handleX, handleY, state.isDragging ? 20 : 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#071022';
    ctx.font = '700 13px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('↔', handleX, handleY);

    if (state.showTutorialHint && state.coherence < 0.8 && !state.isDragging) {
      const targetHandleX = inner.x + (restLines[1] + targetShift) * inner.w;
      this.drawTutorialArrow(ctx, handleX + 24, handleY, targetHandleX - 10, handleY, state.time);
    }

    ctx.textAlign = 'left';
    ctx.font = '700 10px "Space Mono", monospace';
    ctx.fillStyle = '#8af1ff';
    ctx.fillText('BLUE (SHORTER λ)', inner.x, inner.y + 8);
    ctx.fillStyle = '#ff9868';
    const redLbl = 'RED (STRETCHED BY EXPANSION →)';
    ctx.fillText(redLbl, inner.x + inner.w - ctx.measureText(redLbl).width, inner.y + 8);

    ctx.restore();
  }

  private drawTutorialArrow(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    time: number
  ): void {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    if (dist < 24) return;
    const t = (time * 1.15) % 1;
    const cx = x1 + (x2 - x1) * t;
    const cy = y1 + (y2 - y1) * t;

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 215, 110, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Moving glowing dot indicating drag direction
    ctx.fillStyle = '#fff0a6';
    ctx.shadowColor = '#ffbe3b';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawRewindSweep(ctx: CanvasRenderingContext2D, r: Rect, progress: number): void {
    ctx.save();
    this.roundRectPath(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.clip();

    // Violet rewind tint
    const alpha = Math.sin(progress * Math.PI) * 0.28;
    ctx.fillStyle = `rgba(168, 107, 255, ${alpha})`;
    ctx.fillRect(r.x, r.y, r.w, r.h);

    // Sweeping vertical rewind beam right -> left
    const beamX = r.x + r.w * (1 - progress);
    const grad = ctx.createLinearGradient(beamX - 40, 0, beamX + 40, 0);
    grad.addColorStop(0, 'rgba(168, 107, 255, 0)');
    grad.addColorStop(0.5, 'rgba(210, 170, 255, 0.75)');
    grad.addColorStop(1, 'rgba(168, 107, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(beamX - 40, r.y, 80, r.h);

    ctx.restore();
  }

  private drawKilonovaCelebration(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    progress: number,
    time: number
  ): void {
    const cx = w * 0.5;
    const cy = h * 0.46;
    const maxR = Math.max(w, h) * 0.72;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // Golden screen flash glow
    const flashAlpha = Math.sin(Math.min(1, progress * 1.4) * Math.PI) * 0.48;
    const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, maxR * (0.4 + progress * 0.6));
    bgGrad.addColorStop(0, `rgba(255, 245, 190, ${flashAlpha + 0.25})`);
    bgGrad.addColorStop(0.4, `rgba(255, 190, 59, ${flashAlpha})`);
    bgGrad.addColorStop(1, 'rgba(255, 140, 46, 0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Radiant kilonova burst sprite expanding
    if (this.assets.kilonova) {
      const scale = 0.25 + Math.pow(progress, 0.6) * 1.15;
      const size = Math.min(w, h) * 0.78 * scale;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.22);
      ctx.globalAlpha = Math.min(1, progress * 2.2) * (1 - Math.max(0, progress - 0.75) * 1.6);
      ctx.drawImage(this.assets.kilonova, -size * 0.5, -size * 0.5, size, size);
      ctx.restore();
    }

    // Expanding shockwave rings
    const ringR = progress * maxR * 0.85;
    ctx.strokeStyle = `rgba(255, 224, 120, ${Math.max(0, 1 - progress) * 0.85})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(72, 229, 255, ${Math.max(0, 1 - progress) * 0.6})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR * 0.75, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, particles: KilonovaParticle[]): void {
    if (particles.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private evalLigoChirp(
    u: number,
    peakU: number,
    amplitude: number,
    noiseLevel: number,
    time: number
  ): number {
    const dt = u - peakU;
    let signal = 0;
    if (dt <= 0.035) {
      // Inspiral chirp: amplitude grows and frequency accelerates toward merger
      const dist = Math.max(0, -dt);
      const env = Math.exp(-dist * 5.2) * (dt > 0 ? Math.exp(-dt * 75) : 1);
      const phase = 65 * Math.pow(Math.max(0.01, 0.55 - dist), 2.15) - time * 2.2;
      signal = Math.sin(phase) * env * amplitude;
    } else {
      // Ringdown decay
      signal = Math.sin((u - peakU) * 180) * Math.exp(-(u - peakU) * 42) * amplitude * 0.4;
    }
    if (noiseLevel > 0) {
      const n =
        Math.sin(u * 193 + time * 7) * 0.45 +
        Math.cos(u * 317 - time * 11) * 0.35 +
        Math.sin(u * 503 + time * 5) * 0.2;
      signal += n * noiseLevel * 0.42;
    }
    return Math.max(-1, Math.min(1, signal));
  }

  private evalFermiSignal(u: number, centerU: number, amplitude: number, time: number): number {
    const d = u - centerU;
    // Sharp gamma-ray burst spike + trailing golden kilonova light curve
    const grbSpike = Math.exp(-Math.pow(d / 0.026, 2)) * Math.cos(d * 105 - time * 3.2) * 0.82;
    const kilonovaGlow =
      d > -0.02 ? Math.exp(-Math.max(0, d) * 10.5) * 0.44 * Math.sin(d * 48 - time * 2.0) : 0;
    return Math.max(-0.92, Math.min(0.92, (grbSpike + kilonovaGlow) * amplitude));
  }

  private roundRectPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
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
