import {
  SectorFieldData,
  WORLD_HALF_X,
  WORLD_HALF_Y,
  computeDisplayVelocity,
  velocityToKmS,
} from './simulation';
import {
  GalaxyParticle,
  ProbeReading,
  Streamline,
  Stroke,
  ToolMode,
  ValidationResult,
  Vec2,
} from './types';

interface Star {
  u: number;
  v: number;
  r: number;
  alpha: number;
  twinklePhase: number;
  tint: string;
}

export interface RenderState {
  field: SectorFieldData;
  particles: GalaxyParticle[];
  strokes: Stroke[];
  activeStroke: Stroke | null;
  hubbleFactor: number; // 0 = peculiar revealed, 1 = Hubble expansion active
  time: number;
  tool: ToolMode;
  pointerWorld: Vec2 | null;
  probeReading: ProbeReading | null;
  validation: ValidationResult | null;
  validationFlash: number; // 0..1 countdown after validate click
  showMissedHints: boolean;
  isTitleScreen: boolean;
}

export class CosmographyRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private stars: Star[] = [];
  private width = 1280;
  private height = 720;
  private dpr = 1;

  // Viewport transform (world -> CSS px)
  private scale = 400;
  private offsetX = 640;
  private offsetY = 360;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Could not initialize 2D canvas context');
    this.ctx = ctx;
    this.initStars();
    this.resize();
  }

  private initStars(): void {
    // Deterministic subtle background starfield
    let s = 4242;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    const tints = ['#dbeafe', '#fef3c7', '#e0e7ff', '#ffffff', '#bae6fd'];
    this.stars = [];
    for (let i = 0; i < 165; i++) {
      this.stars.push({
        u: rand(),
        v: rand(),
        r: 0.55 + rand() * 1.35,
        alpha: 0.18 + rand() * 0.55,
        twinklePhase: rand() * Math.PI * 2,
        tint: tints[Math.floor(rand() * tints.length)],
      });
    }
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, Math.round(rect.width || window.innerWidth));
    this.height = Math.max(240, Math.round(rect.height || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);

    // Reserve safe margins for top HUD and bottom dock so the sector never clips
    const isShort = this.height < 460;
    const topMargin = isShort ? 56 : 74;
    const bottomMargin = isShort ? 66 : 86;
    const sideMargin = this.width < 520 ? 18 : 36;

    const availW = Math.max(200, this.width - sideMargin * 2);
    const availH = Math.max(160, this.height - topMargin - bottomMargin);

    const scaleX = availW / (WORLD_HALF_X * 2);
    const scaleY = availH / (WORLD_HALF_Y * 2);
    this.scale = Math.min(scaleX, scaleY);
    this.offsetX = this.width * 0.5;
    this.offsetY = topMargin + availH * 0.5;
  }

  worldToScreen(p: Vec2): Vec2 {
    return {
      x: this.offsetX + p.x * this.scale,
      y: this.offsetY + p.y * this.scale,
    };
  }

  screenToWorld(clientX: number, clientY: number): Vec2 {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - this.offsetX) / this.scale,
      y: (sy - this.offsetY) / this.scale,
    };
  }

  render(state: RenderState): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // 1. Deep cosmic obsidian/navy backdrop
    this.drawBackdrop(ctx, state);

    // 2. Distant stars + faint cosmography rings
    this.drawStarsAndGrid(ctx, state);

    // 3. Iconic golden-feather Laniakea & cyan Perseus-Pisces streamlines
    this.drawStreamlines(ctx, state);

    // 4. Animated galaxy particles riding the streamlines
    this.drawParticles(ctx, state);

    // 5. Gravity wells, Dipole Repeller voids, and Milky Way marker
    this.drawNodesAndMilkyWay(ctx, state);

    // 6. Missed watershed hints (if validation fell short)
    if (state.showMissedHints && state.validation && state.validation.missedPoints.length > 0) {
      this.drawMissedHints(ctx, state.validation.missedPoints, state.time);
    }

    // 7. Player-drawn watershed boundary strokes
    this.drawPlayerStrokes(ctx, state);

    // 8. Validation scan pulse
    if (state.validationFlash > 0.01) {
      this.drawValidationPulse(ctx, state);
    }

    // 9. Tool cursor / Velocity Probe readout
    if (!state.isTitleScreen) {
      this.drawToolOverlay(ctx, state);
    }

    ctx.restore();
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const grad = ctx.createRadialGradient(
      this.offsetX - this.scale * 0.25,
      this.offsetY,
      this.scale * 0.1,
      this.offsetX,
      this.offsetY,
      Math.max(this.width, this.height) * 0.85
    );
    grad.addColorStop(0, '#0c1224');
    grad.addColorStop(0.55, '#070a17');
    grad.addColorStop(1, '#04060d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle basin nebula glows around nodes (muted when Hubble flow dominates)
    const peculiarVis = Math.max(0.15, 1 - state.hubbleFactor * 0.85);
    for (const node of state.field.level.nodes) {
      const sp = this.worldToScreen(node);
      const rad = this.scale * (node.basin === 'void' ? 0.42 : 0.56);
      const ng = ctx.createRadialGradient(sp.x, sp.y, 4, sp.x, sp.y, rad);
      if (node.basin === 'laniakea') {
        ng.addColorStop(0, `rgba(255, 209, 102, ${0.14 * peculiarVis})`);
        ng.addColorStop(0.45, `rgba(244, 162, 97, ${0.055 * peculiarVis})`);
        ng.addColorStop(1, 'rgba(6, 8, 18, 0)');
      } else if (node.basin === 'perseus') {
        ng.addColorStop(0, `rgba(76, 201, 240, ${0.12 * peculiarVis})`);
        ng.addColorStop(0.45, `rgba(67, 97, 238, ${0.05 * peculiarVis})`);
        ng.addColorStop(1, 'rgba(6, 8, 18, 0)');
      } else {
        ng.addColorStop(0, `rgba(157, 78, 221, ${0.14 * peculiarVis})`);
        ng.addColorStop(0.5, `rgba(90, 24, 154, ${0.045 * peculiarVis})`);
        ng.addColorStop(1, 'rgba(6, 8, 18, 0)');
      }
      ctx.fillStyle = ng;
      ctx.fillRect(sp.x - rad, sp.y - rad, rad * 2, rad * 2);
    }
  }

  private drawStarsAndGrid(ctx: CanvasRenderingContext2D, state: RenderState): void {
    // Twinkling stars
    for (let i = 0; i < this.stars.length; i++) {
      const st = this.stars[i];
      const twinkle = 0.72 + 0.28 * Math.sin(state.time * 1.4 + st.twinklePhase);
      ctx.globalAlpha = st.alpha * twinkle;
      ctx.fillStyle = st.tint;
      ctx.beginPath();
      ctx.arc(st.u * this.width, st.v * this.height, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Subtle celestial coordinate rings centered on Milky Way
    const mw = this.worldToScreen(state.field.level.milkyWay);
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 185, 255, 0.055)';
    ctx.lineWidth = 1;
    const rings = [0.28, 0.56, 0.84, 1.12];
    for (const r of rings) {
      ctx.beginPath();
      ctx.arc(mw.x, mw.y, r * this.scale, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle sector bounding frame
    const tl = this.worldToScreen({ x: -WORLD_HALF_X, y: -WORLD_HALF_Y });
    const br = this.worldToScreen({ x: WORLD_HALF_X, y: WORLD_HALF_Y });
    ctx.strokeStyle = 'rgba(148, 185, 255, 0.08)';
    ctx.setLineDash([6, 8]);
    ctx.strokeRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);
    ctx.setLineDash([]);
    ctx.restore();
  }

  private drawStreamlines(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const peculiarAlpha = Math.max(0, 1 - state.hubbleFactor);
    const hubbleAlpha = Math.max(0, state.hubbleFactor);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'lighter';

    if (peculiarAlpha > 0.02) {
      this.renderStreamlineSet(
        ctx,
        state.field.peculiarStreamlines,
        peculiarAlpha,
        state.time,
        false
      );
    }

    if (hubbleAlpha > 0.02 && state.field.hubbleStreamlines.length > 0) {
      this.renderStreamlineSet(
        ctx,
        state.field.hubbleStreamlines,
        hubbleAlpha * 0.85,
        state.time,
        true
      );
    }

    ctx.restore();
  }

  private renderStreamlineSet(
    ctx: CanvasRenderingContext2D,
    streamlines: Streamline[],
    masterAlpha: number,
    time: number,
    isHubble: boolean
  ): void {
    for (let i = 0; i < streamlines.length; i++) {
      const sl = streamlines[i];
      const pts = sl.points;
      if (pts.length < 2) continue;

      const pulse = 0.82 + 0.18 * Math.sin(time * 1.8 + sl.phase);
      const baseAlpha = masterAlpha * sl.prominence * pulse;

      ctx.beginPath();
      const p0 = this.worldToScreen(pts[0]);
      ctx.moveTo(p0.x, p0.y);
      for (let k = 1; k < pts.length; k++) {
        const pk = this.worldToScreen(pts[k]);
        ctx.lineTo(pk.x, pk.y);
      }

      if (isHubble) {
        // Uniform pale silver-blue radial expansion rays
        ctx.strokeStyle = `rgba(148, 197, 255, ${0.14 * baseAlpha})`;
        ctx.lineWidth = 3.2;
        ctx.stroke();

        ctx.strokeStyle = `rgba(203, 226, 255, ${0.32 * baseAlpha})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      } else if (sl.basin === 'laniakea') {
        // Iconic luminous golden-amber Laniakea feather glow
        ctx.strokeStyle = `rgba(244, 162, 97, ${0.14 * baseAlpha})`;
        ctx.lineWidth = 4.6 * sl.prominence;
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 209, 102, ${0.42 * baseAlpha})`;
        ctx.lineWidth = 1.35 * (0.7 + sl.prominence * 0.45);
        ctx.stroke();
      } else {
        // Cool cyan-indigo Perseus-Pisces streams
        ctx.strokeStyle = `rgba(67, 97, 238, ${0.16 * baseAlpha})`;
        ctx.lineWidth = 4.2 * sl.prominence;
        ctx.stroke();

        ctx.strokeStyle = `rgba(76, 201, 240, ${0.38 * baseAlpha})`;
        ctx.lineWidth = 1.25 * (0.7 + sl.prominence * 0.4);
        ctx.stroke();
      }

      // Subtle directional chevron at ~65% along prominent streamlines so flow direction is unmistakable
      if (sl.prominence > 0.72 && pts.length > 10 && i % 2 === 0) {
        const idx = Math.floor(pts.length * 0.65);
        const a = this.worldToScreen(pts[idx - 1]);
        const b = this.worldToScreen(pts[idx]);
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        const sz = 4.5;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - Math.cos(ang - 0.5) * sz, b.y - Math.sin(ang - 0.5) * sz);
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - Math.cos(ang + 0.5) * sz, b.y - Math.sin(ang + 0.5) * sz);
        ctx.strokeStyle = isHubble
          ? `rgba(203, 226, 255, ${0.45 * baseAlpha})`
          : sl.basin === 'laniakea'
          ? `rgba(255, 228, 148, ${0.58 * baseAlpha})`
          : `rgba(122, 225, 255, ${0.52 * baseAlpha})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const isHubbleDominant = state.hubbleFactor > 0.55;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      const lifeRatio = p.age / p.maxAge;
      const fade =
        lifeRatio < 0.15
          ? lifeRatio / 0.15
          : lifeRatio > 0.8
          ? (1 - lifeRatio) / 0.2
          : 1;
      const alpha = Math.max(0, fade * p.brightness);
      if (alpha <= 0.02) continue;

      const sp = this.worldToScreen(p);
      const prev = this.worldToScreen({ x: p.prevX, y: p.prevY });

      // Stretch tail slightly along velocity direction for comet-like galaxy motion
      const tx = sp.x - (sp.x - prev.x) * 3.8;
      const ty = sp.y - (sp.y - prev.y) * 3.8;

      if (isHubbleDominant) {
        ctx.strokeStyle = `rgba(191, 219, 254, ${alpha * 0.55})`;
        ctx.fillStyle = `rgba(224, 242, 254, ${alpha * 0.85})`;
      } else if (p.basin === 'laniakea') {
        ctx.strokeStyle = `rgba(244, 162, 97, ${alpha * 0.65})`;
        ctx.fillStyle = `rgba(255, 232, 163, ${alpha * 0.95})`;
      } else {
        ctx.strokeStyle = `rgba(76, 201, 240, ${alpha * 0.6})`;
        ctx.fillStyle = `rgba(165, 243, 252, ${alpha * 0.92})`;
      }

      ctx.lineWidth = Math.max(1, p.size * 0.85);
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(sp.x, sp.y);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(sp.x, sp.y, p.size * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawNodesAndMilkyWay(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const level = state.field.level;
    const compact = this.width < 600;

    for (const node of level.nodes) {
      const sp = this.worldToScreen(node);
      const pulse = 1 + 0.09 * Math.sin(state.time * 2.2 + node.x * 4);

      if (node.basin === 'void') {
        // Dipole Repeller: violet dashed expanding void rings
        ctx.save();
        for (let r = 0; r < 3; r++) {
          const phase = (state.time * 0.45 + r / 3) % 1;
          const rad = 10 + phase * (node.radiusVis * 1.9);
          ctx.strokeStyle = `rgba(192, 132, 252, ${(1 - phase) * 0.65})`;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, rad, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(20, 10, 38, 0.85)';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      } else {
        const isGold = node.basin === 'laniakea';
        const coreColor = isGold ? '#FFF4CC' : '#E0F7FF';
        const midColor = isGold ? 'rgba(255, 209, 102, 0.55)' : 'rgba(76, 201, 240, 0.5)';
        const outerColor = isGold ? 'rgba(244, 162, 97, 0)' : 'rgba(67, 97, 238, 0)';

        const glowR = node.radiusVis * 1.65 * pulse;
        const g = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, glowR);
        g.addColorStop(0, coreColor);
        g.addColorStop(0.32, midColor);
        g.addColorStop(1, outerColor);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, glowR, 0, Math.PI * 2);
        ctx.fill();

        // Crisp center star dot
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, Math.max(2.6, node.radiusVis * 0.18), 0, Math.PI * 2);
        ctx.fill();
      }

      // Only label primary landmarks (radiusVis >= 18) to prevent clutter on small screens
      if (!state.isTitleScreen && node.radiusVis >= 18) {
        const accent =
          node.basin === 'laniakea'
            ? '#FFD166'
            : node.basin === 'perseus'
            ? '#4CC9F0'
            : '#C084FC';
        this.drawLabelPill(
          ctx,
          sp.x,
          sp.y + node.radiusVis + (compact ? 14 : 18),
          node.label,
          compact ? undefined : node.sublabel,
          accent
        );
      }
    }

    // Milky Way marker + live velocity vector arrow
    const mw = this.worldToScreen(level.milkyWay);
    const mwVel = computeDisplayVelocity(
      level,
      level.milkyWay.x,
      level.milkyWay.y,
      state.hubbleFactor
    );
    const mwSpeed = velocityToKmS(mwVel.x, mwVel.y);
    const mag = Math.hypot(mwVel.x, mwVel.y);

    if (mag > 1e-4 && !state.isTitleScreen) {
      const arrowLen = 28;
      const ax = mw.x + (mwVel.x / mag) * arrowLen;
      const ay = mw.y + (mwVel.y / mag) * arrowLen;
      const ang = Math.atan2(ay - mw.y, ax - mw.x);

      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mw.x, mw.y);
      ctx.lineTo(ax, ay);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - Math.cos(ang - 0.45) * 7, ay - Math.sin(ang - 0.45) * 7);
      ctx.lineTo(ax - Math.cos(ang + 0.45) * 7, ay - Math.sin(ang + 0.45) * 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Milky Way beacon ring
    const mwPulse = 1 + 0.14 * Math.sin(state.time * 3.1);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(mw.x, mw.y, 7.5 * mwPulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(mw.x, mw.y, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (!state.isTitleScreen) {
      const speedLabel =
        state.hubbleFactor > 0.5 ? 'Hubble Flow Active' : `~${mwSpeed} km/s`;
      this.drawLabelPill(
        ctx,
        mw.x,
        mw.y - 22,
        'Milky Way',
        compact ? undefined : speedLabel,
        '#FFFFFF'
      );
    }
  }

  private drawLabelPill(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    title: string,
    subtitle: string | undefined,
    accentColor: string
  ): void {
    ctx.save();
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    const titleW = ctx.measureText(title).width;
    let subW = 0;
    if (subtitle) {
      ctx.font = '400 10.5px "Chakra Petch", sans-serif';
      subW = ctx.measureText(subtitle).width;
    }

    const padX = 9;
    const boxW = Math.max(titleW, subW) + padX * 2;
    const boxH = subtitle ? 31 : 20;

    // Clamp inside viewport horizontally
    const clampedX = Math.max(boxW / 2 + 10, Math.min(this.width - boxW / 2 - 10, x));
    const bx = clampedX - boxW / 2;
    const by = y - boxH / 2;

    ctx.fillStyle = 'rgba(6, 9, 20, 0.82)';
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.92;
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 6);
    ctx.fill();
    ctx.globalAlpha = 0.45;
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accentColor;
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.fillText(title, clampedX, subtitle ? by + 10.5 : by + boxH * 0.5 + 0.5);

    if (subtitle) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.font = '400 10.5px "Chakra Petch", sans-serif';
      ctx.fillText(subtitle, clampedX, by + 22.5);
    }
    ctx.restore();
  }

  private drawMissedHints(
    ctx: CanvasRenderingContext2D,
    missedPoints: Vec2[],
    time: number
  ): void {
    const pulse = 0.45 + 0.45 * Math.sin(time * 4.2);
    ctx.save();
    for (let i = 0; i < missedPoints.length; i++) {
      const sp = this.worldToScreen(missedPoints[i]);
      ctx.fillStyle = `rgba(114, 239, 221, ${0.55 * pulse})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawPlayerStrokes(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const allStrokes = state.activeStroke
      ? [...state.strokes, state.activeStroke]
      : state.strokes;
    if (allStrokes.length === 0) return;

    const mask = state.validation?.matchedStrokeMask;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let sIdx = 0; sIdx < allStrokes.length; sIdx++) {
      const stroke = allStrokes[sIdx];
      const pts = stroke.points;
      if (pts.length < 2) continue;

      const strokeMask = mask && sIdx < mask.length ? mask[sIdx] : null;

      // Outer luminous aura
      ctx.beginPath();
      const p0 = this.worldToScreen(pts[0]);
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < pts.length; i++) {
        const pi = this.worldToScreen(pts[i]);
        ctx.lineTo(pi.x, pi.y);
      }
      ctx.strokeStyle = 'rgba(114, 239, 221, 0.24)';
      ctx.lineWidth = 10;
      ctx.stroke();

      // Segment-colored feedback when validated, or luminous gold-emerald during drawing
      if (strokeMask) {
        for (let i = 1; i < pts.length; i++) {
          const a = this.worldToScreen(pts[i - 1]);
          const b = this.worldToScreen(pts[i]);
          const ok = strokeMask[i] || strokeMask[i - 1];
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = ok ? '#4ADE80' : '#FB7185';
          ctx.lineWidth = 3.6;
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = '#72EFDD';
        ctx.lineWidth = 3.8;
        ctx.stroke();
      }

      // Crisp luminous dashed ridge core
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  private drawValidationPulse(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const progress = 1 - state.validationFlash;
    const sweepX = progress * this.width;
    const grad = ctx.createLinearGradient(sweepX - 80, 0, sweepX + 20, 0);
    const passed = state.validation?.passed;
    const rgb = passed ? '74, 222, 128' : '255, 209, 102';
    grad.addColorStop(0, `rgba(${rgb}, 0)`);
    grad.addColorStop(0.75, `rgba(${rgb}, ${0.28 * state.validationFlash})`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  private drawToolOverlay(ctx: CanvasRenderingContext2D, state: RenderState): void {
    if (state.tool === 'erase' && state.pointerWorld) {
      const sp = this.worldToScreen(state.pointerWorld);
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
      ctx.fillStyle = 'rgba(251, 113, 133, 0.12)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (state.tool === 'probe' && state.probeReading) {
      const pr = state.probeReading;
      const sp = this.worldToScreen(pr.worldPos);
      const mag = Math.hypot(pr.vx, pr.vy);

      ctx.save();
      // Reticle rings
      ctx.strokeStyle = '#72EFDD';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 13, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(sp.x - 19, sp.y);
      ctx.lineTo(sp.x - 9, sp.y);
      ctx.moveTo(sp.x + 9, sp.y);
      ctx.lineTo(sp.x + 19, sp.y);
      ctx.moveTo(sp.x, sp.y - 19);
      ctx.lineTo(sp.x, sp.y - 9);
      ctx.moveTo(sp.x, sp.y + 9);
      ctx.lineTo(sp.x, sp.y + 19);
      ctx.stroke();

      // Local velocity vector arrow
      if (mag > 1e-4) {
        const len = Math.min(54, Math.max(20, pr.speedKmS * 0.055));
        const ax = sp.x + (pr.vx / mag) * len;
        const ay = sp.y + (pr.vy / mag) * len;
        const ang = Math.atan2(ay - sp.y, ax - sp.x);
        const vecColor = pr.hubbleActive
          ? '#BAE6FD'
          : pr.basin === 'laniakea'
          ? '#FFD166'
          : '#4CC9F0';

        ctx.strokeStyle = vecColor;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(ax, ay);
        ctx.stroke();

        ctx.fillStyle = vecColor;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax - Math.cos(ang - 0.45) * 8, ay - Math.sin(ang - 0.45) * 8);
        ctx.lineTo(ax - Math.cos(ang + 0.45) * 8, ay - Math.sin(ang + 0.45) * 8);
        ctx.closePath();
        ctx.fill();
      }

      // Telemetry readout box
      const boxW = 164;
      const boxH = 54;
      const bx = Math.max(12, Math.min(this.width - boxW - 12, sp.x + 22));
      const by = Math.max(70, Math.min(this.height - boxH - 86, sp.y - boxH / 2));

      ctx.fillStyle = 'rgba(6, 10, 22, 0.92)';
      ctx.strokeStyle = 'rgba(114, 239, 221, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 14px "Chakra Petch", sans-serif';
      ctx.fillText(`${pr.speedKmS} km/s  •  ${pr.angleDeg}°`, bx + 10, by + 9);

      const basinText = pr.hubbleActive
        ? 'HUBBLE FLOW ACTIVE'
        : pr.basin === 'laniakea'
        ? 'LANIAKEA BASIN (GOLD)'
        : 'PERSEUS-PISCES (CYAN)';
      ctx.fillStyle = pr.hubbleActive
        ? '#BAE6FD'
        : pr.basin === 'laniakea'
        ? '#FFD166'
        : '#4CC9F0';
      ctx.font = '600 11px "Chakra Petch", sans-serif';
      ctx.fillText(basinText, bx + 10, by + 31);
      ctx.restore();
    }
  }
}
