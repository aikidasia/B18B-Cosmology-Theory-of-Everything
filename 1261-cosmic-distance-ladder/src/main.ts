import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { CosmosAudio } from './audio';
import {
  MAX_LOG_LY,
  MIN_LOG_LY,
  RUNGS,
  TARGETS,
  TUTORIAL_STEPS,
  getRungById,
  inferRungFromLogLy,
  isLogWithinRung,
} from './data';
import { LadderRenderer } from './renderer';
import {
  CalibrationRecord,
  CosmicTarget,
  ErrorCascadeWave,
  GameScreen,
  GameStateSnapshot,
  Particle,
  PersistentStats,
  RungId,
} from './types';
import { GameUI } from './ui';

const STATS_KEY = 'cosmic_distance_ladder_stats_v1';
const DEFAULT_STATS: PersistentStats = {
  bestScore: 0,
  lowestUncertainty: 99,
  completions: 0,
  tutorialSeen: false,
};

class CosmicDistanceLadderGame {
  private canvas: HTMLCanvasElement;
  private renderer: LadderRenderer;
  private audio: CosmosAudio;
  private ui: GameUI;

  private screen: GameScreen = 'title';
  private paused = false;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private time = 0;

  // Gameplay state
  private targetIndex = 0;
  private score = 0;
  private streak = 0;
  private cascadeUncertainty = 1.0; // Ideal baseline ±1.0%
  private attemptsOnCurrent = 0;
  private awaitingNextTarget = false;
  private unlockedRung: RungId = 1;
  private seenRungWizards: Set<RungId> = new Set();

  private sliderLogLy = -5.0;
  private selectedRung: RungId = 1;

  private calibratedRecords: CalibrationRecord[] = [];
  private bridgedPairs: Set<string> = new Set();
  private errorWaves: ErrorCascadeWave[] = [];
  private particles: Particle[] = [];
  private pulseFeedback: { type: 'none' | 'success' | 'error'; timer: number; rung: RungId } = {
    type: 'none',
    timer: 0,
    rung: 1,
  };

  private modalOpen: 'none' | 'tutorial' | 'wizard' | 'glossary' = 'none';
  private tutorialStepIndex = 0;
  private persistentStats: PersistentStats = { ...DEFAULT_STATS };
  private totalAnchors = TARGETS.filter((t) => t.isAnchor).length;

  // Gamepad polling debounce
  private gamepadPrevConfirm = false;
  private gamepadPrevGlossary = false;

  constructor() {
    const canvas = document.getElementById('ladder-canvas') as HTMLCanvasElement | null;
    if (!canvas) throw new Error('Missing #ladder-canvas element');
    this.canvas = canvas;

    this.renderer = new LadderRenderer(this.canvas);
    this.audio = new CosmosAudio();
    this.ui = new GameUI({
      onStart: () => this.startGame(),
      onSliderInput: (val) => this.handleSliderMove(val),
      onSelectRungPill: (rungId) => this.handleSelectRung(rungId),
      onLockCalibration: () => this.handlePrimaryAction(),
      onToggleMute: () => this.handleToggleMute(),
      onOpenGlossary: () => this.openGlossary(),
      onCloseGlossary: () => this.closeGlossary(),
      onPlayAgain: () => this.startGame(),
    });

    this.bindGlobalInputs();
    this.registerWindowHandle();
  }

  public async init(): Promise<void> {
    this.ui.updateMuteButton(this.audio.isMuted());

    // Load saved stats, fonts, sprites, and BGM concurrently
    const [saved] = await Promise.all([
      loadState<PersistentStats>(STATS_KEY, DEFAULT_STATS).catch(() => DEFAULT_STATS),
      this.renderer.loadAssets(),
      this.audio.preload(),
      document.fonts?.ready.catch(() => undefined),
    ]);

    this.persistentStats = { ...DEFAULT_STATS, ...(saved || {}) };
    this.ui.showTitle(this.persistentStats);
    this.startLoop();
  }

