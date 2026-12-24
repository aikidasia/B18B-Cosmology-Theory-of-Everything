import EventEmitter from 'eventemitter3';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { ObservatoryAudio } from './audio';
import { PILLARS, PILLAR_ORDER, TUTORIAL_STEPS } from './data';
import type {
  CalibrationSession,
  GameStateSnapshot,
  PillarId,
  PillarState,
  SavedStats,
  ScreenState,
} from './types';

export interface GameEvents {
  stateChanged: () => void;
  discoveryUnlocked: (pillarId: PillarId, tier: number) => void;
  calibrationLocked: (pillarId: PillarId, bonus: number) => void;
  missionEnded: (won: boolean) => void;
}

const DEFAULT_MISSION_TIME = 180; // 3:00 mission clock
const BASE_SYNC_RATE = 1.65; // % per second per in-sync console
const CALIBRATION_BONUS = 18; // % boost on that console when locked back in sync
const LOCK_MATCH_THRESHOLD = 91; // % waveform alignment needed to lock
const LOCK_HOLD_REQUIRED = 0.28; // seconds held at >=91% (or instant at >=96%)

export class ObservatoryGame extends EventEmitter<GameEvents> {
  public readonly audio: ObservatoryAudio;
  public screen: ScreenState = 'title';
  public timeRemaining = DEFAULT_MISSION_TIME;
  public totalMissionTime = DEFAULT_MISSION_TIME;
  public won = false;
  public score = 0;
  public calibrationsCompleted = 0;

  public pillars: Record<PillarId, PillarState>;
  public activeCalibration: CalibrationSession | null = null;
  public tutorialActive = false;
  public tutorialStepIndex = 0;
  public conceptModalPillar: PillarId | null = null;
  public atlasOpen = false;
  public manualPaused = false;

  public savedStats: SavedStats = {
    missionsCompleted: 0,
    bestTimeRemaining: 0,
    totalCalibrations: 0,
  };

  private driftCooldown = 7.0;
  private alertChimeTimer = 0;
  private elapsedReal = 0;
  private pendingOpenAfterConcept: PillarId | null = null;

  constructor(audio: ObservatoryAudio) {
    super();
    this.audio = audio;
    this.pillars = this.createInitialPillars();
    void this.hydrateStats();
  }

  private async hydrateStats(): Promise<void> {
    const loaded = await loadState<SavedStats>('astrum_cosmic_atlas_stats', this.savedStats);
    if (loaded && typeof loaded.missionsCompleted === 'number') {
      this.savedStats = loaded;
      this.emit('stateChanged');
    }
  }

  private createInitialPillars(): Record<PillarId, PillarState> {
    return {
      exoplanet: this.makePillar('exoplanet'),
      blackhole: this.makePillar('blackhole'),
      sirens: this.makePillar('sirens'),
      quantum: this.makePillar('quantum'),
    };
  }

  private makePillar(id: PillarId): PillarState {
    return {
      id,
      progress: 0,
      status: 'sync',
      driftTime: 0,
      calibrationsCompleted: 0,
      unlockedTier: 0,
      conceptSeen: false,
      lastLockFlash: 0,
    };
  }

  public get synthesis(): number {
    const sum = PILLAR_ORDER.reduce((acc, id) => acc + this.pillars[id].progress, 0);
    return Math.min(100, sum / PILLAR_ORDER.length);
  }

  public get driftingCount(): number {
    return PILLAR_ORDER.filter((id) => this.pillars[id].status === 'drifting').length;
  }

  public get pauseReason(): string | null {
    if (this.screen !== 'playing') return null;
    if (this.tutorialActive) return 'Tutorial';
    if (this.conceptModalPillar) return 'Science Brief';
    if (this.atlasOpen) return 'Cosmic Atlas';
    if (this.manualPaused) return 'Paused';
    return null;
  }

