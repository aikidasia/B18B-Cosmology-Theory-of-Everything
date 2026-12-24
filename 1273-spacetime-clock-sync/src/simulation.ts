import { KM_PER_MICROSECOND, SHIFTS, SLIDER_MAX, SLIDER_MIN } from './shifts';
import type { SatelliteState, SaveData, ShiftConfig, SimState } from './types';

export type SfxEvent =
  | 'tick'
  | 'ui_click'
  | 'lock'
  | 'shift_clear'
  | 'flare_warn'
  | 'flare_static'
  | 'drift_alert';

export interface SimCallbacks {
  onSfx?: (sfx: SfxEvent) => void;
  onSave?: (data: Partial<SaveData>) => void;
}

export class Simulation {
  public state: SimState;
  private callbacks: SimCallbacks;
  private driftAlertCooldown = 0;
  private flareSeed = 1;

  constructor(initialSave: SaveData, callbacks: SimCallbacks = {}) {
    this.callbacks = callbacks;
    this.state = this.createInitialState(initialSave);
    this.loadTitleDemoSatellites();
  }

  private createInitialState(save: SaveData): SimState {
    return {
      screen: 'title',
      shiftIndex: 0,
      shiftNumber: 1,
      score: 0,
      highScore: save.highScore || 0,
      lives: 3,
      integrity: 100,
      timeRemaining: SHIFTS[0].durationSec,
      elapsed: 0,
      paused: false,
      activeSatIndex: 0,
      satellites: [],
      flareActive: false,
      flareWarning: false,
      flareTimer: 0,
      flareCooldown: 15,
      flareIntensity: 0,
      scanlineIntensity: 0.08,
      activePopupQueue: [],
      tutorialStep: 0,
      avgDriftKm: 11.02,
      activeDriftKm: 11.02,
      lockedCount: 0,
      totalSatellites: 1,
      shiftCleared: false,
      shiftClearTimer: 0,
      failReason: '',
      lastLockTime: -10,
    };
  }

  private loadTitleDemoSatellites(): void {
    const cfg = SHIFTS[0];
    this.state.satellites = cfg.satellites.map((s) => ({
      ...s,
      angle: s.initialAngle,
      sliderUs: 0,
      flareOffsetUs: 0,
      locked: false,
      lockCharge: 0,
      clockPhase: 0,
      earthPhase: 0,
      screenX: 0,
      screenY: 0,
    }));
    this.state.totalSatellites = this.state.satellites.length;
  }

  public getCurrentShift(): ShiftConfig {
    return SHIFTS[Math.min(this.state.shiftIndex, SHIFTS.length - 1)];
  }

  public getActiveSatellite(): SatelliteState | null {
    return this.state.satellites[this.state.activeSatIndex] ?? null;
  }

  public getTargetUs(sat: SatelliteState): number {
    return Math.round(sat.grSpeedupUs + sat.srSlowdownUs + sat.flareOffsetUs);
  }

  public getErrorUs(sat: SatelliteState): number {
    return Math.abs(sat.sliderUs - this.getTargetUs(sat));
  }

  public getDriftKm(sat: SatelliteState): number {
    return this.getErrorUs(sat) * KM_PER_MICROSECOND;
  }

  public startNewGame(startShiftIndex = 0, skipTutorial = false): void {
    this.state.score = 0;
    this.state.lives = 3;
    this.state.screen = 'playing';
    this.state.paused = false;
    this.state.failReason = '';
    this.loadShift(startShiftIndex, skipTutorial);
  }

  public retryCurrentShift(): void {
    this.state.lives = 3;
    this.state.screen = 'playing';
    this.state.paused = false;
    this.state.failReason = '';
    this.loadShift(this.state.shiftIndex, true);
  }

