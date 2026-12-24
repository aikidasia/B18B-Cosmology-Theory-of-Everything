interface Star {
  x: number;
  y: number;
  r: number;
  baseAlpha: number;
  phase: number;
  speed: number;
  color: string;
}

interface RedDotBeacon {
  x: number;
  y: number;
  r: number;
  phase: number;
  label: string;
}

export class DeepFieldBackground {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private bgImg: HTMLImageElement;
  private bgLoaded = false;
  private stars: Star[] = [];
  private beacons: RedDotBeacon[] = [];
  private width = 1280;
  private height = 720;
  private time = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.bgImg = new Image();
    this.bgImg.onload = () => {
      this.bgLoaded = true;
    };
    this.bgImg.src = 'assets/bg_deep_field.png';

    this.initField();
    this.resize();
  }

  private initField(): void {
    const palette = ['#E2E8F0', '#BAE6FD', '#FDE68A', '#FECDD3', '#93C5FD'];
    this.stars = [];
    for (let i = 0; i < 85; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.7 + Math.random() * 1.4,
        baseAlpha: 0.25 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.4,
        color: palette[i % palette.length],
      });
    }

    this.beacons = [
      { x: 0.11, y: 0.22, r: 3.2, phase: 0.0, label: 'z=11.6' },
      { x: 0.86, y: 0.22, r: 3.5, phase: 1.4, label: 'z=10.6' },
      { x: 0.11, y: 0.78, r: 3.0, phase: 2.7, label: 'z=12.3' },
      { x: 0.85, y: 0.78, r: 3.6, phase: 4.1, label: 'z=14.3' },
      { x: 0.50, y: 0.09, r: 2.8, phase: 5.2, label: 'z=8.7' },
    ];
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, window.innerWidth);
    this.height = Math.max(1, window.innerHeight);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  public update(dt: number): void {
    this.time += dt;
  }

  public render(showReticles: boolean): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const w = this.width;
    const h = this.height;

    ctx.fillStyle = '#070B14';
    ctx.fillRect(0, 0, w, h);

    // Draw generated JWST deep-field raster backdrop with subtle slow drift
    if (this.bgLoaded && this.bgImg.naturalWidth > 0) {
      const imgRatio = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
      const viewRatio = w / h;
      let drawW = w * 1.04;
      let drawH = h * 1.04;
      if (viewRatio > imgRatio) {
        drawH = drawW / imgRatio;
      } else {
        drawW = drawH * imgRatio;
      }
      const driftX = Math.sin(this.time * 0.08) * 10;
      const driftY = Math.cos(this.time * 0.06) * 6;
      const dx = (w - drawW) / 2 + driftX;
      const dy = (h - drawH) / 2 + driftY;

      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.drawImage(this.bgImg, dx, dy, drawW, drawH);
      ctx.restore();
    }

    // Subtle radial vignette for crisp UI readability
    const vig = ctx.createRadialGradient(
      w * 0.5,
      h * 0.5,
      Math.min(w, h) * 0.25,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.78,
    );
    vig.addColorStop(0, 'rgba(7, 11, 20, 0.22)');
    vig.addColorStop(1, 'rgba(7, 11, 20, 0.78)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Subtle astronomical coordinate grid
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.045)';
    ctx.lineWidth = 1;
    const step = 96;
    ctx.beginPath();
    for (let x = (w % step) / 2; x < w; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = (h % step) / 2; y < h; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Twinkling stars
    for (const s of this.stars) {
      const alpha =
        s.baseAlpha * (0.55 + 0.45 * Math.sin(this.time * s.speed + s.phase));
      ctx.fillStyle = s.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Glowing "Little Red Dot" beacons with delicate reticles on title screen
    for (const b of this.beacons) {
      const bx = b.x * w + Math.sin(this.time * 0.15 + b.phase) * 4;
      const by = b.y * h + Math.cos(this.time * 0.12 + b.phase) * 3;
      const pulse = 0.75 + 0.25 * Math.sin(this.time * 2.2 + b.phase);

      const glow = ctx.createRadialGradient(bx, by, 0.5, bx, by, b.r * 5.5);
      glow.addColorStop(0, `rgba(251, 113, 133, ${0.9 * pulse})`);
      glow.addColorStop(0.35, `rgba(244, 63, 94, ${0.42 * pulse})`);
      glow.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(bx, by, b.r * 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFE4E6';
      ctx.beginPath();
      ctx.arc(bx, by, b.r * 0.55, 0, Math.PI * 2);
      ctx.fill();

      if (showReticles && w >= 640) {
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
        ctx.lineWidth = 1;
        const box = 16;
        ctx.beginPath();
        ctx.moveTo(bx - box, by - box + 5);
        ctx.lineTo(bx - box, by - box);
        ctx.lineTo(bx - box + 5, by - box);
        ctx.moveTo(bx + box - 5, by - box);
        ctx.lineTo(bx + box, by - box);
        ctx.lineTo(bx + box, by - box + 5);
        ctx.moveTo(bx - box, by + box - 5);
        ctx.lineTo(bx - box, by + box);
        ctx.lineTo(bx - box + 5, by + box);
        ctx.moveTo(bx + box - 5, by + box);
        ctx.lineTo(bx + box, by + box);
        ctx.lineTo(bx + box, by + box - 5);
        ctx.stroke();

        ctx.fillStyle = 'rgba(34, 211, 238, 0.65)';
        ctx.font = '10px "Space Mono", monospace';
        ctx.fillText(b.label, bx + box + 5, by + 3);
      }
    }
  }
}
