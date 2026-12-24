import { MYSTERIES } from './data';
import type { GameStateData, MysteryId } from './types';

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

export interface NodeScreenPos {
  id: MysteryId;
  x: number;
  y: number;
  radius: number;
}

export class ObservatoryBoardCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImage: HTMLImageElement;
  private bgLoaded = false;
  private stars: Star[] = [];
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private time = 0;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private nodePositions: NodeScreenPos[] = [];
  private hoveredNode: MysteryId | null = null;
  private displayProgress: Record<MysteryId, number> = {
    dark_matter: 0,
    dark_energy: 0,
    hubble_tension: 0,
    quantum_gravity: 0,
    consciousness: 0,
  };

  private onMysteryClick: (id: MysteryId) => void;
  private getSafeBounds: () => { top: number; bottom: number };

  constructor(
    canvas: HTMLCanvasElement,
    onMysteryClick: (id: MysteryId) => void,
    getSafeBounds: () => { top: number; bottom: number }
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
    this.onMysteryClick = onMysteryClick;
    this.getSafeBounds = getSafeBounds;

    this.bgImage = new Image();
    this.bgImage.onload = () => {
      this.bgLoaded = true;
    };
    this.bgImage.src = 'assets/backgrounds/observatory_board.png';

    for (let i = 0; i < 65; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.7 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.4,
      });
    }

    this.resize();
    this.bindPointerEvents();
  }

  resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  private bindPointerEvents(): void {
    const pickNode = (clientX: number, clientY: number): MysteryId | null => {
      for (const n of this.nodePositions) {
        const dx = clientX - n.x;
        const dy = clientY - n.y;
        if (dx * dx + dy * dy <= (n.radius + 14) * (n.radius + 14)) {
          return n.id;
        }
      }
      return null;
    };

    this.canvas.addEventListener('pointermove', (e) => {
      const hit = pickNode(e.clientX, e.clientY);
      this.hoveredNode = hit;
      this.canvas.style.cursor = hit ? 'pointer' : 'default';
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      const hit = pickNode(e.clientX, e.clientY);
      if (hit) {
        this.onMysteryClick(hit);
      }
    });
  }

  triggerCelebration(mysteryId: MysteryId, color: string): void {
    const pos = this.nodePositions.find((n) => n.id === mysteryId);
    const cx = pos ? pos.x : this.width / 2;
    const cy = pos ? pos.y : this.height * 0.4;

    this.shockwaves.push({
      x: cx,
      y: cy,
      radius: 16,
      maxRadius: Math.min(this.width, this.height) * 0.34,
      color,
      alpha: 0.95,
    });
    this.shockwaves.push({
      x: cx,
      y: cy,
      radius: 8,
      maxRadius: Math.min(this.width, this.height) * 0.22,
      color: '#fbbf24',
      alpha: 0.9,
    });

    for (let i = 0; i < 48; i++) {
      const angle = (Math.PI * 2 * i) / 48 + (Math.random() - 0.5) * 0.25;
      const speed = 70 + Math.random() * 190;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.7,
        color: i % 3 === 0 ? '#fbbf24' : color,
        size: 2.2 + Math.random() * 3.5,
      });
    }
  }

  triggerCyclePulse(): void {
    const bounds = this.getSafeBounds();
    const cy = (bounds.top + bounds.bottom) / 2;
    this.shockwaves.push({
      x: this.width / 2,
      y: cy,
      radius: 20,
      maxRadius: Math.min(this.width, bounds.bottom - bounds.top) * 0.55,
      color: '#38bdf8',
      alpha: 0.55,
    });
  }

  update(dt: number, state: GameStateData): void {
    this.time += dt;

    // Smoothly animate displayed mystery percentages
    for (const m of MYSTERIES) {
      const target = state.progress[m.id];
      const cur = this.displayProgress[m.id];
      this.displayProgress[m.id] = cur + (target - cur) * Math.min(1, dt * 6);
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.28, dt);
      p.vy *= Math.pow(0.28, dt);
    }

    // Update shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.radius += (s.maxRadius - s.radius) * Math.min(1, dt * 3.8);
      s.alpha -= dt * 0.9;
      if (s.alpha <= 0.02) {
        this.shockwaves.splice(i, 1);
      }
    }
  }

  render(state: GameStateData): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.clearRect(0, 0, w, h);

    // 1. Background image (cover)
    if (this.bgLoaded) {
      const imgRatio = this.bgImage.width / this.bgImage.height;
      const viewRatio = w / h;
      let drawW = w;
      let drawH = h;
      let ox = 0;
      let oy = 0;
      if (viewRatio > imgRatio) {
        drawH = w / imgRatio;
        oy = (h - drawH) / 2;
      } else {
        drawW = h * imgRatio;
        ox = (w - drawW) / 2;
      }
      ctx.drawImage(this.bgImage, ox, oy, drawW, drawH);
      // Subtle dark vignette for crisp contrast
      ctx.fillStyle = 'rgba(6, 12, 24, 0.34)';
      ctx.fillRect(0, 0, w, h);
    } else {
      const grad = ctx.createRadialGradient(w / 2, h * 0.4, 20, w / 2, h * 0.5, Math.max(w, h) * 0.7);
      grad.addColorStop(0, '#132544');
      grad.addColorStop(1, '#060c18');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // 2. Twinkling starfield
    for (const s of this.stars) {
      const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(this.time * s.speed + s.phase));
      ctx.fillStyle = `rgba(226, 240, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Compute safe center ring between Top HUD and Bottom Command Deck
    const bounds = this.getSafeBounds();
    const availH = Math.max(120, bounds.bottom - bounds.top);
    const cx = w / 2;
    const cy = bounds.top + availH / 2;
    const isTight = availH < 170 || w < 520;
    const ringRx = Math.min(w * 0.36, availH * (w > h ? 0.85 : 0.44), 310);
    const ringRy = Math.min(availH * 0.34, ringRx * 0.78, 138);
    const nodeRadius = isTight ? 24 : Math.max(28, Math.min(38, availH * 0.14));

    // Rotating subtle astrolabe rings
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.16)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(0, 0, ringRx * 1.05, ringRy * 1.05, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.ellipse(0, 0, ringRx * 0.72, ringRy * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    if (state.screen === 'title') {
      this.nodePositions = [];
      return;
    }

    // Compute 5 mystery node positions
    const useHorizontalRow = availH < 175 && w > 520;
    if (useHorizontalRow) {
      const span = Math.min(w - 110, 680);
      const startX = cx - span / 2;
      const stepX = span / (MYSTERIES.length - 1);
      this.nodePositions = MYSTERIES.map((m, i) => ({
        id: m.id,
        x: startX + i * stepX,
        y: cy - 6 + (i % 2 === 0 ? -8 : 8),
        radius: Math.max(20, Math.min(24, availH * 0.24)),
      }));
    } else {
      this.nodePositions = MYSTERIES.map((m) => ({
        id: m.id,
        x: cx + Math.cos(m.angleRad) * ringRx,
        y: cy + Math.sin(m.angleRad) * ringRy,
        radius: nodeRadius,
      }));
    }

    const posMap = new Map<MysteryId, NodeScreenPos>();
    for (const np of this.nodePositions) posMap.set(np.id, np);

    // 4. Draw Discovery Synergy Web links between mysteries
    for (const m of MYSTERIES) {
      const fromPos = posMap.get(m.id)!;
      const fromProg = state.progress[m.id];
      const active = fromProg >= 50;
      const superActive = fromProg >= 100;

      for (const syn of m.synergies) {
        const toPos = posMap.get(syn.target);
        if (!toPos) continue;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(fromPos.x, fromPos.y);
        ctx.lineTo(toPos.x, toPos.y);

        if (active) {
          ctx.strokeStyle = superActive ? '#fbbf24' : m.color;
          ctx.lineWidth = superActive ? 2.6 : 1.8;
          ctx.globalAlpha = superActive ? 0.85 : 0.6;
          ctx.shadowColor = m.color;
          ctx.shadowBlur = 10;
          ctx.stroke();

          // Traveling energy pulse dot along active synergy link
          const t = (this.time * (superActive ? 0.55 : 0.35) + m.angleRad) % 1;
          const px = fromPos.x + (toPos.x - fromPos.x) * t;
          const py = fromPos.y + (toPos.y - fromPos.y) * t;
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 0.95;
          ctx.beginPath();
          ctx.arc(px, py, superActive ? 3.5 : 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 6]);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 5. Center Observatory Core Indicator
    const totalSolved = MYSTERIES.filter((m) => state.progress[m.id] >= 100).length;
    ctx.save();
    const corePulse = 0.85 + 0.15 * Math.sin(this.time * 2.2);
    const coreGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34 * corePulse);
    coreGrad.addColorStop(0, totalSolved >= 5 ? 'rgba(251, 191, 36, 0.55)' : 'rgba(56, 189, 248, 0.32)');
    coreGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 34 * corePulse, 0, Math.PI * 2);
    ctx.fill();

    if (!isTight) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SYNERGY WEB', cx, cy - 6);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '700 12px "Space Mono", monospace';
      ctx.fillText(`${totalSolved}/5 SOLVED`, cx, cy + 9);
    }
    ctx.restore();

    // 6. Draw the 5 Glowing Mystery Progress Nodes
    for (const m of MYSTERIES) {
      const np = posMap.get(m.id)!;
      const pct = Math.round(this.displayProgress[m.id]);
      const frac = Math.max(0, Math.min(1, this.displayProgress[m.id] / 100));
      const isHovered = this.hoveredNode === m.id;
      const isSolved = state.progress[m.id] >= 100;

      ctx.save();
      // Outer aura when solved or hovered
      if (isSolved || isHovered) {
        const auraR = np.radius + (isSolved ? 12 + 3 * Math.sin(this.time * 4) : 9);
        const aura = ctx.createRadialGradient(np.x, np.y, np.radius * 0.5, np.x, np.y, auraR);
        aura.addColorStop(0, isSolved ? 'rgba(251, 191, 36, 0.45)' : 'rgba(56, 189, 248, 0.35)');
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(np.x, np.y, auraR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dark backing disc
      ctx.fillStyle = 'rgba(9, 17, 34, 0.92)';
      ctx.beginPath();
      ctx.arc(np.x, np.y, np.radius, 0, Math.PI * 2);
      ctx.fill();

      // Track ring
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(np.x, np.y, np.radius - 3, 0, Math.PI * 2);
      ctx.stroke();

      // Glowing progress arc
      if (frac > 0.005) {
        ctx.strokeStyle = isSolved ? '#fbbf24' : m.color;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.shadowColor = isSolved ? '#fbbf24' : m.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(np.x, np.y, np.radius - 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Percentage text inside circle
      ctx.fillStyle = isSolved ? '#fde68a' : '#ffffff';
      ctx.font = `700 ${isTight ? 12 : 14}px "Space Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isSolved ? '100%' : `${pct}%`, np.x, np.y);

      // Label plate beneath node
      const labelY = np.y + np.radius + (isTight ? 12 : 15);
      ctx.font = `700 ${isTight ? 11 : 12.5}px "Chakra Petch", sans-serif`;
      const labelText = m.shortName;
      const textW = ctx.measureText(labelText).width;
      const padX = 7;
      const boxH = isTight ? 18 : 20;

      ctx.fillStyle = 'rgba(8, 15, 30, 0.88)';
      ctx.strokeStyle = isSolved ? 'rgba(251, 191, 36, 0.7)' : 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      this.roundRect(ctx, np.x - textW / 2 - padX, labelY - boxH / 2, textW + padX * 2, boxH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isSolved ? '#fde68a' : '#f1f5f9';
      ctx.fillText(labelText, np.x, labelY + 0.5);
      ctx.restore();
    }

    // 7. Shockwaves & Celebration Fireworks
    for (const s of this.shockwaves) {
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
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
    r: number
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
