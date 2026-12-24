import type {
  CollisionState,
  GalaxyTarget,
  GlobularCluster,
  LabMode,
  RadarPing,
} from '../types';

export interface CameraView {
  centerX: number;
  centerY: number;
  /** Pixels per kpc */
  pxPerKpc: number;
  panKpcX: number;
  panKpcY: number;
  zoom: number;
}

interface BgStar {
  nx: number;
  ny: number;
  size: number;
  alpha: number;
  twinklePhase: number;
}

export class RadarRenderer {
  private bgStars: BgStar[] = [];
  private dustOffsets: Array<{ angle: number; r: number; size: number; alpha: number }> = [];

  constructor() {
    let s = 918273;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    for (let i = 0; i < 160; i++) {
      this.bgStars.push({
        nx: rand(),
        ny: rand(),
        size: 0.6 + rand() * 1.4,
        alpha: 0.14 + rand() * 0.42,
        twinklePhase: rand() * Math.PI * 2,
      });
    }

    for (let i = 0; i < 140; i++) {
      this.dustOffsets.push({
        angle: rand() * Math.PI * 2,
        r: Math.pow(rand(), 0.78) * 1.9,
        size: 0.8 + rand() * 2.1,
        alpha: 0.08 + rand() * 0.25,
      });
    }
  }

  public getCamera(
    width: number,
    height: number,
    panKpcX: number,
    panKpcY: number,
    zoom: number,
    mode: LabMode,
  ): CameraView {
    // Shift radar center slightly left on wide desktop screens so the right instrument panel doesn't obscure the galaxy
    const rightOffset = width > 900 ? -135 : 0;
    const bottomOffset = width <= 900 ? -42 : 12;
    const minDim = Math.min(width, height);
    const baseSpanKpc = mode === 'collision' ? 56 : 24;
    const pxPerKpc = ((minDim * 0.84) / baseSpanKpc) * zoom;

    return {
      centerX: width * 0.5 + rightOffset,
      centerY: height * 0.5 + bottomOffset,
      pxPerKpc,
      panKpcX,
      panKpcY,
      zoom,
    };
  }

  public kpcToScreen(cam: CameraView, xKpc: number, yKpc: number): { x: number; y: number } {
    return {
      x: cam.centerX + (xKpc - cam.panKpcX) * cam.pxPerKpc,
      y: cam.centerY + (yKpc - cam.panKpcY) * cam.pxPerKpc,
    };
  }

  public screenToKpc(cam: CameraView, sx: number, sy: number): { xKpc: number; yKpc: number } {
    return {
      xKpc: (sx - cam.centerX) / cam.pxPerKpc + cam.panKpcX,
      yKpc: (sy - cam.centerY) / cam.pxPerKpc + cam.panKpcY,
    };
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    timeSec: number,
    mode: LabMode,
    cam: CameraView,
    galaxy: GalaxyTarget,
    collision: CollisionState,
    pings: RadarPing[],
    anomalyGlow: number,
    pointerScreen: { x: number; y: number; active: boolean },
    hoveredCluster: GlobularCluster | null,
    isTitleScreen: boolean,
  ): void {
    // 1. Deep charcoal observatory backdrop
    const bgGrad = ctx.createRadialGradient(
      cam.centerX,
      cam.centerY,
      20,
      cam.centerX,
      cam.centerY,
      Math.max(width, height) * 0.85,
    );
    bgGrad.addColorStop(0, '#181d26');
    bgGrad.addColorStop(0.55, '#12161d');
    bgGrad.addColorStop(1, '#0c0f14');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Subtle deep-field gossamer starfield
    this.drawBackgroundStars(ctx, width, height, timeSec);

    // 3. Coordinate radar grid & radial rings
    this.drawCoordinateRadar(ctx, width, height, cam, timeSec, mode);

    // 4. Mode-specific astronomical subject
    if (mode === 'survey') {
      this.drawSurveyGalaxy(ctx, cam, galaxy, timeSec, anomalyGlow, hoveredCluster);
    } else {
      this.drawCollisionSim(ctx, cam, collision, timeSec);
    }

    // 5. Expanding silver sonar ping rings
    this.drawPings(ctx, cam, pings);

    // 6. Interactive vector crosshair cursor (during gameplay)
    if (!isTitleScreen && pointerScreen.active) {
      this.drawCrosshair(ctx, width, height, pointerScreen.x, pointerScreen.y, hoveredCluster !== null);
    }
  }

