import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { SoundController } from './audio/sound';
import { PARTICLES } from './data/particles';
import { STAGES, getStageById } from './data/stages';
import { FloatingBurst, QuantumRenderer, SparkParticle } from './engine/renderer';
import { evaluateVertex } from './physics/conservation';
import {
  ColorCharge,
  ConservationCheck,
  ConveyorTile,
  CuratorLogEntry,
  ParticleId,
  SaveData,
  StageDef,
  VertexRecipe,
  VertexSlotState,
} from './types';
import { OverlayController } from './ui/overlays';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highestStage: 1,
  totalScore: 0,
  totalMassU: 0,
  unlockedParticles: ['u', 'd', 'g', 'p+'],
  completedVertices: 0,
};

class QuantumVertexGame {
  private renderer: QuantumRenderer;
  private sound: SoundController;
  private overlays: OverlayController;

  private screen: 'title' | 'playing' | 'stage_clear' | 'gameover' = 'title';
  private saveData: SaveData = structuredClone(DEFAULT_SAVE);
  private unlockedSet: Set<ParticleId> = new Set(DEFAULT_SAVE.unlockedParticles);

  private currentStage: StageDef = STAGES[0];
  private stageProgress = 0;
  private recipeIndex = 0;
  private score = 0;
  private massU = 0;

  private paused = false;
  private conservationPause = false;
  private gateDivert = false; // Manual by default so learners choose tiles intentionally; toggleable with [G] or click

  private time = 0;
  private conveyorOffset = 0;
  private spawnTimer = 0;
  private nextTileUid = 1;
  private nextLogId = 1;

  private tiles: ConveyorTile[] = [];
  private slots: VertexSlotState[] = [];
  private lastCheck: ConservationCheck = {
    valid: false,
    chargeThirds: 0,
    chargeOk: false,
    colorOk: false,
    leptonNumber: 0,
    leptonOk: true,
    bosonOk: false,
    violation: null,
  };

  private gridFlash = 0;
  private gridFlashColor = '#38bdf8';
  private bursts: FloatingBurst[] = [];
  private sparks: SparkParticle[] = [];
  private curatorLog: CuratorLogEntry[] = [];

  // Pointer & Drag state
  private dragState: {
    tile: ConveyorTile;
    startX: number;
    startY: number;
    x: number;
    y: number;
    moved: boolean;
    hoverSlotIdx: number;
  } | null = null;

  private isCoarsePointer = false;
  private lastRafTime = 0;
  private gamepadPrevButtons: boolean[] = [];

  constructor() {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.renderer = new QuantumRenderer(canvas);
    this.sound = new SoundController();
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;

    this.overlays = new OverlayController({
      onStart: () => this.startGame(),
      onTogglePause: () => {
        this.sound.playClick();
        if (this.conservationPause) {
          this.clearMismatchedSlots();
        } else {
          this.paused = !this.paused;
          this.syncHud();
        }
      },
      onToggleMute: () => {
        this.sound.toggleMute();
        this.syncHud();
      },
      onClearMismatch: () => this.clearMismatchedSlots(),
      onClearAllSlots: () => {
        this.sound.playEject();
        this.clearSlots();
      },
      onWizardDone: () => {
        this.sound.playClick();
        this.paused = false;
        this.updateTutorialStrip();
        this.syncHud();
      },
      onNextStage: () => {
        this.sound.playClick();
        const nextId = Math.min(STAGES.length, this.currentStage.id + 1);
        if (this.currentStage.id < STAGES.length) {
          this.loadStage(nextId, true);
        } else {
          // Mastered all 6 stages — restart Stage 1 or keep playing Stage 6 freely
          this.loadStage(1, false);
        }
      },
      onReplayStage: () => {
        this.sound.playClick();
        this.loadStage(this.currentStage.id, false);
      },
      onSelectStage: (stageId: number) => {
        this.sound.playClick();
        this.loadStage(stageId, true);
      },
      onOpenGlossary: () => {
        this.sound.playClick();
        this.overlays.openGlossary(this.unlockedSet);
      },
      onCloseGlossary: () => {
        this.sound.playClick();
        this.overlays.closeGlossary();
      },
      onOpenLog: () => {
        this.sound.playClick();
        this.overlays.openLog(this.curatorLog, this.currentStage.id, this.saveData.highestStage);
      },
      onCloseLog: () => {
        this.sound.playClick();
        this.overlays.closeLog();
      },
    });

    this.setupRecipe(this.currentStage.recipes[0]);
    this.seedInitialConveyor();
    this.bindInputs(canvas);
    this.exposeWindowHandle();

    window.addEventListener('resize', () => this.handleResize());
    this.handleResize();
  }

