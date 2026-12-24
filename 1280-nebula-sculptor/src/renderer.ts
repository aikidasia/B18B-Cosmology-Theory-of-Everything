import { NebulaSimulation } from './simulation';
import { ElementType } from './types';

interface StarPoint {
  nx: number;
  ny: number;
  size: number;
  phase: number;
  tint: string;
}

export class NebulaRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private stars: StarPoint[] = [];
  private bgImage: HTMLImageElement | null = null;
  private bgLoaded = false;

  // Pre-baked offscreen radial glow stamps (no expensive per-frame shadowBlur!)
  private glowStamps: Record<ElementType | 'core' | 'companion' | 'eddy', HTMLCanvasElement>;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;

    this.glowStamps = {
      oiii: this.createGlowStamp('#00f5d4', '#10b981', 'rgba(0, 245, 212, 0)'),
      halpha: this.createGlowStamp('#ff2a85', '#e11d48', 'rgba(225, 29, 72, 0)'),
      nsii: this.createGlowStamp('#c084fc', '#f59e0b', 'rgba(168, 85, 247, 0)'),
      core: this.createGlowStamp('#ffffff', '#bae6fd', 'rgba(0, 245, 212, 0)'),
      companion: this.createGlowStamp('#fef08a', '#fb923c', 'rgba(251, 146, 60, 0)'),
      eddy: this.createGlowStamp('#a855f7', '#6366f1', 'rgba(99, 102, 241, 0)'),
    };

    this.initStarfield();
    this.loadBackground();
  }

  private createGlowStamp(inner: string, mid: string, outer: string): HTMLCanvasElement {
    const size = 64;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.28, mid);
    grad.addColorStop(1, outer);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  private initStarfield(): void {
    const tints = ['#ffffff', '#ccfbf1', '#fbcfe8', '#bae6fd', '#fef3c7'];
    for (let i = 0; i < 115; i++) {
      this.stars.push({
        nx: Math.random(),
        ny: Math.random(),
        size: 0.7 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        tint: tints[i % tints.length],
      });
    }
  }

  private loadBackground(): void {
    const img = new Image();
    img.onload = () => {
      this.bgImage = img;
      this.bgLoaded = true;
    };
    img.src = 'assets/bg_deep_space.png';
  }

  public resize(width: number, height: number): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(width * this.dpr);
    this.canvas.height = Math.floor(height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public render(sim: NebulaSimulation): void {
    const ctx = this.ctx;
    const w = sim.width;
    const h = sim.height;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // 1. Deep-space void + pre-generated cosmic backdrop
    ctx.fillStyle = '#050712';
    ctx.fillRect(0, 0, w, h);

    if (this.bgLoaded && this.bgImage) {
      const scale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
      const dw = this.bgImage.width * scale;
      const dh = this.bgImage.height * scale;
      ctx.globalAlpha = 0.78;
      ctx.drawImage(this.bgImage, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
      ctx.globalAlpha = 1;
    }

    // 2. Subtle twinkling starfield
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(sim.time * 1.7 + s.phase));
      ctx.globalAlpha = twinkle * 0.8;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(s.nx * w, s.ny * h, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Magnetic Storm ambient pulse border
    if (sim.storm.state !== 'calm') {
      const pulse = 0.14 + 0.1 * Math.sin(sim.time * 10);
      const grad = ctx.createRadialGradient(
        sim.cx,
        sim.cy,
        sim.baseScale * 0.4,
        sim.cx,
        sim.cy,
        Math.max(w, h) * 0.65,
      );
      grad.addColorStop(0, 'rgba(168, 85, 247, 0)');
      grad.addColorStop(
        1,
        sim.storm.state === 'active'
          ? `rgba(255, 42, 133, ${pulse + 0.12})`
          : `rgba(168, 85, 247, ${pulse})`,
      );
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // 4. Observatory polar coordinate reticle (subtle vector astronomy grid)
    this.drawAstronomyReticle(ctx, sim);

    // 5. Target Morphology Vector Blueprint (when playing)
    if (sim.screen === 'playing') {
      this.drawTargetBlueprint(ctx, sim);
    }

    // 6. Optional Magnetic Vector Mapper
    if (sim.screen === 'playing' && sim.showVectors) {
      this.drawMagneticVectors(ctx, sim);
    }

    // 7. Luminous Ionized Gas Plumes (additive glow sprites)
    this.drawGasParticles(ctx, sim);

    // 8. Vector Nebula-Shell Ribbons (smoothed emerald & magenta shell contours)
    this.drawNebulaShellContours(ctx, sim);

    // 9. Solar Flares (warning cones & plasma bursts)
    this.drawSolarFlares(ctx, sim);

    // 10. Rogue Gravity Eddies
    this.drawGravityEddies(ctx, sim);

    // 11. Collectible Wavelength Spectra Orbs
    if (sim.screen === 'playing') {
      this.drawSpectrumOrbs(ctx, sim);
    }

    // 12. Companion Star & Orbital Path
    if (sim.companion.enabled || sim.screen === 'title') {
      this.drawCompanionStar(ctx, sim);
    }

    // 13. Central Diamond-Dense White Dwarf Core
    this.drawWhiteDwarf(ctx, sim);

    // 14. Active Magnetic Sweep Ribbon
    this.drawSweepTrail(ctx, sim);

    // 15. Floating Feedback Texts
    this.drawFloatingTexts(ctx, sim);

    ctx.restore();
  }

  private drawAstronomyReticle(ctx: CanvasRenderingContext2D, sim: NebulaSimulation): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 245, 212, 0.08)';
    ctx.lineWidth = 1;
    const rings = [0.45, 0.85, 1.22];
    for (const f of rings) {
      ctx.beginPath();
      ctx.arc(sim.cx, sim.cy, sim.baseScale * f, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Crosshair axes
    ctx.beginPath();
    ctx.moveTo(sim.cx - sim.baseScale * 1.32, sim.cy);
    ctx.lineTo(sim.cx + sim.baseScale * 1.32, sim.cy);
    ctx.moveTo(sim.cx, sim.cy - sim.baseScale * 1.32);
    ctx.lineTo(sim.cx, sim.cy + sim.baseScale * 1.32);
    ctx.stroke();
    ctx.restore();
  }

  private drawTargetBlueprint(ctx: CanvasRenderingContext2D, sim: NebulaSimulation): void {
    const st = sim.stage;
    const sectors = sim.sectorScores.length;
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.lineWidth = 2.2;

    for (let s = 0; s < sectors; s++) {
      const t0 = (s / sectors) * Math.PI * 2;
      const t1 = ((s + 1) / sectors) * Math.PI * 2;
      const score = sim.sectorScores[s];
      // Blend from soft magenta (needs sculpting) to bright emerald-teal (aligned)
      ctx.strokeStyle =
        score > 0.68
          ? `rgba(0, 245, 212, ${0.42 + score * 0.48})`
          : `rgba(255, 42, 133, ${0.35 + (1 - score) * 0.35})`;

      ctx.beginPath();
      const steps = 4;
      for (let k = 0; k <= steps; k++) {
        const theta = t0 + ((t1 - t0) * k) / steps;
        const r = st.targetRadiusAtAngle(theta, sim.baseScale, 0);
        const x = sim.cx + Math.cos(theta) * r;
        const y = sim.cy + Math.sin(theta) * r;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Subtle inner & outer tolerance shell guides
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(0, 245, 212, 0.12)';
    ctx.lineWidth = 1;
    for (const offset of [-0.45, 0.45]) {
      ctx.beginPath();
      for (let k = 0; k <= 72; k++) {
        const theta = (k / 72) * Math.PI * 2;
        const r = st.targetRadiusAtAngle(theta, sim.baseScale, offset);
        const x = sim.cx + Math.cos(theta) * r;
        const y = sim.cy + Math.sin(theta) * r;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Resonance lock ring around center when holding above target
    if (sim.resonanceHoldTimer > 0 && !sim.stageCleared) {
      const pct = Math.min(1, sim.resonanceHoldTimer / st.holdDuration);
      ctx.strokeStyle = '#00f5d4';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(sim.cx, sim.cy, 36, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawMagneticVectors(ctx: CanvasRenderingContext2D, sim: NebulaSimulation): void {
    const st = sim.stage;
    const count = 16;
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 245, 212, 0.55)';
    ctx.fillStyle = 'rgba(0, 245, 212, 0.7)';
    ctx.lineWidth = 1.4;

    for (let i = 0; i < count; i++) {
      const theta = (i / count) * Math.PI * 2;
      const sectorIdx = Math.floor((i / count) * sim.sectorMeanRadii.length);
      const meanR = sim.sectorMeanRadii[sectorIdx] || sim.baseScale * 0.7;
      const targetR = st.targetRadiusAtAngle(theta, sim.baseScale, 0);
      const diff = targetR - meanR;
      if (Math.abs(diff) < 10) continue;

      const sx = sim.cx + Math.cos(theta) * meanR;
      const sy = sim.cy + Math.sin(theta) * meanR;
      const arrowLen = Math.max(-34, Math.min(34, diff * 0.65));
      const ex = sx + Math.cos(theta) * arrowLen;
      const ey = sy + Math.sin(theta) * arrowLen;

      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Arrowhead
      const headAngle = Math.atan2(ey - sy, ex - sx);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - Math.cos(headAngle - 0.5) * 6, ey - Math.sin(headAngle - 0.5) * 6);
      ctx.lineTo(ex - Math.cos(headAngle + 0.5) * 6, ey - Math.sin(headAngle + 0.5) * 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawGasParticles(ctx: CanvasRenderingContext2D, sim: NebulaSimulation): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const filter = sim.filterMode;
    for (let i = 0; i < sim.particles.length; i++) {
      const p = sim.particles[i];
      let alpha = p.alpha;
      if (filter !== 'all' && p.element !== filter) {
        alpha *= 0.06;
      }

      const stamp = this.glowStamps[p.element];
      const s = p.size * 0.85;
      ctx.globalAlpha = alpha * 0.20;
      ctx.drawImage(stamp, p.x - s, p.y - s, s * 2, s * 2);

      // Crisp luminous filament core
      if (alpha > 0.2) {
        ctx.globalAlpha = alpha * 0.65;
        ctx.fillStyle =
          p.element === 'oiii' ? '#00f5d4' : p.element === 'halpha' ? '#ff2a85' : '#c084fc';
        ctx.fillRect(p.x - 1.0, p.y - 1.0, 2.0, 2.0);
      }
    }

    ctx.restore();
  }

  private drawNebulaShellContours(ctx: CanvasRenderingContext2D, sim: NebulaSimulation): void {
    const radii = sim.sectorMeanRadii;
    const n = radii.length;
    if (n < 3) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const drawShell = (scaleOffset: number, stroke: string, lineWidth: number) => {
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const idx = i % n;
        const prevIdx = (idx - 1 + n) % n;
        const nextIdx = (idx + 1) % n;
        const smoothR = (radii[prevIdx] + radii[idx] * 2 + radii[nextIdx]) * 0.25 + scaleOffset;
        const theta = ((idx + 0.5) / n) * Math.PI * 2;
        const x = sim.cx + Math.cos(theta) * smoothR;
        const y = sim.cy + Math.sin(theta) * smoothR;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    };

    if (sim.filterMode === 'all' || sim.filterMode === 'oiii') {
      drawShell(-10, 'rgba(0, 245, 212, 0.34)', 2.4);
      drawShell(-22, 'rgba(16, 185, 129, 0.20)', 1.5);
    }
    if (sim.filterMode === 'all' || sim.filterMode === 'halpha') {
      drawShell(14, 'rgba(255, 42, 133, 0.34)', 2.4);
      drawShell(26, 'rgba(225, 29, 72, 0.18)', 1.5);
    }

    ctx.restore();
  }

  private drawSolarFlares(ctx: CanvasRenderingContext2D, sim: NebulaSimulation): void {
    if (sim.flares.length === 0) return;
    ctx.save();

    for (const f of sim.flares) {
      if (f.deflected) continue;
      const maxDist = sim.baseScale * 1.45;
      const a0 = f.angle - f.width * 0.5;
      const a1 = f.angle + f.width * 0.5;

      if (f.state === 'warning') {
        const prog = f.timer / f.warningDuration;
        const flash = 0.2 + 0.22 * Math.sin(sim.time * 18);
        ctx.fillStyle = `rgba(255, 42, 133, ${flash * (0.4 + prog * 0.6)})`;
        ctx.beginPath();
        ctx.moveTo(sim.cx, sim.cy);
        ctx.arc(sim.cx, sim.cy, maxDist * (0.45 + prog * 0.55), a0, a1);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.globalCompositeOperation = 'lighter';
        const grad = ctx.createRadialGradient(sim.cx, sim.cy, 12, sim.cx, sim.cy, maxDist);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
        grad.addColorStop(0.35, 'rgba(255, 42, 133, 0.65)');
        grad.addColorStop(1, 'rgba(225, 29, 72, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(sim.cx, sim.cy);
        ctx.arc(sim.cx, sim.cy, maxDist, a0, a1);
        ctx.closePath();
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    ctx.restore();
  }

  private drawGravityEddies(ctx: CanvasRenderingContext2D, sim: NebulaSimulation): void {
    if (sim.eddies.length === 0) return;
    ctx.save();
    for (const e of sim.eddies) {
      const fade = Math.min(1, e.life * 2, (e.maxLife - e.life) * 1.5);
      ctx.globalAlpha = Math.max(0, fade);

      ctx.drawImage(
        this.glowStamps.eddy,
        e.x - e.radius,
        e.y - e.radius,
        e.radius * 2,
        e.radius * 2,
      );

      // Swirling spiral arcs
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      for (let arm = 0; arm < 3; arm++) {
        const baseA = sim.time * 3.4 * e.spin + (arm * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius * 0.58, baseA, baseA + 1.25);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawSpectrumOrbs(ctx: CanvasRenderingContext2D, sim: NebulaSimulation): void {
    ctx.save();
    for (const orb of sim.orbs) {
      const pulseR = orb.radius + Math.sin(orb.pulse) * 3;
      const color =
        orb.element === 'oiii' ? '#00f5d4' : orb.element === 'halpha' ? '#ff2a85' : '#c084fc';

      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(
        this.glowStamps[orb.element],
        orb.x - pulseR * 1.9,
        orb.y - pulseR * 1.9,
        pulseR * 3.8,
        pulseR * 3.8,
      );
      ctx.globalCompositeOperation = 'source-over';

      // Crisp vector ring around orb
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, pulseR * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, 4, 0, Math.PI * 2);
      ctx.fill();

      // Label
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(orb.label, orb.x, orb.y - pulseR - 4);
    }
    ctx.restore();
  }

  private drawCompanionStar(ctx: CanvasRenderingContext2D, sim: NebulaSimulation): void {
    ctx.save();
    const orbitR = sim.baseScale * sim.companion.orbitRadius;

    // Dashed orbital path
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(sim.cx, sim.cy, orbitR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Companion glow
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(
      this.glowStamps.companion,
      sim.companion.x - 24,
      sim.companion.y - 24,
      48,
      48,
    );
    ctx.globalCompositeOperation = 'source-over';

    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(sim.companion.x, sim.companion.y, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawWhiteDwarf(ctx: CanvasRenderingContext2D, sim: NebulaSimulation): void {
    const pulse = 1 + 0.08 * Math.sin(sim.time * 3.4);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Outer UV ionization halo
    ctx.drawImage(this.glowStamps.core, sim.cx - 48 * pulse, sim.cy - 48 * pulse, 96 * pulse, 96 * pulse);

    // 4-point observatory diffraction spikes
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
    ctx.lineWidth = 1.5;
    const spike = 28 * pulse;
    ctx.beginPath();
    ctx.moveTo(sim.cx - spike, sim.cy);
    ctx.lineTo(sim.cx + spike, sim.cy);
    ctx.moveTo(sim.cx, sim.cy - spike);
    ctx.lineTo(sim.cx, sim.cy + spike);
    ctx.stroke();

    // Diamond-dense solid white-hot core
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sim.cx, sim.cy, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawSweepTrail(ctx: CanvasRenderingContext2D, sim: NebulaSimulation): void {
    const trail = sim.sweepTrail;
    if (trail.length < 2) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1];
      const b = trail[i];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      if (dist > 140) continue;

      const life = Math.max(0, 1 - b.age / 0.55);
      ctx.strokeStyle = b.inverted
        ? `rgba(255, 42, 133, ${life * 0.9})`
        : b.brush === 'stabilizer'
          ? `rgba(251, 191, 36, ${life * 0.85})`
          : `rgba(0, 245, 212, ${life * 0.88})`;
      ctx.lineWidth = 2 + life * 7;

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Mirror ribbon for Dipole Pinch
      if (b.brush === 'dipole') {
        ctx.strokeStyle = `rgba(255, 42, 133, ${life * 0.65})`;
        ctx.beginPath();
        ctx.moveTo(2 * sim.cx - a.x, 2 * sim.cy - a.y);
        ctx.lineTo(2 * sim.cx - b.x, 2 * sim.cy - b.y);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, sim: NebulaSimulation): void {
    if (sim.floatingTexts.length === 0) return;
    ctx.save();
    ctx.font = '700 14px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    for (const ft of sim.floatingTexts) {
      const alpha = Math.max(0, 1 - ft.age / ft.maxAge);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#050712';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }
}
