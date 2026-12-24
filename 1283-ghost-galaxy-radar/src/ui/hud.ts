import {
  computeDispersionMetrics,
  formatSolarMass,
  GLOSSARY_ENTRIES,
} from '../data/galaxies';
import type {
  CollisionState,
  ConceptCard,
  GalaxyTarget,
  LabMode,
} from '../types';

export interface HudCallbacks {
  onStart: () => void;
  onModeChange: (mode: LabMode) => void;
  onSelectTarget: (id: string) => void;
  onEnhanceExposure: () => void;
  onScanNew: () => void;
  onWeighGalaxy: () => void;
  onZoom: (delta: number) => void;
  onCenter: () => void;
  onToggleMute: () => void;
  onSkipGuide: () => void;
  onVelocityChange: (vel: number) => void;
  onOffsetChange: (off: number) => void;
  onLaunchCollision: () => void;
  onResetCollision: () => void;
  onConceptClosed: () => void;
}

export class ObservatoryHud {
  private titleOverlay = document.getElementById('title-overlay')!;
  private hudRoot = document.getElementById('hud-root')!;
  private tabSurvey = document.getElementById('tab-survey') as HTMLButtonElement;
  private tabCollision = document.getElementById('tab-collision') as HTMLButtonElement;
  private collisionBadge = document.getElementById('collision-badge')!;
  private hudDiscoveries = document.getElementById('hud-discoveries')!;
  private hudRank = document.getElementById('hud-rank')!;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;

  private guideBanner = document.getElementById('guide-banner')!;
  private guideStepBadge = document.getElementById('guide-step-badge')!;
  private guideText = document.getElementById('guide-text')!;

  private anomalyBanner = document.getElementById('anomaly-banner')!;
  private anomalyKicker = document.getElementById('anomaly-kicker')!;
  private anomalyTitle = document.getElementById('anomaly-title')!;
  private anomalySub = document.getElementById('anomaly-sub')!;

  private coordRadec = document.getElementById('coord-radec')!;
  private coordOffset = document.getElementById('coord-offset')!;

  private panelToggleBtn = document.getElementById('btn-panel-toggle') as HTMLButtonElement;
  private instrumentPanel = document.getElementById('instrument-panel')!;
  private panelSurvey = document.getElementById('panel-survey')!;
  private panelCollision = document.getElementById('panel-collision')!;

  private targetName = document.getElementById('target-name')!;
  private targetStatus = document.getElementById('target-status')!;
  private targetSelector = document.getElementById('target-selector')!;
  private btnExposure = document.getElementById('btn-exposure') as HTMLButtonElement;
  private btnWeigh = document.getElementById('btn-weigh') as HTMLButtonElement;
  private clusterCount = document.getElementById('cluster-count')!;
  private metricSigma = document.getElementById('metric-sigma')!;
  private metricDm = document.getElementById('metric-dm')!;
  private metricTotalMass = document.getElementById('metric-total-mass')!;
  private metricStarMass = document.getElementById('metric-star-mass')!;
  private dispersionCanvas = document.getElementById('dispersion-canvas') as HTMLCanvasElement;

  private collisionClock = document.getElementById('collision-clock')!;
  private sliderVelocity = document.getElementById('slider-velocity') as HTMLInputElement;
  private sliderOffset = document.getElementById('slider-offset') as HTMLInputElement;
  private valVelocity = document.getElementById('val-velocity')!;
  private valOffset = document.getElementById('val-offset')!;
  private metricSep = document.getElementById('metric-sep')!;
  private metricRelicDm = document.getElementById('metric-relic-dm')!;
  private collisionOutcome = document.getElementById('collision-outcome')!;
  private btnLaunch = document.getElementById('btn-launch') as HTMLButtonElement;

  private conceptModal = document.getElementById('concept-modal')!;
  private conceptEyebrow = document.getElementById('concept-eyebrow')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptBody = document.getElementById('concept-body')!;
  private conceptAnalogy = document.getElementById('concept-analogy')!;

  private glossaryModal = document.getElementById('glossary-modal')!;
  private glossaryList = document.getElementById('glossary-list')!;

  private anomalyHideTimer: number | null = null;
  private panelCollapsed = false;

  constructor(private cb: HudCallbacks) {
    this.populateGlossary();
    this.bindEvents();
    if (window.innerWidth <= 900) {
      this.panelCollapsed = true;
      this.instrumentPanel.classList.add('collapsed');
      this.panelToggleBtn.setAttribute('aria-expanded', 'false');
      this.panelToggleBtn.textContent = 'INSTRUMENTS ▴';
    }
  }

