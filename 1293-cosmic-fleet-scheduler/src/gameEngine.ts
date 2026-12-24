import EventEmitter from 'eventemitter3';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import {
  CONCEPT_CARDS,
  MYSTERY_TEMPLATES,
  OBSERVATORIES,
  OBSERVATORY_MAP,
  getConsortiumRank,
} from './data/scienceData';
import type {
  ActiveMystery,
  CosmicAlert,
  GameStateSnapshot,
  ObservatoryId,
  ObservatoryRuntime,
  SavedProfile,
  ScienceConceptCard,
  ScienceConceptId,
  ScreenState,
  TutorialState,
} from './types';

export interface RouteEventPayload {
  alert: CosmicAlert;
  observatoryId: ObservatoryId;
  previousObservatory: ObservatoryId | null;
}

export interface ChainCompletePayload {
  mystery: ActiveMystery;
  linkedObservatories: ObservatoryId[];
  hoursEarned: number;
  scoreEarned: number;
}

export interface FeedbackCalloutPayload {
  text: string;
  color: string;
  observatoryId?: ObservatoryId;
}

const DEFAULT_PROFILE: SavedProfile = {
  schemaVersion: 1,
  highScore: 0,
  bestMysteries: 0,
  tutorialCompleted: false,
};

const STORAGE_KEY = 'cosmic_fleet_profile_v1';
const REPAIR_COST_HOURS = 4;
const REPAIR_BASE_SECONDS = 4.6;
const SYMPOSIUM_DURATION_SECONDS = 18;
const SYMPOSIUM_SPEED_MULT = 2.0;
const MAX_ACTIVE_ALERTS = 4;

export class GameEngine extends EventEmitter {
  public screen: ScreenState = 'title';
  public score = 0;
  public highScore = 0;
  public hours = 48;
  public maxHours = 60;
  public mysteriesSolved = 0;
  public chainsCompleted = 0;
  public symposiumProgress = 0;
  public symposiumActive = false;
  public symposiumTimeLeft = 0;
  public selectedAlertId: string | null = null;
  public paused = false;
  public activeConcept: ScienceConceptCard | null = null;

  public tutorial: TutorialState = { active: false, step: 1 };
  public observatories: Record<ObservatoryId, ObservatoryRuntime>;
  public alerts: CosmicAlert[] = [];
  public activeMysteries: Map<string, ActiveMystery> = new Map();

  public flareWarningTime = 0;
  private nextFlareTimer = 28;
  private spawnTimer = 2.5;
  private alertSeq = 1;
  private mysterySeq = 1;
  private seenConcepts: Set<ScienceConceptId> = new Set();
  private profile: SavedProfile = { ...DEFAULT_PROFILE };
  private unsubscribeAutoSave: (() => void) | null = null;

  constructor() {
    super();
    this.observatories = this.createInitialObservatories();
  }

  private createInitialObservatories(): Record<ObservatoryId, ObservatoryRuntime> {
    const map = {} as Record<ObservatoryId, ObservatoryRuntime>;
    for (const cfg of OBSERVATORIES) {
      map[cfg.id] = {
        id: cfg.id,
        status: 'idle',
        activeAlertId: null,
        activeMysteryId: null,
        progress: 0,
        duration: 1,
        repairProgress: 0,
        repairDuration: REPAIR_BASE_SECONDS,
      };
    }
    return map;
  }

  async initPersistence(): Promise<void> {
    try {
      const loaded = await loadState<SavedProfile>(STORAGE_KEY, DEFAULT_PROFILE);
      this.profile = {
        ...DEFAULT_PROFILE,
        ...loaded,
        highScore: Number.isFinite(loaded?.highScore) ? loaded.highScore : 0,
        bestMysteries: Number.isFinite(loaded?.bestMysteries) ? loaded.bestMysteries : 0,
        tutorialCompleted: Boolean(loaded?.tutorialCompleted),
      };
      this.highScore = this.profile.highScore;
      this.emitState();
    } catch {
      this.profile = { ...DEFAULT_PROFILE };
    }

    if (this.unsubscribeAutoSave) this.unsubscribeAutoSave();
    this.unsubscribeAutoSave = registerAutoSave(
      () => ({
        [STORAGE_KEY]: {
          ...this.profile,
          highScore: Math.max(this.profile.highScore, this.score),
          bestMysteries: Math.max(this.profile.bestMysteries, this.mysteriesSolved),
        },
      }),
      { intervalMs: 12000 },
    );
  }