  public get isTimerPaused(): boolean {
    return this.pauseReason !== null;
  }

  public startMission(skipTutorial = false): void {
    this.screen = 'playing';
    this.timeRemaining = DEFAULT_MISSION_TIME;
    this.totalMissionTime = DEFAULT_MISSION_TIME;
    this.won = false;
    this.score = 0;
    this.calibrationsCompleted = 0;
    this.pillars = this.createInitialPillars();
    this.activeCalibration = null;
    this.conceptModalPillar = null;
    this.atlasOpen = false;
    this.manualPaused = false;
    this.pendingOpenAfterConcept = null;
    this.driftCooldown = 6.5;
    this.alertChimeTimer = 0;

    if (!skipTutorial) {
      this.tutorialActive = true;
      this.tutorialStepIndex = 0;
    } else {
      this.tutorialActive = false;
      this.tutorialStepIndex = 0;
    }

    this.emit('stateChanged');
  }

  public advanceTutorial(): void {
    if (!this.tutorialActive) return;
    this.audio.playUiClick();

    const currentStep = TUTORIAL_STEPS[this.tutorialStepIndex];
    if (currentStep?.requireCalibration) {
      // Trigger guided calibration on exoplanet
      this.openCalibration('exoplanet', true);
      return;
    }

    if (this.tutorialStepIndex < TUTORIAL_STEPS.length - 1) {
      this.tutorialStepIndex += 1;
      // On the drift tutorial step, knock exoplanet out of sync so player sees the red alert
      if (TUTORIAL_STEPS[this.tutorialStepIndex]?.requireCalibration) {
        this.triggerDrift('exoplanet');
      }
      this.emit('stateChanged');
    } else {
      this.tutorialActive = false;
      this.emit('stateChanged');
    }
  }

  public skipTutorial(): void {
    this.audio.playUiClick();
    this.tutorialActive = false;
    if (this.pillars.exoplanet.status === 'drifting' && this.pillars.exoplanet.progress === 0) {
      this.pillars.exoplanet.status = 'sync';
    }
    this.emit('stateChanged');
  }

  public openTutorial(): void {
    if (this.screen !== 'playing') return;
    this.audio.playUiClick();
    this.atlasOpen = false;
    this.conceptModalPillar = null;
    this.activeCalibration = null;
    this.tutorialActive = true;
    this.tutorialStepIndex = 0;
    this.emit('stateChanged');
  }

  public openAtlas(open: boolean): void {
    this.audio.playUiClick();
    this.atlasOpen = open;
    if (open) {
      this.conceptModalPillar = null;
    }
    this.emit('stateChanged');
  }

  public openConcept(pillarId: PillarId, thenCalibrate = false): void {
    this.audio.playUiClick();
    this.pillars[pillarId].conceptSeen = true;
    this.conceptModalPillar = pillarId;
    this.pendingOpenAfterConcept = thenCalibrate ? pillarId : null;
    this.emit('stateChanged');
  }

  public closeConcept(): void {
    this.audio.playUiClick();
    const nextCalibrate = this.pendingOpenAfterConcept;
    this.conceptModalPillar = null;
    this.pendingOpenAfterConcept = null;
    if (nextCalibrate && this.screen === 'playing') {
      this.openCalibration(nextCalibrate, false);
    } else {
      this.emit('stateChanged');
    }
  }

  public handlePanelInteract(pillarId: PillarId): void {
    if (this.screen !== 'playing') return;
    const pillar = this.pillars[pillarId];

    // During tutorial step 3, clicking exoplanet starts guided calibration directly
    if (this.tutorialActive && TUTORIAL_STEPS[this.tutorialStepIndex]?.requireCalibration && pillarId === 'exoplanet') {
      this.openCalibration('exoplanet', true);
      return;
    }

    // First-time interaction with a console shows its K-12 science concept card (timer paused!)
    if (!pillar.conceptSeen && !this.tutorialActive) {
      this.openConcept(pillarId, pillar.status === 'drifting');
      return;
    }

    if (pillar.status === 'drifting') {
      this.openCalibration(pillarId, false);
    } else {
      // Clicking an in-sync console lets the player inspect its science brief
      this.openConcept(pillarId, false);
    }
  }

