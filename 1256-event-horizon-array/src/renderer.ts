import { CONTINENT_POLYGONS } from './data';
import type { EventHorizonSim } from './simulation';
import type { ProjectedObservatory } from './types';

export interface LayoutMetrics {
  width: number;
  height: number;
  isPortrait: boolean;
  globeX: number;
  globeY: number;
  globeR: number;
  scopeX: number;
  scopeY: number;
  scopeR: number;
  oscX: number;
  oscY: number;
  oscW: number;
  oscH: number;
}

export class ObservatoryRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement | null = null;
  private dishImg: HTMLImageElement | null = null;
  private bhCanvas: HTMLCanvasElement;
  private bhCtx: CanvasRenderingContext2D;

  public layout: LayoutMetrics;
  public projected: ProjectedObservatory[] = [];

  // Pointer drag-to-link visual state
  public dragFromObsId: string | null = null;
  public dragPointerX = 0;
  public dragPointerY = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D canvas context');
    this.ctx = ctx;

    this.bhCanvas = document.createElement('canvas');
    this.bhCanvas.width = 240;
    this.bhCanvas.height = 240;
    const bhCtx = this.bhCanvas.getContext('2d');
    if (!bhCtx) throw new Error('Could not initialize offscreen black hole canvas');
    this.bhCtx = bhCtx;

    this.layout = {
      width: 1280,
      height: 720,
      isPortrait: false,
      globeX: 340,
      globeY: 360,
      globeR: 200,
      scopeX: 930,
      scopeY: 260,
      scopeR: 150,
      oscX: 730,
      oscY: 450,
      oscW: 400,
      oscH: 110,
    };

    this.loadAssets();
    this.resize();
  }

  private loadAssets(): void {
    const bg = new Image();
    bg.src = 'assets/images/deep_space_bg.png';
    bg.onload = () => {
      this.bgImg = bg;
    };

    const dish = new Image();
    dish.src = 'assets/images/dish_icon.png';
    dish.onload = () => {
      this.dishImg = dish;
    };
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(320, window.innerHeight);

    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isPortrait = h > w * 1.05 || w < 660;
    const isShortLandscape = !isPortrait && h < 480;

    // Reserve safe margins for Top HUD bar + Tutorial banner and Bottom Control Dock
    const topSafe = isShortLandscape ? 94 : isPortrait ? 214 : 108;
    const bottomSafe = isShortLandscape ? 72 : isPortrait ? 196 : 114;
    const playH = Math.max(150, h - topSafe - bottomSafe);

    if (isPortrait) {
      const padX = 14;
      const globeZoneH = playH * 0.45;
      const scopeZoneH = playH * 0.35;
      const oscZoneH = Math.max(62, playH * 0.18);

      const globeR = Math.max(58, Math.min((w - padX * 2) * 0.38, globeZoneH * 0.45));
      const globeX = w * 0.5;
      const globeY = topSafe + globeZoneH * 0.5;

      const scopeR = Math.max(48, Math.min((w - padX * 2) * 0.32, scopeZoneH * 0.44));
      const scopeX = w * 0.5;
      const scopeY = topSafe + globeZoneH + scopeZoneH * 0.5;

      const oscW = Math.min(w - padX * 2, 460);
      const oscX = (w - oscW) * 0.5;
      const oscY = topSafe + globeZoneH + scopeZoneH + 4;

      this.layout = {
        width: w,
        height: h,
        isPortrait: true,
        globeX,
        globeY,
        globeR,
        scopeX,
        scopeY,
        scopeR,
        oscX,
        oscY,
        oscW,
        oscH: Math.min(78, oscZoneH),
      };
    } else {
      const leftW = w * 0.51;
      const rightW = w - leftW;
      const globeR = Math.max(76, Math.min(leftW * 0.4, playH * 0.43));
      const globeX = leftW * 0.5 + 8;
      const globeY = topSafe + playH * 0.5;

      const oscH = isShortLandscape ? Math.min(72, playH * 0.28) : Math.min(114, playH * 0.24);
      const oscW = Math.min(rightW - 44, 480);
      const scopeZoneH = playH - oscH - 18;
      const scopeR = Math.max(62, Math.min(rightW * 0.38, scopeZoneH * 0.45));
      const scopeX = leftW + rightW * 0.5 - 6;
      const scopeY = topSafe + scopeZoneH * 0.5;
      const oscX = scopeX - oscW * 0.5;
      const oscY = topSafe + scopeZoneH + 12;

      this.layout = {
        width: w,
        height: h,
        isPortrait: false,
        globeX,
        globeY,
        globeR,
        scopeX,
        scopeY,
        scopeR,
        oscX,
        oscY,
        oscW,
        oscH,
      };
    }
  }

  public hitTestObservatory(px: number, py: number): ProjectedObservatory | null {
    let best: ProjectedObservatory | null = null;
    let bestDist = 30; // Generous 30px hit radius for touch & mouse
    for (const p of this.projected) {
      if (!p.visible) continue;
      const d = Math.hypot(px - p.x, py - p.y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }

  public isInsideGlobe(px: number, py: number): boolean {
    const d = Math.hypot(px - this.layout.globeX, py - this.layout.globeY);
    return d <= this.layout.globeR * 1.08;
  }

  public render(sim: EventHorizonSim): void {
    const ctx = this.ctx;
    const { width, height } = this.layout;

    // 1. Pitch-black deep space background
    ctx.fillStyle = '#04060a';
    ctx.fillRect(0, 0, width, height);

    if (this.bgImg) {
      const imgRatio = this.bgImg.width / this.bgImg.height;
      const viewRatio = width / height;
      let dw = width;
      let dh = height;
      let dx = 0;
      let dy = 0;
      if (viewRatio > imgRatio) {
        dh = width / imgRatio;
        dy = (height - dh) * 0.5;
      } else {
        dw = height * imgRatio;
        dx = (width - dw) * 0.5;
      }
      ctx.save();
      ctx.globalAlpha = 0.62;
      ctx.drawImage(this.bgImg, dx, dy, dw, dh);
      ctx.restore();
    }

    // Subtle oscilloscope background graticule
    this.drawBackgroundGraticule(ctx, width, height);

    // 2. Global Observatory Array (Rotating Earth)
    this.projected = sim.projectObservatories(this.layout.globeX, this.layout.globeY, this.layout.globeR);
    this.drawEarthArray(ctx, sim);

    // 3. Interferometry Black Hole Scope
    this.drawBlackHoleScope(ctx, sim);

    // 4. Live Optics Wave Oscilloscope
    if (sim.screen !== 'title') {
      this.drawOscilloscope(ctx, sim);
    }
  }

  private drawBackgroundGraticule(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 174, 66, 0.045)';
    ctx.lineWidth = 1;
    const step = 48;
    ctx.beginPath();
    for (let x = (w % step) * 0.5; x < w; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = (h % step) * 0.5; y < h; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawEarthArray(ctx: CanvasRenderingContext2D, sim: EventHorizonSim): void {
    const { globeX: cx, globeY: cy, globeR: r } = this.layout;

    ctx.save();

    // Outer atmospheric halo
    const halo = ctx.createRadialGradient(cx, cy, r * 0.85, cx, cy, r * 1.22);
    halo.addColorStop(0, 'rgba(56, 232, 255, 0.14)');
    halo.addColorStop(0.55, 'rgba(255, 148, 36, 0.06)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.22, 0, Math.PI * 2);
    ctx.fill();

    // Earth sphere base fill
    const sphereGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    sphereGrad.addColorStop(0, '#101d2e');
    sphereGrad.addColorStop(0.65, '#070f1a');
    sphereGrad.addColorStop(1, '#03060c');
    ctx.fillStyle = sphereGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Clip interior for graticule & continents
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
    ctx.clip();

    // Latitude lines
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.11)';
    ctx.lineWidth = 1;
    for (let lat = -60; lat <= 60; lat += 30) {
      const y = cy - Math.sin((lat * Math.PI) / 180) * r;
      const halfW = Math.cos((lat * Math.PI) / 180) * r;
      ctx.beginPath();
      ctx.moveTo(cx - halfW, y);
      ctx.lineTo(cx + halfW, y);
      ctx.stroke();
    }

    // Longitude meridians rotating with earthAngle
    for (let i = 0; i < 12; i++) {
      const lon = (i * Math.PI) / 6 + sim.earthAngle;
      const cosL = Math.cos(lon);
      ctx.strokeStyle = cosL > 0 ? 'rgba(56, 232, 255, 0.13)' : 'rgba(56, 232, 255, 0.04)';
      ctx.beginPath();
      for (let latDeg = -85; latDeg <= 85; latDeg += 10) {
        const latR = (latDeg * Math.PI) / 180;
        const px = cx + Math.cos(latR) * Math.sin(lon) * r;
        const py = cy - Math.sin(latR) * r;
        if (latDeg === -85) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Continent polygons
    const toRad = Math.PI / 180;
    ctx.fillStyle = 'rgba(255, 165, 64, 0.12)';
    ctx.strokeStyle = 'rgba(255, 180, 78, 0.34)';
    ctx.lineWidth = 1.25;
    for (const poly of CONTINENT_POLYGONS) {
      let visibleCount = 0;
      const pts: Array<{ x: number; y: number; z: number }> = [];
      for (const [lat, lon] of poly) {
        const latR = lat * toRad;
        const lonR = lon * toRad + sim.earthAngle;
        const z = Math.cos(latR) * Math.cos(lonR);
        if (z > -0.05) visibleCount++;
        pts.push({
          x: cx + Math.cos(latR) * Math.sin(lonR) * r,
          y: cy - Math.sin(latR) * r,
          z,
        });
      }
      if (visibleCount < 2) continue;
      ctx.beginPath();
      let started = false;
      for (const pt of pts) {
        if (pt.z < -0.15) {
          started = false;
          continue;
        }
        if (!started) {
          ctx.moveTo(pt.x, pt.y);
          started = true;
        } else {
          ctx.lineTo(pt.x, pt.y);
        }
      }
      if (started) {
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Stitched closure-phase triangle fills
    const projMap = new Map(this.projected.map((p) => [p.obs.id, p]));
    for (const [idA, idB, idC] of sim.stitchedTriangles) {
      const pA = projMap.get(idA);
      const pB = projMap.get(idB);
      const pC = projMap.get(idC);
      if (!pA || !pB || !pC || !pA.visible || !pB.visible || !pC.visible) continue;
      ctx.fillStyle = 'rgba(255, 196, 68, 0.13)';
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.lineTo(pC.x, pC.y);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore(); // End globe clip

    // Crisp rim ring with degree tick marks
    ctx.strokeStyle = 'rgba(255, 178, 72, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Draw Active VLBI Baselines
    const pulseT = (sim.elapsedTime * 0.75) % 1;
    for (const link of sim.links) {
      const pA = projMap.get(link.a);
      const pB = projMap.get(link.b);
      if (!pA || !pB) continue;
      const bothVisible = pA.visible && pB.visible;
      const alpha = bothVisible ? 0.92 : 0.25;

      // Slight outward geodesic arc curvature
      const midX = (pA.x + pB.x) * 0.5;
      const midY = (pA.y + pB.y) * 0.5;
      const dx = midX - cx;
      const dy = midY - cy;
      const ctrlX = midX + dx * 0.18;
      const ctrlY = midY + dy * 0.18;

      ctx.save();
      ctx.strokeStyle = link.stitched
        ? `rgba(255, 200, 70, ${alpha})`
        : `rgba(56, 232, 255, ${alpha})`;
      ctx.lineWidth = link.stitched ? 2.8 : 2.0;
      ctx.shadowColor = link.stitched ? '#ffb732' : '#38e8ff';
      ctx.shadowBlur = bothVisible ? 10 : 0;
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.quadraticCurveTo(ctrlX, ctrlY, pB.x, pB.y);
      ctx.stroke();

      // Atomic-clock sync pulse traveling along baseline
      if (bothVisible) {
        const inv = 1 - pulseT;
        const px = inv * inv * pA.x + 2 * inv * pulseT * ctrlX + pulseT * pulseT * pB.x;
        const py = inv * inv * pA.y + 2 * inv * pulseT * ctrlY + pulseT * pulseT * pB.y;
        ctx.fillStyle = link.stitched ? '#fff5cc' : '#c6fbff';
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Active drag-to-link rubberband line
    if (this.dragFromObsId) {
      const from = projMap.get(this.dragFromObsId);
      if (from) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 210, 100, 0.85)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(this.dragPointerX, this.dragPointerY);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Draw Observatory Nodes
    const linkedIds = new Set<string>();
    for (const l of sim.links) {
      linkedIds.add(l.a);
      linkedIds.add(l.b);
    }

    for (const p of this.projected) {
      if (!p.visible) continue;
      const isSelected = sim.selectedObsId === p.obs.id || this.dragFromObsId === p.obs.id;
      const isHovered = sim.hoveredObsId === p.obs.id;
      const isLinked = linkedIds.has(p.obs.id);

      // Tutorial pulse spotlight on ALMA & LMT for step 0
      const isTutorialTarget =
        sim.screen === 'playing' &&
        sim.tutorial.active &&
        sim.tutorial.step === 0 &&
        (p.obs.id === 'alma' || p.obs.id === 'lmt');

      const nodeR = isSelected || isHovered ? 13 : 10;

      ctx.save();
      if (isTutorialTarget || isSelected) {
        const pulseR = nodeR + 6 + Math.sin(sim.elapsedTime * 6) * 4;
        ctx.strokeStyle = isSelected ? '#38e8ff' : '#ffb838';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, pulseR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Node backdrop circle
      ctx.fillStyle = isSelected ? '#15374a' : isLinked ? '#2a1d0b' : '#0b1524';
      ctx.strokeStyle = isSelected ? '#38e8ff' : isLinked ? '#ffb838' : '#7ac8e0';
      ctx.lineWidth = isSelected || isHovered ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, nodeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Dish icon inside node
      if (this.dishImg) {
        const iconSize = nodeR * 1.65;
        ctx.drawImage(this.dishImg, p.x - iconSize * 0.5, p.y - iconSize * 0.5, iconSize, iconSize);
      } else {
        ctx.fillStyle = '#ffb838';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crisp station code label pill
      ctx.font = '700 11px "ChakraPetch", monospace';
      const label = p.obs.code;
      const tw = ctx.measureText(label).width;
      const lx = p.x - tw * 0.5 - 4;
      const ly = p.y + nodeR + 4;
      ctx.fillStyle = 'rgba(4, 7, 14, 0.84)';
      ctx.strokeStyle = isLinked ? 'rgba(255, 184, 56, 0.65)' : 'rgba(122, 200, 224, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(lx, ly, tw + 8, 15, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isLinked ? '#ffd27a' : '#d6f4ff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, p.x, ly + 8);
      ctx.restore();
    }

    // Globe title caption (omit on ultra-short landscape or compact portrait viewports)
    if (!this.layout.isPortrait && this.layout.height >= 450) {
      ctx.save();
      ctx.font = '700 12px "ChakraPetch", sans-serif';
      ctx.fillStyle = 'rgba(255, 204, 120, 0.85)';
      ctx.textAlign = 'center';
      ctx.fillText('GLOBAL OBSERVATORY ARRAY (VLBI)', cx, cy - r - 12);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawBlackHoleScope(ctx: CanvasRenderingContext2D, sim: EventHorizonSim): void {
    const { scopeX: cx, scopeY: cy, scopeR: r } = this.layout;
    const cfg = sim.getTarget();

    // On title screen, showcase crisp iconic glowing amber ring!
    const covNorm = sim.screen === 'title' ? 1 : sim.uvCoverage / 100;
    const clarityNorm = sim.screen === 'title' ? 1 : sim.signalClarity / 100;
    const noiseNorm = sim.screen === 'title' ? 0 : sim.phaseNoise / 100;

    // 1. Render black hole accretion ring onto offscreen 240x240 buffer
    this.renderBlackHoleBuffer(sim, covNorm, clarityNorm, noiseNorm);

    ctx.save();

    // Scope circular housing
    ctx.fillStyle = '#030407';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Clip to scope circle
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.clip();

    // Dynamic atmospheric blur & phase jitter
    const blurPx =
      sim.focusLocked || sim.screen === 'title'
        ? 0.5
        : Math.max(0.8, (1 - covNorm) * 11 + noiseNorm * 9);

    ctx.save();
    ctx.filter = `blur(${blurPx.toFixed(1)}px)`;

    // Main reconstructed black hole image
    const jitterX = noiseNorm > 0.25 ? Math.sin(sim.elapsedTime * 37) * noiseNorm * 5 : 0;
    const jitterY = noiseNorm > 0.25 ? Math.cos(sim.elapsedTime * 29) * noiseNorm * 4 : 0;
    ctx.drawImage(this.bhCanvas, cx - r + jitterX, cy - r + jitterY, r * 2, r * 2);

    // Phase-noise ghosting (double-vision interferometry phase error!)
    if (noiseNorm > 0.22 && !sim.focusLocked && sim.screen !== 'title') {
      ctx.globalAlpha = Math.min(0.45, noiseNorm * 0.5);
      const offset = noiseNorm * 14;
      ctx.drawImage(
        this.bhCanvas,
        cx - r + Math.cos(sim.elapsedTime * 6) * offset,
        cy - r + Math.sin(sim.elapsedTime * 5) * offset,
        r * 2,
        r * 2
      );
    }
    ctx.restore();

    // Subtle UV-Coverage virtual lens overlay tracks
    if (sim.showUvOverlay && sim.screen !== 'title') {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 232, 255, 0.14)';
      ctx.lineWidth = 1;
      for (const ringFrac of [0.35, 0.65, 0.92]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * ringFrac, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Plot swept UV points
      for (let i = 0; i < sim.uvPoints.length; i++) {
        const pt = sim.uvPoints[i];
        ctx.fillStyle = pt.stitched
          ? 'rgba(255, 206, 84, 0.45)'
          : 'rgba(56, 232, 255, 0.36)';
        ctx.fillRect(cx + pt.u * r * 0.9 - 1.2, cy - pt.v * r * 0.9 - 1.2, 2.4, 2.4);
      }
      ctx.restore();
    }

    // Focus Lock white-gold snap flash
    if (sim.focusFlashTimer > 0) {
      ctx.fillStyle = `rgba(255, 224, 150, ${(sim.focusFlashTimer / 1.4) * 0.45})`;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }

    ctx.restore(); // End scope clip

    // Oscilloscope reticle rim & crosshair ticks
    ctx.strokeStyle = sim.focusLocked
      ? '#34f59a'
      : 'rgba(255, 178, 72, 0.55)';
    ctx.lineWidth = sim.focusLocked ? 2.5 : 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Outer compass ticks
    ctx.strokeStyle = 'rgba(255, 178, 72, 0.35)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI * 2) / 24;
      const inner = i % 6 === 0 ? r - 8 : r - 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * (r + 3), cy + Math.sin(a) * (r + 3));
      ctx.stroke();
    }

    // Scope caption
    if (!this.layout.isPortrait && this.layout.height >= 450) {
      ctx.font = '700 12px "ChakraPetch", sans-serif';
      ctx.fillStyle = sim.focusLocked ? '#34f59a' : 'rgba(255, 204, 120, 0.85)';
      ctx.textAlign = 'center';
      const statusText =
        sim.screen === 'title'
          ? 'EVENT HORIZON INTERFEROMETRY'
          : sim.focusLocked
            ? `${cfg.name} — SHARP FOCUS LOCKED`
            : `${cfg.name} RECONSTRUCTION (${cfg.distanceLabel})`;
      ctx.fillText(statusText, cx, cy - r - 12);
    }

    ctx.restore();
  }

  private renderBlackHoleBuffer(
    sim: EventHorizonSim,
    covNorm: number,
    clarityNorm: number,
    noiseNorm: number
  ): void {
    const bctx = this.bhCtx;
    const size = this.bhCanvas.width;
    const half = size * 0.5;
    const cfg = sim.getTarget();

    bctx.clearRect(0, 0, size, size);
    bctx.fillStyle = '#020306';
    bctx.fillRect(0, 0, size, size);

    // Overall visibility rises as baselines collect UV samples (keep faint glow at 0% so player sees target!)
    const ringStrength = 0.25 + covNorm * 0.75;
    const ringR = size * 0.255;

    // 1. Soft outer amber plasma halo
    const outerGlow = bctx.createRadialGradient(half, half, ringR * 0.55, half, half, ringR * 1.9);
    outerGlow.addColorStop(0, `rgba(255, 118, 18, ${0.42 * ringStrength})`);
    outerGlow.addColorStop(0.5, `rgba(210, 68, 8, ${0.22 * ringStrength})`);
    outerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    bctx.fillStyle = outerGlow;
    bctx.beginPath();
    bctx.arc(half, half, ringR * 1.9, 0, Math.PI * 2);
    bctx.fill();

    // 2. Doppler-beamed accretion ring segments (72 smooth luminous plasma puffs)
    bctx.save();
    bctx.globalCompositeOperation = 'lighter';
    const segments = 72;
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const doppler = 0.42 + 0.58 * (0.5 + 0.5 * Math.cos(a - cfg.dopplerAngleRad));

      // Sgr A* fast-orbiting plasma hot-spots!
      let hotspot = 0;
      if (cfg.flickerSpeed > 0) {
        const orbit = sim.elapsedTime * cfg.flickerSpeed;
        const h1 = Math.max(0, Math.cos(a - orbit)) ** 6;
        const h2 = Math.max(0, Math.cos(a - orbit * 0.72 + 2.1)) ** 5;
        const h3 = Math.max(0, Math.cos(a - orbit * 1.15 + 4.3)) ** 7;
        hotspot = (h1 * 0.7 + h2 * 0.55 + h3 * 0.5) * (0.6 + 0.4 * clarityNorm);
      }

      // Low-UV coverage creates uneven patchy gaps around the ring
      const gapMask =
        covNorm >= 0.85
          ? 1
          : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(a * 3 + sim.earthAngle * 2));

      const intensity = Math.min(1.35, (doppler * 0.78 + hotspot) * ringStrength * gapMask);
      const px = half + Math.cos(a) * ringR;
      const py = half + Math.sin(a) * ringR;
      const puffR = size * (0.095 + (1 - clarityNorm) * 0.045);

      const g = bctx.createRadialGradient(px, py, 0, px, py, puffR);
      g.addColorStop(0, `rgba(255, 240, 195, ${Math.min(1, intensity * 0.55)})`);
      g.addColorStop(0.4, `rgba(255, 146, 26, ${Math.min(1, intensity * 0.42)})`);
      g.addColorStop(1, 'rgba(180, 42, 0, 0)');
      bctx.fillStyle = g;
      bctx.beginPath();
      bctx.arc(px, py, puffR, 0, Math.PI * 2);
      bctx.fill();
    }

    // Crisp inner photon ring when clarity & coverage are high
    const photonAlpha = Math.max(0, (covNorm * clarityNorm - 0.35) * 1.15);
    if (photonAlpha > 0.02) {
      bctx.strokeStyle = `rgba(255, 242, 200, ${Math.min(0.95, photonAlpha)})`;
      bctx.lineWidth = 2.2;
      bctx.beginPath();
      bctx.arc(half, half, ringR * 0.84, 0, Math.PI * 2);
      bctx.stroke();
    }
    bctx.restore();

    // 3. Pitch-black Event Horizon Shadow in the center
    const shadowR = ringR * 0.76;
    const shadowGrad = bctx.createRadialGradient(half, half, shadowR * 0.68, half, half, shadowR * 1.08);
    shadowGrad.addColorStop(0, '#010103');
    shadowGrad.addColorStop(0.82, 'rgba(2, 2, 5, 0.96)');
    shadowGrad.addColorStop(1, 'rgba(2, 2, 5, 0)');
    bctx.fillStyle = shadowGrad;
    bctx.beginPath();
    bctx.arc(half, half, shadowR * 1.08, 0, Math.PI * 2);
    bctx.fill();

    // 4. Atmospheric static speckle if noise is high
    if (noiseNorm > 0.3 && !sim.focusLocked && sim.screen !== 'title') {
      bctx.fillStyle = `rgba(255, 170, 60, ${noiseNorm * 0.16})`;
      const speckCount = Math.floor(noiseNorm * 35);
      for (let i = 0; i < speckCount; i++) {
        const sx = ((Math.sin(i * 78.23 + sim.elapsedTime * 19) * 0.5 + 0.5) * size) | 0;
        const sy = ((Math.cos(i * 45.17 + sim.elapsedTime * 23) * 0.5 + 0.5) * size) | 0;
        bctx.fillRect(sx, sy, 3, 2);
      }
    }
  }

  private drawOscilloscope(ctx: CanvasRenderingContext2D, sim: EventHorizonSim): void {
    const { oscX: x, oscY: y, oscW: w, oscH: h } = this.layout;
    const noiseNorm = sim.phaseNoise / 100;

    ctx.save();
    // Dark oscilloscope frame
    ctx.fillStyle = 'rgba(5, 9, 16, 0.88)';
    ctx.strokeStyle = 'rgba(255, 178, 72, 0.38)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    // Split oscilloscope into left 58% Phase Waveform and right 42% Spectral Band Window
    const waveW = w * 0.57;
    const specX = x + waveW + 8;
    const specW = w - waveW - 14;

    // Graticule lines inside waveform panel
    ctx.strokeStyle = 'rgba(255, 178, 72, 0.1)';
    ctx.lineWidth = 1;
    const midY = y + h * 0.54;
    ctx.beginPath();
    ctx.moveTo(x + 8, midY);
    ctx.lineTo(x + waveW - 4, midY);
    ctx.moveTo(x + waveW + 2, y + 6);
    ctx.lineTo(x + waveW + 2, y + h - 6);
    ctx.stroke();

    // Ideal reference carrier wave (faint amber dashed)
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 196, 86, 0.3)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    const amp = h * 0.27;
    for (let px = 0; px <= waveW - 14; px += 4) {
      const t = (px / (waveW - 14)) * Math.PI * 4 - sim.elapsedTime * 3.8;
      const wy = midY + Math.sin(t) * amp;
      if (px === 0) ctx.moveTo(x + 8 + px, wy);
      else ctx.lineTo(x + 8 + px, wy);
    }
    ctx.stroke();
    ctx.restore();

    // Live incoming radio signal wave (jittered by atmospheric phase noise)
    ctx.save();
    const isClean = sim.signalClarity >= sim.getTarget().targetClarity;
    ctx.strokeStyle = isClean ? '#34f59a' : noiseNorm > 0.55 ? '#ff5e3a' : '#ffb838';
    ctx.lineWidth = 2.0;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 6;
    ctx.beginPath();
    for (let px = 0; px <= waveW - 14; px += 3) {
      const frac = px / (waveW - 14);
      const t = frac * Math.PI * 4 - sim.elapsedTime * 3.8;
      const phaseJitter = Math.sin(frac * 29 + sim.elapsedTime * 17) * noiseNorm * 1.45;
      const staticBump = Math.sin(frac * 73 - sim.elapsedTime * 41) * noiseNorm * amp * 0.62;
      const wy = midY + Math.sin(t + phaseJitter) * amp + staticBump;
      if (px === 0) ctx.moveTo(x + 8 + px, wy);
      else ctx.lineTo(x + 8 + px, wy);
    }
    ctx.stroke();
    ctx.restore();

    // Waveform header
    ctx.font = '700 10px "ChakraPetch", sans-serif';
    ctx.fillStyle = 'rgba(255, 210, 140, 0.82)';
    ctx.textAlign = 'left';
    ctx.fillText('PHASE OSCILLOSCOPE', x + 10, y + 14);

    // Right side: Spectral Band Atmospheric Window Analyzer (200 - 360 GHz)
    ctx.fillStyle = 'rgba(56, 232, 255, 0.85)';
    ctx.fillText('SPECTRAL WINDOW (GHz)', specX + 2, y + 14);

    const barTop = y + 22;
    const barH = h - 32;
    const minF = 200;
    const maxF = 360;
    const optNorm = (sim.optimalFreq - minF) / (maxF - minF);
    const tuneNorm = (sim.tunedFreq - minF) / (maxF - minF);

    // Draw clean green atmospheric window zone
    const winCenter = specX + optNorm * specW;
    const winW = Math.max(16, specW * 0.16);
    ctx.fillStyle = 'rgba(52, 245, 154, 0.22)';
    ctx.strokeStyle = 'rgba(52, 245, 154, 0.7)';
    ctx.lineWidth = 1;
    ctx.fillRect(Math.max(specX, winCenter - winW * 0.5), barTop, winW, barH);
    ctx.strokeRect(Math.max(specX, winCenter - winW * 0.5), barTop, winW, barH);

    // Atmospheric noise bars across frequencies
    const bins = 18;
    const binW = specW / bins;
    for (let i = 0; i < bins; i++) {
      const f = minF + ((i + 0.5) / bins) * (maxF - minF);
      const dist = Math.abs(f - sim.optimalFreq);
      const barFrac = Math.min(0.95, 0.14 + (dist / 65) * 0.72 + Math.sin(i * 2.1 + sim.elapsedTime * 3) * 0.08);
      const bh = barFrac * barH;
      ctx.fillStyle = dist < 14 ? 'rgba(52, 245, 154, 0.65)' : 'rgba(255, 120, 48, 0.45)';
      ctx.fillRect(specX + i * binW + 1, barTop + barH - bh, Math.max(2, binW - 2), bh);
    }

    // Player's current tuned frequency needle
    const tuneX = specX + Math.max(0, Math.min(1, tuneNorm)) * specW;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tuneX, barTop - 2);
    ctx.lineTo(tuneX, barTop + barH + 2);
    ctx.stroke();

    ctx.restore();
  }
}
