import type { DataChipDef, MissionDef } from './types';

export interface PlotHoverInfo {
  chip: DataChipDef;
  px: number;
  py: number;
}

export class TelescopePlotRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 300;
  private height = 220;
  private time = 0;
  private mission: MissionDef | null = null;
  private selectedChipId: string | null = null;
  private hoveredChipId: string | null = null;
  private onNodeSelect: (chipId: string) => void;
  private onHoverChange: (info: PlotHoverInfo | null) => void;
  private nodePositions: Array<{ chip: DataChipDef; x: number; y: number; r: number }> = [];

  constructor(
    canvas: HTMLCanvasElement,
    onNodeSelect: (chipId: string) => void,
    onHoverChange: (info: PlotHoverInfo | null) => void,
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context for telescope plot');
    }
    this.ctx = ctx;
    this.onNodeSelect = onNodeSelect;
    this.onHoverChange = onHoverChange;

    this.bindPointerEvents();
    this.resize();
  }

  public setMission(mission: MissionDef): void {
    this.mission = mission;
    this.hoveredChipId = null;
    this.onHoverChange(null);
  }

  public setSelectedChip(chipId: string | null): void {
    this.selectedChipId = chipId;
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public update(dt: number): void {
    this.time += dt;
  }

  private bindPointerEvents(): void {
    const findHit = (clientX: number, clientY: number) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      let closest: { chip: DataChipDef; x: number; y: number; dist: number } | null = null;
      for (const node of this.nodePositions) {
        const d = Math.hypot(x - node.x, y - node.y);
        if (d <= Math.max(26, node.r + 14) && (!closest || d < closest.dist)) {
          closest = { chip: node.chip, x: node.x, y: node.y, dist: d };
        }
      }
      return closest;
    };

    this.canvas.addEventListener('pointermove', (e) => {
      const hit = findHit(e.clientX, e.clientY);
      this.hoveredChipId = hit ? hit.chip.id : null;
      this.onHoverChange(hit ? { chip: hit.chip, px: hit.x, py: hit.y } : null);
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.hoveredChipId = null;
      this.onHoverChange(null);
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      const hit = findHit(e.clientX, e.clientY);
      if (hit) {
        this.onNodeSelect(hit.chip.id);
      }
    });
  }

  public render(): void {
    if (!this.mission) return;
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    this.nodePositions = [];

    // Background grid
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#080e1f';
    ctx.fillRect(0, 0, w, h);

    this.drawSubtleGrid(ctx, w, h);

    switch (this.mission.id) {
      case 'wien':
        this.drawWienPlot(ctx, w, h, this.mission);
        break;
      case 'stefan':
        this.drawStefanPlot(ctx, w, h, this.mission);
        break;
      case 'kepler':
        this.drawKeplerPlot(ctx, w, h, this.mission);
        break;
      case 'doppler':
        this.drawDopplerPlot(ctx, w, h, this.mission);
        break;
    }
  }

  private drawSubtleGrid(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.strokeStyle = 'rgba(110, 165, 255, 0.09)';
    ctx.lineWidth = 1;
    const stepX = Math.max(36, w / 8);
    const stepY = Math.max(32, h / 5);
    for (let x = stepX; x < w; x += stepX) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = stepY; y < h; y += stepY) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }

  private drawInteractiveMarker(
    ctx: CanvasRenderingContext2D,
    chip: DataChipDef,
    x: number,
    y: number,
    color: string,
    labelText: string,
    labelOffset: { dx: number; dy: number } = { dx: 12, dy: -10 },
  ): void {
    this.nodePositions.push({ chip, x, y, r: 10 });
    const isSelected = this.selectedChipId === chip.id;
    const isHovered = this.hoveredChipId === chip.id;
    const pulse = 1 + 0.14 * Math.sin(this.time * 4.2);

    ctx.save();
    // Outer pulse ring
    ctx.strokeStyle = isSelected ? '#ffbe55' : color;
    ctx.lineWidth = isSelected || isHovered ? 2.5 : 1.6;
    ctx.globalAlpha = isSelected || isHovered ? 0.95 : 0.6;
    ctx.beginPath();
    ctx.arc(x, y, (isSelected ? 13 : 10) * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Core glowing dot
    ctx.globalAlpha = 1;
    ctx.fillStyle = isSelected ? '#ffbe55' : color;
    ctx.beginPath();
    ctx.arc(x, y, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Crisp label pill
    ctx.font = '700 11px SpaceMono, monospace';
    const textW = ctx.measureText(labelText).width;
    const padX = 6;
    const boxW = textW + padX * 2;
    const boxH = 20;
    let bx = x + labelOffset.dx;
    let by = y + labelOffset.dy - boxH / 2;
    bx = Math.max(6, Math.min(this.width - boxW - 6, bx));
    by = Math.max(6, Math.min(this.height - boxH - 6, by));

    ctx.fillStyle = 'rgba(11, 16, 33, 0.9)';
    ctx.strokeStyle = isSelected ? '#ffbe55' : color;
    ctx.lineWidth = 1.2;
    this.roundRect(ctx, bx, by, boxW, boxH, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, bx + padX, by + boxH / 2 + 0.5);
    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* ==================== MISSION 1: WIEN'S LAW ==================== */
  private drawWienPlot(ctx: CanvasRenderingContext2D, w: number, h: number, mission: MissionDef): void {
    const padL = 44;
    const padR = 20;
    const padT = 22;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    // Visible light rainbow vertical band (380 nm to 750 nm out of 100..1100 nm)
    const nmToX = (nm: number) => padL + ((nm - 100) / 1000) * plotW;
    const visX1 = nmToX(380);
    const visX2 = nmToX(750);
    const grad = ctx.createLinearGradient(visX1, 0, visX2, 0);
    grad.addColorStop(0, 'rgba(139, 92, 246, 0.25)');
    grad.addColorStop(0.25, 'rgba(59, 130, 246, 0.25)');
    grad.addColorStop(0.5, 'rgba(34, 197, 94, 0.22)');
    grad.addColorStop(0.75, 'rgba(250, 204, 21, 0.24)');
    grad.addColorStop(1, 'rgba(239, 68, 68, 0.26)');
    ctx.fillStyle = grad;
    ctx.fillRect(visX1, padT, visX2 - visX1, plotH);

    // Visible band label
    ctx.font = '700 10px SpaceMono, monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.textAlign = 'center';
    ctx.fillText('VISIBLE LIGHT', (visX1 + visX2) * 0.5, padT + 13);
    ctx.textAlign = 'left';

    // Axes
    ctx.strokeStyle = 'rgba(148, 184, 255, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.lineTo(padL + plotW, padT + plotH);
    ctx.stroke();

    // Axis captions
    ctx.fillStyle = '#9eb3d6';
    ctx.font = '700 10px SpaceMono, monospace';
    ctx.textAlign = 'center';
    for (const nm of [200, 400, 600, 800, 1000]) {
      const tx = nmToX(nm);
      ctx.fillText(`${nm}`, tx, padT + plotH + 15);
    }
    ctx.fillText('Wavelength (nm)', padL + plotW * 0.5, h - 5);
    ctx.save();
    ctx.translate(14, padT + plotH * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Brightness', 0, 0);
    ctx.restore();
    ctx.textAlign = 'left';

    // Blackbody Planck-like curve peaking cleanly at 264 nm (T = 10,977 K)
    const intensityAt = (nm: number) => {
      const T = 10977;
      const c2 = 1.4388e7; // nm * K
      const val = Math.pow(264 / nm, 5) * (Math.exp(c2 / (264 * T)) - 1) / (Math.exp(c2 / (nm * T)) - 1);
      return Math.max(0, Math.min(1, val));
    };

    ctx.save();
    ctx.beginPath();
    const samples = 90;
    for (let i = 0; i <= samples; i++) {
      const nm = 110 + (980 * i) / samples;
      const x = nmToX(nm);
      const y = padT + plotH - intensityAt(nm) * (plotH * 0.86);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#38e0ff';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#38e0ff';
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.restore();

    // Vertical dashed guide at peak (264 nm)
    const peakX = nmToX(264);
    const peakY = padT + plotH - intensityAt(264) * (plotH * 0.86);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(56, 224, 255, 0.65)';
    ctx.beginPath();
    ctx.moveTo(peakX, peakY);
    ctx.lineTo(peakX, padT + plotH);
    ctx.stroke();
    ctx.restore();

    // Pulsing blue-white Rigel star preview in upper-right corner
    const starX = padL + plotW - 34;
    const starY = padT + 30;
    const glowR = 20 + 3 * Math.sin(this.time * 3);
    const sg = ctx.createRadialGradient(starX, starY, 2, starX, starY, glowR);
    sg.addColorStop(0, '#ffffff');
    sg.addColorStop(0.35, '#93e5ff');
    sg.addColorStop(1, 'rgba(56, 224, 255, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(starX, starY, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Interactive plot nodes for measurable chips
    const peakChip = mission.chips.find((c) => c.id === 'wien_peak');
    const visChip = mission.chips.find((c) => c.id === 'wien_vis');
    const irChip = mission.chips.find((c) => c.id === 'wien_ir');

    if (peakChip) {
      this.drawInteractiveMarker(ctx, peakChip, peakX, peakY, '#38e0ff', 'PEAK: 264 nm', { dx: 12, dy: -4 });
    }
    if (visChip) {
      const vx = nmToX(550);
      const vy = padT + plotH - intensityAt(550) * (plotH * 0.86);
      this.drawInteractiveMarker(ctx, visChip, vx, vy, '#34d399', '550 nm', { dx: 10, dy: -12 });
    }
    if (irChip) {
      const ix = nmToX(920);
      const iy = padT + plotH - intensityAt(920) * (plotH * 0.86);
      this.drawInteractiveMarker(ctx, irChip, ix, iy, '#fb7185', '920 nm', { dx: -72, dy: -14 });
    }
  }

  /* ==================== MISSION 2: STEFAN-BOLTZMANN ==================== */
  private drawStefanPlot(ctx: CanvasRenderingContext2D, w: number, h: number, mission: MissionDef): void {
    const padL = 44;
    const padR = 22;
    const padT = 22;
    const padB = 32;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    // Axes
    ctx.strokeStyle = 'rgba(255, 190, 85, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.lineTo(padL + plotW, padT + plotH);
    ctx.stroke();

    ctx.fillStyle = '#9eb3d6';
    ctx.font = '700 10px SpaceMono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Surface Temperature T (K) →', padL + plotW * 0.5, h - 8);
    ctx.save();
    ctx.translate(14, padT + plotH * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Radius R', 0, 0);
    ctx.restore();
    ctx.textAlign = 'left';

    // Draw reference stars: Proxima Centauri (cool small), Sun (medium yellow), Sirius A (hot large blue-white)
    const drawStarOrb = (
      x: number,
      y: number,
      coreR: number,
      cInner: string,
      cOuter: string,
      title: string,
      highlight: boolean,
    ) => {
      const pulse = highlight ? 1 + 0.08 * Math.sin(this.time * 3.4) : 1;
      const g = ctx.createRadialGradient(x, y, coreR * 0.2, x, y, coreR * 2.4 * pulse);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, cInner);
      g.addColorStop(1, cOuter);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, coreR * 2.4 * pulse, 0, Math.PI * 2);
      ctx.fill();

      if (highlight) {
        ctx.strokeStyle = 'rgba(255, 190, 85, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(x, y, coreR * 1.65, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.font = '700 11px ChakraPetch, sans-serif';
      ctx.fillStyle = '#eef5ff';
      ctx.textAlign = 'center';
      ctx.fillText(title, x, y + coreR * 1.9 + 12);
      ctx.textAlign = 'left';
    };

    const proxX = padL + plotW * 0.16;
    const proxY = padT + plotH * 0.76;
    drawStarOrb(proxX, proxY, 8, '#fb7185', 'rgba(251,113,133,0)', 'Proxima (3,040 K)', false);

    const sunX = padL + plotW * 0.44;
    const sunY = padT + plotH * 0.54;
    drawStarOrb(sunX, sunY, 15, '#ffbe55', 'rgba(255,190,85,0)', 'Sun (Ref)', false);

    const siriusX = padL + plotW * 0.74;
    const siriusY = padT + plotH * 0.32;
    drawStarOrb(siriusX, siriusY, 22, '#93e5ff', 'rgba(56,224,255,0)', 'TARGET: SIRIUS A', true);

    // Interactive markers
    const rChip = mission.chips.find((c) => c.id === 'sb_radius');
    const tChip = mission.chips.find((c) => c.id === 'sb_temp');
    const sunChip = mission.chips.find((c) => c.id === 'sb_sun_t');

    if (rChip) {
      this.drawInteractiveMarker(ctx, rChip, siriusX - 24, siriusY - 12, '#38e0ff', 'R = 1.19×10⁹ m', {
        dx: -124,
        dy: -10,
      });
    }
    if (tChip) {
      this.drawInteractiveMarker(ctx, tChip, siriusX + 22, siriusY + 8, '#ffbe55', 'T = 9,940 K', {
        dx: -108,
        dy: 32,
      });
    }
    if (sunChip) {
      this.drawInteractiveMarker(ctx, sunChip, sunX, sunY - 18, '#fde68a', 'Sun: 5,778 K', {
        dx: -42,
        dy: -18,
      });
    }
  }

  /* ==================== MISSION 3: KEPLER'S THIRD LAW ==================== */
  private drawKeplerPlot(ctx: CanvasRenderingContext2D, w: number, h: number, mission: MissionDef): void {
    const cx = w * 0.48;
    const cy = h * 0.52;
    const rx = Math.min(w * 0.36, 175);
    const ry = Math.min(h * 0.34, 86);
    const focalShift = rx * 0.55;
    const bhX = cx + focalShift;
    const bhY = cy;

    // Semi-major axis dashed caliper across center
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - rx, cy);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.restore();

    // Elliptical orbit path of Star S2
    ctx.strokeStyle = 'rgba(56, 224, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Glowing Sagittarius A* Black Hole + accretion disk
    const accGrad = ctx.createRadialGradient(bhX, bhY, 6, bhX, bhY, 32);
    accGrad.addColorStop(0, '#000000');
    accGrad.addColorStop(0.32, '#04060d');
    accGrad.addColorStop(0.45, '#ff9d2e');
    accGrad.addColorStop(0.7, 'rgba(255, 130, 40, 0.45)');
    accGrad.addColorStop(1, 'rgba(255, 130, 40, 0)');
    ctx.fillStyle = accGrad;
    ctx.beginPath();
    ctx.arc(bhX, bhY, 32, 0, Math.PI * 2);
    ctx.fill();

    // Event horizon black core
    ctx.fillStyle = '#02040a';
    ctx.beginPath();
    ctx.arc(bhX, bhY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffbe55';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.font = '700 10px SpaceMono, monospace';
    ctx.fillStyle = '#ffbe55';
    ctx.textAlign = 'center';
    ctx.fillText('Sgr A*', bhX, bhY + 26);
    ctx.textAlign = 'left';

    // Animated orbiting Star S2 (accelerates near periapsis!)
    const orbitAngle = this.time * 1.1;
    const starX = cx + Math.cos(orbitAngle) * rx;
    const starY = cy + Math.sin(orbitAngle) * ry;

    const s2Glow = ctx.createRadialGradient(starX, starY, 1, starX, starY, 14);
    s2Glow.addColorStop(0, '#ffffff');
    s2Glow.addColorStop(0.4, '#38e0ff');
    s2Glow.addColorStop(1, 'rgba(56, 224, 255, 0)');
    ctx.fillStyle = s2Glow;
    ctx.beginPath();
    ctx.arc(starX, starY, 14, 0, Math.PI * 2);
    ctx.fill();

    // Interactive measurement markers
    const aChip = mission.chips.find((c) => c.id === 'kep_a');
    const pChip = mission.chips.find((c) => c.id === 'kep_p');
    const rminChip = mission.chips.find((c) => c.id === 'kep_rmin');

    if (aChip) {
      this.drawInteractiveMarker(ctx, aChip, cx - rx * 0.48, cy, '#a78bfa', 'a = 1,020 AU', {
        dx: -46,
        dy: -22,
      });
    }
    if (pChip) {
      this.drawInteractiveMarker(ctx, pChip, cx - rx * 0.35, cy - ry * 0.9, '#38e0ff', 'P = 16.05 yr', {
        dx: 12,
        dy: -4,
      });
    }
    if (rminChip) {
      this.drawInteractiveMarker(ctx, rminChip, cx + rx, cy, '#fb7185', 'r_min: 120 AU', {
        dx: -48,
        dy: 36,
      });
    }
  }

  /* ==================== MISSION 4: DOPPLER REDSHIFT ==================== */
  private drawDopplerPlot(ctx: CanvasRenderingContext2D, w: number, h: number, mission: MissionDef): void {
    const padL = 22;
    const padR = 22;
    const barW = w - padL - padR;
    const barH = Math.max(30, Math.min(44, h * 0.19));
    const topY = h * 0.24;
    const botY = h * 0.6;

    const nmToX = (nm: number) => padL + ((nm - 400) / 420) * barW;

    const drawSpectrumBar = (y: number, title: string) => {
      ctx.font = '700 11px SpaceMono, monospace';
      ctx.fillStyle = '#cfe0ff';
      ctx.fillText(title, padL, y - 8);

      const g = ctx.createLinearGradient(padL, 0, padL + barW, 0);
      g.addColorStop(0, '#4c1d95');
      g.addColorStop(0.22, '#2563eb');
      g.addColorStop(0.42, '#059669');
      g.addColorStop(0.62, '#ca8a04');
      g.addColorStop(0.8, '#dc2626');
      g.addColorStop(1, '#450a0a');
      ctx.fillStyle = g;
      this.roundRect(ctx, padL, y, barW, barH, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    };

    drawSpectrumBar(topY, 'LAB REST SPECTRUM (Earth Reference)');
    drawSpectrumBar(botY, 'QUASAR 3C 273 OBSERVED SPECTRUM (Redshifted!)');

    // Spectral lines
    const xHb = nmToX(486.1);
    const xRest = nmToX(656.3);
    const xObs = nmToX(760.0);

    const drawSpectralLine = (x: number, y: number, color: string) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.5;
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(x, y + 2);
      ctx.lineTo(x, y + barH - 2);
      ctx.stroke();
      ctx.restore();
    };

    drawSpectralLine(xHb, topY, '#38e0ff');
    drawSpectralLine(xRest, topY, '#ff6b6b');
    drawSpectralLine(xObs, botY, '#ff3b5c');

    // Glowing redshift shift arrow connecting λ₀ to λ_obs
    const midY = (topY + barH + botY) * 0.5;
    ctx.save();
    ctx.strokeStyle = '#ffbe55';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(xRest, topY + barH + 2);
    ctx.lineTo(xRest, midY);
    ctx.lineTo(xObs, midY);
    ctx.lineTo(xObs, botY - 4);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '700 10px SpaceMono, monospace';
    ctx.fillStyle = '#ffbe55';
    ctx.textAlign = 'center';
    ctx.fillText('REDSHIFT Δλ →', (xRest + xObs) * 0.5, midY - 6);
    ctx.textAlign = 'left';
    ctx.restore();

    // Scale footer
    ctx.font = '700 10px SpaceMono, monospace';
    ctx.fillStyle = '#9eb3d6';
    for (const nm of [450, 550, 650, 750]) {
      ctx.fillText(`${nm} nm`, nmToX(nm) - 18, botY + barH + 16);
    }

    // Interactive markers
    const restChip = mission.chips.find((c) => c.id === 'dop_rest');
    const obsChip = mission.chips.find((c) => c.id === 'dop_obs');
    const hbChip = mission.chips.find((c) => c.id === 'dop_hb');

    if (restChip) {
      this.drawInteractiveMarker(ctx, restChip, xRest, topY + barH * 0.5, '#ffbe55', 'λ₀: 656.3 nm', {
        dx: -102,
        dy: -2,
      });
    }
    if (obsChip) {
      this.drawInteractiveMarker(ctx, obsChip, xObs, botY + barH * 0.5, '#fb7185', 'λ_obs: 760.0 nm', {
        dx: -124,
        dy: 0,
      });
    }
    if (hbChip) {
      this.drawInteractiveMarker(ctx, hbChip, xHb, topY + barH * 0.5, '#38e0ff', 'H-β: 486.1', {
        dx: 12,
        dy: 0,
      });
    }
  }
}
