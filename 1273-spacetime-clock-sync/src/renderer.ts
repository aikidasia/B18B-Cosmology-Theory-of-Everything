import type { Simulation } from './simulation';
import type { SatelliteState } from './types';

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
  twinkleOffset: number;
}

export class OrbitalRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private stars: Star[] = [];
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private centerX = 640;
  private centerY = 320;
  private maxOrbitR = 220;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.generateStars();
    this.resize();
  }

  private generateStars(): void {
    this.stars = [];
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 95; i++) {
      this.stars.push({
        x: rand(),
        y: rand(),
        r: 0.7 + rand() * 1.5,
        alpha: 0.2 + rand() * 0.65,
        twinkleOffset: rand() * Math.PI * 2,
      });
    }
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, rect.width || window.innerWidth);
    this.height = Math.max(300, rect.height || window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Position orbital center so it stays clear of top HUD & bottom slider deck
    const isPortrait = this.height > this.width;
    const isCompactLandscape = this.height < 460;
    const topReserve = isCompactLandscape ? 52 : 76;
    const bottomReserve = isCompactLandscape ? 114 : isPortrait ? 185 : 165;
    const availH = Math.max(160, this.height - topReserve - bottomReserve);
    const rightReserve = !isPortrait && this.width > 760 ? 250 : 20;
    const availW = Math.max(220, this.width - rightReserve - 24);

    this.centerX = isPortrait ? this.width * 0.5 : Math.min(this.width * 0.44, 24 + availW * 0.5);
    this.centerY = topReserve + availH * 0.5;
    this.maxOrbitR = Math.max(76, Math.min(availW * 0.44, availH * 0.46, 250));
  }

  public hitTestSatellite(clientX: number, clientY: number, sim: Simulation): number {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let bestIdx = -1;
    let bestDist = 42;
    sim.state.satellites.forEach((sat, idx) => {
      const d = Math.hypot(x - sat.screenX, y - sat.screenY);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }

  public render(sim: Simulation): void {
    const ctx = this.ctx;
    const st = sim.state;
    const t = st.elapsed;

    // 1. Deep space background
    const bgGrad = ctx.createRadialGradient(
      this.centerX,
      this.centerY,
      this.maxOrbitR * 0.1,
      this.centerX,
      this.centerY,
      Math.max(this.width, this.height) * 0.85,
    );
    bgGrad.addColorStop(0, '#0d1d3a');
    bgGrad.addColorStop(0.45, '#071022');
    bgGrad.addColorStop(1, '#040812');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // 2. Twinkling stars
    for (const s of this.stars) {
      const tw = 0.6 + 0.4 * Math.sin(t * 1.8 + s.twinkleOffset);
      ctx.fillStyle = `rgba(186, 226, 255, ${(s.alpha * tw).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x * this.width, s.y * this.height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Curved Spacetime Grid (warped toward Earth's mass)
    this.drawCurvedSpacetimeGrid(ctx, t, st.flareIntensity);

    // 4. Solar flare coronal wave (behind orbits, from top-left)
    if (st.flareIntensity > 0.02 || st.flareWarning) {
      this.drawSolarFlareWave(ctx, t, st.flareIntensity, st.flareWarning);
    }

    // 5. Orbit paths
    const earthR = Math.max(26, Math.min(52, this.maxOrbitR * 0.22));
    st.satellites.forEach((sat, idx) => {
      this.drawOrbitPath(ctx, sat, idx === st.activeSatIndex, st.flareIntensity);
    });

    // 6. Signal beams from satellites to Earth
    st.satellites.forEach((sat, idx) => {
      const r = this.maxOrbitR * sat.orbitRadiusNorm;
      sat.screenX = this.centerX + Math.cos(sat.angle) * r;
      sat.screenY = this.centerY + Math.sin(sat.angle) * r * 0.88;
      this.drawSignalBeam(ctx, sat, idx === st.activeSatIndex, sim, t);
    });

    // 7. Earth & Global Nav live drift ring
    this.drawEarth(ctx, earthR, t, st.activeDriftKm, st.lockedCount === st.totalSatellites && st.screen === 'playing');

    // 8. Satellites & orbital atomic clock dials
    st.satellites.forEach((sat, idx) => {
      this.drawSatellite(ctx, sat, idx === st.activeSatIndex, sim, t);
    });

    // 9. Flickering horizontal CRT scanlines & static interference bars
    this.drawCrtScanlines(ctx, t, st.scanlineIntensity, st.flareIntensity);
  }

  private warpPoint(x: number, y: number, wellStrength: number): [number, number] {
    const dx = x - this.centerX;
    const dy = y - this.centerY;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return [x, y];
    const pull = (wellStrength * 2600) / (dist * dist + 4200);
    const clampedPull = Math.min(0.46, pull);
    return [x - dx * clampedPull, y - dy * clampedPull];
  }

  private drawCurvedSpacetimeGrid(ctx: CanvasRenderingContext2D, t: number, flareIntensity: number): void {
    const spacing = Math.max(40, Math.min(58, Math.round(this.width / 22)));
    const wellStrength = 1.0 + 0.06 * Math.sin(t * 1.2);
    const gridAlpha = 0.14 + flareIntensity * 0.08;
    ctx.strokeStyle = flareIntensity > 0.2
      ? `rgba(255, 179, 71, ${gridAlpha.toFixed(3)})`
      : `rgba(56, 232, 255, ${gridAlpha.toFixed(3)})`;
    ctx.lineWidth = 1;

    // Vertical warped lines
    for (let gx = (this.centerX % spacing) - spacing; gx <= this.width + spacing; gx += spacing) {
      ctx.beginPath();
      for (let gy = 0; gy <= this.height; gy += 18) {
        const [wx, wy] = this.warpPoint(gx, gy, wellStrength);
        if (gy === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }

    // Horizontal warped lines
    for (let gy = (this.centerY % spacing) - spacing; gy <= this.height + spacing; gy += spacing) {
      ctx.beginPath();
      for (let gx = 0; gx <= this.width; gx += 18) {
        const [wx, wy] = this.warpPoint(gx, gy, wellStrength);
        if (gx === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }

    // Subtle concentric gravity well contour rings
    const pulse = (t * 0.35) % 1;
    for (let i = 0; i < 3; i++) {
      const p = (pulse + i / 3) % 1;
      const r = this.maxOrbitR * (0.28 + p * 0.78);
      const a = (1 - p) * 0.11;
      ctx.strokeStyle = `rgba(56, 232, 255, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(this.centerX, this.centerY, r, r * 0.88, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private drawSolarFlareWave(
    ctx: CanvasRenderingContext2D,
    t: number,
    intensity: number,
    warning: boolean,
  ): void {
    const alpha = Math.max(intensity * 0.34, warning ? 0.12 + 0.08 * Math.sin(t * 10) : 0);
    const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, Math.max(this.width, this.height) * 0.95);
    grad.addColorStop(0, `rgba(255, 168, 42, ${(alpha * 1.4).toFixed(3)})`);
    grad.addColorStop(0.4, `rgba(255, 92, 58, ${(alpha * 0.65).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(255, 79, 109, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Sweeping coronal shock arcs
    if (intensity > 0.05) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 198, 88, ${(intensity * 0.45).toFixed(3)})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const waveR = ((t * 280 + i * 260) % (this.width * 1.25));
        ctx.beginPath();
        ctx.arc(0, 0, waveR, 0, Math.PI * 0.55);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawOrbitPath(
    ctx: CanvasRenderingContext2D,
    sat: SatelliteState,
    isActive: boolean,
    flareIntensity: number,
  ): void {
    const r = this.maxOrbitR * sat.orbitRadiusNorm;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(this.centerX, this.centerY, r, r * 0.88, 0, 0, Math.PI * 2);
    if (sat.locked) {
      ctx.strokeStyle = 'rgba(52, 245, 160, 0.42)';
      ctx.lineWidth = isActive ? 2.2 : 1.5;
      ctx.setLineDash([]);
    } else if (isActive) {
      ctx.strokeStyle = flareIntensity > 0.25 ? 'rgba(255, 179, 71, 0.72)' : 'rgba(56, 232, 255, 0.65)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
    } else {
      ctx.strokeStyle = 'rgba(130, 178, 224, 0.26)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 6]);
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawSignalBeam(
    ctx: CanvasRenderingContext2D,
    sat: SatelliteState,
    isActive: boolean,
    sim: Simulation,
    t: number,
  ): void {
    const err = sim.getErrorUs(sat);
    const shift = sim.getCurrentShift();
    const inTol = err <= shift.toleranceUs;
    const color = sat.locked
      ? '52, 245, 160'
      : inTol
        ? '120, 255, 195'
        : sim.state.flareActive
          ? '255, 148, 66'
          : '56, 232, 255';

    ctx.save();
    ctx.strokeStyle = `rgba(${color}, ${isActive ? 0.55 : 0.22})`;
    ctx.lineWidth = isActive ? 2 : 1.2;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -t * 48;
    ctx.beginPath();
    ctx.moveTo(sat.screenX, sat.screenY);
    ctx.lineTo(this.centerX, this.centerY);
    ctx.stroke();
    ctx.restore();
  }

  private drawEarth(
    ctx: CanvasRenderingContext2D,
    r: number,
    t: number,
    driftKm: number,
    allLocked: boolean,
  ): void {
    ctx.save();
    // Outer atmosphere halo
    const halo = ctx.createRadialGradient(this.centerX, this.centerY, r * 0.85, this.centerX, this.centerY, r * 1.6);
    halo.addColorStop(0, allLocked ? 'rgba(52, 245, 160, 0.34)' : 'rgba(56, 232, 255, 0.34)');
    halo.addColorStop(1, 'rgba(56, 232, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, r * 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Earth body
    const bodyGrad = ctx.createRadialGradient(
      this.centerX - r * 0.3,
      this.centerY - r * 0.3,
      r * 0.1,
      this.centerX,
      this.centerY,
      r,
    );
    bodyGrad.addColorStop(0, '#2a8cff');
    bodyGrad.addColorStop(0.55, '#124c94');
    bodyGrad.addColorStop(1, '#082147');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, r, 0, Math.PI * 2);
    ctx.fill();

    // Clip stylized continents & rotating meridians
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, r - 1, 0, Math.PI * 2);
    ctx.clip();

    const rot = (t * 0.14) % (Math.PI * 2);
    ctx.fillStyle = 'rgba(64, 214, 152, 0.42)';
    const patches = [
      { ox: Math.sin(rot) * r * 0.55, oy: -r * 0.25, rx: r * 0.34, ry: r * 0.22 },
      { ox: Math.sin(rot + 2.1) * r * 0.65, oy: r * 0.2, rx: r * 0.28, ry: r * 0.24 },
      { ox: Math.sin(rot + 4.0) * r * 0.6, oy: -r * 0.05, rx: r * 0.22, ry: r * 0.32 },
    ];
    for (const p of patches) {
      ctx.beginPath();
      ctx.ellipse(this.centerX + p.ox, this.centerY + p.oy, p.rx, p.ry, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp lat/lon vector arcs
    ctx.strokeStyle = 'rgba(138, 224, 255, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(this.centerX, this.centerY, r * 0.96, r * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(this.centerX, this.centerY, r * 0.42, r * 0.96, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Crisp rim outline
    ctx.strokeStyle = allLocked ? '#34f5a0' : '#52e4ff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, r, 0, Math.PI * 2);
    ctx.stroke();

    // Global Nav live ground drift ring around Earth center
    const normDrift = Math.min(1, driftKm / 12);
    const driftRingR = 5 + normDrift * (r * 0.78);
    const ringColor = driftKm < 0.35 ? '#34f5a0' : driftKm < 2.0 ? '#ffb347' : '#ff4f6d';

    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, driftRingR, 0, Math.PI * 2);
    ctx.stroke();

    // Center crosshair pin
    ctx.beginPath();
    ctx.moveTo(this.centerX - 6, this.centerY);
    ctx.lineTo(this.centerX + 6, this.centerY);
    ctx.moveTo(this.centerX, this.centerY - 6);
    ctx.lineTo(this.centerX, this.centerY + 6);
    ctx.stroke();

    // Earth label
    ctx.font = '700 10px "Space Mono", monospace';
    ctx.fillStyle = 'rgba(202, 236, 255, 0.85)';
    ctx.textAlign = 'center';
    ctx.fillText('EARTH • 1g WELL', this.centerX, this.centerY + r + 15);
    ctx.restore();
  }

  private drawSatellite(
    ctx: CanvasRenderingContext2D,
    sat: SatelliteState,
    isActive: boolean,
    sim: Simulation,
    t: number,
  ): void {
    const x = sat.screenX;
    const y = sat.screenY;
    const err = sim.getErrorUs(sat);
    const shift = sim.getCurrentShift();
    const inTol = err <= shift.toleranceUs;

    ctx.save();

    // Active selection halo
    if (isActive) {
      const pulseR = 24 + Math.sin(t * 5) * 2.5;
      ctx.strokeStyle = sat.locked ? 'rgba(52, 245, 160, 0.85)' : 'rgba(56, 232, 255, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x, y, pulseR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Lock charge progress ring
    if (sat.lockCharge > 0 && !sat.locked) {
      ctx.strokeStyle = '#34f5a0';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(x, y, 20, -Math.PI / 2, -Math.PI / 2 + sat.lockCharge * Math.PI * 2);
      ctx.stroke();
    }

    // Rotate satellite to face Earth
    const aimAngle = Math.atan2(this.centerY - y, this.centerX - x);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(aimAngle);

    // Solar panels (twin wings)
    ctx.fillStyle = '#1b8ce8';
    ctx.strokeStyle = '#8ce8ff';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-5, -21, 10, 12);
    ctx.strokeRect(-5, -21, 10, 12);
    ctx.fillRect(-5, 9, 10, 12);
    ctx.strokeRect(-5, 9, 10, 12);

    // Satellite bus (gold thermal foil)
    ctx.fillStyle = sat.locked ? '#34f5a0' : '#ffb84d';
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-7, -7, 14, 14);
    ctx.strokeRect(-7, -7, 14, 14);

    // Parabolic dish pointing toward Earth (+X)
    ctx.strokeStyle = '#e0f7ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(9, 0, 5, Math.PI * 0.6, Math.PI * 1.4);
    ctx.stroke();
    ctx.restore();

    // Floating Orbital Atomic Clock Dial beside satellite
    const clockOffsetX = x >= this.centerX ? 34 : -34;
    const clockX = Math.max(28, Math.min(this.width - 28, x + clockOffsetX));
    const clockY = Math.max(76, Math.min(this.height - 135, y - 20));
    const clockR = 13;

    ctx.fillStyle = 'rgba(6, 15, 32, 0.9)';
    ctx.strokeStyle = sat.locked ? '#34f5a0' : inTol ? '#8fffe0' : sim.state.flareActive ? '#ff9944' : '#38e8ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(clockX, clockY, clockR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Earth reference clock hand (white, shorter)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(clockX, clockY);
    ctx.lineTo(
      clockX + Math.cos(sat.earthPhase - Math.PI / 2) * (clockR - 5),
      clockY + Math.sin(sat.earthPhase - Math.PI / 2) * (clockR - 5),
    );
    ctx.stroke();

    // Satellite atomic clock hand (colored, longer)
    ctx.strokeStyle = sat.locked ? '#34f5a0' : '#ffb347';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(clockX, clockY);
    ctx.lineTo(
      clockX + Math.cos(sat.clockPhase - Math.PI / 2) * (clockR - 2.5),
      clockY + Math.sin(sat.clockPhase - Math.PI / 2) * (clockR - 2.5),
    );
    ctx.stroke();

    // Satellite badge label
    const badgeText = sat.locked ? `${sat.label} LOCK` : sat.label;
    ctx.font = '700 10px "Space Mono", monospace';
    ctx.textAlign = 'center';
    const textW = ctx.measureText(badgeText).width + 10;
    const badgeY = clockY + clockR + 14;
    ctx.fillStyle = 'rgba(6, 15, 32, 0.85)';
    ctx.fillRect(clockX - textW / 2, badgeY - 10, textW, 14);
    ctx.fillStyle = sat.locked ? '#34f5a0' : isActive ? '#38e8ff' : '#b7d6f2';
    ctx.fillText(badgeText, clockX, badgeY);

    ctx.restore();
  }

  private drawCrtScanlines(
    ctx: CanvasRenderingContext2D,
    t: number,
    scanlineIntensity: number,
    flareIntensity: number,
  ): void {
    ctx.save();
    // Base horizontal CRT scanlines
    const lineAlpha = Math.min(0.42, 0.055 + scanlineIntensity * 0.28);
    ctx.fillStyle = `rgba(0, 6, 16, ${lineAlpha.toFixed(3)})`;
    const step = flareIntensity > 0.2 ? 3 : 4;
    for (let y = 0; y < this.height; y += step) {
      ctx.fillRect(0, y, this.width, flareIntensity > 0.2 ? 1.5 : 1);
    }

    // Flickering horizontal CRT interference bars during solar flares
    if (flareIntensity > 0.08) {
      const flicker = 0.55 + 0.45 * Math.sin(t * 53);
      const barCount = Math.floor(6 + flareIntensity * 14);
      for (let i = 0; i < barCount; i++) {
        const hash = Math.sin(t * 27.3 + i * 19.31) * 43758.5453;
        const frac = hash - Math.floor(hash);
        const by = frac * this.height;
        const bh = 2 + (i % 4) * 3;
        ctx.fillStyle =
          i % 2 === 0
            ? `rgba(255, 186, 73, ${(flareIntensity * 0.34 * flicker).toFixed(3)})`
            : `rgba(56, 232, 255, ${(flareIntensity * 0.26 * flicker).toFixed(3)})`;
        ctx.fillRect(0, by, this.width, bh);
      }

      // Rolling CRT sync bar
      const rollY = ((t * 210) % (this.height + 64)) - 32;
      const rollGrad = ctx.createLinearGradient(0, rollY - 26, 0, rollY + 26);
      rollGrad.addColorStop(0, 'rgba(255, 150, 50, 0)');
      rollGrad.addColorStop(0.5, `rgba(255, 179, 71, ${(flareIntensity * 0.32).toFixed(3)})`);
      rollGrad.addColorStop(1, 'rgba(255, 150, 50, 0)');
      ctx.fillStyle = rollGrad;
      ctx.fillRect(0, rollY - 26, this.width, 52);
    }
    ctx.restore();
  }
}

/**
 * Renders the animated Equivalence Principle mini-diagram inside Tutorial Step 1:
 * Left: Windowless rocket accelerating upward at 1g.
 * Right: Room standing on Earth's surface at 1g.
 */
export function renderEquivalenceMiniCanvas(canvas: HTMLCanvasElement, t: number): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#071124';
  ctx.fillRect(0, 0, w, h);

  const half = w / 2;
  // Divider
  ctx.strokeStyle = 'rgba(56, 232, 255, 0.28)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(half, 10);
  ctx.lineTo(half, h - 10);
  ctx.stroke();
  ctx.setLineDash([]);

  // Drop cycle (0 to 1)
  const dropPhase = (t * 0.65) % 1;
  const fallY = dropPhase * dropPhase; // quadratic 1g acceleration!

  // Left: Accelerating Rocket (1g up)
  const rx = half * 0.5;
  const boxW = 62;
  const boxH = 74;
  const boxTop = 24;
  ctx.strokeStyle = '#38e8ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(rx - boxW / 2, boxTop, boxW, boxH);
  // Rocket nose cone
  ctx.beginPath();
  ctx.moveTo(rx - boxW / 2, boxTop);
  ctx.lineTo(rx, boxTop - 16);
  ctx.lineTo(rx + boxW / 2, boxTop);
  ctx.stroke();
  // Thruster flame
  const flameH = 10 + Math.sin(t * 32) * 3;
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(rx - 12, boxTop + boxH);
  ctx.lineTo(rx, boxTop + boxH + flameH);
  ctx.lineTo(rx + 12, boxTop + boxH);
  ctx.fill();
  // Falling ball inside rocket
  ctx.fillStyle = '#34f5a0';
  ctx.beginPath();
  ctx.arc(rx, boxTop + 14 + fallY * (boxH - 24), 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Right: Room on Earth (1g gravity)
  const ex = half + half * 0.5;
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 2;
  ctx.strokeRect(ex - boxW / 2, boxTop, boxW, boxH);
  // Curved Earth ground arc
  ctx.strokeStyle = '#34f5a0';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(ex, boxTop + boxH + 34, 42, Math.PI * 1.25, Math.PI * 1.75);
  ctx.stroke();
  // Falling ball on Earth (exact same quadratic fall!)
  ctx.fillStyle = '#34f5a0';
  ctx.beginPath();
  ctx.arc(ex, boxTop + 14 + fallY * (boxH - 24), 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Equals sign in center
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 18px "Space Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('=', half, boxTop + boxH * 0.55);

  // Labels
  ctx.font = '700 10px "Chakra Petch", sans-serif';
  ctx.fillStyle = '#9ceeff';
  ctx.fillText('ROCKET (+1g UP)', rx, h - 8);
  ctx.fillStyle = '#ffd18a';
  ctx.fillText('EARTH (1g GRAVITY)', ex, h - 8);
}
