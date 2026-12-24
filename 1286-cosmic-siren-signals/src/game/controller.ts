import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import {
  CosmicEvent,
  EventMeasurement,
  GameHandle,
  GamePublicState,
  MissionPhase,
  SaveData,
  ScreenState,
} from '../types';
import { COSMIC_EVENTS, computeHubbleH0, computeVelocityKmS } from '../data/events';
import { CONCEPT_CARDS } from '../data/concepts';
import { SoundEngine } from '../audio/soundEngine';
import { KilonovaParticle, ObservatoryRenderer } from '../render/observatoryRenderer';
import { HudManager } from '../ui/hud';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  completedEvents: [],
  seenConcepts: [],
};

const ALIGN_THRESHOLD = 0.78;

export class GameController {
  private canvas: HTMLCanvasElement;
  private renderer: ObservatoryRenderer;
  private sound: SoundEngine;
  private hud: HudManager;

  private screen: ScreenState = 'title';
  private phase: MissionPhase = 'align_wave';
  private levelIndex = 0;
  private score = 0;
  private lives = 3; // Kept for standard GamePublicState contract (rewinds never punish!)
  private paused = false;
  private time = 0;

  // Interactive alignment state
  private dragX = 0.24;
  private dragY = 0.5;
  private redshiftSlider = 0.08;
  private waveAccuracyLocked = 0;
  private isDragging = false;
  private activePointerId: number | null = null;
  private isTouchDevice = false;

  // Gentle cosmic rewind animation
  private isRewinding = false;
  private rewindProgress = 0;
  private rewindFromX = 0.24;
  private rewindFromY = 0.5;
  private rewindToX = 0.24;
  private rewindToY = 0.5;
  private rewindFromZ = 0.08;
  private rewindToZ = 0.08;
  private customHintText: string | null = null;

  // Kilonova celebration state
  private kilonovaBurstProgress = 0;
  private kilonovaResultShown = false;
  private pendingMeasurement: EventMeasurement | null = null;
  private measurements: EventMeasurement[] = [];
  private particles: KilonovaParticle[] = [];

  // Save data & concept tracking
  private saveData: SaveData = { ...DEFAULT_SAVE };
  private seenConcepts = new Set<string>();
  private rafId: number | null = null;
  private lastFrameMs = 0;
  private unsubscribeAutoSave: (() => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.isTouchDevice = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.renderer = new ObservatoryRenderer(canvas);
    this.sound = new SoundEngine();
    this.hud = new HudManager({
      onStart: () => this.startNewRun(),
      onLockAction: () => this.handleLockAction(),
      onConceptDismiss: () => {
        this.sound.playUiClick();
      },
      onNextEvent: () => this.advanceEvent(),
      onPlayAgain: () => this.startNewRun(),
      onToggleMute: () => {
        const muted = this.sound.toggleMute();
        this.hud.setMuteLabel(muted);
      },
    });
  }

  async init(): Promise<void> {
    await Promise.all([this.renderer.loadAssets(), this.sound.preload(), this.hydrateSave()]);
    this.hud.setMuteLabel(this.sound.isMuted());
    this.bindInputListeners();
    this.registerWindowHandle();
    this.hud.showTitle();

    this.unsubscribeAutoSave = registerAutoSave(
      () => ({
        high_score: Math.max(this.saveData.highScore, this.score),
        save_slot_1: this.buildSaveSnapshot(),
      }),
      { intervalMs: 12000 }
    );

    this.lastFrameMs = performance.now();
    this.loop(this.lastFrameMs);
  }

  private async hydrateSave(): Promise<void> {
    const raw = await loadState<Partial<SaveData>>('save_slot_1', DEFAULT_SAVE);
    const highScore = await loadState<number>('high_score', 0);
    const merged: SaveData = {
      schemaVersion: 1,
      highScore: Math.max(
        Number.isFinite(raw?.highScore) ? Number(raw.highScore) : 0,
        Number.isFinite(highScore) ? Number(highScore) : 0
      ),
      completedEvents: Array.isArray(raw?.completedEvents) ? raw.completedEvents : [],
      seenConcepts: Array.isArray(raw?.seenConcepts) ? raw.seenConcepts : [],
    };
    this.saveData = merged;
    this.seenConcepts = new Set(merged.seenConcepts);
  }

