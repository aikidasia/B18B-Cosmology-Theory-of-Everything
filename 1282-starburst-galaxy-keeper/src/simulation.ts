import EventEmitter from 'eventemitter3';
import {
  ConceptId,
  EraId,
  GasPocket,
  NurseryBurst,
  SimState,
  SpectrumMode,
  TelemetryData,
} from './types';

export interface SimEvents {
  stateChanged: (state: SimState) => void;
  conceptUnlocked: (concept: ConceptId) => void;
  starbirth: (burst: NurseryBurst) => void;
  blowout: () => void;
  tidalStart: () => void;
  sifted: (diskX: number, diskY: number, amount: number) => void;
  alert: (message: string, level: 'info' | 'warn' | 'danger') => void;
  victory: () => void;
  gameover: (reason: string) => void;
}

const TARGET_MYR = 1000; // 1.00 Billion Years (1.00 Gyr)

export class GalaxySimulation extends EventEmitter<SimEvents> {
  public state: SimState;
  private nextPocketId = 1;
  private nextBurstId = 1;
  private pocketSpawnTimer = 0;
  private tidalCycleTimer = 0;
  private tidalActiveDuration = 0;
  private tidalCooldown = 14;
  private lastAlertCooldown = 0;
  private endlessMode = false;

  constructor(highScore = 0) {
    super();
    this.state = this.createInitialState(highScore);
  }

  private createInitialState(highScore: number): SimState {
    const initial: SimState = {
      screen: 'title',
      paused: false,
      simSpeed: 1,
      spectrum: 'visible',
      era: 'prologue',
      myr: 0,
      targetMyr: TARGET_MYR,
      gasInflow: 32,
      gasPressure: 34,
      starburstRate: 28,
      supernovaFeedback: 20,
      stability: 100,
      score: 0,
      highScore,
      starsBornMillions: 0,
      blowoutCount: 0,
      siftedGasTotal: 0,
      nurseriesTriggered: 0,
      tidalIntensity: 0,
      tidalOrbitPhase: 0,
      blowoutTimer: 0,
      quenchedTimer: 0,
      nurseryCooldown: 0,
      sifterActive: false,
      sifterDiskX: 0,
      sifterDiskY: 0,
      prologueStep: 0,
      prologueProgress: 0,
      activeConcept: null,
      unlockedConcepts: ['gas_inflow'],
      gasPockets: [],
      nurseryBursts: [],
      telemetry: this.computeTelemetry('visible', 28, 34, 20),
      alertMessage: 'Welcome to M82 Observatory — Ready to begin cosmic simulation.',
      alertLevel: 'info',
      endReason: '',
    };
    return initial;
  }

  public startNewGame(skipPrologue = false): void {
    const prevHigh = this.state.highScore;
    this.state = this.createInitialState(prevHigh);
    this.state.screen = 'playing';
    this.endlessMode = false;
    this.nextPocketId = 1;
    this.nextBurstId = 1;
    this.pocketSpawnTimer = 1.2;
    this.tidalCycleTimer = 0;
    this.tidalActiveDuration = 0;
    this.tidalCooldown = 12;
    this.lastAlertCooldown = 0;

    if (skipPrologue) {
      this.state.prologueStep = 4;
      this.state.era = 'tidal_graze';
      this.state.myr = 150;
      this.state.gasInflow = 50;
      this.state.gasPressure = 48;
      this.state.unlockedConcepts = [
        'gas_inflow',
        'stellar_nursery',
        'magnetic_sifter',
        'spectrum_view',
      ];
      this.setAlert('Simulation live! Balance gas inflow, nurseries, and superwinds.', 'info');
    } else {
      this.state.prologueStep = 0;
      this.state.era = 'prologue';
      this.state.gasInflow = 22;
      this.state.gasPressure = 28;
      this.setAlert('Guided Prologue: Raise Gas Inflow to bring Gas Pressure into 40–65%.', 'info');
    }

    // Seed two gentle starting gas pockets along the disk
    this.spawnGasPocket(-0.35, 0.05, false, 35);
    this.spawnGasPocket(0.32, -0.06, false, 38);

    this.emit('stateChanged', this.state);
  }