  async init(): Promise<void> {
    await document.fonts?.ready;
    void this.sound.init();
    await this.hydrateSave();

    registerAutoSave(
      () => ({
        qvg_save_v1: this.buildSaveSnapshot(),
      }),
      { intervalMs: 12000 },
    );

    this.syncHud();
    this.lastRafTime = performance.now();
    requestAnimationFrame((now) => this.loop(now));
  }

  private async hydrateSave(): Promise<void> {
    try {
      const raw = await loadState<Partial<SaveData> | null>('qvg_save_v1', null);
      if (raw && typeof raw === 'object') {
        this.saveData = {
          ...structuredClone(DEFAULT_SAVE),
          ...raw,
          highestStage: Number.isFinite(raw.highestStage)
            ? Math.max(1, Math.min(STAGES.length, Number(raw.highestStage)))
            : 1,
          totalScore: Number.isFinite(raw.totalScore) ? Math.max(0, Number(raw.totalScore)) : 0,
          totalMassU: Number.isFinite(raw.totalMassU) ? Math.max(0, Number(raw.totalMassU)) : 0,
          completedVertices: Number.isFinite(raw.completedVertices)
            ? Math.max(0, Number(raw.completedVertices))
            : 0,
          unlockedParticles: Array.isArray(raw.unlockedParticles)
            ? (raw.unlockedParticles as ParticleId[])
            : [...DEFAULT_SAVE.unlockedParticles],
        };
        this.unlockedSet = new Set(this.saveData.unlockedParticles);
      }
    } catch {
      this.saveData = structuredClone(DEFAULT_SAVE);
    }
  }

  private buildSaveSnapshot(): SaveData {
    return {
      schemaVersion: 1,
      highestStage: this.saveData.highestStage,
      totalScore: Math.max(this.saveData.totalScore, this.score),
      totalMassU: Math.max(this.saveData.totalMassU, this.massU),
      unlockedParticles: Array.from(this.unlockedSet),
      completedVertices: this.saveData.completedVertices,
    };
  }

  private persistCheckpoint(): void {
    void saveState('qvg_save_v1', this.buildSaveSnapshot());
  }

  public startGame(): void {
    this.sound.unlockAndStartBgm();
    this.sound.playClick();
    this.screen = 'playing';
    this.overlays.setTitleVisible(false);
    this.loadStage(1, true);
  }

  public loadStage(stageId: number, showIntroWizard: boolean): void {
    const stage = getStageById(stageId);
    this.currentStage = stage;
    this.stageProgress = 0;
    this.recipeIndex = 0;
    this.conservationPause = false;
    this.overlays.showConservationPause(null);
    this.screen = 'playing';

    for (const pid of stage.unlocks) {
      this.unlockedSet.add(pid);
    }

    this.setupRecipe(stage.recipes[0]);
    this.tiles = [];
    this.seedInitialConveyor();
    this.handleResize();

    if (showIntroWizard && stage.introWizard.length > 0) {
      this.paused = true;
      this.overlays.showWizard(stage.introWizard, false);
    } else {
      this.paused = false;
    }

    this.updateTutorialStrip();
    this.syncHud();
  }

  private get activeRecipe(): VertexRecipe {
    return this.currentStage.recipes[this.recipeIndex % this.currentStage.recipes.length];
  }

  private setupRecipe(recipe: VertexRecipe): void {
    this.slots = recipe.slots.map((def) => ({
      def,
      tile: null,
      highlight: 0,
      errorFlash: 0,
    }));
    this.lastCheck = evaluateVertex(recipe, this.slots);
  }

  private seedInitialConveyor(): void {
    // Pre-populate 3 evenly spaced particles so the conveyor immediately looks alive
    const initialProgress = [0.12, 0.36, 0.6];
    for (const p of initialProgress) {
      this.spawnConveyorTile(p);
    }
    this.spawnTimer = 0.6;
  }

