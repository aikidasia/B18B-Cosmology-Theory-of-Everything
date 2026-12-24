import { TdeSimulation } from '../sim/tdeSimulation';

interface BgStar {
  x: number; // 0..1
  y: number; // 0..1
  r: number;
  phase: number;
  tint: string;
}

export class ObservatoryRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImage: HTMLImageElement;
  private bgReady = false;
  private stars: BgStar[] = [];

  public width = 1280;
  public height = 720;
  public centerX = 640;
  public centerY = 360;
  public pixelsPerUnit = 110;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;

    this.bgImage = new Image();
    this.bgImage.onload = () => {
      this.bgReady = true;
    };
    this.bgImage.src = 'assets/bg_deep_space.png';

    // Generate crisp deterministic background starfield
    const tints = ['#ffffff', '#ffe7b3', '#b8f2ff', '#d8b4fe'];
    for (let i = 0; i < 110; i++) {
      const s1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
      const s3 = Math.sin(i * 419.2 + 71.1) * 43758.5453;
      this.stars.push({
        x: s1 - Math.floor(s1),
        y: s2 - Math.floor(s2),
        r: 0.6 + (s3 - Math.floor(s3)) * 1.4,
        phase: (i * 0.73) % (Math.PI * 2),
        tint: tints[i % tints.length],
      });
    }

    this.resize();
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, rect.width || window.innerWidth);
    this.height = Math.max(320, rect.height || window.innerHeight);

    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Position the black hole cleanly in the unobstructed orbital viewport zone
    const isShortLandscape = this.height <= 480 && this.width >= 600;
    const isNarrow = this.width <= 880 && !isShortLandscape;

    if (isNarrow) {
      // Portrait / narrow editor: top half above bottom drawer
      this.centerX = this.width * 0.5;
      this.centerY = (this.height - 290) * 0.52 + 36;
      this.pixelsPerUnit = Math.min(this.width * 0.17, (this.height - 300) * 0.24);
    } else if (isShortLandscape) {
      // Phone landscape: centered between compact left & right panels
      this.centerX = this.width * 0.5;
      this.centerY = this.height * 0.52;
      this.pixelsPerUnit = Math.min((this.width - 520) * 0.22, this.height * 0.21);
    } else {
      // Desktop: shift slightly left & slightly up to stay clear of right telemetry panel & bottom-left console
      this.centerX = this.width * 0.455;
      this.centerY = this.height * 0.45;
      this.pixelsPerUnit = Math.min(this.width * 0.115, this.height * 0.185);
    }
    this.pixelsPerUnit = Math.max(48, Math.min(138, this.pixelsPerUnit));
  }

  public worldToScreen(wx: number, wy: number): { x: number; y: number } {
    return {
      x: this.centerX + wx * this.pixelsPerUnit,
      y: this.centerY + wy * this.pixelsPerUnit,
    };
  }

  public screenToWorldDist(sx: number, sy: number): number {
    const dx = sx - this.centerX;
    const dy = sy - this.centerY;
    return Math.hypot(dx, dy) / this.pixelsPerUnit;
  }

  public render(sim: TdeSimulation, isTitleScreen: boolean): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // 1. Deep-space backdrop
    ctx.fillStyle = '#050711';
    ctx.fillRect(0, 0, w, h);

    if (this.bgReady) {
      const imgAspect = this.bgImage.width / Math.max(1, this.bgImage.height);
      const viewAspect = w / Math.max(1, h);
      let drawW = w;
      let drawH = h;
      let dx = 0;
      let dy = 0;
      if (viewAspect > imgAspect) {
        drawH = w / imgAspect;
        dy = (h - drawH) * 0.5;
      } else {
        drawW = h * imgAspect;
        dx = (w - drawW) * 0.5;
      }
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.drawImage(this.bgImage, dx, dy, drawW, drawH);
      ctx.restore();
    }

    // 2. Twinkling background starfield
    for (const s of this.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(sim.visualTime * 1.4 + s.phase);
      ctx.globalAlpha = twinkle * 0.7;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Subtle observatory polar reticle
    this.drawReticle(ctx, sim);

    // 4. Relativistic UV/X-ray flare backdrop glow (when flaring)
    if (sim.flareIntensity > 0.02) {
      this.drawXrayFlareHalo(ctx, sim);
    }

    // 5. Tidal Radius (Rt) & Event Horizon (Rs) guide rings
    this.drawBoundaryRings(ctx, sim, isTitleScreen);

    // 6. Parabolic orbit guide & drag handle (before disruption or during slingshot)
    if (sim.phase === 'ready' || sim.phase === 'approaching' || sim.phase === 'slingshot') {
      this.drawParabolicOrbitGuide(ctx, sim, isTitleScreen);
    }

    // 7. Golden-ribbon-spiral debris stream & swirling accretion disk
    if (sim.debris.length > 0) {
      this.drawDebrisRibbonAndDisk(ctx, sim);
    }

    // 8. Black hole core (dormant lensing ring -> revealed shadow + glowing photon ring)
    this.drawBlackHoleCore(ctx, sim);

    // 9. Intact approaching / slingshotting star
    if (sim.starVisible) {
      this.drawApproachingStar(ctx, sim);
    }
  }

  private drawReticle(ctx: CanvasRenderingContext2D, sim: TdeSimulation): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 175, 224, 0.08)';
    ctx.lineWidth = 1;

    const maxR = Math.max(this.width, this.height) * 0.55;
    for (let ring = 1; ring <= 4; ring++) {
      ctx.beginPath();
      ctx.arc(this.centerX, this.centerY, ring * this.pixelsPerUnit * 1.0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Crosshairs
    ctx.beginPath();
    ctx.moveTo(this.centerX - maxR, this.centerY);
    ctx.lineTo(this.centerX + maxR, this.centerY);
    ctx.moveTo(this.centerX, this.centerY - maxR);
    ctx.lineTo(this.centerX, this.centerY + maxR);
    ctx.stroke();

    // Subtle slow-rotating degree ticks
    const tickR = this.pixelsPerUnit * 2.25;
    ctx.strokeStyle = 'rgba(56, 242, 255, 0.14)';
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 + sim.visualTime * 0.015;
      const len = i % 3 === 0 ? 8 : 4;
      ctx.beginPath();
      ctx.moveTo(this.centerX + Math.cos(a) * tickR, this.centerY + Math.sin(a) * tickR);
      ctx.lineTo(this.centerX + Math.cos(a) * (tickR + len), this.centerY + Math.sin(a) * (tickR + len));
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawXrayFlareHalo(ctx: CanvasRenderingContext2D, sim: TdeSimulation): void {
    const intensity = sim.flareIntensity;
    const pulse = 0.92 + 0.08 * Math.sin(sim.visualTime * 6.2);
    const rOuter = this.pixelsPerUnit * (2.6 + intensity * 1.9) * pulse;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Ultraviolet violet outer bloom
    const uvGrad = ctx.createRadialGradient(
      this.centerX,
      this.centerY,
      this.rsPx(sim) * 0.9,
      this.centerX,
      this.centerY,
      rOuter
    );
    uvGrad.addColorStop(0, `rgba(190, 250, 255, ${0.42 * intensity})`);
    uvGrad.addColorStop(0.22, `rgba(56, 242, 255, ${0.32 * intensity})`);
    uvGrad.addColorStop(0.52, `rgba(168, 85, 247, ${0.18 * intensity})`);
    uvGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');

    ctx.fillStyle = uvGrad;
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, rOuter, 0, Math.PI * 2);
    ctx.fill();

    // Crisp vector X-ray diffraction spikes (dramatic observatory telescope flare!)
    const spikeLen = this.pixelsPerUnit * (1.8 + intensity * 2.4) * pulse;
    const angles = [0.22, Math.PI * 0.5 + 0.22];
    for (const a of angles) {
      const grad = ctx.createLinearGradient(
        this.centerX - Math.cos(a) * spikeLen,
        this.centerY - Math.sin(a) * spikeLen,
        this.centerX + Math.cos(a) * spikeLen,
        this.centerY + Math.sin(a) * spikeLen
      );
      grad.addColorStop(0, 'rgba(56, 242, 255, 0)');
      grad.addColorStop(0.5, `rgba(140, 248, 255, ${0.55 * intensity})`);
      grad.addColorStop(1, 'rgba(56, 242, 255, 0)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = 2 + intensity * 2.2;
      ctx.beginPath();
      ctx.moveTo(this.centerX - Math.cos(a) * spikeLen, this.centerY - Math.sin(a) * spikeLen);
      ctx.lineTo(this.centerX + Math.cos(a) * spikeLen, this.centerY + Math.sin(a) * spikeLen);
      ctx.stroke();
    }

    // Self-intersection shock flash burst
    if (sim.shockFlash > 0.02) {
      const flashR = this.pixelsPerUnit * (1.1 + (1 - sim.shockFlash) * 1.4);
      const flashGrad = ctx.createRadialGradient(
        this.centerX,
        this.centerY,
        0,
        this.centerX,
        this.centerY,
        flashR
      );
      flashGrad.addColorStop(0, `rgba(255, 255, 255, ${sim.shockFlash * 0.75})`);
      flashGrad.addColorStop(0.4, `rgba(56, 242, 255, ${sim.shockFlash * 0.45})`);
      flashGrad.addColorStop(1, 'rgba(56, 242, 255, 0)');
      ctx.fillStyle = flashGrad;
      ctx.beginPath();
      ctx.arc(this.centerX, this.centerY, flashR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private rsPx(sim: TdeSimulation): number {
    return Math.max(10, sim.rs * this.pixelsPerUnit);
  }

  private rtPx(sim: TdeSimulation): number {
    return Math.max(20, sim.rt * this.pixelsPerUnit);
  }

  private drawBoundaryRings(
    ctx: CanvasRenderingContext2D,
    sim: TdeSimulation,
    isTitleScreen: boolean
  ): void {
    const rtRadius = this.rtPx(sim);
    const rsRadius = this.rsPx(sim);

    ctx.save();

    // Subtle golden fill inside Tidal Radius zone
    const zoneGrad = ctx.createRadialGradient(
      this.centerX,
      this.centerY,
      rsRadius,
      this.centerX,
      this.centerY,
      rtRadius
    );
    zoneGrad.addColorStop(0, 'rgba(246, 193, 92, 0.03)');
    zoneGrad.addColorStop(1, 'rgba(246, 193, 92, 0.08)');
    ctx.fillStyle = zoneGrad;
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, rtRadius, 0, Math.PI * 2);
    ctx.fill();

    // Dashed Gold Tidal Radius Ring (Rt)
    ctx.strokeStyle = 'rgba(246, 193, 92, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -sim.visualTime * 10;
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, rtRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Event Horizon Warning Ring (Rs)
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, rsRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Clean Vector Labels (hidden on title screen so title card stays uncluttered)
    if (!isTitleScreen) {
      ctx.font = '700 12px "Space Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe194';
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 4;
      ctx.fillText('TIDAL RADIUS (Rt)', this.centerX, this.centerY - rtRadius - 8);

      if (rsRadius >= 22) {
        ctx.font = '400 11px "Space Mono", monospace';
        ctx.fillStyle = '#fda4af';
        ctx.fillText('EVENT HORIZON', this.centerX, this.centerY + rsRadius + 14);
      }
    }

    ctx.restore();
  }

  private drawParabolicOrbitGuide(
    ctx: CanvasRenderingContext2D,
    sim: TdeSimulation,
    isTitleScreen: boolean
  ): void {
    const outcome = sim.getPredictedOutcome();
    const orbitColor =
      outcome === 'tear'
        ? 'rgba(56, 242, 255, 0.78)'
        : outcome === 'swallow'
          ? 'rgba(251, 113, 133, 0.8)'
          : 'rgba(246, 193, 92, 0.58)';

    ctx.save();
    ctx.strokeStyle = orbitColor;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();

    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const nu = -2.35 + (i / steps) * 4.7;
      const wp = sim.getParabolaPoint(nu);
      const sp = this.worldToScreen(wp.x, wp.y);
      if (i === 0) ctx.moveTo(sp.x, sp.y);
      else ctx.lineTo(sp.x, sp.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Pericenter marker (Rp) so player sees exact closest approach point
    const periWorld = sim.getParabolaPoint(0);
    const periScreen = this.worldToScreen(periWorld.x, periWorld.y);

    ctx.strokeStyle = orbitColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(periScreen.x, periScreen.y, 7, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = orbitColor;
    ctx.beginPath();
    ctx.arc(periScreen.x, periScreen.y, 3, 0, Math.PI * 2);
    ctx.fill();

    if (!isTitleScreen && sim.phase === 'ready') {
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.fillStyle = orbitColor;
      ctx.textAlign = 'left';
      ctx.fillText('Rp', periScreen.x + 11, periScreen.y + 4);
    }

    ctx.restore();
  }

  private drawDebrisRibbonAndDisk(ctx: CanvasRenderingContext2D, sim: TdeSimulation): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1. Draw glowing golden ribbon spline connecting unbound stream particles
    const unboundPts: { x: number; y: number }[] = [];
    const returningPts: { x: number; y: number }[] = [];

    for (const p of sim.debris) {
      const sp = this.worldToScreen(p.x, p.y);
      if (!p.bound) {
        unboundPts.push(sp);
      } else if (!p.inDisk) {
        returningPts.push(sp);
      }
    }

    if (unboundPts.length > 2) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Wide outer amber glow
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      unboundPts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();

      // Crisp luminous golden ribbon core
      ctx.strokeStyle = 'rgba(255, 224, 140, 0.72)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      unboundPts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
    }

    if (returningPts.length > 2) {
      ctx.strokeStyle = 'rgba(246, 193, 92, 0.26)';
      ctx.lineWidth = 12;
      ctx.beginPath();
      returningPts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 232, 165, 0.78)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      returningPts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
    }

    // 2. Swirling spiral accretion disk rings when flaring
    if (sim.flareIntensity > 0.03) {
      const rsR = this.rsPx(sim);
      const diskOuter = Math.max(rsR * 2.5, this.rtPx(sim) * 0.92);
      const spiralArms = 3;
      for (let arm = 0; arm < spiralArms; arm++) {
        const baseA = (arm / spiralArms) * Math.PI * 2 + sim.visualTime * 1.9;
        ctx.strokeStyle =
          arm === 0
            ? `rgba(56, 242, 255, ${0.42 * sim.flareIntensity})`
            : `rgba(246, 193, 92, ${0.38 * sim.flareIntensity})`;
        ctx.lineWidth = 3 + sim.flareIntensity * 3;
        ctx.beginPath();
        for (let s = 0; s <= 28; s++) {
          const frac = s / 28;
          const r = rsR * 1.25 + frac * (diskOuter - rsR * 1.25);
          const a = baseA - frac * 2.8;
          const x = this.centerX + Math.cos(a) * r;
          const y = this.centerY + Math.sin(a) * r;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    // 3. Individual glowing debris & accretion sparks
    for (const p of sim.debris) {
      const sp = this.worldToScreen(p.x, p.y);
      if (p.inDisk) {
        // Blend between warm gold and electric cyan based on flare heat
        const isCyan = p.heat > 0.55 && p.id % 3 === 0;
        ctx.fillStyle = isCyan
          ? `rgba(110, 247, 255, ${p.alpha})`
          : `rgba(255, 214, 118, ${p.alpha})`;
      } else if (p.bound) {
        ctx.fillStyle = `rgba(255, 226, 148, ${p.alpha})`;
      } else {
        ctx.fillStyle = `rgba(245, 166, 62, ${p.alpha * 0.9})`;
      }
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawBlackHoleCore(ctx: CanvasRenderingContext2D, sim: TdeSimulation): void {
    const rsR = this.rsPx(sim);
    const revealed = sim.bhRevealed;

    ctx.save();

    // Subtle dormant gravitational lensing shimmer ring (always hints something unseen is here)
    const shimmer = 0.5 + 0.5 * Math.sin(sim.visualTime * 2.2);
    const lensR = rsR * 1.32;
    ctx.strokeStyle =
      revealed > 0.2
        ? `rgba(130, 246, 255, ${0.45 + revealed * 0.5})`
        : `rgba(180, 210, 255, ${0.18 + shimmer * 0.14})`;
    ctx.lineWidth = revealed > 0.2 ? 2.5 : 1.4;
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, lensR, 0, Math.PI * 2);
    ctx.stroke();

    // Dark event horizon silhouette
    ctx.fillStyle = '#020308';
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, rsR, 0, Math.PI * 2);
    ctx.fill();

    // Glowing golden/cyan photon ring once flare reveals the black hole
    if (revealed > 0.05) {
      ctx.strokeStyle = `rgba(255, 232, 165, ${revealed * 0.9})`;
      ctx.lineWidth = 2.2;
      ctx.shadowColor = '#38f2ff';
      ctx.shadowBlur = 14 * revealed;
      ctx.beginPath();
      ctx.arc(this.centerX, this.centerY, rsR * 1.04, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    } else {
      // Dormant "?" mystery indicator in the dark center
      ctx.font = '700 13px "Space Mono", monospace';
      ctx.fillStyle = 'rgba(180, 200, 235, 0.55)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', this.centerX, this.centerY);
    }

    ctx.restore();
  }

  private drawApproachingStar(ctx: CanvasRenderingContext2D, sim: TdeSimulation): void {
    const sp = this.worldToScreen(sim.starX, sim.starY);
    const star = sim.star;

    ctx.save();

    // Glowing motion trail
    if (sim.starTrail.length > 2) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = star.colorGlow;
      ctx.lineCap = 'round';
      for (let i = 1; i < sim.starTrail.length; i++) {
        const p0 = this.worldToScreen(sim.starTrail[i - 1].x, sim.starTrail[i - 1].y);
        const p1 = this.worldToScreen(sim.starTrail[i].x, sim.starTrail[i].y);
        const frac = i / sim.starTrail.length;
        ctx.globalAlpha = frac * 0.55;
        ctx.lineWidth = frac * 6;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Star body with tidal stretching along radial axis toward black hole
    const baseR = 7 + star.radiusSolar * 3.8;
    ctx.translate(sp.x, sp.y);
    ctx.rotate(sim.starAngle);
    ctx.scale(sim.starStretch, 1 / Math.sqrt(sim.starStretch));

    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, baseR * 2.8);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.32, star.colorCore);
    glow.addColorStop(0.65, star.colorGlow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
