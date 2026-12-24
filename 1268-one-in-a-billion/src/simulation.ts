import { EPOCHS, SANDBOX_EPOCH, TUTORIAL_STEPS } from './content';
import { EpochConfig, GameScreen, SimEventCallbacks } from './types';

export class CosmologySim {
  public screen: GameScreen = 'title';
  public paused = false;
  public epochIndex = 0;
  public epoch: EpochConfig = EPOCHS[0];

  // Core physics & balance state
  public beamAngle = 0; // -1 (tilted left/matter heavy) to +1 (tilted right/antimatter heavy)
  public beamAngularVel = 0;
  public matterTemp = 42; // 0..100 (<70 stable, 70..85 warm, >85 overheat)
  public antimatterTemp = 40;
  public stability = 100; // 0..100
  public score = 0;
  public combo = 0;

  // Cosmology readouts
  public photonsCreated = 0; // displayed in millions/billions
  public baryonsSaved = 0;
  public totalBaryonsAllEpochs = 0;
  public cpEta = 0; // target ~6.1 (x 10^-10, ~1 per billion)
  public ratioProgress = 0; // 0..1 convergence toward 10^9 : 1
  public epochProgress = 0; // 0..100

  // Controls & cooldowns
  public trimLeft = false;
  public trimRight = false;
  public coolantCharge = 1; // 0..1
  public cpCharge = 1; // 0..1

  // Tutorial tracking (Epoch 1)
  public tutorialStep = 0; // 0: trim, 1: coolant, 2: observe, 3: done
  private trimHeldTime = 0;
  private coolantUsedCount = 0;

  // Timers & spectrograph history
  public simTime = 0;
  private annihilationAccum = 0;
  private warningCooldown = 0;
  public thermalHistory: Array<{ m: number; a: number }> = [];
  private historyAccum = 0;

  private callbacks: SimEventCallbacks;

  constructor(callbacks: SimEventCallbacks) {
    this.callbacks = callbacks;
    this.seedHistory();
  }

  private seedHistory(): void {
    this.thermalHistory = [];
    for (let i = 0; i < 48; i++) {
      this.thermalHistory.push({ m: 42, a: 40 });
    }
  }

  public startEpoch(index: number, keepScore = false): void {
    const isSandbox = index >= EPOCHS.length;
    this.epochIndex = isSandbox ? EPOCHS.length : Math.max(0, index);
    this.epoch = isSandbox ? SANDBOX_EPOCH : EPOCHS[this.epochIndex];
    this.screen = 'playing';
    this.paused = false;

    if (!keepScore) {
      this.score = 0;
      this.totalBaryonsAllEpochs = 0;
    }

    this.beamAngle = 0;
    this.beamAngularVel = 0;
    this.matterTemp = 44;
    this.antimatterTemp = 42;
    this.stability = 100;
    this.baryonsSaved = 0;
    this.epochProgress = 0;
    this.coolantCharge = 1;
    this.cpCharge = 1;
    this.combo = 0;
    this.annihilationAccum = 0;
    this.warningCooldown = 0;

    if (this.epochIndex === 0) {
      this.photonsCreated = 0;
      this.cpEta = 0;
      this.ratioProgress = 0;
      this.tutorialStep = 0;
      this.trimHeldTime = 0;
      this.coolantUsedCount = 0;
    } else {
      this.tutorialStep = TUTORIAL_STEPS.length;
      if (this.epochIndex === 1) {
        this.cpEta = 0.8;
        this.ratioProgress = 0.12;
      } else if (this.epochIndex === 2) {
        this.cpEta = 3.2;
        this.ratioProgress = 0.52;
      } else if (this.epochIndex === 3) {
        this.cpEta = 4.9;
        this.ratioProgress = 0.78;
      } else {
        this.cpEta = 6.1;
        this.ratioProgress = 1.0;
      }
    }

    this.seedHistory();
  }

  public triggerCoolant(side: 'both' | 'matter' | 'antimatter' = 'both'): boolean {
    if (this.screen !== 'playing' || this.paused) return false;
    if (this.coolantCharge < 0.45) return false;

    if (side === 'both') {
      this.matterTemp = Math.max(24, this.matterTemp - 28);
      this.antimatterTemp = Math.max(24, this.antimatterTemp - 28);
      this.coolantCharge = Math.max(0, this.coolantCharge - 0.72);
    } else if (side === 'matter') {
      this.matterTemp = Math.max(20, this.matterTemp - 36);
      this.coolantCharge = Math.max(0, this.coolantCharge - 0.48);
    } else {
      this.antimatterTemp = Math.max(20, this.antimatterTemp - 36);
      this.coolantCharge = Math.max(0, this.coolantCharge - 0.48);
    }

    this.stability = Math.min(100, this.stability + 4);
    this.coolantUsedCount += 1;
    this.callbacks.onCoolant(side);

    if (this.epochIndex === 0 && this.tutorialStep === 1) {
      this.tutorialStep = 2;
      this.callbacks.onTutorialAdvance(2);
    }
    return true;
  }

