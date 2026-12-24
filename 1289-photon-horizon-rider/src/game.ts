import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { CosmicAudio } from './audio';
import {
  computeCosmology,
  MILESTONES,
  TOTAL_COMOVING_GLY,
  TOTAL_LIGHT_TRAVEL_GYR,
} from './cosmology';
import { CosmicRenderer } from './renderer';
import type {
  DensityWave,
  FloatingCue,
  GameScreen,
  MetricMarker,
  MilestoneDef,
  Particle,
  SaveData,
  ShockwaveRing,
} from './types';

const DEFAULT_SAVE: SaveData = {
  bestScore: 0,
  completedRuns: 0,
};

// Journey takes ~56s of smooth flight (excluding reading pauses)
const BASE_PROGRESS_PER_SEC = 1 / 58;
const RESONANCE_WINDOW_PX = 66;
const PERFECT_WINDOW_PX = 28;
const BOOST_COOLDOWN_SEC = 0.28;

export interface UIBindings {
  hud: HTMLElement;
  titleOverlay: HTMLElement;
  tutorialOverlay: HTMLElement;
  milestoneOverlay: HTMLElement;
  summaryOverlay: HTMLElement;
  hudLightTime: HTMLElement;
  hudLightDist: HTMLElement;
  hudComoving: HTMLElement;
  hudStretch: HTMLElement;
  hudEpoch: HTMLElement;
  hudScore: HTMLElement;
  hudStreak: HTMLElement;
  hudProgressPct: HTMLElement;
  hudProgressFill: HTMLElement;
  hudProgressMarkers: HTMLElement;
  boostHintText: HTMLElement;
  btnBoost: HTMLButtonElement;
  muteIcon: HTMLElement;
  titleControlNote: HTMLElement;
  titleBestScore: HTMLElement;
  tutorialStepBadge: HTMLElement;
  tutorialTitle: HTMLElement;
  tutorialBody: HTMLElement;
  tutorialPrompt: HTMLElement;
  btnTutorialNext: HTMLButtonElement;
  milestoneBadge: HTMLElement;
  milestoneTimeTag: HTMLElement;
  milestoneTitle: HTMLElement;
  milestoneBody: HTMLElement;
  msBarLight: HTMLElement;
  msValLight: HTMLElement;
  msBarComoving: HTMLElement;
  msValComoving: HTMLElement;
  milestoneRealworld: HTMLElement;
  sumScore: HTMLElement;
  sumWaves: HTMLElement;
  sumStreak: HTMLElement;
  sumBest: HTMLElement;
}