  private buildSaveSnapshot(): SaveData {
    return {
      schemaVersion: 1,
      highScore: Math.max(this.saveData.highScore, this.score),
      completedEvents: Array.from(
        new Set([...this.saveData.completedEvents, ...this.measurements.map((m) => m.eventId)])
      ),
      seenConcepts: Array.from(this.seenConcepts),
    };
  }

  private persistProgress(): void {
    const snap = this.buildSaveSnapshot();
    this.saveData = snap;
    void saveState('high_score', snap.highScore);
    void saveState('save_slot_1', snap);
  }

  private getCurrentEvent(): CosmicEvent {
    return COSMIC_EVENTS[Math.min(this.levelIndex, COSMIC_EVENTS.length - 1)];
  }

  private getAverageH0(): number | null {
    if (this.measurements.length === 0) return null;
    const sum = this.measurements.reduce((acc, m) => acc + m.h0Measured, 0);
    return sum / this.measurements.length;
  }

  startNewRun(): void {
    this.sound.unlockAndStartBgm();
    this.sound.playUiClick();

    this.screen = 'playing';
    this.levelIndex = 0;
    this.score = 0;
    this.measurements = [];
    this.particles = [];
    this.hud.showGameplay();
    this.loadEvent(0);
    this.renderer.resize();
  }

  private loadEvent(index: number): void {
    this.levelIndex = index;
    const ev = this.getCurrentEvent();
    this.phase = 'align_wave';
    this.isDragging = false;
    this.isRewinding = false;
    this.kilonovaBurstProgress = 0;
    this.kilonovaResultShown = false;
    this.pendingMeasurement = null;
    this.customHintText = null;

    // Start the draggable golden signal noticeably offset from target
    this.dragX = ev.targetTimeNorm > 0.5 ? 0.24 : 0.78;
    this.dragY = ev.requiresAmplitudeMatch ? 0.78 : 0.5;
    this.redshiftSlider = 0.04;

    this.hud.updateTopHud(ev, this.levelIndex, COSMIC_EVENTS.length, this.score, this.getAverageH0());
    this.updateGuideAndTelemetry();

    // Automatically trigger educational concept dialog when a new system appears
    if (ev.introConceptId && !this.seenConcepts.has(ev.introConceptId)) {
      this.triggerConcept(ev.introConceptId);
    }
  }

  private triggerConcept(conceptId: string): void {
    const card = CONCEPT_CARDS[conceptId];
    if (!card) return;
    this.seenConcepts.add(conceptId);
    this.hud.showConcept(card);
    this.persistProgress();
  }

  private computeCoherence(): number {
    const ev = this.getCurrentEvent();
    if (this.phase === 'align_wave') {
      const dx = Math.abs(this.dragX - ev.targetTimeNorm);
      const timeScore = Math.max(0, 1 - dx / 0.28);
      if (!ev.requiresAmplitudeMatch) {
        return Math.pow(timeScore, 1.15);
      }
      const targetY = 0.5 - (ev.targetAmpNorm - 0.5) * 0.65;
      const dy = Math.abs(this.dragY - targetY);
      const ampScore = Math.max(0, 1 - dy / 0.36);
      return Math.pow(timeScore * 0.65 + ampScore * 0.35, 1.1);
    }

    if (this.phase === 'calibrate_redshift') {
      const targetNorm = Math.max(0.06, Math.min(0.94, (ev.redshiftZ - 0.004) / 0.036));
      const dz = Math.abs(this.redshiftSlider - targetNorm);
      return Math.max(0, 1 - dz / 0.26);
    }

    return 1;
  }

  private computeDisplayedDelaySec(): number {
    const ev = this.getCurrentEvent();
    const diffNorm = this.dragX - ev.targetTimeNorm;
    return ev.gammaDelaySec + diffNorm * 12.0;
  }

  private computeCurrentRedshiftZ(): number {
    return 0.004 + this.redshiftSlider * 0.036;
  }

