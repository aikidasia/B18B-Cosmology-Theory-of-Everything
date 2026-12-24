import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { CONCEPT_CARDS, MISSIONS } from './content';
import { clampAngle, evaluateMission } from './physics';
import { LabRenderer } from './renderer';
import { JetSimulation } from './simulation';
import type { ConceptId, PlasmaBlob, RelativisticMetrics, SaveData, ScreenState, ToolId } from './types';
import { LabUI } from './ui';

const SAVE_KEY = 'superluminal_jet_lab_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  completedMissions: [],
  unlockedTools: [],
  seenConcepts: [],
  tutorialDone: false,
  score: 0,
  bestApparent: 0,
};

function hydrateSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_SAVE,
      completedMissions: [],
      unlockedTools: [],
      seenConcepts: [],
    };
  }
  const obj = raw as Partial<SaveData>;
  const validTools = new Set<ToolId>(['skyPlane', 'wavefrontRuler', 'beamingMeter']);
  const validConcepts = new Set<ConceptId>(['superluminal', 'compression', 'beaming', 'peakAngle']);

  return {
    schemaVersion: 1,
    completedMissions: Array.isArray(obj.completedMissions)
      ? obj.completedMissions.filter((n): n is number => Number.isFinite(n))
      : [],
    unlockedTools: Array.isArray(obj.unlockedTools)
      ? obj.unlockedTools.filter((t): t is ToolId => validTools.has(t as ToolId))
      : [],
    seenConcepts: Array.isArray(obj.seenConcepts)
      ? obj.seenConcepts.filter((c): c is ConceptId => validConcepts.has(c as ConceptId))
      : [],
    tutorialDone: Boolean(obj.tutorialDone),
    score: Number.isFinite(obj.score) ? Number(obj.score) : 0,
    bestApparent: Number.isFinite(obj.bestApparent) ? Number(obj.bestApparent) : 0,
  };
}

class SuperluminalJetLabApp {
  private canvas: HTMLCanvasElement;
  private renderer: LabRenderer;
  private sim: JetSimulation;
  private ui: LabUI;
  private audio = createAudio({
    bgmVolume: 0.34,
    sfxVolume: 0.72,
    muteStorageKey: 'superluminal_jet_lab_mute',
    defaultSfxMinGapMs: 55,
  });

  private screen: ScreenState = 'title';
  private save: SaveData = hydrateSave(null);
  private unlockedTools = new Set<ToolId>();
  private activeTools = new Set<ToolId>();
  private seenConcepts = new Set<ConceptId>();

  private tutorialStep = 0;
  private missionIndex = 0;
  private isSlowMo = false;
  private isDraggingJet = false;
  private audioLoaded = false;
  private bgmStarted = false;
  private lastAngleTickDeg = 60;
  private lastRafTime = 0;
  private rafId = 0;

  constructor() {
    const canvas = document.getElementById('lab-canvas') as HTMLCanvasElement | null;
    if (!canvas) throw new Error('Missing #lab-canvas');
    this.canvas = canvas;

    this.renderer = new LabRenderer(canvas);
    this.sim = new JetSimulation({
      onWavefrontArrive: () => {
        this.playSfxSafe('ping', 0.45);
        if (this.screen === 'playing' && !this.save.tutorialDone && this.tutorialStep === 1) {
          this.tutorialStep = 2;
          this.ui.showTutorialStep(2);
          this.maybeTriggerConcept('superluminal');
        }
      },
      onBlobEvaluated: (blob, metrics) => {
        this.handleBlobEvaluated(blob, metrics);
      },
    });

    this.ui = new LabUI({
      onStartLab: () => this.startLab(),
      onAngleInput: (deg) => this.handleAngleChange(deg),
      onBetaSelect: (beta) => this.handleBetaChange(beta),
      onLaunch: () => this.launchBlob(),
      onToggleSlowMo: () => this.toggleSlowMo(),
      onToggleTool: (tool) => this.toggleTool(tool),
      onToggleMute: () => this.toggleMute(),
      onTutorialAction: () => this.finishTutorial(),
      onOpenGlossary: () => {
        this.playSfxSafe('click', 0.5);
        this.ui.showGlossary();
      },
      onCloseGlossary: () => {
        this.playSfxSafe('click', 0.4);
        this.ui.hideGlossary();
      },
      onCloseConcept: () => {
        this.playSfxSafe('click', 0.5);
        this.ui.hideConcept();
      },
    });

    this.bindInputEvents();
    this.exposeWindowHandle();
  }

