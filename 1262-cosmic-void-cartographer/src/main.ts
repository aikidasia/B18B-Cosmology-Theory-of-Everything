import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { ObservatoryAudio } from './audio';
import { getCartographerRank } from './data/education';
import { createAllSectors } from './data/sectors';
import { ActiveFilamentDrag, ActiveVoidDrag, PulseRing, RadarRenderer } from './radarRenderer';
import { GalaxyNode, PlacedVoidProbe, SavedProgress, ScreenMode, SectorDefinition, ToolMode } from './types';
import { ObservatoryUI } from './ui';

const SAVE_KEY = 'cosmic_void_cartographer_save_v1';

const DEFAULT_SAVE: SavedProgress = {
  schemaVersion: 1,
  points: 0,
  unlockedSectorIndex: 0,
  seenWizards: [],
  tutorialComplete: false,
  completedSectors: [],
};

class CosmicVoidCartographerGame {
  private canvas: HTMLCanvasElement;
  private renderer: RadarRenderer;
  private audio: ObservatoryAudio;
  private ui: ObservatoryUI;

  private sectors: SectorDefinition[];
  private sectorIndex = 0;
  private screen: ScreenMode = 'title';
  private paused = false;

  private sliceMly = 620;
  private camX = 0;
  private camY = 0;
  private zoom = 1;
  private time = 0;

  private tool: ToolMode = 'spectrograph';
  private darkEnergyExpanded = false;
  private darkEnergyBlend = 0;

  private points = 0;
  private unlockedSectorIndex = 0;
  private seenWizards = new Set<string>();
  private completedSectors = new Set<string>();
  private tutorialStep = 1;
  private tutorialComplete = false;
  private progressPct = 0;

  private selectedGalaxy: GalaxyNode | null = null;
  private hoveredGalaxy: GalaxyNode | null = null;
  private pendingTapAnchor: GalaxyNode | null = null;

  private filamentDrag: ActiveFilamentDrag | null = null;
  private voidDrag: ActiveVoidDrag | null = null;
  private panDrag: { startX: number; startY: number; camStartX: number; camStartY: number } | null = null;

  private placedProbesBySector = new Map<string, PlacedVoidProbe[]>();
  private scannedCountBySector = new Map<string, number>();
  private pulseRings: PulseRing[] = [];

  private keys = new Set<string>();
  private activePointers = new Map<number, { x: number; y: number }>();
  private lastPinchDist = 0;
  private lastFrameMs = performance.now();

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.renderer = new RadarRenderer(this.canvas);
    this.audio = new ObservatoryAudio();
    this.sectors = createAllSectors();

    this.ui = new ObservatoryUI({
      onStart: () => this.startSurvey(),
      onSelectSector: (idx) => this.selectSector(idx),
      onSelectTool: (t) => this.selectTool(t),
      onSliceChange: (mly) => this.setSliceMly(mly),
      onZoomDelta: (factor) => this.zoomBy(factor),
      onZoomReset: () => this.resetView(),
      onToggleMute: () => {
        const muted = this.audio.toggleMute();
        this.ui.updateMuteButton(muted);
      },
      onToggleEpoch: () => this.toggleDarkEnergyEpoch(),
      onSkipTutorial: () => {
        this.tutorialComplete = true;
        this.ui.updateTutorialStep(0, true);
        this.persistSave();
      },
      onCloseSpectro: () => {
        this.selectedGalaxy = null;
        this.ui.showSpectrograph(null);
      },
      onOpenGuide: () => {
        this.audio.playPing(560);
        this.ui.openWizard(this.currentSector.introWizardId);
      },
      onNextSector: () => {
        if (this.sectorIndex < this.sectors.length - 1) {
          this.selectSector(this.sectorIndex + 1);
        } else {
          this.selectSector(0);
        }
      },
    });

    this.renderer.resize();
    this.bindInputEvents();
    this.hydrateSave();
    this.loadSector(0, false);
    this.registerGameHandle();
    this.ui.updateMuteButton(this.audio.isMuted());

