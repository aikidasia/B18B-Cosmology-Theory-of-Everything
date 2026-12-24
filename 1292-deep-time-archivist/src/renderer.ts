import {
  ERAS,
  MILESTONES,
  MIN_TIMELINE_EXP,
  MAX_TIMELINE_EXP,
  TUTORIAL_STEPS,
  getEraForExponent,
} from './data';
import type {
  BudgetAllocation,
  GameScreen,
  MilestoneSpec,
  SpriteKey,
} from './types';

interface Star {
  x: number;
  y: number;
  r: number;
  layer: number;
  phase: number;
  hue: string;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface RenderContextState {
  screen: GameScreen;
  cameraExp: number;
  zoom: number;
  time: number;
  placedIds: Set<string>;
  selectedMilestoneId: string | null;
  dragPointer: { x: number; y: number; active: boolean };
  hoverExp: number | null;
  tutorialStep: number;
  tutorialTransition: number;
  budget: BudgetAllocation;
}

export class CosmicRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private stars: Star[] = [];
  private particles: BurstParticle[] = [];
  private backdropImg: HTMLImageElement | null = null;
  private sprites: Partial<Record<SpriteKey, HTMLImageElement>> = {};

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;
    this.initStars();
    this.loadAssets();
    this.resize();
  }

  private initStars(): void {
    const hues = ['#fff6db', '#cfe8ff', '#e4d4ff', '#ffd5a8', '#a6f0ff'];
    this.stars = [];
    for (let i = 0; i < 190; i++) {
      const layer = i < 95 ? 0 : i < 155 ? 1 : 2;
      this.stars.push({
        x: Math.random(),
        y: Math.random(),
        r: layer === 0 ? 0.8 + Math.random() * 0.9 : layer === 1 ? 1.2 + Math.random() * 1.1 : 1.7 + Math.random() * 1.4,
        layer,
        phase: Math.random() * Math.PI * 2,
        hue: hues[i % hues.length],
      });
    }
  }

  private loadAssets(): void {
    const bg = new Image();
    bg.src = 'assets/backgrounds/cosmic_backdrop.png';
    bg.onload = () => {
      this.backdropImg = bg;
    };

    const keys: SpriteKey[] = [
      'earth_sun',
      'milkomeda',
      'red_dwarf',
      'white_dwarf',
      'black_hole',
      'dark_photons',
    ];
    for (const key of keys) {
      const img = new Image();
      img.src = `assets/sprites/${key}.png`;
      img.onload = () => {
        this.sprites[key] = img;
      };
    }
  }

  resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(320, window.innerHeight);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  getSize(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }

  getTimelineY(): number {
    // Keep timeline centered cleanly between top HUD and bottom dock
    if (this.height < 460) {
      return this.height * 0.45;
    }
    return this.height * 0.48;
  }

  getPixelsPerExponent(zoom: number): number {
    // At zoom 1.0, ~24 exponents visible across desktop width (or ~14 on portrait phone)
    const base = Math.max(22, this.width / 26);
    return base * zoom;
  }

  expToScreenX(exp: number, cameraExp: number, zoom: number): number {
    const pxPerExp = this.getPixelsPerExponent(zoom);
    return this.width * 0.5 + (exp - cameraExp) * pxPerExp;
  }

  screenXToExp(screenX: number, cameraExp: number, zoom: number): number {
    const pxPerExp = this.getPixelsPerExponent(zoom);
    return cameraExp + (screenX - this.width * 0.5) / pxPerExp;
  }

  spawnCelebration(exp: number, cameraExp: number, zoom: number, color: string): void {
    const cx = this.expToScreenX(exp, cameraExp, zoom);
    const cy = this.getTimelineY();
    for (let i = 0; i < 32; i++) {
      const angle = (Math.PI * 2 * i) / 32 + Math.random() * 0.25;
      const speed = 55 + Math.random() * 145;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.55,
        color,
        size: 2 + Math.random() * 3.5,
      });
    }
  }

  updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }
  }

  hitTestPlacedMilestone(
    x: number,
    y: number,
    state: RenderContextState,
  ): MilestoneSpec | null {
    const ty = this.getTimelineY();
    for (let i = 0; i < MILESTONES.length; i++) {
      const m = MILESTONES[i];
      if (!state.placedIds.has(m.id)) continue;
      const mx = this.expToScreenX(m.targetExp, state.cameraExp, state.zoom);
      const above = i % 2 === 0;
      const my = ty + (above ? -86 : 86);
      const dx = x - mx;
      const dy = y - my;
      if (dx * dx + dy * dy <= 38 * 38) {
        return m;
      }
    }
    return null;
  }

  render(state: RenderContextState): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const era = getEraForExponent(state.cameraExp);

    // 1. Era-graded deep cosmic sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, era.bgTop);
    skyGrad.addColorStop(0.55, era.bgBottom);
    skyGrad.addColorStop(1, '#070816');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Seamless tiled raster cosmic backdrop with gentle parallax
    if (this.backdropImg) {
      const aspect = this.backdropImg.width / this.backdropImg.height;
      const drawH = h;
      const drawW = drawH * aspect;
      const parallaxOffset = ((state.cameraExp * 28) % drawW + drawW) % drawW;
      ctx.save();
      // Dim backdrop progressively in Black Hole & Dark Eras for poetic mood
      const backdropAlpha =
        era.id === 'stelliferous'
          ? 0.48
          : era.id === 'degenerate'
            ? 0.36
            : era.id === 'blackhole'
              ? 0.24
              : 0.14;
      ctx.globalAlpha = backdropAlpha;
      for (let x = -parallaxOffset; x < w; x += drawW) {
        ctx.drawImage(this.backdropImg, x, 0, drawW, drawH);
      }
      ctx.restore();
    }

    // 3. Subtle Era Nebula Atmospheric Wash
    const nebGrad = ctx.createRadialGradient(
      w * 0.5,
      this.getTimelineY(),
      40,
      w * 0.5,
      this.getTimelineY(),
      Math.max(w, h) * 0.65,
    );
    nebGrad.addColorStop(0, era.nebulaTint);
    nebGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = nebGrad;
    ctx.fillRect(0, 0, w, h);

    // 4. Multi-layer parallax starfield (density/brightness subtly shifts with era)
    const starDensityFactor =
      era.id === 'stelliferous'
        ? 1.0
        : era.id === 'degenerate'
          ? 0.68
          : era.id === 'blackhole'
            ? 0.4
            : 0.22;

    for (let i = 0; i < this.stars.length; i++) {
      if (i / this.stars.length > starDensityFactor) continue;
      const s = this.stars[i];
      const speed = (s.layer + 1) * 14;
      const sx = (((s.x * w - state.cameraExp * speed) % w) + w) % w;
      const sy = s.y * h;
      const twinkle = 0.55 + 0.45 * Math.sin(state.time * (1.2 + s.layer * 0.5) + s.phase);
      ctx.globalAlpha = twinkle * (era.id === 'dark' ? 0.55 : 0.9);
      ctx.fillStyle = era.id === 'degenerate' ? '#ffd9a8' : era.id === 'dark' ? '#b8d8ff' : s.hue;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 5. Render scene mode
    if (state.screen === 'title') {
      this.renderTitleBackdropShowcase(state);
    } else if (state.screen === 'tutorial') {
      this.renderTimeline(state, 0.22);
      this.renderTutorialShowcase(state);
    } else {
      this.renderTimeline(state, 1.0);
      this.renderPlacedMilestones(state);
      this.renderDropPreview(state);
    }

    // 6. Celebration particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private renderTitleBackdropShowcase(state: RenderContextState): void {
    const ctx = this.ctx;
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const orbitR = Math.min(this.width, this.height) * 0.36;

    // Delicate golden astrolabe rings behind title card
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 206, 120, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(182, 148, 255, 0.14)';
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(cx, cy, orbitR * 1.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const orbitSprites: SpriteKey[] = ['earth_sun', 'milkomeda', 'red_dwarf', 'black_hole'];
    orbitSprites.forEach((key, idx) => {
      const img = this.sprites[key];
      if (!img) return;
      const angle = state.time * 0.14 + (idx * Math.PI) / 2;
      const sx = cx + Math.cos(angle) * orbitR * 1.28;
      const sy = cy + Math.sin(angle) * orbitR * 0.72;
      const sz = 78;
      ctx.globalAlpha = 0.72;
      ctx.drawImage(img, sx - sz / 2, sy - sz / 2, sz, sz);
    });
    ctx.restore();
  }

  private renderTutorialShowcase(state: RenderContextState): void {
    const ctx = this.ctx;
    const step = TUTORIAL_STEPS[Math.min(state.tutorialStep, TUTORIAL_STEPS.length - 1)];
    const cx = this.width * 0.5;
    const cy = Math.min(this.height * 0.29, this.height - 280);
    const radius = Math.min(this.width, this.height) * 0.17;

    // Concentric zoom tunnel rings
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const pulse = ((state.time * 0.35 + i * 0.25) % 1);
      const r = radius * (0.65 + pulse * 1.6);
      ctx.strokeStyle = `rgba(245, 206, 120, ${(1 - pulse) * 0.28})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Featured celestial sprite gently floating
    const img = this.sprites[step.focusSprite];
    if (img) {
      const bob = Math.sin(state.time * 1.8) * 6;
      const size = Math.min(186, Math.max(110, radius * 1.55));
      ctx.save();
      ctx.translate(cx, cy + bob);
      ctx.rotate(Math.sin(state.time * 0.5) * 0.05);
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
      ctx.restore();
    }

    // Exponent callout badge
    ctx.font = '700 14px SpaceMono, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5ce78';
    ctx.fillText(`SCALE: 10^${step.cameraExp.toFixed(1)} YEARS`, cx, cy + radius * 0.98 + 20);
    ctx.restore();
  }

  private renderTimeline(state: RenderContextState, alphaMultiplier: number): void {
    const ctx = this.ctx;
    const w = this.width;
    const ty = this.getTimelineY();
    const pxPerExp = this.getPixelsPerExponent(state.zoom);

    ctx.save();
    ctx.globalAlpha = alphaMultiplier;

    // 1. Era background bands along the timeline axis
    for (const era of ERAS) {
      const x1 = Math.max(-40, this.expToScreenX(era.startExp, state.cameraExp, state.zoom));
      const x2 = Math.min(w + 40, this.expToScreenX(era.endExp, state.cameraExp, state.zoom));
      if (x2 < 0 || x1 > w) continue;

      const unlocked = state.budget[era.id] >= era.minSensors;
      ctx.fillStyle = unlocked ? era.nebulaTint : 'rgba(18, 16, 36, 0.42)';
      ctx.fillRect(x1, ty - 28, Math.max(0, x2 - x1), 56);

      // Era name banner above the ribbon
      const labelX = Math.max(100, Math.min(w - 100, (x1 + x2) * 0.5));
      if (x2 - x1 > 90) {
        ctx.font = '700 13px SpaceMono, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = unlocked ? era.accentColor : 'rgba(185, 181, 214, 0.55)';
        const statusTag = unlocked ? era.shortName.toUpperCase() : `${era.shortName.toUpperCase()} (LOCKED)`;
        ctx.fillText(statusTag, labelX, ty - 38);
      }

      // Era Boundary Gate vertical beam
      if (era.startExp > 8) {
        const gx = this.expToScreenX(era.startExp, state.cameraExp, state.zoom);
        if (gx >= -10 && gx <= w + 10) {
          const gateGrad = ctx.createLinearGradient(gx, ty - 140, gx, ty + 140);
          gateGrad.addColorStop(0, 'rgba(255,255,255,0)');
          gateGrad.addColorStop(0.5, era.accentColor);
          gateGrad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.strokeStyle = gateGrad;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(gx, ty - 140);
          ctx.lineTo(gx, ty + 140);
          ctx.stroke();
        }
      }
    }

    // 2. Deep-Scan Resonance Hint Aura (if selected milestone's era has bonus sensors > minSensors)
    if (state.selectedMilestoneId) {
      const m = MILESTONES.find((item) => item.id === state.selectedMilestoneId);
      if (m) {
        const era = ERAS.find((e) => e.id === m.eraId)!;
        if (state.budget[m.eraId] > era.minSensors) {
          const rx = this.expToScreenX(m.targetExp, state.cameraExp, state.zoom);
          const rw = Math.max(38, m.tolerance * 2.2 * pxPerExp);
          const pulse = 0.22 + 0.14 * Math.sin(state.time * 3.2);
          ctx.fillStyle = `rgba(123, 227, 246, ${pulse})`;
          ctx.fillRect(rx - rw * 0.5, ty - 24, rw, 48);
          ctx.strokeStyle = 'rgba(123, 227, 246, 0.7)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(rx - rw * 0.5, ty - 24, rw, 48);
        }
      }
    }

    // 3. Main Glowing Horizontal Timeline Axis
    const axisGrad = ctx.createLinearGradient(0, ty, w, ty);
    axisGrad.addColorStop(0, 'rgba(245, 206, 120, 0.25)');
    axisGrad.addColorStop(0.5, 'rgba(245, 206, 120, 0.92)');
    axisGrad.addColorStop(1, 'rgba(182, 148, 255, 0.35)');
    ctx.strokeStyle = axisGrad;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, ty);
    ctx.lineTo(w, ty);
    ctx.stroke();

    // 4. Logarithmic 10^n Tick Marks
    const step = pxPerExp >= 52 ? 1 : pxPerExp >= 22 ? 2 : pxPerExp >= 12 ? 5 : 10;
    const minVisible = Math.max(
      Math.floor(MIN_TIMELINE_EXP),
      Math.floor(this.screenXToExp(-40, state.cameraExp, state.zoom)),
    );
    const maxVisible = Math.min(
      Math.ceil(MAX_TIMELINE_EXP),
      Math.ceil(this.screenXToExp(w + 40, state.cameraExp, state.zoom)),
    );

    ctx.textAlign = 'center';
    for (let n = minVisible; n <= maxVisible; n++) {
      const tx = this.expToScreenX(n, state.cameraExp, state.zoom);
      const isMajor = n % step === 0 || n === 9 || n === 10 || n === 13 || n === 14 || n === 40 || n === 100;
      const tickH = isMajor ? 14 : 6;
      ctx.strokeStyle = isMajor ? 'rgba(245, 206, 120, 0.85)' : 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = isMajor ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(tx, ty - tickH);
      ctx.lineTo(tx, ty + tickH);
      ctx.stroke();

      if (isMajor) {
        ctx.font = '700 12px SpaceMono, monospace';
        ctx.fillStyle = '#f4f1ff';
        ctx.fillText(`10^${n}`, tx, ty + 30);
      }
    }

    // 5. Center Archivist Hairline Indicator
    ctx.strokeStyle = 'rgba(245, 206, 120, 0.35)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(w * 0.5, ty - 115);
    ctx.lineTo(w * 0.5, ty + 115);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  private renderPlacedMilestones(state: RenderContextState): void {
    const ctx = this.ctx;
    const ty = this.getTimelineY();

    for (let i = 0; i < MILESTONES.length; i++) {
      const m = MILESTONES[i];
      if (!state.placedIds.has(m.id)) continue;

      const mx = this.expToScreenX(m.targetExp, state.cameraExp, state.zoom);
      if (mx < -120 || mx > this.width + 120) continue;

      const above = i % 2 === 0;
      const offsetY = this.height < 460 ? (above ? -62 : 62) : above ? -86 : 86;
      const my = ty + offsetY;
      const era = ERAS.find((e) => e.id === m.eraId)!;

      // Connecting stem
      ctx.strokeStyle = era.accentColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx, ty);
      ctx.lineTo(mx, my + (above ? 28 : -28));
      ctx.stroke();

      // Glowing node dot on timeline
      ctx.fillStyle = era.accentColor;
      ctx.beginPath();
      ctx.arc(mx, ty, 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Celestial Emblem Halo
      const spriteSize = this.height < 460 ? 48 : 60;
      ctx.save();
      ctx.fillStyle = 'rgba(12, 15, 36, 0.85)';
      ctx.strokeStyle = era.accentColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(mx, my, spriteSize * 0.54, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const img = this.sprites[m.sprite];
      if (img) {
        ctx.drawImage(img, mx - spriteSize / 2, my - spriteSize / 2, spriteSize, spriteSize);
      }

      // Label pill
      ctx.font = '700 12px Spectral, Georgia, serif';
      const labelText = m.title;
      const textW = Math.min(180, ctx.measureText(labelText).width + 18);
      const pillY = above ? my - spriteSize * 0.54 - 24 : my + spriteSize * 0.54 + 6;
      ctx.fillStyle = 'rgba(11, 14, 34, 0.9)';
      ctx.strokeStyle = 'rgba(245, 206, 120, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(mx - textW / 2, pillY, textW, 20, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fffaf0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText, mx, pillY + 10.5, textW - 10);
      ctx.restore();
    }
  }

  private renderDropPreview(state: RenderContextState): void {
    if (!state.selectedMilestoneId) return;
    const m = MILESTONES.find((item) => item.id === state.selectedMilestoneId);
    if (!m) return;

    const ctx = this.ctx;
    const ty = this.getTimelineY();
    const targetExp = state.hoverExp ?? state.cameraExp;
    const px = state.dragPointer.active
      ? state.dragPointer.x
      : this.expToScreenX(targetExp, state.cameraExp, state.zoom);
    const py = state.dragPointer.active ? state.dragPointer.y : ty;
    const snappedExp = this.screenXToExp(px, state.cameraExp, state.zoom);

    ctx.save();
    // Vertical guide beam onto the timeline
    ctx.strokeStyle = 'rgba(245, 206, 120, 0.78)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, ty);
    ctx.stroke();
    ctx.setLineDash([]);

    // Reticle ring on timeline
    const pulse = 10 + Math.sin(state.time * 6) * 3;
    ctx.strokeStyle = '#f5ce78';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(px, ty, pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Floating preview sprite
    const img = this.sprites[m.sprite];
    if (img && state.dragPointer.active) {
      ctx.globalAlpha = 0.92;
      ctx.drawImage(img, px - 34, py - 34, 68, 68);
      ctx.globalAlpha = 1;
    }

    // Live 10^n exponent readout badge
    const badgeText = `Drop at 10^${snappedExp.toFixed(1)} yrs`;
    ctx.font = '700 12px SpaceMono, monospace';
    const bw = ctx.measureText(badgeText).width + 20;
    const bx = Math.max(12, Math.min(this.width - bw - 12, px - bw / 2));
    const by = ty - 66;
    ctx.fillStyle = 'rgba(18, 22, 52, 0.95)';
    ctx.strokeStyle = '#f5ce78';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, 26, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f5ce78';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, bx + bw / 2, by + 13);
    ctx.restore();
  }
}
