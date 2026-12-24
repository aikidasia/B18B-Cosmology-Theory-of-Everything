import { MISSIONS } from './data/missions';
import {
  evaluateObservatoryMetrics,
  formatMagnification,
  massToEinsteinRadius,
} from './optics/lensingMath';
import { WebGLLensRenderer } from './render/webglLensRenderer';
import { OverlayRenderer } from './render/overlayRenderer';
import { ObservatoryAudio } from './audio/observatoryAudio';
import {
  bindObservatoryAutoSave,
  DEFAULT_PROGRESS,
  loadObservatoryProgress,
  saveObservatoryProgress,
} from './storage/progressStore';
import type {
  ClusterConfig,
  GameScreen,
  MissionConfig,
  ObservatoryMetrics,
  SavedProgress,
} from './types';

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing DOM element #${id}`);
  return el as T;
}

class CosmicLensObservatory {
  private glCanvas = byId<HTMLCanvasElement>('gl-canvas');
  private overlayCanvas = byId<HTMLCanvasElement>('overlay-canvas');
  private hudRoot = byId<HTMLDivElement>('hud-root');
  private titleOverlay = byId<HTMLDivElement>('title-overlay');
  private conceptModal = byId<HTMLDivElement>('concept-modal');
  private discoveryModal = byId<HTMLDivElement>('discovery-modal');
  private journalModal = byId<HTMLDivElement>('journal-modal');

  // HUD elements
  private hudSurveyNum = byId<HTMLSpanElement>('hud-survey-num');
  private hudTargetDist = byId<HTMLSpanElement>('hud-target-dist');
  private hudMissionTitle = byId<HTMLDivElement>('hud-mission-title');
  private hudMissionObjective = byId<HTMLDivElement>('hud-mission-objective');
  private hudMagValue = byId<HTMLSpanElement>('hud-mag-value');
  private hudFocusPct = byId<HTMLSpanElement>('hud-focus-pct');
  private hudFocusFill = byId<HTMLDivElement>('hud-focus-fill');
  private hudJournalCount = byId<HTMLSpanElement>('hud-journal-count');
  private hudHintPill = byId<HTMLDivElement>('hud-hint-pill');

  // Controls
  private sliderMass = byId<HTMLInputElement>('slider-mass');
  private massSliderLabel = byId<HTMLSpanElement>('mass-slider-label');
  private massSliderVal = byId<HTMLSpanElement>('mass-slider-val');
  private ellipticityGroup = byId<HTMLDivElement>('ellipticity-group');
  private sliderEllipticity = byId<HTMLInputElement>('slider-ellipticity');
  private ellipticitySliderVal = byId<HTMLSpanElement>('ellipticity-slider-val');
  private btnGridToggle = byId<HTMLButtonElement>('btn-grid-toggle');
  private btnCausticToggle = byId<HTMLButtonElement>('btn-caustic-toggle');
  private btnResetCluster = byId<HTMLButtonElement>('btn-reset-cluster');
  private btnJournal = byId<HTMLButtonElement>('btn-journal');
  private btnMute = byId<HTMLButtonElement>('btn-mute');
  private muteLabel = byId<HTMLSpanElement>('mute-label');

  // Title buttons
  private btnStartSurvey = byId<HTMLButtonElement>('btn-start-survey');
  private btnTitleJournal = byId<HTMLButtonElement>('btn-title-journal');

  // Concept modal elements
  private conceptEyebrow = byId<HTMLDivElement>('concept-eyebrow');
  private conceptTitle = byId<HTMLHeadingElement>('concept-title');
  private conceptBody = byId<HTMLParagraphElement>('concept-body');
  private conceptVocabList = byId<HTMLDivElement>('concept-vocab-list');
  private btnConceptClose = byId<HTMLButtonElement>('btn-concept-close');

