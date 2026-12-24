import { computeCosmology, segmentStretchFactor } from './cosmology';
import type {
  DensityWave,
  FloatingCue,
  MetricMarker,
  Particle,
  ShockwaveRing,
} from './types';

export interface RenderState {
  width: number;
  height: number;
  time: number;
  progress: number;
  photonX: number;
  photonY: number;
  boostTimer: number;
  dragTimer: number;
  slowMoFactor: number;
  scrollDistance: number;
  resonanceWindow: number;
  waves: DensityWave[];
  shockwaves: ShockwaveRing[];
  particles: Particle[];
  cues: FloatingCue[];
  markers: MetricMarker[];
  isTitle: boolean;
}

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
  speed: number;
  hue: string;
}

export class CosmicRenderer {
  private bgImage: HTMLImageElement | null = null;
  private bgReady = false;
  private stars: Star[] = [];

  constructor() {
    this.initStars();
    const img = new Image();
    img.src = 'assets/bg_cosmos.png';
    img.onload = () => {
      this.bgImage = img;
      this.bgReady = true;
    };
  }

  private initStars(): void {
    // Deterministic starfield for crisp depth
    let seed = 138465;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const hues = ['#dbe7ff', '#9be9ff', '#ffe29a', '#bfa9ff'];
    for (let i = 0; i < 85; i++) {
      this.stars.push({
        x: rand(),
        y: rand(),
        r: 0.7 + rand() * 1.6,
        alpha: 0.25 + rand() * 0.65,
        speed: 0.008 + rand() * 0.025,
        hue: hues[Math.floor(rand() * hues.length)],
      });
    }
  }