  public triggerDrift(pillarId: PillarId): void {
    const p = this.pillars[pillarId];
    if (p.status === 'complete' || p.status === 'drifting') return;
    p.status = 'drifting';
    p.driftTime = 0;
    this.audio.playAlert(PILLARS[pillarId].index);
    this.emit('stateChanged');
  }

  public openCalibration(pillarId: PillarId, isTutorial = false): void {
    if (this.screen !== 'playing') return;
    const p = this.pillars[pillarId];
    if (p.status === 'complete') return;

    this.audio.playUiClick();
    this.atlasOpen = false;
    this.conceptModalPillar = null;

    // Generate clear, distinct target waveform
    const targetFreq = isTutorial ? 2.4 : Number((1.5 + Math.random() * 2.2).toFixed(2));
    const targetPhase = isTutorial ? 60 : Math.floor(15 + Math.random() * 70);

    // Start player noticeably offset so dragging feels purposeful
    const playerFreq = isTutorial ? 1.4 : Number(
      (targetFreq > 2.5 ? targetFreq - 0.95 : targetFreq + 0.95).toFixed(2),
    );
    const playerPhase = isTutorial ? targetPhase : (targetPhase + 42) % 100;

    const session: CalibrationSession = {
      pillarId,
      targetFreq,
      targetPhase,
      playerFreq,
      playerPhase,
      matchPercent: 0,
      lockHoldTime: 0,
      locked: false,
      lockAnimTimer: 0,
      isTutorial,
      singleAxis: isTutorial,
    };
    session.matchPercent = this.computeMatchPercent(session);
    this.activeCalibration = session;
    this.emit('stateChanged');
  }

  public closeCalibration(): void {
    if (!this.activeCalibration) return;
    this.audio.playUiClick();
    this.activeCalibration = null;
    this.emit('stateChanged');
  }

  public updateCalibrationControls(freq: number, phase: number): void {
    const s = this.activeCalibration;
    if (!s || s.locked) return;

    const clampedFreq = Math.max(1.0, Math.min(4.2, freq));
    const clampedPhase = ((phase % 100) + 100) % 100;

    const changed = Math.abs(clampedFreq - s.playerFreq) > 0.005 || Math.abs(clampedPhase - s.playerPhase) > 0.3;
    s.playerFreq = clampedFreq;
    s.playerPhase = s.singleAxis ? s.targetPhase : clampedPhase;
    s.matchPercent = this.computeMatchPercent(s);

    if (changed) {
      this.audio.playTick(s.matchPercent / 100);
    }

    // Immediate crisp lock-in when nailed above 96%
    if (s.matchPercent >= 96) {
      this.completeCalibrationLock();
    }
  }

  public autoLockCalibration(): void {
    const s = this.activeCalibration;
    if (!s || s.locked) return;
    s.playerFreq = s.targetFreq;
    s.playerPhase = s.targetPhase;
    s.matchPercent = 100;
    this.completeCalibrationLock();
  }

  private computeMatchPercent(s: CalibrationSession): number {
    // Frequency error normalized to [0..1]
    const freqDiff = Math.abs(s.playerFreq - s.targetFreq) / 1.8;
    // Circular phase distance on [0..100)
    let phaseRaw = Math.abs(s.playerPhase - s.targetPhase);
    if (phaseRaw > 50) phaseRaw = 100 - phaseRaw;
    const phaseDiff = phaseRaw / 50;

    const combinedErr = s.singleAxis ? freqDiff : freqDiff * 0.6 + phaseDiff * 0.4;
    const raw = Math.max(0, 1 - combinedErr);
    // Gentle ease curve so near-alignment feels responsive
    return Math.round(Math.pow(raw, 0.85) * 100);
  }