  // Discovery modal elements
  private discoveryEyebrow = byId<HTMLDivElement>('discovery-eyebrow');
  private discoveryTitle = byId<HTMLHeadingElement>('discovery-title');
  private discoveryMag = byId<HTMLDivElement>('discovery-mag');
  private discoveryDist = byId<HTMLDivElement>('discovery-dist');
  private discoverySummary = byId<HTMLParagraphElement>('discovery-summary');
  private discoveryFact = byId<HTMLDivElement>('discovery-fact');
  private btnDiscoveryJournal = byId<HTMLButtonElement>('btn-discovery-journal');
  private btnDiscoveryNext = byId<HTMLButtonElement>('btn-discovery-next');

  // Journal modal elements
  private journalList = byId<HTMLDivElement>('journal-list');
  private btnJournalClose = byId<HTMLButtonElement>('btn-journal-close');

  // Subsystems
  private glRenderer: WebGLLensRenderer;
  private overlayRenderer: OverlayRenderer;
  private audio: ObservatoryAudio;

  // Game state
  private screen: GameScreen = 'title';
  private paused = false;
  private time = 0;
  private lastRafMs = 0;
  private missionIndex = 0;
  private clusters: ClusterConfig[] = [];
  private selectedClusterIndex = 0;
  private showGrid = true;
  private showCriticalCurve = false;
  private metrics: ObservatoryMetrics = {
    focus: 0,
    magnification: 1,
    hint: '',
    isLocked: false,
    lockProgress: 0,
  };
  private flashIntensity = 0;
  private missionCapturedThisRun = false;
  private tutorialStep = 0; // 0 = drag closer, 1 = increase mass, 2 = lock focus
  private activeModal: 'concept' | 'discovery' | 'journal' | null = null;
  private progress: SavedProgress = { ...DEFAULT_PROGRESS };

  // Pointer drag state
  private draggingClusterIdx: number | null = null;
  private dragOffsetX = 0;
  private dragOffsetY = 0;

  // Keyboard held state
  private keys = new Set<string>();

  constructor() {
    this.glRenderer = new WebGLLensRenderer(this.glCanvas);
    this.overlayRenderer = new OverlayRenderer(this.overlayCanvas);
    this.audio = new ObservatoryAudio();

    this.loadMission(0, false);
    this.bindEvents();
    this.handleResize();
    this.loadAssets();
    this.hydrateProgress();
    this.exposeGameHandle();

    this.lastRafMs = performance.now();
    requestAnimationFrame(this.loop);
  }

  private loadAssets(): void {
    const bg = new Image();
    bg.onload = () => this.glRenderer.setBackgroundImage(bg);
    bg.src = 'assets/bg_deep_field.png';

    const golden = new Image();
    const elliptical = new Image();
    let loaded = 0;
    const onSprite = () => {
      loaded++;
      if (loaded === 2) {
        this.overlayRenderer.setSprites(golden, elliptical);
      }
    };
    golden.onload = onSprite;
    elliptical.onload = onSprite;
    golden.src = 'assets/cluster_golden.png';
    elliptical.src = 'assets/cluster_elliptical.png';
  }

  private async hydrateProgress(): Promise<void> {
    this.progress = await loadObservatoryProgress();
    if (this.progress.currentMissionIndex >= MISSIONS.length) {
      this.progress.currentMissionIndex = 0;
    }
    this.updateJournalCounter();
    if (this.progress.completedIds.length > 0 && this.screen === 'title') {
      this.btnTitleJournal.classList.remove('hidden');
      this.btnTitleJournal.textContent = `Continue Survey (${this.progress.completedIds.length}/${MISSIONS.length})`;
    }
    bindObservatoryAutoSave(() => this.progress);
  }

  private get currentMission(): MissionConfig {
    return MISSIONS[this.missionIndex] ?? MISSIONS[0];
  }