  public triggerCpInject(): boolean {
    if (this.screen !== 'playing' || this.paused) return false;
    if (!this.epoch.cpUnlocked) {
      this.callbacks.onCpInject(false, 'Unlocks in Epoch 2 (Sakharov Spark)');
      return false;
    }
    if (this.cpCharge < 0.95) {
      return false;
    }

    const balanced = Math.abs(this.beamAngle) <= 0.42;
    const maxTemp = Math.max(this.matterTemp, this.antimatterTemp);
    const coolEnough = maxTemp < 85;

    if (!balanced) {
      this.cpCharge = 0.55;
      this.combo = 0;
      this.callbacks.onCpInject(false, 'Level the Balance Scale before injecting CP!');
      return false;
    }

    if (!coolEnough) {
      this.cpCharge = 0.55;
      this.combo = 0;
      this.callbacks.onCpInject(false, 'Chamber overheating! Fire Coolant first!');
      return false;
    }

    // Successful Sakharov CP-Violation pulse!
    this.cpCharge = 0;
    const isPerfect = Math.abs(this.beamAngle) <= 0.22 && maxTemp < 70;
    const quality: 'perfect' | 'good' = isPerfect ? 'perfect' : 'good';

    this.baryonsSaved += 1;
    this.totalBaryonsAllEpochs += 1;
    this.combo += 1;
    const pts = (isPerfect ? 250 : 160) + Math.min(150, this.combo * 25);
    this.score += pts;

    // Slight heat kick from high-energy decay pulse
    this.matterTemp = Math.min(100, this.matterTemp + 8);
    this.antimatterTemp = Math.min(100, this.antimatterTemp + 6);
    // Tiny matter-favoring nudge on the scale
    this.beamAngularVel -= 0.14;

    // Converge eta toward 6.1 x 10^-10 (10^9 : 1 photon-to-baryon ratio)
    const targetEta = 6.1;
    this.cpEta = Math.min(targetEta, this.cpEta + (isPerfect ? 0.65 : 0.45));
    this.ratioProgress = Math.min(1, this.cpEta / targetEta);

    if (!this.epoch.isSandbox) {
      const progressPerBaryon = 100 / Math.max(1, this.epoch.targetBaryons);
      this.epochProgress = Math.min(100, this.epochProgress + progressPerBaryon * (isPerfect ? 1.08 : 0.92));
    }

    this.callbacks.onCpInject(true);
    this.callbacks.onBaryonBorn(1, quality);

    if (!this.epoch.isSandbox && this.epochProgress >= 100) {
      this.completeEpoch();
    }
    return true;
  }

  private completeEpoch(): void {
    this.epochProgress = 100;
    this.score += 500;
    this.paused = true;
    this.callbacks.onEpochComplete(this.epoch);
  }