  private bindEvents(): void {
    document.getElementById('btn-start')!.addEventListener('click', () => this.cb.onStart());
    this.tabSurvey.addEventListener('click', () => this.cb.onModeChange('survey'));
    this.tabCollision.addEventListener('click', () => this.cb.onModeChange('collision'));
    this.btnExposure.addEventListener('click', () => this.cb.onEnhanceExposure());
    document.getElementById('btn-scan-new')!.addEventListener('click', () => this.cb.onScanNew());
    this.btnWeigh.addEventListener('click', () => this.cb.onWeighGalaxy());
    document.getElementById('btn-zoom-in')!.addEventListener('click', () => this.cb.onZoom(0.25));
    document.getElementById('btn-zoom-out')!.addEventListener('click', () => this.cb.onZoom(-0.25));
    document.getElementById('btn-center')!.addEventListener('click', () => this.cb.onCenter());
    this.btnMute.addEventListener('click', () => this.cb.onToggleMute());
    document.getElementById('btn-guide-skip')!.addEventListener('click', () => this.cb.onSkipGuide());

    this.sliderVelocity.addEventListener('input', () => {
      const v = Number(this.sliderVelocity.value);
      this.valVelocity.textContent = `${v} km/s`;
      this.cb.onVelocityChange(v);
    });
    this.sliderOffset.addEventListener('input', () => {
      const o = Number(this.sliderOffset.value);
      this.valOffset.textContent = `${o.toFixed(1)} kpc`;
      this.cb.onOffsetChange(o);
    });

    document.querySelectorAll<HTMLButtonElement>('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const vel = Number(btn.dataset.vel || 320);
        const off = Number(btn.dataset.off || 2.0);
        this.sliderVelocity.value = String(vel);
        this.sliderOffset.value = String(off);
        this.valVelocity.textContent = `${vel} km/s`;
        this.valOffset.textContent = `${off.toFixed(1)} kpc`;
        this.cb.onVelocityChange(vel);
        this.cb.onOffsetChange(off);
      });
    });

    this.btnLaunch.addEventListener('click', () => this.cb.onLaunchCollision());
    document.getElementById('btn-reset-sim')!.addEventListener('click', () => this.cb.onResetCollision());

    document.getElementById('btn-concept-close')!.addEventListener('click', () => {
      this.conceptModal.classList.add('hidden');
      this.hudRoot.classList.remove('hidden');
      this.cb.onConceptClosed();
    });

    this.btnGlossary.addEventListener('click', () => {
      this.hudRoot.classList.add('hidden');
      this.glossaryModal.classList.remove('hidden');
    });
    document.getElementById('btn-glossary-close')!.addEventListener('click', () => {
      this.glossaryModal.classList.add('hidden');
      this.hudRoot.classList.remove('hidden');
    });

    this.panelToggleBtn.addEventListener('click', () => {
      this.panelCollapsed = !this.panelCollapsed;
      this.instrumentPanel.classList.toggle('collapsed', this.panelCollapsed);
      this.panelToggleBtn.setAttribute('aria-expanded', String(!this.panelCollapsed));
      this.panelToggleBtn.textContent = this.panelCollapsed ? 'INSTRUMENTS ▴' : 'INSTRUMENTS ▾';
    });
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = '';
    for (const item of GLOSSARY_ENTRIES) {
      const el = document.createElement('div');
      el.className = 'glossary-item';
      el.innerHTML = `<div class="glossary-term">${item.term}</div><div class="glossary-def">${item.definition}</div>`;
      this.glossaryList.appendChild(el);
    }
  }

  public showGameplay(): void {
    this.titleOverlay.classList.add('hidden');
    this.hudRoot.classList.remove('hidden');
  }

  public setMode(mode: LabMode): void {
    const isSurvey = mode === 'survey';
    this.tabSurvey.classList.toggle('active', isSurvey);
    this.tabSurvey.setAttribute('aria-selected', String(isSurvey));
    this.tabCollision.classList.toggle('active', !isSurvey);
    this.tabCollision.setAttribute('aria-selected', String(!isSurvey));

    this.panelSurvey.classList.toggle('hidden', !isSurvey);
    this.panelCollision.classList.toggle('hidden', isSurvey);

    if (!isSurvey) {
      this.collisionBadge.classList.add('hidden');
    }
  }

  public showCollisionNewBadge(show: boolean): void {
    this.collisionBadge.classList.toggle('hidden', !show);
  }

  public updateMuteButton(muted: boolean): void {
    this.btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
  }

  public updateRankAndScore(weighedCount: number, totalCatalog: number, collisionSuccess: boolean): void {
    this.hudDiscoveries.textContent = `${weighedCount} / ${totalCatalog}`;
    let rank = 'OBSERVER';
    if (weighedCount >= 1) rank = 'ANALYST';
    if (weighedCount >= 2) rank = 'CARTOGRAPHER';
    if (weighedCount >= 4 && collisionSuccess) rank = 'ASTROPHYSICIST';
    this.hudRank.textContent = rank;
  }

  public updateCoordinates(galaxy: GalaxyTarget, xKpc: number, yKpc: number, mode: LabMode): void {
    if (mode === 'survey') {
      this.coordRadec.textContent = `${galaxy.raDisplay} · ${galaxy.decDisplay}`;
    } else {
      this.coordRadec.textContent = 'COLLISION FRAME · 2D LAB';
    }
    const sx = xKpc >= 0 ? '+' : '';
    const sy = yKpc >= 0 ? '+' : '';
    this.coordOffset.textContent = `${sx}${xKpc.toFixed(1)}, ${sy}${yKpc.toFixed(1)} kpc`;
  }

  public updateGuide(step: number, visible: boolean): void {
    this.guideBanner.classList.toggle('hidden', !visible);
    this.btnExposure.classList.toggle('pulse-highlight', visible && step === 0);

    if (!visible) return;

    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const tapWord = isCoarse ? 'Tap' : 'Click';

    if (step === 0) {
      this.guideStepBadge.textContent = 'STEP 1/4';
      this.guideText.textContent = `${tapWord} ENHANCE EXPOSURE to reveal the ghostly halo of Dragonfly 44.`;
    } else if (step === 1) {
      this.guideStepBadge.textContent = 'STEP 2/4';
      this.guideText.textContent = `${tapWord} at least 5 glowing silver star clusters orbiting the galaxy to measure their speeds.`;
    } else if (step === 2) {
      this.guideStepBadge.textContent = 'STEP 3/4';
      this.guideText.textContent = `Great data! Now ${tapWord} WEIGH GALAXY to calculate its invisible dark-matter mass.`;
    } else if (step === 3) {
      this.guideStepBadge.textContent = 'STEP 4/4';
      this.guideText.textContent = `Next mystery: select NGC 1052-DF2 in the catalog, weigh it, or try the COLLISION LAB!`;
    }
  }

  public renderCatalogAndTelemetry(catalog: GalaxyTarget[], active: GalaxyTarget): void {
    this.targetName.textContent = active.name;
    this.targetStatus.textContent = active.weighed
      ? active.anomalyType === 'dark-matter-free'
        ? 'DM-FREE RELIC'
        : '99%+ DARK MATTER'
      : active.exposureBoosted
        ? 'EXPOSED'
        : 'FAINT';
    this.targetStatus.classList.toggle('weighed', active.weighed);

    this.btnExposure.textContent = active.exposureBoosted
      ? 'EXPOSURE BOOSTED ✓'
      : 'ENHANCE EXPOSURE';
    this.btnExposure.disabled = active.exposureBoosted;

    // Catalog chips
    this.targetSelector.innerHTML = '';
    for (const g of catalog) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `target-chip${g.id === active.id ? ' active' : ''}`;
      const check = g.weighed ? '<span class="chip-check">✓</span>' : '';
      btn.innerHTML = `<span>${g.name}</span>${check}`;
      btn.addEventListener('click', () => this.cb.onSelectTarget(g.id));
      this.targetSelector.appendChild(btn);
    }

    // Telemetry metrics
    const m = computeDispersionMetrics(active);
    this.clusterCount.textContent = `${m.sampledCount} / ${active.clusters.length} SAMPLED`;
    this.metricSigma.textContent = m.sigmaKmS !== null ? `${m.sigmaKmS.toFixed(1)} km/s` : '-- km/s';
    this.metricDm.textContent =
      m.darkMatterPct !== null ? `${m.darkMatterPct.toFixed(1)} %` : '-- %';
    this.metricTotalMass.textContent =
      m.totalMassSolar !== null ? formatSolarMass(m.totalMassSolar) : '-- M☉';
    this.metricStarMass.textContent = formatSolarMass(active.stellarMassSolar);

    if (active.weighed) {
      this.btnWeigh.disabled = true;
      this.btnWeigh.textContent =
        active.anomalyType === 'dark-matter-free'
          ? 'VERIFIED: DARK-MATTER-FREE RELIC'
          : 'VERIFIED: DARK MATTER GIANT';
    } else if (m.sampledCount >= 5) {
      this.btnWeigh.disabled = false;
      this.btnWeigh.textContent = 'WEIGH GALAXY NOW';
    } else {
      this.btnWeigh.disabled = true;
      const remaining = 5 - m.sampledCount;
      this.btnWeigh.textContent = `SAMPLE ${remaining} MORE CLUSTER${remaining > 1 ? 'S' : ''}`;
    }

    this.drawDispersionPlot(active, m.sigmaKmS);
  }

  private drawDispersionPlot(galaxy: GalaxyTarget, sigmaKmS: number | null): void {
    const ctx = this.dispersionCanvas.getContext('2d');
    if (!ctx) return;

    const w = this.dispersionCanvas.width;
    const h = this.dispersionCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Axis & center zero line
    const midX = w * 0.5;
    const baseY = h - 18;
    ctx.strokeStyle = 'rgba(176, 194, 222, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(12, baseY);
    ctx.lineTo(w - 12, baseY);
    ctx.moveTo(midX, 8);
    ctx.lineTo(midX, baseY);
    ctx.stroke();

    // Scale labels (-80 to +80 km/s)
    ctx.font = '9px "Space Mono", monospace';
    ctx.fillStyle = 'rgba(156, 174, 202, 0.65)';
    ctx.fillText('-80', 10, h - 5);
    ctx.fillText('0 km/s', midX - 18, h - 5);
    ctx.fillText('+80', w - 30, h - 5);

    const maxVel = 85;
    const toX = (v: number) => midX + (Math.max(-maxVel, Math.min(maxVel, v)) / maxVel) * (w * 0.44);

    // Draw fitted Gaussian bell curve if sigma is available
    if (sigmaKmS !== null) {
      ctx.strokeStyle = 'rgba(220, 234, 255, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let px = 12; px <= w - 12; px += 3) {
        const v = ((px - midX) / (w * 0.44)) * maxVel;
        const g = Math.exp(-0.5 * (v / Math.max(4, sigmaKmS)) ** 2);
        const py = baseY - g * (baseY - 14);
        if (px === 12) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Subtle fill under bell curve
      ctx.lineTo(w - 12, baseY);
      ctx.lineTo(12, baseY);
      ctx.closePath();
      ctx.fillStyle = 'rgba(195, 216, 245, 0.12)';
      ctx.fill();
    }

    // Plot sampled globular clusters as spectral stems + silver dots
    for (const c of galaxy.clusters) {
      if (!c.sampled) continue;
      const x = toX(c.radialVelocityKmS);
      const isBlue = c.radialVelocityKmS < 0;
      const color = isBlue ? '#9bcdf2' : '#efc2ab';

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x, baseY - 26);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, baseY - 26, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  public updateCollisionReadout(sim: CollisionState): void {
    this.collisionClock.textContent = `${Math.round(sim.elapsedMyr)} Myr`;
    this.metricSep.textContent = `${sim.haloSeparationKpc.toFixed(1)} kpc`;
    this.metricRelicDm.textContent = `${sim.relicDarkMatterPct} %`;
    this.collisionOutcome.textContent = sim.outcomeText;
    this.btnLaunch.disabled = sim.running;
    this.btnLaunch.textContent = sim.running
      ? 'SIMULATING...'
      : sim.completed
        ? 'RE-LAUNCH'
        : 'LAUNCH COLLISION';
  }

  public showAnomalyBanner(kicker: string, title: string, subtitle: string): void {
    this.anomalyKicker.textContent = kicker;
    this.anomalyTitle.textContent = title;
    this.anomalySub.textContent = subtitle;
    this.anomalyBanner.classList.remove('hidden');

    if (this.anomalyHideTimer !== null) {
      window.clearTimeout(this.anomalyHideTimer);
    }
    this.anomalyHideTimer = window.setTimeout(() => {
      this.anomalyBanner.classList.add('hidden');
    }, 5200);
  }

  public showConceptCard(card: ConceptCard): void {
    this.conceptEyebrow.textContent = card.eyebrow;
    this.conceptTitle.textContent = card.title;
    this.conceptBody.textContent = card.body;
    this.conceptAnalogy.textContent = card.analogy;
    this.hudRoot.classList.add('hidden');
    this.conceptModal.classList.remove('hidden');
  }
}