  private loadMission(index: number, showConceptIfNew: boolean): void {
    this.missionIndex = Math.max(0, Math.min(MISSIONS.length - 1, index));
    const m = this.currentMission;
    this.clusters = m.initialClusters.map((c) => ({ ...c }));
    this.selectedClusterIndex = 0;
    this.missionCapturedThisRun = false;
    this.tutorialStep = 0;
    this.flashIntensity = 0;
    this.metrics = {
      focus: 0,
      magnification: 1,
      hint: m.objective,
      isLocked: false,
      lockProgress: 0,
    };

    // Enable Critical Curve tool automatically when first unlocked on Mission 4
    this.showCriticalCurve = Boolean(m.target.criticalCurveMode);
    this.btnCausticToggle.classList.toggle('hidden', !m.unlockCriticalCurve);
    this.btnCausticToggle.classList.toggle('active', this.showCriticalCurve);

    this.ellipticityGroup.classList.toggle('hidden', !m.unlockEllipticity);

    // Sync HUD text
    this.hudSurveyNum.textContent = `SURVEY ${m.index + 1} OF ${MISSIONS.length}`;
    this.hudTargetDist.textContent = m.distanceLabel;
    this.hudMissionTitle.textContent = m.title;
    this.hudMissionObjective.textContent = m.objective;

    this.syncSlidersToSelectedCluster();
    this.updateJournalCounter();

    if (showConceptIfNew && !this.progress.seenConcepts.includes(m.id)) {
      this.openConceptModal(m);
    }
  }

  private syncSlidersToSelectedCluster(): void {
    const c = this.clusters[this.selectedClusterIndex];
    if (!c) return;
    this.massSliderLabel.textContent =
      this.clusters.length > 1 ? `${c.label} Mass` : 'Cluster Mass';
    this.sliderMass.value = c.mass.toFixed(2);
    const solarMasses = (c.mass * 2.2).toFixed(1);
    this.massSliderVal.textContent = `${solarMasses} × 10¹⁴ M☉`;

    this.sliderEllipticity.value = c.ellipticity.toFixed(2);
    this.ellipticitySliderVal.textContent =
      c.ellipticity < 0.08
        ? 'Symmetric'
        : c.ellipticity < 0.22
          ? 'Slightly Oval'
          : 'Quadrupole';
  }

  private startGame(missionIdx?: number): void {
    void this.audio.unlockAndStart();
    this.audio.playUiClick();
    this.screen = 'playing';
    this.titleOverlay.classList.add('hidden');
    this.hudRoot.classList.remove('hidden');
    const targetIdx =
      missionIdx !== undefined ? missionIdx : this.progress.currentMissionIndex;
    // Start Mission 1 straight into the live interactive tutorial;
    // auto-trigger concept pop-ups immediately on Missions 2–6 and after Step 1 of Mission 1.
    this.loadMission(targetIdx, targetIdx > 0);
    this.syncMuteButton();
  }

  private openConceptModal(mission: MissionConfig): void {
    this.activeModal = 'concept';
    this.hudRoot.classList.add('hidden');
    this.conceptEyebrow.textContent = mission.concept.eyebrow;
    this.conceptTitle.textContent = mission.concept.title;
    this.conceptBody.textContent = mission.concept.explanation;
    this.conceptVocabList.innerHTML = mission.concept.vocab
      .map(
        (v) =>
          `<div class="vocab-item"><span class="vocab-term">${v.term}:</span> ${v.definition}</div>`
      )
      .join('');
    this.conceptModal.classList.remove('hidden');

    if (!this.progress.seenConcepts.includes(mission.id)) {
      this.progress.seenConcepts.push(mission.id);
      void saveObservatoryProgress(this.progress);
    }
  }

