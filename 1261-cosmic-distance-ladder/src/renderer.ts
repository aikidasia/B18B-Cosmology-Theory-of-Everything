import { MAX_LOG_LY, MIN_LOG_LY, RUNGS, formatLogLy, getRungById } from './data';
import {
  CalibrationRecord,
  CosmicTarget,
  ErrorCascadeWave,
  GameScreen,
  Particle,
  RungId,
} from './types';

interface StarDot {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  alpha: number;
}

export interface LadderRenderState {
  screen: GameScreen;
  time: number;
  sliderLogLy: number;
  selectedRung: RungId;
  unlockedRung: RungId;
  activeTarget: CosmicTarget | null;
  calibratedRecords: CalibrationRecord[];
  bridgedPairs: Set<string>;
  errorWaves: ErrorCascadeWave[];
  particles: Particle[];
  cascadeUncertainty: number;
  pulseFeedback: { type: 'none' | 'success' | 'error'; timer: number; rung: RungId };
}

export interface RungAnchorPoint {
  rungId: RungId;
  x: number;
  y: number;
  width: number;
  height: number;
}

export class LadderRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private stars: StarDot[] = [];
  private bgImage: HTMLImageElement | null = null;
  private sprites: Record<string, HTMLImageElement> = {};
  public rungPoints: RungAnchorPoint[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;
    this.initStars();
    this.resize();
  }

  private initStars(): void {
    this.stars = [];
    for (let i = 0; i < 110; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.7 + Math.random() * 1.7,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 2.2,
        alpha: 0.25 + Math.random() * 0.65,
      });
    }
  }

  public async loadAssets(): Promise<void> {
    const loadImg = (src: string): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    const [bg, planet, star, cluster, cepheid, supernova, quasar] = await Promise.all([
      loadImg('assets/backgrounds/cosmos_bg.png'),
      loadImg('assets/sprites/icon_planet.png'),
      loadImg('assets/sprites/icon_star.png'),
      loadImg('assets/sprites/icon_cluster.png'),
      loadImg('assets/sprites/icon_cepheid.png'),
      loadImg('assets/sprites/icon_supernova.png'),
      loadImg('assets/sprites/icon_quasar.png'),
    ]);

    this.bgImage = bg;
    if (planet) this.sprites['icon_planet'] = planet;
    if (star) this.sprites['icon_star'] = star;
    if (cluster) this.sprites['icon_cluster'] = cluster;
    if (cepheid) this.sprites['icon_cepheid'] = cepheid;
    if (supernova) this.sprites['icon_supernova'] = supernova;
    if (quasar) this.sprites['icon_quasar'] = quasar;
  }

  public resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    this.width = Math.max(320, Math.round(rect?.width || window.innerWidth));
    this.height = Math.max(320, Math.round(rect?.height || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public getRungPosition(rungId: RungId): { x: number; y: number } {
    const pt = this.rungPoints.find((p) => p.rungId === rungId);
    return pt ? { x: pt.x, y: pt.y } : { x: this.width * 0.5, y: this.height * 0.5 };
  }

  public hitTestRung(clientX: number, clientY: number): RungId | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    for (const pt of this.rungPoints) {
      if (
        x >= pt.x - pt.width * 0.5 &&
        x <= pt.x + pt.width * 0.5 &&
        y >= pt.y - pt.height * 0.5 &&
        y <= pt.y + pt.height * 0.5
      ) {
        return pt.rungId;
      }
    }
    return null;
  }

  private computeLadderGeometry(screen: GameScreen): void {
    const isPortrait = this.height > this.width * 1.05;
    const isCompact = this.width < 820;

    // Reserve safe area for HUD: top bar (~64px), bottom slider dock (~152px), left dossier card on desktop
    let areaLeft: number;
    let areaRight: number;
    let areaTop: number;
    let areaBottom: number;

    if (screen === 'title') {
      areaLeft = this.width * 0.08;
      areaRight = this.width * 0.92;
      areaTop = this.height * 0.14;
      areaBottom = this.height * 0.86;
    } else if (isPortrait) {
      // Portrait mobile: compact dossier sits under top bar, ladder in middle, slider dock at bottom
      areaLeft = 20;
      areaRight = this.width - 20;
      areaTop = Math.max(198, this.height * 0.25);
      areaBottom = this.height - 178;
    } else if (isCompact) {
      // Landscape phone or narrow editor pane
      areaLeft = Math.min(285, this.width * 0.36);
      areaRight = this.width - 20;
      areaTop = 66;
      areaBottom = this.height - 134;
    } else {
      // Desktop widescreen
      areaLeft = Math.min(370, this.width * 0.31);
      areaRight = this.width - 36;
      areaTop = 82;
      areaBottom = this.height - 160;
    }

    const usableW = Math.max(180, areaRight - areaLeft);
    const usableH = Math.max(150, areaBottom - areaTop);

    const rungW = isPortrait
      ? Math.min(usableW * 0.58, 220)
      : Math.min(usableW * 0.34, 240);
    const rungH = isPortrait
      ? Math.max(32, Math.min(48, usableH / 7.2))
      : Math.max(38, Math.min(54, usableH / 7.0));

    this.rungPoints = RUNGS.map((rung, idx) => {
      const t = idx / (RUNGS.length - 1); // 0 = Rung 1 (bottom-left), 1 = Rung 6 (top-right)
      const x = isPortrait
        ? areaLeft + rungW * 0.5 + t * Math.max(10, usableW - rungW)
        : areaLeft + rungW * 0.52 + t * Math.max(20, usableW - rungW * 1.04);
      const y = areaBottom - rungH * 0.55 - t * Math.max(20, usableH - rungH * 1.1);
      return {
        rungId: rung.id,
        x,
        y,
        width: rungW,
        height: rungH,
      };
    });
  }

  public render(state: LadderRenderState): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    this.computeLadderGeometry(state.screen);

    // 1. Deep space backdrop
    ctx.fillStyle = '#060a17';
    ctx.fillRect(0, 0, w, h);

    if (this.bgImage) {
      const imgAspect = this.bgImage.width / this.bgImage.height;
      const viewAspect = w / h;
      let drawW = w;
      let drawH = h;
      let drawX = 0;
      let drawY = 0;
      if (viewAspect > imgAspect) {
        drawH = w / imgAspect;
        drawY = (h - drawH) * 0.5;
      } else {
        drawW = h * imgAspect;
        drawX = (w - drawW) * 0.5;
      }
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.drawImage(this.bgImage, drawX, drawY, drawW, drawH);
      ctx.restore();
    }

    // Subtle radial vignette for crisp contrast
    const vig = ctx.createRadialGradient(w * 0.58, h * 0.45, Math.min(w, h) * 0.12, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
    vig.addColorStop(0, 'rgba(14, 24, 52, 0.12)');
    vig.addColorStop(1, 'rgba(4, 7, 18, 0.72)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // 2. Twinkling starfield
    for (const s of this.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(state.time * s.speed + s.phase);
      ctx.fillStyle = `rgba(215, 235, 255, ${(s.alpha * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Draw interlocking calibration conduits between consecutive rungs
    this.drawInterlockingConduits(state);

    // 4. Draw Error Cascade shockwaves rippling upward!
    this.drawErrorCascadeWaves(state);

    // 5. Draw the 6 Luminous Ascending Rungs
    this.drawRungs(state);

    // 6. Draw Live Slider Beacon along the ladder (during gameplay)
    if (state.screen === 'playing' && state.activeTarget) {
      this.drawSliderBeacon(state);
    }

    // 7. Draw celebratory particles
    this.drawParticles(state.particles);
  }

  private drawInterlockingConduits(state: LadderRenderState): void {
    const ctx = this.ctx;

    for (let i = 0; i < this.rungPoints.length - 1; i++) {
      const a = this.rungPoints[i];
      const b = this.rungPoints[i + 1];
      const rungA = getRungById(a.rungId);
      const rungB = getRungById(b.rungId);

      const pairKey = `${a.rungId}-${b.rungId}`;
      const isBridged = state.bridgedPairs.has(pairKey);
      const isUnlocked = state.unlockedRung >= b.rungId || state.screen === 'title';

      ctx.save();

      // Curved ascending energy rail connecting rung i to rung i+1
      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5;

      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      grad.addColorStop(0, rungA.color);
      grad.addColorStop(1, rungB.color);

      if (isBridged) {
        // Golden/luminous calibrated bridge
        ctx.strokeStyle = grad;
        ctx.lineWidth = 4.5;
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        // Flowing calibration photons along the bridge
        const flow = (state.time * 0.65 + i * 0.27) % 1;
        const px = a.x + (b.x - a.x) * flow;
        const py = a.y + (b.y - a.y) * flow;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fill();

        // Small Anchor lock diamond at midpoint
        ctx.shadowBlur = 8;
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(midX, midY - 7);
        ctx.lineTo(midX + 7, midY);
        ctx.lineTo(midX, midY + 7);
        ctx.lineTo(midX - 7, midY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Dashed uncalibrated conduit
        ctx.strokeStyle = isUnlocked ? 'rgba(148, 197, 255, 0.35)' : 'rgba(100, 116, 139, 0.22)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  private drawErrorCascadeWaves(state: LadderRenderState): void {
    const ctx = this.ctx;
    for (const wave of state.errorWaves) {
      const startIdx = Math.max(0, wave.fromRung - 1);
      const startPt = this.rungPoints[startIdx];
      const topPt = this.rungPoints[this.rungPoints.length - 1];
      if (!startPt || !topPt) continue;

      const fade = Math.max(0, 1 - wave.progress);
      ctx.save();

      // Ripple crimson/amber shockwave rings expanding from miscalibrated rung upward
      for (let i = startIdx; i < this.rungPoints.length; i++) {
        const pt = this.rungPoints[i];
        const delay = (i - startIdx) * 0.12;
        const localP = Math.max(0, Math.min(1, (wave.progress - delay) / 0.65));
        if (localP <= 0 || localP >= 1) continue;

        const radius = 18 + localP * (54 + (i - startIdx) * 14);
        ctx.strokeStyle = `rgba(244, 63, 94, ${((1 - localP) * 0.85).toFixed(3)})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Jagged error cascade bolt shooting upward to the top of the ladder
      ctx.strokeStyle = `rgba(251, 113, 133, ${(fade * 0.9).toFixed(3)})`;
      ctx.lineWidth = 3;
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(startPt.x, startPt.y);
      for (let i = startIdx + 1; i < this.rungPoints.length; i++) {
        const prev = this.rungPoints[i - 1];
        const curr = this.rungPoints[i];
        const jitterX = Math.sin(state.time * 42 + i * 3) * 8 * fade;
        const jitterY = Math.cos(state.time * 36 + i * 2) * 5 * fade;
        ctx.lineTo((prev.x + curr.x) * 0.5 + jitterX, (prev.y + curr.y) * 0.5 + jitterY);
        ctx.lineTo(curr.x, curr.y);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawRungs(state: LadderRenderState): void {
    const ctx = this.ctx;
    const isNarrow = this.width < 640;

    for (const pt of this.rungPoints) {
      const rung = getRungById(pt.rungId);
      const isSelected = state.screen === 'playing' && state.selectedRung === rung.id;
      const isTargetBridge =
        state.screen === 'playing' &&
        state.activeTarget?.isAnchor &&
        (state.activeTarget.validRung === rung.id || state.activeTarget.bridgeRung === rung.id) &&
        isSelected;
      const calibratedOnRung = state.calibratedRecords.filter((r) => r.rungId === rung.id);
      const isCalibrated = calibratedOnRung.length > 0;
      const isUnlocked = state.screen === 'title' || rung.id <= state.unlockedRung || isSelected;

      const x0 = pt.x - pt.width * 0.5;
      const y0 = pt.y - pt.height * 0.5;
      const radius = 12;

      ctx.save();

      // Feedback glow if this rung just succeeded or errored
      let borderColor = isSelected
        ? rung.color
        : isCalibrated
          ? rung.color
          : isUnlocked
            ? 'rgba(148, 163, 184, 0.45)'
            : 'rgba(71, 85, 105, 0.35)';

      if (state.pulseFeedback.timer > 0 && state.pulseFeedback.rung === rung.id) {
        if (state.pulseFeedback.type === 'error') {
          borderColor = '#f43f5e';
        } else if (state.pulseFeedback.type === 'success') {
          borderColor = '#fef08a';
        }
      }

      // Luminous halo for selected or calibrated rungs
      if (isSelected || isCalibrated || state.screen === 'title') {
        ctx.shadowColor = isTargetBridge ? '#fbbf24' : rung.color;
        ctx.shadowBlur = isSelected ? 22 : 10;
      }

      // Card body
      ctx.fillStyle = isSelected
        ? 'rgba(15, 28, 56, 0.94)'
        : isCalibrated
          ? 'rgba(12, 22, 44, 0.88)'
          : 'rgba(10, 16, 32, 0.78)';
      this.roundRect(ctx, x0, y0, pt.width, pt.height, radius);
      ctx.fill();

      ctx.lineWidth = isSelected ? 2.6 : 1.5;
      ctx.strokeStyle = borderColor;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Left color accent bar
      ctx.fillStyle = rung.color;
      this.roundRect(ctx, x0 + 4, y0 + 5, 4, pt.height - 10, 2);
      ctx.fill();

      // Rung icon sprite
      const iconKey = rung.iconPath.split('/').pop()?.replace('.png', '') || '';
      const sprite = this.sprites[iconKey];
      const iconSize = Math.min(pt.height - 8, isNarrow ? 30 : 38);
      if (sprite) {
        ctx.save();
        ctx.globalAlpha = isUnlocked ? 1 : 0.45;
        ctx.drawImage(sprite, x0 + 13, pt.y - iconSize * 0.5, iconSize, iconSize);
        ctx.restore();
      }

      // Text labels inside rung plate
      const textX = x0 + 18 + iconSize;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      ctx.fillStyle = isSelected ? '#ffffff' : isUnlocked ? '#e2e8f0' : '#94a3b8';
      ctx.font = `700 ${isNarrow ? 11.5 : 13}px "Chakra Petch", sans-serif`;
      ctx.fillText(
        `${rung.id}. ${rung.shortName}`,
        textX,
        pt.y - (isNarrow ? 6 : 8)
      );

      ctx.fillStyle = rung.color;
      ctx.font = `600 ${isNarrow ? 9.5 : 10.5}px "Space Mono", monospace`;
      ctx.fillText(rung.scaleLabel, textX, pt.y + (isNarrow ? 8 : 9));

      // Calibrated check pips on right edge
      if (calibratedOnRung.length > 0) {
        const pipX = x0 + pt.width - 14;
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.arc(pipX, pt.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#04121a';
        ctx.font = '700 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✓', pipX, pt.y + 0.5);
      }

      // Micro-physics visualization on the right side of the selected rung (desktop)
      if (isSelected && !isNarrow) {
        this.drawRungMicroVisual(rung.id, x0 + pt.width + 14, pt.y, rung.color, state.time);
      }

      ctx.restore();
    }
  }

  private drawRungMicroVisual(
    rungId: RungId,
    cx: number,
    cy: number,
    color: string,
    time: number
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.8;

    if (rungId === 1) {
      // Expanding radar ping arcs
      for (let i = 0; i < 3; i++) {
        const p = (time * 0.9 + i * 0.33) % 1;
        ctx.globalAlpha = (1 - p) * 0.85;
        ctx.beginPath();
        ctx.arc(cx, cy, 4 + p * 22, -0.7, 0.7);
        ctx.stroke();
      }
    } else if (rungId === 2) {
      // Parallax triangle with oscillating Earth orbit
      const ex = cx + Math.sin(time * 2.4) * 10;
      ctx.beginPath();
      ctx.moveTo(ex, cy + 12);
      ctx.lineTo(cx + 12, cy - 12);
      ctx.lineTo(cx + 12 - (ex - cx) * 0.25, cy - 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ex, cy + 12, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (rungId === 3) {
      // Main sequence diagonal star dots
      for (let i = 0; i < 5; i++) {
        const t = i / 4;
        ctx.beginPath();
        ctx.arc(cx + t * 22, cy - 10 + t * 20, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (rungId === 4) {
      // Pulsating Cepheid light curve
      const pulse = 5 + Math.sin(time * 4) * 3.5;
      ctx.beginPath();
      ctx.arc(cx + 10, cy, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 10, cy, pulse * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (rungId === 5) {
      // Supernova starburst rays
      const s = 8 + Math.sin(time * 5) * 3;
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4 + time * 0.4;
        ctx.beginPath();
        ctx.moveTo(cx + 10, cy);
        ctx.lineTo(cx + 10 + Math.cos(ang) * s, cy + Math.sin(ang) * s);
        ctx.stroke();
      }
    } else if (rungId === 6) {
      // Stretching redshifted light wave
      ctx.beginPath();
      for (let x = 0; x <= 28; x += 2) {
        const freq = 0.7 - (x / 28) * 0.42;
        const y = Math.sin(x * freq - time * 5) * 6;
        if (x === 0) ctx.moveTo(cx + x, cy + y);
        else ctx.lineTo(cx + x, cy + y);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawSliderBeacon(state: LadderRenderState): void {
    const ctx = this.ctx;
    const norm = Math.max(
      0,
      Math.min(1, (state.sliderLogLy - MIN_LOG_LY) / (MAX_LOG_LY - MIN_LOG_LY))
    );

    // Interpolate beacon position smoothly along the ladder spine
    const segFloat = norm * (this.rungPoints.length - 1);
    const idx = Math.min(this.rungPoints.length - 2, Math.floor(segFloat));
    const frac = segFloat - idx;
    const a = this.rungPoints[idx];
    const b = this.rungPoints[idx + 1];
    if (!a || !b) return;

    const bx = a.x + (b.x - a.x) * frac;
    const by = a.y + (b.y - a.y) * frac;
    const rung = getRungById(state.selectedRung);

    ctx.save();
    // Pulsing crosshair reticle showing exact slider position on the ladder
    const pulse = 1 + Math.sin(state.time * 6) * 0.14;
    ctx.strokeStyle = '#ffffff';
    ctx.shadowColor = rung.color;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bx, by, 10 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = rung.color;
    ctx.beginPath();
    ctx.arc(bx, by, 4, 0, Math.PI * 2);
    ctx.fill();

    // Small crisp distance pill floating above beacon
    const distLabel = formatLogLy(state.sliderLogLy);
    ctx.shadowBlur = 0;
    ctx.font = '700 11px "Space Mono", monospace';
    const textW = ctx.measureText(distLabel).width;
    const pillW = textW + 14;
    const pillH = 20;
    const pillX = bx - pillW * 0.5;
    const pillY = by - 32;

    ctx.fillStyle = 'rgba(7, 12, 28, 0.92)';
    this.roundRect(ctx, pillX, pillY, pillW, pillH, 6);
    ctx.fill();
    ctx.strokeStyle = rung.color;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(distLabel, bx, pillY + pillH * 0.5 + 0.5);

    ctx.restore();
  }

  private drawParticles(particles: Particle[]): void {
    const ctx = this.ctx;
    ctx.save();
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
}