  private drawBackgroundStars(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    timeSec: number,
  ): void {
    ctx.save();
    for (const star of this.bgStars) {
      const twinkle = 0.72 + 0.28 * Math.sin(timeSec * 1.4 + star.twinklePhase);
      ctx.fillStyle = `rgba(218, 228, 245, ${(star.alpha * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.nx * width, star.ny * height, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawCoordinateRadar(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cam: CameraView,
    timeSec: number,
    mode: LabMode,
  ): void {
    ctx.save();
    const gridStepKpc = mode === 'collision' ? 10 : 5;
    const origin = this.kpcToScreen(cam, 0, 0);

    // Cartesian coordinate grid lines
    ctx.strokeStyle = 'rgba(160, 178, 206, 0.08)';
    ctx.lineWidth = 1;
    const maxKpcSpan = Math.ceil(Math.max(width, height) / cam.pxPerKpc) + gridStepKpc;
    const startKpc = -Math.ceil(maxKpcSpan / gridStepKpc) * gridStepKpc;
    const endKpc = Math.ceil(maxKpcSpan / gridStepKpc) * gridStepKpc;

    ctx.beginPath();
    for (let k = startKpc; k <= endKpc; k += gridStepKpc) {
      const pX = this.kpcToScreen(cam, k, 0).x;
      if (pX >= 0 && pX <= width) {
        ctx.moveTo(pX, 0);
        ctx.lineTo(pX, height);
      }
      const pY = this.kpcToScreen(cam, 0, k).y;
      if (pY >= 0 && pY <= height) {
        ctx.moveTo(0, pY);
        ctx.lineTo(width, pY);
      }
    }
    ctx.stroke();

    // Principal crosshair axes through origin
    ctx.strokeStyle = 'rgba(186, 202, 228, 0.17)';
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(origin.x, 0);
    ctx.lineTo(origin.x, height);
    ctx.moveTo(0, origin.y);
    ctx.lineTo(width, origin.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Concentric radar range rings
    const ringStep = mode === 'collision' ? 10 : 4;
    const ringCount = 4;
    ctx.font = '10px "Space Mono", monospace';
    ctx.fillStyle = 'rgba(168, 184, 210, 0.42)';

    for (let i = 1; i <= ringCount; i++) {
      const rKpc = i * ringStep;
      const rPx = rKpc * cam.pxPerKpc;
      ctx.strokeStyle =
        i === ringCount
          ? 'rgba(195, 210, 236, 0.22)'
          : 'rgba(170, 188, 216, 0.13)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(origin.x, origin.y, rPx, 0, Math.PI * 2);
      ctx.stroke();

      // Range ring label
      ctx.fillText(`${rKpc} kpc`, origin.x + rPx * 0.707 + 5, origin.y - rPx * 0.707 - 4);
    }

    // Subtle rotating radar sweep beam
    const sweepAngle = (timeSec * 0.35) % (Math.PI * 2);
    const maxRingPx = ringCount * ringStep * cam.pxPerKpc;
    const sweepGrad = ctx.createRadialGradient(
      origin.x,
      origin.y,
      0,
      origin.x,
      origin.y,
      maxRingPx,
    );
    sweepGrad.addColorStop(0, 'rgba(210, 226, 250, 0.09)');
    sweepGrad.addColorStop(1, 'rgba(210, 226, 250, 0.0)');

    ctx.fillStyle = sweepGrad;
    ctx.beginPath();
    ctx.moveTo(origin.x, origin.y);
    ctx.arc(origin.x, origin.y, maxRingPx, sweepAngle - 0.32, sweepAngle);
    ctx.closePath();
    ctx.fill();

    // Leading radar needle
    ctx.strokeStyle = 'rgba(220, 232, 252, 0.24)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(origin.x, origin.y);
    ctx.lineTo(
      origin.x + Math.cos(sweepAngle) * maxRingPx,
      origin.y + Math.sin(sweepAngle) * maxRingPx,
    );
    ctx.stroke();

    ctx.restore();
  }

  private drawSurveyGalaxy(
    ctx: CanvasRenderingContext2D,
    cam: CameraView,
    galaxy: GalaxyTarget,
    timeSec: number,
    anomalyGlow: number,
    hoveredCluster: GlobularCluster | null,
  ): void {
    const origin = this.kpcToScreen(cam, 0, 0);
    const rePx = galaxy.effectiveRadiusKpc * cam.pxPerKpc;
    const exp = galaxy.exposureLevel; // 0.18 -> 1.0 when exposure boosted

    ctx.save();
    ctx.translate(origin.x, origin.y);
    ctx.rotate(galaxy.positionAngleRad);

    // Dark-matter halo reveal glow when weighed as a dark-matter giant (or bright silver aura on any anomaly)
    if (galaxy.weighed || anomalyGlow > 0.01) {
      const auraStrength = Math.max(anomalyGlow, galaxy.weighed ? 0.55 : 0);
      const haloRadius =
        galaxy.anomalyType === 'dark-matter-giant' ? rePx * 3.1 : rePx * 1.9;
      const pulse = 0.92 + 0.08 * Math.sin(timeSec * 2.4);

      const auraGrad = ctx.createRadialGradient(0, 0, rePx * 0.2, 0, 0, haloRadius * pulse);
      if (galaxy.anomalyType === 'dark-matter-giant') {
        auraGrad.addColorStop(0, `rgba(175, 208, 245, ${(0.22 * auraStrength).toFixed(3)})`);
        auraGrad.addColorStop(0.55, `rgba(140, 182, 230, ${(0.14 * auraStrength).toFixed(3)})`);
        auraGrad.addColorStop(1, 'rgba(140, 182, 230, 0)');
      } else {
        auraGrad.addColorStop(0, `rgba(244, 240, 230, ${(0.24 * auraStrength).toFixed(3)})`);
        auraGrad.addColorStop(0.6, `rgba(220, 228, 242, ${(0.10 * auraStrength).toFixed(3)})`);
        auraGrad.addColorStop(1, 'rgba(220, 228, 242, 0)');
      }
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, haloRadius * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Outer dashed dark-matter boundary contour for dark-matter giants
      if (galaxy.anomalyType === 'dark-matter-giant') {
        ctx.strokeStyle = `rgba(182, 212, 248, ${(0.45 * auraStrength).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, rePx * 2.55, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Gossamer diffuse stellar cloud (scales horizontally/vertically by ellipticity)
    ctx.save();
    ctx.scale(1, 1 - galaxy.ellipticity);

    const cloudRadius = rePx * 2.15;
    const cloudGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, cloudRadius);
    cloudGrad.addColorStop(0, `rgba(236, 242, 252, ${(0.46 * exp).toFixed(3)})`);
    cloudGrad.addColorStop(0.32, `rgba(202, 214, 234, ${(0.28 * exp).toFixed(3)})`);
    cloudGrad.addColorStop(0.7, `rgba(155, 172, 198, ${(0.11 * exp).toFixed(3)})`);
    cloudGrad.addColorStop(1, 'rgba(130, 148, 176, 0)');
    ctx.fillStyle = cloudGrad;
    ctx.beginPath();
    ctx.arc(0, 0, cloudRadius, 0, Math.PI * 2);
    ctx.fill();

    // Vector surface-brightness isophote contours
    for (let i = 1; i <= 3; i++) {
      ctx.strokeStyle = `rgba(220, 232, 250, ${((0.22 - i * 0.05) * exp).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, rePx * (0.55 * i), 0, Math.PI * 2);
      ctx.stroke();
    }

    // Gossamer silver dust flecks
    for (const d of this.dustOffsets) {
      const a = d.angle + timeSec * 0.015;
      const px = Math.cos(a) * d.r * rePx;
      const py = Math.sin(a) * d.r * rePx;
      ctx.fillStyle = `rgba(235, 242, 255, ${(d.alpha * exp).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, d.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    ctx.restore();

    // Draw orbiting Globular Clusters in world space
    for (const c of galaxy.clusters) {
      const pos = this.kpcToScreen(cam, c.xKpc, c.yKpc);
      const isHovered = hoveredCluster?.id === c.id;
      const glowRadius = isHovered ? 16 : c.sampled ? 13 : 10;

      // Subtle spectral tint once sampled (blue-silver approaching, warm-silver receding)
      const isBlueShift = c.radialVelocityKmS < 0;
      const coreColor = c.sampled
        ? isBlueShift
          ? '#a9d4f5'
          : '#f0c4ae'
        : '#eef4ff';

      const gcGrad = ctx.createRadialGradient(pos.x, pos.y, 0.5, pos.x, pos.y, glowRadius);
      gcGrad.addColorStop(0, coreColor);
      gcGrad.addColorStop(
        0.38,
        c.sampled
          ? isBlueShift
            ? 'rgba(138, 194, 238, 0.45)'
            : 'rgba(232, 178, 150, 0.45)'
          : `rgba(218, 230, 250, ${(0.32 + 0.25 * exp).toFixed(3)})`,
      );
      gcGrad.addColorStop(1, 'rgba(218, 230, 250, 0)');

      ctx.fillStyle = gcGrad;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      // Bright crisp star-cluster core
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, c.sampled ? 3.2 : 2.6, 0, Math.PI * 2);
      ctx.fill();

      // Target reticle ring for unsampled / hovered / sampled clusters
      if (c.sampled) {
        ctx.strokeStyle = isBlueShift
          ? 'rgba(162, 212, 248, 0.85)'
          : 'rgba(240, 196, 174, 0.85)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 9, 0, Math.PI * 2);
        ctx.stroke();

        // Radial velocity label
        const sign = c.radialVelocityKmS >= 0 ? '+' : '';
        ctx.font = '10px "Space Mono", monospace';
        ctx.fillStyle = coreColor;
        ctx.fillText(
          `${sign}${c.radialVelocityKmS.toFixed(0)} km/s`,
          pos.x + 12,
          pos.y + 3,
        );
      } else {
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.0 + c.orbitAngle * 2);
        ctx.strokeStyle = isHovered
          ? 'rgba(255, 255, 255, 0.95)'
          : `rgba(215, 228, 250, ${(0.28 + 0.3 * pulse * exp).toFixed(3)})`;
        ctx.lineWidth = isHovered ? 1.8 : 1.0;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, isHovered ? 13 : 8.5 + pulse * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Subtle galaxy center tag
    ctx.font = '11px "Space Mono", monospace';
    ctx.fillStyle = 'rgba(224, 234, 250, 0.72)';
    ctx.fillText(galaxy.name.toUpperCase(), origin.x + 10, origin.y - rePx - 10);
  }

  private drawCollisionSim(
    ctx: CanvasRenderingContext2D,
    cam: CameraView,
    sim: CollisionState,
    timeSec: number,
  ): void {
    ctx.save();

    // Pre-launch vector trajectory preview
    if (!sim.running && !sim.completed) {
      const aStart = this.kpcToScreen(cam, sim.haloA.x, sim.haloA.y);
      const bStart = this.kpcToScreen(cam, sim.haloB.x, sim.haloB.y);
      const aEnd = this.kpcToScreen(cam, 6, sim.haloA.y);
      const bEnd = this.kpcToScreen(cam, -6, sim.haloB.y);

      ctx.strokeStyle = 'rgba(212, 226, 248, 0.32)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(aStart.x, aStart.y);
      ctx.lineTo(aEnd.x, aEnd.y);
      ctx.moveTo(bStart.x, bStart.y);
      ctx.lineTo(bEnd.x, bEnd.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Luminous silver shockwave flash on impact
    if (sim.shockFlash > 0.01) {
      const cPos = this.kpcToScreen(cam, 0, 0);
      const maxR = (1.15 - sim.shockFlash) * 18 * cam.pxPerKpc;
      const shockGrad = ctx.createRadialGradient(cPos.x, cPos.y, 0, cPos.x, cPos.y, Math.max(10, maxR));
      shockGrad.addColorStop(0, `rgba(245, 250, 255, ${(0.55 * sim.shockFlash).toFixed(3)})`);
      shockGrad.addColorStop(0.55, `rgba(195, 220, 250, ${(0.28 * sim.shockFlash).toFixed(3)})`);
      shockGrad.addColorStop(1, 'rgba(180, 208, 245, 0)');
      ctx.fillStyle = shockGrad;
      ctx.beginPath();
      ctx.arc(cPos.x, cPos.y, Math.max(10, maxR), 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(240, 247, 255, ${(0.8 * sim.shockFlash).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cPos.x, cPos.y, Math.max(8, maxR * 0.85), 0, Math.PI * 2);
      ctx.stroke();
    }

    // Separation tether lines between detached dark-matter halos and baryonic cores
    if (sim.impactTriggered && sim.haloSeparationKpc > 1.5) {
      const drawTether = (
        halo: { x: number; y: number },
        core: { x: number; y: number },
      ) => {
        const hp = this.kpcToScreen(cam, halo.x, halo.y);
        const cp = this.kpcToScreen(cam, core.x, core.y);
        ctx.strokeStyle = 'rgba(166, 204, 244, 0.38)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(cp.x, cp.y);
        ctx.lineTo(hp.x, hp.y);
        ctx.stroke();
        ctx.setLineDash([]);
      };
      drawTether(sim.haloA, sim.coreA);
      drawTether(sim.haloB, sim.coreB);
    }

    // Draw Dark Matter Halos (ghostly silver-blue outer rings & diffuse clouds)
    const drawHaloRing = (halo: { x: number; y: number }, label: string) => {
      const p = this.kpcToScreen(cam, halo.x, halo.y);
      const rPx = 8.4 * cam.pxPerKpc;

      const grad = ctx.createRadialGradient(p.x, p.y, rPx * 0.1, p.x, p.y, rPx);
      grad.addColorStop(0, 'rgba(154, 192, 236, 0.16)');
      grad.addColorStop(0.6, 'rgba(132, 174, 224, 0.10)');
      grad.addColorStop(1, 'rgba(132, 174, 224, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rPx, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(162, 202, 244, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, rPx * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '10px "Space Mono", monospace';
      ctx.fillStyle = 'rgba(176, 210, 248, 0.88)';
      ctx.fillText(label, p.x - 28, p.y - rPx * 0.85 - 7);
    };

    drawHaloRing(sim.haloA, 'DM HALO A');
    drawHaloRing(sim.haloB, 'DM HALO B');

    // Draw simulation particles
    for (const pt of sim.particles) {
      const sp = this.kpcToScreen(cam, pt.x, pt.y);
      ctx.fillStyle =
        pt.kind === 'dm'
          ? `rgba(155, 196, 238, ${pt.alpha.toFixed(2)})`
          : `rgba(246, 240, 226, ${pt.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw condensed Dark-Matter-Free Relics (when bullet-dwarf separation succeeds)
    for (const relic of sim.relics) {
      const rp = this.kpcToScreen(cam, relic.x, relic.y);
      const rPx = relic.radius * cam.pxPerKpc;
      const shimmer = 0.88 + 0.12 * Math.sin(timeSec * 4.0 + relic.x);

      const rg = ctx.createRadialGradient(rp.x, rp.y, 1, rp.x, rp.y, rPx * 1.9 * shimmer);
      rg.addColorStop(0, 'rgba(255, 253, 245, 0.92)');
      rg.addColorStop(0.42, 'rgba(235, 240, 250, 0.45)');
      rg.addColorStop(1, 'rgba(220, 232, 252, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rPx * 1.9 * shimmer, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rPx * 0.95, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '10px "Space Mono", monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(relic.label, rp.x - 36, rp.y + rPx + 14);
    }

    // On-canvas Legend (top-left below topbar)
    const lx = 20;
    const ly = 86;
    ctx.fillStyle = 'rgba(16, 20, 28, 0.78)';
    ctx.strokeStyle = 'rgba(186, 202, 228, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(lx, ly, 210, 56, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = '11px "Space Mono", monospace';
    ctx.strokeStyle = 'rgba(162, 202, 244, 0.85)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(lx + 18, ly + 20, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#b9d7f5';
    ctx.fillText('Dark Matter Halo', lx + 32, ly + 24);

    ctx.fillStyle = '#f6f0e2';
    ctx.beginPath();
    ctx.arc(lx + 18, ly + 40, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eef3fb';
    ctx.fillText('Visible Stars & Gas', lx + 32, ly + 44);

    ctx.restore();
  }

  private drawPings(
    ctx: CanvasRenderingContext2D,
    cam: CameraView,
    pings: RadarPing[],
  ): void {
    ctx.save();
    for (const ping of pings) {
      const t = ping.age / ping.maxAge;
      const p = this.kpcToScreen(cam, ping.xKpc, ping.yKpc);
      const rPx = ping.maxRadiusKpc * cam.pxPerKpc * t;
      const alpha = Math.max(0, 1 - t);

      ctx.strokeStyle = ping.color.replace('ALPHA', (alpha * 0.85).toFixed(3));
      ctx.lineWidth = 1.6 * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(2, rPx), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawCrosshair(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    x: number,
    y: number,
    lockedOn: boolean,
  ): void {
    ctx.save();
    ctx.strokeStyle = lockedOn
      ? 'rgba(244, 249, 255, 0.55)'
      : 'rgba(186, 202, 228, 0.22)';
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, y - 16);
    ctx.moveTo(x, y + 16);
    ctx.lineTo(x, height);
    ctx.moveTo(0, y);
    ctx.lineTo(x - 16, y);
    ctx.moveTo(x + 16, y);
    ctx.lineTo(width, y);
    ctx.stroke();

    ctx.strokeStyle = lockedOn
      ? 'rgba(255, 255, 255, 0.9)'
      : 'rgba(216, 228, 248, 0.55)';
    ctx.lineWidth = lockedOn ? 1.5 : 1.1;
    ctx.beginPath();
    ctx.arc(x, y, lockedOn ? 15 : 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
