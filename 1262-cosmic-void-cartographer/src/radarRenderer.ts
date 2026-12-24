import { GalaxyNode, PlacedVoidProbe, SectorDefinition, ToolMode } from './types';

export interface ActiveFilamentDrag {
  fromNode: GalaxyNode;
  currentWorldX: number;
  currentWorldY: number;
  hoverTarget: GalaxyNode | null;
}

export interface ActiveVoidDrag {
  worldX: number;
  worldY: number;
  radiusMly: number;
  underdensityPct: number;
  isTooDense: boolean;
}

export interface PulseRing {
  x: number;
  y: number;
  color: string;
  age: number;
  maxAge: number;
  maxRadiusMly: number;
}

export interface RenderParams {
  sector: SectorDefinition;
  sliceMly: number;
  camX: number; // world Mly offset
  camY: number;
  zoom: number; // 0.65 - 2.4
  time: number;
  tool: ToolMode;
  darkEnergyExpanded: boolean;
  darkEnergyBlend: number; // 0..1 smooth animation
  selectedGalaxy: GalaxyNode | null;
  hoveredGalaxy: GalaxyNode | null;
  filamentDrag: ActiveFilamentDrag | null;
  voidDrag: ActiveVoidDrag | null;
  placedProbes: PlacedVoidProbe[];
  pulseRings: PulseRing[];
  titleShowcase: boolean;
}