  public continueEndless(): void {
    if (this.state.screen !== 'victory') return;
    this.endlessMode = true;
    this.state.screen = 'playing';
    this.state.era = 'endless';
    this.state.paused = false;
    this.setAlert('Endless Observatory Mode active — keep the cosmic cycle thriving!', 'info');
    this.emit('stateChanged', this.state);
  }

  public skipPrologue(): void {
    if (this.state.screen !== 'playing' || this.state.prologueStep >= 4) return;
    this.state.prologueStep = 4;
    this.state.era = 'tidal_graze';
    if (this.state.myr < 150) this.state.myr = 150;
    for (const c of ['gas_inflow', 'stellar_nursery', 'magnetic_sifter', 'spectrum_view'] as ConceptId[]) {
      if (!this.state.unlockedConcepts.includes(c)) {
        this.state.unlockedConcepts.push(c);
      }
    }
    this.state.activeConcept = null;
    this.setAlert('Prologue complete! Watch for companion galaxy M81 approaching.', 'info');
    this.emit('stateChanged', this.state);
  }

  public setPaused(paused: boolean): void {
    this.state.paused = paused;
    this.emit('stateChanged', this.state);
  }

  public togglePause(): boolean {
    if (this.state.screen !== 'playing') return this.state.paused;
    this.state.paused = !this.state.paused;
    this.emit('stateChanged', this.state);
    return this.state.paused;
  }

  public setSimSpeed(speed: 1 | 2): void {
    this.state.simSpeed = speed;
    this.emit('stateChanged', this.state);
  }

  public setGasInflow(val: number): void {
    this.state.gasInflow = Math.max(0, Math.min(100, Math.round(val)));
    this.emit('stateChanged', this.state);
  }

  public nudgeGasInflow(delta: number): void {
    this.setGasInflow(this.state.gasInflow + delta);
  }

  public setSpectrum(mode: SpectrumMode): void {
    if (this.state.spectrum === mode) return;
    this.state.spectrum = mode;
    this.state.telemetry = this.computeTelemetry(
      mode,
      this.state.starburstRate,
      this.state.gasPressure,
      this.state.supernovaFeedback
    );
    if (this.state.screen === 'playing' && this.state.prologueStep === 3) {
      this.advancePrologueStep();
    }
    this.emit('stateChanged', this.state);
  }

  public setSifter(active: boolean, diskX = 0, diskY = 0): void {
    this.state.sifterActive = active;
    this.state.sifterDiskX = Math.max(-1.15, Math.min(1.15, diskX));
    this.state.sifterDiskY = Math.max(-0.85, Math.min(0.85, diskY));
  }

  public dismissConcept(): void {
    if (!this.state.activeConcept) return;
    this.state.activeConcept = null;
    this.emit('stateChanged', this.state);
  }

  public unlockAndShowConcept(concept: ConceptId): void {
    if (!this.state.unlockedConcepts.includes(concept)) {
      this.state.unlockedConcepts.push(concept);
      this.state.activeConcept = concept;
      this.emit('conceptUnlocked', concept);
      this.emit('stateChanged', this.state);
    }
  }

  public triggerNursery(targetDiskX?: number, targetDiskY?: number): boolean {
    if (this.state.screen !== 'playing' || this.state.paused || this.state.activeConcept) {
      return false;
    }
    if (this.state.nurseryCooldown > 0) return false;
    if (this.state.quenchedTimer > 0) {
      this.setAlert('Galaxy is temporarily quenched! Refill gas inflow before igniting nurseries.', 'warn');
      return false;
    }
    if (this.state.gasPressure < 16) {
      this.setAlert('Gas Pressure too low to ignite a Stellar Nursery — raise Gas Inflow!', 'warn');
      return false;
    }

    // Consume nearest gas pocket if available
    let burstX = targetDiskX ?? (Math.random() * 1.1 - 0.55);
    let burstY = targetDiskY ?? (Math.random() * 0.24 - 0.12);
    let pocketBonus = 0;

    if (this.state.gasPockets.length > 0) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < this.state.gasPockets.length; i++) {
        const p = this.state.gasPockets[i];
        const d =
          targetDiskX !== undefined
            ? Math.hypot(p.diskX - targetDiskX, p.diskY - (targetDiskY ?? 0))
            : Math.abs(p.diskX);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      if (targetDiskX === undefined || bestDist < 0.45) {
        const pocket = this.state.gasPockets[bestIdx];
        burstX = pocket.diskX;
        burstY = pocket.diskY;
        pocketBonus = pocket.amount * 0.22;
        this.state.gasPockets.splice(bestIdx, 1);
      }
    }

