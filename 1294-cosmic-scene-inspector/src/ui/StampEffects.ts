import { VerdictType } from '../types';
import { VERDICT_META } from '../data/scenes';

interface InkDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  color: string;
  life: number;
  maxLife: number;
}

interface StampFly {
  img: HTMLImageElement;
  x: number;
  y: number;
  progress: number;
  duration: number;
}

export class StampEffectsOverlay {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private drops: InkDrop[] = [];
  private activeStamp: StampFly | null = null;
  private stampImages: Partial<Record<VerdictType, HTMLImageElement>> = {};
  private rafId = 0;
  private lastTs = 0;
  private resizeBound: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D FX context');
    }
    this.ctx = ctx;

    this.preloadStampImage('spot_on', 'assets/sprites/stamp_spot_on.png');
    this.preloadStampImage('creative', 'assets/sprites/stamp_creative.png');
    this.preloadStampImage('broken', 'assets/sprites/stamp_broken.png');

    this.resizeBound = () => this.resize();
    window.addEventListener('resize', this.resizeBound);
    this.resize();
    this.loop(performance.now());
  }

  private preloadStampImage(verdict: VerdictType, src: string): void {
    const img = new Image();
    img.src = src;
    this.stampImages[verdict] = img;
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(window.innerWidth * dpr);
    this.canvas.height = Math.floor(window.innerHeight * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public triggerStampBurst(verdict: VerdictType, targetX: number, targetY: number): void {
    const color = VERDICT_META[verdict].colorHex;
    const img = this.stampImages[verdict];
    if (img && img.complete) {
      this.activeStamp = {
        img,
        x: targetX,
        y: targetY,
        progress: 0,
        duration: 0.34,
      };
    }

    // Vibrant ink splatter droplets radiating outward
    const count = 34;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.32;
      const speed = 130 + Math.random() * 290;
      this.drops.push({
        x: targetX + (Math.random() - 0.5) * 26,
        y: targetY + (Math.random() - 0.5) * 16,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        radius: 2.5 + Math.random() * 6.5,
        alpha: 0.95,
        color,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.38,
      });
    }
  }

  public step(dt: number): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.ctx.clearRect(0, 0, w, h);

    // Update & render ink droplets
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.life += dt;
      if (d.life >= d.maxLife) {
        this.drops.splice(i, 1);
        continue;
      }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vx *= 0.92;
      d.vy = d.vy * 0.92 + 240 * dt;
      const t = d.life / d.maxLife;
      const alpha = Math.max(0, (1 - t) * d.alpha);

      this.ctx.save();
      this.ctx.globalAlpha = alpha;
      this.ctx.fillStyle = d.color;
      this.ctx.beginPath();
      this.ctx.arc(d.x, d.y, d.radius * (1 - t * 0.4), 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    }

    // Update & render stamp slam animation
    if (this.activeStamp) {
      const s = this.activeStamp;
      s.progress += dt / s.duration;
      if (s.progress >= 1) {
        this.activeStamp = null;
      } else {
        // Slam down fast (0..0.38), hold (0.38..0.62), lift away (0.62..1)
        let liftY = 0;
        let scale = 1;
        let alpha = 1;
        if (s.progress < 0.38) {
          const p = s.progress / 0.38;
          liftY = -110 * (1 - p * p);
          scale = 1.35 - 0.35 * p;
        } else if (s.progress < 0.62) {
          liftY = 4;
          scale = 0.96;
        } else {
          const p = (s.progress - 0.62) / 0.38;
          liftY = -90 * p;
          scale = 1 + 0.15 * p;
          alpha = Math.max(0, 1 - p);
        }

        const size = 126 * scale;
        this.ctx.save();
        this.ctx.globalAlpha = alpha;
        this.ctx.translate(s.x, s.y + liftY - 26);
        this.ctx.rotate(-0.14);
        this.ctx.drawImage(s.img, -size * 0.5, -size * 0.5, size, size);
        this.ctx.restore();
      }
    }
  }

  private loop = (ts: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (ts - (this.lastTs || ts)) / 1000));
    this.lastTs = ts;
    this.step(dt);
    this.rafId = requestAnimationFrame(this.loop);
  };

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.resizeBound);
  }
}