  private bindGlobalInputs(): void {
    window.addEventListener('resize', () => this.renderer.resize());

    // Direct tap/click on any rung on the Canvas jumps right to it
    this.canvas.addEventListener('pointerdown', (ev) => {
      this.audio.unlockAndStartBgm();
      if (this.screen !== 'playing' || this.modalOpen !== 'none') return;
      const hitRung = this.renderer.hitTestRung(ev.clientX, ev.clientY);
      if (hitRung) {
        this.handleSelectRung(hitRung);
      }
    });

    window.addEventListener('keydown', (ev) => {
      if (this.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) {
        ev.preventDefault();
        this.startGame();
        return;
      }

      if (ev.key === 'm' || ev.key === 'M') {
        this.handleToggleMute();
        return;
      }

      if (this.screen !== 'playing') return;

      if (this.modalOpen === 'glossary') {
        if (ev.key === 'Escape' || ev.key === 'g' || ev.key === 'G' || ev.key === 'Enter') {
          ev.preventDefault();
          this.closeGlossary();
        }
        return;
      }

      if (this.modalOpen === 'tutorial' || this.modalOpen === 'wizard') {
        if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Escape') {
          ev.preventDefault();
          this.dismissModal();
        }
        return;
      }

      if (ev.key === 'g' || ev.key === 'G') {
        ev.preventDefault();
        this.openGlossary();
        return;
      }

      if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') {
        ev.preventDefault();
        this.handleSliderMove(Math.max(MIN_LOG_LY, this.sliderLogLy - 0.25));
      } else if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') {
        ev.preventDefault();
        this.handleSliderMove(Math.min(MAX_LOG_LY, this.sliderLogLy + 0.25));
      } else if (ev.key >= '1' && ev.key <= '6') {
        ev.preventDefault();
        this.handleSelectRung(parseInt(ev.key, 10) as RungId);
      } else if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        this.handlePrimaryAction();
      }
    });
  }

  private getActiveTarget(): CosmicTarget | null {
    if (this.targetIndex < 0 || this.targetIndex >= TARGETS.length) return null;
    return TARGETS[this.targetIndex];
  }

  public startGame(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playWizardChime();

    this.screen = 'playing';
    this.targetIndex = 0;
    this.score = 0;
    this.streak = 0;
    this.cascadeUncertainty = 1.0;
    this.attemptsOnCurrent = 0;
    this.awaitingNextTarget = false;
    this.unlockedRung = 1;
    this.seenRungWizards.clear();
    this.calibratedRecords = [];
    this.bridgedPairs.clear();
    this.errorWaves = [];
    this.particles = [];
    this.sliderLogLy = -5.0;
    this.selectedRung = 1;
    this.modalOpen = 'none';

    this.ui.showPlaying();
    this.syncHUD();
    this.loadCurrentTarget(false);

    // Begin with interactive 3-step onboarding tutorial on first visit (or start with Rung 1 wizard)
    if (!this.persistentStats.tutorialSeen) {
      this.tutorialStepIndex = 0;
      this.showCurrentTutorialStep();
    } else {
      this.maybeTriggerRungWizard(1, false);
    }
  }

  private showCurrentTutorialStep(): void {
    this.modalOpen = 'tutorial';
    const step = TUTORIAL_STEPS[this.tutorialStepIndex];
    this.ui.showTutorialStep(
      step,
      this.tutorialStepIndex,
      TUTORIAL_STEPS.length,
      () => this.advanceTutorial(),
      () => this.finishTutorial()
    );
  }

  private advanceTutorial(): void {
    this.audio.playWizardChime();
    this.tutorialStepIndex += 1;
    if (this.tutorialStepIndex >= TUTORIAL_STEPS.length) {
      this.finishTutorial();
    } else {
      this.showCurrentTutorialStep();
    }
  }

  private finishTutorial(): void {
    this.persistentStats.tutorialSeen = true;
    saveState(STATS_KEY, this.persistentStats).catch(() => undefined);
    this.ui.hideWizard();
    this.modalOpen = 'none';
    // Immediately introduce Rung 1 (Radar Ranging)
    this.maybeTriggerRungWizard(1, false);
  }

  private maybeTriggerRungWizard(rungId: RungId, isAnchor: boolean): void {
    if (this.seenRungWizards.has(rungId)) return;
    this.seenRungWizards.add(rungId);
    if (rungId > this.unlockedRung) {
      this.unlockedRung = rungId;
    }
    this.modalOpen = 'wizard';
    this.audio.playWizardChime();
    const rung = getRungById(rungId);
    this.ui.showRungWizard(rung, isAnchor, () => {
      this.ui.hideWizard();
      this.modalOpen = 'none';
      this.audio.playRungSelect(rungId);
    });
  }

  private loadCurrentTarget(triggerWizard = true): void {
    const target = this.getActiveTarget();
    if (!target) {
      this.completeMission();
      return;
    }
    this.attemptsOnCurrent = 0;
    this.awaitingNextTarget = false;
    if (target.validRung > this.unlockedRung) {
      this.unlockedRung = target.validRung;
    }
    this.ui.updateTargetCard(target);
    this.ui.setLockButtonMode('lock', target.isAnchor);
    this.syncHUD();

    if (triggerWizard) {
      this.maybeTriggerRungWizard(target.validRung, target.isAnchor);
    }
  }

  private handleSliderMove(logLy: number): void {
    if (this.screen !== 'playing' || this.awaitingNextTarget) return;
    this.audio.unlockAndStartBgm();
    this.sliderLogLy = Math.max(MIN_LOG_LY, Math.min(MAX_LOG_LY, logLy));

    // Keep current selectedRung if the slider is still inside its valid overlapping band; otherwise infer
    if (!isLogWithinRung(this.sliderLogLy, this.selectedRung)) {
      this.selectedRung = inferRungFromLogLy(this.sliderLogLy);
    }

    const norm = (this.sliderLogLy - MIN_LOG_LY) / (MAX_LOG_LY - MIN_LOG_LY);
    this.audio.playSliderTick(norm);
    this.ui.updateSliderReadout(this.sliderLogLy, this.selectedRung);
  }

  private handleSelectRung(rungId: RungId): void {
    if (this.screen !== 'playing' || this.awaitingNextTarget) return;
    this.audio.unlockAndStartBgm();
    this.selectedRung = rungId;
    const rung = getRungById(rungId);

    // If slider is outside this rung's valid range, smoothly jump it to the midpoint of that rung
    if (!isLogWithinRung(this.sliderLogLy, rungId)) {
      this.sliderLogLy = (rung.minLogLy + rung.maxLogLy) * 0.5;
    }

    this.audio.playRungSelect(rungId);
    this.ui.updateSliderReadout(this.sliderLogLy, this.selectedRung);
  }

  private handlePrimaryAction(): void {
    if (this.screen !== 'playing' || this.modalOpen !== 'none') return;
    this.audio.unlockAndStartBgm();

    if (this.awaitingNextTarget) {
      this.targetIndex += 1;
      this.loadCurrentTarget(true);
      return;
    }

    this.evaluateCalibration();
  }

  private evaluateCalibration(): void {
    const target = this.getActiveTarget();
    if (!target) return;

    this.attemptsOnCurrent += 1;

    const rungMatches =
      this.selectedRung === target.validRung ||
      (target.isAnchor && target.bridgeRung === this.selectedRung);

    const logDistError = Math.abs(this.sliderLogLy - target.trueLogLy);
    const distanceMatches = logDistError <= target.sliderToleranceLog;

    if (rungMatches && distanceMatches) {
      // SUCCESSFUL CALIBRATION!
      this.streak += 1;
      const basePoints = target.isAnchor ? 200 : 120;
      const precisionBonus = Math.round(Math.max(0, 1 - logDistError / target.sliderToleranceLog) * 60);
      const attemptPenalty = Math.min(60, (this.attemptsOnCurrent - 1) * 25);
      const earned = Math.max(50, basePoints + precisionBonus - attemptPenalty);
      this.score += earned;

      // Anchor bridges actively reduce Cascade Uncertainty!
      if (target.isAnchor) {
        this.cascadeUncertainty = Math.max(1.0, this.cascadeUncertainty - 2.2);
        const lowRung = Math.min(target.validRung, target.bridgeRung || target.validRung);
        const highRung = Math.max(target.validRung, target.bridgeRung || target.validRung);
        for (let r = lowRung; r < highRung; r++) {
          this.bridgedPairs.add(`${r}-${r + 1}`);
        }
      } else {
        // Regular accurate lock slightly tightens uncertainty if elevated
        if (this.cascadeUncertainty > 1.2) {
          this.cascadeUncertainty = Math.max(1.0, this.cascadeUncertainty - 0.5);
        }
        // Also bridge Rung 1 -> 2 once Rung 2 is calibrated
        if (target.validRung === 2) {
          this.bridgedPairs.add('1-2');
        }
      }

      this.calibratedRecords.push({
        targetId: target.id,
        targetName: target.name,
        rungId: target.validRung,
        bridgeRung: target.bridgeRung,
        isAnchor: target.isAnchor,
        attempts: this.attemptsOnCurrent,
        errorDelta: logDistError,
        distanceText: target.distanceText,
      });

      this.pulseFeedback = { type: 'success', timer: 0.9, rung: target.validRung };
      this.spawnCalibrationParticles(target.validRung, target.isAnchor);
      this.audio.playCalibrateSuccess(target.isAnchor);
      navigator.vibrate?.(target.isAnchor ? [15, 30, 20] : 15);

      const title = target.isAnchor
        ? `ANCHOR BRIDGE LOCKED! (${target.distanceText}) +${earned} pts`
        : `CALIBRATED! (${target.distanceText}) +${earned} pts`;
      this.ui.showFeedback(
        'success',
        title,
        `${target.successInsight} <div style="margin-top:4px;color:#93c5fd;font-size:11.5px">${target.workflowNote}</div>`
      );

      this.awaitingNextTarget = true;
      this.ui.setLockButtonMode('next');
      this.syncHUD();
    } else {
      // MISCALIBRATION -> ERROR CASCADE!
      this.streak = 0;
      // Lower-rung errors cascade more strongly upward!
      const rungMultiplier = 1 + (6 - Math.min(this.selectedRung, target.validRung)) * 0.45;
      const addedError = +(1.6 * rungMultiplier).toFixed(1);
      this.cascadeUncertainty = Math.min(48.0, +(this.cascadeUncertainty + addedError).toFixed(1));

      this.errorWaves.push({
        fromRung: this.selectedRung,
        progress: 0,
        intensity: 1,
        message: 'ERROR CASCADE',
      });
      this.pulseFeedback = { type: 'error', timer: 0.9, rung: this.selectedRung };
      this.audio.playErrorCascade();
      navigator.vibrate?.([35, 25, 35]);

      const hint =
        this.sliderLogLy < target.trueLogLy
          ? target.tooCloseHint
          : target.tooFarHint;

      this.ui.showFeedback(
        'error',
        `ERROR CASCADE (+${addedError.toFixed(1)}% Uncertainty!)`,
        `${hint} Recalibrate the slider and try again!`
      );
      this.syncHUD();
    }
  }

  private spawnCalibrationParticles(rungId: RungId, isAnchor: boolean): void {
    const pos = this.renderer.getRungPosition(rungId);
    const rung = getRungById(rungId);
    const count = isAnchor ? 34 : 22;

    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const spd = 45 + Math.random() * 145;
      this.particles.push({
        x: pos.x,
        y: pos.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.65 + Math.random() * 0.45,
        maxLife: 1.1,
        size: isAnchor ? 3.5 + Math.random() * 3 : 2.5 + Math.random() * 2.5,
        color: isAnchor && i % 2 === 0 ? '#fbbf24' : rung.color,
      });
    }
  }

  private completeMission(): void {
    this.screen = 'gameover';
    this.audio.playVictoryFanfare();

    const anchorsBridged = this.calibratedRecords.filter((r) => r.isAnchor).length;

    // Save lifetime stats
    this.persistentStats.completions += 1;
    this.persistentStats.bestScore = Math.max(this.persistentStats.bestScore, this.score);
    this.persistentStats.lowestUncertainty = Math.min(
      this.persistentStats.lowestUncertainty,
      this.cascadeUncertainty
    );
    saveState(STATS_KEY, this.persistentStats).catch(() => undefined);

    this.ui.showSummary(
      this.score,
      this.cascadeUncertainty,
      anchorsBridged,
      this.totalAnchors,
      this.calibratedRecords
    );
  }

  private openGlossary(): void {
    if (this.screen !== 'playing') return;
    this.modalOpen = 'glossary';
    this.ui.showGlossary();
  }

  private closeGlossary(): void {
    this.ui.hideGlossary();
    this.modalOpen = 'none';
  }

  private handleToggleMute(): void {
    const muted = this.audio.toggleMute();
    this.ui.updateMuteButton(muted);
  }

  public dismissModal(): void {
    if (this.modalOpen === 'tutorial') {
      this.advanceTutorial();
    } else if (this.modalOpen === 'wizard') {
      this.ui.hideWizard();
      this.modalOpen = 'none';
    } else if (this.modalOpen === 'glossary') {
      this.closeGlossary();
    }
  }

  private syncHUD(): void {
    const anchorsBridged = this.calibratedRecords.filter((r) => r.isAnchor).length;
    this.ui.updateTelemetry(
      this.targetIndex,
      TARGETS.length,
      this.score,
      this.cascadeUncertainty,
      anchorsBridged,
      this.totalAnchors
    );
    this.ui.updateSliderReadout(this.sliderLogLy, this.selectedRung);
  }

  private pollGamepad(dt: number): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    const axisX = Math.abs(pad.axes[0] || 0) > 0.2 ? pad.axes[0] : 0;
    const dpadLeft = pad.buttons[14]?.pressed;
    const dpadRight = pad.buttons[15]?.pressed;
    const confirm = !!pad.buttons[0]?.pressed;
    const glossaryBtn = !!pad.buttons[3]?.pressed;

    if (this.screen === 'playing' && this.modalOpen === 'none') {
      const dir = axisX !== 0 ? axisX : dpadRight ? 1 : dpadLeft ? -1 : 0;
      if (dir !== 0) {
        this.handleSliderMove(this.sliderLogLy + dir * 4.5 * dt);
      }
    }

    if (confirm && !this.gamepadPrevConfirm) {
      if (this.screen === 'title' || this.screen === 'gameover') {
        this.startGame();
      } else if (this.modalOpen !== 'none') {
        this.dismissModal();
      } else {
        this.handlePrimaryAction();
      }
    }

    if (glossaryBtn && !this.gamepadPrevGlossary && this.screen === 'playing') {
      if (this.modalOpen === 'glossary') this.closeGlossary();
      else if (this.modalOpen === 'none') this.openGlossary();
    }

    this.gamepadPrevConfirm = confirm;
    this.gamepadPrevGlossary = glossaryBtn;
  }

  public step(dt: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(0.05, Math.max(0, dt));
    this.time += clampedDt;

    this.pollGamepad(clampedDt);

    // Update Error Cascade shockwaves
    for (let i = this.errorWaves.length - 1; i >= 0; i--) {
      this.errorWaves[i].progress += clampedDt * 0.72;
      if (this.errorWaves[i].progress >= 1.35) {
        this.errorWaves.splice(i, 1);
      }
    }

    // Update celebration particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= clampedDt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    if (this.pulseFeedback.timer > 0) {
      this.pulseFeedback.timer = Math.max(0, this.pulseFeedback.timer - clampedDt);
    }

    this.renderer.render({
      screen: this.screen,
      time: this.time,
      sliderLogLy: this.sliderLogLy,
      selectedRung: this.selectedRung,
      unlockedRung: this.unlockedRung,
      activeTarget: this.getActiveTarget(),
      calibratedRecords: this.calibratedRecords,
      bridgedPairs: this.bridgedPairs,
      errorWaves: this.errorWaves,
      particles: this.particles,
      cascadeUncertainty: this.cascadeUncertainty,
      pulseFeedback: this.pulseFeedback,
    });
  }

  private startLoop(): void {
    const tick = (now: number) => {
      if (!this.lastTimestamp) this.lastTimestamp = now;
      const dt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      this.step(dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private getSnapshot(): GameStateSnapshot {
    const pos = this.renderer.getRungPosition(this.selectedRung);
    return {
      screen: this.screen,
      score: this.score,
      lives: Math.max(0, Math.round(100 - this.cascadeUncertainty)),
      targetIndex: this.targetIndex,
      totalTargets: TARGETS.length,
      currentRungUnlocked: this.unlockedRung,
      sliderLogLy: Number(this.sliderLogLy.toFixed(2)),
      selectedRung: this.selectedRung,
      cascadeUncertainty: this.cascadeUncertainty,
      anchorsBridged: this.calibratedRecords.filter((r) => r.isAnchor).length,
      totalAnchors: this.totalAnchors,
      streak: this.streak,
      modalOpen: this.modalOpen,
      player: {
        x: Math.round(pos.x),
        y: Math.round(pos.y),
        rung: this.selectedRung,
      },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return self.getSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      startGame() {
        self.startGame();
      },
      selectSliderLog(logLy: number, rung?: RungId) {
        self.handleSliderMove(logLy);
        if (rung) self.handleSelectRung(rung);
      },
      lockCalibration() {
        self.handlePrimaryAction();
      },
      dismissModal() {
        self.dismissModal();
      },
    };
  }

  public dispose(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.audio.dispose();
  }
}

const game = new CosmicDistanceLadderGame();
game.init().catch((err) => console.error('Cosmic Distance Ladder init failed:', err));