  private updateGuideAndTelemetry(): void {
    const ev = this.getCurrentEvent();
    const coherence = this.computeCoherence();
    const currentZ = this.computeCurrentRedshiftZ();
    const currentVel = computeVelocityKmS(currentZ);
    const delaySec = this.computeDisplayedDelaySec();

    this.hud.updateBottomTelemetry(this.phase, ev, coherence, delaySec, currentZ, currentVel);

    if (this.isRewinding && this.customHintText) {
      this.hud.setGuideBanner('Cosmic Rewind', this.customHintText, true);
      return;
    }

    const verb = this.isTouchDevice ? 'Drag' : 'Drag';
    const tapWord = this.isTouchDevice ? 'Tap' : 'Click';

    if (this.phase === 'align_wave') {
      if (this.levelIndex === 0) {
        if (coherence < ALIGN_THRESHOLD) {
          this.hud.setGuideBanner(
            'Tutorial 1/4',
            `${verb} the glowing golden Fermi burst right onto the +1.7s target after LIGO’s cyan chirp peak.`
          );
        } else {
          this.hud.setGuideBanner(
            'Tutorial 2/4',
            `Aligned! ${tapWord} "Lock Signal" to alert 70 optical telescopes toward galaxy ${ev.hostGalaxy}.`
          );
        }
      } else if (ev.requiresAmplitudeMatch) {
        if (coherence < ALIGN_THRESHOLD) {
          this.hud.setGuideBanner(
            'Signal Alignment',
            `${verb} the golden Fermi wave horizontally (time) & vertically (height) to match LIGO’s chirp.`
          );
        } else {
          this.hud.setGuideBanner(
            'Signal Locked In',
            `Great match! ${tapWord} "Lock Signal" to pinpoint the host galaxy.`
          );
        }
      }
    } else if (this.phase === 'calibrate_redshift') {
      if (this.levelIndex === 0) {
        if (coherence < ALIGN_THRESHOLD) {
          this.hud.setGuideBanner(
            'Tutorial 3/4',
            `${verb} the cyan spectral lines right onto the dark redshifted galaxy bands to measure speed.`
          );
        } else {
          this.hud.setGuideBanner(
            'Tutorial 4/4',
            `Spectrum matched! ${tapWord} "Measure Expansion" to trigger the Golden Kilonova!`
          );
        }
      } else {
        this.hud.setGuideBanner(
          'Redshift Lab',
          coherence < ALIGN_THRESHOLD
            ? `${verb} the cyan reference spectrum onto ${ev.hostGalaxy}’s dark absorption bands.`
            : `Spectrum locked! ${tapWord} "Measure Expansion" to plot this Standard Siren.`
        );
      }
    }
  }

  private handleLockAction(): void {
    if (this.screen !== 'playing' || this.isRewinding || this.phase === 'kilonova_burst') return;
    this.sound.unlockAndStartBgm();

    const ev = this.getCurrentEvent();
    const coherence = this.computeCoherence();

    if (coherence < ALIGN_THRESHOLD) {
      // Gentle Cosmic Rewind with a friendly, actionable hint!
      this.startCosmicRewind(ev);
      return;
    }

    if (this.phase === 'align_wave') {
      this.waveAccuracyLocked = coherence;
      this.sound.playLockChime();
      this.spawnSparks(this.renderer.getLayout().scopeRect.x + this.renderer.getLayout().scopeRect.w * this.dragX,
        this.renderer.getLayout().scopeRect.y + this.renderer.getLayout().scopeRect.h * 0.5, 24, '#48e5ff');
      this.phase = 'calibrate_redshift';
      this.redshiftSlider = 0.04;
      this.customHintText = null;
      this.updateGuideAndTelemetry();

      // Introduce Kilonova & Redshift concept on first arrival in Phase 2
      if (!this.seenConcepts.has('kilonova_redshift')) {
        this.triggerConcept('kilonova_redshift');
      }
    } else if (this.phase === 'calibrate_redshift') {
      this.triggerKilonovaSuccess(ev, coherence);
    }
  }