export class PhotonHorizonGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer: CosmicRenderer;
  private audio: CosmicAudio;
  private ui: UIBindings;

  public screen: GameScreen = 'title';
  public tutorialStep = 0; // 1 = intro, 2 = practice boost
  public progress = 0; // 0 -> 1 (380k yr -> 13.8 Gyr / 46.5 Gly)
  public score = 0;
  public streak = 0;
  public bestStreak = 0;
  public wavesBoosted = 0;
  public wavesTotal = 0;
  public paused = false;

  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;
  private scrollDistance = 0;
  private boostTimer = 0;
  private dragTimer = 0;
  private boostCooldown = 0;
  private slowMoFactor = 1;
  private pendingMilestone: MilestoneDef | null = null;
  private activeMilestone: MilestoneDef | null = null;
  private shownMilestones = new Set<string>();
  private modalGuardTimer = 0;

  private waves: DensityWave[] = [];
  private nextWaveId = 1;
  private waveSpawnTimer = 2.0;
  private shockwaves: ShockwaveRing[] = [];
  private particles: Particle[] = [];
  private cues: FloatingCue[] = [];
  private markers: MetricMarker[] = [];

  private saveData: SaveData = { ...DEFAULT_SAVE };
  private isCoarsePointer = false;
  private lastGamepadPressed = false;

  constructor(canvas: HTMLCanvasElement, ui: UIBindings) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;
    this.ui = ui;
    this.renderer = new CosmicRenderer();
    this.audio = new CosmicAudio();

    this.isCoarsePointer =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: coarse)').matches;

    this.buildMarkers();
    this.buildProgressMilestoneDots();
    this.updateControlCopy();
    this.resize();
    void this.hydrateSave();
    void this.audio.preload();
    this.syncOverlays();
  }

  private async hydrateSave(): Promise<void> {
    try {
      const loaded = await loadState<SaveData>('photon_horizon_save', DEFAULT_SAVE);
      if (loaded && typeof loaded === 'object') {
        this.saveData = {
          bestScore: Number.isFinite(loaded.bestScore) ? loaded.bestScore : 0,
          completedRuns: Number.isFinite(loaded.completedRuns) ? loaded.completedRuns : 0,
        };
      }
    } catch {
      this.saveData = { ...DEFAULT_SAVE };
    }
    this.updateTitleBestScore();
    this.syncMuteIcon();
  }

  private updateTitleBestScore(): void {
    if (this.saveData.bestScore > 0) {
      this.ui.titleBestScore.textContent = `Best Score: ${this.saveData.bestScore.toLocaleString()}`;
      this.ui.titleBestScore.classList.remove('hidden');
    } else {
      this.ui.titleBestScore.classList.add('hidden');
    }
  }

  private buildMarkers(): void {
    const epochLabels: Record<number, string> = {
      0: 'Big Bang Afterglow',
      2: 'Early Galaxies',
      4: 'Cosmic Noon',
      6: 'Galaxy Clusters',
      8: 'Milky Way Disk',
      10: 'Solar System',
      12: 'Dark Energy Era',
    };
    this.markers = [];
    for (let gyr = 0; gyr <= 13; gyr += 1) {
      this.markers.push({
        p: gyr / TOTAL_LIGHT_TRAVEL_GYR,
        gyr,
        label: epochLabels[gyr],
      });
    }
  }

  private buildProgressMilestoneDots(): void {
    this.ui.hudProgressMarkers.innerHTML = '';
    for (const ms of MILESTONES) {
      const dot = document.createElement('div');
      dot.className = 'progress-dot';
      dot.dataset.msId = ms.id;
      dot.style.left = `${(ms.triggerProgress * 100).toFixed(1)}%`;
      this.ui.hudProgressMarkers.appendChild(dot);
    }
  }

  private updateControlCopy(): void {
    if (this.isCoarsePointer) {
      this.ui.boostHintText.textContent = 'TAP anywhere to Boost on Wave';
      this.ui.titleControlNote.textContent = 'Tap START JOURNEY to begin';
    } else {
      this.ui.boostHintText.textContent = 'SPACE / CLICK — Boost on Wave';
      this.ui.titleControlNote.textContent = 'Press SPACE, Click, or Tap to begin';
    }
  }

  public get photonX(): number {
    // Keep photon comfortably left-of-center so stretching space behind is clearly visible,
    // and incoming waves have plenty of telegraph distance on the right.
    const ratio = this.width < 520 ? 0.36 : 0.42;
    return Math.round(this.width * ratio);
  }

  public get photonY(): number {
    return Math.round(this.height * 0.49);
  }

  public resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    this.width = Math.max(320, Math.round(rect?.width ?? window.innerWidth));
    this.height = Math.max(240, Math.round(rect?.height ?? window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public startNewRun(): void {
    this.audio.unlockAndStartBgm();
    this.progress = 0;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.wavesBoosted = 0;
    this.wavesTotal = 0;
    this.boostTimer = 0;
    this.dragTimer = 0;
    this.boostCooldown = 0;
    this.slowMoFactor = 1;
    this.pendingMilestone = null;
    this.activeMilestone = null;
    this.shownMilestones.clear();
    this.waves = [];
    this.shockwaves = [];
    this.particles = [];
    this.cues = [];
    this.waveSpawnTimer = 1.6;
    this.paused = false;

    // Enter interactive tutorial step 1
    this.screen = 'tutorial';
    this.tutorialStep = 1;
    this.modalGuardTimer = 0.25;
    this.updateTutorialUI();
    this.syncOverlays();
    this.updateHud();
    this.audio.playPopup();
  }

  public advanceTutorial(): void {
    if (this.screen !== 'tutorial') return;
    this.audio.unlockAndStartBgm();
    if (this.tutorialStep === 1) {
      this.tutorialStep = 2;
      this.waves = [];
      this.spawnTutorialWave();
      this.updateTutorialUI();
      this.audio.playPopup();
    } else {
      this.finishTutorial();
    }
  }

  public skipTutorial(): void {
    if (this.screen !== 'tutorial') return;
    this.audio.unlockAndStartBgm();
    this.finishTutorial();
  }

  private finishTutorial(): void {
    this.screen = 'playing';
    this.tutorialStep = 0;
    this.waves = [];
    this.waveSpawnTimer = 1.5;
    this.syncOverlays();
    this.updateHud();
  }

  private spawnTutorialWave(): void {
    this.waves.push({
      id: this.nextWaveId++,
      relX: Math.min(this.width * 0.48, 360),
      speed: 135,
      amplitude: 16,
      intensity: 1,
      state: 'approaching',
      isTutorial: true,
    });
  }

  private updateTutorialUI(): void {
    if (this.tutorialStep === 1) {
      this.ui.tutorialStepBadge.textContent = 'TUTORIAL 1 / 2';
      this.ui.tutorialTitle.textContent = 'Ride the Ancient CMB Photon';
      this.ui.tutorialBody.textContent =
        'You are riding a beam of light emitted 380,000 years after the Big Bang. As you fly forward, watch the vertical gridlines behind you stretch apart—that is space expanding!';
      this.ui.tutorialPrompt.textContent = 'Goal: Reach Earth today at 13.8 Gyr (46.5 Gly)';
      this.ui.btnTutorialNext.textContent = 'NEXT: TRY A BOOST';
      this.ui.btnTutorialNext.classList.remove('hidden');
    } else {
      this.ui.tutorialStepBadge.textContent = 'TUTORIAL 2 / 2';
      this.ui.tutorialTitle.textContent = 'Boost Through Cosmic Density Waves';
      this.ui.tutorialBody.textContent =
        'A glowing Cosmic Density Wave is approaching! Wait until its ring turns gold near your photon, then trigger a boost to surf through with an indigo shockwave.';
      this.ui.tutorialPrompt.textContent = this.isCoarsePointer
        ? 'TAP anywhere when the ring glows GOLD!'
        : 'Press SPACE or CLICK when the ring glows GOLD!';
      this.ui.btnTutorialNext.classList.add('hidden');
    }
  }

  public triggerBoost(): void {
    this.audio.unlockAndStartBgm();

    if (this.screen === 'title') {
      this.startNewRun();
      return;
    }

    if (this.screen === 'milestone') {
      if (this.modalGuardTimer <= 0) {
        this.dismissMilestone();
      }
      return;
    }

    if (this.screen === 'summary') {
      if (this.modalGuardTimer <= 0) {
        this.startNewRun();
      }
      return;
    }

    if (this.screen === 'tutorial' && this.tutorialStep === 1) {
      if (this.modalGuardTimer <= 0) {
        this.advanceTutorial();
      }
      return;
    }

    if (this.boostCooldown > 0) return;
    this.boostCooldown = BOOST_COOLDOWN_SEC;

    // Pulse the boost pill button visually
    this.ui.btnBoost.classList.add('active-pulse');
    window.setTimeout(() => this.ui.btnBoost.classList.remove('active-pulse'), 140);

    // Find closest approaching wave within resonance window
    let bestWave: DensityWave | null = null;
    let bestDist = Infinity;
    for (const wave of this.waves) {
      if (wave.state !== 'approaching') continue;
      const dist = Math.abs(wave.relX);
      if (dist <= RESONANCE_WINDOW_PX && dist < bestDist) {
        bestDist = dist;
        bestWave = wave;
      }
    }

    if (bestWave) {
      bestWave.state = 'boosted';
      const isPerfect = bestDist <= PERFECT_WINDOW_PX;
      this.boostTimer = isPerfect ? 0.72 : 0.52;
      this.dragTimer = 0;

      if (bestWave.isTutorial) {
        this.spawnIndigoShockwave(true);
        this.spawnBurstParticles(22, '#57e8ff', '#ffd470');
        this.audio.playBoostChime(2);
        this.addCue(this.photonX, this.photonY - 46, 'RESONANCE BOOST!', 'Journey Starting...', '#57e8ff');
        this.finishTutorial();
        return;
      }

      this.wavesBoosted += 1;
      this.wavesTotal += 1;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);

      const mult = Math.min(4, 1 + Math.floor(this.streak / 3));
      const pts = (isPerfect ? 250 : 150) * mult;
      this.score += pts;

      this.spawnIndigoShockwave(isPerfect);
      this.spawnBurstParticles(isPerfect ? 24 : 16, '#7a6dff', '#57e8ff');
      this.audio.playBoostChime(this.streak);

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate(isPerfect ? 18 : 10);
        } catch {
          // Ignore unsupported haptics
        }
      }

      this.addCue(
        this.photonX,
        this.photonY - 44,
        isPerfect ? `PERFECT! +${pts}` : `GREAT! +${pts}`,
        this.streak >= 2 ? `RESONANCE ×${this.streak}` : undefined,
        isPerfect ? '#ffd470' : '#57e8ff',
      );
      this.updateHud();
    } else {
      // Off-beat gentle surge (doesn't punish heavily, encourages timing)
      this.boostTimer = Math.max(this.boostTimer, 0.22);
      this.audio.playWhoosh();
      this.shockwaves.push({
        x: this.photonX,
        y: this.photonY,
        radius: 14,
        maxRadius: 56,
        alpha: 0.45,
        color: 'rgba(130, 152, 255, 0.75)',
        lineWidth: 2,
      });
    }
  }

  private spawnIndigoShockwave(isPerfect: boolean): void {
    // Vibrant indigo shockwave ring + crisp inner cyan harmonic ring
    this.shockwaves.push({
      x: this.photonX,
      y: this.photonY,
      radius: 16,
      maxRadius: isPerfect ? 185 : 140,
      alpha: 0.95,
      color: '#6b5cff',
      lineWidth: isPerfect ? 5.5 : 4,
    });
    this.shockwaves.push({
      x: this.photonX,
      y: this.photonY,
      radius: 10,
      maxRadius: isPerfect ? 135 : 98,
      alpha: 0.9,
      color: isPerfect ? '#ffd470' : '#57e8ff',
      lineWidth: 2.5,
    });
  }

  private spawnBurstParticles(count: number, c1: string, c2: string): void {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 70 + Math.random() * 190;
      this.particles.push({
        x: this.photonX,
        y: this.photonY,
        vx: Math.cos(ang) * spd - 35,
        vy: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        size: 2 + Math.random() * 2.8,
        color: i % 2 === 0 ? c1 : c2,
      });
    }
  }

  private addCue(x: number, y: number, text: string, subtext: string | undefined, color: string): void {
    this.cues.push({
      x,
      y,
      vy: -42,
      text,
      subtext,
      color,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  private openMilestone(ms: MilestoneDef): void {
    this.activeMilestone = ms;
    this.pendingMilestone = null;
    this.shownMilestones.add(ms.id);
    this.screen = 'milestone';
    this.modalGuardTimer = 0.4;

    const cosmo = computeCosmology(this.progress);
    this.ui.milestoneBadge.textContent = ms.badge;
    this.ui.milestoneTimeTag.textContent = `${cosmo.lightTravelGyr.toFixed(1)} Gyr • ${cosmo.comovingGly.toFixed(1)} Gly`;
    this.ui.milestoneTitle.textContent = ms.title;
    this.ui.milestoneBody.textContent = ms.body;
    this.ui.milestoneRealworld.textContent = ms.realWorld;

    const maxBar = Math.max(12, cosmo.comovingGly * 1.05);
    this.ui.msBarLight.style.width = `${Math.max(6, (cosmo.lightTravelGyr / maxBar) * 100).toFixed(1)}%`;
    this.ui.msBarComoving.style.width = `${Math.max(12, (cosmo.comovingGly / maxBar) * 100).toFixed(1)}%`;
    this.ui.msValLight.textContent = `${cosmo.lightTravelGyr.toFixed(1)} Gly`;
    this.ui.msValComoving.textContent = `${cosmo.comovingGly.toFixed(1)} Gly`;

    this.audio.playPopup();
    this.syncOverlays();
  }

  public dismissMilestone(): void {
    if (this.screen !== 'milestone') return;
    this.activeMilestone = null;
    this.slowMoFactor = 1;
    this.screen = 'playing';
    // Push any wave right on top of the photon slightly forward so the player gets a fair breath
    for (const w of this.waves) {
      if (w.state === 'approaching' && w.relX > -40 && w.relX < 180) {
        w.relX = 220;
      }
    }
    this.syncOverlays();
  }

  private completeJourney(): void {
    this.progress = 1;
    this.screen = 'summary';
    this.modalGuardTimer = 0.45;
    this.slowMoFactor = 1;

    // Bonus for completing the 46.5 Gly horizon
    this.score += 500;
    const isNewBest = this.score > this.saveData.bestScore;
    if (isNewBest) {
      this.saveData.bestScore = this.score;
    }
    this.saveData.completedRuns += 1;
    void saveState('photon_horizon_save', this.saveData).catch(() => {});

    this.ui.sumScore.textContent = this.score.toLocaleString();
    this.ui.sumWaves.textContent = `${this.wavesBoosted} / ${Math.max(this.wavesTotal, this.wavesBoosted)}`;
    this.ui.sumStreak.textContent = `${this.bestStreak}`;
    this.ui.sumBest.textContent = this.saveData.bestScore.toLocaleString();

    this.spawnIndigoShockwave(true);
    this.spawnBurstParticles(32, '#ffd470', '#57e8ff');
    this.audio.playVictory();
    this.updateHud();
    this.updateTitleBestScore();
    this.syncOverlays();
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    this.syncMuteIcon();
    return muted;
  }

  private syncMuteIcon(): void {
    this.ui.muteIcon.textContent = this.audio.isMuted() ? '🔇' : '🔊';
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  private syncOverlays(): void {
    this.ui.titleOverlay.classList.toggle('hidden', this.screen !== 'title');
    this.ui.hud.classList.toggle('hidden', this.screen === 'title');
    this.ui.tutorialOverlay.classList.toggle('hidden', this.screen !== 'tutorial');
    this.ui.milestoneOverlay.classList.toggle('hidden', this.screen !== 'milestone');
    this.ui.summaryOverlay.classList.toggle('hidden', this.screen !== 'summary');
  }

  public step(dt: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(0.05, Math.max(0, dt));
    this.pollGamepad();

    if (this.modalGuardTimer > 0) {
      this.modalGuardTimer = Math.max(0, this.modalGuardTimer - clampedDt);
    }
    if (this.boostCooldown > 0) {
      this.boostCooldown = Math.max(0, this.boostCooldown - clampedDt);
    }

    // Visual effects always animate smoothly
    this.time += clampedDt;
    this.updateVisualEffects(clampedDt);

    if (this.screen === 'title') {
      // Gentle living cosmology preview on title screen
      this.scrollDistance += 70 * clampedDt;
      this.progress = (Math.sin(this.time * 0.16) * 0.5 + 0.5) * 0.65;
      return;
    }

    if (this.screen === 'milestone' || this.screen === 'summary') {
      return;
    }

    if (this.screen === 'tutorial') {
      this.scrollDistance += 110 * clampedDt;
      if (this.tutorialStep === 1) {
        // Slowly glide forward to show gridlines stretching behind photon
        this.progress = Math.min(0.055, this.progress + 0.008 * clampedDt);
      } else if (this.tutorialStep === 2) {
        this.progress = Math.min(0.08, this.progress + 0.004 * clampedDt);
        this.updateWaves(clampedDt, true);
        if (this.waves.length === 0) {
          this.spawnTutorialWave();
        }
      }
      this.updateHud();
      return;
    }

    // Active gameplay ('playing')
    // Handle smooth slow-motion ease-in before opening an educational milestone pop-up
    if (this.pendingMilestone) {
      this.slowMoFactor = Math.max(0.08, this.slowMoFactor - clampedDt * 2.2);
      if (this.slowMoFactor <= 0.1) {
        this.openMilestone(this.pendingMilestone);
        return;
      }
    } else {
      this.slowMoFactor = Math.min(1, this.slowMoFactor + clampedDt * 3.0);
    }

    const simDt = clampedDt * this.slowMoFactor;

    if (this.boostTimer > 0) {
      this.boostTimer = Math.max(0, this.boostTimer - simDt);
    }
    if (this.dragTimer > 0) {
      this.dragTimer = Math.max(0, this.dragTimer - simDt);
    }

    const speedMult =
      1.0 +
      (this.boostTimer > 0 ? 0.55 : 0) -
      (this.dragTimer > 0 ? 0.35 : 0);

    this.scrollDistance += 210 * speedMult * simDt;
    this.progress = Math.min(1, this.progress + BASE_PROGRESS_PER_SEC * speedMult * simDt);

    // Check educational milestones
    if (!this.pendingMilestone) {
      for (const ms of MILESTONES) {
        if (!this.shownMilestones.has(ms.id) && this.progress >= ms.triggerProgress) {
          this.pendingMilestone = ms;
          break;
        }
      }
    }

    // Spawn & advance Cosmic Density Waves
    if (!this.pendingMilestone && this.progress < 0.96) {
      this.waveSpawnTimer -= simDt;
      if (this.waveSpawnTimer <= 0) {
        this.spawnDensityWave();
        // Comfortable, rhythmic spacing (~2.4s to 3.1s) so students can read & enjoy
        this.waveSpawnTimer = 2.35 + Math.random() * 0.75;
      }
    }
    this.updateWaves(simDt, false);

    if (this.progress >= 1) {
      this.completeJourney();
      return;
    }

    this.updateHud();
  }

  private spawnDensityWave(): void {
    const speed = 215 + this.progress * 75 + Math.random() * 25;
    this.waves.push({
      id: this.nextWaveId++,
      relX: this.width - this.photonX + 90,
      speed,
      amplitude: 16 + Math.random() * 8,
      intensity: 0.85 + Math.random() * 0.3,
      state: 'approaching',
    });
  }

  private updateWaves(dt: number, isTutorial: boolean): void {
    const speedBoost = this.boostTimer > 0 ? 1.25 : 1.0;
    for (const wave of this.waves) {
      wave.relX -= wave.speed * speedBoost * dt;

      if (wave.state === 'approaching' && wave.relX < -RESONANCE_WINDOW_PX) {
        wave.state = 'missed';
        if (isTutorial) {
          this.addCue(this.photonX, this.photonY - 40, 'Try Again!', 'Boost when the ring glows gold', '#ffd470');
        } else {
          this.wavesTotal += 1;
          this.streak = 0;
          this.dragTimer = 0.75;
          this.audio.playDrag();
          this.addCue(this.photonX, this.photonY - 40, 'GRAVITY DRAG', 'Boost on the gold ring', '#ffab70');
        }
      }
    }

    this.waves = this.waves.filter((w) => w.relX > -this.photonX - 120);
  }

  private updateVisualEffects(dt: number): void {
    for (const r of this.shockwaves) {
      const grow = (r.maxRadius - r.radius) * Math.min(1, dt * 6.5) + 120 * dt;
      r.radius += grow;
      r.alpha = Math.max(0, 1 - r.radius / r.maxRadius);
    }
    this.shockwaves = this.shockwaves.filter((r) => r.alpha > 0.02);

    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const c of this.cues) {
      c.y += c.vy * dt;
      c.life -= dt;
    }
    this.cues = this.cues.filter((c) => c.life > 0);
  }

  private updateHud(): void {
    const cosmo = computeCosmology(this.progress);
    this.ui.hudLightTime.textContent = `${cosmo.lightTravelGyr.toFixed(2)} Gyr`;
    this.ui.hudLightDist.textContent = `${cosmo.lightTravelGyr.toFixed(1)} Gly flown`;
    this.ui.hudComoving.textContent = `${cosmo.comovingGly.toFixed(1)} Gly`;
    this.ui.hudStretch.textContent = `${cosmo.stretchRatio.toFixed(2)}×`;
    this.ui.hudEpoch.textContent = cosmo.epochName;

    this.ui.hudScore.textContent = this.score.toLocaleString();
    if (this.streak >= 2) {
      this.ui.hudStreak.textContent = `×${this.streak}`;
      this.ui.hudStreak.classList.remove('hidden');
    } else {
      this.ui.hudStreak.classList.add('hidden');
    }

    const pct = Math.round(this.progress * 100);
    this.ui.hudProgressPct.textContent = `${pct}%`;
    this.ui.hudProgressFill.style.width = `${(this.progress * 100).toFixed(1)}%`;

    const dots = this.ui.hudProgressMarkers.querySelectorAll<HTMLElement>('.progress-dot');
    dots.forEach((dot) => {
      const id = dot.dataset.msId;
      if (id && this.shownMilestones.has(id)) {
        dot.classList.add('passed');
      } else {
        dot.classList.remove('passed');
      }
    });
  }

  private pollGamepad(): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    let pressed = false;
    for (const pad of pads) {
      if (!pad) continue;
      if (pad.buttons[0]?.pressed || pad.buttons[1]?.pressed || pad.buttons[7]?.pressed) {
        pressed = true;
        break;
      }
    }
    if (pressed && !this.lastGamepadPressed) {
      this.triggerBoost();
    }
    this.lastGamepadPressed = pressed;
  }

  public render(): void {
    this.renderer.render(this.ctx, {
      width: this.width,
      height: this.height,
      time: this.time,
      progress: this.progress,
      photonX: this.photonX,
      photonY: this.photonY,
      boostTimer: this.boostTimer,
      dragTimer: this.dragTimer,
      slowMoFactor: this.slowMoFactor,
      scrollDistance: this.scrollDistance,
      resonanceWindow: RESONANCE_WINDOW_PX,
      waves: this.waves,
      shockwaves: this.shockwaves,
      particles: this.particles,
      cues: this.cues,
      markers: this.markers,
      isTitle: this.screen === 'title',
    });
  }

  public sim(seconds: number): void {
    const dt = 1 / 60;
    const steps = Math.max(1, Math.round(seconds / dt));
    for (let i = 0; i < steps; i++) {
      this.step(dt);
    }
    this.render();
  }

  public setProgressForTest(p: number): void {
    this.progress = Math.max(0, Math.min(1, p));
    if (this.progress >= 1) {
      this.completeJourney();
    } else {
      this.updateHud();
    }
    this.render();
  }

  public getPublicState() {
    const cosmo = computeCosmology(this.progress);
    const contractScreen =
      this.screen === 'title'
        ? 'title'
        : this.screen === 'summary'
          ? 'gameover'
          : 'playing';

    return {
      screen: contractScreen,
      phase: this.screen,
      score: this.score,
      lives: 1,
      player: {
        x: this.photonX,
        y: this.photonY,
        progress: Number(this.progress.toFixed(4)),
        speed: this.boostTimer > 0 ? 1.55 : this.dragTimer > 0 ? 0.65 : 1.0,
        boostTimer: Number(this.boostTimer.toFixed(3)),
      },
      lightTravelGyr: Number(cosmo.lightTravelGyr.toFixed(2)),
      comovingGly: Number(cosmo.comovingGly.toFixed(2)),
      stretchRatio: Number(cosmo.stretchRatio.toFixed(2)),
      streak: this.streak,
      wavesBoosted: this.wavesBoosted,
      wavesTotal: this.wavesTotal,
      tutorialStep: this.tutorialStep,
      activeMilestoneId: this.activeMilestone?.id ?? null,
      muted: this.audio.isMuted(),
    };
  }
}

export { TOTAL_COMOVING_GLY, TOTAL_LIGHT_TRAVEL_GYR };