  public step(dt: number): void {
    const clampedDt = Math.min(0.05, Math.max(0, dt));
    this.simTime += clampedDt;

    // Demo animation on title screen
    if (this.screen === 'title') {
      this.beamAngle = Math.sin(this.simTime * 0.9) * 0.14;
      this.matterTemp = 45 + Math.sin(this.simTime * 1.1) * 8;
      this.antimatterTemp = 45 + Math.cos(this.simTime * 1.0) * 8;
      this.annihilationAccum += clampedDt;
      if (this.annihilationAccum >= 0.42) {
        this.annihilationAccum = 0;
        this.callbacks.onAnnihilation(0.7);
      }
      return;
    }

    if (this.screen !== 'playing' || this.paused) {
      return;
    }

    // 1. Recharge Coolant & CP-Violation Injector
    this.coolantCharge = Math.min(1, this.coolantCharge + clampedDt * 0.58);
    this.cpCharge = Math.min(1, this.cpCharge + clampedDt * 0.56);

    // 2. Cosmic plasma turbulence torque + player trim control
    const turb = this.epoch.turbulenceStrength;
    const cosmicDrift =
      (Math.sin(this.simTime * 0.85) * 0.65 +
        Math.sin(this.simTime * 1.95 + 1.4) * 0.42 +
        Math.cos(this.simTime * 0.42) * 0.35) *
      turb;

    let playerTorque = 0;
    if (this.trimLeft) playerTorque -= 2.45;
    if (this.trimRight) playerTorque += 2.45;

    if (this.trimLeft || this.trimRight) {
      this.trimHeldTime += clampedDt;
      if (this.epochIndex === 0 && this.tutorialStep === 0 && this.trimHeldTime >= 0.35) {
        this.tutorialStep = 1;
        // Gently nudge temperature upward so player immediately gets to test Coolant!
        this.matterTemp = Math.max(this.matterTemp, 73);
        this.antimatterTemp = Math.max(this.antimatterTemp, 71);
        this.callbacks.onTutorialAdvance(1);
      }
    }

    // Mild self-centering spring + damping so fulcrum feels physical and tactile
    const spring = -this.beamAngle * 0.9;
    const accel = cosmicDrift + playerTorque + spring;
    this.beamAngularVel += accel * clampedDt;
    this.beamAngularVel *= Math.exp(-3.1 * clampedDt);
    this.beamAngle = Math.max(-1, Math.min(1, this.beamAngle + this.beamAngularVel * clampedDt));

    // 3. Annihilation rate & photon bursts
    const balanceQuality = Math.max(0, 1 - Math.abs(this.beamAngle) / 0.55);
    const annihInterval = 0.24 + (1 - balanceQuality) * 0.45;
    this.annihilationAccum += clampedDt;
    if (this.annihilationAccum >= annihInterval) {
      this.annihilationAccum = 0;
      const intensity = 0.45 + balanceQuality * 0.55;
      this.photonsCreated += Math.round(120 + balanceQuality * 240);
      this.score += Math.round(5 + balanceQuality * 10);
      this.callbacks.onAnnihilation(intensity);
    }

    // 4. Chamber Thermal Dynamics
    const baseHeat = this.epoch.heatRate * (0.55 + balanceQuality * 0.55);
    const leftBias = this.beamAngle < 0 ? 1 + Math.abs(this.beamAngle) * 0.7 : 0.85;
    const rightBias = this.beamAngle > 0 ? 1 + Math.abs(this.beamAngle) * 0.7 : 0.85;

    // Natural gentle radiative cooling toward ambient 32
    const mCool = (this.matterTemp - 32) * 0.14;
    const aCool = (this.antimatterTemp - 32) * 0.14;

    this.matterTemp = Math.max(20, Math.min(100, this.matterTemp + (baseHeat * leftBias - mCool) * clampedDt));
    this.antimatterTemp = Math.max(20, Math.min(100, this.antimatterTemp + (baseHeat * rightBias - aCool) * clampedDt));

    // 5. Thermal warnings & Containment Stability
    this.warningCooldown = Math.max(0, this.warningCooldown - clampedDt);
    const mOverheat = this.matterTemp >= 85;
    const aOverheat = this.antimatterTemp >= 85;
    const extremeTilt = Math.abs(this.beamAngle) >= 0.78;

    let stabilityDelta = 0;
    if (mOverheat) stabilityDelta -= 8.5;
    if (aOverheat) stabilityDelta -= 8.5;
    if (extremeTilt) stabilityDelta -= 7.5;

    if (!mOverheat && !aOverheat && !extremeTilt && balanceQuality > 0.4) {
      stabilityDelta += 4.2; // Steady recovery when well-managed
    }

    this.stability = Math.max(0, Math.min(100, this.stability + stabilityDelta * clampedDt));

    if ((mOverheat || aOverheat) && this.warningCooldown <= 0) {
      this.warningCooldown = 2.6;
      this.callbacks.onThermalWarning(this.matterTemp >= this.antimatterTemp ? 'matter' : 'antimatter');
    }

    // Epoch 1 (Tutorial / Annihilation Observation) advances smoothly when balanced & stable
    if (this.epochIndex === 0 && !this.epoch.isSandbox) {
      if (this.tutorialStep >= 2 && balanceQuality > 0.35 && !mOverheat && !aOverheat) {
        this.epochProgress = Math.min(100, this.epochProgress + clampedDt * 13.5);
        if (this.epochProgress >= 100) {
          this.tutorialStep = 3;
          this.completeEpoch();
        }
      }
    }

    // Record thermal spectrograph samples at ~12 Hz
    this.historyAccum += clampedDt;
    if (this.historyAccum >= 0.085) {
      this.historyAccum = 0;
      this.thermalHistory.push({ m: this.matterTemp, a: this.antimatterTemp });
      if (this.thermalHistory.length > 48) {
        this.thermalHistory.shift();
      }
    }

    // Failure condition: Thermal Quench (skip in Sandbox mode)
    if (!this.epoch.isSandbox && this.stability <= 0) {
      this.screen = 'gameover';
      this.paused = true;
      const reason =
        mOverheat || aOverheat
          ? 'Containment lost due to chamber overheating! Use Cryo-Coolant when temperatures enter the amber/red zone.'
          : 'Balance fulcrum tipped past magnetic containment limits! Keep Matter and Antimatter streams trimmed.';
      this.callbacks.onGameOver(reason);
    }
  }

  public getFormattedRatio(): string {
    if (this.baryonsSaved === 0 && this.epochIndex === 0) {
      return '∞ : 1 (Pure Light)';
    }
    if (this.ratioProgress >= 0.96) {
      return '10⁹ : 1 (LOCKED!)';
    }
    const approxBillions = Math.max(1, Math.round(1 / Math.max(0.08, this.ratioProgress)));
    return `${approxBillions}×10⁹ : 1`;
  }
}
