import type { BandView, ObservationNight } from '../types';

interface BgStar {
  x: number;
  y: number;
  r: number;
  alpha: number;
  twinkleSpeed: number;
  phase: number;
  tint: string;
}

interface ConvectionCell {
  angle: number;
  dist: number;
  baseRadius: number;
  phase: number;
  speed: number;
  heat: number;
}

interface DustPuff {
  angle: number;
  dist: number;
  r: number;
  speed: number;
  phase: number;
}

export class StarCanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1;
  private height = 1;
  private bgStars: BgStar[] = [];
  private cells: ConvectionCell[] = [];
  private dustPuffs: DustPuff[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context for star canvas');
    }
    this.ctx = ctx;
    this.initProceduralData();
    this.resize();
  }

  private initProceduralData(): void {
    // Deterministic pseudo-random generator for stable starfield & convection layout
    let seed = 12512019;
    const rand = (): number => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const tints = ['#ffffff', '#cfe4ff', '#ffe4c4', '#ffd0d8'];
    for (let i = 0; i < 110; i++) {
      this.bgStars.push({
        x: rand(),
        y: rand(),
        r: 0.6 + rand() * 1.5,
        alpha: 0.25 + rand() * 0.7,
        twinkleSpeed: 0.8 + rand() * 2.4,
        phase: rand() * Math.PI * 2,
        tint: tints[Math.floor(rand() * tints.length)],
      });
    }

    // 26 boiling convection cells across the stellar disk
    for (let i = 0; i < 26; i++) {
      const ring = Math.sqrt(rand());
      this.cells.push({
        angle: rand() * Math.PI * 2,
        dist: ring * 0.76,
        baseRadius: 0.16 + rand() * 0.14,
        phase: rand() * Math.PI * 2,
        speed: 0.65 + rand() * 0.9,
        heat: 0.55 + rand() * 0.45,
      });
    }

    // Silicate dust veil puffs billowing across the southern/equatorial face
    for (let i = 0; i < 18; i++) {
      this.dustPuffs.push({
        angle: 0.35 + rand() * 2.4, // concentrated on lower/southern hemisphere
        dist: 0.12 + rand() * 0.72,
        r: 0.22 + rand() * 0.24,
        speed: 0.35 + rand() * 0.45,
        phase: rand() * Math.PI * 2,
      });
    }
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

  public render(
    time: number,
    night: ObservationNight,
    bandView: BandView,
    clumpProgress: number, // -0.4 to 1.4, active when in [0, 1]
    driftToolUnlocked: boolean,
  ): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // 1. Deep space gradient backdrop
    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.52, 20, w * 0.5, h * 0.52, Math.max(w, h) * 0.78);
    if (bandView === 'infrared') {
      bgGrad.addColorStop(0, '#0c1c30');
      bgGrad.addColorStop(0.55, '#070e1d');
      bgGrad.addColorStop(1, '#04060d');
    } else {
      bgGrad.addColorStop(0, '#1e0a14');
      bgGrad.addColorStop(0.5, '#0b0a18');
      bgGrad.addColorStop(1, '#05060e');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Twinkling deep space starfield
    for (const s of this.bgStars) {
      const tw = 0.65 + 0.35 * Math.sin(time * s.twinkleSpeed + s.phase);
      ctx.globalAlpha = s.alpha * tw;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Star center & base radius
    const cx = w * 0.5;
    const cy = h * 0.53;
    const baseR = Math.max(54, Math.min(w, h) * 0.27);

    // Radial pulsation breathing + optional core-collapse instability
    const pulseWave = Math.sin(time * night.target.pulsationFreq * 2.1);
    const jitter =
      night.instability > 0.08
        ? (Math.sin(time * 13.7) * 0.5 + Math.cos(time * 21.3) * 0.5) * night.instability * 0.14
        : 0;
    const starR = baseR * (1 + pulseWave * night.pulsationAmp * 0.32 + jitter);

    // 3. Outer fiery corona / atmospheric glow
    const coronaR = starR * 1.85;
    const coronaGrad = ctx.createRadialGradient(cx, cy, starR * 0.75, cx, cy, coronaR);
    if (bandView === 'infrared') {
      coronaGrad.addColorStop(0, 'rgba(56, 232, 255, 0.45)');
      coronaGrad.addColorStop(0.45, 'rgba(30, 130, 220, 0.16)');
      coronaGrad.addColorStop(1, 'rgba(10, 30, 60, 0)');
    } else {
      coronaGrad.addColorStop(0, 'rgba(255, 110, 45, 0.5)');
      coronaGrad.addColorStop(0.45, 'rgba(215, 42, 52, 0.18)');
      coronaGrad.addColorStop(1, 'rgba(80, 10, 20, 0)');
    }
    ctx.fillStyle = coronaGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, coronaR, 0, Math.PI * 2);
    ctx.fill();

    // 4. Core-collapse shockwave & neutrino burst rings
    if (night.neutrinoSpike) {
      for (let i = 0; i < 3; i++) {
        const phase = (time * 0.75 + i * 0.33) % 1;
        const ringR = starR * (0.95 + phase * 1.15);
        ctx.strokeStyle = `rgba(96, 235, 255, ${(1 - phase) * 0.55})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 5. Star photosphere disk (clipped)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, starR, 0, Math.PI * 2);
    ctx.clip();

    // Base crimson or IR photosphere gradient
    const diskGrad = ctx.createRadialGradient(cx - starR * 0.15, cy - starR * 0.15, starR * 0.1, cx, cy, starR);
    if (bandView === 'infrared') {
      diskGrad.addColorStop(0, '#e6ffff');
      diskGrad.addColorStop(0.48, '#38d6f5');
      diskGrad.addColorStop(0.84, '#14629c');
      diskGrad.addColorStop(1, '#08274a');
    } else {
      diskGrad.addColorStop(0, '#ff8e3c');
      diskGrad.addColorStop(0.45, '#df342c');
      diskGrad.addColorStop(0.82, '#8e131e');
      diskGrad.addColorStop(1, '#3d060e');
    }
    ctx.fillStyle = diskGrad;
    ctx.fillRect(cx - starR, cy - starR, starR * 2, starR * 2);

    // 6. Animated boiling Earth-orbit-sized convection cells
    for (const c of this.cells) {
      const driftAngle = c.angle + Math.sin(time * 0.25 + c.phase) * 0.14;
      const cellX = cx + Math.cos(driftAngle) * c.dist * starR;
      const cellY = cy + Math.sin(driftAngle) * c.dist * starR;
      const boil = 0.82 + 0.26 * Math.sin(time * c.speed + c.phase);
      const cr = c.baseRadius * starR * boil;

      const cellGrad = ctx.createRadialGradient(cellX, cellY, cr * 0.08, cellX, cellY, cr);
      if (bandView === 'infrared') {
        cellGrad.addColorStop(0, `rgba(255, 255, 255, ${0.72 * c.heat})`);
        cellGrad.addColorStop(0.55, `rgba(92, 238, 255, ${0.42 * c.heat})`);
        cellGrad.addColorStop(1, 'rgba(8, 35, 72, 0)');
      } else {
        cellGrad.addColorStop(0, `rgba(255, 232, 138, ${0.84 * c.heat})`);
        cellGrad.addColorStop(0.5, `rgba(255, 118, 38, ${0.52 * c.heat})`);
        cellGrad.addColorStop(1, 'rgba(92, 10, 18, 0)');
      }
      ctx.fillStyle = cellGrad;
      ctx.beginPath();
      ctx.arc(cellX, cellY, cr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Giant Dust Ejection veil billowing across the southern hemisphere
    if (night.eruptionStrength > 0.25 && night.diagnosis === 'dust_ejection') {
      // In Infrared view, dust is mostly transparent (key scientific lesson!)
      const veilAlpha = bandView === 'infrared' ? 0.16 * night.eruptionStrength : 0.86 * night.eruptionStrength;
      for (const p of this.dustPuffs) {
        const px = cx + Math.cos(p.angle + Math.sin(time * 0.3 + p.phase) * 0.08) * p.dist * starR * 1.05;
        const py = cy + Math.sin(p.angle) * p.dist * starR * 0.95 + starR * 0.12;
        const pr = p.r * starR * (0.94 + 0.08 * Math.sin(time * p.speed + p.phase));

        const dustGrad = ctx.createRadialGradient(px, py, pr * 0.15, px, py, pr);
        if (bandView === 'infrared') {
          // Warm thermal re-radiation outline in IR
          dustGrad.addColorStop(0, `rgba(38, 120, 165, ${veilAlpha * 0.7})`);
          dustGrad.addColorStop(0.7, `rgba(56, 232, 255, ${veilAlpha * 0.35})`);
          dustGrad.addColorStop(1, 'rgba(10, 20, 40, 0)');
        } else {
          dustGrad.addColorStop(0, `rgba(14, 10, 18, ${veilAlpha})`);
          dustGrad.addColorStop(0.65, `rgba(38, 22, 32, ${veilAlpha * 0.82})`);
          dustGrad.addColorStop(1, 'rgba(38, 22, 32, 0)');
        }
        ctx.fillStyle = dustGrad;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Limb darkening ring for spherical 3D depth
    const limbGrad = ctx.createRadialGradient(cx, cy, starR * 0.65, cx, cy, starR);
    limbGrad.addColorStop(0, 'rgba(0,0,0,0)');
    limbGrad.addColorStop(1, 'rgba(5, 3, 12, 0.65)');
    ctx.fillStyle = limbGrad;
    ctx.fillRect(cx - starR, cy - starR, starR * 2, starR * 2);

    ctx.restore();

    // 8. Ejected outer dust plume extending slightly past the southern rim
    if (night.eruptionStrength > 0.25 && night.diagnosis === 'dust_ejection') {
      const plumeAlpha = bandView === 'infrared' ? 0.18 : 0.72;
      const plumeY = cy + starR * 0.62;
      const plumeGrad = ctx.createRadialGradient(cx + starR * 0.1, plumeY, starR * 0.1, cx + starR * 0.1, plumeY, starR * 0.85);
      plumeGrad.addColorStop(0, `rgba(18, 13, 24, ${plumeAlpha})`);
      plumeGrad.addColorStop(0.6, `rgba(48, 24, 34, ${plumeAlpha * 0.45})`);
      plumeGrad.addColorStop(1, 'rgba(18, 13, 24, 0)');
      ctx.fillStyle = plumeGrad;
      ctx.beginPath();
      ctx.ellipse(cx + starR * 0.08, plumeY, starR * 0.92, starR * 0.52, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }

    // 9. Rogue Interstellar Dust Clump drifting across the foreground
    if (night.hasRogueClump && clumpProgress > -0.2 && clumpProgress < 1.2) {
      const clumpX = cx - starR * 2.2 + clumpProgress * starR * 4.4;
      const clumpY = cy - starR * 0.12 + Math.sin(clumpProgress * Math.PI) * starR * 0.18;
      const clumpRx = starR * (night.clumpIsPrimary ? 0.78 : 0.56);
      const clumpRy = starR * (night.clumpIsPrimary ? 0.54 : 0.38);

      const cAlpha = bandView === 'infrared' ? 0.45 : 0.88;
      const cg = ctx.createRadialGradient(clumpX, clumpY, clumpRx * 0.12, clumpX, clumpY, clumpRx);
      cg.addColorStop(0, `rgba(10, 12, 22, ${cAlpha})`);
      cg.addColorStop(0.6, `rgba(26, 30, 48, ${cAlpha * 0.78})`);
      cg.addColorStop(1, 'rgba(10, 12, 22, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(clumpX, clumpY, clumpRx, clumpRy, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Transit Drift Tracker reticle when unlocked
      if (driftToolUnlocked) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 232, 255, 0.82)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.ellipse(clumpX, clumpY, clumpRx * 0.78, clumpRy * 0.78, -0.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#38e8ff';
        ctx.font = '700 11px SpaceMono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('DRIFTING CLUMP →', clumpX, clumpY - clumpRy * 0.88);
        ctx.restore();
      }
    }

    // 10. Diegetic Astronomical Reticle & 1 AU Convection Scale Indicator
    ctx.save();
    ctx.strokeStyle = bandView === 'infrared' ? 'rgba(56, 232, 255, 0.25)' : 'rgba(255, 190, 59, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, starR * 1.18, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle 1 AU (Earth orbit) comparison bar at top-right of the star ring
    const scaleX = cx + starR * 0.65;
    const scaleY = cy - starR * 1.05;
    const oneAuPx = Math.max(24, starR * 0.28);
    ctx.strokeStyle = 'rgba(243, 246, 255, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(scaleX, scaleY);
    ctx.lineTo(scaleX + oneAuPx, scaleY);
    ctx.moveTo(scaleX, scaleY - 4);
    ctx.lineTo(scaleX, scaleY + 4);
    ctx.moveTo(scaleX + oneAuPx, scaleY - 4);
    ctx.lineTo(scaleX + oneAuPx, scaleY + 4);
    ctx.stroke();

    ctx.fillStyle = 'rgba(243, 246, 255, 0.78)';
    ctx.font = '700 11px SpaceMono, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('1 AU (1 Cell)', scaleX, scaleY - 8);

    // Wavelength mode stamp in bottom-right of canvas
    ctx.textAlign = 'right';
    ctx.fillStyle = bandView === 'infrared' ? '#38e8ff' : '#ffbe3b';
    ctx.font = '700 11px SpaceMono, monospace';
    ctx.fillText(
      bandView === 'infrared' ? 'FILTER: NEAR-IR (2.2 μm)' : 'FILTER: VISIBLE (0.55 μm)',
      w - 14,
      h - 14,
    );
    ctx.restore();
  }
}
