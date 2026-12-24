import { EntropySimulation } from './simulation';

export class EntropyRenderer {
  private simCanvas: HTMLCanvasElement;
  private graphCanvas: HTMLCanvasElement;
  private fulcrumCanvas: HTMLCanvasElement;
  private simCtx: CanvasRenderingContext2D;
  private graphCtx: CanvasRenderingContext2D;
  private fulcrumCtx: CanvasRenderingContext2D;

  private simW = 600;
  private simH = 420;
  private graphW = 360;
  private graphH = 160;
  private fulcrumW = 360;
  private fulcrumH = 90;

  constructor(
    simCanvas: HTMLCanvasElement,
    graphCanvas: HTMLCanvasElement,
    fulcrumCanvas: HTMLCanvasElement,
  ) {
    this.simCanvas = simCanvas;
    this.graphCanvas = graphCanvas;
    this.fulcrumCanvas = fulcrumCanvas;
    this.simCtx = simCanvas.getContext('2d')!;
    this.graphCtx = graphCanvas.getContext('2d')!;
    this.fulcrumCtx = fulcrumCanvas.getContext('2d')!;
    this.resize();
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.sizeCanvas(this.simCanvas, dpr, (w, h) => {
      this.simW = w;
      this.simH = h;
    });
    this.sizeCanvas(this.graphCanvas, dpr, (w, h) => {
      this.graphW = w;
      this.graphH = h;
    });
    this.sizeCanvas(this.fulcrumCanvas, dpr, (w, h) => {
      this.fulcrumW = w;
      this.fulcrumH = h;
    });
  }

  private sizeCanvas(
    canvas: HTMLCanvasElement,
    dpr: number,
    onSized: (w: number, h: number) => void,
  ): void {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(100, Math.floor(rect.width));
    const h = Math.max(60, Math.floor(rect.height));
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    onSized(w, h);
  }

  render(sim: EntropySimulation): void {
    this.renderChamber(sim);
    this.renderEntropyGraph(sim);
    this.renderFulcrum(sim);
  }