  private persistProfile(): void {
    this.profile.highScore = Math.max(this.profile.highScore, this.score);
    this.profile.bestMysteries = Math.max(this.profile.bestMysteries, this.mysteriesSolved);
    this.highScore = this.profile.highScore;
    void saveState(STORAGE_KEY, this.profile);
  }

  public getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: Math.round(this.score),
      highScore: Math.round(Math.max(this.highScore, this.score)),
      hours: Math.round(this.hours * 10) / 10,
      maxHours: this.maxHours,
      mysteriesSolved: this.mysteriesSolved,
      chainsCompleted: this.chainsCompleted,
      symposiumProgress: this.symposiumProgress,
      symposiumActive: this.symposiumActive,
      symposiumTimeLeft: Math.ceil(this.symposiumTimeLeft),
      rank: getConsortiumRank(this.mysteriesSolved),
      selectedAlertId: this.selectedAlertId,
      flareWarningTime: Math.ceil(this.flareWarningTime),
      paused: this.paused || this.activeConcept !== null,
      tutorial: { ...this.tutorial },
      lives: Math.max(0, Math.ceil(this.hours)),
      player: {
        hours: Math.round(this.hours * 10) / 10,
        score: Math.round(this.score),
        mysteriesSolved: this.mysteriesSolved,
      },
    };
  }

  public emitState(): void {
    this.emit('state', this.getSnapshot());
  }

  public startShift(skipTutorial = false): void {
    this.screen = 'playing';
    this.score = 0;
    this.hours = 48;
    this.maxHours = 60;
    this.mysteriesSolved = 0;
    this.chainsCompleted = 0;
    this.symposiumProgress = 0;
    this.symposiumActive = false;
    this.symposiumTimeLeft = 0;
    this.selectedAlertId = null;
    this.paused = false;
    this.activeConcept = null;
    this.flareWarningTime = 0;
    this.nextFlareTimer = 26;
    this.spawnTimer = 3.2;
    this.alerts = [];
    this.activeMysteries.clear();
    this.observatories = this.createInitialObservatories();
    this.seenConcepts.clear();

    const runTutorial = !skipTutorial;
    this.tutorial = { active: runTutorial, step: runTutorial ? 1 : 4 };

    if (runTutorial) {
      // Spawn the introductory Supernova Shockwave (Rubin -> Hubble) mystery
      this.spawnMysteryFromTemplate(MYSTERY_TEMPLATES[0], true);
    } else {
      this.spawnMysteryFromTemplate(MYSTERY_TEMPLATES[0], false);
      this.spawnMysteryFromTemplate(MYSTERY_TEMPLATES[1], false);
      this.autoSelectFirstAlert();
    }

    this.emit('shiftStart');
    this.emitState();
  }

  public skipTutorial(): void {
    if (!this.tutorial.active) return;
    this.tutorial = { active: false, step: 4 };
    this.profile.tutorialCompleted = true;
    this.persistProfile();
    if (this.alerts.length < 2) {
      this.spawnRandomMystery();
    }
    this.emitState();
  }

  public pause(): void {
    this.paused = true;
    this.emitState();
  }

  public resume(): void {
    this.paused = false;
    this.emitState();
  }

  public showConcept(id: ScienceConceptId): void {
    if (this.seenConcepts.has(id)) return;
    this.seenConcepts.add(id);
    this.activeConcept = CONCEPT_CARDS[id];
    this.emit('concept', this.activeConcept);
    this.emitState();
  }

  public dismissConcept(): void {
    if (!this.activeConcept) return;
    this.activeConcept = null;
    this.emit('concept', null);
    this.emitState();
  }

  public selectAlert(alertId: string | null): void {
    if (this.screen !== 'playing') return;
    if (alertId === null) {
      this.selectedAlertId = null;
      this.emitState();
      return;
    }
    const found = this.alerts.find((a) => a.id === alertId && !a.assigned);
    if (!found) return;
    this.selectedAlertId = found.id;
    if (this.tutorial.active && this.tutorial.step === 1) {
      this.tutorial.step = 2;
    }
    this.emit('alertSelected', found);
    this.emitState();
  }

  private autoSelectFirstAlert(): void {
    const first = this.alerts.find((a) => !a.assigned);
    this.selectedAlertId = first ? first.id : null;
  }

  public routeSelectedTo(obsId: ObservatoryId): boolean {
    if (this.screen !== 'playing' || this.activeConcept) return false;
    const obs = this.observatories[obsId];
    if (!obs) return false;

    // Clicking a blinded observatory routes it straight into backup-power maintenance!
    if (obs.status === 'blinded') {
      return this.repairObservatory(obsId);
    }

    if (obs.status === 'repairing') {
      this.emitFeedback(`${OBSERVATORY_MAP[obsId].shortName} REPAIRING…`, '#fb923c', obsId);
      this.emit('errorSfx');
      return false;
    }

    if (obs.status === 'observing') {
      this.emitFeedback(`${OBSERVATORY_MAP[obsId].shortName} BUSY`, '#94a3b8', obsId);
      this.emit('errorSfx');
      return false;
    }

    // If no alert selected yet, auto-select a matching unassigned alert if one exists
    let alert = this.alerts.find((a) => a.id === this.selectedAlertId && !a.assigned);
    if (!alert) {
      alert = this.alerts.find((a) => a.targetObservatory === obsId && !a.assigned);
      if (alert) {
        this.selectedAlertId = alert.id;
      }
    }

    if (!alert) {
      this.emitFeedback('SELECT AN ALERT FIRST', '#38bdf8', obsId);
      this.emit('errorSfx');
      return false;
    }

    if (alert.targetObservatory !== obsId) {
      const needed = OBSERVATORY_MAP[alert.targetObservatory];
      this.emitFeedback(`NEEDS ${needed.shortName} (${needed.signalShort})`, '#f87171', obsId);
      this.emit('errorSfx');
      return false;
    }

    if (this.hours < alert.hourCost) {
      this.emitFeedback('LOW OBSERVATION HOURS!', '#f87171', obsId);
      this.emit('errorSfx');
      return false;
    }

    // Deduct observation hours & start scan
    this.hours = Math.max(0, this.hours - alert.hourCost);
    alert.assigned = true;
    obs.status = 'observing';
    obs.activeAlertId = alert.id;
    obs.activeMysteryId = alert.mysteryInstanceId;
    obs.progress = 0;
    obs.duration = alert.scanSeconds;
    this.selectedAlertId = null;

    this.emitFeedback(`-${alert.hourCost}h SCHEDULED`, OBSERVATORY_MAP[obsId].colorHex, obsId);
    this.emit('routed', {
      alert,
      observatoryId: obsId,
      previousObservatory: alert.previousObservatory,
    } satisfies RouteEventPayload);

    if (this.tutorial.active && this.tutorial.step === 2) {
      this.tutorial.step = 3;
    }

    // Auto-select next unassigned alert for smooth flow (outside step 1 of tutorial)
    if (!this.tutorial.active || this.tutorial.step >= 3) {
      this.autoSelectFirstAlert();
    }

    this.checkDepletion();
    this.emitState();
    return true;
  }

  public repairObservatory(obsId: ObservatoryId): boolean {
    if (this.screen !== 'playing' || this.activeConcept) return false;
    const obs = this.observatories[obsId];
    if (!obs || obs.status !== 'blinded') return false;

    if (this.hours < REPAIR_COST_HOURS) {
      this.emitFeedback('NEED 4h FOR BACKUP POWER', '#f87171', obsId);
      this.emit('errorSfx');
      return false;
    }

    this.hours = Math.max(0, this.hours - REPAIR_COST_HOURS);
    obs.status = 'repairing';
    obs.repairProgress = 0;
    obs.repairDuration = REPAIR_BASE_SECONDS;

    this.emitFeedback(`REPAIR QUEUED (-${REPAIR_COST_HOURS}h)`, '#fb923c', obsId);
    this.emit('repairStarted', obsId);
    this.checkDepletion();
    this.emitState();
    return true;
  }

  public triggerTestFlare(): void {
    if (this.screen !== 'playing') return;
    this.flareWarningTime = 0.05;
  }

  public sim(dtSeconds: number): void {
    if (this.screen !== 'playing' || this.paused || this.activeConcept) return;
    const dt = Math.min(Math.max(dtSeconds, 0), 0.25);
    if (dt <= 0) return;

    const speedMult = this.symposiumActive ? SYMPOSIUM_SPEED_MULT : 1.0;

    // 1. Symposium timer
    if (this.symposiumActive) {
      this.symposiumTimeLeft = Math.max(0, this.symposiumTimeLeft - dt);
      if (this.symposiumTimeLeft <= 0) {
        this.symposiumActive = false;
        this.emit('symposiumEnd');
      }
    }

    // 2. Update observatories (scans & repairs)
    for (const obs of Object.values(this.observatories)) {
      if (obs.status === 'observing') {
        obs.progress += (dt * speedMult) / Math.max(0.2, obs.duration);
        if (obs.progress >= 1) {
          this.completeObservation(obs);
        }
      } else if (obs.status === 'repairing') {
        obs.repairProgress += (dt * speedMult) / Math.max(0.2, obs.repairDuration);
        if (obs.repairProgress >= 1) {
          obs.status = 'idle';
          obs.repairProgress = 0;
          this.emitFeedback(`${OBSERVATORY_MAP[obs.id].shortName} ONLINE!`, '#34d399', obs.id);
          this.emit('repairComplete', obs.id);
        }
      }
    }

    // 3. Update unassigned alert countdowns (paused during tutorial steps 1–2 so learners never feel rushed)
    const decayTimers = !this.tutorial.active || this.tutorial.step >= 3;
    if (decayTimers) {
      const expired: CosmicAlert[] = [];
      for (const alert of this.alerts) {
        if (alert.assigned) continue;
        alert.timeRemaining -= dt;
        if (alert.timeRemaining <= 0) {
          expired.push(alert);
        }
      }
      for (const alert of expired) {
        this.handleExpiredAlert(alert);
      }
    }

    // 4. Spawn new cosmic mysteries when feed has room (after tutorial finishes)
    if (!this.tutorial.active) {
      this.spawnTimer -= dt;
      const unassignedCount = this.alerts.filter((a) => !a.assigned).length;
      if (this.spawnTimer <= 0 && unassignedCount < MAX_ACTIVE_ALERTS && this.activeMysteries.size < 4) {
        this.spawnRandomMystery();
        const pace = Math.max(4.0, 6.8 - this.mysteriesSolved * 0.18);
        this.spawnTimer = pace;
      }

      // 5. Periodic Solar Flares (starts after first mystery is solved)
      if (this.mysteriesSolved >= 1) {
        if (this.flareWarningTime > 0) {
          this.flareWarningTime -= dt;
          if (this.flareWarningTime <= 0) {
            this.flareWarningTime = 0;
            this.executeSolarFlare();
          }
        } else {
          this.nextFlareTimer -= dt;
          if (this.nextFlareTimer <= 0) {
            this.flareWarningTime = 4.2;
            this.nextFlareTimer = Math.max(24, 34 - this.mysteriesSolved * 0.7);
            this.emit('flareWarning');
          }
        }
      }
    }

    this.emitState();
  }

  private completeObservation(obs: ObservatoryRuntime): void {
    const alertId = obs.activeAlertId;
    const alertIndex = this.alerts.findIndex((a) => a.id === alertId);
    const alert = alertIndex >= 0 ? this.alerts[alertIndex] : null;
    if (alertIndex >= 0) {
      this.alerts.splice(alertIndex, 1);
    }

    obs.status = 'idle';
    obs.activeAlertId = null;
    obs.activeMysteryId = null;
    obs.progress = 0;

    if (!alert) return;

    const mystery = this.activeMysteries.get(alert.mysteryInstanceId);
    const template = MYSTERY_TEMPLATES.find((t) => t.id === alert.mysteryTemplateId);
    if (!mystery || !template) return;

    mystery.completedSteps += 1;
    mystery.linkedObservatories.push(obs.id);
    this.score += 75;

    const nextStepIndex = alert.stepIndex + 1;
    if (nextStepIndex < template.steps.length) {
      // Spawn next linked alert in the Multi-Messenger Chain!
      const nextStep = template.steps[nextStepIndex];
      const followUp: CosmicAlert = {
        id: `alert_${this.alertSeq++}`,
        mysteryInstanceId: mystery.instanceId,
        mysteryTemplateId: template.id,
        mysteryName: template.name,
        stepIndex: nextStepIndex,
        totalSteps: template.steps.length,
        targetObservatory: nextStep.observatory,
        alertTitle: nextStep.alertTitle,
        clueText: nextStep.clueText,
        hourCost: nextStep.hourCost,
        scanSeconds: nextStep.scanSeconds,
        timeRemaining: 28,
        maxTime: 28,
        isChainFollowUp: true,
        previousObservatory: obs.id,
        assigned: false,
      };
      this.alerts.unshift(followUp);
      this.selectedAlertId = followUp.id;
      this.emitFeedback('CHAIN LINK READY!', '#34d399', obs.id);
      this.emit('chainStep', { from: obs.id, to: nextStep.observatory, alert: followUp });

      if (!this.seenConcepts.has('multi_messenger') && this.tutorial.active) {
        this.showConcept('multi_messenger');
      } else if (nextStep.observatory === 'lisa' && !this.seenConcepts.has('gravitational_waves')) {
        this.showConcept('gravitational_waves');
      }
    } else {
      // Full Multi-Messenger Mystery SOLVED!
      this.activeMysteries.delete(mystery.instanceId);
      this.mysteriesSolved += 1;
      this.chainsCompleted += 1;
      this.hours = Math.min(this.maxHours, this.hours + mystery.rewardHours);
      this.score += mystery.rewardScore;

      this.emitFeedback(
        `+${mystery.rewardHours}h CHAIN SOLVED!`,
        '#fbbf24',
        obs.id,
      );
      this.emit('mysterySolved', {
        mystery,
        linkedObservatories: [...mystery.linkedObservatories],
        hoursEarned: mystery.rewardHours,
        scoreEarned: mystery.rewardScore,
      } satisfies ChainCompletePayload);

      // Finish tutorial on first solved mystery!
      if (this.tutorial.active) {
        this.tutorial = { active: false, step: 4 };
        this.profile.tutorialCompleted = true;
        this.spawnRandomMystery();
        this.spawnRandomMystery();
        this.autoSelectFirstAlert();
      }

      // Advance Symposium tracker (every 3 mysteries!)
      this.symposiumProgress += 1;
      if (this.symposiumProgress >= 3) {
        this.symposiumProgress = 0;
        this.symposiumActive = true;
        this.symposiumTimeLeft = SYMPOSIUM_DURATION_SECONDS;
        this.hours = Math.min(this.maxHours, this.hours + 6);
        this.emitFeedback('GLOBAL SYMPOSIUM! 2× SPEED +6h', '#fbbf24');
        this.emit('symposiumStart');
        this.showConcept('symposium');
      }

      this.persistProfile();
    }

    if (!this.selectedAlertId) {
      this.autoSelectFirstAlert();
    }
    this.emitState();
  }

  private handleExpiredAlert(alert: CosmicAlert): void {
    const idx = this.alerts.findIndex((a) => a.id === alert.id);
    if (idx >= 0) this.alerts.splice(idx, 1);
    if (this.selectedAlertId === alert.id) {
      this.selectedAlertId = null;
      this.autoSelectFirstAlert();
    }
    this.activeMysteries.delete(alert.mysteryInstanceId);
    this.hours = Math.max(0, this.hours - 2);
    this.emitFeedback('MISSED WINDOW (-2h)', '#f87171', alert.targetObservatory);
    this.emit('errorSfx');
    this.checkDepletion();
  }

  private executeSolarFlare(): void {
    const vulnerable = OBSERVATORIES.filter((o) => o.vulnerableToFlare).map((o) => o.id);
    // Shuffle deterministically-ish with Math.random and blind 2 observatories (3 at higher ranks)
    const count = this.mysteriesSolved >= 6 ? 3 : 2;
    const candidates = vulnerable.filter((id) => this.observatories[id].status !== 'blinded');
    const blindedIds: ObservatoryId[] = [];

    for (let i = 0; i < count && candidates.length > 0; i++) {
      const pickIdx = Math.floor(Math.random() * candidates.length);
      const id = candidates.splice(pickIdx, 1)[0];
      const obs = this.observatories[id];

      // If it was mid-scan, release its alert back to the feed so the player doesn't lose the mystery unfairly!
      if (obs.status === 'observing' && obs.activeAlertId) {
        const alert = this.alerts.find((a) => a.id === obs.activeAlertId);
        if (alert) {
          alert.assigned = false;
          alert.timeRemaining = Math.max(alert.timeRemaining, 20);
        }
      }

      obs.status = 'blinded';
      obs.activeAlertId = null;
      obs.activeMysteryId = null;
      obs.progress = 0;
      obs.repairProgress = 0;
      blindedIds.push(id);
    }

    if (blindedIds.length > 0) {
      this.emit('solarFlare', blindedIds);
      this.emitFeedback('SOLAR FLARE! OPTICAL/IR BLINDED', '#f87171');
      this.showConcept('solar_flare');
    }
  }

  private spawnRandomMystery(): void {
    // Prefer templates not currently active
    const activeIds = new Set(Array.from(this.activeMysteries.values()).map((m) => m.templateId));
    const pool = MYSTERY_TEMPLATES.filter((t) => !activeIds.has(t.id));
    const choices = pool.length > 0 ? pool : MYSTERY_TEMPLATES;
    const template = choices[Math.floor(Math.random() * choices.length)];
    this.spawnMysteryFromTemplate(template, false);
  }

  private spawnMysteryFromTemplate(template: (typeof MYSTERY_TEMPLATES)[number], isTutorial: boolean): void {
    const instanceId = `myst_${this.mysterySeq++}`;
    const firstStep = template.steps[0];
    const mystery: ActiveMystery = {
      instanceId,
      templateId: template.id,
      name: template.name,
      totalSteps: template.steps.length,
      completedSteps: 0,
      linkedObservatories: [],
      rewardHours: template.rewardHours,
      rewardScore: template.rewardScore,
    };
    this.activeMysteries.set(instanceId, mystery);

    const alert: CosmicAlert = {
      id: `alert_${this.alertSeq++}`,
      mysteryInstanceId: instanceId,
      mysteryTemplateId: template.id,
      mysteryName: template.name,
      stepIndex: 0,
      totalSteps: template.steps.length,
      targetObservatory: firstStep.observatory,
      alertTitle: firstStep.alertTitle,
      clueText: firstStep.clueText,
      hourCost: firstStep.hourCost,
      scanSeconds: firstStep.scanSeconds,
      timeRemaining: isTutorial ? 99 : 30,
      maxTime: isTutorial ? 99 : 30,
      isChainFollowUp: false,
      previousObservatory: null,
      assigned: false,
    };
    this.alerts.push(alert);
    this.emit('alertSpawned', alert);

    if (firstStep.observatory === 'lisa' && !this.seenConcepts.has('gravitational_waves') && !isTutorial) {
      this.showConcept('gravitational_waves');
    }
  }

  private checkDepletion(): void {
    const anyObserving = Object.values(this.observatories).some((o) => o.status === 'observing');
    const minAlertCost = this.alerts.reduce(
      (min, a) => (!a.assigned ? Math.min(min, a.hourCost) : min),
      3,
    );
    if (this.hours < Math.min(3, minAlertCost) && !anyObserving) {
      this.screen = 'gameover';
      this.persistProfile();
      this.emit('gameOver', this.getSnapshot());
    }
  }

  private emitFeedback(text: string, color: string, observatoryId?: ObservatoryId): void {
    this.emit('feedback', { text, color, observatoryId } satisfies FeedbackCalloutPayload);
  }
}
