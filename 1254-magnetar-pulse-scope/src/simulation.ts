import EventEmitter from 'eventemitter3';
import { BREAKTHROUGHS } from './education';
import { Breakthrough, ConceptId, SaveData, SimState } from './types';

export interface SimEvents {
  lockAcquired: () => void;
  starquakeStart: () => void;
  powerDump: (ventedAmount: number) => void;
  overloadTrip: (livesRemaining: number) => void;
  breakthroughUnlocked: (bt: Breakthrough, isNew: boolean) => void;
  conceptTrigger: (id: ConceptId) => void;
  victory: () => void;
  gameover: () => void;
  banner: (text: string, danger?: boolean) => void;
}

const WATERFALL_MAX_SLICES = 72;
const WATERFALL_SAMPLE_INTERVAL = 0.085;

export class MagnetarSimulation extends EventEmitter<SimEvents> {
  public state: SimState;
  private waterfallAccum = 0;
  private wasLocked = false;
  private standoffTouched = false;

  constructor(saved?: Partial<SaveData>) {
    super();
    this.state = this.createInitialState(saved);
    this.seedWaterfall();
  }

  private createInitialState(saved?: Partial<SaveData>): SimState {
    const first = BREAKTHROUGHS[0];
    return {
      screen: 'title',
      paused: false,
      time: 0,
      score: 0,
      highScore: Number.isFinite(saved?.highScore) ? (saved!.highScore as number) : 0,
      lives: 3,
      maxLives: 3,
      signalsDecoded: 0,
      currentStageIndex: 0,

      playerFreq: 680,
      playerDM: 500,
      standoffKm: 2200,

      targetFreq: first.signalFreq,
      targetDM: first.signalDM,
      baseTargetFreq: first.signalFreq,
      baseTargetDM: first.signalDM,
      driftPhase: 0,
      driftActive: false,

      freqMatch: 0,
      dmMatch: 0,
      lockQuality: 0,
      isLocked: false,
      decodeProgress: 0,
      signalClarity: 1.0,
      localGauss: 1.0e13,
      standoffZone: 'OPTIMAL',

      starquakeActive: false,
      starquakeTimer: 0,
      nextStarquakeIn: 14,
      overloadLevel: 0,
      flareFlash: 0,
      dumpWave: 0,
      breakthroughFlash: 0,
      magnetarAngle: 0,
      fluxTwist: 0.35,

      waterfall: [],
      sparks: [],

      unlockedBreakthroughIds: Array.isArray(saved?.unlockedBreakthroughIds)
        ? [...saved!.unlockedBreakthroughIds]
        : [],
      seenConcepts: Array.isArray(saved?.seenConcepts) ? [...saved!.seenConcepts] : [],
      hasUnreadLog: false,
      tutorialActive: false,
      tutorialStep: 0,
      activeConcept: null,
      victoryShown: false,
    };
  }

  private seedWaterfall(): void {
    this.state.waterfall = [];
    for (let i = 0; i < WATERFALL_MAX_SLICES; i++) {
      this.state.waterfall.push({
        time: -((WATERFALL_MAX_SLICES - i) * WATERFALL_SAMPLE_INTERVAL),
        targetFreq: this.state.targetFreq,
        targetDM: this.state.targetDM,
        intensity: 0.45 + 0.35 * Math.sin(i * 0.35),
        flare: false,
      });
    }
  }

  startNewRun(showTutorial: boolean): void {
    const s = this.state;
    s.screen = 'playing';
    s.paused = false;
    s.score = 0;
    s.lives = s.maxLives;
    s.signalsDecoded = 0;
    s.currentStageIndex = 0;
    s.decodeProgress = 0;
    s.starquakeActive = false;
    s.overloadLevel = 0;
    s.flareFlash = 0;
    s.dumpWave = 0;
    s.breakthroughFlash = 0;
    s.nextStarquakeIn = 15;
    s.standoffKm = 2200;
    s.victoryShown = false;
    this.wasLocked = false;

    this.loadStage(0, false);

    // Offset player sliders slightly from target so player actively tunes them
    s.playerFreq = Math.max(460, Math.min(1340, s.targetFreq - 180));
    s.playerDM = Math.max(150, Math.min(850, s.targetDM + 160));

    if (showTutorial) {
      s.tutorialActive = true;
      s.tutorialStep = 0;
    } else {
      s.tutorialActive = false;
    }
    this.updateStandoffMetrics();
    this.updateLockMetrics();
  }