  private spawnConveyorTile(startProgress = 0.02): void {
    const recipe = this.activeRecipe;
    const pool = this.currentStage.spawnPool;

    // Smart fairness: ensure particles currently needed by empty slots appear reliably
    let chosenId: ParticleId | null = null;
    const missingIds = this.computeMissingNeededParticles(recipe);
    if (missingIds.length > 0 && Math.random() < 0.68) {
      chosenId = missingIds[Math.floor(Math.random() * missingIds.length)];
    }

    if (!chosenId) {
      const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
      let roll = Math.random() * totalWeight;
      chosenId = pool[0].particleId;
      for (const item of pool) {
        roll -= item.weight;
        if (roll <= 0) {
          chosenId = item.particleId;
          break;
        }
      }
    }

    const def = PARTICLES[chosenId];
    let colorCharge: ColorCharge = 'none';
    if (def.hasColor) {
      if (chosenId === 't_bar') {
        colorCharge = 'antired';
      } else if (recipe.requireColorNeutral === 'rgb') {
        // Favor colors not yet placed in quark slots so players aren't starved for a color
        const usedColors = new Set(
          this.slots
            .filter((s) => s.tile && PARTICLES[s.tile.particleId].hasColor)
            .map((s) => s.tile!.colorCharge),
        );
        const rgb: ColorCharge[] = ['red', 'green', 'blue'];
        const missingColors = rgb.filter((c) => !usedColors.has(c));
        if (missingColors.length > 0 && Math.random() < 0.78) {
          colorCharge = missingColors[Math.floor(Math.random() * missingColors.length)];
        } else {
          colorCharge = rgb[Math.floor(Math.random() * rgb.length)];
        }
      } else {
        colorCharge = 'red';
      }
    }

    this.tiles.push({
      uid: this.nextTileUid++,
      particleId: chosenId,
      colorCharge,
      progress: startProgress,
      x: 0,
      y: 0,
      scale: 1,
      pulse: 0,
      dragging: false,
    });
  }

  private computeMissingNeededParticles(recipe: VertexRecipe): ParticleId[] {
    const needed: ParticleId[] = [...recipe.requiredMatterIds, recipe.requiredBoson];
    const placed: ParticleId[] = this.slots
      .filter((s) => s.tile !== null)
      .map((s) => s.tile!.particleId);

    const remaining: ParticleId[] = [];
    const placedCopy = [...placed];
    for (const id of needed) {
      const idx = placedCopy.indexOf(id);
      if (idx >= 0) {
        placedCopy.splice(idx, 1);
      } else {
        remaining.push(id);
      }
    }
    return remaining;
  }

  private handleResize(): void {
    this.renderer.resize(window.innerWidth, window.innerHeight, this.slots.length);
  }

  private loop(now: number): void {
    const dt = Math.min(0.05, Math.max(0, (now - this.lastRafTime) / 1000));
    this.lastRafTime = now;

    this.pollGamepad();
    this.sim(dt);
    this.renderFrame();

    requestAnimationFrame((t) => this.loop(t));
  }

  public sim(dt: number): void {
    if (dt <= 0) return;
    this.time += dt;

    // Decay visual effects even while paused
    this.gridFlash = Math.max(0, this.gridFlash - dt * 1.85);
    for (const slot of this.slots) {
      slot.highlight = Math.max(0, slot.highlight - dt * 2.5);
      if (!this.conservationPause) {
        slot.errorFlash = Math.max(0, slot.errorFlash - dt * 3);
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      this.bursts[i].age += dt;
      if (this.bursts[i].age >= this.bursts[i].maxAge) this.bursts.splice(i, 1);
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.96;
      s.vy *= 0.96;
      if (s.age >= s.maxAge) this.sparks.splice(i, 1);
    }

    const modalOpen =
      this.overlays.isWizardOpen() ||
      this.overlays.isGlossaryOpen() ||
      this.overlays.isLogOpen();

    const conveyorRunning =
      this.screen === 'title' ||
      (this.screen === 'playing' && !this.paused && !this.conservationPause && !modalOpen);

    this.sound.setConveyorHum(conveyorRunning && this.screen === 'playing');

    if (!conveyorRunning) return;

    const speed = this.screen === 'title' ? 0.055 : this.currentStage.conveyorSpeed;
    this.conveyorOffset += dt * speed * 4.5;

    // Move tiles along conveyor
    for (let i = this.tiles.length - 1; i >= 0; i--) {
      const tile = this.tiles[i];
      if (tile.dragging) continue;
      const prevP = tile.progress;
      tile.progress += speed * dt;

      // Auto-diverter gate check at 0.76
      if (
        this.screen === 'playing' &&
        this.gateDivert &&
        prevP < 0.76 &&
        tile.progress >= 0.76
      ) {
        if (this.routeTileToSlot(tile.uid)) {
          continue;
        }
      }

      if (tile.progress >= 1.03) {
        this.tiles.splice(i, 1);
      }
    }

    // Spawn new tiles
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.tiles.length < 7) {
      const leftmost = this.tiles.reduce((min, t) => Math.min(min, t.progress), 1);
      if (leftmost > 0.14) {
        this.spawnConveyorTile(0.01);
        this.spawnTimer = this.currentStage.spawnInterval;
      }
    }
  }

