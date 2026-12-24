import { JetSimulation, WORLD_EARTH_X } from './simulation';
import type { ToolId } from './types';

export interface ViewportTransform {
  width: number;
  height: number;
  originX: number; // Canvas pixel X of quasar (world 0,0)
  originY: number; // Canvas pixel Y of quasar (world 0,0)
  scale: number;   // Pixels per world unit
  earthPxX: number;
  handlePxX: number;
  handlePxY: number;
  isCompact: boolean;
}

export class LabRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public transform: ViewportTransform;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;
    this.transform = {
      width: 1280,
      height: 720,
      originX: 180,
      originY: 480,
      scale: 160,
      earthPxX: 960,
      handlePxX: 320,
      handlePxY: 320,
      isCompact: false,
    };
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(320, window.innerWidth);
    const height = Math.max(320, window.innerHeight);

    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isCompact = width < 720 || height < 500;
    const isPortrait = height > width * 1.05;

    // Measure live HUD elements if visible so simulation stage always sits cleanly between them
    const topEl = document.querySelector('.hud-top-group') as HTMLElement | null;
    const dockEl = document.querySelector('.control-dock') as HTMLElement | null;
    const measuredTop = topEl ? topEl.getBoundingClientRect().bottom : 0;
    const measuredDockH = dockEl ? dockEl.getBoundingClientRect().height : 0;

    // Reserve safe margins for top HUD and bottom control dock
    const leftPad = isPortrait ? Math.max(42, width * 0.12) : Math.max(64, width * 0.11);
    const rightPad = isPortrait ? Math.max(58, width * 0.16) : Math.max(105, width * 0.13);
    const usableW = Math.max(160, width - leftPad - rightPad);

    const topPad = Math.max(
      isPortrait ? 240 : isCompact ? 82 : 112,
      measuredTop > 40 ? measuredTop + 18 : 0
    );
    const bottomPad = Math.max(
      isPortrait ? 210 : isCompact ? 112 : 138,
      measuredDockH > 40 ? measuredDockH + 46 : 0
    );
    const usableH = Math.max(120, height - topPad - bottomPad);

    const scaleX = usableW / WORLD_EARTH_X;
    const scaleY = usableH / (isPortrait ? 2.1 : 2.75);
    const scale = Math.max(36, Math.min(scaleX, scaleY));

    const totalWorldW = WORLD_EARTH_X * scale;
    const originX = leftPad + Math.max(0, (usableW - totalWorldW) * 0.35);
    const originY = height - bottomPad - Math.min(24, usableH * 0.1);
    const earthPxX = originX + WORLD_EARTH_X * scale;

    this.transform = {
      width,
      height,
      originX,
      originY,
      scale,
      earthPxX,
      handlePxX: originX,
      handlePxY: originY,
      isCompact,
    };
  }

  public worldToScreen(wx: number, wy: number): { x: number; y: number } {
    return {
      x: this.transform.originX + wx * this.transform.scale,
      y: this.transform.originY - wy * this.transform.scale,
    };
  }

  public screenToWorld(px: number, py: number): { x: number; y: number } {
    return {
      x: (px - this.transform.originX) / this.transform.scale,
      y: (this.transform.originY - py) / this.transform.scale,
    };
  }

  public render(
    sim: JetSimulation,
    activeTools: Set<ToolId>,
    isDraggingHandle: boolean,
    highlightJet: boolean
  ): void {
    const ctx = this.ctx;
    const { width, height, originX, originY, scale, earthPxX, isCompact } = this.transform;
    const metrics = sim.getMetrics();

    // 1. Deep space backdrop
    const bgGrad = ctx.createRadialGradient(
      originX,
      originY,
      10,
      originX + width * 0.25,
      originY - height * 0.15,
      Math.max(width, height) * 0.95
    );
    bgGrad.addColorStop(0, '#0d1b38');
    bgGrad.addColorStop(0.42, '#070f22');
    bgGrad.addColorStop(1, '#03060f');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Starfield
    for (const s of sim.stars) {
      const twinkle = 0.65 + 0.35 * Math.sin(sim.simTime * s.twinkleSpeed + s.twinklePhase);
      ctx.fillStyle = `rgba(186, 230, 253, ${(s.alpha * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Subtle trigonometric vector grid
    this.drawVectorGrid(ctx, originX, originY, scale, width, height);

    // 4. Relativistic Beaming Cone (when unlocked & active)
    if (activeTools.has('beamingMeter')) {
      this.drawBeamingCone(ctx, originX, originY, scale, metrics.thetaRad, metrics.brightnessBoost);
    }

    // 5. Line of sight to Earth (+x axis)
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(earthPxX, originY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Line-of-sight label
    ctx.font = `600 ${isCompact ? 11 : 12}px "Chakra Petch", sans-serif`;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.78)';
    ctx.textAlign = 'center';
    ctx.fillText(
      'LINE OF SIGHT TO EARTH (θ = 0°)',
      originX + (earthPxX - originX) * 0.5,
      originY + 20
    );
    ctx.restore();

    // 6. Angle arc & trig projection triangle
    this.drawAngleGeometry(ctx, originX, originY, scale, metrics.thetaRad, metrics.thetaDeg, isCompact);

    // 7. Expanding Circular Light Wavefronts (clipped cleanly left of Earth sky-plane)
    this.drawWavefronts(ctx, sim, originX, originY, scale, earthPxX);

    // 8. Wavefront Ruler (VLBI Interferometer tool)
    if (activeTools.has('wavefrontRuler')) {
      this.drawWavefrontRuler(ctx, sim, originX, originY, scale, earthPxX, metrics.compression, isCompact);
    }

    // 9. Jet Guide Vector & Interactive Draggable Handle
    this.drawJetVector(ctx, originX, originY, scale, metrics.thetaRad, isDraggingHandle, highlightJet, sim.simTime);

    // 10. Active Plasma Blobs & Trails
    this.drawPlasmaBlobs(ctx, sim, originX, originY, scale, activeTools.has('skyPlane'), earthPxX);

    // 11. Quasar Core (supermassive black hole + accretion disk)
    this.drawQuasarCore(ctx, originX, originY, sim.simTime, sim.quasarPulse, isCompact);

    // 12. Earth & Radio Telescope Sky-Plane Detector
    this.drawTelescopeStation(
      ctx,
      sim,
      earthPxX,
      originY,
      scale,
      activeTools.has('skyPlane'),
      metrics.betaApparent,
      isCompact
    );
  }

  private drawVectorGrid(
    ctx: CanvasRenderingContext2D,
    originX: number,
    originY: number,
    scale: number,
    width: number,
    height: number
  ): void {
    ctx.save();
    // Concentric polar range rings around quasar
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    for (let r = 1; r <= 5; r++) {
      ctx.beginPath();
      ctx.arc(originX, originY, r * scale, -Math.PI * 0.58, Math.PI * 0.14);
      ctx.stroke();
    }

    // Radial spokes every 15 degrees
    for (let deg = 15; deg <= 90; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const len = 5.0 * scale;
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(originX + Math.cos(rad) * len, originY - Math.sin(rad) * len);
      ctx.stroke();
    }

    // Subtle vertical sky-distance ticks
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    for (let x = originX; x < width; x += scale) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawBeamingCone(
    ctx: CanvasRenderingContext2D,
    originX: number,
    originY: number,
    scale: number,
    thetaRad: number,
    brightnessBoost: number
  ): void {
    ctx.save();
    const coneLen = 3.2 * scale;
    const halfSpread = 0.24; // ~14 deg relativistic beaming half-angle
    const intensity = Math.min(0.45, 0.08 + Math.log10(Math.max(1, brightnessBoost)) * 0.11);

    const grad = ctx.createRadialGradient(originX, originY, 12, originX, originY, coneLen);
    grad.addColorStop(0, `rgba(251, 191, 36, ${(intensity * 1.4).toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(244, 114, 182, ${(intensity * 0.65).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(244, 114, 182, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.arc(originX, originY, coneLen, -(thetaRad + halfSpread), -(thetaRad - halfSpread));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawAngleGeometry(
    ctx: CanvasRenderingContext2D,
    originX: number,
    originY: number,
    scale: number,
    thetaRad: number,
    thetaDeg: number,
    isCompact: boolean
  ): void {
    ctx.save();
    const arcRadius = Math.max(42, Math.min(84, scale * 0.56));

    // Filled wedge
    ctx.fillStyle = 'rgba(251, 191, 36, 0.10)';
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.arc(originX, originY, arcRadius, -thetaRad, 0, false);
    ctx.closePath();
    ctx.fill();

    // Crisp arc
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(originX, originY, arcRadius, -thetaRad, 0, false);
    ctx.stroke();

    // Theta label
    const midAngle = thetaRad * 0.5;
    const labelR = arcRadius + (isCompact ? 20 : 24);
    const lx = originX + Math.cos(midAngle) * labelR;
    const ly = originY - Math.sin(midAngle) * labelR;
    ctx.font = `700 ${isCompact ? 13 : 14}px "Chakra Petch", sans-serif`;
    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`θ = ${thetaDeg.toFixed(1)}°`, lx, ly);
    ctx.restore();
  }

  private drawWavefronts(
    ctx: CanvasRenderingContext2D,
    sim: JetSimulation,
    originX: number,
    originY: number,
    scale: number,
    earthPxX: number
  ): void {
    ctx.save();
    // Clip wavefront circles at the telescope detector plane so they terminate cleanly at Earth
    ctx.beginPath();
    ctx.rect(0, 0, earthPxX + 2, this.transform.height);
    ctx.clip();

    for (const wf of sim.wavefronts) {
      const cx = originX + wf.originX * scale;
      const cy = originY - wf.originY * scale;
      const r = wf.radius * scale;
      const alpha = Math.max(0.08, Math.min(0.82, 1.0 - wf.radius / (WORLD_EARTH_X + 2.2)));

      ctx.strokeStyle = wf.color === '#22d3ee'
        ? `rgba(34, 211, 238, ${alpha.toFixed(3)})`
        : `rgba(244, 114, 182, ${alpha.toFixed(3)})`;
      ctx.lineWidth = wf.arrivedAtEarth ? 1.5 : 2.1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle emission origin tick
      ctx.fillStyle = `rgba(226, 232, 240, ${(alpha * 0.7).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(cx, cy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawWavefrontRuler(
    ctx: CanvasRenderingContext2D,
    sim: JetSimulation,
    originX: number,
    originY: number,
    scale: number,
    earthPxX: number,
    compression: number,
    isCompact: boolean
  ): void {
    // Find the two most recent wavefronts from the latest blob that are still approaching Earth
    if (sim.blobs.length === 0) return;
    const latestBlob = sim.blobs[sim.blobs.length - 1];
    const wfs = sim.wavefronts
      .filter((w) => w.blobId === latestBlob.id)
      .sort((a, b) => a.indexInBlob - b.indexInBlob);

    if (wfs.length < 2) return;
    const wf1 = wfs[0];
    const wf2 = wfs[1];
    const x1 = originX + (wf1.originX + wf1.radius) * scale;
    const x2 = originX + (wf2.originX + wf2.radius) * scale;

    if (x1 > earthPxX + 20 || x2 < originX) return;

    const clampedX1 = Math.min(earthPxX, x1);
    const clampedX2 = Math.max(originX, x2);
    const rulerY = originY + 42;

    ctx.save();
    ctx.strokeStyle = '#34d399';
    ctx.fillStyle = '#34d399';
    ctx.lineWidth = 2;

    // Bracket between consecutive wavefront leading edges
    ctx.beginPath();
    ctx.moveTo(clampedX2, rulerY - 7);
    ctx.lineTo(clampedX2, rulerY + 7);
    ctx.moveTo(clampedX2, rulerY);
    ctx.lineTo(clampedX1, rulerY);
    ctx.moveTo(clampedX1, rulerY - 7);
    ctx.lineTo(clampedX1, rulerY + 7);
    ctx.stroke();

    const midX = (clampedX1 + clampedX2) * 0.5;
    ctx.font = `700 ${isCompact ? 11 : 12}px "Chakra Petch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(
      `VLBI GAP: Δt_obs = ${(1 / compression).toFixed(2)} Δt_emit (${compression.toFixed(1)}× compressed)`,
      Math.max(originX + 115, Math.min(earthPxX - 115, midX)),
      rulerY + 20
    );
    ctx.restore();
  }

  private drawJetVector(
    ctx: CanvasRenderingContext2D,
    originX: number,
    originY: number,
    scale: number,
    thetaRad: number,
    isDraggingHandle: boolean,
    highlightJet: boolean,
    simTime: number
  ): void {
    const guideLen = Math.max(95, Math.min(220, scale * 1.45));
    const tipX = originX + Math.cos(thetaRad) * guideLen;
    const tipY = originY - Math.sin(thetaRad) * guideLen;

    this.transform.handlePxX = tipX;
    this.transform.handlePxY = tipY;

    ctx.save();
    // Glowing guide vector
    ctx.strokeStyle = isDraggingHandle ? '#fde047' : '#f59e0b';
    ctx.lineWidth = isDraggingHandle ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    // Extended faint trajectory ray
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(
      originX + Math.cos(thetaRad) * (scale * 3.8),
      originY - Math.sin(thetaRad) * (scale * 3.8)
    );
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrowhead
    const headLen = 11;
    const angleCanvas = -thetaRad;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(
      tipX - headLen * Math.cos(angleCanvas - 0.38),
      tipY - headLen * Math.sin(angleCanvas - 0.38)
    );
    ctx.lineTo(
      tipX - headLen * Math.cos(angleCanvas + 0.38),
      tipY - headLen * Math.sin(angleCanvas + 0.38)
    );
    ctx.closePath();
    ctx.fill();

    // Interactive drag reticle ring
    const pulse = highlightJet ? 1 + 0.28 * Math.sin(simTime * 5.5) : 1;
    const ringR = (isDraggingHandle ? 19 : 15) * pulse;
    ctx.strokeStyle = isDraggingHandle
      ? '#fef08a'
      : highlightJet
      ? '#38bdf8'
      : 'rgba(251, 191, 36, 0.85)';
    ctx.lineWidth = highlightJet || isDraggingHandle ? 2.5 : 1.8;
    ctx.beginPath();
    ctx.arc(tipX, tipY, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
    ctx.beginPath();
    ctx.arc(tipX, tipY, ringR * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawPlasmaBlobs(
    ctx: CanvasRenderingContext2D,
    sim: JetSimulation,
    originX: number,
    originY: number,
    scale: number,
    showSkyProjection: boolean,
    earthPxX: number
  ): void {
    for (const blob of sim.blobs) {
      // Plasma trail
      if (blob.trail.length > 1) {
        ctx.save();
        ctx.strokeStyle = blob.active
          ? 'rgba(251, 191, 36, 0.55)'
          : 'rgba(251, 191, 36, 0.20)';
        ctx.lineWidth = blob.active ? 3 : 1.8;
        ctx.beginPath();
        for (let i = 0; i < blob.trail.length; i++) {
          const p = blob.trail[i];
          const sx = originX + p.x * scale;
          const sy = originY - p.y * scale;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();
      }

      if (!blob.active) continue;

      const bx = originX + blob.x * scale;
      const by = originY - blob.y * scale;

      // Optional Sky-Plane Projection line to telescope screen
      if (showSkyProjection) {
        ctx.save();
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.32)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(earthPxX, by);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Glowing plasma knot
      ctx.save();
      const glow = ctx.createRadialGradient(bx, by, 1, bx, by, 18);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.28, '#fde047');
      glow.addColorStop(0.65, 'rgba(244, 114, 182, 0.65)');
      glow.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(bx, by, 18, 0, Math.PI * 2);
      ctx.fill();

      // Core label showing true speed < c
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'left';
      ctx.fillText(`v = ${blob.beta.toFixed(2)}c`, bx + 12, by - 10);
      ctx.restore();
    }
  }

  private drawQuasarCore(
    ctx: CanvasRenderingContext2D,
    originX: number,
    originY: number,
    simTime: number,
    quasarPulse: number,
    isCompact: boolean
  ): void {
    ctx.save();
    const baseR = isCompact ? 16 : 20;
    const coronaR = baseR * (2.2 + 0.12 * Math.sin(simTime * 3.2) + quasarPulse * 0.7);

    // Outer accretion glow
    const grad = ctx.createRadialGradient(originX, originY, 3, originX, originY, coronaR);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.22, '#38bdf8');
    grad.addColorStop(0.52, 'rgba(168, 85, 247, 0.45)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(originX, originY, coronaR, 0, Math.PI * 2);
    ctx.fill();

    // Tilted accretion disk ellipse
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(originX, originY, baseR * 1.45, baseR * 0.42, -0.45, 0, Math.PI * 2);
    ctx.stroke();

    // Event horizon center
    ctx.fillStyle = '#020617';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(originX, originY, baseR * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Label
    ctx.font = `700 ${isCompact ? 11 : 12}px "Chakra Petch", sans-serif`;
    ctx.fillStyle = '#bae6fd';
    ctx.textAlign = 'center';
    ctx.fillText('QUASAR CORE', originX, originY + baseR + 20);
    ctx.restore();
  }

  private drawTelescopeStation(
    ctx: CanvasRenderingContext2D,
    sim: JetSimulation,
    earthPxX: number,
    originY: number,
    scale: number,
    showSkyProjection: boolean,
    betaApparent: number,
    isCompact: boolean
  ): void {
    ctx.save();
    const stripTop = Math.max(54, originY - scale * 2.55);
    const stripBottom = originY + 14;

    // Vertical Sky-Plane Telescope Detector line
    ctx.strokeStyle =
      sim.telescopeFlash > 0.1
        ? `rgba(34, 211, 238, ${(0.55 + sim.telescopeFlash * 0.45).toFixed(2)})`
        : 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(earthPxX, stripTop);
    ctx.lineTo(earthPxX, stripBottom);
    ctx.stroke();

    // Sky-plane backdrop column
    const colW = isCompact ? 18 : 24;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 1;
    ctx.fillRect(earthPxX + 6, stripTop, colW, stripBottom - stripTop);
    ctx.strokeRect(earthPxX + 6, stripTop, colW, stripBottom - stripTop);

    // Draw observed sky blips on the Telescope Sky-Plane Strip
    for (const blip of sim.skyBlips) {
      const py = originY - blip.y * scale;
      if (py < stripTop || py > stripBottom) continue;
      ctx.fillStyle = `rgba(244, 114, 182, ${blip.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(earthPxX + 6 + colW * 0.5, py, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Reference 1.0c photon marker vs Apparent Blob when Sky-Plane Projection is active
    if (showSkyProjection && sim.refPhotonStart !== null) {
      const elapsed = sim.simTime - sim.refPhotonStart;
      if (elapsed >= 0 && elapsed < 2.6) {
        const refY = originY - (sim.refPhotonBaseY + elapsed * 1.0) * scale;
        if (refY >= stripTop && refY <= stripBottom) {
          ctx.fillStyle = '#22d3ee';
          ctx.beginPath();
          ctx.arc(earthPxX + 6 + colW * 0.5, refY, 4, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = '700 10px "Chakra Petch", sans-serif';
          ctx.fillStyle = '#67e8f9';
          ctx.textAlign = 'left';
          ctx.fillText('1.0c', earthPxX + colW + 10, refY + 3);
        }
      }
    }

    // Earth & Radio Dish Icon at (earthPxX, originY)
    const earthR = isCompact ? 11 : 14;
    const earthGrad = ctx.createRadialGradient(
      earthPxX - 3,
      originY - 3,
      2,
      earthPxX,
      originY,
      earthR * 1.6
    );
    earthGrad.addColorStop(0, '#60a5fa');
    earthGrad.addColorStop(0.65, '#1d4ed8');
    earthGrad.addColorStop(1, 'rgba(29, 78, 216, 0)');
    ctx.fillStyle = earthGrad;
    ctx.beginPath();
    ctx.arc(earthPxX, originY, earthR * 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Earth disk
    ctx.fillStyle = '#2563eb';
    ctx.strokeStyle = sim.telescopeFlash > 0.15 ? '#67e8f9' : '#93c5fd';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(earthPxX, originY, earthR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Mini telescope dish pointing left
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(earthPxX - earthR - 6, originY, 7, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();

    // Arrival flash ring
    if (sim.telescopeFlash > 0.05) {
      ctx.strokeStyle = `rgba(34, 211, 238, ${sim.telescopeFlash.toFixed(2)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(earthPxX, originY, earthR + (1 - sim.telescopeFlash) * 24, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Labels
    ctx.font = `700 ${isCompact ? 11 : 12}px "Chakra Petch", sans-serif`;
    ctx.fillStyle = '#93c5fd';
    ctx.textAlign = 'center';
    ctx.fillText('EARTH', earthPxX, originY + earthR + 18);
    ctx.font = `600 ${isCompact ? 10 : 11}px "Chakra Petch", sans-serif`;
    ctx.fillStyle = betaApparent > 1.0 ? '#f472b6' : '#67e8f9';
    ctx.fillText('SKY PLANE', earthPxX + 6 + colW * 0.5, stripTop - 8);
    ctx.restore();
  }
}