export class RadarRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement;
  private bgReady = false;
  public width = 1280;
  public height = 720;
  public baseScale = 1; // pixels per Mly at zoom=1

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D rendering context');
    }
    this.ctx = ctx;

    this.bgImg = new Image();
    this.bgImg.onload = () => {
      this.bgReady = true;
    };
    this.bgImg.src = 'assets/bg_deep_cosmos.png';
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Fit ~760 Mly diameter comfortably inside the smaller viewport dimension
    const minDim = Math.min(this.width, this.height);
    this.baseScale = (minDim * 0.42) / 360;
  }

  worldToScreen(wx: number, wy: number, camX: number, camY: number, zoom: number): { x: number; y: number } {
    const scale = this.baseScale * zoom;
    return {
      x: this.width * 0.5 + (wx - camX) * scale,
      y: this.height * 0.5 + (wy - camY) * scale,
    };
  }

  screenToWorld(sx: number, sy: number, camX: number, camY: number, zoom: number): { x: number; y: number } {
    const scale = this.baseScale * zoom;
    return {
      x: (sx - this.width * 0.5) / scale + camX,
      y: (sy - this.height * 0.5) / scale + camY,
    };
  }

  /** Apply Dark Energy expansion displacement to a point when +5 Gyr simulation is active */
  applyExpansion(wx: number, wy: number, sector: SectorDefinition, blend: number): { x: number; y: number } {
    if (blend <= 0.001) return { x: wx, y: wy };
    let dx = 0;
    let dy = 0;
    for (const v of sector.targetVoids) {
      const vx = wx - v.x;
      const vy = wy - v.y;
      const dist = Math.hypot(vx, vy) || 1;
      const influence = Math.exp(-Math.pow(dist / (v.radiusMly * 1.9), 2));
      const push = 38 * blend * influence;
      dx += (vx / dist) * push;
      dy += (vy / dist) * push;
    }
    return { x: wx + dx, y: wy + dy };
  }

  render(p: RenderParams): void {
    const ctx = this.ctx;
    const { width, height } = this;
    const scale = this.baseScale * p.zoom;

    // 1. Deep Obsidian Base + Ethereal Background Plate
    ctx.fillStyle = '#06050B';
    ctx.fillRect(0, 0, width, height);

    if (this.bgReady) {
      const imgAspect = this.bgImg.width / this.bgImg.height;
      const viewAspect = width / height;
      let drawW = width;
      let drawH = height;
      if (viewAspect > imgAspect) {
        drawH = width / imgAspect;
      } else {
        drawW = height * imgAspect;
      }
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.drawImage(this.bgImg, (width - drawW) * 0.5, (height - drawH) * 0.5, drawW, drawH);
      ctx.restore();
    }

    // Subtle radial violet vignette
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.12,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.75
    );
    vig.addColorStop(0, 'rgba(65, 28, 128, 0.09)');
    vig.addColorStop(0.65, 'rgba(18, 10, 36, 0.16)');
    vig.addColorStop(1, 'rgba(4, 3, 8, 0.65)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    const center = this.worldToScreen(0, 0, p.camX, p.camY, p.zoom);

    // 2. Coordinate Radar Grid & Rotating Sweep Beam
    this.drawRadarGrid(ctx, center.x, center.y, scale, p.time);

    // 3. Subtle Dark-Void Obsidian Pockets (ambient visual cue for empty bubbles in slice)
    for (const v of p.sector.targetVoids) {
      const dz = Math.abs(v.zMly - p.sliceMly);
      if (dz < v.radiusMly * 1.15) {
        const sliceRatio = Math.sqrt(Math.max(0, 1 - Math.pow(dz / (v.radiusMly * 1.15), 2)));
        const expRadius = v.radiusMly * (1 + 0.18 * p.darkEnergyBlend) * sliceRatio;
        const pos = this.worldToScreen(v.x, v.y, p.camX, p.camY, p.zoom);
        const rPx = expRadius * scale;

        if (rPx > 8) {
          const grad = ctx.createRadialGradient(pos.x, pos.y, rPx * 0.1, pos.x, pos.y, rPx);
          grad.addColorStop(0, 'rgba(2, 1, 6, 0.72)');
          grad.addColorStop(0.75, 'rgba(4, 3, 10, 0.42)');
          grad.addColorStop(1, 'rgba(6, 5, 11, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, rPx, 0, Math.PI * 2);
          ctx.fill();

          // Dark Energy outward expansion arrows when enabled in Sector 3
          if (p.darkEnergyBlend > 0.05) {
            ctx.save();
            ctx.strokeStyle = `rgba(234, 107, 255, ${0.42 * p.darkEnergyBlend})`;
            ctx.lineWidth = 1.6;
            for (let k = 0; k < 8; k++) {
              const ang = (k / 8) * Math.PI * 2 + p.time * 0.12;
              const r0 = rPx * 0.55;
              const r1 = rPx * 0.92;
              const x0 = pos.x + Math.cos(ang) * r0;
              const y0 = pos.y + Math.sin(ang) * r0;
              const x1 = pos.x + Math.cos(ang) * r1;
              const y1 = pos.y + Math.sin(ang) * r1;
              ctx.beginPath();
              ctx.moveTo(x0, y0);
              ctx.lineTo(x1, y1);
              ctx.stroke();
            }
            ctx.restore();
          }
        }
      }
    }

    // Build quick lookup map for anchor positions (with expansion)
    const galaxyById = new Map<string, GalaxyNode>();
    for (const g of p.sector.galaxies) galaxyById.set(g.id, g);

    // 4. Faint Cosmic Web Dust Hints & Traced Luminous Filaments
    for (const f of p.sector.targetFilaments) {
      const a = galaxyById.get(f.nodeA);
      const b = galaxyById.get(f.nodeB);
      if (!a || !b) continue;
      const dz = Math.abs(f.sliceCenterMly - p.sliceMly);
      const depthVis = Math.max(0.12, 1 - dz / (p.sector.sliceThicknessMly * 1.45));

      const ea = this.applyExpansion(a.x, a.y, p.sector, p.darkEnergyBlend);
      const eb = this.applyExpansion(b.x, b.y, p.sector, p.darkEnergyBlend);
      const pa = this.worldToScreen(ea.x, ea.y, p.camX, p.camY, p.zoom);
      const pb = this.worldToScreen(eb.x, eb.y, p.camX, p.camY, p.zoom);

      if (f.traced) {
        // Outer luminous violet glow
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = `rgba(182, 110, 255, ${0.26 * depthVis})`;
        ctx.lineWidth = Math.max(6, 12 * p.zoom);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();

        // Mid magenta-violet core
        ctx.strokeStyle = `rgba(220, 155, 255, ${0.72 * depthVis})`;
        ctx.lineWidth = Math.max(2, 3.4 * p.zoom);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();

        // Flowing cyan energy pulse along traced filament
        const pulseT = (p.time * 0.35 + f.sliceCenterMly * 0.01) % 1;
        const px = pa.x + (pb.x - pa.x) * pulseT;
        const py = pa.y + (pb.y - pa.y) * pulseT;
        ctx.fillStyle = `rgba(115, 245, 255, ${0.9 * depthVis})`;
        ctx.beginPath();
        ctx.arc(px, py, 3.2 * p.zoom, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (dz < p.sector.sliceThicknessMly * 0.72) {
        // Subtle dotted astronomical guide when inside the slice so students see the faint filament bridge
        ctx.save();
        ctx.strokeStyle = `rgba(165, 112, 255, ${p.tool === 'filament' ? 0.36 : 0.16})`;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 7]);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 5. Galaxies with 3D-Slice Depth Projection
    const halfSlice = p.sector.sliceThicknessMly * 0.5;
    for (const g of p.sector.galaxies) {
      const dz = g.zMly - p.sliceMly;
      const absDz = Math.abs(dz);
      if (absDz > p.sector.sliceThicknessMly * 1.85) continue;

      const inSlice = absDz <= halfSlice;
      const depthAlpha = inSlice
        ? 1 - (absDz / halfSlice) * 0.28
        : Math.max(0.06, 0.36 * (1 - (absDz - halfSlice) / (p.sector.sliceThicknessMly * 1.35)));

      const exp = this.applyExpansion(g.x, g.y, p.sector, p.darkEnergyBlend);
      // Subtle 3D parallax shift from dz so scrubbing feels volumetric
      const parallax = dz * 0.055;
      const pos = this.worldToScreen(exp.x + parallax * 0.35, exp.y - parallax * 0.2, p.camX, p.camY, p.zoom);

      if (pos.x < -40 || pos.x > width + 40 || pos.y < -40 || pos.y > height + 40) continue;

      const baseR = g.isAnchor ? 5.6 : g.massClass === 'galaxy' ? 2.7 : 1.7;
      const r = baseR * Math.sqrt(p.zoom) * (inSlice ? 1 : 0.78);

      // Soft bloom halo
      const haloR = r * (g.isAnchor ? 4.4 : 3.1);
      const haloGrad = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, haloR);
      if (g.isAnchor) {
        haloGrad.addColorStop(0, `rgba(240, 232, 255, ${0.95 * depthAlpha})`);
        haloGrad.addColorStop(0.35, `rgba(182, 124, 255, ${0.58 * depthAlpha})`);
        haloGrad.addColorStop(1, 'rgba(130, 70, 255, 0)');
      } else if (g.scanned) {
        haloGrad.addColorStop(0, `rgba(140, 252, 255, ${0.95 * depthAlpha})`);
        haloGrad.addColorStop(0.45, `rgba(87, 232, 255, ${0.42 * depthAlpha})`);
        haloGrad.addColorStop(1, 'rgba(87, 232, 255, 0)');
      } else {
        const hue = 272 + g.hueShift;
        haloGrad.addColorStop(0, `hsla(${hue}, 92%, 88%, ${0.88 * depthAlpha * g.brightness})`);
        haloGrad.addColorStop(0.45, `hsla(${hue}, 82%, 65%, ${0.34 * depthAlpha * g.brightness})`);
        haloGrad.addColorStop(1, `hsla(${hue}, 80%, 50%, 0)`);
      }
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Bright core
      ctx.fillStyle = `rgba(255, 250, 255, ${depthAlpha})`;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, Math.max(1.1, r * 0.58), 0, Math.PI * 2);
      ctx.fill();

      // Anchor cluster pulsing target ring when inside active slice
      if (g.isAnchor && inSlice && !p.titleShowcase) {
        const pulse = 1 + Math.sin(p.time * 3.2 + g.x * 0.05) * 0.14;
        ctx.save();
        ctx.strokeStyle =
          p.tool === 'filament'
            ? `rgba(87, 232, 255, ${0.85 * depthAlpha})`
            : `rgba(195, 138, 255, ${0.52 * depthAlpha})`;
        ctx.lineWidth = p.tool === 'filament' ? 1.8 : 1.2;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, (13 + (p.tool === 'filament' ? 3 : 0)) * pulse, 0, Math.PI * 2);
        ctx.stroke();

        // Compact cluster label
        ctx.font = '600 10.5px "Space Mono", monospace';
        ctx.fillStyle = `rgba(226, 212, 255, ${0.8 * depthAlpha})`;
        ctx.textAlign = 'center';
        ctx.fillText(g.name, pos.x, pos.y - 19);
        ctx.restore();
      }
    }

    // 6. Placed Mapped Void Probes
    for (const probe of p.placedProbes) {
      const dz = Math.abs(probe.zMly - p.sliceMly);
      if (dz > p.sector.sliceThicknessMly * 1.35) continue;
      const vis = Math.max(0.2, 1 - dz / (p.sector.sliceThicknessMly * 1.35));
      const pos = this.worldToScreen(probe.x, probe.y, p.camX, p.camY, p.zoom);
      const rPx = probe.radiusMly * (1 + 0.18 * p.darkEnergyBlend) * scale;

      ctx.save();
      ctx.fillStyle = `rgba(3, 2, 9, ${0.42 * vis})`;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, rPx, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(87, 232, 255, ${0.82 * vis})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, rPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Diameter ruler line & label
      ctx.strokeStyle = `rgba(87, 232, 255, ${0.35 * vis})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pos.x - rPx, pos.y);
      ctx.lineTo(pos.x + rPx, pos.y);
      ctx.stroke();

      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.fillStyle = `rgba(110, 245, 255, ${0.95 * vis})`;
      ctx.textAlign = 'center';
      ctx.fillText(probe.name.toUpperCase(), pos.x, pos.y - 8);
      ctx.font = '400 11px "Space Mono", monospace';
      ctx.fillStyle = `rgba(107, 255, 184, ${0.92 * vis})`;
      const diam = Math.round(probe.radiusMly * 2 * (1 + 0.18 * p.darkEnergyBlend));
      ctx.fillText(`${diam} Mly · ${probe.underdensityPct}% EMPTY`, pos.x, pos.y + 12);
      ctx.restore();
    }

    // 7. Active Filament Drag Tether
    if (p.filamentDrag) {
      const fromExp = this.applyExpansion(p.filamentDrag.fromNode.x, p.filamentDrag.fromNode.y, p.sector, p.darkEnergyBlend);
      const p0 = this.worldToScreen(fromExp.x, fromExp.y, p.camX, p.camY, p.zoom);
      let p1 = this.worldToScreen(p.filamentDrag.currentWorldX, p.filamentDrag.currentWorldY, p.camX, p.camY, p.zoom);
      if (p.filamentDrag.hoverTarget) {
        const toExp = this.applyExpansion(p.filamentDrag.hoverTarget.x, p.filamentDrag.hoverTarget.y, p.sector, p.darkEnergyBlend);
        p1 = this.worldToScreen(toExp.x, toExp.y, p.camX, p.camY, p.zoom);
      }

      ctx.save();
      ctx.strokeStyle = p.filamentDrag.hoverTarget ? '#6BFFB8' : '#57E8FF';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Active Void Scanner Drag Bubble
    if (p.voidDrag) {
      const pos = this.worldToScreen(p.voidDrag.worldX, p.voidDrag.worldY, p.camX, p.camY, p.zoom);
      const rPx = p.voidDrag.radiusMly * scale;
      const col = p.voidDrag.isTooDense ? '#FF6B8A' : '#57E8FF';

      ctx.save();
      ctx.fillStyle = p.voidDrag.isTooDense ? 'rgba(255, 85, 120, 0.14)' : 'rgba(87, 232, 255, 0.11)';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, Math.max(8, rPx), 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, Math.max(8, rPx), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '700 12px "Space Mono", monospace';
      ctx.fillStyle = col;
      ctx.textAlign = 'center';
      const diam = Math.round(p.voidDrag.radiusMly * 2);
      ctx.fillText(`Ø ${diam} Mly`, pos.x, pos.y - 6);
      ctx.fillText(
        p.voidDrag.isTooDense ? `TOO DENSE (${p.voidDrag.underdensityPct}% EMPTY)` : `${p.voidDrag.underdensityPct}% UNDERDENSE`,
        pos.x,
        pos.y + 12
      );
      ctx.restore();
    }

    // 9. Selected / Hovered Galaxy Spectrograph Reticle
    const focusGalaxy = p.selectedGalaxy || p.hoveredGalaxy;
    if (focusGalaxy && !p.titleShowcase) {
      const exp = this.applyExpansion(focusGalaxy.x, focusGalaxy.y, p.sector, p.darkEnergyBlend);
      const pos = this.worldToScreen(exp.x, exp.y, p.camX, p.camY, p.zoom);
      ctx.save();
      ctx.strokeStyle = focusGalaxy === p.selectedGalaxy ? '#57E8FF' : 'rgba(182, 124, 255, 0.75)';
      ctx.lineWidth = 1.6;
      const r = 16;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.stroke();
      // Crosshair ticks
      ctx.beginPath();
      ctx.moveTo(pos.x - r - 6, pos.y);
      ctx.lineTo(pos.x - r + 2, pos.y);
      ctx.moveTo(pos.x + r - 2, pos.y);
      ctx.lineTo(pos.x + r + 6, pos.y);
      ctx.moveTo(pos.x, pos.y - r - 6);
      ctx.lineTo(pos.x, pos.y - r + 2);
      ctx.moveTo(pos.x, pos.y + r - 2);
      ctx.lineTo(pos.x, pos.y + r + 6);
      ctx.stroke();
      ctx.restore();
    }

    // 10. Discovery Pulse Rings
    for (const ring of p.pulseRings) {
      const t = ring.age / ring.maxAge;
      const pos = this.worldToScreen(ring.x, ring.y, p.camX, p.camY, p.zoom);
      ctx.save();
      ctx.strokeStyle = ring.color;
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.lineWidth = 2.5 * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, (12 + ring.maxRadiusMly * t) * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawRadarGrid(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number, time: number): void {
    ctx.save();

    // Concentric Mly distance rings
    const rings = [100, 200, 300, 400];
    ctx.font = '400 10px "Space Mono", monospace';
    ctx.textAlign = 'left';

    for (const rMly of rings) {
      const rPx = rMly * scale;
      ctx.strokeStyle = 'rgba(155, 112, 235, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(175, 163, 206, 0.42)';
      ctx.fillText(`${rMly} Mly`, cx + 6, cy - rPx + 12);
    }

    // Radial Right Ascension (RA) spokes
    const maxR = 420 * scale;
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      ctx.strokeStyle = 'rgba(155, 112, 235, 0.11)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
      ctx.stroke();

      const lx = cx + Math.cos(ang) * (maxR + 14);
      const ly = cy + Math.sin(ang) * (maxR + 14);
      ctx.fillStyle = 'rgba(160, 146, 198, 0.36)';
      ctx.textAlign = 'center';
      ctx.fillText(`RA ${i * 3}h`, lx, ly + 3);
    }

    // Gentle rotating observatory radar sweep
    const sweepAngle = (time * 0.28) % (Math.PI * 2);
    const sweepGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
    sweepGrad.addColorStop(0, 'rgba(87, 232, 255, 0.06)');
    sweepGrad.addColorStop(1, 'rgba(182, 124, 255, 0.0)');
    ctx.fillStyle = sweepGrad;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, maxR, sweepAngle - 0.35, sweepAngle);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(87, 232, 255, 0.18)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(sweepAngle) * maxR, cy + Math.sin(sweepAngle) * maxR);
    ctx.stroke();

    ctx.restore();
  }
}
