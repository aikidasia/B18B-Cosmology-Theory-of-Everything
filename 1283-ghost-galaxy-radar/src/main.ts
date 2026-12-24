import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { ObservatoryAudio } from './audio';
import {
  computeDispersionMetrics,
  CONCEPT_CARDS,
  createInitialCatalog,
  generateProceduralGalaxy,
} from './data/galaxies';
import { RadarRenderer, type CameraView } from './render/radarRenderer';
import { createCollisionState, stepCollisionState } from './sim/collisionSim';
import type {
  CollisionState,
  GalaxyTarget,
  GlobularCluster,
  LabMode,
  RadarPing,
  SavedProgress,
  ScreenMode,
} from './types';
import { ObservatoryHud } from './ui/hud';

const SAVE_KEY = 'ghost_galaxy_radar_v1';

class GhostGalaxyApp {
  private canvas = document.getElementById('radar-canvas') as HTMLCanvasElement;
  private ctx = this.canvas.getContext('2d')!;
  private renderer = new RadarRenderer();
  private audio = new ObservatoryAudio();
  private hud: ObservatoryHud;

  private width = window.innerWidth;
  private height = window.innerHeight;
  private dpr = Math.min(window.devicePixelRatio || 1, 2);

  private screen: ScreenMode = 'title';
  private mode: LabMode = 'survey';
  private paused = false;
  private timeSec = 0;
  private lastRafMs = 0;

  private catalog: GalaxyTarget[] = createInitialCatalog();
  private activeGalaxyIndex = 0;
  private collision: CollisionState = createCollisionState(320, 2.0);
  private pings: RadarPing[] = [];
  private anomalyGlow = 0;

  private panKpcX = 0;
  private panKpcY = 0;
  private zoom = 1.0;

  private pointerScreen = { x: 0, y: 0, active: false };
  private hoveredCluster: GlobularCluster | null = null;
  private dragging = false;
  private dragMoved = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragStartPanX = 0;
  private dragStartPanY = 0;

  private seenConcepts = new Set<string>();
  private tutorialStep = 0;
  private tutorialActive = true;
  private collisionSuccess = false;
  private score = 0;