  public async init(): Promise<void> {
    // Load fonts if available before first canvas text draw
    try {
      await document.fonts.ready;
    } catch {
      // ignore font loading fallback
    }

    // Load saved progression
    try {
      const raw = await loadState<SaveData | null>(SAVE_KEY, null);
      this.save = hydrateSave(raw);
    } catch {
      this.save = hydrateSave(null);
    }

    this.unlockedTools = new Set(this.save.unlockedTools);
    this.activeTools = new Set(this.save.unlockedTools);
    this.seenConcepts = new Set(this.save.seenConcepts);
    this.missionIndex = this.computeNextMissionIndex();

    registerAutoSave(() => ({ [SAVE_KEY]: this.buildSaveSnapshot() }), {
      intervalMs: 12000,
    });

    this.renderer.resize();
    window.addEventListener('resize', () => this.renderer.resize());

    // Preload audio buffers
    this.audio
      .load({
        bgm: 'assets/audio/ambient_space_lab.mp3',
        launch: 'assets/audio/launch.wav',
        ping: 'assets/audio/wavefront_ping.wav',
        tick: 'assets/audio/angle_tick.wav',
        milestone: 'assets/audio/milestone.wav',
        hint: 'assets/audio/hint.wav',
        click: 'assets/audio/ui_click.wav',
      })
      .then(() => {
        this.audioLoaded = true;
        if (this.screen === 'playing' && !this.bgmStarted) {
          this.startBgmIfReady();
        }
      })
      .catch(() => {
        // Audio optional if blocked
      });

    this.ui.updateMute(this.audio.isMuted());
    this.ui.updateScore(this.save.score);
    this.ui.updateTools(this.unlockedTools, this.activeTools);
    this.ui.showTitle(this.save.completedMissions.length > 0 || this.save.tutorialDone);

    // Seed an initial demo blob for the live title backdrop
    this.sim.setAngle(22);
    this.sim.launchBlob(true);

    this.lastRafTime = performance.now();
    this.loop(this.lastRafTime);
  }

  private buildSaveSnapshot(): SaveData {
    return {
      schemaVersion: 1,
      completedMissions: [...this.save.completedMissions],
      unlockedTools: [...this.unlockedTools],
      seenConcepts: [...this.seenConcepts],
      tutorialDone: this.save.tutorialDone,
      score: this.save.score,
      bestApparent: this.save.bestApparent,
    };
  }

  private persistSave(): void {
    saveState(SAVE_KEY, this.buildSaveSnapshot()).catch(() => {});
  }

  private computeNextMissionIndex(): number {
    for (let i = 0; i < MISSIONS.length; i++) {
      if (!this.save.completedMissions.includes(MISSIONS[i].id)) {
        return i;
      }
    }
    return MISSIONS.length;
  }

  private unlockAndStartAudio(): void {
    this.audio.unlock();
    this.startBgmIfReady();
  }

  private startBgmIfReady(): void {
    if (this.bgmStarted || !this.audioLoaded) return;
    this.bgmStarted = true;
    this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
  }

  private playSfxSafe(key: string, volume = 0.7): void {
    if (!this.audioLoaded) return;
    this.audio.playSfx(key, { volume });
  }

  public startLab(): void {
    this.unlockAndStartAudio();
    this.playSfxSafe('click', 0.65);

    this.screen = 'playing';
    this.sim.clearActiveRun();
    this.sim.setBeta(0.98);
    this.sim.setAngle(this.save.tutorialDone ? 60 : 65);
    this.lastAngleTickDeg = this.sim.thetaDeg;

    this.ui.showGameplay();
    this.renderer.resize();
    this.ui.updateTelemetry(this.sim.getMetrics());
    this.ui.updateTools(this.unlockedTools, this.activeTools);
    this.ui.updateScore(this.save.score);

    if (!this.save.tutorialDone) {
      this.tutorialStep = 0;
      this.ui.showTutorialStep(0);
    } else {
      this.ui.showMission(this.missionIndex, this.save.completedMissions.length);
    }
  }

  public handleAngleChange(deg: number): void {
    const clamped = clampAngle(deg);
    this.sim.setAngle(clamped);
    const metrics = this.sim.getMetrics();
    this.ui.updateTelemetry(metrics);

    if (Math.abs(clamped - this.lastAngleTickDeg) >= 3.5) {
      this.lastAngleTickDeg = clamped;
      this.playSfxSafe('tick', 0.32);
    }

    // Tutorial step 0 completion: tilt jet below 45 degrees
    if (this.screen === 'playing' && !this.save.tutorialDone && this.tutorialStep === 0 && clamped <= 45) {
      this.tutorialStep = 1;
      this.ui.showTutorialStep(1);
    }
  }