  public loadShift(shiftIndex: number, skipPopups = false): void {
    const idx = Math.max(0, Math.min(shiftIndex, SHIFTS.length - 1));
    const cfg = SHIFTS[idx];
    this.state.shiftIndex = idx;
    this.state.shiftNumber = cfg.shiftNumber;
    this.state.integrity = 100;
    this.state.timeRemaining = cfg.durationSec;
    this.state.activeSatIndex = 0;
    this.state.flareActive = false;
    this.state.flareWarning = false;
    this.state.flareTimer = 0;
    this.state.flareCooldown = cfg.hasFlares ? Math.max(6, cfg.flareIntervalSec * 0.65) : 9999;
    this.state.flareIntensity = 0;
    this.state.scanlineIntensity = 0.08;
    this.state.shiftCleared = false;
    this.state.shiftClearTimer = 0;
    this.state.satellites = cfg.satellites.map((s) => ({
      ...s,
      angle: s.initialAngle,
      sliderUs: s.initialSliderUs,
      flareOffsetUs: 0,
      locked: false,
      lockCharge: 0,
      clockPhase: 0,
      earthPhase: 0,
      screenX: 0,
      screenY: 0,
    }));
    this.state.totalSatellites = this.state.satellites.length;
    this.state.activePopupQueue = skipPopups ? [] : [...cfg.introPopups];
    this.state.tutorialStep = !skipPopups && idx === 0 ? 1 : 0;
    this.recomputeMetrics();
  }

  public dismissCurrentPopup(): void {
    if (this.state.activePopupQueue.length === 0) return;
    this.callbacks.onSfx?.('ui_click');
    this.state.activePopupQueue.shift();
    if (this.state.shiftIndex === 0) {
      if (this.state.activePopupQueue.length > 0) {
        this.state.tutorialStep = 4 - this.state.activePopupQueue.length;
      } else {
        this.state.tutorialStep = 0;
        this.callbacks.onSave?.({ tutorialCompleted: true });
      }
    }
  }

  public dismissAllPopups(): void {
    this.state.activePopupQueue = [];
    this.state.tutorialStep = 0;
  }

  public selectSatellite(index: number): void {
    if (index < 0 || index >= this.state.satellites.length) return;
    if (this.state.activeSatIndex !== index) {
      this.state.activeSatIndex = index;
      this.callbacks.onSfx?.('ui_click');
      this.recomputeMetrics();
    }
  }

  public setActiveSlider(value: number, playTick = true): void {
    const sat = this.getActiveSatellite();
    if (!sat || this.state.screen !== 'playing' || this.state.shiftCleared) return;
    const clamped = Math.max(SLIDER_MIN, Math.min(SLIDER_MAX, Math.round(value)));
    if (clamped !== sat.sliderUs) {
      sat.sliderUs = clamped;
      if (playTick) {
        this.callbacks.onSfx?.('tick');
      }
      // If moved outside tolerance while locked, unlock
      const shift = this.getCurrentShift();
      if (sat.locked && this.getErrorUs(sat) > shift.toleranceUs) {
        sat.locked = false;
        sat.lockCharge = 0;
      }
      this.recomputeMetrics();
    }
  }

  public nudgeSlider(delta: number): void {
    const sat = this.getActiveSatellite();
    if (!sat) return;
    this.setActiveSlider(sat.sliderUs + delta, true);
  }

  public tryManualLock(): boolean {
    const sat = this.getActiveSatellite();
    if (!sat || this.state.screen !== 'playing' || this.state.shiftCleared) return false;
    if (this.state.activePopupQueue.length > 0) return false;
    const shift = this.getCurrentShift();
    if (this.getErrorUs(sat) <= shift.toleranceUs && !sat.locked) {
      this.lockSatellite(sat);
      return true;
    }
    this.callbacks.onSfx?.('drift_alert');
    return false;
  }

  private lockSatellite(sat: SatelliteState): void {
    sat.locked = true;
    sat.lockCharge = 1;
    this.state.lastLockTime = this.state.elapsed;
    const flareBonus = this.state.flareActive ? 150 : 0;
    const accuracyBonus = this.getErrorUs(sat) === 0 ? 100 : 50;
    this.state.score += 200 + accuracyBonus + flareBonus;
    if (this.state.score > this.state.highScore) {
      this.state.highScore = this.state.score;
      this.callbacks.onSave?.({ highScore: this.state.highScore });
    }
    this.callbacks.onSfx?.('lock');
    this.recomputeMetrics();

    // Auto-select next unlocked satellite for smooth workflow
    const nextUnlocked = this.state.satellites.findIndex((s) => !s.locked);
    if (nextUnlocked !== -1) {
      this.state.activeSatIndex = nextUnlocked;
    } else {
      // All satellites locked -> Shift Cleared!
      this.completeShift();
    }
  }

