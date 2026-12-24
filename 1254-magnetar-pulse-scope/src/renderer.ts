import { SimState } from './types';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export class ScopeRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement | null = null;
  private bgReady = false;
  private width = 1280;
  private height = 720;
  private dpr = 1;

  // Dynamic safe insets measured from DOM HUD
  private topInset = 68;
  private bottomInset = 185;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D canvas context');
    this.ctx = ctx;

    const img = new Image();
    img.onload = () => {
      this.bgImg = img;
      this.bgReady = true;
    };
    img.src = 'assets/bg_deep_space.png';
  }

  resize(topInset: number, bottomInset: number): void {
    this.topInset = topInset;
    this.bottomInset = bottomInset;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(300, window.innerHeight);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  render(state: SimState): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // 1. Deep space background
    ctx.fillStyle = '#060714';
    ctx.fillRect(0, 0, w, h);

    if (this.bgReady && this.bgImg) {
      const imgAspect = this.bgImg.width / this.bgImg.height;
      const viewAspect = w / h;
      let dw = w;
      let dh = h;
      let dx = 0;
      let dy = 0;
      if (viewAspect > imgAspect) {
        dh = w / imgAspect;
        dy = (h - dh) * 0.5;
      } else {
        dw = h * imgAspect;
        dx = (w - dw) * 0.5;
      }
      ctx.save();
      ctx.globalAlpha = 0.58;
      ctx.drawImage(this.bgImg, dx, dy, dw, dh);
      ctx.restore();
    }

    // Subtle deep radial vignette
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.15, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
    vig.addColorStop(0, 'rgba(6, 7, 20, 0.08)');
    vig.addColorStop(1, 'rgba(6, 7, 20, 0.72)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Compute active workspace rectangle between top HUD and bottom control deck
    const padX = Math.max(12, Math.min(24, w * 0.02));
    const usableTop = state.screen === 'title' ? 24 : this.topInset + 8;
    const usableBottom = state.screen === 'title' ? h - 24 : Math.max(usableTop + 140, h - this.bottomInset - 8);
    const usableH = Math.max(140, usableBottom - usableTop);
    const usableW = Math.max(240, w - padX * 2);

    const isPortrait = h > w * 1.05;
    let magRect: Rect;
    let scopeRect: Rect;

    if (isPortrait) {
      const magH = Math.floor(usableH * 0.44);
      const gap = 10;
      magRect = { x: padX, y: usableTop, w: usableW, h: magH };
      scopeRect = { x: padX, y: usableTop + magH + gap, w: usableW, h: Math.max(110, usableH - magH - gap) };
    } else {
      const gap = 14;
      const magW = Math.floor(usableW * 0.44);
      magRect = { x: padX, y: usableTop, w: magW, h: usableH };
      scopeRect = { x: padX + magW + gap, y: usableTop, w: usableW - magW - gap, h: usableH };
    }

    // 2. Render Magnetar & Twisted Flux Loops Viewport
    this.drawMagnetarPanel(magRect, state);

    // 3. Render FRB Dispersion Oscilloscope & Waterfall Spectrogram
    this.drawOscilloscopePanel(scopeRect, state);

    // 4. Screen-wide Starquake Overload Flash & Vignette
    if (state.starquakeActive || state.flareFlash > 0.01) {
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 12);
      const dangerAlpha =
        state.flareFlash * 0.36 +
        (state.starquakeActive ? (state.overloadLevel / 100) * 0.32 * (0.55 + 0.45 * pulse) : 0);

      ctx.save();
      const edgeGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.2, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      edgeGrad.addColorStop(0, `rgba(255, 42, 133, ${dangerAlpha * 0.25})`);
      edgeGrad.addColorStop(1, `rgba(255, 42, 133, ${dangerAlpha})`);
      ctx.fillStyle = edgeGrad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // 5. Breakthrough Celebration Shimmer
    if (state.breakthroughFlash > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(0, 240, 255, ${state.breakthroughFlash * 0.22})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  private drawMagnetarPanel(rect: Rect, state: SimState): void {
    const ctx = this.ctx;
    ctx.save();

    // Subtle diegetic frame
    this.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
    ctx.fillStyle = 'rgba(8, 10, 26, 0.52)';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = state.starquakeActive
      ? 'rgba(255, 42, 133, 0.7)'
      : 'rgba(157, 78, 221, 0.35)';
    ctx.stroke();

    ctx.clip();

    const cx = rect.x + rect.w * 0.5;
    const cy = rect.y + rect.h * 0.52;
    const minDim = Math.min(rect.w, rect.h);
    const coreR = Math.max(18, Math.min(44, minDim * 0.145));
    const maxOrbitR = Math.max(coreR + 34, minDim * 0.43);

    // Header label inside viewport
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#C77DFF';
    ctx.fillText('MAGNETAR // 10¹⁵ GAUSS FLUX FIELD', rect.x + 12, rect.y + 20);

    // Standoff Danger Aura (inner warp risk zone)
    const warpR = coreR + (maxOrbitR - coreR) * 0.28;
    const optR = coreR + (maxOrbitR - coreR) * 0.62;

    const warpGrad = ctx.createRadialGradient(cx, cy, coreR, cx, cy, warpR * 1.15);
    warpGrad.addColorStop(0, 'rgba(255, 42, 133, 0.24)');
    warpGrad.addColorStop(0.7, 'rgba(157, 78, 221, 0.12)');
    warpGrad.addColorStop(1, 'rgba(157, 78, 221, 0)');
    ctx.fillStyle = warpGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, warpR * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Concentric standoff distance guide rings
    ctx.setLineDash([4, 5]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255, 42, 133, 0.35)';
    ctx.beginPath();
    ctx.arc(cx, cy, warpR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(cx, cy, optR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Twisted Magnetospheric Flux Loops (10 dipole arches with helical twist)
    const loopCount = 10;
    const tilt = Math.sin(state.magnetarAngle * 0.6) * 0.32;
    const twistAmount = state.fluxTwist;

    for (let i = 0; i < loopCount; i++) {
      const phi = (i / loopCount) * Math.PI * 2 + state.magnetarAngle * 0.45;
      const depth = Math.sin(phi); // -1..1 for 3D projection depth
      const reach = coreR * (2.2 + (i % 2) * 0.85) * (0.85 + 0.18 * Math.cos(phi));
      const loopColor = state.starquakeActive
        ? i % 2 === 0
          ? '#FF2A85'
          : '#FFB703'
        : i % 2 === 0
          ? '#00F0FF'
          : '#C77DFF';

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);

      ctx.beginPath();
      const steps = 28;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps; // 0 (north pole) -> 1 (south pole)
        const theta = u * Math.PI;
        // Dipole r = R * sin^2(theta) with helical magnetar twist!
        const rField = coreR * 0.82 + reach * Math.pow(Math.sin(theta), 1.65);
        const twistOffset = Math.sin(theta * 2) * twistAmount * 0.85;
        const projX = Math.cos(phi + twistOffset) * rField * Math.sin(theta);
        const projY = -Math.cos(theta) * (coreR * 0.9 + reach * 0.42);
        if (s === 0) ctx.moveTo(projX, projY);
        else ctx.lineTo(projX, projY);
      }

      ctx.strokeStyle = loopColor;
      ctx.globalAlpha = 0.24 + (depth + 1) * 0.28;
      ctx.lineWidth = 1.2 + (depth + 1) * 0.85;
      ctx.shadowColor = loopColor;
      ctx.shadowBlur = 10;
      ctx.stroke();

      // Streaming glowing plasma bead along flux loop
      const beadU = (state.time * (0.45 + (i % 3) * 0.14) + i * 0.21) % 1;
      const bTheta = beadU * Math.PI;
      const br = coreR * 0.82 + reach * Math.pow(Math.sin(bTheta), 1.65);
      const bTwist = Math.sin(bTheta * 2) * twistAmount * 0.85;
      const bx = Math.cos(phi + bTwist) * br * Math.sin(bTheta);
      const by = -Math.cos(bTheta) * (coreR * 0.9 + reach * 0.42);

      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Auxiliary Power Dump expanding cyan ring
    if (state.dumpWave > 0.01) {
      const waveR = coreR + (1 - state.dumpWave) * maxOrbitR * 1.4;
      ctx.save();
      ctx.strokeStyle = `rgba(0, 240, 255, ${state.dumpWave * 0.9})`;
      ctx.lineWidth = 3.5;
      ctx.shadowColor = '#00F0FF';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(cx, cy, waveR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Central Neutron Star Magnetar Core
    const starGrad = ctx.createRadialGradient(cx - coreR * 0.25, cy - coreR * 0.25, coreR * 0.1, cx, cy, coreR * 1.45);
    starGrad.addColorStop(0, '#FFFFFF');
    starGrad.addColorStop(0.32, state.starquakeActive ? '#FF7EB6' : '#80F8FF');
    starGrad.addColorStop(0.68, state.starquakeActive ? '#FF2A85' : '#7B2CBF');
    starGrad.addColorStop(1, 'rgba(157, 78, 221, 0)');

    ctx.fillStyle = starGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Solid bright core sphere
    const coreSphere = ctx.createRadialGradient(cx - coreR * 0.2, cy - coreR * 0.2, 2, cx, cy, coreR);
    coreSphere.addColorStop(0, '#FFFFFF');
    coreSphere.addColorStop(0.55, state.starquakeActive ? '#FF2A85' : '#00F0FF');
    coreSphere.addColorStop(1, '#3C096C');
    ctx.fillStyle = coreSphere;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();

    // Millimeter crust fracture sparks
    for (const sp of state.sparks) {
      const t = sp.life / sp.maxLife;
      const dist = coreR * (0.95 + t * 0.85);
      const sx = cx + Math.cos(sp.angle) * dist;
      const sy = cy + Math.sin(sp.angle) * dist;
      ctx.save();
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = 1 - t;
      ctx.shadowColor = sp.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(sx, sy, sp.size * (1 - t * 0.5), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Orbital Probe & Active Standoff Ring
    const normStandoff = (state.standoffKm - 500) / 4500;
    const probeOrbitR = coreR + 14 + normStandoff * (maxOrbitR - coreR - 14);
    const probeAngle = state.time * 0.42 - 0.6;
    const px = cx + Math.cos(probeAngle) * probeOrbitR;
    const py = cy + Math.sin(probeAngle) * probeOrbitR;

    const zoneColor =
      state.standoffZone === 'WARP RISK'
        ? '#FF2A85'
        : state.standoffZone === 'OPTIMAL'
          ? '#00F0FF'
          : '#C77DFF';

    ctx.strokeStyle = zoneColor;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(cx, cy, probeOrbitR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Probe satellite icon
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(probeAngle + Math.PI * 0.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = zoneColor;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(5, 4);
    ctx.lineTo(-5, 4);
    ctx.closePath();
    ctx.fill();
    // Solar/radio dish wings
    ctx.strokeStyle = zoneColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, 1);
    ctx.lineTo(10, 1);
    ctx.stroke();
    ctx.restore();

    // Bottom telemetry caption inside Magnetar viewport
    const gaussExp = state.localGauss.toExponential(1).replace('+', '');
    ctx.font = '400 11px "Space Mono", monospace';
    ctx.fillStyle = zoneColor;
    ctx.fillText(
      `PROBE: ${state.standoffKm} km | ${gaussExp} G (${state.standoffZone})`,
      rect.x + 12,
      rect.y + rect.h - 10
    );

    ctx.restore();
  }

  private drawOscilloscopePanel(rect: Rect, state: SimState): void {
    const ctx = this.ctx;
    ctx.save();

    // Outer oscilloscope frame
    this.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
    ctx.fillStyle = 'rgba(7, 9, 24, 0.78)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = state.starquakeActive
      ? '#FF2A85'
      : state.isLocked
        ? '#00F0FF'
        : 'rgba(0, 240, 255, 0.35)';
    ctx.stroke();

    ctx.clip();

    const headerH = 28;
    const footerWaveH = Math.max(38, Math.min(54, rect.h * 0.22));
    const plotLeft = rect.x + 48;
    const plotRight = rect.x + rect.w - 14;
    const plotTop = rect.y + headerH + 6;
    const plotBottom = rect.y + rect.h - footerWaveH - 12;
    const plotW = Math.max(80, plotRight - plotLeft);
    const plotH = Math.max(60, plotBottom - plotTop);

    // Header Title
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#00F0FF';
    ctx.fillText('FRB DISPERSION WATERFALL SCOPE', rect.x + 12, rect.y + 20);

    // Starquake Overload inline bar in header right when active
    if (state.starquakeActive || state.overloadLevel > 1) {
      const barW = Math.min(150, rect.w * 0.36);
      const barX = rect.x + rect.w - barW - 12;
      const barY = rect.y + 9;
      ctx.fillStyle = 'rgba(255, 42, 133, 0.22)';
      ctx.fillRect(barX, barY, barW, 12);
      ctx.fillStyle = '#FF2A85';
      ctx.fillRect(barX, barY, barW * (state.overloadLevel / 100), 12);
      ctx.strokeStyle = '#FF2A85';
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, barY, barW, 12);
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`SURGE ${Math.round(state.overloadLevel)}%`, barX + 6, barY + 10);
    } else {
      ctx.font = '400 11px "Space Mono", monospace';
      ctx.fillStyle = state.isLocked ? '#00F0FF' : '#9AB4D0';
      const lockText = `LOCK ${Math.round(state.lockQuality * 100)}%`;
      const tw = ctx.measureText(lockText).width;
      ctx.fillText(lockText, rect.x + rect.w - tw - 12, rect.y + 20);
    }

    // Oscilloscope grid & MHz labels
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.12)';
    ctx.lineWidth = 1;
    const freqTicks = [1400, 1150, 900, 650, 400];
    ctx.font = '400 10px "Space Mono", monospace';
    ctx.fillStyle = '#7E99B8';

    freqTicks.forEach((f, idx) => {
      const y = plotTop + (idx / (freqTicks.length - 1)) * plotH;
      ctx.beginPath();
      ctx.moveTo(plotLeft, y);
      ctx.lineTo(plotRight, y);
      ctx.stroke();
      ctx.fillText(`${f}`, rect.x + 10, y + 3);
    });

    for (let c = 0; c <= 6; c++) {
      const x = plotLeft + (c / 6) * plotW;
      ctx.beginPath();
      ctx.moveTo(x, plotTop);
      ctx.lineTo(x, plotBottom);
      ctx.stroke();
    }

    // Helper: Map frequency (400..1400 MHz) to Y in plot
    const freqToY = (f: number) => {
      const norm = (1400 - f) / 1000;
      return plotTop + Math.max(0, Math.min(1, norm)) * plotH;
    };

    // Helper: Dispersion curve X(f, centerFreq, dm)
    // High frequencies arrive earlier (left), lower frequencies lag (right) proportional to DM!
    const dispersionX = (f: number, centerFreq: number, dm: number) => {
      const anchorNorm = 0.16 + ((centerFreq - 400) / 1000) * 0.34;
      const delayFactor = Math.pow(400 / Math.max(380, f), 1.65) - Math.pow(400 / 1400, 1.65);
      const dmNorm = (dm / 900) * 0.46;
      const xNorm = Math.min(0.96, Math.max(0.04, anchorNorm + delayFactor * dmNorm));
      return plotLeft + xNorm * plotW;
    };

    // Background cosmic static grain inside spectrogram
    const staticAmt = Math.max(10, Math.round((1.45 - state.signalClarity) * 40));
    ctx.fillStyle = 'rgba(199, 125, 255, 0.16)';
    for (let i = 0; i < staticAmt; i++) {
      const rx = plotLeft + ((Math.sin(i * 12.9898 + state.time * 18) * 43758.5453) % 1 + 1) % 1 * plotW;
      const ry = plotTop + ((Math.sin(i * 78.233 + state.time * 23) * 24634.6345) % 1 + 1) % 1 * plotH;
      ctx.fillRect(rx, ry, 2, 2);
    }

    // Waterfall echo trails from recent FRB slices
    const trailCount = Math.min(14, state.waterfall.length);
    for (let i = 0; i < trailCount; i++) {
      const slice = state.waterfall[state.waterfall.length - 1 - i * 4];
      if (!slice) continue;
      const ageAlpha = (1 - i / trailCount) * 0.16;
      ctx.beginPath();
      for (let f = 1400; f >= 400; f -= 50) {
        const x = dispersionX(f, slice.targetFreq, slice.targetDM) + i * 1.4;
        const y = freqToY(f);
        if (f === 1400) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = slice.flare
        ? `rgba(255, 42, 133, ${ageAlpha * 1.6})`
        : `rgba(157, 78, 221, ${ageAlpha})`;
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // 1. INCOMING FRB DISPERSION SWEEP CURVE (Electric Violet)
    ctx.save();
    ctx.beginPath();
    for (let f = 1400; f >= 400; f -= 20) {
      const x = dispersionX(f, state.targetFreq, state.targetDM);
      const y = freqToY(f);
      if (f === 1400) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = state.starquakeActive ? '#FF2A85' : '#C77DFF';
    ctx.lineWidth = 4.2;
    ctx.shadowColor = state.starquakeActive ? '#FF2A85' : '#9D4EDD';
    ctx.shadowBlur = 16;
    ctx.stroke();

    // Bright peak-frequency beacon on the incoming FRB curve
    const targetPeakX = dispersionX(state.targetFreq, state.targetFreq, state.targetDM);
    const targetPeakY = freqToY(state.targetFreq);
    const beaconR = 6 + 2.5 * Math.sin(state.time * 7);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(targetPeakX, targetPeakY, beaconR * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = state.starquakeActive ? '#FF2A85' : '#C77DFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(targetPeakX, targetPeakY, beaconR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 2. PLAYER TUNING DISPERSION CURVE (Glowing Cyan)
    ctx.save();
    ctx.beginPath();
    for (let f = 1400; f >= 400; f -= 20) {
      const x = dispersionX(f, state.playerFreq, state.playerDM);
      const y = freqToY(f);
      if (f === 1400) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.setLineDash(state.isLocked ? [] : [7, 5]);
    ctx.strokeStyle = '#00F0FF';
    ctx.lineWidth = state.isLocked ? 3.5 : 2.6;
    ctx.shadowColor = '#00F0FF';
    ctx.shadowBlur = state.isLocked ? 20 : 10;
    ctx.stroke();
    ctx.setLineDash([]);

    // Player Frequency reticle crosshair
    const playerPeakX = dispersionX(state.playerFreq, state.playerFreq, state.playerDM);
    const playerPeakY = freqToY(state.playerFreq);
    ctx.strokeStyle = '#00F0FF';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(playerPeakX, playerPeakY, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(playerPeakX - 15, playerPeakY);
    ctx.lineTo(playerPeakX + 15, playerPeakY);
    ctx.moveTo(playerPeakX, playerPeakY - 15);
    ctx.lineTo(playerPeakX, playerPeakY + 15);
    ctx.stroke();
    ctx.restore();

    // Legend pills in bottom-right of plot
    ctx.font = '700 10px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#C77DFF';
    ctx.fillText('● INCOMING FRB', plotLeft + 6, plotBottom - 6);
    ctx.fillStyle = '#00F0FF';
    ctx.fillText('◎ YOUR TUNER', plotLeft + 108, plotBottom - 6);

    // 3. REAL-TIME RADIO PULSE WAVEFORM STRIP (bottom of oscilloscope)
    const waveTop = plotBottom + 8;
    const waveMidY = waveTop + footerWaveH * 0.5;
    ctx.fillStyle = 'rgba(0, 240, 255, 0.05)';
    ctx.fillRect(plotLeft, waveTop, plotW, footerWaveH);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(plotLeft, waveTop, plotW, footerWaveH);

    ctx.save();
    ctx.beginPath();
    const samples = 80;
    const ampBase = footerWaveH * 0.36;
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const x = plotLeft + u * plotW;
      const env = Math.exp(-Math.pow((u - 0.5) * 4.5, 2));
      const cleanSignal =
        Math.sin(u * 28 - state.time * 14) * ampBase * env * (0.35 + 0.65 * state.lockQuality);
      const jitter =
        Math.sin(u * 91 + state.time * 35) *
        ampBase *
        0.45 *
        (1 - state.lockQuality * 0.82);
      const flareSpike = state.starquakeActive
        ? Math.sin(u * 130 + state.time * 60) * ampBase * 0.45
        : 0;
      const y = waveMidY + cleanSignal + jitter + flareSpike;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = state.starquakeActive
      ? '#FF2A85'
      : state.isLocked
        ? '#00F0FF'
        : '#9D4EDD';
    ctx.lineWidth = 2;
    ctx.shadowColor = state.isLocked ? '#00F0FF' : '#9D4EDD';
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.restore();

    ctx.font = '400 10px "Space Mono", monospace';
    ctx.fillStyle = '#7E99B8';
    ctx.fillText('PULSE', rect.x + 8, waveMidY + 3);

    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