  public handleBetaChange(beta: number): void {
    this.unlockAndStartAudio();
    this.playSfxSafe('click', 0.55);
    this.sim.setBeta(beta);
    this.ui.updateTelemetry(this.sim.getMetrics());
  }

  public launchBlob(): void {
    if (this.screen !== 'playing') return;
    this.unlockAndStartAudio();
    this.playSfxSafe('launch', 0.72);
    this.sim.launchBlob(false);

    const metrics = this.sim.getMetrics();
    if (metrics.betaApparent > this.save.bestApparent) {
      this.save.bestApparent = Math.round(metrics.betaApparent * 100) / 100;
    }

    // Trigger beaming concept if aiming very shallow
    if (metrics.thetaDeg <= 22 && this.save.tutorialDone) {
      this.maybeTriggerConcept('beaming');
    }
  }

  private handleBlobEvaluated(_blob: PlasmaBlob, metrics: RelativisticMetrics): void {
    if (this.screen !== 'playing') return;

    // Trigger educational concepts on first encounter
    if (metrics.isSuperluminal) {
      this.maybeTriggerConcept('superluminal');
    }
    if (metrics.compression >= 3.0 && this.save.tutorialDone) {
      this.maybeTriggerConcept('compression');
    }

    if (!this.save.tutorialDone) {
      return;
    }

    if (this.missionIndex >= MISSIONS.length) {
      return;
    }

    const mission = MISSIONS[this.missionIndex];
    const check = evaluateMission(mission, metrics);
    if (check.passed) {
      this.completeMission(mission.id, check.hint);
    } else {
      this.playSfxSafe('hint', 0.5);
      this.ui.showMissionFeedback(check.hint, false);
    }
  }

  private completeMission(missionId: number, successMsg: string): void {
    const mission = MISSIONS.find((m) => m.id === missionId);
    if (!mission) return;

    if (!this.save.completedMissions.includes(missionId)) {
      this.save.completedMissions.push(missionId);
      this.save.score += mission.rewardPoints;
    }

    if (mission.unlockTool && !this.unlockedTools.has(mission.unlockTool)) {
      this.unlockedTools.add(mission.unlockTool);
      this.activeTools.add(mission.unlockTool);
    }

    this.playSfxSafe('milestone', 0.78);
    this.ui.updateScore(this.save.score);
    this.ui.updateTools(this.unlockedTools, this.activeTools);
    this.ui.showMissionFeedback(successMsg, true);
    this.ui.showToast(`${mission.code} COMPLETE (+${mission.rewardPoints} PTS)`, `Unlocked: ${mission.unlockLabel}`);

    this.missionIndex = this.computeNextMissionIndex();
    this.persistSave();

    // Advance banner to next mission after a brief moment to read the success note
    window.setTimeout(() => {
      if (this.screen === 'playing' && this.save.tutorialDone) {
        this.ui.showMission(this.missionIndex, this.save.completedMissions.length);
        if (this.missionIndex === 3) {
          this.maybeTriggerConcept('peakAngle');
        }
      }
    }, 2400);
  }

  private finishTutorial(): void {
    this.unlockAndStartAudio();
    this.playSfxSafe('milestone', 0.65);
    this.save.tutorialDone = true;
    this.tutorialStep = 3;
    this.ui.showMission(this.missionIndex, this.save.completedMissions.length);
    this.ui.showToast('TUTORIAL COMPLETE', 'Research Mission 01 Ready!');
    this.persistSave();
  }

  private maybeTriggerConcept(id: ConceptId): void {
    if (this.seenConcepts.has(id) || this.ui.isConceptOpen()) return;
    const card = CONCEPT_CARDS[id];
    if (!card) return;
    this.seenConcepts.add(id);
    this.ui.showConcept(card);
    this.persistSave();
  }

  private toggleSlowMo(): void {
    this.playSfxSafe('click', 0.5);
    this.isSlowMo = !this.isSlowMo;
    this.sim.timeScale = this.isSlowMo ? 0.3 : 0.72;
    this.ui.updateSlowMo(this.isSlowMo);
  }

  private toggleTool(tool: ToolId): void {
    if (!this.unlockedTools.has(tool)) {
      this.playSfxSafe('hint', 0.4);
      this.ui.showToast('TOOL LOCKED', 'Complete Research Missions to unlock this observatory tool.');
      return;
    }
    this.playSfxSafe('click', 0.55);
    if (this.activeTools.has(tool)) {
      this.activeTools.delete(tool);
    } else {
      this.activeTools.add(tool);
    }
    this.ui.updateTools(this.unlockedTools, this.activeTools);
  }