  loadStage(index: number, triggerConcepts = true): void {
    const s = this.state;
    s.currentStageIndex = index;
    const bt = BREAKTHROUGHS[index % BREAKTHROUGHS.length];
    const loopTier = Math.floor(index / BREAKTHROUGHS.length);

    s.baseTargetFreq = bt.signalFreq;
    s.baseTargetDM = bt.signalDM;
    s.targetFreq = bt.signalFreq;
    s.targetDM = bt.signalDM;
    s.driftPhase = 0;
    s.driftActive = bt.driftRange > 0 || loopTier > 0;
    s.decodeProgress = 0;

    if (triggerConcepts) {
      if (s.driftActive && !s.seenConcepts.includes('first_drift')) {
        this.triggerConcept('first_drift');
      } else if (index >= 2 && !s.seenConcepts.includes('first_standoff')) {
        this.triggerConcept('first_standoff');
      }
    }
  }

  getCurrentBreakthrough(): Breakthrough {
    return BREAKTHROUGHS[this.state.currentStageIndex % BREAKTHROUGHS.length];
  }

  setPlayerFreq(freq: number): void {
    this.state.playerFreq = Math.max(400, Math.min(1400, freq));
    this.updateLockMetrics();
  }

  setPlayerDM(dm: number): void {
    this.state.playerDM = Math.max(100, Math.min(900, dm));
    this.updateLockMetrics();
  }

  setStandoffKm(km: number): void {
    const nextKm = Math.max(500, Math.min(5000, km));
    const changed = Math.abs(nextKm - this.state.standoffKm) >= 1;
    this.state.standoffKm = nextKm;
    this.updateStandoffMetrics();
    if (changed && !this.standoffTouched && this.state.screen === 'playing' && !this.state.tutorialActive) {
      this.standoffTouched = true;
      if (!this.state.seenConcepts.includes('first_standoff')) {
        this.triggerConcept('first_standoff');
      }
    }
  }

  triggerConcept(id: ConceptId): void {
    const s = this.state;
    if (s.seenConcepts.includes(id)) return;
    s.seenConcepts.push(id);
    s.activeConcept = id;
    s.paused = true;
    this.emit('conceptTrigger', id);
  }

  dismissConcept(): void {
    const s = this.state;
    s.activeConcept = null;
    if (!s.tutorialActive && s.screen === 'playing') {
      s.paused = false;
    }
  }

  triggerStarquake(): void {
    const s = this.state;
    if (s.starquakeActive || s.screen !== 'playing') return;
    s.starquakeActive = true;
    s.starquakeTimer = 0;
    s.overloadLevel = Math.max(s.overloadLevel, 14);
    s.flareFlash = 1.0;
    s.fluxTwist = 1.0;

    // Spawn crust fracture sparks
    for (let i = 0; i < 18; i++) {
      s.sparks.push({
        angle: Math.random() * Math.PI * 2,
        life: 0,
        maxLife: 0.6 + Math.random() * 0.7,
        size: 2.5 + Math.random() * 4.5,
        color: i % 2 === 0 ? '#FF2A85' : '#00F0FF',
      });
    }

    this.emit('starquakeStart');
    this.emit('banner', 'STARQUAKE FLARE! HIT AUX POWER DUMP!', true);

    if (!s.seenConcepts.includes('first_starquake')) {
      this.triggerConcept('first_starquake');
    }
  }

  triggerPowerDump(): boolean {
    const s = this.state;
    if (s.screen !== 'playing') return false;
    const vented = s.overloadLevel;
    s.dumpWave = 1.0;

    if (s.starquakeActive || vented > 5) {
      s.starquakeActive = false;
      s.overloadLevel = 0;
      s.flareFlash = 0;
      s.nextStarquakeIn = Math.max(11, 20 - s.signalsDecoded * 1.1);
      const bonus = Math.round(120 + vented * 2.5);
      s.score += bonus;
      if (s.score > s.highScore) s.highScore = s.score;
      this.emit('powerDump', vented);
      this.emit('banner', `AUX POWER DUMPED! +${bonus} STABILITY`, false);
      return true;
    }

    // Even if pressed preemptively, trigger a minor safe discharge visual
    this.emit('powerDump', 0);
    this.emit('banner', 'CAPACITORS VENTED — SCOPE NOMINAL', false);
    return false;
  }

