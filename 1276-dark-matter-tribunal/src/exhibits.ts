import type { CandidateId, ExhibitControlsState } from './types';

function setupHiDpiCanvas(canvas: HTMLCanvasElement): { ctx: CanvasRenderingContext2D; w: number; h: number } | null {
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(320, Math.round(rect.width || 640));
  const h = Math.max(180, Math.round(rect.height || 360));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

// Scientific model curves for Exhibit A (km/s as a function of radius r in kpc)
export function observedVelocity(r: number): number {
  if (r <= 0.1) return 0;
  return 225 * (1 - Math.exp(-r / 3.4));
}

export function newtonianVisibleVelocity(r: number): number {
  if (r <= 0.1) return 0;
  const peak = 215 * Math.sqrt(r / 4.2) * Math.exp(-0.18 * (r - 4.2));
  const kepler = 240 / Math.sqrt(Math.max(r, 4.2) / 3.2);
  return r < 4.8 ? Math.min(210, 215 * (1 - Math.exp(-r / 2.2))) : Math.min(peak, kepler);
}

export function candidateRotationVelocity(r: number, cand: CandidateId): number {
  const obs = observedVelocity(r);
  const newt = newtonianVisibleVelocity(r);
  switch (cand) {
    case 'wimps':
      return obs + (r < 4 ? 10 * Math.sin(r) : 3);
    case 'axions':
      return obs - (r < 3 ? 8 : 2);
    case 'pbh':
      return newt + (obs - newt) * 0.62;
    case 'mond':
      return obs + 2 * Math.cos(r * 0.3);
  }
}

export function drawRotationCurve(canvas: HTMLCanvasElement, controls: ExhibitControlsState): void {
  const setup = setupHiDpiCanvas(canvas);
  if (!setup) return;
  const { ctx, w, h } = setup;

  // Deep space graph backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#070d1f');
  bg.addColorStop(1, '#0b1530');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const padL = 54;
  const padR = 18;
  const padT = 26;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const toX = (r: number) => padL + (r / 30) * plotW;
  const toY = (v: number) => padT + plotH - (v / 280) * plotH;

  // Grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
  ctx.lineWidth = 1;
  for (let v = 0; v <= 250; v += 50) {
    const y = toY(v);
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - padR, y);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 11px SpaceMono, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${v}`, padL - 7, y + 4);
  }
  for (let r = 0; r <= 30; r += 5) {
    const x = toX(r);
    ctx.beginPath();
    ctx.moveTo(x, padT);
    ctx.lineTo(x, padT + plotH);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 11px SpaceMono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${r}`, x, h - 14);
  }

  // Axis titles
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 12px ChakraPetch, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Distance from Galactic Center (kpc)', padL + plotW * 0.5, h - 2);
  ctx.save();
  ctx.translate(14, padT + plotH * 0.5);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('Speed (km/s)', 0, 0);
  ctx.restore();

  // Shaded "Missing Gravity Gap" between Observed and Newtonian
  ctx.beginPath();
  for (let r = 0; r <= 30; r += 0.5) {
    const x = toX(r);
    const y = toY(observedVelocity(r));
    if (r === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  for (let r = 30; r >= 0; r -= 0.5) {
    ctx.lineTo(toX(r), toY(newtonianVisibleVelocity(r)));
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(244, 63, 142, 0.14)';
  ctx.fill();

  // Newtonian visible-only curve (dashed pink)
  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = '#f43f8e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let r = 0; r <= 30; r += 0.4) {
    const x = toX(r);
    const y = toY(newtonianVisibleVelocity(r));
    if (r === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();

  // Candidate overlay curves
  const candColors: Record<CandidateId, string> = {
    wimps: '#a78bfa',
    axions: '#34d399',
    pbh: '#fbbf24',
    mond: '#fb923c',
  };
  const curvesToDraw: CandidateId[] =
    controls.selectedCurve === 'all' ? ['wimps', 'pbh', 'mond'] : [controls.selectedCurve];

  for (const cid of curvesToDraw) {
    ctx.strokeStyle = candColors[cid];
    ctx.lineWidth = controls.selectedCurve === cid ? 3 : 2;
    ctx.beginPath();
    for (let r = 0; r <= 30; r += 0.4) {
      const x = toX(r);
      const y = toY(candidateRotationVelocity(r, cid));
      if (r === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Observed real telescope data (glowing cyan + dots)
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let r = 0; r <= 30; r += 0.4) {
    const x = toX(r);
    const y = toY(observedVelocity(r));
    if (r === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  for (let r = 3; r <= 28; r += 3.5) {
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(toX(r), toY(observedVelocity(r)), 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Interactive Radius Scanner line
  const scanX = toX(controls.radiusKpc);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(scanX, padT);
  ctx.lineTo(scanX, padT + plotH);
  ctx.stroke();

  const vObs = Math.round(observedVelocity(controls.radiusKpc));
  const vNewt = Math.round(newtonianVisibleVelocity(controls.radiusKpc));
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(scanX, toY(vObs), 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f43f8e';
  ctx.beginPath();
  ctx.arc(scanX, toY(vNewt), 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Top legend pills
  ctx.font = '700 11px ChakraPetch, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('● Observed Stars (Flat)', padL + 4, 16);
  ctx.fillStyle = '#f43f8e';
  ctx.fillText('-- Visible Matter Only (Drops)', padL + 150, 16);
}

// Scientific model curves for Exhibit B (CMB acoustic power spectrum)
function cmbObserved(x: number): number {
  // x in [0, 1] representing multipole l from 50 to 1200
  const p1 = 1.0 * Math.exp(-Math.pow((x - 0.24) / 0.1, 2));
  const p2 = 0.48 * Math.exp(-Math.pow((x - 0.55) / 0.085, 2));
  const p3 = 0.45 * Math.exp(-Math.pow((x - 0.82) / 0.08, 2));
  const base = 0.08 + 0.06 * Math.exp(-x * 2);
  return base + p1 + p2 + p3;
}

function cmbMond(x: number): number {
  // MOND matches Peak 1 roughly, over/under-shoots Peak 2, and collapses on Peak 3!
  const p1 = 0.96 * Math.exp(-Math.pow((x - 0.24) / 0.105, 2));
  const p2 = 0.55 * Math.exp(-Math.pow((x - 0.54) / 0.09, 2));
  const p3 = 0.14 * Math.exp(-Math.pow((x - 0.82) / 0.08, 2)); // Collapses without dark matter!
  const base = 0.06 + 0.05 * Math.exp(-x * 2);
  return base + p1 + p2 + p3;
}

export function drawCmbSpectrum(canvas: HTMLCanvasElement, controls: ExhibitControlsState): void {
  const setup = setupHiDpiCanvas(canvas);
  if (!setup) return;
  const { ctx, w, h } = setup;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#070b1a');
  bg.addColorStop(1, '#101630');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const padL = 46;
  const padR = 18;
  const padT = 26;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const toX = (t: number) => padL + t * plotW;
  const toY = (val: number) => padT + plotH - (val / 1.25) * plotH;

  // Highlight active peak zone
  const peakCenters: Record<1 | 2 | 3, number> = { 1: 0.24, 2: 0.55, 3: 0.82 };
  const activeCenter = peakCenters[controls.multipolePeak];
  ctx.fillStyle = 'rgba(251, 191, 36, 0.13)';
  ctx.fillRect(toX(activeCenter - 0.09), padT, plotW * 0.18, plotH);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(toX(activeCenter - 0.09), padT, plotW * 0.18, plotH);

  // Subtle horizontal grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padT + (plotH * i) / 4;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - padR, y);
    ctx.stroke();
  }

  // Peak labels
  const labels: Array<{ peak: 1 | 2 | 3; x: number; text: string }> = [
    { peak: 1, x: 0.24, text: 'Peak 1 (Geometry)' },
    { peak: 2, x: 0.55, text: 'Peak 2 (Normal Matter)' },
    { peak: 3, x: 0.82, text: 'Peak 3 (Dark Matter!)' },
  ];
  for (const lb of labels) {
    ctx.fillStyle = controls.multipolePeak === lb.peak ? '#fde68a' : '#94a3b8';
    ctx.font = '700 11px ChakraPetch, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lb.text, toX(lb.x), h - 14);
  }

  // MOND curve (dashed orange/pink)
  if (controls.cmbCompare === 'mond') {
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#f43f8e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const t = i / 100;
      const x = toX(t);
      const y = toY(cmbMond(t));
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  } else {
    // Cold Dark Matter (WIMPs / Axions) precision fit (emerald glow)
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const t = i / 100;
      const x = toX(t);
      const y = toY(cmbObserved(t));
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Observed Planck data dots (bright cyan)
  for (let i = 4; i <= 96; i += 4) {
    const t = i / 100;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(toX(t), toY(cmbObserved(t)), 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gap indicator on Peak 3 when viewing MOND
  if (controls.cmbCompare === 'mond') {
    const px = toX(0.82);
    const yObs = toY(cmbObserved(0.82));
    const yMond = toY(cmbMond(0.82));
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, yObs);
    ctx.lineTo(px, yMond);
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 11px ChakraPetch, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Peak 3 Fails!', px, yObs - 8);
  }

  // Legend
  ctx.font = '700 11px ChakraPetch, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('● Observed CMB Data', padL + 4, 16);
  if (controls.cmbCompare === 'cdm') {
    ctx.fillStyle = '#34d399';
    ctx.fillText('— Cold Dark Matter Fit (Exact Match)', padL + 145, 16);
  } else {
    ctx.fillStyle = '#f43f8e';
    ctx.fillText('-- MOND Prediction (3rd Peak Drops)', padL + 145, 16);
  }
}

// Exhibit C Bullet Cluster cross-section readout helper
export function getBulletScanReadout(scanXPercent: number): {
  zoneLabel: string;
  pinkGasPct: number;
  blueGravityPct: number;
  insight: string;
} {
  // Pink X-ray gas peaks in the center (~48%), blue lensing gravity peaks on left (~18%) and right (~82%) flanks!
  const gasCenter = Math.exp(-Math.pow((scanXPercent - 50) / 16, 2));
  const gravLeft = Math.exp(-Math.pow((scanXPercent - 18) / 11, 2));
  const gravRight = Math.exp(-Math.pow((scanXPercent - 82) / 11, 2));

  const pinkGasPct = Math.round(gasCenter * 96);
  const blueGravityPct = Math.round(Math.max(gravLeft, gravRight) * 95 + gasCenter * 12);

  if (scanXPercent < 32) {
    return {
      zoneLabel: 'Left Outer Flank (Blue Lensing Peak)',
      pinkGasPct,
      blueGravityPct: Math.min(100, blueGravityPct),
      insight:
        'Strong BLUE gravity here with almost NO pink normal gas! Invisible dark matter sailed cleanly past the crash.',
    };
  }
  if (scanXPercent > 68) {
    return {
      zoneLabel: 'Right Outer Flank (Blue Lensing Peak)',
      pinkGasPct,
      blueGravityPct: Math.min(100, blueGravityPct),
      insight:
        'Strong BLUE gravity on the leading flank! Collisionless dark matter passed straight through while gas lagged behind.',
    };
  }
  return {
    zoneLabel: 'Central Collision Zone (Pink X-Ray Gas)',
    pinkGasPct,
    blueGravityPct: Math.min(100, blueGravityPct),
    insight:
      'Huge shock-heated PINK normal gas stuck in the center—yet gravity is weak here! This breaks pure MOND.',
  };
}
