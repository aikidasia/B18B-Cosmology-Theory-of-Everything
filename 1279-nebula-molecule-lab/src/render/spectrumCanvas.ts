import type { MoleculeDef, SpectralPeak } from '../types';

const FREQ_MIN = 75;
const FREQ_MAX = 365;

export interface SpectrumRenderState {
  target: MoleculeDef;
  overlay: MoleculeDef | null;
  hintPeakIndex: number | null;
  matched: boolean;
  scanPhase: number; // 0..1 animated scanline
}

function freqToX(freq: number, padL: number, plotW: number): number {
  const t = (freq - FREQ_MIN) / (FREQ_MAX - FREQ_MIN);
  return padL + Math.max(0, Math.min(1, t)) * plotW;
}

export function drawSpectrumToCanvas(
  canvas: HTMLCanvasElement,
  state: SpectrumRenderState,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = canvas.clientWidth || canvas.width || 460;
  const cssH = canvas.clientHeight || canvas.height || 170;
  if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, cssW, cssH);

  const padL = 36;
  const padR = 14;
  const padT = 22;
  const padB = 28;
  const plotW = Math.max(80, cssW - padL - padR);
  const plotH = Math.max(50, cssH - padT - padB);
  const baseY = padT + plotH;

  // Deep nebula spectrometer backdrop
  const bgGrad = ctx.createLinearGradient(0, padT, 0, baseY);
  bgGrad.addColorStop(0, 'rgba(30, 16, 56, 0.85)');
  bgGrad.addColorStop(1, 'rgba(18, 8, 36, 0.96)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(padL, padT, plotW, plotH);

  // Subtle horizontal gridlines
  ctx.strokeStyle = 'rgba(167, 139, 250, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padT + (plotH * i) / 4;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
    ctx.stroke();
  }

  // Vertical frequency ticks (100, 150, 200, 250, 300, 350 GHz)
  ctx.font = '400 10px "Space Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let f = 100; f <= 350; f += 50) {
    const x = freqToX(f, padL, plotW);
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.15)';
    ctx.beginPath();
    ctx.moveTo(x, padT);
    ctx.lineTo(x, baseY);
    ctx.stroke();

    ctx.fillStyle = 'rgba(216, 204, 255, 0.72)';
    ctx.fillText(`${f}`, x, baseY + 6);
  }

  // Axis unit label
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(196, 181, 253, 0.68)';
  ctx.fillText('GHz', padL + plotW, baseY + 15);

  // Y-axis label
  ctx.save();
  ctx.translate(12, padT + plotH * 0.5);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(196, 181, 253, 0.6)';
  ctx.fillText('SIGNAL', 0, 0);
  ctx.restore();

  // Animated subtle radio scan beam
  const scanX = padL + state.scanPhase * plotW;
  const scanGrad = ctx.createLinearGradient(scanX - 28, 0, scanX + 4, 0);
  scanGrad.addColorStop(0, 'rgba(192, 132, 252, 0)');
  scanGrad.addColorStop(1, 'rgba(192, 132, 252, 0.14)');
  ctx.fillStyle = scanGrad;
  ctx.fillRect(Math.max(padL, scanX - 28), padT, Math.min(32, scanX - padL + 4), plotH);

  // Baseline cosmic noise floor (gentle deterministic ripple)
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.52)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i <= plotW; i += 3) {
    const x = padL + i;
    const n =
      Math.sin(i * 0.27 + state.scanPhase * Math.PI * 2) * 1.4 +
      Math.cos(i * 0.63) * 0.9;
    const y = baseY - 3 - Math.abs(n);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Draw TARGET emission peaks (luminous magenta-lavender Gaussian spikes)
  const targetColor = state.matched ? '#4ade80' : '#e879f9';
  const drawPeaks = (
    peaks: SpectralPeak[],
    strokeColor: string,
    fillRgba: string,
    dashed: boolean,
    showFreqTag: boolean,
  ) => {
    for (let idx = 0; idx < peaks.length; idx++) {
      const p = peaks[idx];
      const px = freqToX(p.freq, padL, plotW);
      const peakH = p.intensity * (plotH - 14);
      const topY = baseY - peakH;
      const halfW = dashed ? 7 : 9;

      ctx.save();
      if (dashed) {
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 2.0;
        ctx.strokeStyle = strokeColor;
        ctx.shadowColor = strokeColor;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(px, baseY);
        ctx.lineTo(px, topY);
        ctx.stroke();

        // Small diamond cap at peak tip
        ctx.setLineDash([]);
        ctx.fillStyle = strokeColor;
        ctx.beginPath();
        ctx.moveTo(px, topY - 4);
        ctx.lineTo(px + 4, topY);
        ctx.lineTo(px, topY + 4);
        ctx.lineTo(px - 4, topY);
        ctx.closePath();
        ctx.fill();
      } else {
        // Filled glowing Gaussian curve
        const fillGrad = ctx.createLinearGradient(0, topY, 0, baseY);
        fillGrad.addColorStop(0, fillRgba);
        fillGrad.addColorStop(1, 'rgba(232, 121, 249, 0.02)');
        ctx.fillStyle = fillGrad;
        ctx.beginPath();
        ctx.moveTo(px - halfW, baseY);
        ctx.quadraticCurveTo(px - halfW * 0.32, baseY - peakH * 0.15, px, topY);
        ctx.quadraticCurveTo(px + halfW * 0.32, baseY - peakH * 0.15, px + halfW, baseY);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 2.1;
        ctx.shadowColor = strokeColor;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(px - halfW, baseY);
        ctx.quadraticCurveTo(px - halfW * 0.32, baseY - peakH * 0.15, px, topY);
        ctx.quadraticCurveTo(px + halfW * 0.32, baseY - peakH * 0.15, px + halfW, baseY);
        ctx.stroke();
      }

      if (showFreqTag) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = state.matched ? '#bbf7d0' : '#f5d0fe';
        ctx.font = '700 10px "Space Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`${p.freq.toFixed(1)}`, px, Math.max(padT + 10, topY - 4));
      }
      ctx.restore();
    }
  };

  drawPeaks(
    state.target.peaks,
    targetColor,
    state.matched ? 'rgba(74, 222, 128, 0.48)' : 'rgba(232, 121, 249, 0.45)',
    false,
    true,
  );

  // Draw CANDIDATE overlay peaks (dashed cyan) so players can compare directly
  if (state.overlay && !state.matched) {
    drawPeaks(state.overlay.peaks, '#38bdf8', 'rgba(56, 189, 248, 0.25)', true, false);
  }

  // Draw Gentle Hint highlight halo around the hinted target peak
  if (
    state.hintPeakIndex !== null &&
    state.target.peaks[state.hintPeakIndex] &&
    !state.matched
  ) {
    const hp = state.target.peaks[state.hintPeakIndex];
    const hx = freqToX(hp.freq, padL, plotW);
    const hy = baseY - hp.intensity * (plotH - 14);
    const pulse = 0.5 + 0.5 * Math.sin(state.scanPhase * Math.PI * 6);

    ctx.save();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(hx, hy, 8 + pulse * 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Border frame
  ctx.strokeStyle = 'rgba(167, 139, 250, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(padL, padT, plotW, plotH);

  ctx.restore();
}