  public render(ctx: CanvasRenderingContext2D, s: RenderState): void {
    const { width: w, height: h, time, progress } = s;
    const cosmo = computeCosmology(progress);

    // 1. Deep-indigo cosmic background + parallax nebula plate
    this.drawBackdrop(ctx, s);

    // 2. Logarithmic Horizon-Sphere vector arcs
    this.drawHorizonSphere(ctx, s, cosmo.comovingGly, cosmo.stretchRatio);

    // 3. Stretching Rubber-Sheet Metric & Cosmic Number Line
    this.drawRubberSheetMetric(ctx, s, cosmo.lightTravelGyr, cosmo.comovingGly);

    // 4. Approaching Cosmic Density Waves
    this.drawDensityWaves(ctx, s);

    // 5. Vibrant Indigo Shockwave Rings
    this.drawShockwaves(ctx, s.shockwaves);

    // 6. Luminous Particles
    this.drawParticles(ctx, s.particles);

    // 7. Ancient CMB Photon + Redshifting Electromagnetic Wave Trail
    this.drawPhoton(ctx, s);

    // 8. Floating Timing/Score Cues
    this.drawFloatingCues(ctx, s.cues);

    // 9. Subtle slow-motion indigo vignette when easing into a milestone
    if (s.slowMoFactor < 0.85 && !s.isTitle) {
      const intensity = (1 - s.slowMoFactor) * 0.35;
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
      grad.addColorStop(0, 'rgba(20, 26, 74, 0)');
      grad.addColorStop(1, `rgba(62, 52, 180, ${intensity.toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Subtle boost speed lines at screen edges
    if (s.boostTimer > 0.02) {
      this.drawBoostLines(ctx, w, h, s.boostTimer, time);
    }
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, s: RenderState): void {
    const { width: w, height: h, scrollDistance, time } = s;

    // Rich deep-indigo base gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#050817');
    bgGrad.addColorStop(0.5, '#0b1030');
    bgGrad.addColorStop(1, '#060a1e');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Parallax seamless cosmic nebula plate
    if (this.bgReady && this.bgImage) {
      const img = this.bgImage;
      const scale = Math.max(h / img.height, 1);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const offset = -((scrollDistance * 0.12) % drawW);
      ctx.save();
      ctx.globalAlpha = 0.55;
      for (let x = offset - drawW; x < w + drawW; x += drawW) {
        ctx.drawImage(img, x, (h - drawH) * 0.5, drawW, drawH);
      }
      ctx.restore();
    }

    // Crisp drifting starlight
    for (const st of this.stars) {
      const sx = ((st.x * w - scrollDistance * st.speed * 1.4) % w + w) % w;
      const sy = st.y * h;
      const twinkle = 0.72 + 0.28 * Math.sin(time * 2.4 + st.x * 40);
      ctx.fillStyle = st.hue;
      ctx.globalAlpha = st.alpha * twinkle;
      ctx.beginPath();
      ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawHorizonSphere(
    ctx: CanvasRenderingContext2D,
    s: RenderState,
    comovingGly: number,
    stretchRatio: number,
  ): void {
    const { width: w, height: h, photonX, photonY, time } = s;
    const minDim = Math.min(w, h);

    ctx.save();

    // Logarithmic concentric horizon arcs radiating around the observer/photon sphere
    const centerX = photonX;
    const centerY = photonY;
    const maxRadius = Math.hypot(w, h) * 0.88;
    const ringCount = 6;

    for (let i = 1; i <= ringCount; i++) {
      // Logarithmic spacing of horizon-sphere shells
      const frac = Math.pow(i / ringCount, 1.38);
      const pulse = Math.sin(time * 0.8 - i * 0.7) * 4;
      const r = minDim * 0.14 + frac * maxRadius * 0.68 + pulse;

      ctx.strokeStyle = i % 2 === 0
        ? 'rgba(116, 138, 255, 0.13)'
        : 'rgba(87, 232, 255, 0.09)';
      ctx.lineWidth = i === ringCount - 1 ? 1.5 : 1;
      ctx.setLineDash(i % 2 === 0 ? [] : [5, 8]);
      ctx.beginPath();
      ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Outer cosmological horizon dome arc on the right (representing the 46.5 Gly sphere)
    const domeR = Math.max(w * 0.62, h * 0.72);
    const domeCx = photonX - domeR * 0.18;
    ctx.strokeStyle = 'rgba(140, 124, 255, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(domeCx, photonY, domeR, -0.58, 0.58);
    ctx.stroke();

    // Subtle angular tick marks on the horizon sphere arc
    ctx.strokeStyle = 'rgba(130, 224, 255, 0.28)';
    ctx.lineWidth = 1.2;
    for (let a = -0.52; a <= 0.52; a += 0.065) {
      const len = Math.abs(a) < 0.03 ? 14 : 7;
      const x1 = domeCx + Math.cos(a) * (domeR - len);
      const y1 = photonY + Math.sin(a) * (domeR - len);
      const x2 = domeCx + Math.cos(a) * (domeR + 2);
      const y2 = photonY + Math.sin(a) * (domeR + 2);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Subtle radial coordinate lines
    ctx.strokeStyle = 'rgba(104, 128, 255, 0.06)';
    ctx.lineWidth = 1;
    const spokes = 12;
    for (let i = 0; i < spokes; i++) {
      const ang = (i / spokes) * Math.PI * 2 + time * 0.015;
      ctx.beginPath();
      ctx.moveTo(centerX + Math.cos(ang) * 42, centerY + Math.sin(ang) * 42);
      ctx.lineTo(centerX + Math.cos(ang) * maxRadius, centerY + Math.sin(ang) * maxRadius);
      ctx.stroke();
    }

    // Subtle horizon sphere label in background right
    if (!s.isTitle && w > 520) {
      ctx.fillStyle = 'rgba(155, 178, 255, 0.36)';
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(
        `HORIZON SPHERE • R = ${comovingGly.toFixed(1)} Gly (${stretchRatio.toFixed(2)}×)`,
        w - 22,
        photonY - Math.min(130, h * 0.25),
      );
    }

    ctx.restore();
  }

  private drawRubberSheetMetric(
    ctx: CanvasRenderingContext2D,
    s: RenderState,
    lightTravelGyr: number,
    comovingGly: number,
  ): void {
    const { width: w, height: h, photonX, photonY, progress, waves, markers } = s;
    const bandHalf = Math.min(108, h * 0.2);

    ctx.save();

    // Helper: compute vertical rubber-sheet warp caused by nearby density waves
    const waveWarpAtX = (screenX: number): number => {
      let warp = 0;
      for (const wave of waves) {
        const wx = photonX + wave.relX;
        const dist = screenX - wx;
        if (Math.abs(dist) < 140) {
          const norm = dist / 140;
          const envelope = Math.exp(-norm * norm * 4.5);
          warp += Math.sin(norm * Math.PI * 2.2) * wave.amplitude * envelope;
        }
      }
      return warp;
    };

    // Draw horizontal rubber-sheet spacetime rails (curved around density waves)
    const railOffsets = [-1, -0.5, 0, 0.5, 1];
    for (const frac of railOffsets) {
      const baseY = photonY + frac * bandHalf;
      const isCenter = frac === 0;
      ctx.beginPath();
      const stepX = 16;
      for (let x = 0; x <= w + stepX; x += stepX) {
        const warp = waveWarpAtX(x) * (isCenter ? 0.35 : 0.9);
        const y = baseY + warp * (frac === 0 ? 1 : Math.sign(frac));
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      if (isCenter) {
        const railGrad = ctx.createLinearGradient(0, baseY, w, baseY);
        railGrad.addColorStop(0, 'rgba(130, 114, 255, 0.28)');
        railGrad.addColorStop(Math.max(0.05, Math.min(0.95, photonX / w)), 'rgba(87, 232, 255, 0.85)');
        railGrad.addColorStop(1, 'rgba(110, 140, 255, 0.25)');
        ctx.strokeStyle = railGrad;
        ctx.lineWidth = 2.2;
      } else {
        ctx.strokeStyle = Math.abs(frac) === 1
          ? 'rgba(124, 146, 255, 0.26)'
          : 'rgba(98, 122, 240, 0.14)';
        ctx.lineWidth = 1.1;
      }
      ctx.stroke();
    }

    // Draw stretching vertical gridlines BEHIND the photon!
    // Each marker's distance behind photonX expands by segmentStretchFactor(marker.p, progress)
    const basePxPerUnit = Math.min(w * 0.42, 420);
    for (const m of markers) {
      if (m.p > progress + 0.002) continue;
      const dp = progress - m.p;
      const stretch = segmentStretchFactor(m.p, progress);
      const stretchedDistPx = dp * basePxPerUnit * stretch;
      const x = photonX - stretchedDistPx;
      if (x < -80 || x > w + 40) continue;

      const isMajor = m.gyr % 2 === 0 || m.gyr === 0;
      const topY = photonY - bandHalf - (isMajor ? 10 : 0);
      const botY = photonY + bandHalf + (isMajor ? 10 : 0);

      // Stretching glow intensifies as segment stretches wider
      const stretchNorm = Math.min(1, (stretch - 1) / 3.2);
      ctx.strokeStyle = isMajor
        ? `rgba(${Math.round(110 + 145 * stretchNorm)}, ${Math.round(180 + 32 * stretchNorm)}, 255, 0.5)`
        : `rgba(116, 142, 255, 0.24)`;
      ctx.lineWidth = isMajor ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(x, topY);
      ctx.lineTo(x, botY);
      ctx.stroke();

      // Pin dot on center rail
      ctx.fillStyle = isMajor ? '#ffd470' : '#7ea4ff';
      ctx.beginPath();
      ctx.arc(x, photonY, isMajor ? 3.5 : 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Crisp number-line label on major markers
      if (isMajor && x > 18 && x < photonX - 24) {
        ctx.fillStyle = 'rgba(206, 220, 255, 0.8)';
        ctx.font = '700 11px "Space Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(m.gyr === 0 ? 'CMB' : `${m.gyr} Gyr`, x, botY + 15);
        if (m.label && w > 540) {
          ctx.fillStyle = 'rgba(155, 178, 245, 0.62)';
          ctx.font = '400 10px "Chakra Petch", sans-serif';
          ctx.fillText(m.label, x, topY - 7);
        }
      }
    }

    // Draw unstretched upcoming gridlines AHEAD of the photon (uniform spacing before space stretches)
    const aheadSpacing = 62;
    const aheadOffset = (s.scrollDistance * 0.9) % aheadSpacing;
    for (let x = photonX + aheadSpacing - aheadOffset; x < w + 20; x += aheadSpacing) {
      if (x < photonX + 12) continue;
      const warp = waveWarpAtX(x);
      ctx.strokeStyle = 'rgba(110, 140, 255, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, photonY - bandHalf + warp * 0.6);
      ctx.lineTo(x, photonY + bandHalf - warp * 0.6);
      ctx.stroke();
    }

    // Draw Dual-Ruler Visual Bracket cleanly below the stretching grid & tick labels
    if (!s.isTitle && progress > 0.008) {
      const rulerY = photonY + bandHalf + 56;
      const maxSpan = Math.min(photonX - 22, w * 0.44);
      if (maxSpan > 80 && rulerY + 26 < h - 98) {
        const comovingPx = maxSpan * Math.min(1, 0.2 + progress * 0.8);
        const lightPx = comovingPx * Math.min(1, lightTravelGyr / Math.max(0.1, comovingGly));

        // Comoving stretched space bar (gold/indigo)
        const cLeft = photonX - comovingPx;
        ctx.strokeStyle = 'rgba(255, 212, 112, 0.85)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cLeft, rulerY + 10);
        ctx.lineTo(photonX, rulerY + 10);
        ctx.moveTo(cLeft, rulerY + 5);
        ctx.lineTo(cLeft, rulerY + 15);
        ctx.moveTo(photonX, rulerY + 5);
        ctx.lineTo(photonX, rulerY + 15);
        ctx.stroke();

        // Light-travel bar (cyan)
        const lLeft = photonX - lightPx;
        ctx.strokeStyle = 'rgba(87, 232, 255, 0.9)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(lLeft, rulerY - 4);
        ctx.lineTo(photonX, rulerY - 4);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = '700 11px "Space Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#57e8ff';
        ctx.fillText(`LIGHT: ${lightTravelGyr.toFixed(1)} Gly`, photonX, rulerY - 10);
        ctx.fillStyle = '#ffd470';
        ctx.fillText(`STRETCHED: ${comovingGly.toFixed(1)} Gly`, photonX, rulerY + 25);
      }
    }

    ctx.restore();
  }

  private drawDensityWaves(ctx: CanvasRenderingContext2D, s: RenderState): void {
    const { photonX, photonY, height: h, waves, resonanceWindow, time } = s;
    const waveHalfH = Math.min(138, h * 0.25);

    ctx.save();
    for (const wave of waves) {
      const wx = photonX + wave.relX;
      if (wx < -120 || wx > s.width + 140) continue;

      const dist = Math.abs(wave.relX);
      const inSweetSpot = wave.state === 'approaching' && dist <= resonanceWindow;
      const isBoosted = wave.state === 'boosted';
      const isMissed = wave.state === 'missed';

      // Glow aura behind the gravitational ripple
      const auraR = inSweetSpot ? 68 : 48;
      const auraGrad = ctx.createRadialGradient(wx, photonY, 4, wx, photonY, auraR);
      if (isBoosted) {
        auraGrad.addColorStop(0, 'rgba(87, 232, 255, 0.55)');
        auraGrad.addColorStop(1, 'rgba(87, 232, 255, 0)');
      } else if (isMissed) {
        auraGrad.addColorStop(0, 'rgba(255, 166, 92, 0.32)');
        auraGrad.addColorStop(1, 'rgba(255, 166, 92, 0)');
      } else if (inSweetSpot) {
        auraGrad.addColorStop(0, 'rgba(255, 222, 118, 0.55)');
        auraGrad.addColorStop(0.55, 'rgba(116, 96, 255, 0.28)');
        auraGrad.addColorStop(1, 'rgba(92, 72, 255, 0)');
      } else {
        auraGrad.addColorStop(0, 'rgba(140, 108, 255, 0.36)');
        auraGrad.addColorStop(1, 'rgba(92, 72, 255, 0)');
      }
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(wx, photonY, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Triple curved gravitational wavefront arcs
      const layers = [-10, 0, 10];
      for (let i = 0; i < layers.length; i++) {
        const offset = layers[i];
        const isMain = i === 1;
        ctx.beginPath();
        for (let dy = -waveHalfH; dy <= waveHalfH; dy += 8) {
          const norm = dy / waveHalfH;
          const curve = -Math.cos(norm * Math.PI * 0.5) * 24;
          const ripple = Math.sin(norm * 7 + time * 6) * 3.5;
          const px = wx + offset + curve + ripple;
          const py = photonY + dy;
          if (dy === -waveHalfH) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }

        if (isBoosted) {
          ctx.strokeStyle = isMain ? 'rgba(120, 245, 255, 0.85)' : 'rgba(140, 130, 255, 0.3)';
        } else if (isMissed) {
          ctx.strokeStyle = isMain ? 'rgba(255, 162, 92, 0.5)' : 'rgba(255, 162, 92, 0.18)';
        } else if (inSweetSpot) {
          ctx.strokeStyle = isMain ? '#ffd873' : 'rgba(87, 232, 255, 0.6)';
        } else {
          ctx.strokeStyle = isMain ? 'rgba(176, 152, 255, 0.88)' : 'rgba(116, 148, 255, 0.34)';
        }
        ctx.lineWidth = isMain ? (inSweetSpot ? 3.4 : 2.6) : 1.2;
        ctx.stroke();
      }

      // Resonance target ring on the photon rail
      if (wave.state === 'approaching') {
        const ringR = inSweetSpot ? 24 + Math.sin(time * 22) * 3 : 18;
        ctx.strokeStyle = inSweetSpot ? '#ffd873' : 'rgba(87, 232, 255, 0.72)';
        ctx.lineWidth = inSweetSpot ? 2.8 : 1.8;
        ctx.beginPath();
        ctx.arc(wx, photonY, ringR, 0, Math.PI * 2);
        ctx.stroke();

        if (inSweetSpot) {
          ctx.fillStyle = '#ffd873';
          ctx.font = '700 12px "Chakra Petch", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('BOOST!', wx, photonY - 34);
        }
      }
    }
    ctx.restore();
  }

  private drawPhoton(ctx: CanvasRenderingContext2D, s: RenderState): void {
    const { photonX, photonY, time, progress, boostTimer, dragTimer } = s;

    ctx.save();

    // 1. Oscillating electromagnetic wave trail behind the photon
    // Wavelength visually stretches as cosmic progress increases (cosmological redshift!)
    const trailLen = Math.min(photonX - 10, 260 + boostTimer * 120);
    const baseWavelength = 22 + progress * 34; // stretches from compact cyan wave to elongated golden wave!

    ctx.beginPath();
    for (let dx = 0; dx <= trailLen; dx += 4) {
      const t = dx / trailLen;
      const amp = (1 - t) * (12 + boostTimer * 9);
      const localWl = baseWavelength * (1 + t * 0.55);
      const y = photonY + Math.sin((dx / localWl) * Math.PI * 2 - time * 14) * amp;
      const x = photonX - dx;
      if (dx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    const waveGrad = ctx.createLinearGradient(photonX, photonY, photonX - trailLen, photonY);
    waveGrad.addColorStop(0, boostTimer > 0.05 ? '#ffffff' : '#6cf0ff');
    waveGrad.addColorStop(0.35, '#ffd470');
    waveGrad.addColorStop(0.75, 'rgba(146, 118, 255, 0.45)');
    waveGrad.addColorStop(1, 'rgba(92, 74, 255, 0)');
    ctx.strokeStyle = waveGrad;
    ctx.lineWidth = 2.6 + boostTimer * 1.6;
    ctx.stroke();

    // Secondary soft plasma tail
    const tailGrad = ctx.createLinearGradient(photonX, photonY, photonX - trailLen * 0.85, photonY);
    tailGrad.addColorStop(0, 'rgba(87, 232, 255, 0.55)');
    tailGrad.addColorStop(0.4, 'rgba(255, 212, 112, 0.25)');
    tailGrad.addColorStop(1, 'rgba(87, 232, 255, 0)');
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(photonX, photonY - 11 - boostTimer * 6);
    ctx.lineTo(photonX - trailLen * 0.85, photonY);
    ctx.lineTo(photonX, photonY + 11 + boostTimer * 6);
    ctx.closePath();
    ctx.fill();

    // 2. Outer radiant photon halo
    const haloR = 36 + boostTimer * 24 + Math.sin(time * 7) * 3;
    const haloGrad = ctx.createRadialGradient(photonX, photonY, 2, photonX, photonY, haloR);
    if (dragTimer > 0.05) {
      haloGrad.addColorStop(0, 'rgba(255, 224, 150, 0.95)');
      haloGrad.addColorStop(0.4, 'rgba(255, 156, 86, 0.45)');
      haloGrad.addColorStop(1, 'rgba(255, 120, 60, 0)');
    } else {
      haloGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      haloGrad.addColorStop(0.28, 'rgba(104, 240, 255, 0.72)');
      haloGrad.addColorStop(0.6, 'rgba(255, 212, 112, 0.28)');
      haloGrad.addColorStop(1, 'rgba(88, 76, 255, 0)');
    }
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(photonX, photonY, haloR, 0, Math.PI * 2);
    ctx.fill();

    // 3. Sleek vector navigator ring around photon
    ctx.save();
    ctx.translate(photonX, photonY);
    ctx.rotate(time * 1.4);
    ctx.strokeStyle = 'rgba(130, 236, 255, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 17 + boostTimer * 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 4. Crisp glowing cyan-gold core
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(photonX, photonY, 7.5 + boostTimer * 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffd470';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(photonX, photonY, 10.5 + boostTimer * 2.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  private drawShockwaves(ctx: CanvasRenderingContext2D, rings: ShockwaveRing[]): void {
    ctx.save();
    for (const r of rings) {
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
    ctx.save();
    for (const p of particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * a), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawFloatingCues(ctx: CanvasRenderingContext2D, cues: FloatingCue[]): void {
    ctx.save();
    ctx.textAlign = 'center';
    for (const c of cues) {
      const a = Math.min(1, (c.life / c.maxLife) * 1.6);
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = '700 18px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#060a1e';
      ctx.fillText(c.text, c.x + 1.5, c.y + 1.5);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);

      if (c.subtext) {
        ctx.font = '700 12px "Space Mono", monospace';
        ctx.fillStyle = '#d9e6ff';
        ctx.fillText(c.subtext, c.x, c.y + 17);
      }
    }
    ctx.restore();
  }

  private drawBoostLines(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    boostTimer: number,
    time: number,
  ): void {
    ctx.save();
    ctx.strokeStyle = `rgba(116, 224, 255, ${(boostTimer * 0.35).toFixed(3)})`;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      const y = ((i * 137 + time * 20) % h);
      const x = w - ((time * 900 + i * 240) % (w + 220));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 95, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}
