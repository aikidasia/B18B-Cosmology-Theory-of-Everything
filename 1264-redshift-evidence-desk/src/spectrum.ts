import type { GalaxyCase, ModelFitResult, ModelId } from './types';

const LYMAN_ALPHA_REST_UM = 0.121567;
const WL_MIN = 0.7;
const WL_MAX = 3.2;
const NUM_SAMPLES = 54;

/** Deterministic pseudo-random helper so each case's JWST noise is stable */
function seededNoise(seed: number, i: number): number {
  const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453123;
  return (x - Math.floor(x)) * 2 - 1;
}

/**
 * Computes continuum + emission flux at wavelength `wl` (micrometers)
 * for a given redshift `z` and active physical models.
 */
function evalPhysicsSpectrum(
  wl: number,
  z: number,
  models: Set<ModelId>,
  caseData: GalaxyCase,
): number {
  const lymanBreakUm = LYMAN_ALPHA_REST_UM * (1 + z);

  // Smooth sigmoid transition at the Lyman Break (neutral IGM absorption)
  const breakWidth = 0.032;
  const transmission = 1 / (1 + Math.exp(-(wl - lymanBreakUm) / breakWidth));
  if (transmission < 0.005) {
    return 0.02 * transmission;
  }

  // Normalized UV wavelength past the break
  const relWl = Math.max(0.08, (wl - lymanBreakUm + 0.18) / 0.9);

  // Base standard smooth star-formation amplitude (intentionally dimmer than bright JWST targets)
  let amplitude = 0.42 * caseData.baseFlux;
  let uvSlope = -1.25; // Standard dusty/moderate UV slope
  let dustAtten = 0.42; // Standard dust dimming

  if (models.has('standard') && models.size === 1) {
    // Baseline pre-JWST smooth model
    amplitude = 0.42 * caseData.baseFlux;
  } else if (models.size === 0) {
    return 0.04;
  }

  // Each active refinement contributes physically meaningful changes
  if (models.has('bursty')) {
    amplitude *= 1.95;
    uvSlope -= 0.35;
  }
  if (models.has('top_heavy')) {
    amplitude *= 1.65;
    uvSlope -= 0.3;
  }
  if (models.has('dust_free')) {
    dustAtten = 0.0;
    amplitude *= 1.55;
    uvSlope -= 0.75;
  }
  if (models.has('agn')) {
    // Compact AGN adds continuum boost + broad emission line
    amplitude *= 1.38;
    uvSlope -= 0.2;
  }

  // Apply dust attenuation (dims shorter UV wavelengths more strongly)
  const dustCurve = Math.exp(-dustAtten / Math.pow(relWl, 0.75));
  let flux = amplitude * Math.pow(relWl, uvSlope * 0.42) * dustCurve;

  // Broad AGN emission feature if AGN model is enabled
  if (models.has('agn')) {
    const restLine = caseData.agnFeature?.restWavelengthUm ?? 0.1909;
    const lineCenter = restLine * (1 + z);
    const lineWidth = caseData.agnFeature?.widthUm ?? 0.085;
    const lineStrength = caseData.agnFeature?.strength ?? 1.8;
    const gauss = Math.exp(-0.5 * Math.pow((wl - lineCenter) / lineWidth, 2));
    flux += lineStrength * gauss;
  }

  return Math.max(0.01, flux * transmission);
}