    registerAutoSave(() => ({ [SAVE_KEY]: this.buildSaveSnapshot() }), { intervalMs: 12000 });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => this.renderer.resize());
    }

    requestAnimationFrame((t) => this.loop(t));
  }

  private get currentSector(): SectorDefinition {
    return this.sectors[this.sectorIndex];
  }

  private get currentProbes(): PlacedVoidProbe[] {
    const id = this.currentSector.id;
    let list = this.placedProbesBySector.get(id);
    if (!list) {
      list = [];
      this.placedProbesBySector.set(id, list);
    }
    return list;
  }

  private async hydrateSave(): Promise<void> {
    try {
      const raw = await loadState<Partial<SavedProgress>>(SAVE_KEY, DEFAULT_SAVE);
      if (!raw || typeof raw !== 'object') return;
      this.points = Number.isFinite(raw.points) ? Math.max(0, Number(raw.points)) : 0;
      this.unlockedSectorIndex = Number.isFinite(raw.unlockedSectorIndex)
        ? Math.max(0, Math.min(this.sectors.length - 1, Number(raw.unlockedSectorIndex)))
        : 0;
      if (Array.isArray(raw.seenWizards)) {
        raw.seenWizards.forEach((id) => this.seenWizards.add(String(id)));
      }
      if (Array.isArray(raw.completedSectors)) {
        raw.completedSectors.forEach((id) => this.completedSectors.add(String(id)));
      }
      this.tutorialComplete = Boolean(raw.tutorialComplete);
      this.ui.updateSectorsDropdown(this.sectors, this.sectorIndex, this.unlockedSectorIndex);
      this.refreshHud();
    } catch {
      // Safe fallback to defaults
    }
  }

  private buildSaveSnapshot(): SavedProgress {
    return {
      schemaVersion: 1,
      points: this.points,
      unlockedSectorIndex: this.unlockedSectorIndex,
      seenWizards: Array.from(this.seenWizards),
      tutorialComplete: this.tutorialComplete,
      completedSectors: Array.from(this.completedSectors),
    };
  }

  private persistSave(): void {
    saveState(SAVE_KEY, this.buildSaveSnapshot()).catch(() => {});
  }

  public startSurvey(): void {
    if (this.screen === 'playing') return;
    this.audio.unlockAndStartBgm();
    this.audio.playPing(740);
    this.screen = 'playing';
    this.ui.hideTitle();
    this.resetView();
    this.setSliceMly(this.currentSector.defaultSliceMly);
    this.ui.updateTutorialStep(this.tutorialStep, this.tutorialComplete);
    this.refreshHud();
  }

  public selectSector(index: number): void {
    if (index < 0 || index >= this.sectors.length) return;
    if (index > this.unlockedSectorIndex) {
      this.ui.showToast('Complete the current sector to unlock the next deep-space survey!', 'warn');
      this.audio.playError();
      return;
    }
    this.loadSector(index, true);
  }

  private loadSector(index: number, triggerWizard: boolean): void {
    this.sectorIndex = index;
    const sec = this.currentSector;
    this.sliceMly = sec.defaultSliceMly;
    this.darkEnergyExpanded = false;
    this.darkEnergyBlend = 0;
    this.selectedGalaxy = null;
    this.pendingTapAnchor = null;
    this.filamentDrag = null;
    this.voidDrag = null;
    this.resetView();

    this.ui.updateSectorsDropdown(this.sectors, this.sectorIndex, this.unlockedSectorIndex);
    this.ui.configureSliceRange(sec, this.sliceMly);
    this.ui.showSpectrograph(null);
    this.refreshHud();

    if (triggerWizard && !this.seenWizards.has(sec.introWizardId)) {
      this.seenWizards.add(sec.introWizardId);
      this.ui.openWizard(sec.introWizardId);
      this.persistSave();
    }
  }

  public selectTool(tool: ToolMode): void {
    this.audio.unlockAndStartBgm();
    this.tool = tool;
    this.pendingTapAnchor = null;
    this.filamentDrag = null;
    this.voidDrag = null;
    this.ui.updateToolButtons(tool);
    this.audio.playPing(tool === 'spectrograph' ? 680 : tool === 'filament' ? 560 : tool === 'void' ? 420 : 500);

    this.canvas.style.cursor = tool === 'pan' ? 'grab' : 'crosshair';

    if (this.screen === 'playing') {
      if (tool === 'filament' && !this.seenWizards.has('wizard_filament')) {
        this.seenWizards.add('wizard_filament');
        this.ui.openWizard('wizard_filament');
        this.persistSave();
      } else if (tool === 'void' && !this.seenWizards.has('wizard_bootes')) {
        this.seenWizards.add('wizard_bootes');
        this.ui.openWizard('wizard_bootes');
        this.persistSave();
      }
    }
  }

  public setSliceMly(mly: number): void {
    const sec = this.currentSector;
    const clamped = Math.max(sec.minMly, Math.min(sec.maxMly, Math.round(mly)));
    if (clamped !== this.sliceMly) {
      this.sliceMly = clamped;
      this.ui.updateSliceReadout(this.sliceMly);
      this.audio.playSliceScrub();

      if (!this.tutorialComplete && this.tutorialStep === 2 && Math.abs(this.sliceMly - 700) <= 35) {
        this.tutorialStep = 3;
        this.ui.updateTutorialStep(this.tutorialStep, false);
        this.ui.showToast('Slice aligned at ~700 Mly! The Boötes Void is now wide open.', 'good');
      }
    }
  }

  private toggleDarkEnergyEpoch(): void {
    this.audio.unlockAndStartBgm();
    this.darkEnergyExpanded = !this.darkEnergyExpanded;
    this.ui.updateEpochButton(this.darkEnergyExpanded);
    this.audio.playPing(this.darkEnergyExpanded ? 340 : 520);
    this.ui.showToast(
      this.darkEnergyExpanded
        ? '+5 Billion Years: Dark Energy stretches Cosmic Voids wider!'
        : 'Present Cosmic Epoch restored.',
      'info'
    );
  }

  private zoomBy(factor: number): void {
    this.zoom = Math.max(0.65, Math.min(2.4, this.zoom * factor));
  }

  private resetView(): void {
    this.camX = 0;
    this.camY = 0;
    this.zoom = 1;
  }

  private refreshHud(): void {
    const scannedCount = this.scannedCountBySector.get(this.currentSector.id) || 0;
    this.progressPct = this.ui.updateHudProgress(this.currentSector, this.points, scannedCount);

    if (this.progressPct >= 100 && !this.completedSectors.has(this.currentSector.id)) {
      this.completedSectors.add(this.currentSector.id);
      if (this.sectorIndex < this.sectors.length - 1) {
        this.unlockedSectorIndex = Math.max(this.unlockedSectorIndex, this.sectorIndex + 1);
      }
      this.ui.updateSectorsDropdown(this.sectors, this.sectorIndex, this.unlockedSectorIndex);
      this.audio.playSectorComplete();
      this.ui.showSectorComplete(this.currentSector, this.sectorIndex < this.sectors.length - 1);
      this.persistSave();
    }
  }

  private findNearestGalaxy(worldX: number, worldY: number, maxScreenDistPx: number, anchorsOnly = false): GalaxyNode | null {
    const sec = this.currentSector;
    const halfSlice = sec.sliceThicknessMly * 0.65;
    let best: GalaxyNode | null = null;
    let bestDist = maxScreenDistPx;
    const targetScreen = this.renderer.worldToScreen(worldX, worldY, this.camX, this.camY, this.zoom);

    for (const g of sec.galaxies) {
      if (anchorsOnly && !g.isAnchor) continue;
      if (Math.abs(g.zMly - this.sliceMly) > halfSlice) continue;
      const exp = this.renderer.applyExpansion(g.x, g.y, sec, this.darkEnergyBlend);
      const sp = this.renderer.worldToScreen(exp.x, exp.y, this.camX, this.camY, this.zoom);
      const d = Math.hypot(sp.x - targetScreen.x, sp.y - targetScreen.y);
      if (d < bestDist) {
        bestDist = d;
        best = g;
      }
    }
    return best;
  }

  private computeVoidUnderdensity(wx: number, wy: number, radiusMly: number): number {
    const sec = this.currentSector;
    const sliceHalf = sec.sliceThicknessMly * 0.55;
    let countInside = 0;
    for (const g of sec.galaxies) {
      if (Math.abs(g.zMly - this.sliceMly) > sliceHalf) continue;
      const exp = this.renderer.applyExpansion(g.x, g.y, sec, this.darkEnergyBlend);
      if (Math.hypot(exp.x - wx, exp.y - wy) <= radiusMly) {
        countInside += g.isAnchor ? 3 : 1;
      }
    }
    // Expected average galaxy count scales with area (density ~ 0.00055 galaxies per Mly^2 in slice)
    const area = Math.PI * radiusMly * radiusMly;
    const expected = Math.max(4, area * 0.00062);
    const ratio = countInside / expected;
    return Math.max(0, Math.min(99, Math.round((1 - ratio) * 100)));
  }

  private attemptTraceFilament(a: GalaxyNode, b: GalaxyNode): void {
    if (a.id === b.id) return;
    const sec = this.currentSector;
    const match = sec.targetFilaments.find(
      (f) => (f.nodeA === a.id && f.nodeB === b.id) || (f.nodeA === b.id && f.nodeB === a.id)
    );

    if (!match) {
      this.audio.playError();
      this.ui.showToast('No direct filament bridge between those clusters—try adjacent rim nodes!', 'warn');
      return;
    }

    if (match.traced) {
      this.ui.showToast(`${match.name} is already mapped!`, 'info');
      return;
    }

    match.traced = true;
    this.points += match.points;
    this.audio.playFilamentLock();
    this.pulseRings.push({
      x: (a.x + b.x) * 0.5,
      y: (a.y + b.y) * 0.5,
      color: '#C68BFF',
      age: 0,
      maxAge: 0.9,
      maxRadiusMly: 75,
    });
    this.ui.showToast(`Filament Mapped: ${match.name} (+${match.points} PTS)`, 'good');

    if (!this.tutorialComplete && this.tutorialStep === 3) {
      this.tutorialStep = 4;
      this.ui.updateTutorialStep(this.tutorialStep, false);
    }

    this.refreshHud();
    this.persistSave();
  }

  private finalizeVoidProbe(drag: ActiveVoidDrag): void {
    if (drag.radiusMly < 45) {
      this.ui.showToast('Drag outward farther to measure a Cosmic Void (at least 90 Mly wide).', 'info');
      return;
    }
    if (drag.isTooDense) {
      this.audio.playError();
      this.ui.showToast('Too many galaxies inside! Cosmic Voids must be at least 75% underdense.', 'warn');
      return;
    }

    const sec = this.currentSector;
    const matchedVoid = sec.targetVoids.find((v) => {
      const centerDist = Math.hypot(drag.worldX - v.x, drag.worldY - v.y);
      const dz = Math.abs(this.sliceMly - v.zMly);
      return (
        centerDist < v.radiusMly * 0.65 &&
        dz < sec.sliceThicknessMly * 0.72 &&
        drag.radiusMly >= v.radiusMly * 0.55 &&
        drag.radiusMly <= v.radiusMly * 1.45
      );
    });

    if (matchedVoid) {
      if (matchedVoid.mapped) {
        this.ui.showToast(`${matchedVoid.name} is already charted!`, 'info');
        return;
      }
      matchedVoid.mapped = true;
      matchedVoid.mappedRadiusMly = Math.round(drag.radiusMly);
      this.points += matchedVoid.points;
      this.currentProbes.push({
        id: `probe_${matchedVoid.id}`,
        x: matchedVoid.x,
        y: matchedVoid.y,
        zMly: matchedVoid.zMly,
        radiusMly: matchedVoid.radiusMly,
        underdensityPct: Math.max(drag.underdensityPct, matchedVoid.targetUnderdensity),
        matchedVoidId: matchedVoid.id,
        name: matchedVoid.name,
      });
      this.pulseRings.push({
        x: matchedVoid.x,
        y: matchedVoid.y,
        color: '#57E8FF',
        age: 0,
        maxAge: 1.25,
        maxRadiusMly: matchedVoid.radiusMly * 1.3,
      });
      this.audio.playVoidDiscovered();
      this.ui.showToast(
        `${matchedVoid.name} Mapped! Ø ~${matchedVoid.radiusMly * 2} Mly (+${matchedVoid.points} PTS)`,
        'good'
      );

      if (!this.tutorialComplete && this.tutorialStep === 4) {
        this.tutorialComplete = true;
        this.ui.updateTutorialStep(0, true);
      }

      this.refreshHud();
      this.persistSave();
    } else {
      this.audio.playError();
      this.ui.showToast('Empty pocket detected—check the Redshift slice markers (cyan dots) for major voids!', 'warn');
    }
  }

  private inspectGalaxy(g: GalaxyNode): void {
    this.selectedGalaxy = g;
    this.ui.showSpectrograph(g);
    this.audio.playSpectroScan();

    if (!g.scanned) {
      g.scanned = true;
      const cur = this.scannedCountBySector.get(this.currentSector.id) || 0;
      this.scannedCountBySector.set(this.currentSector.id, cur + 1);
      this.points += 45;
      this.pulseRings.push({
        x: g.x,
        y: g.y,
        color: '#57E8FF',
        age: 0,
        maxAge: 0.65,
        maxRadiusMly: 38,
      });

      if (!this.tutorialComplete && this.tutorialStep === 1) {
        this.tutorialStep = 2;
        this.ui.updateTutorialStep(this.tutorialStep, false);
      }

      this.refreshHud();
      this.persistSave();
    }
  }

  private bindInputEvents(): void {
    window.addEventListener('resize', () => this.renderer.resize());

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing' || this.ui.isWizardOpen()) return;
      this.audio.unlockAndStartBgm();
      this.canvas.setPointerCapture(e.pointerId);
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activePointers.size === 2) {
        // Begin pinch zoom
        this.filamentDrag = null;
        this.voidDrag = null;
        this.panDrag = null;
        const pts = Array.from(this.activePointers.values());
        this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        return;
      }

      const world = this.renderer.screenToWorld(e.clientX, e.clientY, this.camX, this.camY, this.zoom);

      if (this.tool === 'pan' || e.button === 1 || e.button === 2) {
        this.panDrag = { startX: e.clientX, startY: e.clientY, camStartX: this.camX, camStartY: this.camY };
        return;
      }

      if (this.tool === 'spectrograph') {
        const hit = this.findNearestGalaxy(world.x, world.y, 28, false);
        if (hit) {
          this.inspectGalaxy(hit);
        } else {
          // Gentle pan fallback when dragging empty space in spectrograph mode
          this.panDrag = { startX: e.clientX, startY: e.clientY, camStartX: this.camX, camStartY: this.camY };
        }
        return;
      }

      if (this.tool === 'filament') {
        const anchor = this.findNearestGalaxy(world.x, world.y, 34, true);
        if (anchor) {
          if (this.pendingTapAnchor && this.pendingTapAnchor.id !== anchor.id) {
            this.attemptTraceFilament(this.pendingTapAnchor, anchor);
            this.pendingTapAnchor = null;
            return;
          }
          this.filamentDrag = {
            fromNode: anchor,
            currentWorldX: world.x,
            currentWorldY: world.y,
            hoverTarget: null,
          };
          this.audio.playPing(620);
        } else {
          this.pendingTapAnchor = null;
          this.panDrag = { startX: e.clientX, startY: e.clientY, camStartX: this.camX, camStartY: this.camY };
        }
        return;
      }

      if (this.tool === 'void') {
        const under = this.computeVoidUnderdensity(world.x, world.y, 25);
        this.voidDrag = {
          worldX: world.x,
          worldY: world.y,
          radiusMly: 25,
          underdensityPct: under,
          isTooDense: under < 75,
        };
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.activePointers.has(e.pointerId)) {
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (this.lastPinchDist > 0) {
          this.zoomBy(dist / this.lastPinchDist);
        }
        this.lastPinchDist = dist;
        return;
      }

      const world = this.renderer.screenToWorld(e.clientX, e.clientY, this.camX, this.camY, this.zoom);

      if (this.panDrag) {
        const scale = this.renderer.baseScale * this.zoom;
        this.camX = Math.max(-360, Math.min(360, this.panDrag.camStartX - (e.clientX - this.panDrag.startX) / scale));
        this.camY = Math.max(-360, Math.min(360, this.panDrag.camStartY - (e.clientY - this.panDrag.startY) / scale));
        return;
      }

      if (this.filamentDrag) {
        this.filamentDrag.currentWorldX = world.x;
        this.filamentDrag.currentWorldY = world.y;
        const target = this.findNearestGalaxy(world.x, world.y, 34, true);
        this.filamentDrag.hoverTarget = target && target.id !== this.filamentDrag.fromNode.id ? target : null;
        return;
      }

      if (this.voidDrag) {
        const r = Math.max(25, Math.min(240, Math.hypot(world.x - this.voidDrag.worldX, world.y - this.voidDrag.worldY)));
        this.voidDrag.radiusMly = r;
        const under = this.computeVoidUnderdensity(this.voidDrag.worldX, this.voidDrag.worldY, r);
        this.voidDrag.underdensityPct = under;
        this.voidDrag.isTooDense = under < 75;
        this.audio.playVoidScanTick(r);
        return;
      }

      if (this.screen === 'playing') {
        this.hoveredGalaxy = this.findNearestGalaxy(world.x, world.y, 24, this.tool === 'filament');
      }
    });

    const endPointer = (e: PointerEvent) => {
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size < 2) this.lastPinchDist = 0;

      if (this.panDrag) {
        this.panDrag = null;
      }
      if (this.filamentDrag) {
        if (this.filamentDrag.hoverTarget) {
          this.attemptTraceFilament(this.filamentDrag.fromNode, this.filamentDrag.hoverTarget);
          this.pendingTapAnchor = null;
        } else {
          // Support tap-then-tap workflow on mobile/touchscreens
          this.pendingTapAnchor = this.filamentDrag.fromNode;
        }
        this.filamentDrag = null;
      }
      if (this.voidDrag) {
        this.finalizeVoidProbe(this.voidDrag);
        this.voidDrag = null;
      }
    };

    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', endPointer);
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.screen !== 'playing') return;
        e.preventDefault();
        if (e.shiftKey) {
          this.setSliceMly(this.sliceMly + (e.deltaY > 0 ? 15 : -15));
        } else {
          this.zoomBy(e.deltaY < 0 ? 1.1 : 0.91);
        }
      },
      { passive: false }
    );

    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (this.screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        this.startSurvey();
        return;
      }
      if (this.screen !== 'playing') return;
      if (e.code === 'Digit1') this.selectTool('spectrograph');
      else if (e.code === 'Digit2') this.selectTool('filament');
      else if (e.code === 'Digit3') this.selectTool('void');
      else if (e.code === 'Digit4') this.selectTool('pan');
      else if (e.code === 'KeyG') this.ui.openGlossary();
      else if (e.code === 'KeyM') {
        const muted = this.audio.toggleMute();
        this.ui.updateMuteButton(muted);
      } else if (e.code === 'Escape') {
        this.ui.closeWizard();
        this.ui.closeGlossary();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
  }

  private pollGamepad(dt: number): void {
    if (!navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const gp = pads && pads[0];
    if (!gp || this.screen !== 'playing') return;
    const ax0 = Math.abs(gp.axes[0] || 0) > 0.2 ? gp.axes[0] : 0;
    const ax1 = Math.abs(gp.axes[1] || 0) > 0.2 ? gp.axes[1] : 0;
    const ax3 = Math.abs(gp.axes[3] || 0) > 0.25 ? gp.axes[3] : 0;
    if (ax0 !== 0 || ax1 !== 0) {
      this.camX = Math.max(-360, Math.min(360, this.camX + ax0 * 240 * dt));
      this.camY = Math.max(-360, Math.min(360, this.camY + ax1 * 240 * dt));
    }
    if (ax3 !== 0) {
      this.setSliceMly(this.sliceMly - ax3 * 120 * dt);
    }
  }

  public step(dt: number): void {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    this.time += safeDt;

    // Smooth Dark Energy expansion interpolation
    const targetBlend = this.darkEnergyExpanded ? 1 : 0;
    this.darkEnergyBlend += (targetBlend - this.darkEnergyBlend) * Math.min(1, safeDt * 4.5);

    // Gentle live animation on Title Screen
    if (this.screen === 'title') {
      this.sliceMly = 700 + Math.sin(this.time * 0.45) * 65;
    } else {
      // Keyboard slice scrubbing & panning
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) {
        this.setSliceMly(this.sliceMly + 110 * safeDt);
      }
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) {
        this.setSliceMly(this.sliceMly - 110 * safeDt);
      }
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) {
        this.camX = Math.max(-360, this.camX - 210 * safeDt);
      }
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) {
        this.camX = Math.min(360, this.camX + 210 * safeDt);
      }
      this.pollGamepad(safeDt);
    }

    // Update discovery pulse rings
    for (let i = this.pulseRings.length - 1; i >= 0; i--) {
      this.pulseRings[i].age += safeDt;
      if (this.pulseRings[i].age >= this.pulseRings[i].maxAge) {
        this.pulseRings.splice(i, 1);
      }
    }

    this.renderer.render({
      sector: this.currentSector,
      sliceMly: this.sliceMly,
      camX: this.camX,
      camY: this.camY,
      zoom: this.zoom,
      time: this.time,
      tool: this.tool,
      darkEnergyExpanded: this.darkEnergyExpanded,
      darkEnergyBlend: this.darkEnergyBlend,
      selectedGalaxy: this.selectedGalaxy,
      hoveredGalaxy: this.hoveredGalaxy,
      filamentDrag: this.filamentDrag,
      voidDrag: this.voidDrag,
      placedProbes: this.currentProbes,
      pulseRings: this.pulseRings,
      titleShowcase: this.screen === 'title',
    });

    this.syncHandleState();
  }

  private loop(nowMs: number): void {
    const dt = (nowMs - this.lastFrameMs) / 1000;
    this.lastFrameMs = nowMs;
    if (!this.paused) {
      this.step(dt);
    }
    requestAnimationFrame((t) => this.loop(t));
  }

  private syncHandleState(): void {
    if (!window.game) return;
    window.game.state.screen = this.screen;
    window.game.state.score = this.points;
    window.game.state.sectorIndex = this.sectorIndex;
    window.game.state.sectorId = this.currentSector.id;
    window.game.state.sliceMly = Math.round(this.sliceMly);
    window.game.state.tool = this.tool;
    window.game.state.progressPct = this.progressPct;
    window.game.state.rank = getCartographerRank(this.points);
    window.game.state.tutorialStep = this.tutorialComplete ? 0 : this.tutorialStep;
    window.game.state.wizardOpen = this.ui.isWizardOpen();
    window.game.state.player = { x: Math.round(this.camX), y: Math.round(this.camY), zMly: Math.round(this.sliceMly) };
  }

  private registerGameHandle(): void {
    window.game = {
      state: {
        screen: this.screen,
        score: this.points,
        lives: 3,
        sectorIndex: this.sectorIndex,
        sectorId: this.currentSector.id,
        sliceMly: Math.round(this.sliceMly),
        tool: this.tool,
        progressPct: this.progressPct,
        rank: getCartographerRank(this.points),
        tutorialStep: this.tutorialStep,
        wizardOpen: false,
        player: { x: 0, y: 0, zMly: Math.round(this.sliceMly) },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) this.step(1 / 60);
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
        this.lastFrameMs = performance.now();
      },
      startSurvey: () => {
        this.startSurvey();
        this.syncHandleState();
      },
      selectTool: (tool: ToolMode) => {
        this.selectTool(tool);
        this.syncHandleState();
      },
      setSliceMly: (mly: number) => {
        this.setSliceMly(mly);
        this.syncHandleState();
      },
      selectSector: (index: number) => {
        this.selectSector(index);
        this.syncHandleState();
      },
      dismissWizard: () => {
        this.ui.closeWizard();
        this.syncHandleState();
      },
    };
  }
}

new CosmicVoidCartographerGame();