  private renderFrame(): void {
    this.renderer.render({
      time: this.time,
      conveyorOffset: this.conveyorOffset,
      paused: this.paused,
      conservationPause: this.conservationPause,
      gateDivert: this.gateDivert,
      recipe: this.activeRecipe,
      tiles: this.tiles,
      slots: this.slots,
      check: this.lastCheck,
      gridFlash: this.gridFlash,
      gridFlashColor: this.gridFlashColor,
      dragTile: this.dragState
        ? {
            tile: this.dragState.tile,
            x: this.dragState.x,
            y: this.dragState.y,
            hoverSlotIdx: this.dragState.hoverSlotIdx,
          }
        : null,
      bursts: this.bursts,
      sparks: this.sparks,
      showHints: this.currentStage.id <= 2 || this.stageProgress === 0,
      isCoarsePointer: this.isCoarsePointer,
    });
  }

  public routeTileToSlot(tileUid: number, preferredSlotIdx?: number): boolean {
    if (this.screen !== 'playing' || this.conservationPause) return false;
    const tileIdx = this.tiles.findIndex((t) => t.uid === tileUid);
    if (tileIdx < 0) return false;
    const tile = this.tiles[tileIdx];
    const def = PARTICLES[tile.particleId];

    let targetIdx = -1;
    if (preferredSlotIdx !== undefined && preferredSlotIdx >= 0 && preferredSlotIdx < this.slots.length) {
      targetIdx = preferredSlotIdx;
    } else {
      // Smart auto-slot routing: match boson slot for bosons, matter slots for matter
      if (def.family === 'boson' || def.family === 'higgs') {
        targetIdx = this.slots.findIndex((s) => s.def.role === 'boson' && !s.tile);
      }
      if (targetIdx < 0) {
        targetIdx = this.slots.findIndex((s) => s.def.role !== 'boson' && !s.tile);
      }
      if (targetIdx < 0) {
        targetIdx = this.slots.findIndex((s) => !s.tile);
      }
    }

    if (targetIdx < 0) return false;

    this.slots[targetIdx].tile = {
      particleId: tile.particleId,
      colorCharge: tile.colorCharge,
    };
    this.slots[targetIdx].highlight = 1;
    this.slots[targetIdx].errorFlash = 0;

    // Remove from conveyor
    this.tiles.splice(tileIdx, 1);
    this.sound.playPlace();

    if (navigator.vibrate) {
      try {
        navigator.vibrate(10);
      } catch {
        // ignore
      }
    }

    this.evaluateCurrentVertex();
    this.updateTutorialStrip();
    this.syncHud();
    return true;
  }

  private evaluateCurrentVertex(): void {
    const recipe = this.activeRecipe;
    const check = evaluateVertex(recipe, this.slots);
    this.lastCheck = check;

    const allFilled = this.slots.every((s) => s.tile !== null);
    if (!allFilled) {
      this.conservationPause = false;
      this.overlays.showConservationPause(null);
      return;
    }

    if (check.valid) {
      this.onVertexSuccess(recipe);
    } else if (check.violation) {
      // Safe Learning Pause — no score lost!
      this.conservationPause = true;
      this.sound.playPauseAlert();
      for (const badIdx of check.violation.badSlotIndices) {
        if (this.slots[badIdx]) this.slots[badIdx].errorFlash = 1;
      }
      this.overlays.showConservationPause(check.violation);
      this.syncHud();
    }
  }