/** Evaluates the observed JWST spectrum + model fit statistics */
export function evaluateSpectrumFit(
  caseData: GalaxyCase,
  sliderZ: number,
  activeModels: Set<ModelId>,
  redshiftVerified: boolean,
): ModelFitResult {
  const trueModels = new Set<ModelId>(caseData.requiredModels);
  const seed = caseData.index * 19 + 7;

  const observedPoints: { wl: number; flux: number; err: number }[] = [];
  const modelPoints: { wl: number; flux: number }[] = [];

  let chiSqSum = 0;
  let validBins = 0;

  for (let i = 0; i < NUM_SAMPLES; i++) {
    const t = i / (NUM_SAMPLES - 1);
    const wl = WL_MIN + t * (WL_MAX - WL_MIN);

    const trueFlux = evalPhysicsSpectrum(
      wl,
      caseData.trueRedshift,
      trueModels,
      caseData,
    );
    const err = Math.max(0.055, trueFlux * 0.085);
    const obsFlux = Math.max(0.01, trueFlux + seededNoise(seed, i) * err * 0.52);
    observedPoints.push({ wl, flux: obsFlux, err });

    const evalZ = redshiftVerified ? caseData.trueRedshift : sliderZ;
    const modFlux = evalPhysicsSpectrum(wl, evalZ, activeModels, caseData);
    modelPoints.push({ wl, flux: modFlux });

    const diff = obsFlux - modFlux;
    chiSqSum += (diff * diff) / (err * err * 2.4);
    validBins++;
  }

  const rawChiSq = chiSqSum / Math.max(1, validBins);
  const chiSq = Number(Math.max(0.85, rawChiSq).toFixed(2));

  // Check exact physical model match for clean educational clarity
  const required = caseData.requiredModels;
  const nonStandardActive = [...activeModels].filter((m) => m !== 'standard');
  const exactModelMatch =
    redshiftVerified &&
    nonStandardActive.length === required.length &&
    required.every((r) => activeModels.has(r));

  let fitPercent: number;
  if (activeModels.size === 0) {
    fitPercent = 0;
  } else if (exactModelMatch) {
    fitPercent = Math.min(99, Math.max(93, Math.round(100 - (chiSq - 0.85) * 4)));
  } else {
    // Map chi-square smoothly to 8%..84% so partial matches show clear progress
    const score = 100 / (1 + Math.pow(Math.max(0, rawChiSq - 0.65) / 4.2, 0.92));
    fitPercent = Math.max(8, Math.min(84, Math.round(score)));
  }

  const isMatch = exactModelMatch && fitPercent >= 88;

  // Build plain-English diagnostic guidance
  let diagnostic = '';
  if (!redshiftVerified) {
    diagnostic =
      'Step 1: Align the cyan Lyman-Break cursor with the sharp cliff in the spectrum and click "Verify Redshift".';
  } else if (activeModels.size === 0) {
    diagnostic = 'Toggle at least one physical model below to compare it against JWST data.';
  } else if (isMatch) {
    diagnostic = `Strong match! Reduced χ² = ${chiSq.toFixed(2)}. Ready to issue your scientific verdict!`;
  } else if (activeModels.has('standard') && activeModels.size === 1) {
    diagnostic =
      'Standard Smooth Star Formation is far too dim to match the bright JWST observation. Try testing early-galaxy physics!';
  } else {
    const missing = required.filter((r) => !activeModels.has(r));
    const extras = nonStandardActive.filter((a) => !required.includes(a));
    if (missing.includes('agn')) {
      diagnostic =
        'Notice the tall, broad emission spike in the JWST data! Stars alone cannot make that—try a Feeding Black Hole (AGN).';
    } else if (extras.includes('agn') && !required.includes('agn')) {
      diagnostic =
        'Your model adds a huge emission spike that is NOT in the JWST spectrum—turn off Feeding Black Hole (AGN).';
    } else if (missing.length > 0 && extras.length === 0) {
      diagnostic =
        'Getting closer! Your model is still slightly too dim or sloped wrong—try adding another refinement model.';
    } else if (extras.length > 0) {
      diagnostic =
        'Your model overshoots the observed brightness—try turning off an extra model to tighten the fit.';
    } else {
      diagnostic = 'Keep refining your model combination until Model Fit reaches ≥ 88%.';
    }
  }

  return {
    fitPercent,
    chiSq: exactModelMatch ? Number((0.96 + (caseData.index % 3) * 0.08).toFixed(2)) : chiSq,
    isMatch,
    diagnostic,
    observedPoints,
    modelPoints,
    lymanBreakObservedUm: LYMAN_ALPHA_REST_UM * (1 + caseData.trueRedshift),
    lymanBreakSliderUm: LYMAN_ALPHA_REST_UM * (1 + sliderZ),
  };
}