  private renderChamber(sim: EntropySimulation): void {
    const ctx = this.simCtx;
    const w = this.simW;
    const h = this.simH;
    // Leave clean breathing room for the bottom objective strip
    const padX = 18;
    const padTop = 16;
    const padBottom = 64;
    const boxW = Math.max(80, w - padX * 2);
    const boxH = Math.max(80, h - padTop - padBottom);

    ctx.clearRect(0, 0, w, h);

    // Warm cream background with subtle slate grid
    ctx.fillStyle = sim.reversed ? '#F6F3FC' : '#FAF8F4';
    ctx.fillRect(0, 0, w, h);

    // Subtle geometric grid inside chamber
    ctx.strokeStyle = sim.reversed ? 'rgba(167,139,250,0.14)' : 'rgba(131,149,167,0.13)';
    ctx.lineWidth = 1;
    const gridSteps = 8;
    for (let i = 0; i <= gridSteps; i++) {
      const gx = padX + (boxW / gridSteps) * i;
      ctx.beginPath();
      ctx.moveTo(gx, padTop);
      ctx.lineTo(gx, padTop + boxH);
      ctx.stroke();
    }
    for (let j = 0; j <= 6; j++) {
      const gy = padTop + (boxH / 6) * j;
      ctx.beginPath();
      ctx.moveTo(padX, gy);
      ctx.lineTo(padX + boxW, gy);
      ctx.stroke();
    }

    // Chamber subtle border
    ctx.strokeStyle = sim.bloomProgress > 0.25 ? 'rgba(109, 194, 177, 0.55)' : '#E2DDD5';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(padX, padTop, boxW, boxH);

    // Stage-specific visual guides
    if (!sim.titleDemoMode && sim.stage.id === 'gas') {
      // Soft tinted left (Coral) & right (Mint) target zones
      ctx.fillStyle = 'rgba(242, 132, 130, 0.06)';
      ctx.fillRect(padX, padTop, boxW * 0.5, boxH);
      ctx.fillStyle = 'rgba(109, 194, 177, 0.07)';
      ctx.fillRect(padX + boxW * 0.5, padTop, boxW * 0.5, boxH);

      // Smart Partition Gate at x = 0.5
      const gateX = padX + boxW * 0.5;
      const gateAlpha = 0.2 + (sim.orderWeight / 100) * 0.7;
      ctx.save();
      ctx.strokeStyle = `rgba(70, 158, 141, ${gateAlpha.toFixed(2)})`;
      ctx.lineWidth = 2 + (sim.orderWeight / 100) * 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(gateX, padTop + 4);
      ctx.lineTo(gateX, padTop + boxH - 4);
      ctx.stroke();
      ctx.restore();

      ctx.font = '11px "Space Mono", monospace';
      ctx.fillStyle = 'rgba(217, 100, 98, 0.75)';
      ctx.textAlign = 'left';
      ctx.fillText('CORAL ZONE', padX + 10, padTop + 18);
      ctx.fillStyle = 'rgba(70, 158, 141, 0.78)';
      ctx.textAlign = 'right';
      ctx.fillText('MINT ZONE', padX + boxW - 10, padTop + 18);
    } else if (!sim.titleDemoMode && sim.stage.id === 'ice') {
      // Faint hexagonal lattice anchor rings
      ctx.strokeStyle = `rgba(127, 179, 213, ${(0.18 + (sim.orderWeight / 100) * 0.35).toFixed(2)})`;
      ctx.lineWidth = 1.2;
      for (const p of sim.particles) {
        const ax = padX + p.anchorX * boxW;
        const ay = padTop + p.anchorY * boxH;
        ctx.beginPath();
        ctx.arc(ax, ay, 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (!sim.titleDemoMode && sim.stage.id === 'stars') {
      // Concentric cosmic expansion rings
      const cx = padX + boxW * 0.5;
      const cy = padTop + boxH * 0.5;
      const maxR = Math.min(boxW, boxH) * 0.45;
      for (let r = 1; r <= 3; r++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (maxR / 3) * r, 0, Math.PI * 2);
        ctx.strokeStyle = r === 1
          ? `rgba(233, 180, 76, ${(0.25 + (sim.orderWeight / 100) * 0.45).toFixed(2)})`
          : 'rgba(167, 139, 250, 0.16)';
        ctx.lineWidth = r === 1 ? 1.8 : 1;
        ctx.stroke();
      }
    }

    // Soft geometric Crystalline Pattern Bloom when achieving low entropy
    if (sim.bloomProgress > 0.04) {
      this.renderCrystallineBloom(ctx, sim, padX, padTop, boxW, boxH);
    }

    // Touch ripples
    for (const r of sim.ripples) {
      const progress = r.age / r.maxAge;
      const rx = padX + r.x * boxW;
      const ry = padTop + r.y * boxH;
      const rad = 10 + progress * Math.min(boxW, boxH) * 0.22;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(109, 194, 177, ${(1 - progress) * 0.55})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Draw particle trails & pastel particles
    const scaleR = Math.min(boxW, boxH);
    const isMicroDemo = !sim.titleDemoMode && sim.stage.id === 'tutorial' && sim.tutorialStep === 1;

    for (const p of sim.particles) {
      const px = padX + p.x * boxW;
      const py = padTop + p.y * boxH;
      const pr = Math.max(5.5, p.radius * scaleR);

      // Soft motion trail
      if (p.trail.length > 1) {
        ctx.beginPath();
        for (let i = 0; i < p.trail.length; i++) {
          const tx = padX + p.trail[i].x * boxW;
          const ty = padTop + p.trail[i].y * boxH;
          if (i === 0) ctx.moveTo(tx, ty);
          else ctx.lineTo(tx, ty);
        }
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = isMicroDemo ? 0.42 : 0.2;
        ctx.lineWidth = isMicroDemo ? 3 : 2;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Soft radial aura
      ctx.beginPath();
      ctx.arc(px, py, pr * 1.45, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.16;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Core pastel sphere
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Specular pastel highlight
      ctx.beginPath();
      ctx.arc(px - pr * 0.28, py - pr * 0.28, pr * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fill();

      // Velocity arrow in Tutorial Step 1 so reversible bounce direction is crystal clear
      if (isMicroDemo) {
        const vx = p.vx * 95;
        const vy = p.vy * 95;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + vx, py + vy);
        ctx.strokeStyle = '#2C3A47';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Reversed Time watermark badge in top-right of chamber
    if (sim.reversed && !sim.titleDemoMode) {
      ctx.save();
      ctx.font = '12px "Space Mono", monospace';
      ctx.fillStyle = 'rgba(91, 63, 168, 0.85)';
      ctx.textAlign = 'center';
      ctx.fillText('⟲ TIME REVERSED', padX + boxW * 0.5, padTop + 18);
      ctx.restore();
    }
  }

  private renderCrystallineBloom(
    ctx: CanvasRenderingContext2D,
    sim: EntropySimulation,
    padX: number,
    padTop: number,
    boxW: number,
    boxH: number,
  ): void {
    const b = sim.bloomProgress;
    const cx = padX + boxW * 0.5;
    const cy = padTop + boxH * 0.5;
    const maxR = Math.min(boxW, boxH) * 0.44 * (0.45 + 0.55 * b);

    ctx.save();
    // 1. Expanding sacred-geometry hexagonal crystal rings
    const rings = 3;
    for (let r = 1; r <= rings; r++) {
      const rad = (maxR / rings) * r;
      const rot = sim.elapsed * 0.14 * (r % 2 === 0 ? -1 : 1);
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const ang = rot + (i * Math.PI) / 3;
        const vx = cx + Math.cos(ang) * rad;
        const vy = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.fillStyle = `rgba(109, 194, 177, ${(0.045 * b).toFixed(3)})`;
      ctx.fill();
      ctx.strokeStyle = r === rings
        ? `rgba(233, 180, 76, ${(0.55 * b).toFixed(3)})`
        : `rgba(109, 194, 177, ${(0.42 * b).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Radial crystalline spokes
      for (let i = 0; i < 6; i++) {
        const ang = rot + (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
        ctx.strokeStyle = `rgba(233, 180, 76, ${(0.18 * b).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // 2. Connect nearby particles with delicate crystalline facet lines
    const maxLink = 0.19;
    ctx.lineWidth = 1.1;
    for (let i = 0; i < sim.particles.length; i++) {
      const a = sim.particles[i];
      for (let j = i + 1; j < sim.particles.length; j++) {
        const p2 = sim.particles[j];
        const d = Math.hypot(a.x - p2.x, a.y - p2.y);
        if (d < maxLink) {
          const alpha = (1 - d / maxLink) * 0.45 * b;
          ctx.strokeStyle = `rgba(109, 194, 177, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(padX + a.x * boxW, padTop + a.y * boxH);
          ctx.lineTo(padX + p2.x * boxW, padTop + p2.y * boxH);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  private renderEntropyGraph(sim: EntropySimulation): void {
    const ctx = this.graphCtx;
    const w = this.graphW;
    const h = this.graphH;
    const padL = 36;
    const padR = 14;
    const padT = 14;
    const padB = 22;
    const gw = Math.max(40, w - padL - padR);
    const gh = Math.max(30, h - padT - padB);

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    // Target Low-Entropy Zone (mint shaded band at bottom)
    const targetFrac = sim.stage.targetEntropy / 100;
    const targetY = padT + gh * (1 - targetFrac);
    ctx.fillStyle = 'rgba(109, 194, 177, 0.16)';
    ctx.fillRect(padL, targetY, gw, padT + gh - targetY);

    // Dashed target threshold line
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(70, 158, 141, 0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(padL, targetY);
    ctx.lineTo(padL + gw, targetY);
    ctx.stroke();
    ctx.restore();

    // Subtle Y-axis labels
    ctx.font = '10px "Space Mono", monospace';
    ctx.fillStyle = '#8395A7';
    ctx.textAlign = 'right';
    ctx.fillText('100', padL - 6, padT + 8);
    ctx.fillText('50', padL - 6, padT + gh * 0.5 + 3);
    ctx.fillText('0', padL - 6, padT + gh + 2);

    // Target zone caption
    ctx.fillStyle = '#469E8D';
    ctx.textAlign = 'left';
    ctx.fillText('LOW-ENTROPY ZONE', padL + 6, padT + gh - 5);

    // Arrow of Time X-axis caption
    ctx.fillStyle = sim.reversed ? '#6D4CCB' : '#8395A7';
    ctx.textAlign = 'right';
    ctx.fillText(sim.reversed ? '⟲ TIME REVERSED' : 'ARROW OF TIME →', padL + gw, h - 6);

    // Plot sweeping entropy curve
    const hist = sim.entropyHistory;
    if (hist.length < 2) return;

    const getX = (idx: number) => padL + (idx / (hist.length - 1)) * gw;
    const getY = (val: number) => padT + gh * (1 - Math.max(0, Math.min(100, val)) / 100);

    // Gradient area fill under curve
    const grad = ctx.createLinearGradient(0, padT, 0, padT + gh);
    grad.addColorStop(0, 'rgba(242, 132, 130, 0.26)');
    grad.addColorStop(0.65, 'rgba(167, 139, 250, 0.14)');
    grad.addColorStop(1, 'rgba(109, 194, 177, 0.22)');

    ctx.beginPath();
    ctx.moveTo(getX(0), padT + gh);
    for (let i = 0; i < hist.length; i++) {
      ctx.lineTo(getX(i), getY(hist[i].value));
    }
    ctx.lineTo(getX(hist.length - 1), padT + gh);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Sweeping stroke line
    ctx.beginPath();
    for (let i = 0; i < hist.length; i++) {
      const x = getX(i);
      const y = getY(hist[i].value);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    const ordered = sim.entropy <= sim.stage.targetEntropy;
    ctx.strokeStyle = sim.reversed ? '#A78BFA' : ordered ? '#469E8D' : '#E0706E';
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Live cursor dot
    const lastX = getX(hist.length - 1);
    const lastY = getY(hist[hist.length - 1].value);
    ctx.beginPath();
    ctx.arc(lastX, lastY, 5, 0, Math.PI * 2);
    ctx.fillStyle = ordered ? '#469E8D' : '#D96462';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  private renderFulcrum(sim: EntropySimulation): void {
    const ctx = this.fulcrumCtx;
    const w = this.fulcrumW;
    const h = this.fulcrumH;

    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.5;
    const pivotY = h * 0.54;
    const beamHalf = Math.min(w * 0.32, 106);
    const angle = sim.fulcrumTilt * 0.16; // radians: negative = left (order) lower, positive = right (drift) lower

    // Base pedestal
    ctx.fillStyle = '#E2DDD5';
    ctx.fillRect(cx - 26, h - 10, 52, 6);

    // Triangular fulcrum
    ctx.beginPath();
    ctx.moveTo(cx, pivotY - 4);
    ctx.lineTo(cx - 14, h - 10);
    ctx.lineTo(cx + 14, h - 10);
    ctx.closePath();
    ctx.fillStyle = '#576574';
    ctx.fill();

    // Tilting beam
    const lx = cx - Math.cos(angle) * beamHalf;
    const ly = pivotY - Math.sin(angle) * beamHalf;
    const rx = cx + Math.cos(angle) * beamHalf;
    const ry = pivotY + Math.sin(angle) * beamHalf;

    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(rx, ry);
    ctx.strokeStyle = '#2C3A47';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Center pivot pin
    ctx.beginPath();
    ctx.arc(cx, pivotY, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#E9B44C';
    ctx.fill();
    ctx.strokeStyle = '#2C3A47';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Left Pan: Order Force (Mint)
    this.drawScalePan(ctx, lx, ly, '#6DC2B1', 'ORDER', sim.orderWeight / 100);
    // Right Pan: Thermal Drift (Coral)
    const driftVisual = Math.min(1, sim.stage.thermalDriftStrength * 0.6 + (sim.speedControl / 100) * 0.5);
    this.drawScalePan(ctx, rx, ry, '#F28482', 'DRIFT', driftVisual);
  }

  private drawScalePan(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    color: string,
    label: string,
    weightFrac: number,
  ): void {
    const panW = 46;
    const blockH = 7 + weightFrac * 15;

    // Weight block resting on pan
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x - 16, y - blockH - 4, 32, blockH, 5);
    ctx.fill();

    // Pan plate
    ctx.beginPath();
    ctx.moveTo(x - panW * 0.5, y - 3);
    ctx.lineTo(x + panW * 0.5, y - 3);
    ctx.strokeStyle = '#576574';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Label below pan
    ctx.font = '10px "Space Mono", monospace';
    ctx.fillStyle = '#576574';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y + 14);
  }

  getChamberNormalizedCoords(clientX: number, clientY: number): { x: number; y: number } | null {
    const rect = this.simCanvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    const padX = 18;
    const padTop = 16;
    const padBottom = 64;
    const boxW = Math.max(80, rect.width - padX * 2);
    const boxH = Math.max(80, rect.height - padTop - padBottom);
    const nx = (lx - padX) / boxW;
    const ny = (ly - padTop) / boxH;
    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return null;
    return { x: nx, y: ny };
  }
}