  private startCosmicRewind(ev: CosmicEvent): void {
    this.isRewinding = true;
    this.rewindProgress = 0;
    this.sound.playRewindWhoosh();

    if (this.phase === 'align_wave') {
      this.rewindFromX = this.dragX;
      this.rewindFromY = this.dragY;
      // Nudge gently slightly back toward a clean starting approach
      const dx = ev.targetTimeNorm - this.dragX;
      this.rewindToX = Math.max(0.12, Math.min(0.88, this.dragX - Math.sign(dx || 1) * 0.05));
      this.rewindToY = this.dragY;

      if (Math.abs(dx) > 0.06) {
        const dir = dx > 0 ? 'RIGHT' : 'LEFT';
        this.customHintText = `Gentle rewind! Slide the golden Fermi wave slightly ${dir} to align with the +${ev.gammaDelaySec.toFixed(1)}s target.`;
      } else if (ev.requiresAmplitudeMatch) {
        const targetY = 0.5 - (ev.targetAmpNorm - 0.5) * 0.65;
        const vDir = targetY < this.dragY ? 'UP' : 'DOWN';
        this.customHintText = `Time looks close! Now drag the golden wave slightly ${vDir} to match the chirp amplitude.`;
      } else {
        this.customHintText = `Almost there! Fine-tune the golden wave right onto the dashed target line.`;
      }
    } else {
      const targetNorm = Math.max(0.06, Math.min(0.94, (ev.redshiftZ - 0.004) / 0.036));
      this.rewindFromZ = this.redshiftSlider;
      const dz = targetNorm - this.redshiftSlider;
      this.rewindToZ = Math.max(0.02, Math.min(0.95, this.redshiftSlider - Math.sign(dz || 1) * 0.05));
      const dir = dz > 0 ? 'RIGHT (redder)' : 'LEFT (bluer)';
      this.customHintText = `Gentle rewind! Slide the cyan spectral lines slightly ${dir} until they sit directly on the dark bands.`;
    }

    this.updateGuideAndTelemetry();
  }

  private triggerKilonovaSuccess(ev: CosmicEvent, redshiftAccuracy: number): void {
    this.phase = 'kilonova_burst';
    this.kilonovaBurstProgress = 0.001;
    this.kilonovaResultShown = false;
    this.sound.playKilonovaBurst();

    const combinedAccuracy = this.waveAccuracyLocked * 0.55 + redshiftAccuracy * 0.45;
    const measuredZ = this.computeCurrentRedshiftZ();
    // Slight realistic scatter weighted by accuracy, centered on true cosmology
    const effectiveZ = ev.redshiftZ * 0.75 + measuredZ * 0.25;
    const velocityKmS = computeVelocityKmS(effectiveZ);
    const h0Measured = computeHubbleH0(velocityKmS, ev.distanceMpc);
    const pointsEarned = Math.round(600 + combinedAccuracy * 900);

    this.score += pointsEarned;
    if (this.score > this.saveData.highScore) {
      this.saveData.highScore = this.score;
    }

    const measurement: EventMeasurement = {
      eventId: ev.id,
      code: ev.code,
      distanceMpc: ev.distanceMpc,
      redshiftZ: effectiveZ,
      velocityKmS,
      h0Measured,
      waveAccuracy: this.waveAccuracyLocked,
      redshiftAccuracy,
      combinedAccuracy,
      pointsEarned,
    };

    this.pendingMeasurement = measurement;
    this.measurements.push(measurement);
    this.hud.updateTopHud(ev, this.levelIndex, COSMIC_EVENTS.length, this.score, this.getAverageH0());
    this.hud.setGuideBanner('Kilonova Burst!', `Golden heavy elements forged in ${ev.hostGalaxy}! Calculating H₀...`);

    // Burst golden & cyan particles across the viewport
    const { width, height } = this.renderer.getLayout();
    this.spawnSparks(width * 0.5, height * 0.46, 85, '#ffbe3b');
    this.spawnSparks(width * 0.5, height * 0.46, 35, '#48e5ff');
    this.persistProgress();
  }

  private advanceEvent(): void {
    this.sound.playUiClick();
    if (this.levelIndex + 1 < COSMIC_EVENTS.length) {
      this.loadEvent(this.levelIndex + 1);
    } else {
      this.screen = 'gameover';
      const avgH0 = this.getAverageH0() ?? 70.0;
      this.persistProgress();
      this.hud.showComplete(this.score, this.saveData.highScore, avgH0, this.measurements.length);
    }
  }