  private completeShift(): void {
    this.state.shiftCleared = true;
    this.state.shiftClearTimer = 2.6;
    const timeBonus = Math.round(this.state.timeRemaining * 8);
    const integrityBonus = Math.round(this.state.integrity * 3);
    this.state.score += timeBonus + integrityBonus;
    if (this.state.score > this.state.highScore) {
      this.state.highScore = this.state.score;
    }
    const nextHighest = Math.min(SHIFTS.length, this.state.shiftNumber + 1);
    this.callbacks.onSave?.({
      highScore: this.state.highScore,
      highestShift: nextHighest,
      tutorialCompleted: true,
    });
    this.callbacks.onSfx?.('shift_clear');
  }

  public advanceAfterShiftClear(): void {
    if (this.state.shiftIndex + 1 < SHIFTS.length) {
      this.loadShift(this.state.shiftIndex + 1, false);
    } else {
      this.state.screen = 'victory';
      this.state.shiftCleared = false;
    }
  }

  public triggerSolarFlare(): void {
    const shift = this.getCurrentShift();
    const mag = shift.flareMagnitudeUs > 0 ? shift.flareMagnitudeUs : 6;
    this.state.flareActive = true;
    this.state.flareWarning = false;
    this.state.flareTimer = shift.flareDurationSec > 0 ? shift.flareDurationSec : 7.0;
    this.callbacks.onSfx?.('flare_static');

    // Deterministic alternating flare perturbations across satellites
    this.state.satellites.forEach((sat, idx) => {
      const sign = (this.flareSeed + idx) % 2 === 0 ? 1 : -1;
      const offset = sign * Math.max(3, Math.round(mag * (0.75 + (idx % 2) * 0.25)));
      sat.flareOffsetUs = offset;
      // Break lock on unlocked or randomly perturbed satellites if error exceeds tolerance
      if (sat.locked && this.getErrorUs(sat) > shift.toleranceUs) {
        sat.locked = false;
        sat.lockCharge = 0;
      }
    });
    this.flareSeed += 1;
    this.recomputeMetrics();
  }

  private endSolarFlare(): void {
    this.state.flareActive = false;
    this.state.flareTimer = 0;
    const shift = this.getCurrentShift();
    this.state.flareCooldown = shift.flareIntervalSec;
    this.state.satellites.forEach((sat) => {
      if (sat.locked) {
        // Reward players who locked during the flare by auto-tracking back to nominal
        sat.sliderUs = Math.round(sat.grSpeedupUs + sat.srSlowdownUs);
      }
      sat.flareOffsetUs = 0;
    });
    this.recomputeMetrics();
  }