  private updateStandoffMetrics(): void {
    const s = this.state;
    // Dipole falloff scaled for dramatic educational readouts:
    // Surface = 10^15 G; at 500 km = ~4e14 G; at 2200 km = ~1e13 G; at 5000 km = ~8e11 G
    const ratio = 500 / s.standoffKm;
    s.localGauss = 4.0e14 * Math.pow(ratio, 2.3);

    // Closer orbit => clearer signal (1.4x at 500km, 1.0x at 2200km, 0.55x at 5000km)
    const norm = (s.standoffKm - 500) / 4500; // 0 (close) .. 1 (far)
    s.signalClarity = 1.42 - norm * 0.85;

    if (s.standoffKm < 1350) {
      s.standoffZone = 'WARP RISK';
    } else if (s.standoffKm <= 3100) {
      s.standoffZone = 'OPTIMAL';
    } else {
      s.standoffZone = 'SAFE';
    }
  }

  private updateLockMetrics(): void {
    const s = this.state;
    const freqErr = Math.abs(s.playerFreq - s.targetFreq);
    const dmErr = Math.abs(s.playerDM - s.targetDM);

    // Forgiving K-12 tuning windows
    s.freqMatch = Math.max(0, 1 - freqErr / 145);
    s.dmMatch = Math.max(0, 1 - dmErr / 135);

    s.lockQuality = Math.pow(s.freqMatch * s.dmMatch, 0.72);
    s.isLocked = s.lockQuality >= 0.72;
  }

  step(rawDt: number): void {
    const dt = Math.min(Math.max(rawDt, 0), 0.1);
    const s = this.state;

    // Always gently animate magnetar & visual waves on title screen too
    s.time += dt;
    s.magnetarAngle += dt * (s.starquakeActive ? 2.4 : 0.75);
    s.flareFlash = Math.max(0, s.flareFlash - dt * 1.4);
    s.dumpWave = Math.max(0, s.dumpWave - dt * 1.7);
    s.breakthroughFlash = Math.max(0, s.breakthroughFlash - dt * 1.2);
    s.fluxTwist += ((s.starquakeActive ? 1.0 : 0.35 + 0.18 * Math.sin(s.time * 0.9)) - s.fluxTwist) * Math.min(1, dt * 3);

    // Update crust sparks
    for (let i = s.sparks.length - 1; i >= 0; i--) {
      s.sparks[i].life += dt;
      if (s.sparks[i].life >= s.sparks[i].maxLife) {
        s.sparks.splice(i, 1);
      }
    }

    // Occasional ambient crust spark on the magnetar
    if (Math.random() < dt * (s.starquakeActive ? 9 : 1.3)) {
      s.sparks.push({
        angle: Math.random() * Math.PI * 2,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
        size: 1.8 + Math.random() * 2.8,
        color: s.starquakeActive ? '#FF2A85' : '#C77DFF',
      });
    }

    // Update waterfall slices
    this.waterfallAccum += dt;
    if (this.waterfallAccum >= WATERFALL_SAMPLE_INTERVAL) {
      this.waterfallAccum -= WATERFALL_SAMPLE_INTERVAL;
      s.waterfall.push({
        time: s.time,
        targetFreq: s.targetFreq,
        targetDM: s.targetDM,
        intensity: s.starquakeActive ? 1.0 : 0.65 + 0.3 * Math.sin(s.time * 4.2),
        flare: s.starquakeActive,
      });
      if (s.waterfall.length > WATERFALL_MAX_SLICES) {
        s.waterfall.shift();
      }
    }

    // Stop simulation progression if not actively playing or paused
    if (s.screen !== 'playing' || s.paused) {
      return;
    }

    // 1. Signal Drift
    const bt = this.getCurrentBreakthrough();
    const loopTier = Math.floor(s.currentStageIndex / BREAKTHROUGHS.length);
    const driftSpeed = bt.driftSpeed + loopTier * 0.12;
    const driftRange = bt.driftRange + (loopTier > 0 ? 50 : 0);
    const dmDriftRange = bt.dmDriftRange + (loopTier > 0 ? 30 : 0);

    if (driftRange > 0) {
      s.driftPhase += dt * driftSpeed;
      const freqWave = Math.sin(s.driftPhase) * 0.72 + Math.sin(s.driftPhase * 1.9 + 0.8) * 0.28;
      s.targetFreq = Math.max(460, Math.min(1340, s.baseTargetFreq + freqWave * driftRange));
    }
    if (dmDriftRange > 0) {
      const dmWave = Math.cos(s.driftPhase * 0.75 + 0.4);
      s.targetDM = Math.max(150, Math.min(850, s.baseTargetDM + dmWave * dmDriftRange));
    }

    // 2. Lock & Decode Progress
    this.updateStandoffMetrics();
    this.updateLockMetrics();

    if (s.isLocked && !this.wasLocked) {
      this.emit('lockAcquired');
    }
    this.wasLocked = s.isLocked;

    if (s.isLocked) {
      // Takes ~6-9 seconds of solid lock to decode a breakthrough
      const fillRate = (12.5 + s.lockQuality * 5.5) * s.signalClarity;
      s.decodeProgress = Math.min(100, s.decodeProgress + fillRate * dt);
      s.score += Math.round(fillRate * dt * 2.5);
      if (s.score > s.highScore) s.highScore = s.score;
    } else {
      // Very gentle decay so young learners stay encouraged
      s.decodeProgress = Math.max(0, s.decodeProgress - 2.2 * dt);
    }

    // 3. Breakthrough Complete!
    if (s.decodeProgress >= 100) {
      this.completeCurrentBreakthrough();
      return;
    }

    // 4. Starquake Overload System (held off while interactive onboarding is open)
    const riskMultiplier =
      s.standoffZone === 'WARP RISK' ? 1.55 : s.standoffZone === 'SAFE' ? 0.72 : 1.0;

    if (!s.tutorialActive) {
      if (!s.starquakeActive) {
        s.nextStarquakeIn -= dt * riskMultiplier;
        if (s.nextStarquakeIn <= 0) {
          this.triggerStarquake();
        }
      } else {
        s.starquakeTimer += dt;
        // Builds to 100% in ~6.5s (faster in WARP RISK, slower in SAFE)
        const overloadRate = 13.5 * riskMultiplier;
        s.overloadLevel = Math.min(100, s.overloadLevel + overloadRate * dt);

        if (s.overloadLevel >= 100) {
          this.handleOverloadTrip();
        }
      }
    }
  }