  constructor() {
    this.hud = new ObservatoryHud({
      onStart: () => this.startGame(),
      onModeChange: (m) => this.setMode(m),
      onSelectTarget: (id) => this.selectTarget(id),
      onEnhanceExposure: () => this.enhanceExposure(),
      onScanNew: () => this.scanNewSector(),
      onWeighGalaxy: () => this.weighActiveGalaxy(),
      onZoom: (delta) => this.adjustZoom(delta),
      onCenter: () => this.centerCamera(),
      onToggleMute: () => {
        const muted = this.audio.toggleMute();
        this.hud.updateMuteButton(muted);
      },
      onSkipGuide: () => {
        this.audio.playUiClick();
        this.tutorialActive = false;
        this.hud.updateGuide(this.tutorialStep, false);
        this.persist();
      },
      onVelocityChange: (v) => {
        if (!this.collision.running) {
          this.collision = createCollisionState(v, this.collision.impactOffsetKpc);
          this.hud.updateCollisionReadout(this.collision);
        }
      },
      onOffsetChange: (o) => {
        if (!this.collision.running) {
          this.collision = createCollisionState(this.collision.impactVelocityKmS, o);
          this.hud.updateCollisionReadout(this.collision);
        }
      },
      onLaunchCollision: () => this.launchCollision(),
      onResetCollision: () => this.resetCollision(),
      onConceptClosed: () => {
        this.audio.playUiClick();
      },
    });

    this.resize();
    this.bindInputEvents();
    this.registerWindowHandle();
    void this.hydrateProgress();

    // Initial HUD state sync
    this.hud.updateMuteButton(this.audio.isMuted());
    this.hud.renderCatalogAndTelemetry(this.catalog, this.activeGalaxy);
    this.hud.updateCollisionReadout(this.collision);

    this.lastRafMs = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  private get activeGalaxy(): GalaxyTarget {
    return this.catalog[this.activeGalaxyIndex];
  }

  private async hydrateProgress(): Promise<void> {
    const saved = await loadState<SavedProgress | null>(SAVE_KEY, null);
    if (!saved) return;

    this.score = saved.score || 0;
    this.collisionSuccess = Boolean(saved.collisionSuccess);
    for (const c of saved.seenConcepts || []) {
      this.seenConcepts.add(c);
    }
    for (const g of this.catalog) {
      if (saved.weighedIds?.includes(g.id)) {
        g.weighed = true;
        g.exposureBoosted = true;
        g.exposureLevel = 1.0;
        for (let i = 0; i < 6 && i < g.clusters.length; i++) {
          g.clusters[i].sampled = true;
        }
      }
    }
    if (saved.tutorialComplete) {
      this.tutorialActive = false;
    }
    this.syncHudProgress();
    this.hud.renderCatalogAndTelemetry(this.catalog, this.activeGalaxy);
  }

  private persist(): void {
    const data: SavedProgress = {
      weighedIds: this.catalog.filter((g) => g.weighed).map((g) => g.id),
      collisionSuccess: this.collisionSuccess,
      seenConcepts: Array.from(this.seenConcepts),
      tutorialComplete: !this.tutorialActive,
      score: this.score,
    };
    void saveState(SAVE_KEY, data);
  }

  private startGame(): void {
    void this.audio.unlockAndStart();
    this.audio.playUiClick();
    this.screen = 'playing';
    this.hud.showGameplay();
    this.syncHudProgress();
    this.hud.updateGuide(this.tutorialStep, this.tutorialActive);
  }

  private maybeShowConcept(id: string): void {
    if (this.seenConcepts.has(id)) return;
    const card = CONCEPT_CARDS[id];
    if (!card) return;
    this.seenConcepts.add(id);
    this.hud.showConceptCard(card);
    this.persist();
  }

  public setMode(mode: LabMode): void {
    this.audio.playUiClick();
    this.mode = mode;
    this.panKpcX = 0;
    this.panKpcY = 0;
    this.zoom = 1.0;
    this.hud.setMode(mode);
    this.hud.updateCoordinates(this.activeGalaxy, 0, 0, this.mode);
    if (mode === 'collision') {
      this.hud.updateCollisionReadout(this.collision);
      this.hud.updateGuide(this.tutorialStep, false);
      this.maybeShowConcept('collision_lab');
      if (this.tutorialActive && this.tutorialStep >= 3) {
        this.tutorialActive = false;
        this.persist();
      }
    } else {
      this.hud.renderCatalogAndTelemetry(this.catalog, this.activeGalaxy);
      this.hud.updateGuide(this.tutorialStep, this.tutorialActive);
    }
  }

  private selectTarget(id: string): void {
    const idx = this.catalog.findIndex((g) => g.id === id);
    if (idx === -1) return;
    this.audio.playUiClick();
    this.activeGalaxyIndex = idx;
    this.panKpcX = 0;
    this.panKpcY = 0;
    this.zoom = 1.0;
    this.anomalyGlow = 0;
    this.pings.push({
      xKpc: 0,
      yKpc: 0,
      age: 0,
      maxAge: 0.9,
      color: 'rgba(216, 228, 248, ALPHA)',
      maxRadiusKpc: 11,
    });
    this.hud.updateCoordinates(this.activeGalaxy, 0, 0, this.mode);
    this.hud.renderCatalogAndTelemetry(this.catalog, this.activeGalaxy);
  }

  private enhanceExposure(): void {
    const g = this.activeGalaxy;
    if (g.exposureBoosted) return;
    g.exposureBoosted = true;
    this.audio.playExposureBoost();
    this.pings.push({
      xKpc: 0,
      yKpc: 0,
      age: 0,
      maxAge: 1.1,
      color: 'rgba(232, 240, 255, ALPHA)',
      maxRadiusKpc: g.effectiveRadiusKpc * 2.6,
    });

    this.maybeShowConcept('udg_intro');

    if (this.tutorialActive && this.tutorialStep === 0) {
      this.tutorialStep = 1;
      this.hud.updateGuide(this.tutorialStep, true);
    }
    this.hud.renderCatalogAndTelemetry(this.catalog, g);
  }

  private scanNewSector(): void {
    this.audio.playPing();
    const fresh = generateProceduralGalaxy();
    this.catalog.push(fresh);
    this.activeGalaxyIndex = this.catalog.length - 1;
    this.panKpcX = 0;
    this.panKpcY = 0;
    this.zoom = 1.0;
    this.pings.push({
      xKpc: 0,
      yKpc: 0,
      age: 0,
      maxAge: 1.0,
      color: 'rgba(182, 214, 248, ALPHA)',
      maxRadiusKpc: 14,
    });
    this.hud.renderCatalogAndTelemetry(this.catalog, fresh);
    this.syncHudProgress();
  }

  private sampleCluster(cluster: GlobularCluster): void {
    const g = this.activeGalaxy;
    if (!g.exposureBoosted) {
      g.exposureBoosted = true;
    }

    if (!cluster.sampled) {
      cluster.sampled = true;
      cluster.sampleAnim = 1.0;
      this.score += 15;
    }

    this.audio.playClusterSample(cluster.radialVelocityKmS);
    const isBlue = cluster.radialVelocityKmS < 0;
    this.pings.push({
      xKpc: cluster.xKpc,
      yKpc: cluster.yKpc,
      age: 0,
      maxAge: 0.75,
      color: isBlue ? 'rgba(154, 208, 248, ALPHA)' : 'rgba(240, 196, 174, ALPHA)',
      maxRadiusKpc: 3.4,
    });

    this.maybeShowConcept('velocity_dispersion');

    const sampledCount = g.clusters.filter((c) => c.sampled).length;
    if (this.tutorialActive && this.tutorialStep <= 1 && sampledCount >= 5) {
      this.tutorialStep = 2;
      this.hud.updateGuide(this.tutorialStep, true);
    }

    this.hud.renderCatalogAndTelemetry(this.catalog, g);
    this.syncHudProgress();
  }

  private weighActiveGalaxy(): void {
    const g = this.activeGalaxy;
    const metrics = computeDispersionMetrics(g);
    if (metrics.sampledCount < 5 || g.weighed) return;

    g.weighed = true;
    this.anomalyGlow = 1.0;
    this.score += 100;
    this.audio.playAnomalyDetect();

    // Expanding bright silver discovery waves
    this.pings.push(
      {
        xKpc: 0,
        yKpc: 0,
        age: 0,
        maxAge: 1.6,
        color: 'rgba(242, 248, 255, ALPHA)',
        maxRadiusKpc: g.effectiveRadiusKpc * 3.8,
      },
      {
        xKpc: 0,
        yKpc: 0,
        age: 0.25,
        maxAge: 1.6,
        color: 'rgba(168, 206, 248, ALPHA)',
        maxRadiusKpc: g.effectiveRadiusKpc * 3.2,
      },
    );

    if (g.anomalyType === 'dark-matter-free') {
      this.hud.showAnomalyBanner(
        'ANOMALY DETECTED · DARK-MATTER-FREE RELIC',
        'ALMOST ZERO DARK MATTER!',
        g.k12Fact,
      );
      this.hud.showCollisionNewBadge(true);
      this.maybeShowConcept('dm_free_mystery');
    } else {
      const pct = metrics.darkMatterPct ? metrics.darkMatterPct.toFixed(1) : '99.9';
      this.hud.showAnomalyBanner(
        'ANOMALY DETECTED · INVISIBLE HALO GIANT',
        `${pct}% DARK MATTER!`,
        g.k12Fact,
      );
    }

    if (this.tutorialActive && this.tutorialStep <= 2) {
      this.tutorialStep = 3;
      this.hud.updateGuide(this.tutorialStep, true);
    }

    this.hud.renderCatalogAndTelemetry(this.catalog, g);
    this.syncHudProgress();
    this.persist();
  }

  public launchCollision(): void {
    void this.audio.unlockAndStart();
    if (this.collision.completed) {
      this.collision = createCollisionState(
        this.collision.impactVelocityKmS,
        this.collision.impactOffsetKpc,
      );
    }
    this.collision.running = true;
    this.audio.playPing();
    this.hud.updateCollisionReadout(this.collision);
  }

  private resetCollision(): void {
    this.audio.playUiClick();
    this.collision = createCollisionState(
      this.collision.impactVelocityKmS,
      this.collision.impactOffsetKpc,
    );
    this.hud.updateCollisionReadout(this.collision);
  }

  private adjustZoom(delta: number): void {
    this.audio.playUiClick();
    this.zoom = Math.max(0.65, Math.min(2.6, this.zoom + delta));
  }

  private centerCamera(): void {
    this.audio.playUiClick();
    this.panKpcX = 0;
    this.panKpcY = 0;
    this.zoom = 1.0;
  }

  private syncHudProgress(): void {
    const weighedCount = this.catalog.filter((g) => g.weighed).length;
    this.hud.updateRankAndScore(weighedCount, this.catalog.length, this.collisionSuccess);
  }

  private getCurrentCamera(): CameraView {
    return this.renderer.getCamera(
      this.width,
      this.height,
      this.panKpcX,
      this.panKpcY,
      this.zoom,
      this.mode,
    );
  }

  private findNearestCluster(sx: number, sy: number, maxPx = 28): GlobularCluster | null {
    if (this.mode !== 'survey') return null;
    const cam = this.getCurrentCamera();
    let best: GlobularCluster | null = null;
    let bestDist = maxPx;

    for (const c of this.activeGalaxy.clusters) {
      const p = this.renderer.kpcToScreen(cam, c.xKpc, c.yKpc);
      const d = Math.hypot(p.x - sx, p.y - sy);
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    return best;
  }

  private bindInputEvents(): void {
    window.addEventListener('resize', () => this.resize());

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing') return;
      void this.audio.unlockAndStart();
      this.dragging = true;
      this.dragMoved = false;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.dragStartPanX = this.panKpcX;
      this.dragStartPanY = this.panKpcY;
      this.pointerScreen = { x: e.clientX, y: e.clientY, active: true };
      this.canvas.setPointerCapture(e.pointerId);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      this.pointerScreen = { x: e.clientX, y: e.clientY, active: true };
      const cam = this.getCurrentCamera();
      const kpc = this.renderer.screenToKpc(cam, e.clientX, e.clientY);
      this.hud.updateCoordinates(this.activeGalaxy, kpc.xKpc, kpc.yKpc, this.mode);

      if (this.dragging) {
        const dx = e.clientX - this.dragStartX;
        const dy = e.clientY - this.dragStartY;
        if (Math.hypot(dx, dy) > 6) {
          this.dragMoved = true;
          this.panKpcX = Math.max(-25, Math.min(25, this.dragStartPanX - dx / cam.pxPerKpc));
          this.panKpcY = Math.max(-25, Math.min(25, this.dragStartPanY - dy / cam.pxPerKpc));
        }
      } else if (this.screen === 'playing') {
        this.hoveredCluster = this.findNearestCluster(e.clientX, e.clientY, 26);
      }
    });

    this.canvas.addEventListener('pointerup', (e) => {
      if (!this.dragging) return;
      this.dragging = false;
      if (this.canvas.hasPointerCapture(e.pointerId)) {
        this.canvas.releasePointerCapture(e.pointerId);
      }

      if (!this.dragMoved && this.screen === 'playing' && this.mode === 'survey') {
        const hit = this.findNearestCluster(e.clientX, e.clientY, 32);
        if (hit) {
          this.sampleCluster(hit);
        } else {
          // Clicking the radar background sends a subtle sonar ping; clicking near galaxy center enhances exposure
          const cam = this.getCurrentCamera();
          const kpc = this.renderer.screenToKpc(cam, e.clientX, e.clientY);
          const distToCenter = Math.hypot(kpc.xKpc, kpc.yKpc);
          if (!this.activeGalaxy.exposureBoosted && distToCenter < this.activeGalaxy.effectiveRadiusKpc * 1.6) {
            this.enhanceExposure();
          } else {
            this.audio.playPing();
            this.pings.push({
              xKpc: kpc.xKpc,
              yKpc: kpc.yKpc,
              age: 0,
              maxAge: 0.7,
              color: 'rgba(200, 216, 240, ALPHA)',
              maxRadiusKpc: 4.5,
            });
          }
        }
      }
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.pointerScreen.active = false;
      this.hoveredCluster = null;
    });

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.screen !== 'playing') return;
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.14 : -0.14;
        this.zoom = Math.max(0.65, Math.min(2.6, this.zoom + delta));
      },
      { passive: false },
    );

    window.addEventListener('keydown', (e) => {
      if (this.screen !== 'playing') return;
      const panStep = 2.4 / this.zoom;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.panKpcX = Math.max(-25, this.panKpcX - panStep);
        this.hud.updateCoordinates(this.activeGalaxy, this.panKpcX, this.panKpcY, this.mode);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.panKpcX = Math.min(25, this.panKpcX + panStep);
        this.hud.updateCoordinates(this.activeGalaxy, this.panKpcX, this.panKpcY, this.mode);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        this.panKpcY = Math.max(-25, this.panKpcY - panStep);
        this.hud.updateCoordinates(this.activeGalaxy, this.panKpcX, this.panKpcY, this.mode);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        this.panKpcY = Math.min(25, this.panKpcY + panStep);
        this.hud.updateCoordinates(this.activeGalaxy, this.panKpcX, this.panKpcY, this.mode);
      } else if (e.key === '+' || e.key === '=') this.adjustZoom(0.2);
      else if (e.key === '-') this.adjustZoom(-0.2);
      else if (e.key === 'c' || e.key === 'C') this.centerCamera();
      else if (e.key === 'e' || e.key === 'E') {
        if (this.mode === 'survey') this.enhanceExposure();
      } else if (e.key === ' ' && this.mode === 'collision') {
        e.preventDefault();
        if (!this.collision.running) this.launchCollision();
      } else if (e.key === '1') {
        this.setMode('survey');
      } else if (e.key === '2') {
        this.setMode('collision');
      }
    });
  }

  private resize(): void {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public step(dt: number): void {
    const safeDt = Math.max(0, Math.min(dt, 0.1));
    this.timeSec += safeDt;

    // Animate exposure level smoothly
    const g = this.activeGalaxy;
    const targetExp = this.screen === 'title' ? 0.85 : g.exposureBoosted ? 1.0 : 0.22;
    g.exposureLevel += (targetExp - g.exposureLevel) * Math.min(1, safeDt * 3.5);

    // Gentle orbital motion of globular clusters
    for (const c of g.clusters) {
      c.orbitAngle += c.orbitSpeed * safeDt;
      c.xKpc = Math.cos(c.orbitAngle) * c.orbitRadiusKpc;
      c.yKpc = Math.sin(c.orbitAngle) * c.orbitRadiusKpc;
      if (c.sampleAnim > 0) {
        c.sampleAnim = Math.max(0, c.sampleAnim - safeDt * 1.8);
      }
    }

    // Decay anomaly discovery glow slowly
    if (this.anomalyGlow > 0) {
      this.anomalyGlow = Math.max(0, this.anomalyGlow - safeDt * 0.22);
    }

    // Step sonar pings
    for (let i = this.pings.length - 1; i >= 0; i--) {
      this.pings[i].age += safeDt;
      if (this.pings[i].age >= this.pings[i].maxAge) {
        this.pings.splice(i, 1);
      }
    }

    // Step collision simulation if in collision mode
    if (this.mode === 'collision') {
      const res = stepCollisionState(this.collision, safeDt);
      if (res.impactJustHappened) {
        this.audio.playCollisionImpact();
        this.pings.push({
          xKpc: 0,
          yKpc: 0,
          age: 0,
          maxAge: 1.4,
          color: 'rgba(240, 246, 255, ALPHA)',
          maxRadiusKpc: 24,
        });
      }
      if (res.completedJustNow && this.collision.outcomeType === 'bullet-relic') {
        this.audio.playAnomalyDetect();
        if (!this.collisionSuccess) {
          this.collisionSuccess = true;
          this.score += 150;
          this.syncHudProgress();
          this.persist();
        }
        this.hud.showAnomalyBanner(
          'BULLET-DWARF SEPARATION VERIFIED',
          'DARK-MATTER-FREE RELICS FORMED!',
          'The dark-matter halos flew straight through while shocked gas condensed into DF2- and DF4-like relic galaxies.',
        );
      }
      if (this.collision.running || res.completedJustNow) {
        this.hud.updateCollisionReadout(this.collision);
      }
    }

    this.syncWindowState();
  }

  private render(): void {
    const cam = this.getCurrentCamera();
    this.renderer.render(
      this.ctx,
      this.width,
      this.height,
      this.timeSec,
      this.mode,
      cam,
      this.activeGalaxy,
      this.collision,
      this.pings,
      this.anomalyGlow,
      this.pointerScreen,
      this.hoveredCluster,
      this.screen === 'title',
    );
  }

  private loop(nowMs: number): void {
    const dt = (nowMs - this.lastRafMs) / 1000;
    this.lastRafMs = nowMs;

    if (!this.paused) {
      this.step(dt);
    }
    this.render();
    requestAnimationFrame((t) => this.loop(t));
  }

  private syncWindowState(): void {
    if (!window.game) return;
    const m = computeDispersionMetrics(this.activeGalaxy);
    window.game.state.screen = this.screen;
    window.game.state.mode = this.mode;
    window.game.state.score = this.score;
    window.game.state.targetId = this.activeGalaxy.id;
    window.game.state.sampledCount = m.sampledCount;
    window.game.state.measuredSigma = m.sigmaKmS;
    window.game.state.weighedCount = this.catalog.filter((g) => g.weighed).length;
    window.game.state.tutorialStep = this.tutorialStep;
    window.game.state.collisionOutcome = this.collision.outcomeType;
    window.game.state.player = { x: this.panKpcX, y: this.panKpcY };
  }

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: this.screen,
        mode: this.mode,
        score: this.score,
        lives: 3,
        targetId: this.activeGalaxy.id,
        sampledCount: 0,
        measuredSigma: null,
        weighedCount: 0,
        tutorialStep: this.tutorialStep,
        collisionOutcome: this.collision.outcomeType,
        player: { x: 0, y: 0 },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.step(dt);
        }
        this.render();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
        this.lastRafMs = performance.now();
      },
      setMode: (m: LabMode) => this.setMode(m),
      launchCollision: () => this.launchCollision(),
    };
  }
}

void document.fonts.ready.finally(() => {
  new GhostGalaxyApp();
});