  private completeCalibrationLock(): void {
    const s = this.activeCalibration;
    if (!s || s.locked) return;

    s.locked = true;
    s.playerFreq = s.targetFreq;
    s.playerPhase = s.targetPhase;
    s.matchPercent = 100;
    s.lockAnimTimer = 0.72;

    const p = this.pillars[s.pillarId];
    p.status = 'sync';
    p.driftTime = 0;
    p.calibrationsCompleted += 1;
    p.lastLockFlash = 1.0;
    p.conceptSeen = true;

    this.calibrationsCompleted += 1;
    this.score += 250;

    const bonus = s.isTutorial ? 12 : CALIBRATION_BONUS;
    this.addPillarProgress(s.pillarId, bonus);

    this.audio.playLockIn();
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.(18);
    }

    if (s.isTutorial) {
      this.tutorialActive = false;
    }

    this.emit('calibrationLocked', s.pillarId, bonus);
    this.emit('stateChanged');
  }

  private addPillarProgress(pillarId: PillarId, amount: number): void {
    const p = this.pillars[pillarId];
    if (p.status === 'complete') return;

    p.progress = Math.min(100, p.progress + amount);
    const cfg = PILLARS[pillarId];

    // Check Atlas Entry tier unlocks
    for (const entry of cfg.entries) {
      if (p.progress >= entry.threshold && p.unlockedTier < entry.tier) {
        p.unlockedTier = entry.tier;
        this.score += entry.tier * 150;
        this.audio.playDiscovery();
        this.emit('discoveryUnlocked', pillarId, entry.tier);
      }
    }

    if (p.progress >= 100) {
      p.progress = 100;
      p.status = 'complete';
      this.score += 500;
    }
  }

  public step(dt: number): void {
    const safeDt = Math.max(0, Math.min(0.1, dt));
    this.elapsedReal += safeDt;

    // Decay visual lock flashes regardless of pause
    for (const id of PILLAR_ORDER) {
      if (this.pillars[id].lastLockFlash > 0) {
        this.pillars[id].lastLockFlash = Math.max(0, this.pillars[id].lastLockFlash - safeDt * 1.5);
      }
    }

    // Handle calibration lock-hold & celebration timer
    if (this.activeCalibration) {
      const s = this.activeCalibration;
      if (s.locked) {
        s.lockAnimTimer -= safeDt;
        if (s.lockAnimTimer <= 0) {
          this.activeCalibration = null;
          this.emit('stateChanged');
        }
      } else if (s.matchPercent >= LOCK_MATCH_THRESHOLD) {
        s.lockHoldTime += safeDt;
        if (s.lockHoldTime >= LOCK_HOLD_REQUIRED) {
          this.completeCalibrationLock();
        }
      } else {
        s.lockHoldTime = Math.max(0, s.lockHoldTime - safeDt * 2);
      }
    }

    if (this.screen !== 'playing' || this.isTimerPaused) {
      return;
    }

    // Advance mission timer
    this.timeRemaining = Math.max(0, this.timeRemaining - safeDt);

    // Advance in-sync consoles
    let allComplete = true;
    for (const id of PILLAR_ORDER) {
      const p = this.pillars[id];
      if (p.status === 'sync') {
        this.addPillarProgress(id, BASE_SYNC_RATE * safeDt);
      } else if (p.status === 'drifting') {
        p.driftTime += safeDt;
      }
      if (p.status !== 'complete') {
        allComplete = false;
      }
    }

    // Check Victory
    if (allComplete || this.synthesis >= 100) {
      this.finishMission(true);
      return;
    }

    // Check Timeout
    if (this.timeRemaining <= 0) {
      this.finishMission(false);
      return;
    }

    // Periodic rhythmic warning chime when any console is drifting (and not currently calibrating it)
    const driftingList = PILLAR_ORDER.filter((id) => this.pillars[id].status === 'drifting');
    if (driftingList.length > 0) {
      this.alertChimeTimer -= safeDt;
      if (this.alertChimeTimer <= 0) {
        this.alertChimeTimer = 3.2;
        const firstDrifting = driftingList[0];
        if (!this.activeCalibration || this.activeCalibration.pillarId !== firstDrifting) {
          this.audio.playAlert(PILLARS[firstDrifting].index);
        }
      }
    } else {
      this.alertChimeTimer = 1.8;
    }

    // Schedule sensor drifts at a fair, engaging cadence
    const activeIncomplete = PILLAR_ORDER.filter((id) => this.pillars[id].status === 'sync');
    const maxSimultaneousDrifts = this.synthesis > 55 ? 2 : 1;

    if (activeIncomplete.length > 0 && driftingList.length < maxSimultaneousDrifts) {
      this.driftCooldown -= safeDt;
      if (this.driftCooldown <= 0) {
        // Pick a random in-sync console (preferring ones with fewer calibrations so all 4 shine)
        activeIncomplete.sort(
          (a, b) => this.pillars[a].calibrationsCompleted - this.pillars[b].calibrationsCompleted,
        );
        const pool = activeIncomplete.slice(0, Math.min(2, activeIncomplete.length));
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        this.triggerDrift(chosen);

        // Next drift cadence scales gently with progress
        this.driftCooldown = Math.max(5.5, 9.5 - (this.synthesis / 100) * 3.2);
      }
    }
  }

  private finishMission(won: boolean): void {
    this.screen = 'gameover';
    this.won = won;
    this.activeCalibration = null;
    this.conceptModalPillar = null;
    this.tutorialActive = false;
    this.atlasOpen = false;

    if (won) {
      this.score += Math.round(this.timeRemaining * 15);
      this.audio.playVictory();
      this.savedStats.missionsCompleted += 1;
      this.savedStats.bestTimeRemaining = Math.max(
        this.savedStats.bestTimeRemaining,
        Math.round(this.timeRemaining),
      );
    } else {
      this.audio.playTimeout();
    }
    this.savedStats.totalCalibrations += this.calibrationsCompleted;
    void saveState('astrum_cosmic_atlas_stats', this.savedStats);

    this.emit('missionEnded', won);
    this.emit('stateChanged');
  }

  public getElapsedReal(): number {
    return this.elapsedReal;
  }

  public getSnapshot(): GameStateSnapshot {
    const pillarsSnap = {} as GameStateSnapshot['pillars'];
    for (const id of PILLAR_ORDER) {
      const p = this.pillars[id];
      pillarsSnap[id] = {
        progress: Math.round(p.progress * 10) / 10,
        status: p.status,
        unlockedTier: p.unlockedTier,
        calibrationsCompleted: p.calibrationsCompleted,
      };
    }

    return {
      screen: this.screen,
      score: this.score,
      synthesis: Math.round(this.synthesis * 10) / 10,
      timeRemaining: Math.round(this.timeRemaining * 10) / 10,
      totalMissionTime: this.totalMissionTime,
      paused: this.isTimerPaused,
      pauseReason: this.pauseReason,
      won: this.won,
      calibrationsCompleted: this.calibrationsCompleted,
      driftingCount: this.driftingCount,
      activeCalibration: this.activeCalibration?.pillarId ?? null,
      tutorialActive: this.tutorialActive,
      tutorialStepIndex: this.tutorialStepIndex,
      conceptModalPillar: this.conceptModalPillar,
      atlasOpen: this.atlasOpen,
      muted: this.audio.isMuted(),
      pillars: pillarsSnap,
      player: {
        x: 0,
        y: 0,
        role: 'Chief Cosmologist',
      },
      lives: 4 - this.driftingCount,
    };
  }
}
