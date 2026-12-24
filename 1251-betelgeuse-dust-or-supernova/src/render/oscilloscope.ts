import type { ObservationNight, TelemetryParams } from '../types';

export interface LiveTelemetryReading {
  visiblePct: number;
  infraredPct: number;
  lockPercent: number;
  clumpActive: boolean;
}

export class OscilloscopeRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1;
  private height = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context for oscilloscope canvas');
    }
    this.ctx = ctx;
    this.resize();
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));
    this.canvas.width = Math.max(1, Math.floor(this.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /**
   * Computes how closely the player's slider model matches the active night's true waveform.
   */
  public computeLockPercent(night: ObservationNight, player: TelemetryParams): number {
    const freqErr = Math.abs(player.pulsationFreq - night.target.pulsationFreq) / 1.3;
    const opErr = Math.abs(player.dustOpacity - night.target.dustOpacity) / 52;
    const irErr = Math.abs(player.irToVisRatio - night.target.irToVisRatio) / 1.15;
    const weightedErr = freqErr * 0.34 + opErr * 0.33 + irErr * 0.33;
    const score = Math.max(0, Math.min(100, Math.round((1 - weightedErr) * 100)));
    return score;
  }

  private sampleLiveCurve(
    t: number,
    night: ObservationNight,
    clumpDip: number,
  ): { vis: number; ir: number } {
    const omega = night.target.pulsationFreq * Math.PI * 1.45;
    const wave = Math.sin(t * omega);
    const harmonic = 0.25 * Math.sin(t * omega * 2.0 + 0.7);
    const chaos =
      night.instability > 0.05
        ? (Math.sin(t * 17.3) * 0.55 + Math.cos(t * 29.1) * 0.45) * night.instability
        : 0;

    // Visible light drops strongly with dust opacity + clump dip
    const visBase = 1 - (night.target.dustOpacity / 100) * 0.74;
    const vis = Math.max(
      0.08,
      Math.min(1.18, visBase + (wave + harmonic) * night.pulsationAmp + chaos - clumpDip * 0.24),
    );

    // Infrared light follows IR-to-Visible ratio (high during dust, low during core collapse)
    const irBase = Math.max(0.18, Math.min(1.12, visBase * night.target.irToVisRatio));
    const ir = Math.max(
      0.08,
      Math.min(1.18, irBase + wave * night.pulsationAmp * 0.72 + chaos * 1.15 - clumpDip * 0.26),
    );

    return { vis, ir };
  }

  private sampleModelCurve(
    t: number,
    player: TelemetryParams,
    night: ObservationNight,
  ): { vis: number; ir: number } {
    const omega = player.pulsationFreq * Math.PI * 1.45;
    const wave = Math.sin(t * omega);
    const harmonic = 0.25 * Math.sin(t * omega * 2.0 + 0.7);

    const visBase = 1 - (player.dustOpacity / 100) * 0.74;
    const vis = Math.max(0.08, Math.min(1.18, visBase + (wave + harmonic) * night.pulsationAmp));
    const irBase = Math.max(0.18, Math.min(1.12, visBase * player.irToVisRatio));
    const ir = Math.max(0.08, Math.min(1.18, irBase + wave * night.pulsationAmp * 0.72));

    return { vis, ir };
  }

  public render(
    time: number,
    night: ObservationNight,
    player: TelemetryParams,
    clumpProgress: number,
  ): LiveTelemetryReading {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const padL = 34;
    const padR = 10;
    const padT = 12;
    const padB = 14;
    const plotW = Math.max(10, w - padL - padR);
    const plotH = Math.max(10, h - padT - padB);

    // Clear phosphor screen
    ctx.fillStyle = '#060a14';
    ctx.fillRect(0, 0, w, h);

    // Graticule grid
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.11)';
    ctx.lineWidth = 1;
    const rows = 4;
    const cols = 8;
    for (let r = 0; r <= rows; r++) {
      const y = padT + (plotH * r) / rows;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
    }
    for (let c = 0; c <= cols; c++) {
      const x = padL + (plotW * c) / cols;
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, h - padB);
      ctx.stroke();
    }

    // Y-axis brightness labels
    ctx.fillStyle = 'rgba(166, 180, 212, 0.78)';
    ctx.font = '700 10px SpaceMono, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const ticks = [
      { val: 1.2, label: '120%' },
      { val: 0.8, label: '80%' },
      { val: 0.4, label: '40%' },
      { val: 0.0, label: '0%' },
    ];
    const toY = (v: number): number => padT + plotH * (1 - v / 1.25);
    for (const tk of ticks) {
      ctx.fillText(tk.label, padL - 5, toY(tk.val));
    }

    // Clump dip envelope when rogue clump transits near center of star
    const clumpDist = Math.abs(clumpProgress - 0.5);
    const clumpActive = night.hasRogueClump && clumpDist < 0.28;
    const clumpDipNow =
      night.hasRogueClump && !night.clumpIsPrimary && clumpDist < 0.32
        ? Math.cos((clumpDist / 0.32) * (Math.PI / 2))
        : 0;

    const lockPercent = this.computeLockPercent(night, player);
    const samples = 96;
    const windowSec = 4.2;

    // Helper to draw a curve
    const drawTrace = (
      fn: (t: number) => number,
      color: string,
      lineWidth: number,
      dashed: boolean,
      glow: boolean,
    ): void => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      if (dashed) ctx.setLineDash([6, 5]);
      if (glow) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 7;
      }
      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const frac = i / samples;
        const x = padL + frac * plotW;
        const sampleT = time - (1 - frac) * windowSec;
        const y = toY(fn(sampleT));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    // Live Visible (Gold) & Live Infrared (Cyan)
    drawTrace(
      (t) => this.sampleLiveCurve(t, night, clumpDipNow).vis,
      '#ffbe3b',
      2.4,
      false,
      true,
    );
    drawTrace(
      (t) => this.sampleLiveCurve(t, night, clumpDipNow).ir,
      '#38e8ff',
      2.4,
      false,
      true,
    );

    // Player Dashed Model Traces (Visible & Infrared)
    const modelColorVis = lockPercent >= 82 ? 'rgba(56, 242, 156, 0.92)' : 'rgba(255, 255, 255, 0.78)';
    const modelColorIr = lockPercent >= 82 ? 'rgba(56, 242, 156, 0.92)' : 'rgba(210, 248, 255, 0.78)';
    drawTrace((t) => this.sampleModelCurve(t, player, night).vis, modelColorVis, 1.8, true, false);
    drawTrace((t) => this.sampleModelCurve(t, player, night).ir, modelColorIr, 1.8, true, false);

    // Signal Lock border flash when locked
    if (lockPercent >= 82) {
      ctx.strokeStyle = 'rgba(56, 242, 156, 0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
    }

    const latest = this.sampleLiveCurve(time, night, clumpDipNow);
    return {
      visiblePct: Math.round(latest.vis * 100),
      infraredPct: Math.round(latest.ir * 100),
      lockPercent,
      clumpActive,
    };
  }
}
