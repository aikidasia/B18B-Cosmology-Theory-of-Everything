import { BRIGHT_STARS, CONSTELLATIONS } from '../data/constellations';
import { MESSIER_CATALOG, TYPE_METADATA } from '../data/messierCatalog';
import { projectAltAzToDome, raDecToAltAz } from '../systems/astronomy';
import { MessierObject, ObjectStatus } from '../types';

export interface AtlasRenderState {
  lstHours: number;
  nightProgress: number;
  timeSec: number;
  reticleNx: number;
  reticleNy: number;
  slewTargetNx: number | null;
  slewTargetNy: number | null;
  lockedId: number | null;
  hoveredId: number | null;
  tutorialTargetId: number | null;
  statuses: Map<number, ObjectStatus>;
  showConstellations: boolean;
  showGrid: boolean;
}

export interface DomeGeometry {
  cx: number;
  cy: number;
  radius: number;
}

interface BgStar {
  ra: number;
  dec: number;
  size: number;
  alpha: number;
  phase: number;
}

export class SkyAtlasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 800;
  private height = 600;
  private dpr = 1;
  private dome: DomeGeometry = { cx: 400, cy: 300, radius: 260 };
  private bgStars: BgStar[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('SkyAtlas 2D context unavailable');
    this.ctx = ctx;

    // Generate 320 deterministic background field stars across the celestial sphere
    let seed = 17740110;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 320; i++) {
      const ra = rand() * 24;
      // Uniform-ish distribution on northern + mid-southern sky
      const u = rand() * 1.65 - 0.65;
      const dec = Math.asin(Math.max(-0.98, Math.min(0.98, u))) * (180 / Math.PI);
      this.bgStars.push({
        ra,
        dec,
        size: 0.6 + rand() * 1.15,
        alpha: 0.22 + rand() * 0.48,
        phase: rand() * Math.PI * 2,
      });
    }
  }

  public resize(cssWidth: number, cssHeight: number, dockRightPx: number, dockBottomPx: number, topSafePx: number): DomeGeometry {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(300, Math.round(cssWidth));
    this.height = Math.max(300, Math.round(cssHeight));
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);

    const availW = Math.max(220, this.width - dockRightPx - 28);
    const availH = Math.max(220, this.height - topSafePx - dockBottomPx - 20);
    const radius = Math.max(105, Math.min(availW, availH) * 0.475);
    const cx = 14 + availW / 2;
    const cy = topSafePx + 10 + availH / 2;

    this.dome = { cx, cy, radius };
    return this.dome;
  }

  public getDome(): DomeGeometry {
    return this.dome;
  }

  public screenToNorm(clientX: number, clientY: number): { nx: number; ny: number; inside: boolean } {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const nx = (sx - this.dome.cx) / this.dome.radius;
    const ny = (sy - this.dome.cy) / this.dome.radius;
    const dist = Math.hypot(nx, ny);
    return { nx, ny, inside: dist <= 1.04 };
  }

  public render(state: AtlasRenderState): void {
    const ctx = this.ctx;
    const { cx, cy, radius } = this.dome;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Deep astronomical slate backdrop with subtle dusk/dawn horizon mood
    const duskGlow = Math.max(0, 1 - state.nightProgress * 5.2);
    const dawnGlow = Math.max(0, (state.nightProgress - 0.8) * 5.0);
    const bgGrad = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, Math.max(this.width, this.height) * 0.85);
    bgGrad.addColorStop(0, '#0a1226');
    bgGrad.addColorStop(0.6, '#070c1a');
    bgGrad.addColorStop(1, '#040710');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle twilight rim glow on western (dusk) or eastern (dawn) horizon
    if (duskGlow > 0.01) {
      const wg = ctx.createRadialGradient(cx + radius * 0.92, cy, 10, cx + radius * 0.92, cy, radius * 0.7);
      wg.addColorStop(0, `rgba(215, 118, 72, ${(0.22 * duskGlow).toFixed(3)})`);
      wg.addColorStop(0.5, `rgba(110, 68, 130, ${(0.1 * duskGlow).toFixed(3)})`);
      wg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, this.width, this.height);
    }
    if (dawnGlow > 0.01) {
      const eg = ctx.createRadialGradient(cx - radius * 0.92, cy, 10, cx - radius * 0.92, cy, radius * 0.7);
      eg.addColorStop(0, `rgba(225, 148, 92, ${(0.24 * dawnGlow).toFixed(3)})`);
      eg.addColorStop(0.5, `rgba(120, 92, 160, ${(0.1 * dawnGlow).toFixed(3)})`);
      eg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = eg;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // 2. Clip inside the all-sky radar dome
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    // Inner sky dome gradient
    const domeGrad = ctx.createRadialGradient(cx, cy, radius * 0.02, cx, cy, radius);
    domeGrad.addColorStop(0, '#0d1833');
    domeGrad.addColorStop(0.7, '#091124');
    domeGrad.addColorStop(0.95, '#0c162b');
    domeGrad.addColorStop(1, '#122038');
    ctx.fillStyle = domeGrad;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    // 3. Coordinate graticule (Alt/Az radar rings + rotating RA/Dec grid)
    if (state.showGrid) {
      this.drawCoordinateGrid(ctx, cx, cy, radius, state.lstHours);
    }

    // 4. Twinkling background field stars
    for (const s of this.bgStars) {
      const sky = raDecToAltAz(s.ra, s.dec, state.lstHours);
      if (sky.alt <= 0.5) continue;
      const p = projectAltAzToDome(sky.alt, sky.az);
      const sx = cx + p.nx * radius;
      const sy = cy + p.ny * radius;
      const tw = 0.72 + 0.28 * Math.sin(state.timeSec * 1.6 + s.phase);
      const horizonFade = Math.min(1, sky.alt / 10);
      ctx.fillStyle = `rgba(205, 224, 255, ${(s.alpha * tw * horizonFade).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Constellation stick figures & labels
    if (state.showConstellations) {
      this.drawConstellations(ctx, cx, cy, radius, state.lstHours);
    }

    // 6. Bright named stars
    for (const st of BRIGHT_STARS) {
      const sky = raDecToAltAz(st.ra, st.dec, state.lstHours);
      if (sky.alt <= 1) continue;
      const p = projectAltAzToDome(sky.alt, sky.az);
      const sx = cx + p.nx * radius;
      const sy = cy + p.ny * radius;
      const rStar = Math.max(1.3, 3.2 - st.mag * 0.55);
      const horizonFade = Math.min(1, sky.alt / 12);

      ctx.save();
      ctx.globalAlpha = 0.9 * horizonFade;
      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.arc(sx, sy, rStar, 0, Math.PI * 2);
      ctx.fill();

      // Soft glow on magnitude <= 1 stars
      if (st.mag <= 1.2) {
        ctx.globalAlpha = 0.25 * horizonFade;
        ctx.beginPath();
        ctx.arc(sx, sy, rStar * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 7. Messier 110 deep-sky markers
    this.drawMessierMarkers(ctx, cx, cy, radius, state);

    // 8. GoTo slew trajectory & Telescope Reticle
    this.drawTelescopeReticle(ctx, cx, cy, radius, state);

    ctx.restore(); // end dome clip

    // 9. Outer Horizon Ring, Degree Ticks & Cardinal Labels (N / E / S / W)
    this.drawHorizonRing(ctx, cx, cy, radius);

    ctx.restore();
  }

  private drawCoordinateGrid(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    lstHours: number
  ): void {
    ctx.save();

    // Subtle rotating equatorial Declination circles (-30, 0, +30, +60)
    ctx.strokeStyle = 'rgba(95, 138, 195, 0.11)';
    ctx.lineWidth = 0.85;
    for (const dec of [-20, 0, 30, 60]) {
      ctx.beginPath();
      let started = false;
      for (let ra = 0; ra <= 24; ra += 0.4) {
        const sky = raDecToAltAz(ra, dec, lstHours);
        if (sky.alt < 0) {
          started = false;
          continue;
        }
        const p = projectAltAzToDome(sky.alt, sky.az);
        const x = cx + p.nx * radius;
        const y = cy + p.ny * radius;
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }

    // Rotating RA hour lines every 3 hours
    for (let ra = 0; ra < 24; ra += 3) {
      ctx.beginPath();
      let started = false;
      for (let dec = -35; dec <= 85; dec += 5) {
        const sky = raDecToAltAz(ra, dec, lstHours);
        if (sky.alt < 0) {
          started = false;
          continue;
        }
        const p = projectAltAzToDome(sky.alt, sky.az);
        const x = cx + p.nx * radius;
        const y = cy + p.ny * radius;
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }

    // Fixed Radar Altitude Rings (30° and 60°) + Warning Zone ring (15°)
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = 'rgba(120, 175, 225, 0.18)';
    ctx.lineWidth = 1;
    for (const alt of [30, 60]) {
      const rr = ((90 - alt) / 90) * radius;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 15° Horizon Warning zone (subtle amber dashed ring on the Western half)
    const warnR = ((90 - 15) / 90) * radius;
    ctx.strokeStyle = 'rgba(245, 172, 88, 0.2)';
    ctx.beginPath();
    ctx.arc(cx, cy, warnR, -Math.PI * 0.5, Math.PI * 0.5); // Right half = West (setting)
    ctx.stroke();

    ctx.setLineDash([]);

    // Meridian & Prime Vertical crosslines
    ctx.strokeStyle = 'rgba(120, 175, 225, 0.12)';
    ctx.beginPath();
    ctx.moveTo(cx - radius, cy);
    ctx.lineTo(cx + radius, cy);
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx, cy + radius);
    ctx.stroke();

    // Zenith small cross
    ctx.strokeStyle = 'rgba(143, 211, 255, 0.35)';
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy);
    ctx.lineTo(cx + 5, cy);
    ctx.moveTo(cx, cy - 5);
    ctx.lineTo(cx, cy + 5);
    ctx.stroke();

    ctx.restore();
  }

  private drawConstellations(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    lstHours: number
  ): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(125, 168, 220, 0.24)';
    ctx.lineWidth = 1;

    for (const c of CONSTELLATIONS) {
      let visibleSegs = 0;
      for (const [[ra1, dec1], [ra2, dec2]] of c.lines) {
        const s1 = raDecToAltAz(ra1, dec1, lstHours);
        const s2 = raDecToAltAz(ra2, dec2, lstHours);
        if (s1.alt < 1 && s2.alt < 1) continue;
        const p1 = projectAltAzToDome(Math.max(0, s1.alt), s1.az);
        const p2 = projectAltAzToDome(Math.max(0, s2.alt), s2.az);
        ctx.beginPath();
        ctx.moveTo(cx + p1.nx * radius, cy + p1.ny * radius);
        ctx.lineTo(cx + p2.nx * radius, cy + p2.ny * radius);
        ctx.stroke();
        visibleSegs++;
      }

      if (visibleSegs > 0 && radius > 160) {
        const ls = raDecToAltAz(c.labelRa, c.labelDec, lstHours);
        if (ls.alt > 8) {
          const lp = projectAltAzToDome(ls.alt, ls.az);
          ctx.font = '10px "SpaceMono", monospace';
          ctx.fillStyle = 'rgba(145, 180, 225, 0.42)';
          ctx.textAlign = 'center';
          ctx.fillText(c.name.toUpperCase(), cx + lp.nx * radius, cy + lp.ny * radius);
        }
      }
    }
    ctx.restore();
  }

  private drawMessierMarkers(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    state: AtlasRenderState
  ): void {
    const pulse = 0.5 + 0.5 * Math.sin(state.timeSec * 5.2);

    for (const obj of MESSIER_CATALOG) {
      const sky = raDecToAltAz(obj.ra, obj.dec, state.lstHours);
      if (sky.alt < 0.2) continue;

      const status = state.statuses.get(obj.id) ?? 'unlogged';
      const p = projectAltAzToDome(sky.alt, sky.az);
      const sx = cx + p.nx * radius;
      const sy = cy + p.ny * radius;

      const isLocked = state.lockedId === obj.id;
      const isHovered = state.hoveredId === obj.id;
      const isTutorial = state.tutorialTargetId === obj.id;
      const isSettingSoon = status === 'unlogged' && sky.hourAngle > 0 && sky.alt < 16;

      ctx.save();

      // Tutorial guide beacon
      if (isTutorial && status === 'unlogged') {
        const tr = 13 + pulse * 8;
        ctx.strokeStyle = `rgba(120, 230, 255, ${(0.55 + pulse * 0.45).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy, tr, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Horizon setting warning pulse
      if (isSettingSoon) {
        const wr = 9 + pulse * 6;
        ctx.strokeStyle = `rgba(255, 168, 76, ${(0.45 + pulse * 0.5).toFixed(2)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sx, sy, wr, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Marker symbol
      if (status === 'logged') {
        ctx.fillStyle = 'rgba(92, 224, 160, 0.25)';
        ctx.strokeStyle = '#6cf0b0';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // Unlogged deep-sky target (neutral luminous slate-cyan until classified so we don't spoil its type!)
        const markerColor = isSettingSoon
          ? '#ffb35c'
          : isLocked || isHovered
          ? '#a8ecff'
          : 'rgba(180, 215, 255, 0.86)';
        ctx.strokeStyle = markerColor;
        ctx.fillStyle = isLocked ? 'rgba(143, 211, 255, 0.35)' : 'rgba(143, 211, 255, 0.14)';
        ctx.lineWidth = isLocked || isHovered ? 1.8 : 1.15;

        // Crisp star-atlas diamond/circle reticle dot (doesn't give away the classification!)
        ctx.beginPath();
        ctx.arc(sx, sy, isLocked ? 5.5 : 4.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = markerColor;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Label for locked, hovered, tutorial, setting-soon, or bright iconic objects
      const showLabel =
        isLocked ||
        isHovered ||
        isTutorial ||
        isSettingSoon ||
        (radius > 210 && obj.mag <= 5.2 && status !== 'logged');

      if (showLabel) {
        ctx.font = isLocked || isTutorial ? 'bold 11px "SpaceMono", monospace' : '10px "SpaceMono", monospace';
        ctx.textBaseline = 'middle';
        const labelText =
          status === 'logged' || isTutorial
            ? `${obj.code} ${obj.name}`
            : isLocked
            ? `${obj.code} · ${obj.constellationCode}`
            : obj.code;
        const tw = ctx.measureText(labelText).width;
        const flipLeft = sx + tw + 18 > cx + radius;
        const boxX = flipLeft ? sx - tw - 14 : sx + 7;
        const textX = flipLeft ? sx - tw - 11 : sx + 10;

        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(5, 9, 18, 0.8)';
        ctx.fillRect(boxX, sy - 7, tw + 6, 14);

        ctx.fillStyle =
          status === 'logged'
            ? TYPE_METADATA[obj.type].color
            : isSettingSoon
            ? '#ffc478'
            : isLocked || isTutorial
            ? '#e8f7ff'
            : 'rgba(205, 225, 250, 0.85)';
        ctx.fillText(labelText, textX, sy + 0.5);
      }

      ctx.restore();
    }
  }

  private drawTelescopeReticle(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    state: AtlasRenderState
  ): void {
    const rx = cx + state.reticleNx * radius;
    const ry = cy + state.reticleNy * radius;

    ctx.save();

    // Dashed GoTo slew path if actively slewing
    if (state.slewTargetNx !== null && state.slewTargetNy !== null) {
      const tx = cx + state.slewTargetNx * radius;
      const ty = cy + state.slewTargetNy * radius;
      if (Math.hypot(tx - rx, ty - ry) > 6) {
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(130, 215, 255, 0.45)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);

        // Destination diamond
        ctx.strokeStyle = 'rgba(130, 215, 255, 0.65)';
        ctx.beginPath();
        ctx.arc(tx, ty, 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    const locked = state.lockedId !== null;
    const retColor = locked ? '#7ef2ff' : '#d6b778';
    const outerR = locked ? 19 : 22;

    // Outer reticle ring
    ctx.strokeStyle = retColor;
    ctx.lineWidth = locked ? 1.8 : 1.4;
    ctx.beginPath();
    ctx.arc(rx, ry, outerR, 0, Math.PI * 2);
    ctx.stroke();

    // Precision crosshair ticks
    const tickIn = outerR * 0.45;
    const tickOut = outerR + 7;
    ctx.beginPath();
    ctx.moveTo(rx - tickOut, ry);
    ctx.lineTo(rx - tickIn, ry);
    ctx.moveTo(rx + tickIn, ry);
    ctx.lineTo(rx + tickOut, ry);
    ctx.moveTo(rx, ry - tickOut);
    ctx.lineTo(rx, ry - tickIn);
    ctx.moveTo(rx, ry + tickIn);
    ctx.lineTo(rx, ry + tickOut);
    ctx.stroke();

    // Subtle corner lock brackets when locked onto a Messier object
    if (locked) {
      const b = outerR + 4;
      const len = 6;
      ctx.strokeStyle = 'rgba(126, 242, 255, 0.85)';
      ctx.lineWidth = 2;
      for (const [sx, sy] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        ctx.beginPath();
        ctx.moveTo(rx + sx * b, ry + sy * (b - len));
        ctx.lineTo(rx + sx * b, ry + sy * b);
        ctx.lineTo(rx + sx * (b - len), ry + sy * b);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private drawHorizonRing(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number
  ): void {
    ctx.save();

    // Main luminous brass-cyan horizon border
    ctx.strokeStyle = 'rgba(155, 198, 240, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Outer thin bezel
    ctx.strokeStyle = 'rgba(214, 183, 120, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
    ctx.stroke();

    // Azimuth degree ticks every 15°
    ctx.strokeStyle = 'rgba(165, 200, 238, 0.35)';
    ctx.lineWidth = 1;
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const major = deg % 45 === 0;
      const r0 = radius;
      const r1 = radius + (major ? 7 : 4);
      ctx.beginPath();
      ctx.moveTo(cx - Math.sin(rad) * r0, cy - Math.cos(rad) * r0);
      ctx.lineTo(cx - Math.sin(rad) * r1, cy - Math.cos(rad) * r1);
      ctx.stroke();
    }

    // Cardinal direction badges (N top, E left, S bottom, W right — sky-view orientation!)
    const cardinals: Array<[string, number, number, string]> = [
      ['N', 0, -1, '#9cd4ff'],
      ['E · RISING', -1, 0, '#8fe8c4'],
      ['S', 0, 1, '#9cd4ff'],
      ['W · SETTING', 1, 0, '#ffc478'],
    ];
    ctx.font = 'bold 11px "SpaceMono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const [label, dx, dy, color] of cardinals) {
      const offset = radius + 16;
      let tx = cx + dx * offset;
      let ty = cy + dy * offset;
      if (dx === -1) {
        ctx.textAlign = 'right';
        tx = cx - radius - 10;
      } else if (dx === 1) {
        ctx.textAlign = 'left';
        tx = cx + radius + 10;
      } else {
        ctx.textAlign = 'center';
      }
      // On very narrow viewports, use short 'E' / 'W'
      const text = radius < 175 && label.length > 1 ? label[0] : label;
      ctx.fillStyle = color;
      ctx.fillText(text, tx, ty);
    }

    ctx.restore();
  }

  /**
   * Find the closest visible Messier object to normalized dome coordinates.
   */
  public findNearestVisible(
    nx: number,
    ny: number,
    lstHours: number,
    maxNormDist: number
  ): MessierObject | null {
    let best: MessierObject | null = null;
    let bestDist = maxNormDist;
    for (const obj of MESSIER_CATALOG) {
      const sky = raDecToAltAz(obj.ra, obj.dec, lstHours);
      if (sky.alt < 0.2) continue;
      const p = projectAltAzToDome(sky.alt, sky.az);
      const d = Math.hypot(p.nx - nx, p.ny - ny);
      if (d < bestDist) {
        bestDist = d;
        best = obj;
      }
    }
    return best;
  }
}
