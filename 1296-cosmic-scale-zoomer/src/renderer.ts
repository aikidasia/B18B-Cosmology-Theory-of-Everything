import {
  FORCE_CHALLENGES,
  MILESTONES,
  SPRITE_MANIFEST,
  formatSciExponent,
  getRegimeForExp,
} from './data';
import type {
  InstrumentMode,
  Milestone,
  QuantumRing,
  SparkleParticle,
} from './types';

interface StarPoint {
  angle: number;
  dist: number;
  size: number;
  twinklePhase: number;
  hue: string;
}

export class CosmicRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sprites: Map<string, HTMLImageElement> = new Map();
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;

  private stars: StarPoint[] = [];
  private rings: QuantumRing[] = [];
  private sparkles: SparkleParticle[] = [];
  private amberFlash = 0;
  private successGlow = 0;
  private successColor = '#22d3ee';

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;

    // Seed deterministic starfield
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const hues = ['#e0f2fe', '#c4b5fd', '#fde68a', '#67e8f9', '#f5d0fe'];
    for (let i = 0; i < 110; i++) {
      this.stars.push({
        angle: rand() * Math.PI * 2,
        dist: 0.08 + rand() * 0.92,
        size: 0.9 + rand() * 2.1,
        twinklePhase: rand() * Math.PI * 2,
        hue: hues[Math.floor(rand() * hues.length)],
      });
    }
  }

  async loadAssets(): Promise<void> {
    const entries = Object.entries(SPRITE_MANIFEST);
    await Promise.all(
      entries.map(
        ([key, src]) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => {
              this.sprites.set(key, img);
              resolve();
            };
            img.onerror = () => resolve();
            img.src = src;
          }),
      ),
    );
  }

  resize(width: number, height: number): void {
    this.width = Math.max(320, width);
    this.height = Math.max(320, height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  getCenter(): { cx: number; cy: number; heroRadius: number } {
    const isPortrait = this.height > this.width;
    const cx = this.width * 0.5;
    // Offset slightly upward to clear the bottom ruler + force deck cleanly
    const cy = isPortrait ? this.height * 0.42 : this.height * 0.45;
    const minDim = Math.min(this.width, this.height);
    const heroRadius = Math.max(68, Math.min(148, minDim * (isPortrait ? 0.24 : 0.21)));
    return { cx, cy, heroRadius };
  }

  triggerMatchEffect(color: string): void {
    const { cx, cy, heroRadius } = this.getCenter();
    this.successGlow = 1.0;
    this.successColor = color;

    // Spawn 4 layered expanding vibrant quantum rings
    for (let i = 0; i < 4; i++) {
      this.rings.push({
        x: cx,
        y: cy,
        radius: heroRadius * (0.45 + i * 0.14),
        maxRadius: Math.max(this.width, this.height) * (0.42 + i * 0.1),
        alpha: 0.95 - i * 0.12,
        color: i % 2 === 0 ? color : '#38bdf8',
        lineWidth: 4.5 - i * 0.7,
        isAmber: false,
      });
    }

    // Spawn celebratory quantum sparkles
    for (let i = 0; i < 36; i++) {
      const a = (Math.PI * 2 * i) / 36 + (Math.random() - 0.5) * 0.2;
      const spd = 90 + Math.random() * 210;
      this.sparkles.push({
        x: cx + Math.cos(a) * heroRadius * 0.7,
        y: cy + Math.sin(a) * heroRadius * 0.7,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.55,
        size: 2.5 + Math.random() * 3.5,
        color: i % 3 === 0 ? '#ffffff' : color,
      });
    }
  }

  triggerRetryEffect(): void {
    const { cx, cy, heroRadius } = this.getCenter();
    this.amberFlash = 1.0;

    // Gentle corrective amber ring
    this.rings.push({
      x: cx,
      y: cy,
      radius: heroRadius * 1.15,
      maxRadius: heroRadius * 1.65,
      alpha: 0.85,
      color: '#f59e0b',
      lineWidth: 4,
      isAmber: true,
    });
  }

  update(dt: number): void {
    this.time += dt;

    if (this.amberFlash > 0) {
      this.amberFlash = Math.max(0, this.amberFlash - dt * 1.9);
    }
    if (this.successGlow > 0) {
      this.successGlow = Math.max(0, this.successGlow - dt * 1.1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      const speed = r.isAmber ? 180 : 340;
      r.radius += speed * dt;
      r.alpha -= (r.isAmber ? 1.55 : 0.95) * dt;
      if (r.alpha <= 0.01 || r.radius >= r.maxRadius) {
        this.rings.splice(i, 1);
      }
    }

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const p = this.sparkles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      if (p.life >= p.maxLife) {
        this.sparkles.splice(i, 1);
      }
    }
  }

  render(opts: {
    currentExp: number;
    activeTool: InstrumentMode;
    isDraggingCard: boolean;
    hasSelectedForce: boolean;
    lockedForceIds: string[];
    hideMilestoneLabel?: boolean;
  }): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const { cx, cy, heroRadius } = this.getCenter();
    const regime = getRegimeForExp(opts.currentExp);

    // 1. Deep space backdrop
    this.drawBackdrop(ctx, opts.currentExp, regime.accentColor);

    // 2. Parallax stars / quantum lattice depending on scale
    this.drawScaleField(ctx, cx, cy, opts.currentExp, opts.activeTool);

    // 3. Seamless logarithmic cosmic ruler rings
    this.drawCosmicRulerRings(ctx, cx, cy, heroRadius, opts.currentExp, opts.lockedForceIds);

    // 4. Milestones smoothly zooming across all 61 orders of magnitude
    this.drawMilestones(ctx, cx, cy, heroRadius, opts.currentExp, Boolean(opts.hideMilestoneLabel));

    // 5. Central Scale Target Reticle & Drop Zone
    this.drawTargetReticle(
      ctx,
      cx,
      cy,
      heroRadius,
      opts.isDraggingCard,
      opts.hasSelectedForce,
      regime.accentColor,
      opts.activeTool,
    );

    // 6. Active instrument telemetry overlay
    this.drawInstrumentOverlay(ctx, cx, cy, heroRadius, opts.activeTool, opts.currentExp);

    // 7. Quantum rings & sparkles
    this.drawVfx(ctx, cx, cy, heroRadius);

    ctx.restore();
  }

  private drawBackdrop(
    ctx: CanvasRenderingContext2D,
    currentExp: number,
    accentColor: string,
  ): void {
    ctx.fillStyle = '#060814';
    ctx.fillRect(0, 0, this.width, this.height);

    const bg = this.sprites.get('backdrop');
    if (bg) {
      const scale = Math.max(this.width / bg.width, this.height / bg.height) * 1.05;
      const bw = bg.width * scale;
      const bh = bg.height * scale;
      const driftX = Math.sin(this.time * 0.12 + currentExp * 0.08) * 14;
      const driftY = Math.cos(this.time * 0.09) * 10;
      ctx.globalAlpha = 0.86;
      ctx.drawImage(bg, (this.width - bw) / 2 + driftX, (this.height - bh) / 2 + driftY, bw, bh);
      ctx.globalAlpha = 1;
    }

    // Subtle regime color aura
    const { cx, cy } = this.getCenter();
    const grad = ctx.createRadialGradient(
      cx,
      cy,
      20,
      cx,
      cy,
      Math.max(this.width, this.height) * 0.65,
    );
    grad.addColorStop(0, `${accentColor}22`);
    grad.addColorStop(0.55, `${accentColor}09`);
    grad.addColorStop(1, 'rgba(4, 6, 16, 0.55)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  private drawScaleField(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    currentExp: number,
    activeTool: InstrumentMode,
  ): void {
    const maxDim = Math.max(this.width, this.height);

    // Quantum foam grid at subatomic scales (exp < -10)
    if (currentExp < -8) {
      const strength = Math.min(1, (-8 - currentExp) / 14);
      ctx.save();
      ctx.strokeStyle = `rgba(192, 132, 252, ${0.09 * strength})`;
      ctx.lineWidth = 1;
      const spacing = 46;
      const phase = ((currentExp % 1) + 1) % 1;
      const gridScale = 0.8 + phase * 0.4;
      const step = spacing * gridScale;
      for (let x = cx % step; x < this.width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, this.height);
        ctx.stroke();
      }
      for (let y = cy % step; y < this.height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Smooth radial starfield that subtly streams outward/inward as you zoom
    const zoomPhase = currentExp * 0.35;
    for (const s of this.stars) {
      const radialNorm = (((s.dist - zoomPhase) % 1) + 1) % 1;
      const radius = radialNorm * maxDim * 0.68;
      const x = cx + Math.cos(s.angle) * radius;
      const y = cy + Math.sin(s.angle) * radius;
      const twinkle = 0.45 + 0.55 * Math.sin(this.time * 2.1 + s.twinklePhase);
      const edgeFade = Math.sin(radialNorm * Math.PI);
      ctx.fillStyle = s.hue;
      ctx.globalAlpha = twinkle * edgeFade * (activeTool === 'cosmic_survey' ? 0.85 : 0.55);
      ctx.beginPath();
      ctx.arc(x, y, s.size * (0.6 + radialNorm * 0.7), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawCosmicRulerRings(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    heroRadius: number,
    currentExp: number,
    lockedForceIds: string[],
  ): void {
    const minVisibleExp = Math.floor(currentExp) - 2;
    const maxVisibleExp = Math.ceil(currentExp) + 2;

    ctx.save();
    ctx.font = '700 12px "Space Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    for (let e = minVisibleExp; e <= maxVisibleExp; e++) {
      if (e < -35 || e > 26) continue;
      const delta = e - currentExp;
      // Logarithmic ring radius: every +1 order of magnitude multiplies radius by 2.45 visually
      const ringRadius = heroRadius * Math.pow(2.45, delta);
      if (ringRadius < 18 || ringRadius > Math.max(this.width, this.height) * 0.9) continue;

      const distFade = Math.max(0, 1 - Math.abs(delta) / 1.85);

      // Highlight ring color if this exponent belongs to a locked force regime
      const lockedForce = FORCE_CHALLENGES.find(
        (f) => lockedForceIds.includes(f.id) && e >= f.minExp && e <= f.maxExp,
      );

      ctx.strokeStyle = lockedForce
        ? `${lockedForce.color}`
        : 'rgba(148, 163, 184, 0.45)';
      ctx.globalAlpha = (lockedForce ? 0.52 : 0.28) * distFade;
      ctx.lineWidth = Math.abs(delta) < 0.35 ? 1.8 : 1.1;
      ctx.setLineDash(lockedForce ? [] : [5, 7]);
      ctx.beginPath();
      ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Scientific notation label along upper-right diagonal of each ring
      if (ringRadius > 48 && ringRadius < Math.min(this.width, this.height) * 0.46) {
        const labelAngle = -Math.PI * 0.25;
        const lx = cx + Math.cos(labelAngle) * ringRadius;
        const ly = cy + Math.sin(labelAngle) * ringRadius;
        const label = `10^${e} m`;

        ctx.setLineDash([]);
        ctx.globalAlpha = 0.85 * distFade;
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(7, 11, 26, 0.82)';
        ctx.fillRect(lx + 4, ly - 10, tw + 10, 20);
        ctx.fillStyle = lockedForce ? lockedForce.color : '#cbd5e1';
        ctx.fillText(label, lx + 9, ly);
      }
    }

    ctx.setLineDash([]);
    ctx.restore();
  }

  private drawMilestones(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    heroRadius: number,
    currentExp: number,
    hideLabel: boolean,
  ): void {
    // Draw from largest (farthest background) to smallest (foreground)
    const visible: Array<{ m: Milestone; delta: number; radius: number; alpha: number }> = [];

    for (const m of MILESTONES) {
      const delta = m.exp - currentExp;
      if (delta < -2.3 || delta > 2.3) continue;
      const radius = heroRadius * Math.pow(2.45, delta);
      if (radius < 6 || radius > Math.max(this.width, this.height) * 1.4) continue;

      // Smooth bell-curve opacity so objects glide in cleanly and dissolve as you pass through them
      const alpha = Math.max(0, Math.min(1, 1 - Math.pow(Math.abs(delta) / 2.25, 1.8)));
      visible.push({ m, delta, radius, alpha });
    }

    visible.sort((a, b) => b.radius - a.radius);

    for (const item of visible) {
      const { m, delta, radius, alpha } = item;
      ctx.save();
      ctx.globalAlpha = alpha;

      // Subtle floating rotation for cosmic/quantum objects
      const gentleSpin =
        m.id === 'milky_way'
          ? this.time * 0.08
          : m.id === 'planck' || m.id === 'proton' || m.id === 'universe'
            ? Math.sin(this.time * 0.45 + m.exp) * 0.08
            : 0;

      ctx.translate(cx, cy);
      ctx.rotate(gentleSpin);

      if (m.spriteKey && this.sprites.has(m.spriteKey)) {
        const img = this.sprites.get(m.spriteKey)!;
        const aspect = img.width / img.height;
        let drawH = radius * 2.05;
        let drawW = drawH * aspect;
        if (aspect > 1) {
          drawW = radius * 2.05;
          drawH = drawW / aspect;
        }
        ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      } else if (m.vectorType) {
        this.drawVectorMilestone(ctx, m.vectorType, radius, m.color);
      }

      ctx.restore();

      // Draw crisp milestone callout badge above focus specimen when toast isn't occupying that space
      if (!hideLabel && Math.abs(delta) < 0.72) {
        const badgeAlpha = Math.max(0, 1 - Math.abs(delta) / 0.72);
        this.drawMilestoneLabel(
          ctx,
          cx,
          Math.max(104, cy - Math.min(radius, heroRadius * 1.1) - 34),
          m,
          badgeAlpha,
        );
      }
    }
  }

  private drawVectorMilestone(
    ctx: CanvasRenderingContext2D,
    type: NonNullable<Milestone['vectorType']>,
    r: number,
    color: string,
  ): void {
    ctx.save();
    if (type === 'quark_range') {
      // Glowing weak boson exchange field
      const grad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
      grad.addColorStop(0, 'rgba(244, 114, 182, 0.65)');
      grad.addColorStop(0.6, 'rgba(168, 85, 247, 0.25)');
      grad.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Wavy boson exchange line between two glowing nodes
      ctx.strokeStyle = '#f9a8d4';
      ctx.lineWidth = Math.max(2, r * 0.035);
      ctx.beginPath();
      for (let i = -20; i <= 20; i++) {
        const t = i / 20;
        const x = t * r * 0.55;
        const y = Math.sin(t * Math.PI * 5 + this.time * 5) * r * 0.12;
        if (i === -20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      for (const sx of [-r * 0.55, r * 0.55]) {
        ctx.fillStyle = '#fdf4ff';
        ctx.beginPath();
        ctx.arc(sx, 0, r * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (type === 'atom') {
      // Hydrogen electron probability cloud + 3 orbital rings
      const grad = ctx.createRadialGradient(0, 0, r * 0.05, 0, 0, r);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
      grad.addColorStop(0.55, 'rgba(56, 189, 248, 0.14)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
      ctx.lineWidth = Math.max(1.5, r * 0.02);
      for (let k = 0; k < 3; k++) {
        ctx.save();
        ctx.rotate((k * Math.PI) / 3 + this.time * 0.25);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.88, r * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
        const eAngle = this.time * 2.2 + k * 2.1;
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(Math.cos(eAngle) * r * 0.88, Math.sin(eAngle) * r * 0.34, r * 0.055, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'cell') {
      const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
      grad.addColorStop(0, 'rgba(52, 211, 153, 0.35)');
      grad.addColorStop(0.75, 'rgba(16, 185, 129, 0.45)');
      grad.addColorStop(1, 'rgba(110, 231, 183, 0.8)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6ee7b7';
      ctx.lineWidth = Math.max(2, r * 0.04);
      ctx.stroke();

      // Inner nucleus
      ctx.fillStyle = 'rgba(167, 243, 208, 0.45)';
      ctx.beginPath();
      ctx.arc(r * 0.12, -r * 0.06, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'solar_system') {
      // Radiant Sun + 4 inner planet orbits
      const sunGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.32);
      sunGrad.addColorStop(0, '#fef9c3');
      sunGrad.addColorStop(0.45, '#fbbf24');
      sunGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();

      const orbits = [
        { rad: 0.35, speed: 1.5, size: 0.03, col: '#cbd5e1' },
        { rad: 0.54, speed: 1.0, size: 0.042, col: '#fde68a' },
        { rad: 0.74, speed: 0.7, size: 0.048, col: '#38bdf8' },
        { rad: 0.94, speed: 0.48, size: 0.038, col: '#fb7185' },
      ];
      for (let i = 0; i < orbits.length; i++) {
        const o = orbits[i];
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
        ctx.lineWidth = Math.max(1.2, r * 0.014);
        ctx.beginPath();
        ctx.arc(0, 0, r * o.rad, 0, Math.PI * 2);
        ctx.stroke();

        const a = this.time * o.speed + i * 1.4;
        ctx.fillStyle = o.col;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * o.rad, Math.sin(a) * r * o.rad, r * o.size, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (type === 'oort_cloud') {
      // Shimmering spherical icy comet shell
      const grad = ctx.createRadialGradient(0, 0, r * 0.55, 0, 0, r);
      grad.addColorStop(0, 'rgba(103, 232, 249, 0.04)');
      grad.addColorStop(0.7, 'rgba(103, 232, 249, 0.25)');
      grad.addColorStop(1, 'rgba(103, 232, 249, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#cffafe';
      for (let i = 0; i < 42; i++) {
        const a = (i / 42) * Math.PI * 2 + this.time * 0.06;
        const rr = r * (0.64 + ((i * 37) % 100) / 340);
        ctx.beginPath();
        ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, Math.max(1.5, r * 0.018), 0, Math.PI * 2);
        ctx.fill();
      }
      // Tiny glowing Sun at center
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(3, r * 0.05), 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'laniakea') {
      // Flowing river-like supercluster filaments
      ctx.strokeStyle = color;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        ctx.lineWidth = Math.max(1.5, r * 0.022);
        ctx.globalAlpha *= 0.92;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(
          Math.cos(a + 0.35) * r * 0.55,
          Math.sin(a + 0.35) * r * 0.55,
          Math.cos(a) * r * 0.94,
          Math.sin(a) * r * 0.94,
        );
        ctx.stroke();
      }
      const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.45);
      coreGrad.addColorStop(0, '#fef3c7');
      coreGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.55)');
      coreGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawMilestoneLabel(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    m: Milestone,
    alpha: number,
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const title = m.name.toUpperCase();
    const sub = `${m.displaySize}  •  ${m.plainCompare}`;

    ctx.font = '700 15px "Chakra Petch", sans-serif';
    const titleW = ctx.measureText(title).width;
    ctx.font = '400 13px "Chakra Petch", sans-serif';
    const subW = Math.min(this.width - 40, ctx.measureText(sub).width);

    const boxW = Math.min(this.width - 28, Math.max(titleW, subW) + 28);
    const boxH = 48;
    const clampedY = Math.min(y, this.height - 210);

    ctx.fillStyle = 'rgba(7, 11, 26, 0.84)';
    ctx.strokeStyle = `${m.color}aa`;
    ctx.lineWidth = 1.4;
    this.roundRect(ctx, x - boxW / 2, clampedY - boxH / 2, boxW, boxH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 15px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(title, x, clampedY - 9);

    ctx.font = '400 12.5px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(sub, x, clampedY + 10, boxW - 20);
    ctx.restore();
  }

  private drawTargetReticle(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    heroRadius: number,
    isDraggingCard: boolean,
    hasSelectedForce: boolean,
    accentColor: string,
    activeTool: InstrumentMode,
  ): void {
    const r = heroRadius * 1.12;
    const active = isDraggingCard || hasSelectedForce;
    const pulse = 1 + Math.sin(this.time * 4.2) * (active ? 0.035 : 0.01);

    ctx.save();
    ctx.translate(cx, cy);

    // Outer precision reticle ticks
    ctx.strokeStyle =
      this.amberFlash > 0.05
        ? '#f59e0b'
        : active
          ? '#38bdf8'
          : `${accentColor}88`;
    ctx.lineWidth = active ? 2.5 : 1.5;
    ctx.globalAlpha = active ? 0.92 : 0.48;

    const rScaled = r * pulse;
    for (let i = 0; i < 4; i++) {
      const startA = i * (Math.PI / 2) + 0.25;
      const endA = startA + Math.PI / 2 - 0.5;
      ctx.beginPath();
      ctx.arc(0, 0, rScaled, startA, endA);
      ctx.stroke();
    }

    // Precision cardinal ruler ticks
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const inner = rScaled - (i % 3 === 0 ? 10 : 5);
      const outer = rScaled + 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
      ctx.stroke();
    }

    // Subtle drop-prompt halo when dragging a force card
    if (isDraggingCard) {
      const grad = ctx.createRadialGradient(0, 0, rScaled * 0.5, 0, 0, rScaled * 1.2);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.04)');
      grad.addColorStop(0.75, 'rgba(56, 189, 248, 0.22)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(0, 0, rScaled * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Radio sweep arm when Radio Interferometer is active
    if (activeTool === 'radio') {
      const sweepA = this.time * 0.9;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(sweepA) * rScaled, Math.sin(sweepA) * rScaled);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawInstrumentOverlay(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    heroRadius: number,
    activeTool: InstrumentMode,
    currentExp: number,
  ): void {
    if (activeTool === 'optical') return;
    ctx.save();
    if (activeTool === 'electron') {
      // Crisp cyan electron scanlines across viewport
      ctx.fillStyle = 'rgba(34, 211, 238, 0.035)';
      for (let y = 0; y < this.height; y += 6) {
        ctx.fillRect(0, y, this.width, 1);
      }
    } else if (activeTool === 'collider') {
      // High-energy particle collision crosshairs
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - heroRadius * 1.8, cy);
      ctx.lineTo(cx + heroRadius * 1.8, cy);
      ctx.moveTo(cx, cy - heroRadius * 1.5);
      ctx.lineTo(cx, cy + heroRadius * 1.5);
      ctx.stroke();
    } else if (activeTool === 'cosmic_survey') {
      // Subtle redshift contour label
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.fillStyle = 'rgba(232, 121, 249, 0.65)';
      ctx.textAlign = 'right';
      ctx.fillText(
        `SURVEY TELEMETRY // 10^${formatSciExponent(currentExp)} m`,
        this.width - 20,
        92,
      );
    }
    ctx.restore();
  }

  private drawVfx(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    heroRadius: number,
  ): void {
    // Celebratory radial glow
    if (this.successGlow > 0.01) {
      const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, heroRadius * 2.2);
      grad.addColorStop(0, `${this.successColor}44`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalAlpha = this.successGlow;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, heroRadius * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Gentle corrective amber edge pulse on misplacement
    if (this.amberFlash > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.amberFlash * 0.28;
      const grad = ctx.createRadialGradient(
        cx,
        cy,
        heroRadius * 0.7,
        cx,
        cy,
        Math.max(this.width, this.height) * 0.65,
      );
      grad.addColorStop(0, 'rgba(245, 158, 11, 0)');
      grad.addColorStop(1, 'rgba(245, 158, 11, 0.85)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }

    // Expanding quantum rings
    for (const r of this.rings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth;
      ctx.shadowBlur = r.isAmber ? 10 : 18;
      ctx.shadowColor = r.color;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Sparkles
    for (const p of this.sparkles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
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
