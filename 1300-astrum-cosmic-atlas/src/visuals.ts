import { PILLARS } from './data';
import type { CalibrationSession, PillarId, PillarState } from './types';

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  alpha: number;
}

export class StarfieldRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private stars: Star[] = [];
  private width = 1;
  private height = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable for starfield');
    this.ctx = ctx;
    this.initStars();
    this.resize();
  }

  private initStars(): void {
    this.stars = [];
    for (let i = 0; i < 120; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.6 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 1.6,
        alpha: 0.25 + Math.random() * 0.65,
      });
    }
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public render(timeSec: number): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    for (const s of this.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(timeSec * s.speed + s.phase);
      const a = s.alpha * twinkle;
      const sx = s.x * this.width;
      const sy = s.y * this.height;

      ctx.fillStyle = `rgba(214, 234, 255, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export class ConsoleCanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private pillarId: PillarId;
  private width = 1;
  private height = 1;

  constructor(canvas: HTMLCanvasElement, pillarId: PillarId) {
    this.canvas = canvas;
    this.pillarId = pillarId;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error(`2D context unavailable for ${pillarId}`);
    this.ctx = ctx;
    this.resize();
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));
    if (this.canvas.width !== Math.floor(this.width * dpr) || this.canvas.height !== Math.floor(this.height * dpr)) {
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  public render(timeSec: number, state: PillarState): void {
    this.resize();
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const cfg = PILLARS[this.pillarId];
    const isDrifting = state.status === 'drifting';
    const isComplete = state.status === 'complete';

    ctx.clearRect(0, 0, w, h);

    // Subtle scientific reticle grid
    ctx.strokeStyle = isDrifting
      ? 'rgba(248, 113, 113, 0.22)'
      : `rgba(${cfg.accentRgb}, 0.16)`;
    ctx.lineWidth = 1;
    const cols = 6;
    for (let i = 1; i < cols; i++) {
      const gx = (w / cols) * i;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }

    // Center telemetry HUD reticle per pillar
    const cx = w * 0.5;
    const cy = h * 0.46;
    const minDim = Math.min(w, h);

    if (this.pillarId === 'exoplanet') {
      // Spectroscopy absorption bar overlay at bottom third
      const barY = h * 0.72;
      const barH = h * 0.22;
      ctx.fillStyle = 'rgba(4, 12, 22, 0.55)';
      ctx.fillRect(10, barY, w - 20, barH);

      const bands = [
        { label: 'O₂', x: 0.24, depth: 0.65 },
        { label: 'H₂O', x: 0.52, depth: 0.8 },
        { label: 'CH₄', x: 0.78, depth: 0.58 },
      ];

      ctx.beginPath();
      ctx.strokeStyle = isDrifting ? '#f87171' : cfg.accentHex;
      ctx.lineWidth = 2;
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const px = 12 + u * (w - 24);
        let val = 0.22;
        for (const b of bands) {
          const dist = Math.abs(u - b.x);
          if (dist < 0.08) {
            val += Math.cos((dist / 0.08) * Math.PI * 0.5) * b.depth * (isDrifting ? 0.4 : 0.7);
          }
        }
        const noise = isDrifting
          ? Math.sin(u * 40 + timeSec * 16) * 0.25
          : Math.sin(u * 20 + timeSec * 3) * 0.04;
        const py = barY + Math.max(0.08, Math.min(0.92, val + noise)) * barH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Band labels
      ctx.font = 'bold 10px "Space Mono", monospace';
      ctx.fillStyle = isDrifting ? '#fca5a5' : '#a7f3d0';
      ctx.textAlign = 'center';
      for (const b of bands) {
        ctx.fillText(b.label, 12 + b.x * (w - 24), barY + 11);
      }
    } else if (this.pillarId === 'blackhole') {
      // Rotating VLBI interferometer baseline rings
      const r = minDim * 0.32;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(timeSec * (isDrifting ? 1.8 : 0.35));
      ctx.strokeStyle = isDrifting ? 'rgba(248, 113, 113, 0.7)' : 'rgba(251, 191, 36, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 4 radio dish nodes around ring
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + Math.sin(timeSec * 0.8) * 0.2;
        const dx = Math.cos(ang) * r;
        const dy = Math.sin(ang) * r;
        ctx.fillStyle = isDrifting ? '#f87171' : '#fde68a';
        ctx.beginPath();
        ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (this.pillarId === 'sirens') {
      // Gravitational wave chirp waveform along bottom
      const waveY = h * 0.78;
      const amp = h * 0.13;
      ctx.beginPath();
      ctx.strokeStyle = isDrifting ? '#f87171' : '#22d3ee';
      ctx.lineWidth = 2;
      const steps = 60;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const px = 12 + u * (w - 24);
        const chirpFreq = 8 + u * u * 26;
        const env = Math.sin(u * Math.PI) * (0.4 + 0.6 * u);
        const jitter = isDrifting ? Math.sin(u * 55 + timeSec * 19) * 0.5 : 0;
        const py = waveY + Math.sin(u * chirpFreq - timeSec * 5.5) * amp * env + jitter * amp;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    } else if (this.pillarId === 'quantum') {
      // Quantum interference phase diamond & live wave
      const waveY = h * 0.78;
      const amp = h * 0.12;
      ctx.beginPath();
      ctx.strokeStyle = isDrifting ? '#f87171' : '#c4b5fd';
      ctx.lineWidth = 2;
      const steps = 54;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const px = 12 + u * (w - 24);
        const beat = Math.cos((u - 0.5) * Math.PI * 2 + timeSec * 1.6);
        const carrier = Math.sin(u * 30 - timeSec * (isDrifting ? 14 : 5));
        const py = waveY + beat * carrier * amp;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Lock-in flash overlay
    if (state.lastLockFlash > 0) {
      const a = Math.min(0.45, state.lastLockFlash * 0.6);
      ctx.fillStyle = `rgba(${cfg.accentRgb}, ${a.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Drifting scanline warning tint
    if (isDrifting) {
      const pulse = 0.08 + 0.1 * Math.sin(timeSec * 8);
      ctx.fillStyle = `rgba(239, 68, 68, ${pulse.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    } else if (isComplete) {
      // Crisp verified corner brackets
      ctx.strokeStyle = cfg.accentHex;
      ctx.lineWidth = 2.5;
      const m = 8;
      const len = 14;
      ctx.beginPath();
      ctx.moveTo(m, m + len); ctx.lineTo(m, m); ctx.lineTo(m + len, m);
      ctx.moveTo(w - m - len, m); ctx.lineTo(w - m, m); ctx.lineTo(w - m, m + len);
      ctx.moveTo(m, h - m - len); ctx.lineTo(m, h - m); ctx.lineTo(m + len, h - m);
      ctx.moveTo(w - m - len, h - m); ctx.lineTo(w - m, h - m); ctx.lineTo(w - m, h - m - len);
      ctx.stroke();
    }
  }
}

export class CalibrationCanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1;
  private height = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable for calibration oscilloscope');
    this.ctx = ctx;
    this.resize();
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));
    if (this.canvas.width !== Math.floor(this.width * dpr) || this.canvas.height !== Math.floor(this.height * dpr)) {
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  public render(timeSec: number, session: CalibrationSession): void {
    this.resize();
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const cfg = PILLARS[session.pillarId];

    // Deep oscilloscope backdrop
    ctx.fillStyle = '#050b18';
    ctx.fillRect(0, 0, w, h);

    // Subtle coordinate grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    const cols = 8;
    const rows = 4;
    for (let i = 1; i < cols; i++) {
      const gx = (w / cols) * i;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let j = 1; j < rows; j++) {
      const gy = (h / rows) * j;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    // Center zero-axis
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();

    const midY = h * 0.5;
    const amp = h * 0.34;
    const scroll = timeSec * 2.4;
    const targetPhaseRad = (session.targetPhase / 100) * Math.PI * 2;
    const playerPhaseRad = (session.playerPhase / 100) * Math.PI * 2;

    const evalWave = (u: number, freq: number, phaseRad: number): number => {
      // Smooth composite harmonic wave so frequency & phase are unmistakably clear
      const theta = u * Math.PI * 2 * freq + phaseRad - scroll;
      return Math.sin(theta) * 0.78 + Math.sin(theta * 2) * 0.22;
    };

    // 1. Target waveform (glowing dashed guide)
    ctx.save();
    ctx.strokeStyle = session.locked ? '#34d399' : 'rgba(226, 232, 240, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash(session.locked ? [] : [8, 6]);
    ctx.beginPath();
    const steps = 120;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = u * w;
      const y = midY + evalWave(u, session.targetFreq, targetPhaseRad) * amp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // 2. Player waveform (luminous accent or emerald when locked)
    const isClose = session.matchPercent >= 88;
    const strokeColor = session.locked
      ? '#34d399'
      : isClose
        ? '#fde047'
        : cfg.accentHex;

    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 3.5;
    ctx.shadowColor = strokeColor;
    ctx.shadowBlur = session.locked ? 18 : isClose ? 12 : 8;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = u * w;
      const y = midY + evalWave(u, session.playerFreq, playerPhaseRad) * amp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // 3. Lock-in pulse ring
    if (session.locked) {
      ctx.save();
      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
      ctx.fillRect(0, 0, w, h);
      ctx.font = 'bold 20px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#6ee7b7';
      ctx.textAlign = 'center';
      ctx.fillText('PHASE LOCKED — SIGNAL SYNCHRONIZED', w * 0.5, 30);
      ctx.restore();
    }
  }
}