  private onVertexSuccess(recipe: VertexRecipe): void {
    this.sound.playChime();
    this.gridFlash = 1.0;
    this.gridFlashColor = '#38bdf8';

    this.score += recipe.scoreReward;
    this.massU += recipe.massGainU;
    this.stageProgress += 1;
    this.saveData.completedVertices += 1;

    // Record in real-world Curator Log
    this.curatorLog.unshift({
      id: this.nextLogId++,
      stageId: this.currentStage.id,
      resultSymbol: recipe.resultSymbol,
      resultName: recipe.resultName,
      detectorNote: recipe.detectorNote,
      massGainU: recipe.massGainU,
    });

    // Spawn celebratory sparks & floating score/result burst
    const cx = this.renderer.layout.chamberX + this.renderer.layout.chamberW * 0.5;
    const cy = this.renderer.layout.chamberY + this.renderer.layout.chamberH * 0.45;
    this.bursts.push({
      x: cx,
      y: cy,
      text: `${recipe.resultSymbol} ${recipe.resultName}  +${recipe.scoreReward}`,
      color: '#34d399',
      age: 0,
      maxAge: 1.5,
    });
    const sparkColors = ['#38bdf8', '#facc15', '#34d399', '#fb7185', '#c084fc'];
    for (let i = 0; i < 24; i++) {
      const ang = (Math.PI * 2 * i) / 24 + Math.random() * 0.2;
      const spd = 70 + Math.random() * 140;
      this.sparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 2.5 + Math.random() * 2.5,
        color: sparkColors[i % sparkColors.length],
        age: 0,
        maxAge: 0.65 + Math.random() * 0.35,
      });
    }

    if (navigator.vibrate) {
      try {
        navigator.vibrate([15, 30, 15]);
      } catch {
        // ignore
      }
    }

    // Check stage completion
    if (this.stageProgress >= this.currentStage.targetCompletions) {
      this.sound.playStageClear();
      this.screen = 'stage_clear';
      if (this.currentStage.id < STAGES.length) {
        this.saveData.highestStage = Math.max(this.saveData.highestStage, this.currentStage.id + 1);
        // Unlock next stage's particles immediately for preview
        const nextStage = getStageById(this.currentStage.id + 1);
        for (const pid of nextStage.unlocks) this.unlockedSet.add(pid);
      }
      this.persistCheckpoint();
      this.clearSlots();
      this.overlays.showWizard([this.currentStage.clearWizard], true);
    } else {
      this.recipeIndex += 1;
      this.setupRecipe(this.activeRecipe);
      this.handleResize();
      this.persistCheckpoint();
    }

    this.updateTutorialStrip();
    this.syncHud();
  }

  public clearMismatchedSlots(): void {
    const bad = this.lastCheck.violation?.badSlotIndices ?? [];
    if (bad.length > 0) {
      // Clear only the first mismatched slot or all bad slots if charge/composition
      for (const idx of bad) {
        if (this.slots[idx]) {
          this.slots[idx].tile = null;
          this.slots[idx].errorFlash = 0;
        }
      }
    } else {
      this.clearSlots();
    }
    this.conservationPause = false;
    this.overlays.showConservationPause(null);
    this.lastCheck = evaluateVertex(this.activeRecipe, this.slots);
    this.sound.playEject();
    this.syncHud();
  }

  public clearSlots(): void {
    for (const s of this.slots) {
      s.tile = null;
      s.errorFlash = 0;
    }
    this.conservationPause = false;
    this.overlays.showConservationPause(null);
    this.lastCheck = evaluateVertex(this.activeRecipe, this.slots);
    this.syncHud();
  }

  private updateTutorialStrip(): void {
    if (this.screen !== 'playing' || this.overlays.isWizardOpen()) {
      this.overlays.setTutorialTip(null);
      return;
    }
    const verb = this.isCoarsePointer ? 'Tap or drag' : 'Click, drag, or press 1–4';
    if (this.currentStage.isTutorial && this.stageProgress === 0) {
      const filledQuarks = this.slots.filter((s) => s.def.role === 'quark' && s.tile).length;
      const hasBoson = this.slots.some((s) => s.def.role === 'boson' && s.tile);
      if (filledQuarks < 3) {
        this.overlays.setTutorialTip(
          `Tutorial: ${verb} 2 Up (u) + 1 Down (d) quarks with Red, Green & Blue dots into the Proton slots.`,
        );
      } else if (!hasBoson) {
        this.overlays.setTutorialTip(
          'Great! Now route a violet Gluon (g) into the Force Carrier slot to bind your Proton!',
        );
      } else {
        this.overlays.setTutorialTip(null);
      }
    } else if (this.currentStage.id === 4) {
      this.overlays.setTutorialTip(
        'Beta Decay Tip: Route W⁻ into Weak Mediator, then p⁺, e⁻ (L:+1), and ν̄ₑ (L:-1) so Charge=0 and Lepton#=0!',
      );
    } else {
      this.overlays.setTutorialTip(
        `${verb} particles from the conveyor into the Feynman Vertex slots. Tap a filled slot to remove it.`,
      );
    }
  }

  private syncHud(): void {
    this.overlays.updateHud({
      stage: this.currentStage,
      progress: this.stageProgress,
      massU: this.massU,
      score: this.score,
      paused: this.paused || this.conservationPause,
      muted: this.sound.isMuted(),
      hasFilledSlots: this.slots.some((s) => s.tile !== null),
    });
  }

  private bindInputs(canvas: HTMLCanvasElement): void {
    canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing') return;
      if (this.overlays.isWizardOpen() || this.overlays.isGlossaryOpen() || this.overlays.isLogOpen()) {
        return;
      }
      this.sound.unlockAndStartBgm();
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      // 1. Check Diverter Gate Switch click/tap
      const { gateX, gateY, gateRadius } = this.renderer.layout;
      if (Math.hypot(px - gateX, py - gateY) <= gateRadius + 10) {
        this.gateDivert = !this.gateDivert;
        this.sound.playSwitch();
        return;
      }

      // 2. Check clicking a filled Vertex Slot to eject it (works even during conservationPause!)
      const slotPositions = this.renderer.layout.slotPositions;
      for (let i = 0; i < this.slots.length; i++) {
        const sp = slotPositions[i];
        if (!sp) continue;
        if (Math.abs(px - sp.x) <= sp.size * 0.56 && Math.abs(py - sp.y) <= sp.size * 0.56) {
          if (this.slots[i].tile) {
            this.slots[i].tile = null;
            this.slots[i].errorFlash = 0;
            this.conservationPause = false;
            this.overlays.showConservationPause(null);
            this.lastCheck = evaluateVertex(this.activeRecipe, this.slots);
            this.sound.playEject();
            this.updateTutorialStrip();
            this.syncHud();
            return;
          }
        }
      }

      if (this.conservationPause) return;

      // 3. Check picking up / clicking a Conveyor Tile
      const hitHalf = this.renderer.layout.tileSize * 0.58;
      for (let i = this.tiles.length - 1; i >= 0; i--) {
        const t = this.tiles[i];
        if (Math.abs(px - t.x) <= hitHalf && Math.abs(py - t.y) <= hitHalf) {
          t.dragging = true;
          this.dragState = {
            tile: t,
            startX: px,
            startY: py,
            x: px,
            y: py,
            moved: false,
            hoverSlotIdx: -1,
          };
          canvas.setPointerCapture?.(e.pointerId);
          return;
        }
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!this.dragState) return;
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      this.dragState.x = px;
      this.dragState.y = py;
      if (Math.hypot(px - this.dragState.startX, py - this.dragState.startY) > 10) {
        this.dragState.moved = true;
      }
      this.dragState.hoverSlotIdx = this.findNearestSlot(px, py);
    });

    const endDrag = () => {
      if (!this.dragState) return;
      const { tile, moved, hoverSlotIdx } = this.dragState;
      tile.dragging = false;
      this.dragState = null;

      if (!moved) {
        // Crisp single click/tap routes tile straight into the best open vertex slot!
        this.routeTileToSlot(tile.uid);
      } else if (hoverSlotIdx >= 0) {
        this.routeTileToSlot(tile.uid, hoverSlotIdx);
      }
    };

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    // Keyboard shortcuts: 1-4 route nearest tile to slot, Space pauses/resumes, G toggles gate, T glossary, L log, M mute
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        this.startGame();
        return;
      }
      if (this.screen !== 'playing') return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (this.overlays.isWizardOpen()) {
          (document.getElementById('wizard-next-btn') as HTMLButtonElement)?.click();
          return;
        }
        if (this.conservationPause) {
          this.clearMismatchedSlots();
        } else {
          this.paused = !this.paused;
          this.sound.playClick();
          this.syncHud();
        }
      } else if (e.key === 'g' || e.key === 'G') {
        this.gateDivert = !this.gateDivert;
        this.sound.playSwitch();
      } else if (e.key === 't' || e.key === 'T') {
        if (this.overlays.isGlossaryOpen()) this.overlays.closeGlossary();
        else this.overlays.openGlossary(this.unlockedSet);
      } else if (e.key === 'l' || e.key === 'L') {
        if (this.overlays.isLogOpen()) this.overlays.closeLog();
        else this.overlays.openLog(this.curatorLog, this.currentStage.id, this.saveData.highestStage);
      } else if (e.key === 'm' || e.key === 'M') {
        this.sound.toggleMute();
        this.syncHud();
      } else if (e.key >= '1' && e.key <= '4') {
        const slotIdx = Number(e.key) - 1;
        if (slotIdx < this.slots.length && this.tiles.length > 0 && !this.conservationPause) {
          // Pick the rightmost (leading) tile on the conveyor
          const lead = [...this.tiles].sort((a, b) => b.progress - a.progress)[0];
          if (lead) this.routeTileToSlot(lead.uid, slotIdx);
        }
      }
    });
  }

  private findNearestSlot(px: number, py: number): number {
    const slotPositions = this.renderer.layout.slotPositions;
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < slotPositions.length; i++) {
      const sp = slotPositions[i];
      const d = Math.hypot(px - sp.x, py - sp.y);
      if (d < sp.size * 0.95 && d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    return best;
  }

  private pollGamepad(): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;
    const pressed = pad.buttons.map((b) => b.pressed);
    const justPressed = (idx: number) => pressed[idx] && !this.gamepadPrevButtons[idx];

    if (this.screen === 'title' && (justPressed(0) || justPressed(9))) {
      this.startGame();
    } else if (this.screen === 'playing') {
      if (justPressed(0) && this.tiles.length > 0) {
        const lead = [...this.tiles].sort((a, b) => b.progress - a.progress)[0];
        if (lead) this.routeTileToSlot(lead.uid);
      }
      if (justPressed(1)) {
        this.clearMismatchedSlots();
      }
      if (justPressed(2)) {
        this.gateDivert = !this.gateDivert;
        this.sound.playSwitch();
      }
      if (justPressed(9)) {
        this.paused = !this.paused;
        this.syncHud();
      }
    }
    this.gamepadPrevButtons = pressed;
  }

  private exposeWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return {
          screen: self.screen,
          score: self.score,
          lives: 3,
          stage: self.currentStage.id,
          stageProgress: self.stageProgress,
          stageTarget: self.currentStage.targetCompletions,
          massU: self.massU,
          paused: self.paused,
          conservationPause: self.conservationPause,
          gateDivert: self.gateDivert,
          wizardOpen: self.overlays.isWizardOpen(),
          glossaryOpen: self.overlays.isGlossaryOpen(),
          logOpen: self.overlays.isLogOpen(),
          activeRecipe: self.activeRecipe.id,
          conveyorCount: self.tiles.length,
          filledSlots: self.slots.filter((s) => s.tile !== null).length,
          player: {
            x: self.renderer.layout.gateX,
            y: self.renderer.layout.gateY,
          },
        };
      },
      sim(seconds: number) {
        const step = 1 / 60;
        let rem = Math.max(0, seconds);
        while (rem > 0) {
          const dt = Math.min(step, rem);
          self.sim(dt);
          rem -= dt;
        }
        self.renderFrame();
      },
      pause() {
        self.paused = true;
        self.syncHud();
      },
      resume() {
        self.paused = false;
        self.syncHud();
      },
      startGame() {
        self.startGame();
      },
      selectStage(stageId: number) {
        self.loadStage(stageId, false);
      },
      routeTileToSlot(tileUid: number, slotIndex?: number) {
        return self.routeTileToSlot(tileUid, slotIndex);
      },
      clearSlots() {
        self.clearSlots();
      },
    };
  }
}

const game = new QuantumVertexGame();
void game.init();