  private completeCurrentBreakthrough(): void {
    const s = this.state;
    const bt = this.getCurrentBreakthrough();
    const isNew = !s.unlockedBreakthroughIds.includes(bt.id);
    if (isNew) {
      s.unlockedBreakthroughIds.push(bt.id);
      s.hasUnreadLog = true;
    }

    s.signalsDecoded += 1;
    s.score += 500;
    if (s.score > s.highScore) s.highScore = s.score;
    s.breakthroughFlash = 1.0;
    s.decodeProgress = 0;

    this.emit('breakthroughUnlocked', bt, isNew);
    this.emit('banner', `BREAKTHROUGH: ${bt.title.toUpperCase()}`, false);

    // Advance to next signal stage
    const nextIdx = s.currentStageIndex + 1;
    this.loadStage(nextIdx, true);

    // Show first_log explanation after very first decode
    if (!s.seenConcepts.includes('first_log')) {
      this.triggerConcept('first_log');
    } else if (
      s.unlockedBreakthroughIds.length >= BREAKTHROUGHS.length &&
      !s.victoryShown
    ) {
      s.victoryShown = true;
      s.paused = true;
      this.emit('victory');
    }
  }

  private handleOverloadTrip(): void {
    const s = this.state;
    s.starquakeActive = false;
    s.overloadLevel = 0;
    s.flareFlash = 1.0;
    s.lives = Math.max(0, s.lives - 1);
    s.decodeProgress = Math.max(0, s.decodeProgress - 28);
    s.nextStarquakeIn = 15;

    this.emit('overloadTrip', s.lives);
    this.emit('banner', 'SCOPE OVERLOADED! SHIELD INTEGRITY LOST', true);

    if (s.lives <= 0) {
      s.screen = 'gameover';
      s.paused = true;
      this.emit('gameover');
    }
  }
}