  private toggleMute(): void {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    this.ui.updateMute(muted);
  }

  private bindInputEvents(): void {
    const updateAngleFromPointer = (clientX: number, clientY: number) => {
      const rect = this.canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const world = this.renderer.screenToWorld(px, py);
      const rad = Math.atan2(world.y, Math.max(0.001, world.x));
      const deg = (rad * 180) / Math.PI;
      this.handleAngleChange(Math.round(deg * 2) / 2);
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing') return;
      this.unlockAndStartAudio();
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const t = this.renderer.transform;

      // Allow dragging from anywhere in the left/center jet quadrant for effortless touch control
      const distToHandle = Math.hypot(px - t.handlePxX, py - t.handlePxY);
      const distToOrigin = Math.hypot(px - t.originX, py - t.originY);
      if (distToHandle < 64 || (distToOrigin > 24 && distToOrigin < t.scale * 3.2 && px > t.originX - 20)) {
        this.isDraggingJet = true;
        this.canvas.classList.add('dragging');
        this.canvas.setPointerCapture(e.pointerId);
        updateAngleFromPointer(e.clientX, e.clientY);
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isDraggingJet) return;
      updateAngleFromPointer(e.clientX, e.clientY);
    });

    const endDrag = (e: PointerEvent) => {
      if (!this.isDraggingJet) return;
      this.isDraggingJet = false;
      this.canvas.classList.remove('dragging');
      try {
        this.canvas.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title') {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          this.startLab();
        }
        return;
      }
      if (this.screen !== 'playing') return;

      if (e.code === 'Space' || e.code === 'Enter') {
        if (this.ui.isConceptOpen()) {
          e.preventDefault();
          this.ui.hideConcept();
          return;
        }
        if (document.activeElement?.tagName !== 'BUTTON') {
          e.preventDefault();
          this.launchBlob();
        }
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        this.handleAngleChange(this.sim.thetaDeg + 1.5);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        this.handleAngleChange(this.sim.thetaDeg - 1.5);
      } else if (e.code === 'KeyM') {
        this.toggleMute();
      } else if (e.code === 'KeyG') {
        this.ui.showGlossary();
      } else if (e.code === 'Escape') {
        this.ui.hideGlossary();
        this.ui.hideConcept();
      }
    });
  }

  private loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0, (now - this.lastRafTime) / 1000));
    this.lastRafTime = now;

    this.sim.step(dt, this.screen === 'title');
    this.renderer.render(
      this.sim,
      this.activeTools,
      this.isDraggingJet,
      this.screen === 'playing' && !this.save.tutorialDone && this.tutorialStep === 0
    );

    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private exposeWindowHandle(): void {
    const app = this;
    window.game = {
      get state() {
        const m = app.sim.getMetrics();
        return {
          screen: app.screen,
          score: app.save.score,
          lives: 3,
          thetaDeg: Number(m.thetaDeg.toFixed(2)),
          beta: m.beta,
          apparentSpeed: Number(m.betaApparent.toFixed(3)),
          compression: Number(m.compression.toFixed(3)),
          missionIndex: app.missionIndex,
          completedMissions: [...app.save.completedMissions],
          tutorialStep: app.tutorialStep,
          tutorialDone: app.save.tutorialDone,
          activeBlobs: app.sim.blobs.length,
          activeWavefronts: app.sim.wavefronts.length,
          unlockedTools: [...app.unlockedTools],
          player: {
            x: 0,
            y: 0,
            angleDeg: Number(m.thetaDeg.toFixed(2)),
            beta: m.beta,
          },
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          app.sim.step(stepDt, app.screen === 'title');
        }
        app.renderer.render(
          app.sim,
          app.activeTools,
          app.isDraggingJet,
          app.screen === 'playing' && !app.save.tutorialDone && app.tutorialStep === 0
        );
      },
      pause() {
        app.sim.paused = true;
      },
      resume() {
        app.sim.paused = false;
      },
      startLab() {
        app.startLab();
      },
      launchBlob() {
        app.launchBlob();
      },
      setAngle(deg: number) {
        app.handleAngleChange(deg);
      },
      setBeta(beta: number) {
        app.handleBetaChange(beta);
      },
    };
  }

  public dispose(): void {
    if (this.rafId) window.cancelAnimationFrame(this.rafId);
    this.audio.dispose();
  }
}

const app = new SuperluminalJetLabApp();
app.init();
