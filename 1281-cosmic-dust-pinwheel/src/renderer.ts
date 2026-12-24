import { BinarySimulation } from './sim';
import type { DustShell, WavelengthFilter } from './types';

interface FilterPalette {
  shellInner: [number, number, number];
  shellOuter: [number, number, number];
  shellAlphaMul: number;
  spikeColor: string;
  shockColor: string;
  arcColor: string;
  windColor: string;
  bgTint: string;
}

const PALETTES: Record<WavelengthFilter, FilterPalette> = {
  miri: {
    shellInner: [255, 224, 138],
    shellOuter: [224, 118, 32],
    shellAlphaMul: 1.0,
    spikeColor: 'rgba(255, 232, 168, 0.85)',
    shockColor: '#ffcf6e',
    arcColor: '#f7b733',
    windColor: 'rgba(130, 218, 255, 0.45)',
    bgTint: 'rgba(18, 10, 4, 0.14)',
  },
  nircam: {
    shellInner: [148, 232, 255],
    shellOuter: [242, 168, 72],
    shellAlphaMul: 0.88,
    spikeColor: 'rgba(186, 240, 255, 0.9)',
    shockColor: '#7ce8ff',
    arcColor: '#66d9ff',
    windColor: 'rgba(120, 235, 255, 0.65)',
    bgTint: 'rgba(4, 14, 24, 0.22)',
  },
  thermal: {
    shellInner: [255, 244, 140],
    shellOuter: [194, 48, 152],
    shellAlphaMul: 1.05,
    spikeColor: 'rgba(255, 200, 120, 0.88)',
    shockColor: '#ff66a8',
    arcColor: '#ff7043',
    windColor: 'rgba(255, 130, 210, 0.48)',
    bgTint: 'rgba(20, 4, 22, 0.22)',
  },
  optical: {
    // In visible light, carbon dust shells are nearly invisible! Educational contrast.
    shellInner: [190, 175, 160],
    shellOuter: [110, 96, 88],
    shellAlphaMul: 0.16,
    spikeColor: 'rgba(210, 238, 255, 0.92)',
    shockColor: '#a6d8ff',
    arcColor: '#ffd479',
    windColor: 'rgba(148, 222, 255, 0.72)',
    bgTint: 'rgba(4, 8, 18, 0.1)',
  },
};

