import { LabAudio } from './audio';
import {
  CONCEPT_TRIGGERS,
  ENCYCLOPEDIA_ENTRIES,
  LAB_BADGES,
  LAB_MISSIONS,
  WIZARD_STEPS,
} from './content';
import {
  buildDistribution,
  computeEffectiveWavelength,
  HISTOGRAM_BINS,
  sampleLandingY,
  type DistributionCache,
} from './physics';
import { BenchRenderer } from './renderer';
import { DEFAULT_SAVE, loadLabSave, persistLabSave, setupLabAutoSave } from './storage';
import type {
  ActiveParticle,
  ParticleType,
  SaveData,
  ScreenHit,
  ScreenState,
  SimParams,
  WaveRipple,
} from './types';
import { LabUI } from './ui';

const MAX_RENDERED_HITS = 2600;
const MAX_ACTIVE_PARTICLES = 180;

class QuantumSlitLab {
  private renderer: BenchRenderer;
  private audio: LabAudio;
  private ui: LabUI;

  private screen: ScreenState = 'title';
  private paused = false;
  private time = 0;
  private lastRafTime = 0;

  private params: SimParams = {
    particleType: 'electron',
    momentumScale: 1.0,
    slitWidth: 1.0,
    slitSeparation: 1.2,
    wavelengthScale: 1.0,
    detectorOn: false,
    showTheoryCurve: true,
    streaming: false,
  };

  private dist: DistributionCache;
  private particles: ActiveParticle[] = [];
  private hits: ScreenHit[] = [];
  private histogram = new Int32Array(HISTOGRAM_BINS);
  private histogramMax = 1;
  private totalScreenShots = 0;
  private ripples: WaveRipple[] = [];

  private nextParticleId = 1;
  private streamAccumulator = 0;
  private burstQueue = 0;
  private burstAccumulator = 0;
  private muzzleFlash = 0;
  private collapseFlash = 0;

  // Session experiment counters for missions/wizard
  private electronWaveShots = 0;
  private collapsedShots = 0;
  private photonWaveShots = 0;
  private atomShots = 0;
  private opticsTuned = false;
  private momentumTuned = false;

  private tutorialStep = -1;
  private save: SaveData = structuredClone(DEFAULT_SAVE);
  private unsubscribeAutoSave: (() => void) | null = null;

  constructor() {
    const canvas = document.getElementById('bench-canvas') as HTMLCanvasElement;
    this.renderer = new BenchRenderer(canvas);
    this.audio = new LabAudio();
    this.dist = buildDistribution(this.params);

    this.ui = new LabUI({
      onStart: () => this.startLab(),
      onParticleChange: (t) => this.setParticleType(t),
      onMomentumChange: (v) => this.setMomentum(v),
      onSlitWidthChange: (v) => this.setSlitWidth(v),
      onSlitSepChange: (v) => this.setSlitSeparation(v),
      onWavelengthChange: (v) => this.setWavelength(v),
      onFireOne: () => this.fireSingle(),
      onFireBurst: () => this.fireBurst(50),
      onToggleStream: () => this.toggleStream(),
      onClearScreen: () => this.clearScreen(true),
      onToggleDetector: () => this.setDetector(!this.params.detectorOn),
      onToggleTheory: (show) => {
        this.params.showTheoryCurve = show;
        this.audio.playUi();
        this.syncUI();
      },
      onToggleMute: () => {
        this.audio.toggleMute();
        this.syncUI();
      },
      onWizardNext: () => this.advanceWizard(),
      onWizardSkip: () => this.finishWizard(),
      onRestartTutorial: () => {
        this.audio.playUi();
        this.tutorialStep = 0;
        this.ui.updateWizard(this.tutorialStep);
      },
      onSelectPrediction: (missionId, optId) => {
        this.audio.playUi();
        this.save.predictions[missionId] = optId;
        this.persist();
        this.syncUI();
      },
      onPlayUiClick: () => this.audio.playUi(),
    });

    // Pre-seed title screen background with a vivid emerald interference pattern
    this.seedTitleDemo();
    this.bindGlobalEvents();
    this.registerGameHandle();
    this.hydrateSave();

    // Preload audio assets asynchronously
    void this.audio.preload();

    // Start animation loop
    this.lastRafTime = performance.now();
    requestAnimationFrame((now) => this.loop(now));
  }

