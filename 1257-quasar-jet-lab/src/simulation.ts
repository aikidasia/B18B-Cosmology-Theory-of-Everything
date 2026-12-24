import EventEmitter from 'eventemitter3';
import { ANGLE_PRESETS, MISSIONS, RANKS, TUTORIAL_STEPS } from './content';
import type { ConceptId, HazardType, SaveData, SimState, ViewingMode } from './types';

export interface SimEvents {
  state_changed: (state: SimState) => void;
  jet_launch: (power: number) => void;
  galaxy_feedback: (count: number) => void;
  hazard_start: (hazard: HazardType) => void;
  hazard_clear: (hazard: HazardType) => void;
  angle_change: (mode: ViewingMode, angleDeg: number) => void;
  mission_complete: (title: string, reward: number) => void;
  concept_discovered: (conceptId: ConceptId) => void;
  tutorial_step: (stepIndex: number) => void;
  tutorial_done: () => void;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export class AGNSimulation extends EventEmitter<SimEvents> {
  public state: SimState;
  private hadSpikeBefore = false;

  constructor(saved?: Partial<SaveData>) {
    super();
    this.state = {
      screen: 'title',
      score: 0,
      highScore: Number.isFinite(saved?.highScore) ? Number(saved!.highScore) : 0,
      lives: 3,
      gasInflow: 38,
      magneticTwist: 44,
      viewingAngle: ANGLE_PRESETS.quasar,
      targetViewingAngle: ANGLE_PRESETS.quasar,
      viewingMode: 'quasar',
      diskMass: 52,
      luminosityPct: 48,
      massConversionPct: 24.5,
      jetCharge: 0,
      jetActiveTimer: 0,
      jetPower: 0.25,
      jetAlignment: 88,
      shearWobble: 0,
      hazard: 'none',
      radiationPressureTimer: 0,
      shearStressTimer: 0,
      feedbackProgress: 0,
      galaxyFeedbackCount: 0,
      jetsLaunched: 0,
      rankIndex: 0,
      activeMissionIndex: 0,
      completedMissions: [],
      anglesObserved: ['quasar'],
      recoveredFromSpike: false,
      tutorialActive: !saved?.tutorialCompleted,
      tutorialStep: 0,
      autoPopupsEnabled: saved?.autoPopupsEnabled ?? true,
      seenConcepts: Array.isArray(saved?.seenConcepts) ? [...saved!.seenConcepts] : [],
      paused: false,
      player: {
        inflow: 38,
        twist: 44,
        viewingMode: 'quasar',
        rank: RANKS[0].name,
      },
    };
  }

  public startGame(skipTutorial = false): void {
    this.state.screen = 'playing';
    this.state.paused = false;
    this.state.diskMass = this.state.gasInflow;
    this.state.luminosityPct = Math.round(this.state.gasInflow * 1.08);
    if (skipTutorial) {
      this.state.tutorialActive = false;
    }
    this.emit('state_changed', this.state);
  }

  public setPaused(paused: boolean): void {
    this.state.paused = paused;
  }

  public setGasInflow(value: number): void {
    this.state.gasInflow = clamp(Math.round(value), 0, 100);
    this.state.player.inflow = this.state.gasInflow;
  }

  public setMagneticTwist(value: number): void {
    this.state.magneticTwist = clamp(Math.round(value), 0, 100);
    this.state.player.twist = this.state.magneticTwist;
  }

  public setViewingMode(mode: ViewingMode): void {
    this.state.viewingMode = mode;
    this.state.targetViewingAngle = ANGLE_PRESETS[mode];
    this.state.player.viewingMode = mode;
    if (!this.state.anglesObserved.includes(mode)) {
      this.state.anglesObserved.push(mode);
      this.addScore(40);
    }
    this.emit('angle_change', mode, this.state.targetViewingAngle);

    if (mode === 'blazar') {
      this.discoverConcept('blazar_view');
    } else if (mode === 'seyfert') {
      this.discoverConcept('seyfert_view');
    }
  }

  public nudgeViewingAngle(deltaDeg: number): void {
    const next = clamp(this.state.targetViewingAngle + deltaDeg, 2, 88);
    this.state.targetViewingAngle = next;
    let nextMode: ViewingMode = 'quasar';
    if (next <= 16) nextMode = 'blazar';
    else if (next >= 66) nextMode = 'seyfert';

    if (nextMode !== this.state.viewingMode) {
      this.state.viewingMode = nextMode;
      this.state.player.viewingMode = nextMode;
      if (!this.state.anglesObserved.includes(nextMode)) {
        this.state.anglesObserved.push(nextMode);
        this.addScore(40);
      }
      if (nextMode === 'blazar') this.discoverConcept('blazar_view');
      if (nextMode === 'seyfert') this.discoverConcept('seyfert_view');
      this.emit('angle_change', nextMode, next);
    }
  }

  public launchJet(): boolean {
    const s = this.state;
    if (s.screen !== 'playing' || s.jetCharge < 75 || s.hazard !== 'none') {
      return false;
    }

    const quality = clamp(s.jetAlignment / 100, 0.5, 1);
    const effBonus = Math.round((s.massConversionPct / 40) * 60);
    const points = Math.round((90 + effBonus) * quality);

    s.jetCharge = 0;
    s.jetActiveTimer = 3.2;
    s.jetsLaunched += 1;
    this.addScore(points);
    this.emit('jet_launch', quality);

    // Advance Galaxy Feedback
    s.feedbackProgress += Math.round(38 + quality * 14);
    if (s.feedbackProgress >= 100) {
      s.feedbackProgress -= 100;
      s.galaxyFeedbackCount += 1;
      this.addScore(180);
      this.emit('galaxy_feedback', s.galaxyFeedbackCount);
      this.discoverConcept('galaxy_feedback');
    }

    this.checkProgression();
    return true;
  }

  public restartWizard(): void {
    this.state.tutorialActive = true;
    this.state.tutorialStep = 0;
    this.emit('tutorial_step', 0);
  }

  public skipWizard(): void {
    this.state.tutorialActive = false;
    this.emit('tutorial_done');
  }

  public setAutoPopups(enabled: boolean): void {
    this.state.autoPopupsEnabled = enabled;
  }

  public getOptimalTwist(): number {
    return clamp(44 + this.state.gasInflow * 0.34, 48, 82);
  }

  public step(dtRaw: number): void {
    const dt = clamp(dtRaw, 0, 0.1);
    const s = this.state;

    // Smooth viewing angle interpolation even on title screen
    s.viewingAngle += (s.targetViewingAngle - s.viewingAngle) * Math.min(1, dt * 5.5);

    if (s.screen === 'title') {
      // Gentle showcase animation on title screen
      s.luminosityPct = 76 + Math.sin(performance.now() * 0.0012) * 6;
      s.massConversionPct = 36.8;
      s.jetPower = 0.72 + Math.sin(performance.now() * 0.002) * 0.08;
      s.jetAlignment = 95;
      s.shearWobble = 0;
      return;
    }

    if (s.paused) {
      return;
    }

    // 1. Disk mass & Eddington luminosity physics
    const targetDiskMass = s.hazard === 'radiation_spike' ? Math.max(15, s.gasInflow * 0.38) : s.gasInflow;
    const massRate = s.hazard === 'radiation_spike' ? 1.8 : 2.6;
    s.diskMass += (targetDiskMass - s.diskMass) * Math.min(1, dt * massRate);

    // Luminosity rises non-linearly above 82% inflow to create clear Eddington overshoot above 88%
    const baseLum = s.diskMass * 1.08 + Math.max(0, s.gasInflow - 80) * 1.85;
    const targetLum = s.hazard === 'radiation_spike' ? Math.max(45, baseLum * 0.72) : baseLum;
    s.luminosityPct += (clamp(targetLum, 0, 145) - s.luminosityPct) * Math.min(1, dt * 3.4);

    // Mass-to-energy conversion efficiency (peaks at 40.0% in optimal 70–95% Eddington band)
    if (s.luminosityPct < 10) {
      s.massConversionPct = s.luminosityPct * 0.8;
    } else if (s.luminosityPct <= 96) {
      s.massConversionPct = clamp(12 + (s.luminosityPct / 95) * 28, 0, 40);
    } else {
      // Overshooting Eddington wastes energy as blowout wind
      s.massConversionPct = clamp(40 - (s.luminosityPct - 96) * 0.45, 18, 40);
    }

    if (s.gasInflow >= 60 && s.luminosityPct >= 72) {
      this.discoverConcept('eddington_limit');
    }

    // 2. Magnetic collimation & shear
    const optimalTwist = this.getOptimalTwist();
    const twistDiff = Math.abs(s.magneticTwist - optimalTwist);
    const overTorqued = s.magneticTwist > 87;
    const misaligned = s.gasInflow > 35 && twistDiff > 30;

    const targetAlignment = clamp(100 - twistDiff * 1.45 - (overTorqued ? (s.magneticTwist - 87) * 3.5 : 0), 15, 100);
    s.jetAlignment += (targetAlignment - s.jetAlignment) * Math.min(1, dt * 4.0);

    // 3. Hazard detection & recovery
    if (s.luminosityPct > 100 && s.gasInflow > 84) {
      s.radiationPressureTimer += dt;
    } else {
      s.radiationPressureTimer = Math.max(0, s.radiationPressureTimer - dt * 1.6);
    }

    if (overTorqued || misaligned) {
      s.shearStressTimer += dt;
    } else {
      s.shearStressTimer = Math.max(0, s.shearStressTimer - dt * 1.8);
    }

    const prevHazard = s.hazard;

    if (s.hazard === 'none') {
      if (s.radiationPressureTimer >= 2.2) {
        s.hazard = 'radiation_spike';
        this.hadSpikeBefore = true;
        s.jetCharge = Math.max(0, s.jetCharge - 28);
        this.emit('hazard_start', 'radiation_spike');
        this.discoverConcept('radiation_spike');
      } else if (s.shearStressTimer >= 2.3) {
        s.hazard = 'magnetic_shear';
        s.jetCharge = Math.max(0, s.jetCharge - 20);
        this.emit('hazard_start', 'magnetic_shear');
        this.discoverConcept('magnetic_shear');
      }
    } else if (s.hazard === 'radiation_spike') {
      s.jetCharge = Math.max(0, s.jetCharge - dt * 14);
      if (s.gasInflow <= 76 && s.radiationPressureTimer <= 0.3) {
        s.hazard = 'none';
        if (this.hadSpikeBefore && !s.recoveredFromSpike) {
          s.recoveredFromSpike = true;
          this.addScore(60);
        }
        this.emit('hazard_clear', prevHazard);
      }
    } else if (s.hazard === 'magnetic_shear') {
      s.jetCharge = Math.max(0, s.jetCharge - dt * 10);
      if (!overTorqued && twistDiff <= 22 && s.shearStressTimer <= 0.3) {
        s.hazard = 'none';
        this.emit('hazard_clear', prevHazard);
      }
    }

    const targetWobble = s.hazard === 'magnetic_shear' ? 1.0 : clamp((100 - s.jetAlignment) / 95, 0, 0.35);
    s.shearWobble += (targetWobble - s.shearWobble) * Math.min(1, dt * 5);

    // 4. Jet charging & active jet burst
    if (s.jetActiveTimer > 0) {
      s.jetActiveTimer = Math.max(0, s.jetActiveTimer - dt);
    } else if (s.hazard === 'none' && s.luminosityPct >= 52 && s.luminosityPct <= 101 && s.jetAlignment >= 62) {
      const sweetFactor = clamp((s.luminosityPct - 45) / 45, 0.35, 1.15) * (s.jetAlignment / 100);
      s.jetCharge = clamp(s.jetCharge + dt * 24 * sweetFactor, 0, 100);
      // Small steady discovery trickle for stable feeding
      if (s.jetCharge >= 100) {
        // Auto-launch if player holds full charge at 100%
        this.launchJet();
      }
    } else {
      s.jetCharge = Math.max(0, s.jetCharge - dt * 6);
    }

    // Visual jet power
    const baseJet = s.hazard === 'radiation_spike' ? 0.08 : clamp(s.luminosityPct / 110, 0.06, 0.52) * (s.jetAlignment / 100);
    const burstBoost = s.jetActiveTimer > 0 ? 0.65 * Math.min(1, s.jetActiveTimer / 0.6) : (s.jetCharge / 100) * 0.28;
    const targetJetPower = clamp(baseJet + burstBoost, 0.05, 1.2);
    s.jetPower += (targetJetPower - s.jetPower) * Math.min(1, dt * 6);

    this.checkProgression();
  }

  private addScore(points: number): void {
    this.state.score += points;
    if (this.state.score > this.state.highScore) {
      this.state.highScore = this.state.score;
    }
    // Update rank
    let nextRank = 0;
    for (let i = RANKS.length - 1; i >= 0; i--) {
      if (this.state.score >= RANKS[i].minScore) {
        nextRank = i;
        break;
      }
    }
    this.state.rankIndex = nextRank;
    this.state.player.rank = RANKS[nextRank].name;
  }

  private discoverConcept(id: ConceptId): void {
    if (this.state.seenConcepts.includes(id)) return;
    this.state.seenConcepts.push(id);
    if (this.state.autoPopupsEnabled && this.state.screen === 'playing') {
      this.emit('concept_discovered', id);
    }
  }

  private checkProgression(): void {
    const s = this.state;

    // Tutorial wizard auto-advancement
    if (s.tutorialActive && s.tutorialStep < TUTORIAL_STEPS.length) {
      const stepDef = TUTORIAL_STEPS[s.tutorialStep];
      if (stepDef.check(s)) {
        s.tutorialStep += 1;
        this.addScore(35);
        if (s.tutorialStep >= TUTORIAL_STEPS.length) {
          s.tutorialActive = false;
          this.emit('tutorial_done');
        } else {
          this.emit('tutorial_step', s.tutorialStep);
        }
      }
    }

    // Active lab mission check
    if (s.activeMissionIndex < MISSIONS.length) {
      const mission = MISSIONS[s.activeMissionIndex];
      if (!s.completedMissions.includes(mission.id) && mission.check(s)) {
        s.completedMissions.push(mission.id);
        this.addScore(mission.reward);
        s.activeMissionIndex += 1;
        this.emit('mission_complete', mission.title, mission.reward);
      }
    }
  }

  public buildSaveData(muted: boolean): SaveData {
    return {
      schemaVersion: 1,
      highScore: this.state.highScore,
      seenConcepts: [...this.state.seenConcepts],
      tutorialCompleted: !this.state.tutorialActive && this.state.tutorialStep >= TUTORIAL_STEPS.length,
      autoPopupsEnabled: this.state.autoPopupsEnabled,
      muted,
    };
  }
}
