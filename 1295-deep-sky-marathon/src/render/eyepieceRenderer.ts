import { MessierObject } from '../types';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class EyepieceRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private offscreen: HTMLCanvasElement;
  private offCtx: CanvasRenderingContext2D;
  private cachedKey = '';
  private size = 240;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Eyepiece 2D context unavailable');
    this.ctx = ctx;

    this.offscreen = document.createElement('canvas');
    this.offscreen.width = 280;
    this.offscreen.height = 280;
    const offCtx = this.offscreen.getContext('2d');
    if (!offCtx) throw new Error('Offscreen 2D context unavailable');
    this.offCtx = offCtx;
  }

  public resize(cssSize: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = Math.max(120, Math.round(cssSize * dpr));
    if (this.canvas.width !== px || this.canvas.height !== px) {
      this.canvas.width = px;
      this.canvas.height = px;
      this.size = px;
      this.cachedKey = '';
    }
  }

  /**
   * Render a luminous monochromatic astronomical sketch into the eyepiece canvas.
   * @param target Currently locked/near Messier object (or null for open starfield)
   * @param focusError 0 = razor sharp, 1 = heavily defocused
   * @param skySeed Deterministic seed for open-sky field stars
   * @param timeSec Elapsed seconds for subtle star scintillation
   */
  public render(
    target: MessierObject | null,
    focusError: number,
    skySeed: number,
    timeSec: number
  ): void {
    const ctx = this.ctx;
    const w = this.size;
    const h = this.size;
    const cx = w / 2;
    const cy = h / 2;
    const r = w * 0.485;

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    // Circular eyepiece aperture clip
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    // Deep graphite-indigo velvet eyepiece background
    const bg = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
    bg.addColorStop(0, '#0f1628');
    bg.addColorStop(0.72, '#080c18');
    bg.addColorStop(1, '#03050a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Render target sketch onto cached offscreen layer for smooth 60fps focus blur
    const cacheKey = target ? `M${target.id}` : `sky_${skySeed}`;
    if (this.cachedKey !== cacheKey) {
      this.bakeSketch(target, skySeed);
      this.cachedKey = cacheKey;
    }

    // Draw baked monochromatic sketch with realistic focus defocus
    const blurPx = Math.max(0, focusError * (w * 0.032));
    ctx.save();
    if (blurPx > 0.35) {
      ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
    }
    ctx.drawImage(this.offscreen, 0, 0, w, h);
    ctx.restore();

    // Subtle twinkling foreground field stars (unaffected by cache)
    const rng = mulberry32(target ? target.id * 9973 + 17 : skySeed * 131 + 7);
    const starCount = target ? 18 : 28;
    for (let i = 0; i < starCount; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = Math.sqrt(rng()) * r * 0.92;
      const sx = cx + Math.cos(ang) * dist;
      const sy = cy + Math.sin(ang) * dist;
      const baseR = (0.6 + rng() * 1.1) * (w / 240);
      const twinkle = 0.72 + 0.28 * Math.sin(timeSec * (1.8 + rng() * 2.5) + i * 2.1);
      const defocusSpread = 1 + focusError * 3.0;
      const alpha = (0.4 + rng() * 0.5) * twinkle / (1 + focusError * 1.3);

      ctx.fillStyle = `rgba(225, 238, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, baseR * defocusSpread, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle astronomical eyepiece reticle hairlines (broken at center so sketch shines!)
    ctx.strokeStyle = 'rgba(130, 185, 230, 0.24)';
    ctx.lineWidth = Math.max(1, w / 260);
    const innerGap = r * 0.36;
    const outerTick = r * 0.94;
    ctx.beginPath();
    ctx.moveTo(cx - outerTick, cy);
    ctx.lineTo(cx - innerGap, cy);
    ctx.moveTo(cx + innerGap, cy);
    ctx.lineTo(cx + outerTick, cy);
    ctx.moveTo(cx, cy - outerTick);
    ctx.lineTo(cx, cy - innerGap);
    ctx.moveTo(cx, cy + innerGap);
    ctx.lineTo(cx, cy + outerTick);
    ctx.stroke();

    // Eyepiece optical vignette
    const vig = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, r);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.68)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    ctx.restore();

    // Brass-slate optical bezel rim
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = target ? 'rgba(143, 211, 255, 0.7)' : 'rgba(120, 148, 185, 0.38)';
    ctx.lineWidth = Math.max(1.5, w / 120);
    ctx.stroke();
    ctx.restore();
  }

  private bakeSketch(target: MessierObject | null, skySeed: number): void {
    const ctx = this.offCtx;
    const S = this.offscreen.width;
    const cx = S / 2;
    const cy = S / 2;
    ctx.clearRect(0, 0, S, S);

    if (!target) {
      // Quiet empty sky starfield
      const rng = mulberry32(skySeed * 4099 + 11);
      for (let i = 0; i < 48; i++) {
        const x = rng() * S;
        const y = rng() * S;
        const rad = 0.5 + rng() * 1.1;
        ctx.fillStyle = `rgba(215, 228, 250, ${(0.25 + rng() * 0.5).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    const rng = mulberry32(target.id * 7919 + 42);
    const angle = (rng() - 0.5) * Math.PI;
    const scaleFactor = Math.max(0.72, Math.min(1.18, 0.76 + Math.log10(Math.max(2, target.sizeArcmin)) * 0.24));

    ctx.save();
    ctx.translate(cx, cy);

    switch (target.sketchStyle) {
      case 'spiral_grand':
      case 'spiral_tilted':
      case 'spiral_barred':
      case 'interacting_pair':
        this.drawSpiralGalaxy(ctx, S * 0.38 * scaleFactor, target.sketchStyle, angle, rng);
        break;
      case 'spiral_edge':
        this.drawEdgeGalaxy(ctx, S * 0.42 * scaleFactor, angle, rng);
        break;
      case 'elliptical':
        this.drawEllipticalGalaxy(ctx, S * 0.3 * scaleFactor, angle, rng);
        break;
      case 'diffuse_orion':
        this.drawOrionNebula(ctx, S * 0.42, rng);
        break;
      case 'diffuse_wisps':
      case 'trifid_lanes':
        this.drawDiffuseNebula(ctx, S * 0.38 * scaleFactor, target.sketchStyle === 'trifid_lanes', rng);
        break;
      case 'ring_nebula':
        this.drawRingNebula(ctx, S * 0.24, angle, rng);
        break;
      case 'dumbbell_nebula':
        this.drawDumbbellNebula(ctx, S * 0.31, angle, rng);
        break;
      case 'crab_filaments':
        this.drawCrabNebula(ctx, S * 0.32, angle, rng);
        break;
      case 'owl_nebula':
        this.drawOwlNebula(ctx, S * 0.28, rng);
        break;
      case 'globular_dense':
      case 'globular_loose':
        this.drawGlobularCluster(ctx, S * 0.34 * scaleFactor, target.sketchStyle === 'globular_dense', rng);
        break;
      case 'open_pleiades':
        this.drawOpenCluster(ctx, S * 0.39, 14, true, rng);
        break;
      case 'open_rich':
        this.drawOpenCluster(ctx, S * 0.38, 46, false, rng);
        break;
      case 'open_sparse':
        this.drawOpenCluster(ctx, S * 0.34, 18, false, rng);
        break;
      case 'double_star':
        this.drawDoubleStar(ctx, S * 0.16, angle);
        break;
    }

    ctx.restore();
  }

  private drawSpiralGalaxy(
    ctx: CanvasRenderingContext2D,
    radius: number,
    style: string,
    angle: number,
    rng: () => number
  ): void {
    const tilt = style === 'spiral_tilted' ? 0.42 : style === 'spiral_barred' ? 0.72 : 0.86;
    ctx.save();
    ctx.rotate(angle);
    ctx.scale(1, tilt);

    // Outer galactic halo
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, radius * 1.15);
    halo.addColorStop(0, 'rgba(245, 250, 255, 0.92)');
    halo.addColorStop(0.2, 'rgba(210, 228, 248, 0.55)');
    halo.addColorStop(0.55, 'rgba(170, 198, 230, 0.18)');
    halo.addColorStop(1, 'rgba(150, 180, 220, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Central bar for barred spirals
    if (style === 'spiral_barred') {
      ctx.strokeStyle = 'rgba(235, 244, 255, 0.55)';
      ctx.lineWidth = radius * 0.16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-radius * 0.35, 0);
      ctx.lineTo(radius * 0.35, 0);
      ctx.stroke();
    }

    // Logarithmic spiral arms with stippled pencil-sketch knots
    const arms = style === 'spiral_grand' || style === 'interacting_pair' ? 2 : 2 + Math.floor(rng() * 2);
    for (let a = 0; a < arms; a++) {
      const baseTheta = (a * Math.PI * 2) / arms;
      for (let i = 0; i < 85; i++) {
        const t = i / 84;
        const theta = baseTheta + t * Math.PI * 2.15;
        const r = radius * (0.1 + t * 0.92);
        const spread = (1 - t * 0.35) * radius * 0.095;
        const x = Math.cos(theta) * r + (rng() - 0.5) * spread;
        const y = Math.sin(theta) * r + (rng() - 0.5) * spread;
        const knotR = (1.5 + rng() * 5.2) * (1 - t * 0.45);
        const alpha = (0.16 + rng() * 0.22) * (1 - t * 0.65);

        const g = ctx.createRadialGradient(x, y, 0, x, y, knotR * 1.9);
        g.addColorStop(0, `rgba(235, 244, 255, ${alpha.toFixed(3)})`);
        g.addColorStop(1, 'rgba(200, 220, 245, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, knotR * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Companion galaxy (Whirlpool M51!)
    if (style === 'interacting_pair') {
      const cx2 = radius * 0.95;
      const cy2 = -radius * 0.38;
      const g2 = ctx.createRadialGradient(cx2, cy2, 1, cx2, cy2, radius * 0.34);
      g2.addColorStop(0, 'rgba(248, 252, 255, 0.9)');
      g2.addColorStop(0.45, 'rgba(205, 225, 245, 0.35)');
      g2.addColorStop(1, 'rgba(180, 200, 230, 0)');
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.arc(cx2, cy2, radius * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bright nucleus
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.24);
    core.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
    core.addColorStop(0.5, 'rgba(225, 238, 255, 0.55)');
    core.addColorStop(1, 'rgba(200, 220, 245, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawEdgeGalaxy(
    ctx: CanvasRenderingContext2D,
    radius: number,
    angle: number,
    rng: () => number
  ): void {
    ctx.save();
    ctx.rotate(angle);

    // Central luminous bulge
    const bulge = ctx.createRadialGradient(0, 0, 1, 0, 0, radius * 0.45);
    bulge.addColorStop(0, 'rgba(252, 254, 255, 0.95)');
    bulge.addColorStop(0.4, 'rgba(215, 232, 250, 0.45)');
    bulge.addColorStop(1, 'rgba(170, 195, 225, 0)');
    ctx.fillStyle = bulge;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.45, 0, Math.PI * 2);
    ctx.fill();

    // Elongated disk
    ctx.save();
    ctx.scale(1, 0.16);
    const disk = ctx.createRadialGradient(0, 0, 2, 0, 0, radius);
    disk.addColorStop(0, 'rgba(250, 253, 255, 0.95)');
    disk.addColorStop(0.55, 'rgba(208, 226, 245, 0.42)');
    disk.addColorStop(1, 'rgba(180, 200, 230, 0)');
    ctx.fillStyle = disk;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crisp dark equatorial dust lane (Sombrero / Cigar / Spindle signature!)
    ctx.strokeStyle = 'rgba(8, 12, 22, 0.78)';
    ctx.lineWidth = radius * 0.055;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.88, radius * 0.02);
    ctx.quadraticCurveTo(0, radius * 0.06, radius * 0.88, radius * 0.02);
    ctx.stroke();

    // Subtle charcoal grain mottling along disk
    for (let i = 0; i < 30; i++) {
      const x = (rng() - 0.5) * radius * 1.5;
      const y = (rng() - 0.5) * radius * 0.14;
      ctx.fillStyle = `rgba(235, 244, 255, ${(0.08 + rng() * 0.14).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x, y, 2 + rng() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawEllipticalGalaxy(
    ctx: CanvasRenderingContext2D,
    radius: number,
    angle: number,
    rng: () => number
  ): void {
    ctx.save();
    ctx.rotate(angle);
    ctx.scale(1, 0.65 + rng() * 0.28);
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, radius);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    g.addColorStop(0.22, 'rgba(230, 240, 252, 0.68)');
    g.addColorStop(0.55, 'rgba(190, 212, 238, 0.25)');
    g.addColorStop(1, 'rgba(160, 185, 220, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawOrionNebula(ctx: CanvasRenderingContext2D, radius: number, rng: () => number): void {
    // Sweeping luminous bat-wing arcs of M42
    for (let i = 0; i < 55; i++) {
      const t = (rng() - 0.5) * Math.PI * 1.4;
      const wingR = radius * (0.25 + rng() * 0.65);
      const x = Math.sin(t) * wingR * 1.15;
      const y = Math.cos(t) * wingR * 0.55 - radius * 0.12 + (rng() - 0.5) * 24;
      const puffR = 14 + rng() * 28;
      const alpha = 0.08 + rng() * 0.12;
      const g = ctx.createRadialGradient(x, y, 1, x, y, puffR);
      g.addColorStop(0, `rgba(225, 242, 255, ${alpha.toFixed(3)})`);
      g.addColorStop(1, 'rgba(170, 205, 240, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, puffR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bright Huygens core region
    const core = ctx.createRadialGradient(0, -4, 2, 0, -4, radius * 0.45);
    core.addColorStop(0, 'rgba(250, 254, 255, 0.85)');
    core.addColorStop(0.45, 'rgba(205, 230, 252, 0.35)');
    core.addColorStop(1, 'rgba(160, 195, 235, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, -4, radius * 0.45, 0, Math.PI * 2);
    ctx.fill();

    // Dark "Fish's Mouth" dust notch
    ctx.fillStyle = 'rgba(8, 12, 22, 0.72)';
    ctx.beginPath();
    ctx.moveTo(radius * 0.14, -radius * 0.15);
    ctx.lineTo(radius * 0.65, -radius * 0.48);
    ctx.lineTo(radius * 0.45, -radius * 0.02);
    ctx.closePath();
    ctx.fill();

    // The 4 Trapezium baby stars at the heart of Orion
    const trap = [
      [-4, -3],
      [4, -5],
      [2, 3],
      [-5, 4],
    ];
    for (const [tx, ty] of trap) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(tx, ty, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawDiffuseNebula(
    ctx: CanvasRenderingContext2D,
    radius: number,
    trifid: boolean,
    rng: () => number
  ): void {
    // Layered cloudy gas wisps
    for (let i = 0; i < 65; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = Math.sqrt(rng()) * radius * 0.72;
      const x = Math.cos(ang) * dist;
      const y = Math.sin(ang) * dist;
      const puffR = 12 + rng() * 30;
      const alpha = 0.07 + rng() * 0.11;
      const g = ctx.createRadialGradient(x, y, 0, x, y, puffR);
      g.addColorStop(0, `rgba(225, 238, 255, ${alpha.toFixed(3)})`);
      g.addColorStop(1, 'rgba(170, 198, 235, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, puffR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dark dust lanes (three-way for Trifid M20, diagonal for Lagoon/others)
    ctx.strokeStyle = 'rgba(8, 12, 22, 0.7)';
    ctx.lineCap = 'round';
    if (trifid) {
      ctx.lineWidth = 7;
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI * 2) / 3 + 0.3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * radius * 0.85, Math.sin(a) * radius * 0.85);
        ctx.stroke();
      }
    } else {
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-radius * 0.65, -radius * 0.25);
      ctx.quadraticCurveTo(0, radius * 0.08, radius * 0.7, radius * 0.3);
      ctx.stroke();
    }

    // Embedded young stars
    for (let i = 0; i < 9; i++) {
      const x = (rng() - 0.5) * radius * 1.1;
      const y = (rng() - 0.5) * radius * 1.1;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(x, y, 1.3 + rng() * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawRingNebula(
    ctx: CanvasRenderingContext2D,
    radius: number,
    angle: number,
    rng: () => number
  ): void {
    ctx.save();
    ctx.rotate(angle);
    ctx.scale(1, 0.78);

    // Outer luminous smoke ring
    const ring = ctx.createRadialGradient(0, 0, radius * 0.32, 0, 0, radius);
    ring.addColorStop(0, 'rgba(180, 210, 240, 0.14)');
    ring.addColorStop(0.45, 'rgba(210, 232, 252, 0.32)');
    ring.addColorStop(0.7, 'rgba(245, 252, 255, 0.92)');
    ring.addColorStop(0.86, 'rgba(205, 228, 250, 0.42)');
    ring.addColorStop(1, 'rgba(160, 195, 235, 0)');
    ctx.fillStyle = ring;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle wispy knots along the ring perimeter
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const x = Math.cos(a) * radius * 0.72;
      const y = Math.sin(a) * radius * 0.72;
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.08 + rng() * 0.14).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x, y, 4 + rng() * 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Faint central white dwarf star
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawDumbbellNebula(
    ctx: CanvasRenderingContext2D,
    radius: number,
    angle: number,
    rng: () => number
  ): void {
    ctx.save();
    ctx.rotate(angle);

    // Faint spherical outer envelope
    const env = ctx.createRadialGradient(0, 0, 4, 0, 0, radius * 0.95);
    env.addColorStop(0, 'rgba(215, 234, 252, 0.35)');
    env.addColorStop(0.7, 'rgba(180, 210, 240, 0.16)');
    env.addColorStop(1, 'rgba(150, 185, 225, 0)');
    ctx.fillStyle = env;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.95, 0, Math.PI * 2);
    ctx.fill();

    // Twin bright hourglass / apple-core lobes
    for (const side of [-1, 1]) {
      const lx = side * radius * 0.34;
      const lobe = ctx.createRadialGradient(lx, 0, 2, lx, 0, radius * 0.56);
      lobe.addColorStop(0, 'rgba(248, 253, 255, 0.82)');
      lobe.addColorStop(0.55, 'rgba(210, 230, 250, 0.34)');
      lobe.addColorStop(1, 'rgba(180, 205, 235, 0)');
      ctx.fillStyle = lobe;
      ctx.beginPath();
      ctx.ellipse(lx, 0, radius * 0.42, radius * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine gas texture
    for (let i = 0; i < 20; i++) {
      const x = (rng() - 0.5) * radius * 1.1;
      const y = (rng() - 0.5) * radius * 1.0;
      ctx.fillStyle = `rgba(240, 248, 255, ${(0.06 + rng() * 0.1).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x, y, 5 + rng() * 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawCrabNebula(
    ctx: CanvasRenderingContext2D,
    radius: number,
    angle: number,
    rng: () => number
  ): void {
    ctx.save();
    ctx.rotate(angle);
    ctx.scale(1.15, 0.76);

    // Synchrotron glowing oval core
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, radius);
    g.addColorStop(0, 'rgba(242, 249, 255, 0.72)');
    g.addColorStop(0.55, 'rgba(195, 220, 245, 0.32)');
    g.addColorStop(1, 'rgba(160, 190, 230, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Tangled supernova web filaments
    ctx.strokeStyle = 'rgba(245, 252, 255, 0.42)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 26; i++) {
      const a1 = rng() * Math.PI * 2;
      const r1 = rng() * radius * 0.35;
      const a2 = a1 + (rng() - 0.5) * 1.1;
      const r2 = radius * (0.55 + rng() * 0.42);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
      ctx.quadraticCurveTo(
        Math.cos((a1 + a2) / 2) * r2 * 0.65 + (rng() - 0.5) * 14,
        Math.sin((a1 + a2) / 2) * r2 * 0.65 + (rng() - 0.5) * 14,
        Math.cos(a2) * r2,
        Math.sin(a2) * r2
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawOwlNebula(ctx: CanvasRenderingContext2D, radius: number, rng: () => number): void {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, radius);
    g.addColorStop(0, 'rgba(225, 240, 252, 0.68)');
    g.addColorStop(0.76, 'rgba(200, 225, 245, 0.48)');
    g.addColorStop(0.92, 'rgba(180, 208, 238, 0.14)');
    g.addColorStop(1, 'rgba(160, 190, 225, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Two subtle dark "owl eyes"
    for (const side of [-1, 1]) {
      const ex = side * radius * 0.33;
      const ey = -radius * 0.08 + (rng() - 0.5) * 4;
      const eye = ctx.createRadialGradient(ex, ey, 1, ex, ey, radius * 0.25);
      eye.addColorStop(0, 'rgba(10, 16, 28, 0.72)');
      eye.addColorStop(1, 'rgba(10, 16, 28, 0)');
      ctx.fillStyle = eye;
      ctx.beginPath();
      ctx.arc(ex, ey, radius * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawGlobularCluster(
    ctx: CanvasRenderingContext2D,
    radius: number,
    dense: boolean,
    rng: () => number
  ): void {
    // Unresolved core glow
    const core = ctx.createRadialGradient(0, 0, 1, 0, 0, radius * (dense ? 0.78 : 0.68));
    core.addColorStop(0, dense ? 'rgba(255, 255, 255, 0.96)' : 'rgba(242, 248, 255, 0.75)');
    core.addColorStop(0.28, dense ? 'rgba(225, 238, 252, 0.58)' : 'rgba(205, 225, 245, 0.36)');
    core.addColorStop(0.65, 'rgba(180, 205, 235, 0.12)');
    core.addColorStop(1, 'rgba(150, 180, 220, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.85, 0, Math.PI * 2);
    ctx.fill();

    // Hundreds of glittering resolved stars following concentrated radial density
    const count = dense ? 240 : 150;
    for (let i = 0; i < count; i++) {
      const ang = rng() * Math.PI * 2;
      // Power distribution concentrates stars sharply near core
      const dist = Math.pow(rng(), dense ? 2.1 : 1.45) * radius * 1.1;
      const x = Math.cos(ang) * dist;
      const y = Math.sin(ang) * dist;
      const rStar = 0.65 + rng() * 1.25;
      const alpha = 0.45 + rng() * 0.55;
      ctx.fillStyle = `rgba(242, 248, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x, y, rStar, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawOpenCluster(
    ctx: CanvasRenderingContext2D,
    radius: number,
    count: number,
    withReflectionNebula: boolean,
    rng: () => number
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = Math.pow(rng(), 0.72) * radius;
      const x = Math.cos(ang) * dist;
      const y = Math.sin(ang) * dist;
      const bright = i < (withReflectionNebula ? 7 : 6);
      const starR = bright ? 2.1 + rng() * 1.5 : 0.8 + rng() * 1.3;

      // Pleiades delicate reflection halo around the Seven Sisters
      if (withReflectionNebula && bright) {
        const refl = ctx.createRadialGradient(x, y, 1, x, y, 24 + rng() * 16);
        refl.addColorStop(0, 'rgba(200, 228, 255, 0.34)');
        refl.addColorStop(1, 'rgba(160, 200, 245, 0)');
        ctx.fillStyle = refl;
        ctx.beginPath();
        ctx.arc(x, y, 40, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft star halo
      const halo = ctx.createRadialGradient(x, y, 0.5, x, y, starR * 3.4);
      halo.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
      halo.addColorStop(0.35, 'rgba(220, 238, 255, 0.45)');
      halo.addColorStop(1, 'rgba(180, 210, 245, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, starR * 3.4, 0, Math.PI * 2);
      ctx.fill();

      // Subtle diffraction spikes on brightest cluster jewels
      if (bright) {
        ctx.strokeStyle = 'rgba(235, 245, 255, 0.55)';
        ctx.lineWidth = 0.9;
        const sp = starR * 4.2;
        ctx.beginPath();
        ctx.moveTo(x - sp, y);
        ctx.lineTo(x + sp, y);
        ctx.moveTo(x, y - sp);
        ctx.lineTo(x, y + sp);
        ctx.stroke();
      }
    }
  }

  private drawDoubleStar(ctx: CanvasRenderingContext2D, sep: number, angle: number): void {
    const dx = Math.cos(angle) * sep * 0.5;
    const dy = Math.sin(angle) * sep * 0.5;
    for (const [x, y, r] of [
      [-dx, -dy, 3.2],
      [dx, dy, 2.7],
    ]) {
      const g = ctx.createRadialGradient(x, y, 0.5, x, y, r * 4.5);
      g.addColorStop(0, 'rgba(255, 255, 255, 1)');
      g.addColorStop(0.35, 'rgba(225, 240, 255, 0.5)');
      g.addColorStop(1, 'rgba(180, 210, 245, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