export class ObservatoryRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImage: HTMLImageElement;
  private bgReady = false;

  public width = 1280;
  public height = 720;
  public dpr = 1;
  private cx = 640;
  private cy = 360;
  private worldScale = 340;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;

    this.bgImage = new Image();
    this.bgImage.onload = () => {
      this.bgReady = true;
    };
    this.bgImage.src = 'assets/bg_deep_space.png';

    this.resize();
  }

  public resize(): void {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    this.cx = this.width * 0.5;
    // Slight vertical center offset so top HUD and bottom controls stay clear of the binary
    this.cy = this.height * 0.5;
    this.worldScale = Math.min(this.width, this.height) * 0.48;
  }

  private toScreenX(wx: number): number {
    return this.cx + wx * this.worldScale;
  }

  private toScreenY(wy: number): number {
    return this.cy + wy * this.worldScale;
  }

  public render(sim: BinarySimulation): void {
    const ctx = this.ctx;
    const pal = PALETTES[sim.filter];

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Deep space void backdrop
    this.drawBackground(ctx, pal);

    // 2. Optional Dust Expansion Tracker (calibrated AU / light-month grid, unlocked at 13 shells)
    if (sim.trackerEnabled && sim.screen !== 'title') {
      this.drawExpansionTracker(ctx, sim);
    }

    // 3. Concentric nested carbon dust shells (JWST rounded-square / bow-shock geometry)
    this.drawDustShells(ctx, sim, pal);

    // 4. Elliptical 8-year orbit path + glowing golden Periastron Arc
    if (sim.screen !== 'title') {
      this.drawOrbitPath(ctx, sim, pal);
    }

    // 5. Colliding-Wind Shock Zone (bow shock hyperbola + live charge arc)
    this.drawCollidingWindShock(ctx, sim, pal);

    // 6. Golden infrared particle bursts & 3,000 km/s wind streaks
    this.drawParticles(ctx, sim, pal);

    // 7. Wolf-Rayet Star (with JWST 6-point hexagonal diffraction spikes) & O-Type Companion
    this.drawStars(ctx, sim, pal);

    // 8. Optical filter educational hint watermark on canvas
    if (sim.filter === 'optical' && sim.screen === 'playing') {
      ctx.save();
      ctx.font = '700 12px "Space Mono", monospace';
      ctx.fillStyle = 'rgba(180, 220, 255, 0.72)';
      ctx.textAlign = 'center';
      ctx.fillText(
        'OPTICAL VIEW: Carbon dust is nearly invisible in visible light — switch to MIRI Gold!',
        this.cx,
        Math.min(this.height - 96, this.cy + this.worldScale * 0.92),
      );
      ctx.restore();
    }

    ctx.restore();
  }

  private drawBackground(ctx: CanvasRenderingContext2D, pal: FilterPalette): void {
    ctx.fillStyle = '#040306';
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.bgReady) {
      const imgAspect = this.bgImage.width / this.bgImage.height;
      const viewAspect = this.width / this.height;
      let drawW = this.width;
      let drawH = this.height;
      let drawX = 0;
      let drawY = 0;

      if (viewAspect > imgAspect) {
        drawH = this.width / imgAspect;
        drawY = (this.height - drawH) * 0.5;
      } else {
        drawW = this.height * imgAspect;
        drawX = (this.width - drawW) * 0.5;
      }

      ctx.globalAlpha = 0.82;
      ctx.drawImage(this.bgImage, drawX, drawY, drawW, drawH);
      ctx.globalAlpha = 1;
    }

    // Subtle wavelength tint + radial void focus
    ctx.fillStyle = pal.bgTint;
    ctx.fillRect(0, 0, this.width, this.height);

    const vignette = ctx.createRadialGradient(
      this.cx,
      this.cy,
      this.worldScale * 0.15,
      this.cx,
      this.cy,
      Math.max(this.width, this.height) * 0.72,
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(2, 2, 5, 0.65)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  private drawExpansionTracker(ctx: CanvasRenderingContext2D, sim: BinarySimulation): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(139, 228, 255, 0.18)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.fillStyle = 'rgba(139, 228, 255, 0.62)';

    const rings = [
      { r: 0.35, label: '15,000 AU • ~25 yr' },
      { r: 0.65, label: '42,000 AU • ~75 yr' },
      { r: 0.95, label: '70,000 AU • ~130 yr' },
    ];

    for (const ring of rings) {
      const pxR = ring.r * this.worldScale;
      ctx.beginPath();
      ctx.arc(this.cx, this.cy, pxR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillText(ring.label, this.cx + 8, this.cy - pxR + 14);
    }

    // Crosshair axes
    ctx.beginPath();
    ctx.moveTo(this.cx - this.worldScale * 1.02, this.cy);
    ctx.lineTo(this.cx + this.worldScale * 1.02, this.cy);
    ctx.moveTo(this.cx, this.cy - this.worldScale * 1.02);
    ctx.lineTo(this.cx, this.cy + this.worldScale * 1.02);
    ctx.stroke();

    // Label newest and oldest shell ages
    if (sim.shells.length > 0) {
      const oldest = sim.shells[0];
      const ox = this.cx + oldest.radius * this.worldScale * 0.72;
      const oy = this.cy + oldest.radius * this.worldScale * 0.72;
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255, 217, 125, 0.85)';
      ctx.fillText(`Shell #${oldest.id} • ${Math.round(oldest.ageYears)} yrs`, ox + 6, oy);
    }

    ctx.restore();
  }

  private drawDustShells(ctx: CanvasRenderingContext2D, sim: BinarySimulation, pal: FilterPalette): void {
    if (sim.shells.length === 0) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const shell of sim.shells) {
      this.drawSingleShell(ctx, shell, pal);
    }

    ctx.restore();
  }

  /**
   * Renders one iconic WR 140 rounded-square / bow-shock nested carbon dust shell.
   * Uses a superellipse (exponent ~2.85) with subtle asymmetric wind-carved arc thickening.
   */
  private drawSingleShell(ctx: CanvasRenderingContext2D, shell: DustShell, pal: FilterPalette): void {
    const pxR = shell.radius * this.worldScale;
    if (pxR < 6) return;

    // Smooth color interpolation from inner glowing gold to outer warm copper
    const t = Math.min(1, shell.radius / 1.15);
    const r = Math.round(pal.shellInner[0] * (1 - t) + pal.shellOuter[0] * t);
    const g = Math.round(pal.shellInner[1] * (1 - t) + pal.shellOuter[1] * t);
    const b = Math.round(pal.shellInner[2] * (1 - t) + pal.shellOuter[2] * t);

    const ageFade = Math.max(0.18, 1 - Math.pow(t, 1.35) * 0.78);
    const baseAlpha = ageFade * (0.55 + shell.quality * 0.45) * pal.shellAlphaMul;
    const flashBoost = shell.flash * 0.45;

    ctx.save();
    ctx.translate(this.cx, this.cy);
    ctx.rotate(shell.angleOffset - 0.14);

    // Build rounded-square superellipse path (iconic WR 140 JWST geometry!)
    const traceSuperellipse = (scaleX: number, scaleY: number) => {
      const steps = 72;
      const n = 2.85; // rounded-square superellipse exponent
      const exp = 2 / n;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const theta = (i / steps) * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        // Subtle asymmetric wind-carved flattening on one edge
        const asym = 1 + 0.055 * cosT;
        const sx = Math.sign(cosT) * Math.pow(Math.abs(cosT), exp) * pxR * scaleX * asym;
        const sy = Math.sign(sinT) * Math.pow(Math.abs(sinT), exp) * pxR * scaleY;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
    };

    // Layer 1: Wide warm infrared outer halo
    traceSuperellipse(1.02, 0.98);
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(baseAlpha * 0.24 + flashBoost * 0.2).toFixed(3)})`;
    ctx.lineWidth = Math.max(5, 11 * (1 - t * 0.4));
    ctx.stroke();

    // Layer 2: Crisp glowing mid-infrared dust ridge
    traceSuperellipse(1.0, 0.965);
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(1, baseAlpha * 0.72 + flashBoost).toFixed(3)})`;
    ctx.lineWidth = Math.max(1.8, 3.6 * (1 - t * 0.35));
    ctx.stroke();

    // Layer 3: Delicate inner luminous filament highlight
    traceSuperellipse(0.982, 0.948);
    ctx.strokeStyle = `rgba(255, 246, 214, ${Math.min(0.9, baseAlpha * 0.36 + flashBoost * 0.65).toFixed(3)})`;
    ctx.lineWidth = 1.15;
    ctx.stroke();

    ctx.restore();
  }

  private drawOrbitPath(ctx: CanvasRenderingContext2D, sim: BinarySimulation, pal: FilterPalette): void {
    ctx.save();

    // Full elliptical orbit track
    ctx.beginPath();
    const segs = 96;
    for (let i = 0; i <= segs; i++) {
      const E = -Math.PI + (i / segs) * Math.PI * 2;
      const pt = BinarySimulation.getOrbitPoint(E);
      const sx = this.toScreenX(pt.x);
      const sy = this.toScreenY(pt.y);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(180, 215, 255, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Highlighted Golden Periastron Arc (where colliding winds forge carbon dust!)
    // Eccentric anomaly range corresponding to |trueAnomaly| <= ~0.92 rad for e=0.72 is |E| <= ~0.41
    const arcHalfE = 0.42;
    const arcPulse = 0.7 + 0.3 * Math.sin(sim.elapsedSec * 4.5);
    const activeGlow = sim.inPeriastronWindow ? 1.0 : 0.65;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    const arcSegs = 28;
    for (let i = 0; i <= arcSegs; i++) {
      const E = -arcHalfE + (i / arcSegs) * arcHalfE * 2;
      const pt = BinarySimulation.getOrbitPoint(E);
      const sx = this.toScreenX(pt.x);
      const sy = this.toScreenY(pt.y);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.strokeStyle = pal.arcColor;
    ctx.globalAlpha = 0.25 * activeGlow * arcPulse;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.globalAlpha = 0.85 * activeGlow;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // Periastron marker label
    const periPt = BinarySimulation.getOrbitPoint(0);
    const px = this.toScreenX(periPt.x);
    const py = this.toScreenY(periPt.y);

    ctx.fillStyle = sim.inPeriastronWindow ? '#fff3c4' : 'rgba(255, 217, 125, 0.72)';
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('PERIASTRON', px + 14, py + 4);

    ctx.restore();
  }

  private drawCollidingWindShock(ctx: CanvasRenderingContext2D, sim: BinarySimulation, pal: FilterPalette): void {
    const sx = this.toScreenX(sim.shockX);
    const sy = this.toScreenY(sim.shockY);

    const intensity = Math.max(0.18, sim.periastronProximity * 0.85 + sim.shockCharge * 0.55);
    const coneScale = (0.042 + sim.periastronProximity * 0.038 + sim.shockCharge * 0.025) * this.worldScale;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(sim.starAngle);
    ctx.globalCompositeOperation = 'lighter';

    // Hyperbolic bow shock cone curving around the O-star
    const drawBow = (spread: number, width: number, alpha: number, color: string) => {
      ctx.beginPath();
      for (let t = -1; t <= 1.001; t += 0.1) {
        // Hyperbola opening toward +X (around companion star)
        const x = (Math.sqrt(1 + t * t * 3.2) - 1) * coneScale * 0.65;
        const y = t * coneScale * spread;
        if (t === -1) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = color;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.stroke();
    };

    drawBow(1.15, 10 + sim.shockCharge * 8, intensity * 0.35, pal.shockColor);
    drawBow(1.05, 3.2 + sim.shockCharge * 2.5, intensity * 0.85, '#fff4cc');

    ctx.restore();

    // Live radial Shock Compression Gauge right around the shock zone when in/near periastron!
    if (sim.screen === 'playing' && (sim.inPeriastronWindow || sim.shockCharge > 0.02)) {
      ctx.save();
      const ringR = 26 + sim.shockCharge * 6;
      ctx.beginPath();
      ctx.arc(sx, sy, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 217, 125, 0.25)';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      if (sim.shockCharge > 0.01) {
        ctx.beginPath();
        ctx.arc(sx, sy, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + sim.shockCharge * Math.PI * 2);
        ctx.strokeStyle = sim.shockCharge > 0.8 ? '#ffffff' : '#ffd262';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, sim: BinarySimulation, pal: FilterPalette): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const p of sim.particles) {
      if (!p.active) continue;
      const t = p.life / p.maxLife;
      const alpha = Math.sin(t * Math.PI);
      const sx = this.toScreenX(p.x);
      const sy = this.toScreenY(p.y);

      if (p.kind === 'wind') {
        ctx.strokeStyle = pal.windColor;
        ctx.globalAlpha = alpha * 0.45;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - p.vx * 14, sy - p.vy * 14);
        ctx.stroke();
      } else {
        const radius = p.size * (1 - t * 0.35);
        ctx.fillStyle = p.kind === 'spark' ? '#ffe699' : pal.shockColor;
        ctx.globalAlpha = alpha * (p.kind === 'spark' ? 0.92 : 0.65) * Math.max(0.3, pal.shellAlphaMul);
        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawStars(ctx: CanvasRenderingContext2D, sim: BinarySimulation, pal: FilterPalette): void {
    const wrX = this.toScreenX(sim.wrX);
    const wrY = this.toScreenY(sim.wrY);
    const oX = this.toScreenX(sim.oX);
    const oY = this.toScreenY(sim.oY);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1. Wolf-Rayet Star (Blistering blue-white core + warm mid-IR halo + JWST 6-point diffraction spikes)
    const wrPulse = 1 + 0.08 * Math.sin(sim.elapsedSec * 5.2) + sim.periastronFlash * 0.35;
    const haloR = (42 + sim.periastronProximity * 22 + sim.periastronFlash * 28) * wrPulse;

    const wrHalo = ctx.createRadialGradient(wrX, wrY, 2, wrX, wrY, haloR);
    wrHalo.addColorStop(0, 'rgba(255, 255, 255, 1)');
    wrHalo.addColorStop(0.18, 'rgba(182, 240, 255, 0.95)');
    wrHalo.addColorStop(0.45, 'rgba(255, 198, 92, 0.45)');
    wrHalo.addColorStop(1, 'rgba(245, 140, 30, 0)');
    ctx.fillStyle = wrHalo;
    ctx.beginPath();
    ctx.arc(wrX, wrY, haloR, 0, Math.PI * 2);
    ctx.fill();

    // 6-Point JWST Hexagonal Diffraction Spikes centered on the bright binary core
    const spikeLen = (115 + sim.periastronProximity * 55 + sim.periastronFlash * 90) * (this.worldScale / 340);
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3 + Math.PI / 6;
      const x2 = wrX + Math.cos(angle) * spikeLen;
      const y2 = wrY + Math.sin(angle) * spikeLen;
      const grad = ctx.createLinearGradient(wrX, wrY, x2, y2);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.25, pal.spikeColor);
      grad.addColorStop(1, 'rgba(255, 210, 120, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = i % 2 === 0 ? 2.1 : 1.5;
      ctx.beginPath();
      ctx.moveTo(wrX, wrY);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Core disc of Wolf-Rayet star
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(wrX, wrY, 7.5 * wrPulse, 0, Math.PI * 2);
    ctx.fill();

    // 2. O-Type Companion Star
    const oHaloR = 26 + sim.periastronProximity * 12;
    const oHalo = ctx.createRadialGradient(oX, oY, 1, oX, oY, oHaloR);
    oHalo.addColorStop(0, 'rgba(255, 255, 255, 1)');
    oHalo.addColorStop(0.28, 'rgba(138, 218, 255, 0.92)');
    oHalo.addColorStop(0.65, 'rgba(72, 152, 255, 0.28)');
    oHalo.addColorStop(1, 'rgba(72, 152, 255, 0)');
    ctx.fillStyle = oHalo;
    ctx.beginPath();
    ctx.arc(oX, oY, oHaloR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#eaf8ff';
    ctx.beginPath();
    ctx.arc(oX, oY, 5.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Compact star labels during early gameplay/tutorial so students clearly see both stars
    if (sim.screen === 'playing' && (sim.tutorialActive || sim.shellsForged < 2)) {
      ctx.save();
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.fillStyle = 'rgba(255, 245, 215, 0.85)';
      ctx.textAlign = 'center';
      ctx.fillText('Wolf-Rayet Star', wrX, wrY - 22);
      ctx.fillStyle = 'rgba(160, 228, 255, 0.9)';
      ctx.fillText('O-Star', oX, oY - 16);
      ctx.restore();
    }
  }
}
