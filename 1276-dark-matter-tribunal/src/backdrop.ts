interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  color: string;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export class CosmicBackdrop {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImage: HTMLImageElement;
  private bgLoaded = false;
  private width = 1280;
  private height = 720;
  private time = 0;
  private motes: DustMote[] = [];
  private bursts: BurstParticle[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D canvas context for backdrop');
    }
    this.ctx = ctx;

    this.bgImage = new Image();
    this.bgImage.onload = () => {
      this.bgLoaded = true;
    };
    this.bgImage.src = 'assets/backgrounds/courtroom_desk.png';

    this.initMotes();
    this.resize();
    window.addEventListener('resize', this.handleResize);
  }

  private handleResize = (): void => {
    this.resize();
  };

  private initMotes(): void {
    const colors = ['#7dd3fc', '#fbbf24', '#f472b6', '#93c5fd', '#e2e8f0'];
    this.motes = [];
    for (let i = 0; i < 42; i++) {
      this.motes.push({
        x: Math.random(),
        y: Math.random(),
        r: 1 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 0.008,
        vy: -0.004 - Math.random() * 0.008,
        alpha: 0.25 + Math.random() * 0.55,
        color: colors[i % colors.length],
      });
    }
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth || 1280;
    this.height = window.innerHeight || 720;
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  spawnBurst(color = '#fbbf24'): void {
    const cx = this.width * 0.5;
    const cy = this.height * 0.45;
    for (let i = 0; i < 36; i++) {
      const angle = (Math.PI * 2 * i) / 36 + (Math.random() - 0.5) * 0.2;
      const speed = 90 + Math.random() * 220;
      this.bursts.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.5,
        size: 2.5 + Math.random() * 3.5,
        color: i % 3 === 0 ? '#38bdf8' : i % 3 === 1 ? '#f43f8e' : color,
      });
    }
  }

  update(dt: number): void {
    const clamped = Math.min(Math.max(dt, 0), 0.1);
    this.time += clamped;

    for (const m of this.motes) {
      m.x = (m.x + m.vx * clamped + 1) % 1;
      m.y = (m.y + m.vy * clamped + 1) % 1;
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life += clamped;
      b.x += b.vx * clamped;
      b.y += b.vy * clamped;
      b.vx *= 0.96;
      b.vy *= 0.96;
      if (b.life >= b.maxLife) {
        this.bursts.splice(i, 1);
      }
    }
  }

  render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.fillStyle = '#070b18';
    ctx.fillRect(0, 0, w, h);

    if (this.bgLoaded && this.bgImage.naturalWidth > 0) {
      const imgAspect = this.bgImage.naturalWidth / this.bgImage.naturalHeight;
      const viewAspect = w / h;
      let drawW = w;
      let drawH = h;
      let offsetX = 0;
      let offsetY = 0;
      // Subtle slow breathing zoom
      const zoom = 1.03 + Math.sin(this.time * 0.22) * 0.015;
      if (viewAspect > imgAspect) {
        drawW = w * zoom;
        drawH = (w / imgAspect) * zoom;
      } else {
        drawH = h * zoom;
        drawW = h * imgAspect * zoom;
      }
      offsetX = (w - drawW) * 0.5;
      offsetY = (h - drawH) * 0.5;
      ctx.drawImage(this.bgImage, offsetX, offsetY, drawW, drawH);
    }

    // Subtle dark vignette for UI legibility
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, Math.min(w, h) * 0.15, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    grad.addColorStop(0, 'rgba(7, 11, 24, 0.16)');
    grad.addColorStop(1, 'rgba(4, 7, 18, 0.68)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle pulsing cosmic lensing rings
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 0.9);
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.06 + pulse * 0.05})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.34, Math.min(w, h) * (0.16 + pulse * 0.015), 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(244, 63, 142, ${0.05 + (1 - pulse) * 0.05})`;
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.34, Math.min(w, h) * (0.21 + (1 - pulse) * 0.012), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Floating stardust motes
    for (const m of this.motes) {
      const twinkle = 0.55 + 0.45 * Math.sin(this.time * 2.1 + m.x * 20);
      ctx.globalAlpha = m.alpha * twinkle;
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Celebration bursts
    for (const b of this.bursts) {
      const remain = 1 - b.life / b.maxLife;
      ctx.globalAlpha = remain;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.size * remain, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  destroy(): void {
    window.removeEventListener('resize', this.handleResize);
  }
}