  public step(dt: number): void {
    const clampedDt = Math.min(Math.max(dt, 0), 0.1);
    this.state.elapsed += clampedDt;

    // Always animate orbital motion even on title/modals for a living canvas
    for (const sat of this.state.satellites) {
      sat.angle = (sat.angle + sat.orbitSpeedRad * clampedDt) % (Math.PI * 2);
      sat.earthPhase = (sat.earthPhase + clampedDt * 1.4) % (Math.PI * 2);
      const err = sat.locked ? 0 : this.getTargetUs(sat) - sat.sliderUs;
      // Visual clock speed difference exaggerated so players see satellite clock running faster/slower
      const rateFactor = 1 + err * 0.014;
      sat.clockPhase = (sat.clockPhase + clampedDt * 1.4 * rateFactor) % (Math.PI * 2);
    }

    if (this.state.screen !== 'playing' || this.state.paused) {
      this.state.flareIntensity = Math.max(0, this.state.flareIntensity - clampedDt * 2);
      this.state.scanlineIntensity = 0.08 + this.state.flareIntensity * 0.82;
      return;
    }

    // Pause shift timer & hazards while educational popup is open
    if (this.state.activePopupQueue.length > 0) {
      this.recomputeMetrics();
      return;
    }

    // Handle post-shift celebration countdown
    if (this.state.shiftCleared) {
      this.state.shiftClearTimer -= clampedDt;
      this.state.flareIntensity = Math.max(0, this.state.flareIntensity - clampedDt * 2.2);
      this.state.scanlineIntensity = 0.08 + this.state.flareIntensity * 0.82;
      if (this.state.shiftClearTimer <= 0) {
        this.advanceAfterShiftClear();
      }
      return;
    }

    const shift = this.getCurrentShift();

    // Shift timer
    this.state.timeRemaining = Math.max(0, this.state.timeRemaining - clampedDt);
    if (this.state.timeRemaining <= 0) {
      this.state.screen = 'gameover';
      this.state.failReason = 'Shift window expired before all atomic clocks were synchronized.';
      return;
    }

    // Solar flare scheduler (Shifts 3-5)
    if (shift.hasFlares) {
      if (this.state.flareActive) {
        this.state.flareTimer -= clampedDt;
        this.state.flareIntensity = Math.min(1, this.state.flareIntensity + clampedDt * 3.5);
        if (this.state.flareTimer <= 0) {
          this.endSolarFlare();
        }
      } else {
        this.state.flareIntensity = Math.max(0, this.state.flareIntensity - clampedDt * 2.0);
        this.state.flareCooldown -= clampedDt;
        if (this.state.flareCooldown <= 2.4 && !this.state.flareWarning) {
          this.state.flareWarning = true;
          this.callbacks.onSfx?.('flare_warn');
        }
        if (this.state.flareCooldown <= 0) {
          this.triggerSolarFlare();
        }
      }
    } else {
      this.state.flareIntensity = Math.max(0, this.state.flareIntensity - clampedDt * 2.0);
    }
    this.state.scanlineIntensity = 0.08 + this.state.flareIntensity * 0.85 + (this.state.flareWarning ? 0.16 : 0);

    // Update lock charge on active satellite and integrity drain
    let totalDriftKm = 0;
    for (const sat of this.state.satellites) {
      const err = this.getErrorUs(sat);
      totalDriftKm += err * KM_PER_MICROSECOND;
      if (!sat.locked) {
        if (err <= shift.toleranceUs) {
          sat.lockCharge = Math.min(1, sat.lockCharge + clampedDt * 0.85);
          if (sat.lockCharge >= 1) {
            this.lockSatellite(sat);
            if (this.state.shiftCleared) return;
          }
        } else {
          sat.lockCharge = Math.max(0, sat.lockCharge - clampedDt * 1.6);
        }
      }
    }

    const avgDrift = totalDriftKm / Math.max(1, this.state.satellites.length);
    // Gentle integrity drain proportional to GPS drift (very forgiving on Shift 1)
    const shiftDrainScale = this.state.shiftNumber === 1 ? 0.18 : 0.28 + this.state.shiftNumber * 0.07;
    if (avgDrift > 0.6) {
      this.state.integrity = Math.max(0, this.state.integrity - avgDrift * shiftDrainScale * clampedDt);
    } else {
      this.state.integrity = Math.min(100, this.state.integrity + 3.0 * clampedDt);
    }

    this.driftAlertCooldown = Math.max(0, this.driftAlertCooldown - clampedDt);
    if (this.state.integrity < 25 && this.driftAlertCooldown <= 0) {
      this.driftAlertCooldown = 4.0;
      this.callbacks.onSfx?.('drift_alert');
    }

    if (this.state.integrity <= 0) {
      this.state.lives -= 1;
      if (this.state.lives <= 0) {
        this.state.screen = 'gameover';
        this.state.failReason = 'Global Nav signal integrity collapsed due to relativistic clock drift.';
        return;
      }
      this.state.integrity = 100;
      this.callbacks.onSfx?.('drift_alert');
    }

    this.recomputeMetrics();
  }

  private recomputeMetrics(): void {
    const sats = this.state.satellites;
    if (sats.length === 0) return;
    let driftSum = 0;
    let locked = 0;
    for (const s of sats) {
      if (s.locked) locked += 1;
      driftSum += this.getDriftKm(s);
    }
    this.state.lockedCount = locked;
    this.state.totalSatellites = sats.length;
    this.state.avgDriftKm = driftSum / sats.length;
    const active = this.getActiveSatellite();
    this.state.activeDriftKm = active ? this.getDriftKm(active) : this.state.avgDriftKm;
  }
}