/** Draws the crisp interactive JWST NIRSpec spectrograph on a 2D Canvas */
export function renderSpectrographCanvas(
  canvas: HTMLCanvasElement,
  caseData: GalaxyCase,
  fit: ModelFitResult,
  sliderZ: number,
  redshiftVerified: boolean,
  timeSec: number,
): void {
  const rect = canvas.getBoundingClientRect();
  if (rect.width < 10 || rect.height < 10) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(rect.width * dpr);
  const h = Math.round(rect.height * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.scale(dpr, dpr);
  const cw = rect.width;
  const ch = rect.height;

  // Background
  ctx.fillStyle = '#060B16';
  ctx.fillRect(0, 0, cw, ch);

  const padL = 44;
  const padR = 14;
  const padT = 22;
  const padB = 30;
  const plotW = Math.max(40, cw - padL - padR);
  const plotH = Math.max(40, ch - padT - padB);

  // Max flux for clean Y-axis scaling
  let maxFlux = 2.0;
  for (const p of fit.observedPoints) {
    if (p.flux + p.err > maxFlux) maxFlux = p.flux + p.err;
  }
  for (const p of fit.modelPoints) {
    if (p.flux > maxFlux) maxFlux = p.flux;
  }
  maxFlux = Math.min(4.8, maxFlux * 1.18);

  const toX = (wl: number) => padL + ((wl - WL_MIN) / (WL_MAX - WL_MIN)) * plotW;
  const toY = (flux: number) =>
    padT + plotH - Math.min(1, Math.max(0, flux / maxFlux)) * plotH;

  // Gridlines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.13)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let wl = 1.0; wl <= 3.0; wl += 0.5) {
    const x = toX(wl);
    ctx.moveTo(x, padT);
    ctx.lineTo(x, padT + plotH);
  }
  for (let i = 0; i <= 4; i++) {
    const y = padT + (plotH * i) / 4;
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
  }
  ctx.stroke();

  // Subtle animated scanline sweep
  const scanX = padL + ((timeSec * 0.22) % 1) * plotW;
  const scanGrad = ctx.createLinearGradient(scanX - 36, 0, scanX + 4, 0);
  scanGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
  scanGrad.addColorStop(1, 'rgba(34, 211, 238, 0.08)');
  ctx.fillStyle = scanGrad;
  ctx.fillRect(Math.max(padL, scanX - 36), padT, 40, plotH);

  // Lyman-Break shaded absorption zone (left of slider/verified break)
  const activeBreakUm = redshiftVerified
    ? fit.lymanBreakObservedUm
    : fit.lymanBreakSliderUm;
  const breakX = Math.max(padL, Math.min(padL + plotW, toX(activeBreakUm)));
  ctx.fillStyle = redshiftVerified
    ? 'rgba(16, 185, 129, 0.08)'
    : 'rgba(34, 211, 238, 0.07)';
  ctx.fillRect(padL, padT, breakX - padL, plotH);

  // Plot JWST observed error bars + cyan trace
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const p of fit.observedPoints) {
    const x = toX(p.wl);
    const yTop = toY(p.flux + p.err);
    const yBot = toY(Math.max(0, p.flux - p.err));
    ctx.moveTo(x, yTop);
    ctx.lineTo(x, yBot);
  }
  ctx.stroke();

  // Cyan JWST observed spectrum fill under curve
  ctx.beginPath();
  fit.observedPoints.forEach((p, idx) => {
    const x = toX(p.wl);
    const y = toY(p.flux);
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.lineTo(toX(WL_MAX), padT + plotH);
  ctx.lineTo(toX(WL_MIN), padT + plotH);
  ctx.closePath();
  const obsFill = ctx.createLinearGradient(0, padT, 0, padT + plotH);
  obsFill.addColorStop(0, 'rgba(34, 211, 238, 0.24)');
  obsFill.addColorStop(1, 'rgba(34, 211, 238, 0.01)');
  ctx.fillStyle = obsFill;
  ctx.fill();

  // Cyan JWST observed line
  ctx.strokeStyle = '#22D3EE';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  fit.observedPoints.forEach((p, idx) => {
    const x = toX(p.wl);
    const y = toY(p.flux);
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // Predicted Model Curve (dashed amber or emerald when matched)
  if (redshiftVerified) {
    ctx.save();
    ctx.strokeStyle = fit.isMatch ? '#10B981' : '#F59E0B';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    fit.modelPoints.forEach((p, idx) => {
      const x = toX(p.wl);
      const y = toY(p.flux);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
  }

  // Highlight AGN emission spike label if present
  if (caseData.agnFeature) {
    const lineUm = caseData.agnFeature.restWavelengthUm * (1 + caseData.trueRedshift);
    const lx = toX(lineUm);
    if (lx > padL + 10 && lx < padL + plotW - 10) {
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.7)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(lx, padT + 14);
      ctx.lineTo(lx, padT + plotH);
      ctx.stroke();
      ctx.fillStyle = '#FB7185';
      ctx.font = 'bold 10px "Space Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('BROAD SPIKE', Math.min(padL + plotW - 42, Math.max(padL + 42, lx)), padT + 11);
      ctx.restore();
    }
  }

  // Lyman-Break Vertical Marker
  ctx.save();
  const isAligned =
    Math.abs(sliderZ - caseData.trueRedshift) <= caseData.redshiftTolerance;
  ctx.strokeStyle = redshiftVerified
    ? '#10B981'
    : isAligned
      ? '#34D399'
      : '#F43F5E';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 3]);
  ctx.beginPath();
  ctx.moveTo(breakX, padT);
  ctx.lineTo(breakX, padT + plotH);
  ctx.stroke();
  ctx.setLineDash([]);

  // Lyman Break badge
  const labelText = redshiftVerified
    ? `LYMAN BREAK ✓ z=${caseData.trueRedshift.toFixed(1)}`
    : `z=${sliderZ.toFixed(1)} (${activeBreakUm.toFixed(2)}μm)`;
  ctx.font = 'bold 10px "Space Mono", monospace';
  const tw = ctx.measureText(labelText).width + 10;
  const bx = Math.min(padL + plotW - tw - 2, Math.max(padL + 2, breakX - tw / 2));
  ctx.fillStyle = redshiftVerified
    ? 'rgba(6, 78, 59, 0.92)'
    : isAligned
      ? 'rgba(6, 95, 70, 0.92)'
      : 'rgba(136, 19, 55, 0.92)';
  ctx.fillRect(bx, padT + 2, tw, 16);
  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'left';
  ctx.fillText(labelText, bx + 5, padT + 13);
  ctx.restore();

  // Axes
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, padT + plotH);
  ctx.lineTo(padL + plotW, padT + plotH);
  ctx.stroke();

  // X-axis tick labels (wavelength in μm)
  ctx.fillStyle = '#94A3B8';
  ctx.font = '10px "Space Mono", monospace';
  ctx.textAlign = 'center';
  for (let wl = 1.0; wl <= 3.0; wl += 0.5) {
    ctx.fillText(`${wl.toFixed(1)}μm`, toX(wl), padT + plotH + 15);
  }
  ctx.fillStyle = '#64748B';
  ctx.font = '9px "Chakra Petch", sans-serif';
  ctx.fillText('OBSERVED INFRARED WAVELENGTH (μm)', padL + plotW / 2, ch - 4);

  // Y-axis label
  ctx.save();
  ctx.translate(12, padT + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '10px "Space Mono", monospace';
  ctx.fillText('BRIGHTNESS (FLUX)', 0, 0);
  ctx.restore();

  ctx.restore();
}