    const gasUsed = Math.min(this.state.gasPressure - 8, 12 + pocketBonus * 0.35);
    this.state.gasPressure = Math.max(6, this.state.gasPressure - gasUsed);
    this.state.starburstRate = Math.min(100, this.state.starburstRate + 16 + pocketBonus * 0.45);
    this.state.supernovaFeedback = Math.min(100, this.state.supernovaFeedback + 7.5 + pocketBonus * 0.15);
    this.state.starsBornMillions += 4.5 + pocketBonus * 0.25;
    this.state.nurseriesTriggered += 1;
    this.state.nurseryCooldown = 1.65;
    this.addScore(Math.round(90 + pocketBonus * 4));

    const burst: NurseryBurst = {
      id: this.nextBurstId++,
      diskX: burstX,
      diskY: burstY,
      age: 0,
      duration: 2.2,
      intensity: 1 + pocketBonus * 0.02,
    };
    this.state.nurseryBursts.push(burst);
    this.emit('starbirth', burst);

    if (this.state.prologueStep === 1) {
      this.advancePrologueStep();
    }

    if (this.state.prologueStep >= 4 && this.state.starburstRate >= 64) {
      this.unlockAndShowConcept('starburst');
    }

    this.emit('stateChanged', this.state);
    return true;
  }

  private advancePrologueStep(): void {
    const prev = this.state.prologueStep;
    this.state.prologueStep = prev + 1;
    this.state.prologueProgress = 0;

    if (this.state.prologueStep === 1) {
      if (!this.state.unlockedConcepts.includes('stellar_nursery')) {
        this.state.unlockedConcepts.push('stellar_nursery');
      }
      this.setAlert('Great! Now click "Ignite Nursery" (or press SPACE) to birth newborn stars.', 'info');
    } else if (this.state.prologueStep === 2) {
      if (!this.state.unlockedConcepts.includes('magnetic_sifter')) {
        this.state.unlockedConcepts.push('magnetic_sifter');
      }
      // Spawn a prominent rogue pocket so the player has something clear to sift
      this.spawnGasPocket(0.18, 0.0, true, 68);
      this.spawnGasPocket(-0.24, 0.04, true, 62);
      this.state.gasPressure = Math.max(this.state.gasPressure, 64);
      this.setAlert('Now click/touch and drag across the galaxy disk to sift rogue gas safely away!', 'info');
    } else if (this.state.prologueStep === 3) {
      if (!this.state.unlockedConcepts.includes('spectrum_view')) {
        this.state.unlockedConcepts.push('spectrum_view');
      }
      this.setAlert('Awesome! Try switching the Telescope Spectrum (Infrared or X-Ray / H-α) at the top.', 'info');
    } else if (this.state.prologueStep >= 4) {
      this.state.era = 'tidal_graze';
      this.state.myr = Math.max(this.state.myr, 150);
      this.tidalCooldown = 5.5;
      this.setAlert('Prologue complete! Companion galaxy M81 is entering tidal range—stay balanced!', 'info');
      this.unlockAndShowConcept('spectrum_view');
    }
  }

  public step(rawDt: number): void {
    const dt = Math.min(Math.max(rawDt, 0), 0.1);
    if (dt <= 0) return;

    // Gentle ambient title animation
    if (this.state.screen === 'title') {
      const t = performance.now() * 0.0005;
      this.state.gasPressure = 42 + Math.sin(t) * 10;
      this.state.starburstRate = 48 + Math.cos(t * 0.8) * 12;
      this.state.supernovaFeedback = 38 + Math.sin(t * 1.1 + 1) * 14;
      this.state.tidalOrbitPhase = (this.state.tidalOrbitPhase + dt * 0.03) % 1;
      this.updateBursts(dt);
      return;
    }

    if (this.state.screen !== 'playing' || this.state.paused || this.state.activeConcept) {
      return;
    }

    const simDt = dt * this.state.simSpeed;
    this.lastAlertCooldown = Math.max(0, this.lastAlertCooldown - dt);
    this.state.nurseryCooldown = Math.max(0, this.state.nurseryCooldown - simDt);

    // 1. Cosmic timescale progression (1000 Myr ~ 115s at 1x after prologue)
    const myrRate = this.state.prologueStep < 4 ? 2.2 : 8.2;
    this.state.myr += simDt * myrRate;

    // Update Era
    if (this.state.prologueStep < 4) {
      this.state.era = 'prologue';
    } else if (this.endlessMode) {
      this.state.era = 'endless';
    } else if (this.state.myr < 450) {
      this.state.era = 'tidal_graze';
    } else if (this.state.myr < 750) {
      this.state.era = 'peak_starburst';
    } else {
      this.state.era = 'equilibrium';
    }

    // 2. Tidal Gravity encounters with passing companion galaxy M81
    if (this.state.prologueStep >= 4) {
      this.updateTidalEncounters(simDt);
    } else {
      this.state.tidalIntensity = Math.max(0, this.state.tidalIntensity - simDt * 0.5);
    }

    // 3. Magnetic Sifter draining rogue gas & pressure
    if (this.state.sifterActive) {
      this.applyMagneticSifter(simDt);
    }

    // 4. Spawn & animate Gas Pockets
    this.updateGasPockets(simDt);

    // 5. Core galactic ecology differential equations
    const tidalBoost = this.state.tidalIntensity * (this.state.era === 'equilibrium' ? 24 : 18);
    const pocketPressure = this.state.gasPockets.reduce((acc, p) => acc + (p.rogue ? 0.045 : 0.015) * p.amount, 0);

    // Gas inflow fills gas pressure; starburst consumes gas; superwinds expel gas
    const inflowRate = (this.state.gasInflow - 36) * 0.22 + tidalBoost * 0.36 + pocketPressure * 0.18;
    const starConsumption = this.state.starburstRate * 0.085;
    const windExpulsion =
      this.state.blowoutTimer > 0
        ? 18.5
        : Math.max(0, this.state.supernovaFeedback - 45) * 0.14;

    this.state.gasPressure = this.clamp(
      this.state.gasPressure + (inflowRate - starConsumption - windExpulsion) * simDt,
      0,
      100
    );

    // Starburst rate responds to gas pressure unless quenched
    if (this.state.quenchedTimer > 0) {
      this.state.quenchedTimer = Math.max(0, this.state.quenchedTimer - simDt);
      this.state.starburstRate = this.clamp(this.state.starburstRate - 14 * simDt, 4, 100);
    } else if (this.state.blowoutTimer > 0) {
      // Runaway starbirth spike during blowout!
      this.state.starburstRate = this.clamp(this.state.starburstRate + 16 * simDt, 0, 100);
    } else {
      const targetStarburst = this.clamp(this.state.gasPressure * 1.05, 5, 92);
      const deltaSB = (targetStarburst - this.state.starburstRate) * 0.32;
      this.state.starburstRate = this.clamp(this.state.starburstRate + deltaSB * simDt, 2, 100);
    }

    // Supernova feedback lags behind starburst rate and spikes when pressure > 75%
    const feedbackDrive =
      this.state.starburstRate * 0.85 + Math.max(0, this.state.gasPressure - 72) * 1.35;
    const feedbackDecay = this.state.blowoutTimer > 0 ? 0.15 : 0.42;
    this.state.supernovaFeedback = this.clamp(
      this.state.supernovaFeedback + (feedbackDrive - this.state.supernovaFeedback) * feedbackDecay * simDt,
      4,
      100
    );

    // Stars born counter (M82 real-scale ~10 solar masses/yr -> millions per Myr)
    this.state.starsBornMillions += (this.state.starburstRate * 0.085) * simDt;

    // 6. Supernova Blowout & Quenching trigger
    if (this.state.blowoutTimer > 0) {
      this.state.blowoutTimer = Math.max(0, this.state.blowoutTimer - simDt);
      this.state.stability = this.clamp(this.state.stability - 4.8 * simDt, 0, 100);
      if (this.state.blowoutTimer === 0) {
        // After blowout finishes, galaxy enters brief quenching!
        this.state.quenchedTimer = 5.5;
        this.state.gasPressure = Math.min(this.state.gasPressure, 26);
        this.setAlert('Superwinds expelled core gas — Starbirth Quenched! Gently refill gas inflow.', 'warn');
        if (this.state.prologueStep >= 4) {
          this.unlockAndShowConcept('quenching');
        }
      }
    } else if (
      this.state.prologueStep >= 4 &&
      (this.state.gasPressure >= 87 || this.state.supernovaFeedback >= 88)
    ) {
      this.triggerSupernovaBlowout();
    }

    // Educational triggers during main game
    if (this.state.prologueStep >= 4) {
      if (this.state.supernovaFeedback >= 58 && !this.state.unlockedConcepts.includes('supernova_feedback')) {
        this.unlockAndShowConcept('supernova_feedback');
      } else if (this.state.starburstRate >= 66 && !this.state.unlockedConcepts.includes('starburst')) {
        this.unlockAndShowConcept('starburst');
      } else if (this.state.gasPressure >= 76 && this.lastAlertCooldown <= 0) {
        this.setAlert('Crimson Core Glare! Gas Pressure peaking — sift rogue gas or lower Inflow!', 'danger');
        this.lastAlertCooldown = 4.5;
      }
    }

    // 7. Ecosystem Stability & Score calculation
    const healthyPressure = this.state.gasPressure >= 28 && this.state.gasPressure <= 76;
    const healthyStarburst = this.state.starburstRate >= 25 && this.state.starburstRate <= 84;
    const healthyFeedback = this.state.supernovaFeedback <= 78;

    if (this.state.prologueStep < 4) {
      // Gentle safety net during guided prologue
      this.state.stability = Math.max(85, this.state.stability);
      this.state.gasPressure = Math.min(78, this.state.gasPressure);
      this.updatePrologueChecks(simDt);
    } else {
      if (healthyPressure && healthyStarburst && healthyFeedback && this.state.blowoutTimer <= 0) {
        this.state.stability = this.clamp(this.state.stability + 2.4 * simDt, 0, 100);
        this.addScore(Math.round((14 + this.state.starburstRate * 0.35) * simDt));
      } else {
        let drain = 0;
        if (this.state.gasPressure < 14) drain += 3.8;
        if (this.state.gasPressure > 80) drain += 4.2;
        if (this.state.starburstRate < 12) drain += 3.2;
        if (this.state.supernovaFeedback > 80) drain += 3.5;
        this.state.stability = this.clamp(this.state.stability - drain * simDt, 0, 100);
        if (this.state.starburstRate >= 20) {
          this.addScore(Math.round(this.state.starburstRate * 0.12 * simDt));
        }
      }
    }

    // 8. Update bursts & real-world astronomy telemetry
    this.updateBursts(simDt);
    this.state.telemetry = this.computeTelemetry(
      this.state.spectrum,
      this.state.starburstRate,
      this.state.gasPressure,
      this.state.supernovaFeedback
    );

    // 9. Win / Loss conditions
    if (!this.endlessMode && this.state.myr >= this.state.targetMyr && this.state.prologueStep >= 4) {
      this.state.myr = this.state.targetMyr;
      this.state.screen = 'victory';
      this.addScore(Math.round(this.state.stability * 25));
      if (!this.state.unlockedConcepts.includes('equilibrium')) {
        this.state.unlockedConcepts.push('equilibrium');
      }
      this.emit('victory');
      this.emit('stateChanged', this.state);
      return;
    }

    if (this.state.stability <= 0) {
      this.state.stability = 0;
      this.state.screen = 'gameover';
      this.state.endReason =
        this.state.gasPressure < 20
          ? 'The galactic core ran dry and star formation went permanently dormant.'
          : 'Unchecked supernova blowouts stripped the galaxy of its star-forming gas.';
      this.emit('gameover', this.state.endReason);
      this.emit('stateChanged', this.state);
      return;
    }

    this.emit('stateChanged', this.state);
  }

  private updatePrologueChecks(simDt: number): void {
    if (this.state.prologueStep === 0) {
      if (this.state.gasPressure >= 40 && this.state.gasPressure <= 68) {
        this.state.prologueProgress = Math.min(1, this.state.prologueProgress + simDt * 0.65);
        if (this.state.prologueProgress >= 1) {
          this.advancePrologueStep();
        }
      }
    }
  }

  private updateTidalEncounters(simDt: number): void {
    this.tidalCycleTimer += simDt;
    if (this.tidalActiveDuration > 0) {
      this.tidalActiveDuration = Math.max(0, this.tidalActiveDuration - simDt);
      this.state.tidalOrbitPhase = Math.min(1, this.state.tidalOrbitPhase + simDt / 16);
      // Smooth bell curve intensity across the flyby
      this.state.tidalIntensity = Math.sin(this.state.tidalOrbitPhase * Math.PI);
      if (this.tidalActiveDuration === 0) {
        this.state.tidalIntensity = 0;
        this.tidalCooldown = this.state.era === 'equilibrium' ? 11 : 15;
        this.setAlert('M81 is receding — tidal gravity surge easing.', 'info');
      }
    } else {
      this.tidalCooldown -= simDt;
      if (this.tidalCooldown <= 0) {
        this.tidalActiveDuration = 16;
        this.state.tidalOrbitPhase = 0;
        this.state.tidalIntensity = 0.1;
        this.setAlert('Tidal Gravity Surge! Companion galaxy M81 is grazing close!', 'warn');
        this.emit('tidalStart');
        this.unlockAndShowConcept('tidal_gravity');
        // Spawn a wave of dense rogue gas pockets
        this.spawnGasPocket(-0.45, 0.06, true, 65);
        this.spawnGasPocket(0.42, -0.05, true, 68);
      }
    }
  }

  private applyMagneticSifter(simDt: number): void {
    // Sifting directly cools nearby gas pressure
    const baseDrain = 13.5 * simDt;
    this.state.gasPressure = Math.max(4, this.state.gasPressure - baseDrain);
    this.state.siftedGasTotal += baseDrain;

    let drainedPocket = false;
    for (let i = this.state.gasPockets.length - 1; i >= 0; i--) {
      const p = this.state.gasPockets[i];
      const dist = Math.hypot(p.diskX - this.state.sifterDiskX, p.diskY - this.state.sifterDiskY);
      if (dist < 0.34) {
        const pull = 58 * simDt;
        p.amount -= pull;
        this.state.gasPressure = Math.max(4, this.state.gasPressure - pull * 0.14);
        this.state.siftedGasTotal += pull * 0.4;
        drainedPocket = true;
        this.emit('sifted', p.diskX, p.diskY, pull);
        if (p.amount <= 4) {
          this.state.gasPockets.splice(i, 1);
          this.addScore(45);
        }
      }
    }

    if (!drainedPocket) {
      this.emit('sifted', this.state.sifterDiskX, this.state.sifterDiskY, baseDrain);
    }

    if (this.state.prologueStep === 2) {
      this.state.prologueProgress = Math.min(
        1,
        this.state.prologueProgress + simDt * (drainedPocket ? 0.65 : 0.35)
      );
      if (this.state.prologueProgress >= 1) {
        this.advancePrologueStep();
      }
    }
  }

  private updateGasPockets(simDt: number): void {
    this.pocketSpawnTimer -= simDt;
    const maxPockets = this.state.tidalIntensity > 0.25 ? 7 : 5;
    if (this.pocketSpawnTimer <= 0 && this.state.gasPockets.length < maxPockets) {
      const isRogue =
        this.state.prologueStep >= 2 &&
        (this.state.gasPressure > 60 || this.state.tidalIntensity > 0.3 || Math.random() < 0.35);
      const diskX = (Math.random() * 1.44 - 0.72);
      const diskY = (Math.random() * 0.22 - 0.11);
      this.spawnGasPocket(diskX, diskY, isRogue, isRogue ? 58 + Math.random() * 22 : 34 + Math.random() * 20);
      this.pocketSpawnTimer = this.state.tidalIntensity > 0.25 ? 2.4 : 4.2;
    }

    for (const p of this.state.gasPockets) {
      p.phase += simDt * 2.4;
      // Gentle inward gravitational drift toward the core
      p.diskX *= 1 - 0.04 * simDt;
      if (this.state.gasInflow > 55) {
        p.amount = Math.min(p.maxAmount, p.amount + 3.2 * simDt);
      }
    }
  }

  private spawnGasPocket(diskX: number, diskY: number, rogue: boolean, amount: number): void {
    this.state.gasPockets.push({
      id: this.nextPocketId++,
      diskX,
      diskY,
      amount,
      maxAmount: Math.max(amount, rogue ? 85 : 60),
      rogue,
      phase: Math.random() * Math.PI * 2,
    });
  }

  private triggerSupernovaBlowout(): void {
    this.state.blowoutTimer = 4.6;
    this.state.blowoutCount += 1;
    this.state.supernovaFeedback = 98;
    this.state.starburstRate = Math.min(100, this.state.starburstRate + 22);
    // Spawn 2 runaway starbirth bursts in the core
    for (let i = 0; i < 2; i++) {
      const burst: NurseryBurst = {
        id: this.nextBurstId++,
        diskX: (i === 0 ? -0.14 : 0.14) + (Math.random() * 0.1 - 0.05),
        diskY: Math.random() * 0.08 - 0.04,
        age: 0,
        duration: 2.0,
        intensity: 1.5,
      };
      this.state.nurseryBursts.push(burst);
      this.emit('starbirth', burst);
    }
    this.setAlert('SUPERNOVA BLOWOUT! Crimson bipolar superwinds erupting from the core!', 'danger');
    this.emit('blowout');
    this.unlockAndShowConcept('bipolar_superwind');
  }

  private updateBursts(dt: number): void {
    for (let i = this.state.nurseryBursts.length - 1; i >= 0; i--) {
      const b = this.state.nurseryBursts[i];
      b.age += dt;
      if (b.age >= b.duration) {
        this.state.nurseryBursts.splice(i, 1);
      }
    }
  }

  private computeTelemetry(
    spectrum: SpectrumMode,
    starburstRate: number,
    gasPressure: number,
    feedback: number
  ): TelemetryData {
    const sfr = +(0.6 + (starburstRate / 100) * 11.4).toFixed(1); // up to 12.0 M☉/yr (M82 real-scale!)
    const temp = +(1.2 + (feedback / 100) * 8.6 + (gasPressure > 75 ? 2.4 : 0)).toFixed(1);
    const wind = Math.round(280 + (feedback / 100) * 1350);
    const gasReserve = +(0.4 + (gasPressure / 100) * 2.8).toFixed(2);

    if (spectrum === 'infrared') {
      return {
        bandpassLabel: 'MID-INFRARED · DUST & H₂ GAS',
        wavelength: '3.6 – 24 μm',
        observatoryRef: 'JWST / Spitzer Mode',
        sfrSolarMassPerYr: sfr,
        coreTempMK: temp,
        windVelocityKmS: wind,
        gasReserveBillionM: gasReserve,
      };
    }
    if (spectrum === 'xray') {
      return {
        bandpassLabel: 'X-RAY & H-α · SUPERWIND PLASMA',
        wavelength: '0.5 – 7 keV / 656 nm',
        observatoryRef: 'Chandra / H-α Mode',
        sfrSolarMassPerYr: sfr,
        coreTempMK: temp,
        windVelocityKmS: wind,
        gasReserveBillionM: gasReserve,
      };
    }
    return {
      bandpassLabel: 'VISIBLE OPTICAL · STARLIGHT & H-α',
      wavelength: '400 – 700 nm',
      observatoryRef: 'Hubble Optical Mode',
      sfrSolarMassPerYr: sfr,
      coreTempMK: temp,
      windVelocityKmS: wind,
      gasReserveBillionM: gasReserve,
    };
  }

  private setAlert(message: string, level: 'info' | 'warn' | 'danger'): void {
    this.state.alertMessage = message;
    this.state.alertLevel = level;
    this.emit('alert', message, level);
  }

  private addScore(points: number): void {
    if (points <= 0) return;
    this.state.score += points;
    if (this.state.score > this.state.highScore) {
      this.state.highScore = this.state.score;
    }
  }

  private clamp(v: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, v));
  }
}