  private spawnSparks(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * 260;
      const maxLife = 0.65 + Math.random() * 0.95;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 1.8 + Math.random() * 3.4,
        alpha: 1,
        life: 0,
        maxLife,
        color,
      });
    }
  }

  private bindInputListeners(): void {
    window.addEventListener('resize', () => this.renderer.resize());

    this.canvas.addEventListener('pointerdown', (e) => {
      this.sound.unlockAndStartBgm();
      if (e.pointerType === 'touch') this.isTouchDevice = true;
      if (this.screen !== 'playing' || this.hud.isModalOpen() || this.isRewinding || this.phase === 'kilonova_burst') {
        return;
      }

      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const scope = this.renderer.getLayout().scopeRect;

      if (px >= scope.x - 16 && px <= scope.x + scope.w + 16 && py >= scope.y - 16 && py <= scope.y + scope.h + 16) {
        this.isDragging = true;
        this.activePointerId = e.pointerId;
        this.canvas.classList.add('dragging');
        this.canvas.setPointerCapture?.(e.pointerId);
        this.updateDragFromPoint(px, py);
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isDragging || (this.activePointerId !== null && e.pointerId !== this.activePointerId)) return;
      const rect = this.canvas.getBoundingClientRect();
      this.updateDragFromPoint(e.clientX - rect.left, e.clientY - rect.top);
    });

    const endDrag = (e: PointerEvent) => {
      if (!this.isDragging || (this.activePointerId !== null && e.pointerId !== this.activePointerId)) return;
      this.isDragging = false;
      this.activePointerId = null;
      this.canvas.classList.remove('dragging');
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);

    // Keyboard accessibility: Arrow keys / WASD fine-tune signal, Enter/Space locks or starts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        if (this.screen === 'title') {
          e.preventDefault();
          this.startNewRun();
          return;
        }
        if (this.screen === 'playing' && !this.hud.isModalOpen()) {
          e.preventDefault();
          this.handleLockAction();
          return;
        }
      }

      if (this.screen !== 'playing' || this.hud.isModalOpen() || this.isRewinding || this.phase === 'kilonova_burst') {
        return;
      }

      const step = e.shiftKey ? 0.008 : 0.025;
      let moved = false;
      if (this.phase === 'align_wave') {
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          this.dragX = Math.min(0.92, this.dragX + step);
          moved = true;
        } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          this.dragX = Math.max(0.08, this.dragX - step);
          moved = true;
        } else if ((e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') && this.getCurrentEvent().requiresAmplitudeMatch) {
          this.dragY = Math.max(0.14, this.dragY - step);
          moved = true;
        } else if ((e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') && this.getCurrentEvent().requiresAmplitudeMatch) {
          this.dragY = Math.min(0.86, this.dragY + step);
          moved = true;
        }
      } else if (this.phase === 'calibrate_redshift') {
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          this.redshiftSlider = Math.min(0.98, this.redshiftSlider + step);
          moved = true;
        } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          this.redshiftSlider = Math.max(0.0, this.redshiftSlider - step);
          moved = true;
        }
      }

      if (moved) {
        e.preventDefault();
        this.sound.unlockAndStartBgm();
        const c = this.computeCoherence();
        this.sound.playDragResonance(c);
        this.updateGuideAndTelemetry();
      }
    });
  }

  private updateDragFromPoint(px: number, py: number): void {
    const scope = this.renderer.getLayout().scopeRect;
    const normX = Math.max(0.06, Math.min(0.94, (px - (scope.x + 16)) / Math.max(40, scope.w - 32)));
    const normY = Math.max(0.12, Math.min(0.88, (py - (scope.y + 30)) / Math.max(40, scope.h - 54)));

    if (this.phase === 'align_wave') {
      this.dragX = normX;
      if (this.getCurrentEvent().requiresAmplitudeMatch) {
        this.dragY = normY;
      }
    } else if (this.phase === 'calibrate_redshift') {
      // Map horizontal drag smoothly onto redshift slider (offset by base line 0.44)
      const shift = (normX - 0.44) / 0.21;
      this.redshiftSlider = Math.max(0, Math.min(1, shift));
    }

    const coherence = this.computeCoherence();
    this.sound.playDragResonance(coherence);
    this.updateGuideAndTelemetry();
  }

  private stepSimulation(dt: number): void {
    if (this.paused) return;
    this.time += dt;

    // Update gentle cosmic rewind
    if (this.isRewinding) {
      this.rewindProgress = Math.min(1, this.rewindProgress + dt / 0.72);
      const ease = 1 - Math.pow(1 - this.rewindProgress, 3);
      if (this.phase === 'align_wave') {
        this.dragX = this.rewindFromX + (this.rewindToX - this.rewindFromX) * ease;
        this.dragY = this.rewindFromY + (this.rewindToY - this.rewindFromY) * ease;
      } else if (this.phase === 'calibrate_redshift') {
        this.redshiftSlider = this.rewindFromZ + (this.rewindToZ - this.rewindFromZ) * ease;
      }
      if (this.rewindProgress >= 1) {
        this.isRewinding = false;
        this.rewindProgress = 0;
      }
      this.updateGuideAndTelemetry();
    }

    // Update golden kilonova burst celebration
    if (this.phase === 'kilonova_burst' && this.kilonovaBurstProgress > 0) {
      this.kilonovaBurstProgress = Math.min(1, this.kilonovaBurstProgress + dt / 1.35);
      if (this.kilonovaBurstProgress >= 0.82 && !this.kilonovaResultShown && this.pendingMeasurement) {
        this.kilonovaResultShown = true;
        const ev = this.getCurrentEvent();
        const avgH0 = this.getAverageH0() ?? this.pendingMeasurement.h0Measured;
        const isFinal = this.levelIndex === COSMIC_EVENTS.length - 1;
        this.hud.showResult(ev, this.pendingMeasurement, avgH0, isFinal);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.97;
      p.vy *= 0.97;
      p.alpha = 1 - p.life / p.maxLife;
    }
  }

  private renderFrame(): void {
    const ev = this.getCurrentEvent();
    this.renderer.render({
      screen: this.screen,
      time: this.time,
      event: ev,
      phase: this.phase,
      dragX: this.dragX,
      dragY: this.dragY,
      redshiftSlider: this.redshiftSlider,
      coherence: this.computeCoherence(),
      isDragging: this.isDragging,
      isRewinding: this.isRewinding,
      rewindProgress: this.rewindProgress,
      kilonovaBurstProgress: this.kilonovaBurstProgress,
      showTutorialHint: this.levelIndex === 0,
      measurements: this.measurements,
      particles: this.particles,
    });
  }

  private loop = (nowMs: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;

    this.stepSimulation(dt);
    this.renderFrame();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private getPublicState(): GamePublicState {
    return {
      screen: this.screen,
      score: this.score,
      highScore: this.saveData.highScore,
      lives: this.lives,
      level: this.levelIndex + 1,
      totalLevels: COSMIC_EVENTS.length,
      eventCode: this.getCurrentEvent().code,
      phase: this.phase,
      coherence: Math.round(this.computeCoherence() * 100) / 100,
      h0Estimate: this.getAverageH0() !== null ? Math.round((this.getAverageH0() as number) * 10) / 10 : null,
      eventsCompleted: this.measurements.length,
      isRewinding: this.isRewinding,
      player: {
        dragX: Math.round(this.dragX * 1000) / 1000,
        dragY: Math.round(this.dragY * 1000) / 1000,
        redshiftSlider: Math.round(this.redshiftSlider * 1000) / 1000,
      },
    };
  }

  private registerWindowHandle(): void {
    const controller = this;
    const handle: GameHandle = {
      get state(): GamePublicState {
        return controller.getPublicState();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          controller.stepSimulation(dt);
        }
        controller.renderFrame();
      },
      pause(): void {
        controller.paused = true;
      },
      resume(): void {
        controller.paused = false;
      },
      startNewRun(): void {
        controller.startNewRun();
      },
    };
    window.game = handle;
  }

  dispose(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    if (this.unsubscribeAutoSave) this.unsubscribeAutoSave();
    this.sound.dispose();
  }
}
