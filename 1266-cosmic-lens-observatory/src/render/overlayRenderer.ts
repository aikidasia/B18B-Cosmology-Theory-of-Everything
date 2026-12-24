import type { ClusterConfig, MissionConfig } from '../types';
import {
  getSupernovaImageMarkers,
  massToEinsteinRadius,
  spacetimeGridDisplacement,
} from '../optics/lensingMath';

interface SparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  hue: 'cyan' | 'gold';
}

export class OverlayRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private goldenImg: HTMLImageElement | null = null;
  private ellipticalImg: HTMLImageElement | null = null;
  private sparkles: SparkleParticle[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
  }

  public setSprites(golden: HTMLImageElement, elliptical: HTMLImageElement): void {
    this.goldenImg = golden;
    this.ellipticalImg = elliptical;
  }

  public resize(width: number, height: number, dpr: number): void {
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.canvas.width = Math.max(1, Math.floor(width * dpr));
    this.canvas.height = Math.max(1, Math.floor(height * dpr));
  }

  public normToScreen(nx: number, ny: number): { x: number; y: number } {
    const scale = Math.min(this.width, this.height) * 0.5;
    return {
      x: this.width * 0.5 + nx * scale,
      y: this.height * 0.5 + ny * scale,
    };
  }

  public screenToNorm(sx: number, sy: number): { x: number; y: number } {
    const scale = Math.min(this.width, this.height) * 0.5;
    return {
      x: (sx - this.width * 0.5) / scale,
      y: (sy - this.height * 0.5) / scale,
    };
  }

  public spawnRefractionBurst(cx: number, cy: number, radiusNorm: number): void {
    const count = 28;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.25;
      const r = radiusNorm * (0.85 + Math.random() * 0.35);
      const speed = 0.08 + Math.random() * 0.22;
      this.sparkles.push({
        x: cx + Math.cos(a) * r,
        y: cy + Math.sin(a) * r,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.55,
        size: 5 + Math.random() * 8,
        hue: i % 3 === 0 ? 'gold' : 'cyan',
      });
    }
  }

  public updateParticles(dt: number): void {
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const p = this.sparkles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.sparkles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
      }
    }
  }

  public render(params: {
    time: number;
    mission: MissionConfig;
    clusters: ClusterConfig[];
    selectedIndex: number;
    focus: number;
    lockProgress: number;
    showGrid: boolean;
    showCriticalCurve: boolean;
    isTitle: boolean;
  }): void {
    const {
      time,
      mission,
      clusters,
      selectedIndex,
      focus,
      lockProgress,
      showGrid,
      showCriticalCurve,
      isTitle,
    } = params;
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Dynamic Warped Spacetime Grid
    if (showGrid) {
      this.drawWarpedSpacetimeGrid(ctx, clusters);
    }

    // 2. Subtle Target Reticle / Placement Hint when misaligned
    if (!isTitle && focus < 0.88) {
      this.drawSourceGuide(ctx, mission, time, focus);
    }

    // 3. Critical Curve Overlay (Real-world astronomer tool)
    if (showCriticalCurve && !isTitle) {
      this.drawCriticalCurves(ctx, clusters, time);
    }

    // 4. Foreground Glowing Golden Galaxy Cluster Sprites
    for (let i = 0; i < clusters.length; i++) {
      this.drawClusterSprite(
        ctx,
        clusters[i],
        i === selectedIndex && !isTitle,
        clusters.length > 1 && !isTitle,
        time,
        lockProgress
      );
    }

    // 5. Supernova Time-Delay Labels when aligned on Mission 5
    if (
      !isTitle &&
      mission.showTimeDelays &&
      focus >= 0.72 &&
      clusters.length > 0
    ) {
      this.drawSupernovaLabels(ctx, clusters[0], focus);
    }

    // 6. Sparkle Refraction Particles
    this.drawSparkles(ctx);

    ctx.restore();
  }

  private drawWarpedSpacetimeGrid(
    ctx: CanvasRenderingContext2D,
    clusters: ClusterConfig[]
  ): void {
    const minDim = Math.min(this.width, this.height);
    const halfScale = minDim * 0.5;
    const maxX = (this.width / minDim) + 0.12;
    const maxY = (this.height / minDim) + 0.12;
    const step = 0.14;
    const subSteps = 32;

    ctx.lineWidth = 1;

    // Vertical spacetime lines
    for (let gx = -Math.ceil(maxX / step) * step; gx <= maxX; gx += step) {
      ctx.beginPath();
      let maxStrain = 0;
      for (let j = 0; j <= subSteps; j++) {
        const gy = -maxY + (j / subSteps) * (maxY * 2);
        const disp = spacetimeGridDisplacement(gx, gy, clusters);
        if (disp.strain > maxStrain) maxStrain = disp.strain;
        const sx = this.width * 0.5 + (gx + disp.dx) * halfScale;
        const sy = this.height * 0.5 + (gy + disp.dy) * halfScale;
        if (j === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      const alpha = 0.08 + maxStrain * 0.16;
      ctx.strokeStyle = `rgba(116, 206, 255, ${alpha.toFixed(3)})`;
      ctx.stroke();
    }

    // Horizontal spacetime lines
    for (let gy = -Math.ceil(maxY / step) * step; gy <= maxY; gy += step) {
      ctx.beginPath();
      let maxStrain = 0;
      for (let i = 0; i <= subSteps; i++) {
        const gx = -maxX + (i / subSteps) * (maxX * 2);
        const disp = spacetimeGridDisplacement(gx, gy, clusters);
        if (disp.strain > maxStrain) maxStrain = disp.strain;
        const sx = this.width * 0.5 + (gx + disp.dx) * halfScale;
        const sy = this.height * 0.5 + (gy + disp.dy) * halfScale;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      const alpha = 0.08 + maxStrain * 0.16;
      ctx.strokeStyle = `rgba(116, 206, 255, ${alpha.toFixed(3)})`;
      ctx.stroke();
    }
  }

  private drawSourceGuide(
    ctx: CanvasRenderingContext2D,
    mission: MissionConfig,
    time: number,
    focus: number
  ): void {
    const pos = this.normToScreen(mission.source.x, mission.source.y);
    const pulse = 1 + 0.12 * Math.sin(time * 3.0);
    const alpha = Math.max(0.12, (1 - focus) * 0.55);

    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.strokeStyle = `rgba(92, 225, 255, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, 18 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Small crisp label
    ctx.font = '700 11px ChakraPetch, sans-serif';
    ctx.fillStyle = `rgba(166, 244, 255, ${(alpha + 0.15).toFixed(3)})`;
    ctx.textAlign = 'center';
    const label =
      mission.source.kind === 'ancient_star'
        ? 'FAINT ANCIENT STAR'
        : mission.source.kind === 'quasar'
          ? 'DISTANT QUASAR'
          : mission.source.kind === 'supernova'
            ? 'DISTANT SUPERNOVA'
            : 'DISTANT GALAXY';
    ctx.fillText(label, 0, 32);
    ctx.restore();
  }

  private drawCriticalCurves(
    ctx: CanvasRenderingContext2D,
    clusters: ClusterConfig[],
    time: number
  ): void {
    const halfScale = Math.min(this.width, this.height) * 0.5;
    for (const c of clusters) {
      const pos = this.normToScreen(c.x, c.y);
      const rPx = massToEinsteinRadius(c.mass) * halfScale;
      const rx = rPx * (1 + c.ellipticity * 0.45);
      const ry = rPx * (1 - c.ellipticity * 0.32);

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(c.angle);
      ctx.strokeStyle = 'rgba(92, 242, 255, 0.72)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -time * 18;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.rotate(-c.angle);
      ctx.font = '700 11px ChakraPetch, sans-serif';
      ctx.fillStyle = 'rgba(140, 242, 255, 0.85)';
      ctx.textAlign = 'center';
      ctx.fillText('CRITICAL CURVE', 0, -ry - 8);
      ctx.restore();
    }
  }

  private drawClusterSprite(
    ctx: CanvasRenderingContext2D,
    c: ClusterConfig,
    isSelected: boolean,
    showLabel: boolean,
    time: number,
    lockProgress: number
  ): void {
    const pos = this.normToScreen(c.x, c.y);
    const halfScale = Math.min(this.width, this.height) * 0.5;
    const baseRadiusPx = (0.11 + c.mass * 0.085) * halfScale;

    ctx.save();
    ctx.translate(pos.x, pos.y);

    // Draw generated golden cluster sprite with additive glow
    const img =
      c.sprite === 'elliptical' && this.ellipticalImg
        ? this.ellipticalImg
        : this.goldenImg;

    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      ctx.rotate(c.angle + time * 0.04);
      const stretchX = 1 + c.ellipticity * 0.65;
      const stretchY = 1 - c.ellipticity * 0.25;
      ctx.globalCompositeOperation = 'screen';
      const drawW = baseRadiusPx * 2.15 * stretchX;
      const drawH =
        baseRadiusPx *
        2.15 *
        (img.naturalHeight / img.naturalWidth) *
        stretchY;
      ctx.drawImage(img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      ctx.restore();
    } else {
      // Fallback soft golden radial glow while image loads
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, baseRadiusPx);
      grad.addColorStop(0, 'rgba(255, 248, 220, 0.95)');
      grad.addColorStop(0.35, 'rgba(255, 194, 78, 0.65)');
      grad.addColorStop(1, 'rgba(255, 140, 30, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, baseRadiusPx, 0, Math.PI * 2);
      ctx.fill();
    }

    // Interactive selection / drag handle ring
    const ringR = Math.max(28, baseRadiusPx * 0.72);
    if (isSelected) {
      ctx.strokeStyle =
        lockProgress > 0.05
          ? 'rgba(92, 242, 180, 0.85)'
          : 'rgba(255, 203, 102, 0.52)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Lock progress radial arc
      if (lockProgress > 0.02) {
        ctx.strokeStyle = '#5cf2b4';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          ringR + 5,
          -Math.PI * 0.5,
          -Math.PI * 0.5 + lockProgress * Math.PI * 2
        );
        ctx.stroke();
      }
    }

    if (showLabel) {
      ctx.font = '700 12px ChakraPetch, sans-serif';
      ctx.fillStyle = isSelected ? '#ffcb66' : 'rgba(255, 224, 160, 0.75)';
      ctx.textAlign = 'center';
      ctx.fillText(c.label, 0, ringR + 18);
    }

    ctx.restore();
  }

  private drawSupernovaLabels(
    ctx: CanvasRenderingContext2D,
    cluster: ClusterConfig,
    focus: number
  ): void {
    const markers = getSupernovaImageMarkers(cluster);
    const alpha = Math.min(1, (focus - 0.72) / 0.2);

    ctx.save();
    ctx.font = '700 11px SpaceMono, monospace';
    ctx.textAlign = 'center';
    for (const m of markers) {
      const p = this.normToScreen(m.x, m.y);
      const w = ctx.measureText(m.label).width + 12;
      ctx.fillStyle = `rgba(8, 15, 36, ${(0.82 * alpha).toFixed(3)})`;
      ctx.strokeStyle = `rgba(92, 225, 255, ${(0.55 * alpha).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(p.x - w * 0.5, p.y - 26, w, 18, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = `rgba(210, 248, 255, ${alpha.toFixed(3)})`;
      ctx.fillText(m.label, p.x, p.y - 13);
    }
    ctx.restore();
  }

  private drawSparkles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.sparkles) {
      const pos = this.normToScreen(p.x, p.y);
      const t = p.life / p.maxLife;
      const alpha = Math.sin(t * Math.PI);
      const s = p.size * (0.6 + 0.6 * alpha);

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.fillStyle =
        p.hue === 'gold'
          ? `rgba(255, 218, 128, ${alpha.toFixed(3)})`
          : `rgba(140, 245, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(0, 0, s, 0);
      ctx.quadraticCurveTo(0, 0, 0, s);
      ctx.quadraticCurveTo(0, 0, -s, 0);
      ctx.quadraticCurveTo(0, 0, 0, -s);
      ctx.fill();
      ctx.restore();
    }
  }
}