  private async hydrateSave(): Promise<void> {
    this.save = await loadLabSave();
    this.unsubscribeAutoSave = setupLabAutoSave(() => this.save);
    this.syncUI();
  }

  private seedTitleDemo(): void {
    this.clearScreen(false);
    for (let i = 0; i < 320; i++) {
      this.recordHit(sampleLandingY(this.dist), false, 'electron', true);
    }
  }

  private bindGlobalEvents(): void {
    window.addEventListener('resize', () => this.renderer.resize());
    window.addEventListener('lab-refresh-modal', () => this.ui.renderModalContent(this.save));

    window.addEventListener('keydown', (e) => {
      if (this.screen !== 'playing') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          this.startLab();
        }
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        this.fireSingle();
      } else if (e.code === 'KeyB') {
        this.fireBurst(50);
      } else if (e.code === 'KeyS') {
        this.toggleStream();
      } else if (e.code === 'KeyD') {
        this.setDetector(!this.params.detectorOn);
      } else if (e.code === 'KeyC') {
        this.clearScreen(true);
      }
    });
  }

  private registerGameHandle(): void {
    const self = this;
    window.game = {
      get state() {
        const { displayNm } = computeEffectiveWavelength(self.params);
        return {
          screen: self.screen,
          score: self.save.score,
          lives: 1,
          shots: self.totalScreenShots,
          detectorOn: self.params.detectorOn,
          particleType: self.params.particleType,
          effectiveLambdaNm: displayNm,
          badgesUnlocked: self.save.unlockedBadges.length,
          missionsCompleted: self.save.completedMissions.length,
          tutorialStep: self.tutorialStep,
          streaming: self.params.streaming,
          player: { x: 0, y: 0 },
        };
      },
      sim(seconds: number) {
        const dt = 1 / 60;
        const steps = Math.max(1, Math.round(seconds / dt));
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
        self.renderFrame();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      fireBurst(count = 50) {
        self.fireBurst(count);
      },
      setDetector(on: boolean) {
        self.setDetector(on);
      },
    };
  }

  private startLab(): void {
    if (this.screen === 'playing') return;
    this.screen = 'playing';
    this.audio.unlockAndStartBgm();
    this.audio.playUi();

    this.ui.showGameplay();
    this.clearScreen(false);
    this.renderer.resize();

    // Launch step-by-step wizard for new learners
    if (!this.save.tutorialCompleted) {
      this.tutorialStep = 0;
      this.ui.updateWizard(0);
    } else {
      this.tutorialStep = -1;
      this.ui.updateWizard(-1);
    }

    this.syncUI();
  }

  private setParticleType(type: ParticleType): void {
    if (this.params.particleType === type) return;
    this.audio.unlockAndStartBgm();
    this.audio.playUi();
    this.params.particleType = type;
    this.rebuildPhysics(true);

    if (type === 'atom') {
      this.triggerConcept('atom_selected');
    }
    this.syncUI();
  }

  private setMomentum(val: number): void {
    this.params.momentumScale = val;
    this.momentumTuned = true;
    this.rebuildPhysics(false);
    if (this.tutorialStep === 2) {
      this.advanceWizard();
    }
    this.syncUI();
  }

  private setSlitWidth(val: number): void {
    this.params.slitWidth = val;
    this.opticsTuned = true;
    this.rebuildPhysics(false);
    this.triggerConcept('optics_tuned');
    if (this.tutorialStep === 2) {
      this.advanceWizard();
    }
    this.syncUI();
  }

  private setSlitSeparation(val: number): void {
    this.params.slitSeparation = val;
    this.opticsTuned = true;
    this.rebuildPhysics(false);
    this.triggerConcept('optics_tuned');
    if (this.tutorialStep === 2) {
      this.advanceWizard();
    }
    this.syncUI();
  }

  private setWavelength(val: number): void {
    this.params.wavelengthScale = val;
    this.opticsTuned = true;
    this.rebuildPhysics(false);
    this.triggerConcept('optics_tuned');
    if (this.tutorialStep === 2) {
      this.advanceWizard();
    }
    this.syncUI();
  }

  private setDetector(on: boolean): void {
    if (this.params.detectorOn === on) return;
    this.audio.unlockAndStartBgm();
    this.params.detectorOn = on;
    this.audio.playDetector(on);
    this.collapseFlash = 1.0;

    // Clear old incompatible hits so the instant transition to 2 bands (or back to stripes) is crystal clear
    this.clearScreen(false);
    this.rebuildPhysics(false);

    if (on) {
      this.triggerConcept('detector_activated');
      if (this.tutorialStep === 3) {
        this.advanceWizard();
      }
      // Fire a quick automatic sample volley of 24 particles if not streaming so player sees immediate collapse
      if (!this.params.streaming) {
        this.burstQueue += 24;
      }
    }

    this.syncUI();
  }

  private rebuildPhysics(clearDots: boolean): void {
    this.dist = buildDistribution(this.params);
    if (clearDots) {
      this.clearScreen(false);
    }
  }

  public fireSingle(): void {
    this.audio.unlockAndStartBgm();
    this.spawnParticle();
    this.audio.playFire();
    this.muzzleFlash = 1.0;

    if (this.tutorialStep === 0) {
      this.advanceWizard();
    }
  }

  public fireBurst(count = 50): void {
    this.audio.unlockAndStartBgm();
    this.burstQueue = Math.min(400, this.burstQueue + count);
    this.audio.playBurst();
    this.muzzleFlash = 1.0;
  }

  private toggleStream(): void {
    this.audio.unlockAndStartBgm();
    this.params.streaming = !this.params.streaming;
    this.audio.playUi();
    this.syncUI();
  }

  private clearScreen(withAudio: boolean): void {
    this.hits = [];
    this.histogram.fill(0);
    this.histogramMax = 1;
    this.totalScreenShots = 0;
    this.particles = [];
    this.burstQueue = 0;
    if (withAudio) {
      this.audio.playClear();
    }
    this.syncUI();
  }

  private spawnParticle(): void {
    if (this.particles.length >= MAX_ACTIVE_PARTICLES) {
      // Immediately land oldest particle so burst/stream stays crisp and responsive
      const oldest = this.particles.shift();
      if (oldest) {
        this.recordHit(oldest.targetY, oldest.collapsed, oldest.type, false);
      }
    }

    const targetY = sampleLandingY(this.dist);
    const slitIndex: 0 | 1 = this.params.detectorOn
      ? (targetY < 0 ? 0 : 1)
      : (Math.random() < 0.5 ? 0 : 1);

    this.particles.push({
      id: this.nextParticleId++,
      progress: 0,
      targetY,
      slitIndex,
      collapsed: this.params.detectorOn,
      speed: 1.7 + Math.random() * 0.45,
      type: this.params.particleType,
      preSlitOffset: (Math.random() - 0.5) * 1.4,
    });

    if (this.ripples.length < 10) {
      this.ripples.push({
        originX: 0,
        originY: 0,
        radius: 0.01,
        alpha: 0.42,
        collapsed: this.params.detectorOn,
      });
    }
  }

  private recordHit(y: number, collapsed: boolean, type: ParticleType, silent: boolean): void {
    this.totalScreenShots++;
    if (!silent) {
      this.save.totalShotsLifetime++;
    }

    this.hits.push({
      y,
      xJitter: (Math.random() - 0.5) * 2,
      collapsed,
      type,
      age: silent ? 1.0 : 0,
    });
    if (this.hits.length > MAX_RENDERED_HITS) {
      this.hits.shift();
    }

    const bin = Math.max(0, Math.min(HISTOGRAM_BINS - 1, Math.floor(((y + 1) * 0.5) * HISTOGRAM_BINS)));
    this.histogram[bin]++;
    if (this.histogram[bin] > this.histogramMax) {
      this.histogramMax = this.histogram[bin];
    }

    if (!silent) {
      this.audio.playHit(collapsed);

      if (collapsed) {
        this.collapsedShots++;
      } else {
        if (type === 'electron') this.electronWaveShots++;
        if (type === 'photon') this.photonWaveShots++;
      }
      if (type === 'atom') this.atomShots++;

      // Automatic educational triggers & tutorial progression
      if (!collapsed && this.totalScreenShots >= 65) {
        this.triggerConcept('interference_seen');
      }
      if (this.tutorialStep === 1 && this.totalScreenShots >= 80) {
        this.advanceWizard();
      }

      this.evaluateProgress();
    }
  }

  private triggerConcept(key: string): void {
    const trigger = CONCEPT_TRIGGERS[key];
    if (!trigger) return;

    this.unlockEncyclopediaEntry(trigger.entryId, false);

    if (this.save.seenConcepts.includes(key)) return;
    this.save.seenConcepts.push(key);
    this.ui.showConceptPopup(trigger);
    this.persist();
  }

  private unlockEncyclopediaEntry(entryId: string, showToast: boolean): void {
    if (this.save.unlockedEncyclopedia.includes(entryId)) return;
    this.save.unlockedEncyclopedia.push(entryId);
    const entry = ENCYCLOPEDIA_ENTRIES.find((e) => e.id === entryId);
    if (showToast && entry) {
      this.audio.playUnlock();
      this.ui.showToast('📖', 'Encyclopedia Unlocked', entry.title);
    }
    this.checkScholarBadge();
    this.persist();
  }

  private unlockBadge(badgeId: string): void {
    if (this.save.unlockedBadges.includes(badgeId)) return;
    this.save.unlockedBadges.push(badgeId);
    const badge = LAB_BADGES.find((b) => b.id === badgeId);
    if (badge) {
      this.save.score += badge.points;
      this.audio.playUnlock();
      this.ui.showToast(badge.icon, 'Lab Badge Earned!', `${badge.name} (+${badge.points})`);
    }
    this.persist();
  }

  private completeMission(missionId: string): void {
    if (this.save.completedMissions.includes(missionId)) return;
    const mission = LAB_MISSIONS.find((m) => m.id === missionId);
    if (!mission) return;

    this.save.completedMissions.push(missionId);
    this.save.score += 50;
    for (const eid of mission.encyclopediaIds) {
      this.unlockEncyclopediaEntry(eid, false);
    }
    this.unlockBadge(mission.badgeId);
    this.persist();
  }

  private checkScholarBadge(): void {
    if (this.save.unlockedEncyclopedia.length >= ENCYCLOPEDIA_ENTRIES.length) {
      this.unlockBadge('badge_scholar');
    }
  }

  private evaluateProgress(): void {
    // Mission 1: 150+ electrons with Detector OFF
    if (this.electronWaveShots >= 150) {
      this.completeMission('mission_wave');
    }
    // Mission 2: 120+ collapsed impacts with Detector ON
    if (this.collapsedShots >= 120) {
      this.completeMission('mission_collapse');
    }
    // Mission 3: Photons + optics tuned + 100+ shots
    if (this.photonWaveShots >= 100 && (this.opticsTuned || this.params.wavelengthScale !== 1.0)) {
      this.completeMission('mission_photon');
    }
    // Mission 4: Atoms + momentum tuned + 100+ shots
    if (this.atomShots >= 100 && (this.momentumTuned || this.params.momentumScale !== 1.0)) {
      this.completeMission('mission_atom');
    }
    // Mission 5: 1,000+ shots on screen at once
    if (this.totalScreenShots >= 1000) {
      this.completeMission('mission_thousand');
    }
  }

  private advanceWizard(): void {
    this.audio.playUi();
    if (this.tutorialStep < 0) return;
    this.tutorialStep++;
    if (this.tutorialStep >= WIZARD_STEPS.length) {
      this.finishWizard();
    } else {
      this.ui.updateWizard(this.tutorialStep);
    }
  }

  private finishWizard(): void {
    this.tutorialStep = -1;
    this.save.tutorialCompleted = true;
    this.ui.updateWizard(-1);
    this.persist();
  }

  private persist(): void {
    void persistLabSave(this.save);
  }

  private syncUI(): void {
    this.ui.syncControls(this.params, this.totalScreenShots, this.save, this.audio.isMuted());
  }

  private step(dt: number): void {
    this.time += dt;
    this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * 4.5);
    this.collapseFlash = Math.max(0, this.collapseFlash - dt * 2.2);

    // Title demo fires gentle ambient particles
    if (this.screen === 'title') {
      this.streamAccumulator += dt * 18;
      while (this.streamAccumulator >= 1) {
        this.streamAccumulator -= 1;
        this.spawnParticle();
      }
    } else {
      // Gameplay burst queue (~85/sec)
      if (this.burstQueue > 0) {
        this.burstAccumulator += dt * 85;
        while (this.burstAccumulator >= 1 && this.burstQueue > 0) {
          this.burstAccumulator -= 1;
          this.burstQueue--;
          this.spawnParticle();
          this.muzzleFlash = 0.65;
        }
      }

      // Gameplay continuous stream (~48/sec)
      if (this.params.streaming) {
        this.streamAccumulator += dt * 48;
        while (this.streamAccumulator >= 1) {
          this.streamAccumulator -= 1;
          this.spawnParticle();
          this.muzzleFlash = 0.5;
        }
      }
    }

    // Advance active flying particles
    let landedAny = false;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.progress += p.speed * dt;
      if (p.progress >= 1.0) {
        this.particles.splice(i, 1);
        this.recordHit(p.targetY, p.collapsed, p.type, this.screen === 'title');
        landedAny = true;
      }
    }

    // Age recent hit sparks
    for (let i = Math.max(0, this.hits.length - 120); i < this.hits.length; i++) {
      if (this.hits[i].age < 1.0) {
        this.hits[i].age += dt;
      }
    }

    // Advance ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.radius += dt * 0.42;
      r.alpha -= dt * 0.9;
      if (r.alpha <= 0) {
        this.ripples.splice(i, 1);
      }
    }

    if (landedAny && this.screen === 'playing') {
      this.syncUI();
    }
  }

  private renderFrame(): void {
    const safe = this.ui.getSafeBenchBounds();
    this.renderer.render({
      params: this.params,
      dist: this.dist,
      particles: this.particles,
      hits: this.hits,
      histogram: this.histogram,
      histogramMax: this.histogramMax,
      ripples: this.ripples,
      time: this.time,
      muzzleFlash: this.muzzleFlash,
      collapseFlash: this.collapseFlash,
      isTitleDemo: this.screen === 'title',
      safeTop: safe.top,
      safeBottom: safe.bottom,
    });
  }

  private loop(now: number): void {
    const rawDt = Math.min(0.05, Math.max(0, (now - this.lastRafTime) / 1000));
    this.lastRafTime = now;

    if (!this.paused) {
      this.step(rawDt);
    }
    this.renderFrame();
    requestAnimationFrame((t) => this.loop(t));
  }
}

document.fonts.ready.finally(() => {
  new QuantumSlitLab();
});