  private openDiscoveryModal(): void {
    const m = this.currentMission;
    this.activeModal = 'discovery';
    this.hudRoot.classList.add('hidden');
    const isLast = this.missionIndex >= MISSIONS.length - 1;
    const allDone = this.progress.completedIds.length >= MISSIONS.length;

    this.discoveryEyebrow.textContent = allDone && isLast
      ? 'Deep-Field Survey Complete!'
      : `Journal Entry Unlocked • ${m.journal.realWorldTarget}`;
    this.discoveryTitle.textContent = `${m.title} Captured`;
    this.discoveryMag.textContent = formatMagnification(this.metrics.magnification);
    this.discoveryDist.textContent = m.distanceLabel;
    this.discoverySummary.textContent = m.journal.summary;
    this.discoveryFact.innerHTML = `<strong>${m.journal.realWorldTarget} (${m.journal.distanceLabel}):</strong> ${m.journal.telescopeFact.replace(/^Real Telescope Fact:\s*/i, '')}`;

    this.btnDiscoveryNext.textContent = isLast
      ? 'Replay Survey 1'
      : `Next: ${MISSIONS[this.missionIndex + 1].shortTitle}`;
    this.discoveryModal.classList.remove('hidden');
  }

  private openJournalModal(): void {
    this.activeModal = 'journal';
    this.hudRoot.classList.add('hidden');
    this.journalList.innerHTML = MISSIONS.map((m) => {
      const unlocked = this.progress.completedIds.includes(m.id);
      const bestMag = this.progress.bestMagnifications[m.id];
      const magBadge = bestMag
        ? `<span style="font-family:SpaceMono,monospace;color:var(--cyan-bright);font-size:12px;">Best: ${formatMagnification(bestMag)}</span>`
        : `<span style="font-size:12px;color:var(--text-dim);">Unobserved</span>`;
      return `
        <div class="journal-entry ${unlocked ? '' : 'locked'}">
          <div class="journal-entry-head">
            <span class="journal-entry-tag">Survey ${m.index + 1} • ${m.distanceLabel}</span>
            ${magBadge}
          </div>
          <div class="journal-entry-title">${unlocked ? m.journal.realWorldTarget : m.title}</div>
          <div class="journal-entry-desc">
            ${unlocked ? m.journal.telescopeFact : 'Align a galaxy cluster on this target to unlock real-world space telescope notes.'}
          </div>
          <div class="journal-entry-actions">
            <span style="font-size:12px;color:${unlocked ? 'var(--success)' : 'var(--text-dim)'};">
              ${unlocked ? '✓ Logged in Archive' : 'Pending Observation'}
            </span>
            <button class="obs-btn" data-jump-mission="${m.index}" style="min-height:36px;padding:6px 12px;font-size:12px;">
              ${unlocked ? 'Re-Observe' : 'Observe'}
            </button>
          </div>
        </div>
      `;
    }).join('');

    this.journalList
      .querySelectorAll<HTMLButtonElement>('[data-jump-mission]')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.jumpMission || '0');
          this.audio.playUiClick();
          this.closeModals();
          this.loadMission(idx, true);
        });
      });

    this.journalModal.classList.remove('hidden');
  }

  private closeModals(): void {
    this.activeModal = null;
    this.conceptModal.classList.add('hidden');
    this.discoveryModal.classList.add('hidden');
    this.journalModal.classList.add('hidden');
    if (this.screen === 'playing') {
      this.hudRoot.classList.remove('hidden');
    }
  }

  private updateJournalCounter(): void {
    this.hudJournalCount.textContent = `${this.progress.completedIds.length}/${MISSIONS.length}`;
  }

  private syncMuteButton(): void {
    const muted = this.audio.isMuted();
    this.muteLabel.textContent = muted ? 'Muted' : 'SFX On';
    this.btnMute.classList.toggle('active', !muted);
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.handleResize());

    // Title screen CTA (click anywhere on title card button or press Enter/Space)
    this.btnStartSurvey.addEventListener('click', () => this.startGame(0));
    this.btnTitleJournal.addEventListener('click', () =>
      this.startGame(this.progress.currentMissionIndex)
    );

    // Concept modal
    this.btnConceptClose.addEventListener('click', () => {
      this.audio.playUiClick();
      this.closeModals();
    });

    // Discovery modal
    this.btnDiscoveryJournal.addEventListener('click', () => {
      this.audio.playUiClick();
      this.closeModals();
      this.openJournalModal();
    });
    this.btnDiscoveryNext.addEventListener('click', () => {
      this.audio.playUiClick();
      this.closeModals();
      const nextIdx = (this.missionIndex + 1) % MISSIONS.length;
      this.progress.currentMissionIndex = nextIdx;
      void saveObservatoryProgress(this.progress);
      this.loadMission(nextIdx, true);
    });

    // Journal modal
    this.btnJournal.addEventListener('click', () => {
      this.audio.playUiClick();
      if (this.activeModal === 'journal') {
        this.closeModals();
      } else {
        this.closeModals();
        this.openJournalModal();
      }
    });
    this.btnJournalClose.addEventListener('click', () => {
      this.audio.playUiClick();
      this.closeModals();
    });

    // Mute toggle
    this.btnMute.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      this.audio.toggleMute();
      this.syncMuteButton();
    });

    // Sliders
    this.sliderMass.addEventListener('input', () => {
      const c = this.clusters[this.selectedClusterIndex];
      if (!c) return;
      c.mass = parseFloat(this.sliderMass.value);
      this.syncSlidersToSelectedCluster();
    });

    this.sliderEllipticity.addEventListener('input', () => {
      const c = this.clusters[this.selectedClusterIndex];
      if (!c) return;
      c.ellipticity = parseFloat(this.sliderEllipticity.value);
      this.syncSlidersToSelectedCluster();
    });

    // Console buttons
    this.btnGridToggle.addEventListener('click', () => {
      this.audio.playUiClick();
      this.showGrid = !this.showGrid;
      this.btnGridToggle.classList.toggle('active', this.showGrid);
    });

    this.btnCausticToggle.addEventListener('click', () => {
      this.audio.playUiClick();
      this.showCriticalCurve = !this.showCriticalCurve;
      this.btnCausticToggle.classList.toggle('active', this.showCriticalCurve);
    });

    this.btnResetCluster.addEventListener('click', () => {
      this.audio.playUiClick();
      this.loadMission(this.missionIndex, false);
    });

    // Direct pointer / touch dragging on the observatory canvas
    this.overlayCanvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing' || this.activeModal) return;
      void this.audio.unlockAndStart();

      const rect = this.overlayCanvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const norm = this.overlayRenderer.screenToNorm(sx, sy);

      // Pick nearest cluster (generous touch radius for mobile)
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < this.clusters.length; i++) {
        const d = Math.hypot(norm.x - this.clusters[i].x, norm.y - this.clusters[i].y);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }

      this.selectedClusterIndex = bestIdx;
      this.syncSlidersToSelectedCluster();

      // Allow dragging if touching within 0.34 normalized units OR anywhere when only 1 cluster
      if (bestDist < 0.36 || this.clusters.length === 1) {
        this.draggingClusterIdx = bestIdx;
        if (bestDist < 0.24) {
          this.dragOffsetX = this.clusters[bestIdx].x - norm.x;
          this.dragOffsetY = this.clusters[bestIdx].y - norm.y;
        } else {
          // Smoothly pull cluster under pointer when clicking nearby
          this.dragOffsetX = 0;
          this.dragOffsetY = 0;
          this.moveClusterTo(bestIdx, norm.x, norm.y);
        }
        this.overlayCanvas.classList.add('dragging');
        try {
          this.overlayCanvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore synthetic event capture errors
        }
      }
    });

    this.overlayCanvas.addEventListener('pointermove', (e) => {
      if (this.draggingClusterIdx === null) return;
      const rect = this.overlayCanvas.getBoundingClientRect();
      const norm = this.overlayRenderer.screenToNorm(
        e.clientX - rect.left,
        e.clientY - rect.top
      );
      this.moveClusterTo(
        this.draggingClusterIdx,
        norm.x + this.dragOffsetX,
        norm.y + this.dragOffsetY
      );
    });

    const endDrag = (e: PointerEvent) => {
      if (this.draggingClusterIdx === null) return;
      this.draggingClusterIdx = null;
      this.overlayCanvas.classList.remove('dragging');
      try {
        this.overlayCanvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    };
    this.overlayCanvas.addEventListener('pointerup', endDrag);
    this.overlayCanvas.addEventListener('pointercancel', endDrag);

    // Mouse wheel adjusts selected cluster mass smoothly
    this.overlayCanvas.addEventListener(
      'wheel',
      (e) => {
        if (this.screen !== 'playing' || this.activeModal) return;
        e.preventDefault();
        const c = this.clusters[this.selectedClusterIndex];
        if (!c) return;
        const delta = -Math.sign(e.deltaY) * 0.04;
        c.mass = Math.max(0.25, Math.min(1.25, c.mass + delta));
        this.syncSlidersToSelectedCluster();
      },
      { passive: false }
    );

    // Keyboard controls for accessibility & fine-tuning
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startGame(0);
        return;
      }
      if (e.key === 'Escape' && this.activeModal) {
        this.closeModals();
        return;
      }
      this.keys.add(e.key.toLowerCase());
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
  }

  private moveClusterTo(idx: number, nx: number, ny: number): void {
    const c = this.clusters[idx];
    if (!c) return;
    c.x = Math.max(-0.95, Math.min(0.95, nx));
    c.y = Math.max(-0.78, Math.min(0.78, ny));
  }

  private handleResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.glRenderer.resize(w, h, Math.min(dpr, 1.5));
    this.overlayRenderer.resize(w, h, dpr);
  }

  private step(dt: number): void {
    const clampedDt = Math.min(0.05, Math.max(0, dt));
    this.time += clampedDt;

    if (this.flashIntensity > 0) {
      this.flashIntensity = Math.max(0, this.flashIntensity - clampedDt * 1.4);
    }

    if (this.screen === 'title') {
      // Gentle living gravitational lensing demo framing the title screen!
      const c = this.clusters[0];
      if (c) {
        c.x = -0.58 + Math.cos(this.time * 0.35) * 0.12;
        c.y = -0.18 + Math.sin(this.time * 0.48) * 0.1;
        c.mass = 0.95 + Math.sin(this.time * 0.6) * 0.1;
      }
      this.metrics.focus = 0.88;
      this.overlayRenderer.updateParticles(clampedDt);
      return;
    }

    if (this.activeModal) {
      this.overlayRenderer.updateParticles(clampedDt);
      return;
    }

    // Keyboard fine-tuning for selected cluster (WASD / Arrow keys + Q/E for mass)
    const activeCluster = this.clusters[this.selectedClusterIndex];
    if (activeCluster) {
      const moveSpeed = 0.42 * clampedDt;
      if (this.keys.has('arrowleft') || this.keys.has('a')) {
        this.moveClusterTo(this.selectedClusterIndex, activeCluster.x - moveSpeed, activeCluster.y);
      }
      if (this.keys.has('arrowright') || this.keys.has('d')) {
        this.moveClusterTo(this.selectedClusterIndex, activeCluster.x + moveSpeed, activeCluster.y);
      }
      if (this.keys.has('arrowup') || this.keys.has('w')) {
        this.moveClusterTo(this.selectedClusterIndex, activeCluster.x, activeCluster.y - moveSpeed);
      }
      if (this.keys.has('arrowdown') || this.keys.has('s')) {
        this.moveClusterTo(this.selectedClusterIndex, activeCluster.x, activeCluster.y + moveSpeed);
      }
      if (this.keys.has('e') || this.keys.has('=')) {
        activeCluster.mass = Math.min(1.25, activeCluster.mass + 0.45 * clampedDt);
        this.syncSlidersToSelectedCluster();
      }
      if (this.keys.has('q') || this.keys.has('-')) {
        activeCluster.mass = Math.max(0.25, activeCluster.mass - 0.45 * clampedDt);
        this.syncSlidersToSelectedCluster();
      }
    }

    // Evaluate gravitational optics alignment & magnification
    const m = this.currentMission;
    this.metrics = evaluateObservatoryMetrics(
      m,
      this.clusters,
      this.metrics.lockProgress,
      clampedDt
    );

    // Update interactive tutorial steps on Mission 1
    if (m.isTutorial) {
      const c = this.clusters[0];
      const dist = Math.hypot(c.x - m.source.x, c.y - m.source.y);
      if (this.tutorialStep === 0 && dist < 0.25) {
        this.tutorialStep = 1;
        if (!this.progress.seenConcepts.includes(m.id)) {
          this.draggingClusterIdx = null;
          this.overlayCanvas.classList.remove('dragging');
          this.openConceptModal(m);
        }
      } else if (this.tutorialStep === 1 && c.mass >= 0.68) {
        this.tutorialStep = 2;
      }
    }

    // Update harmonic starlight audio
    this.audio.updateFocusHarmony(this.metrics.focus);

    // Trigger sparkle refraction celebration & journal unlock on Focus Lock!
    if (this.metrics.isLocked && !this.missionCapturedThisRun) {
      this.missionCapturedThisRun = true;
      this.flashIntensity = 1.0;
      this.audio.playRefractionChime();
      if (navigator.vibrate) {
        try {
          navigator.vibrate(20);
        } catch {
          // Ignore unsupported vibrate
        }
      }

      const c = this.clusters[0];
      this.overlayRenderer.spawnRefractionBurst(
        c.x,
        c.y,
        massToEinsteinRadius(c.mass)
      );

      // Save progress
      if (!this.progress.completedIds.includes(m.id)) {
        this.progress.completedIds.push(m.id);
      }
      const prevBest = this.progress.bestMagnifications[m.id] || 0;
      this.progress.bestMagnifications[m.id] = Math.max(
        prevBest,
        Math.round(this.metrics.magnification * 10) / 10
      );
      this.updateJournalCounter();
      void saveObservatoryProgress(this.progress);

      // Open discovery card after a short 0.55s beat so the player enjoys the sparkle flash!
      window.setTimeout(() => {
        if (this.screen === 'playing' && this.missionCapturedThisRun && !this.activeModal) {
          this.openDiscoveryModal();
        }
      }, 550);
    }

    this.overlayRenderer.updateParticles(clampedDt);
    this.updateHud();
  }

  private updateHud(): void {
    const focusPct = Math.round(this.metrics.focus * 100);
    this.hudMagValue.textContent = formatMagnification(this.metrics.magnification);
    this.hudMagValue.classList.toggle('locked', this.metrics.focus >= 0.9);
    this.hudFocusPct.textContent = `${focusPct}%`;
    this.hudFocusFill.style.width = `${focusPct}%`;

    const m = this.currentMission;
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    const dragWord = isCoarse ? 'Drag' : 'Drag';

    if (this.metrics.focus >= 0.9) {
      this.hudHintPill.className = 'hint-pill locked';
      this.hudHintPill.textContent =
        '★ Cosmic Focus Locked! Capturing deep-field observation...';
    } else if (m.isTutorial) {
      this.hudHintPill.className = 'hint-pill tutorial';
      if (this.tutorialStep === 0) {
        this.hudHintPill.textContent = `Tutorial Step 1/3: ${dragWord} the glowing golden galaxy cluster closer to the faint cyan galaxy — watch the spacetime grid curve!`;
      } else if (this.tutorialStep === 1) {
        this.hudHintPill.textContent =
          'Tutorial Step 2/3: Slide "Cluster Mass" higher at the bottom to bend more starlight into a bright cyan arc!';
      } else {
        this.hudHintPill.textContent =
          'Tutorial Step 3/3: Fine-tune the cluster just off-center until Focus reaches 90%+!';
      }
    } else {
      this.hudHintPill.className = 'hint-pill';
      this.hudHintPill.textContent = this.metrics.hint;
    }
  }

  private render(): void {
    const m = this.currentMission;
    this.glRenderer.render(
      this.time,
      this.clusters,
      m.source,
      this.metrics.focus,
      this.flashIntensity
    );
    this.overlayRenderer.render({
      time: this.time,
      mission: m,
      clusters: this.clusters,
      selectedIndex: this.selectedClusterIndex,
      focus: this.metrics.focus,
      lockProgress: this.metrics.lockProgress,
      showGrid: this.showGrid,
      showCriticalCurve: this.showCriticalCurve,
      isTitle: this.screen === 'title',
    });
  }

  private loop = (now: number): void => {
    const dt = (now - this.lastRafMs) / 1000;
    this.lastRafMs = now;
    if (!this.paused) {
      this.step(dt);
    }
    this.render();
    requestAnimationFrame(this.loop);
  };

  /**
   * Helper for deterministic playtesting & accessibility: places clusters cleanly
   * into the target alignment zone for the current mission.
   */
  public snapToFocus(): void {
    const m = this.currentMission;
    const t = m.target;
    if (t.twinMode && this.clusters.length >= 2) {
      this.clusters[0].x = m.source.x - 0.17;
      this.clusters[0].y = m.source.y;
      this.clusters[0].mass = (t.idealMassMin + t.idealMassMax) * 0.5;
      this.clusters[1].x = m.source.x + 0.17;
      this.clusters[1].y = m.source.y;
      this.clusters[1].mass = (t.idealMassMin + t.idealMassMax) * 0.5;
    } else if (this.clusters.length > 0) {
      const c = this.clusters[0];
      c.mass = (t.idealMassMin + t.idealMassMax) * 0.5;
      if (t.criticalCurveMode) {
        const thetaE = massToEinsteinRadius(c.mass);
        c.x = m.source.x - thetaE;
        c.y = m.source.y;
      } else {
        const offset = (t.idealOffsetMin + t.idealOffsetMax) * 0.5;
        c.x = m.source.x - offset;
        c.y = m.source.y;
      }
      if (t.idealEllipticityMin !== undefined && t.idealEllipticityMax !== undefined) {
        c.ellipticity = (t.idealEllipticityMin + t.idealEllipticityMax) * 0.5;
      }
    }
    this.syncSlidersToSelectedCluster();
  }

  private exposeGameHandle(): void {
    const self = this;
    window.game = {
      get state() {
        const c = self.clusters[0] ?? { x: 0, y: 0, mass: 0 };
        return {
          screen: self.screen,
          score: self.progress.completedIds.length * 100 + Math.round(self.metrics.focus * 100),
          lives: 3,
          missionIndex: self.missionIndex,
          missionId: self.currentMission.id,
          focus: Math.round(self.metrics.focus * 1000) / 1000,
          magnification: Math.round(self.metrics.magnification * 10) / 10,
          completedCount: self.progress.completedIds.length,
          tutorialStep: self.tutorialStep,
          modalOpen: self.activeModal,
          player: {
            x: Math.round(c.x * 1000) / 1000,
            y: Math.round(c.y * 1000) / 1000,
            mass: Math.round(c.mass * 100) / 100,
          },
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / 0.016));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
        self.render();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      selectMission(index: number) {
        self.closeModals();
        self.loadMission(index, false);
        self.render();
      },
      snapToFocus() {
        self.snapToFocus();
        self.step(0.016);
        self.render();
      },
    };
  }
}

async function boot(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Proceed even if font readiness API is unavailable
  }
  new CosmicLensObservatory();
}

void boot();
