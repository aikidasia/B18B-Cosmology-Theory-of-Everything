import * as THREE from 'three';
import type {
  CosmicProfile,
  GameScreen,
  GameStateSnapshot,
  MentorMessage,
  ParticleEvent,
  ParticleType,
  SaveData,
  ShiftConfig,
  TutorialStep,
} from '../types';
import { COSMIC_PROFILES, SHIFTS } from '../data/profiles';
import type { DomNode } from '../scene/IceArrayScene';

export interface SimCallbacks {
  onSfx: (
    key:
      | 'cherenkov_up'
      | 'cherenkov_down'
      | 'select'
      | 'filter_ok'
      | 'neutrino_lock'
      | 'error'
      | 'storm'
      | 'unlock'
      | 'ui_click'
  ) => void;
  onBanner: (text: string, tone: 'info' | 'warn' | 'success', durationSec?: number) => void;
  onMentorChange: (msg: MentorMessage | null) => void;
  onProfileUnlocked: (profile: CosmicProfile, isNew: boolean, nextShiftName: string) => void;
  onSaveCheckpoint: (save: SaveData) => void;
  onStateChange: () => void;
}

const CUBE_SPAN = 4.55;

export class ObservatorySimulation {
  public screen: GameScreen = 'title';
  public score = 0;
  public highScore = 0;
  public clarity = 100; // 0..100 (5 bars = 20 each)
  public combo = 1;
  public shiftIndex = 0;
  public neutrinosTaggedInShift = 0;
  public totalNeutrinosTagged = 0;
  public totalMuonsFiltered = 0;
  public tutorialStep: TutorialStep = 'orbit';
  public slowMo = false;
  public stormActive = false;
  public paused = false;

  public activeTracks: ParticleEvent[] = [];
  public selectedTrackId: number | null = null;
  public unlockedProfiles = new Set<string>();
  public calibrationDone = false;

  private readonly domNodes: DomNode[];
  private readonly cb: SimCallbacks;
  private nextTrackId = 1;
  private spawnTimer = 0;
  private stormTimer = 14;
  private stormDurationLeft = 0;
  private stormExplained = false;
  private slowMoExplained = false;
  private guaranteedNeutrinoCounter = 0;

  constructor(domNodes: DomNode[], cb: SimCallbacks) {
    this.domNodes = domNodes;
    this.cb = cb;
  }

  public hydrateSave(save: SaveData): void {
    this.highScore = Number.isFinite(save.highScore) ? Math.max(0, save.highScore) : 0;
    this.calibrationDone = Boolean(save.calibrationDone);
    this.unlockedProfiles = new Set(
      Array.isArray(save.unlockedProfiles) ? save.unlockedProfiles : []
    );
  }

  public buildSave(): SaveData {
    return {
      schemaVersion: 1,
      highScore: Math.max(this.highScore, this.score),
      bestShift: Math.max(1, this.shiftIndex + 1),
      calibrationDone: this.calibrationDone,
      unlockedProfiles: Array.from(this.unlockedProfiles),
    };
  }

  public getCurrentShift(): ShiftConfig {
    return SHIFTS[Math.min(this.shiftIndex, SHIFTS.length - 1)];
  }

  public startNewSession(skipCalibration = false): void {
    this.screen = 'playing';
    this.score = 0;
    this.clarity = 100;
    this.combo = 1;
    this.shiftIndex = 0;
    this.neutrinosTaggedInShift = 0;
    this.totalNeutrinosTagged = 0;
    this.totalMuonsFiltered = 0;
    this.activeTracks = [];
    this.selectedTrackId = null;
    this.slowMo = false;
    this.stormActive = false;
    this.stormDurationLeft = 0;
    this.stormTimer = 13;
    this.spawnTimer = 0.8;
    this.paused = false;

    if (skipCalibration) {
      this.tutorialStep = 'done';
      this.calibrationDone = true;
      this.cb.onMentorChange(null);
      this.cb.onBanner('Shift 1 Started · Catch 2 Upward Cosmic Neutrinos!', 'info', 3.5);
      this.spawnEvent('muon');
    } else {
      this.tutorialStep = 'orbit';
      this.showCalibrationOrbitMentor();
    }

    this.cb.onStateChange();
  }

  public retryCurrentShift(): void {
    this.screen = 'playing';
    this.clarity = 100;
    this.combo = 1;
    this.neutrinosTaggedInShift = 0;
    this.activeTracks = [];
    this.selectedTrackId = null;
    this.stormActive = false;
    this.stormDurationLeft = 0;
    this.stormTimer = 14;
    this.spawnTimer = 0.9;
    this.paused = false;
    this.tutorialStep = 'done';
    this.cb.onMentorChange(null);
    this.cb.onBanner(`Retrying ${this.getCurrentShift().name}`, 'info', 3.0);
    this.spawnEvent('muon');
    this.cb.onStateChange();
  }

  public notifyUserOrbited(): void {
    if (this.screen === 'playing' && this.tutorialStep === 'orbit') {
      this.advanceToMuonWarmup();
    }
  }

  public advanceToMuonWarmup(): void {
    if (this.tutorialStep !== 'orbit') return;
    this.tutorialStep = 'muon_warmup';
    this.activeTracks = [];
    const muon = this.spawnEvent('muon', true);
    this.selectedTrackId = muon.id;
    this.cb.onMentorChange({
      stepBadge: 'Calibration 2/3',
      title: 'Warm-Up: Trace a Downward Atmospheric Muon',
      bodyHtml:
        'Watch the amber-gold <strong>Cherenkov flash</strong> travel <strong>DOWNWARD (↓)</strong> from the sky above. Particles coming from above (Zenith &lt; 90°) are <strong>atmospheric muons</strong>—background noise! Click <strong>Filter Muon</strong> to clear it.',
    });
    this.cb.onStateChange();
  }

  public advanceToNeutrinoWarmup(): void {
    this.tutorialStep = 'neutrino_warmup';
    this.activeTracks = [];
    const neutrino = this.spawnEvent('neutrino', true);
    this.selectedTrackId = neutrino.id;
    this.cb.onMentorChange({
      stepBadge: 'Calibration 3/3',
      title: 'Pinpoint an Upward Cosmic Neutrino!',
      bodyHtml:
        'Look at that luminous cyan-gold flash rising <strong>UPWARD (↑)</strong> from beneath the ice! Only a <strong>cosmic neutrino</strong> can fly straight through the entire Earth (Zenith &gt; 90°). Click <strong>Tag Neutrino</strong> to capture it!',
      highlightGold: true,
    });
    this.cb.onStateChange();
  }

  public selectTrack(trackId: number): void {
    const found = this.activeTracks.find((t) => t.id === trackId);
    if (!found) return;
    this.selectedTrackId = found.id;
    this.cb.onSfx('select');
    this.cb.onStateChange();
  }

  public selectNextTrack(): number | null {
    if (this.activeTracks.length === 0) {
      this.selectedTrackId = null;
      return null;
    }
    const idx = this.activeTracks.findIndex((t) => t.id === this.selectedTrackId);
    const next = this.activeTracks[(idx + 1) % this.activeTracks.length];
    this.selectedTrackId = next.id;
    this.cb.onSfx('select');
    this.cb.onStateChange();
    return next.id;
  }

  public toggleSlowMo(): void {
    this.slowMo = !this.slowMo;
    this.cb.onSfx('ui_click');
    this.cb.onStateChange();
  }

  public classifySelected(choice: ParticleType): boolean {
    if (this.screen !== 'playing' || this.paused) return false;
    let track = this.activeTracks.find((t) => t.id === this.selectedTrackId);
    if (!track && this.activeTracks.length > 0) {
      track = this.activeTracks[0];
      this.selectedTrackId = track.id;
    }
    if (!track) return false;

    const correct = track.type === choice;

    // Handle calibration warm-up gently (never penalize clarity during tutorial)
    if (this.tutorialStep === 'muon_warmup') {
      if (correct) {
        this.cb.onSfx('filter_ok');
        this.totalMuonsFiltered++;
        this.score += 100;
        this.cb.onBanner('Great job! Atmospheric muon noise filtered.', 'success', 2.4);
        this.advanceToNeutrinoWarmup();
      } else {
        this.cb.onSfx('error');
        this.cb.onBanner(
          'Wait—look at the downward arrows (↓) and Zenith < 90°. Try Filter Muon!',
          'warn',
          3.2
        );
      }
      this.cb.onStateChange();
      return correct;
    }

    if (this.tutorialStep === 'neutrino_warmup') {
      if (correct) {
        this.cb.onSfx('neutrino_lock');
        this.totalNeutrinosTagged++;
        this.score += 350;
        this.calibrationDone = true;
        this.tutorialStep = 'done';
        this.activeTracks = [];
        this.selectedTrackId = null;
        this.spawnTimer = 1.1;
        this.cb.onSaveCheckpoint(this.buildSave());
        this.cb.onBanner('Calibration Complete! Entering Shift 1 · Quiet Ice', 'success', 3.4);
        this.cb.onMentorChange({
          stepBadge: 'Live Shift 1',
          title: 'Observatory Online · Happy Hunting!',
          bodyHtml:
            'You are now live! <strong>Filter downward muons (↓)</strong> and <strong>Tag upward cosmic neutrinos (↑)</strong>. Catch <strong>2 cosmic neutrinos</strong> to unlock your first Astrophysical Profile!',
          actionLabel: 'Got It',
          onAction: () => {
            this.cb.onMentorChange(null);
          },
        });
      } else {
        this.cb.onSfx('error');
        this.cb.onBanner(
          'That flash rises UP from Earth (↑, Zenith > 90°)! Press Tag Neutrino.',
          'warn',
          3.2
        );
      }
      this.cb.onStateChange();
      return correct;
    }

    // Live Shift scoring & feedback
    this.removeTrack(track.id);

    if (correct) {
      if (choice === 'muon') {
        this.totalMuonsFiltered++;
        const pts = 100 * this.combo;
        this.score += pts;
        this.combo = Math.min(8, this.combo + 1);
        this.cb.onSfx('filter_ok');
        this.cb.onBanner(`Muon Filtered · +${pts} pts (×${this.combo} streak)`, 'info', 1.8);
      } else {
        this.totalNeutrinosTagged++;
        this.neutrinosTaggedInShift++;
        const pts = 350 * this.combo;
        this.score += pts;
        this.combo = Math.min(8, this.combo + 1);
        this.clarity = Math.min(100, this.clarity + 10);
        this.cb.onSfx('neutrino_lock');
        this.cb.onBanner(
          `Cosmic Neutrino Locked! (${track.energyTeV} TeV) · +${pts} pts`,
          'success',
          2.6
        );
        this.checkShiftCompletion();
      }
      if (this.score > this.highScore) {
        this.highScore = this.score;
      }
    } else {
      this.combo = 1;
      this.clarity = Math.max(0, this.clarity - 20);
      this.cb.onSfx('error');
      if (track.type === 'muon') {
        this.cb.onBanner(
          `False Alarm! Zenith ${track.zenithDeg}° came DOWN from the sky (Atmospheric Muon).`,
          'warn',
          3.4
        );
      } else {
        this.cb.onBanner(
          `Missed Discovery! Zenith ${track.zenithDeg}° rose UP through Earth (Cosmic Neutrino).`,
          'warn',
          3.4
        );
      }
      if (this.clarity <= 0) {
        this.triggerGameOver();
      }
    }

    // Auto-select next active track for smooth flow
    if (this.selectedTrackId === null && this.activeTracks.length > 0) {
      this.selectedTrackId = this.activeTracks[0].id;
    }

    this.cb.onStateChange();
    return correct;
  }

  public step(dt: number): void {
    if (this.screen !== 'playing' || this.paused) return;

    const simDt = this.slowMo ? dt * 0.3 : dt;

    // Advance active tracks
    for (let i = this.activeTracks.length - 1; i >= 0; i--) {
      const t = this.activeTracks[i];
      // Photon wave cycles repeatedly so direction is always readable
      const waveSpeed = t.isCalibration ? 0.42 : 0.65;
      t.wavePhase = (t.wavePhase + simDt * waveSpeed) % 1.0;

      if (!t.isCalibration) {
        t.age += simDt;
        if (t.age >= t.maxLifetime) {
          this.handleTrackExpired(t);
        }
      }
    }

    if (this.tutorialStep !== 'done') return;

    const shift = this.getCurrentShift();

    // Handle Atmospheric Muon Storm bursts (introduced in Shift 2+)
    if (shift.hasStorms) {
      if (this.stormActive) {
        this.stormDurationLeft -= dt;
        if (this.stormDurationLeft <= 0) {
          this.stormActive = false;
          this.stormTimer = 18 + Math.random() * 8;
          this.cb.onBanner('Atmospheric Muon Storm Subsiding · Clear Ice Restored', 'info', 2.4);
          this.cb.onStateChange();
        }
      } else {
        this.stormTimer -= dt;
        if (this.stormTimer <= 0) {
          this.triggerAtmosphericStorm();
        }
      }
    }

    // Spawn new particle events
    this.spawnTimer -= simDt;
    const maxCap = this.stormActive ? Math.min(5, shift.maxActiveTracks + 1) : shift.maxActiveTracks;
    if (this.spawnTimer <= 0 && this.activeTracks.length < maxCap) {
      this.guaranteedNeutrinoCounter++;
      const forceNeutrino = this.guaranteedNeutrinoCounter >= 3;
      const isNeutrino = forceNeutrino || Math.random() < shift.neutrinoChance;
      if (isNeutrino) this.guaranteedNeutrinoCounter = 0;

      this.spawnEvent(isNeutrino ? 'neutrino' : 'muon');
      const interval = this.stormActive ? shift.spawnIntervalSec * 0.58 : shift.spawnIntervalSec;
      this.spawnTimer = interval;

      // Introduce Slow-Mo Replay tool gently during Shift 1 when 2+ tracks appear
      if (!this.slowMoExplained && this.shiftIndex === 0 && this.activeTracks.length >= 2) {
        this.slowMoExplained = true;
        this.cb.onMentorChange({
          stepBadge: 'Lab Tip',
          title: 'Tool Unlocked: Slow-Mo Photon Replay',
          bodyHtml:
            'Multiple flashes in the ice at once? Tap <strong>Slow-Mo</strong> (or press <strong>Space</strong>) to slow time to 0.3× so you can calmly check each track’s upward or downward path!',
          actionLabel: 'Got It',
          onAction: () => this.cb.onMentorChange(null),
        });
      }
    }
  }

  public getSnapshot(orbitAngle = 0): GameStateSnapshot {
    const shift = this.getCurrentShift();
    return {
      screen: this.screen,
      score: this.score,
      highScore: Math.max(this.highScore, this.score),
      lives: Math.ceil(this.clarity / 20),
      clarity: this.clarity,
      combo: this.combo,
      shift: this.shiftIndex + 1,
      shiftName: this.tutorialStep === 'done' ? shift.name : 'Calibration',
      neutrinosTaggedInShift: this.neutrinosTaggedInShift,
      neutrinosNeededInShift: this.tutorialStep === 'done' ? shift.neutrinosNeeded : 1,
      totalNeutrinosTagged: this.totalNeutrinosTagged,
      totalMuonsFiltered: this.totalMuonsFiltered,
      tutorialStep: this.tutorialStep,
      stormActive: this.stormActive,
      slowMo: this.slowMo,
      selectedTrackId: this.selectedTrackId,
      activeTrackCount: this.activeTracks.length,
      unlockedProfiles: Array.from(this.unlockedProfiles),
      player: {
        orbitAngle,
        selectedTrackId: this.selectedTrackId,
      },
    };
  }

  private showCalibrationOrbitMentor(): void {
    this.cb.onMentorChange({
      stepBadge: 'Calibration 1/3',
      title: 'Welcome to the South Pole Deep-Ice Observatory',
      bodyHtml:
        'You’re looking 2 km beneath Antarctica at <strong>360 glass light sensors (DOMs)</strong> frozen in clear sapphire ice. Drag to orbit around the ice cube—or press <strong>Start Warm-Up</strong> when ready!',
      actionLabel: 'Start Warm-Up',
      onAction: () => this.advanceToMuonWarmup(),
    });
  }

  private triggerAtmosphericStorm(): void {
    this.stormActive = true;
    this.stormDurationLeft = 9.5;
    this.cb.onSfx('storm');
    this.cb.onBanner('⚠ ATMOSPHERIC MUON STORM · Heavy Downward Interference!', 'warn', 3.5);

    if (!this.stormExplained) {
      this.stormExplained = true;
      this.cb.onMentorChange({
        stepBadge: 'New Phenomenon',
        title: 'Sudden Atmospheric Muon Storm!',
        bodyHtml:
          'A solar-weather burst in the upper atmosphere is showering the ice with extra <strong>downward muons (↓)</strong>! Filter out the noise and stay alert—a real <strong>upward cosmic neutrino (↑)</strong> may sneak through!',
        actionLabel: 'Understood',
        onAction: () => this.cb.onMentorChange(null),
      });
    }

    // Spawn 2 quick muons + 1 neutrino if space allows
    if (this.activeTracks.length < 4) this.spawnEvent('muon');
    if (this.activeTracks.length < 4) this.spawnEvent('neutrino');
    this.cb.onStateChange();
  }

  private handleTrackExpired(track: ParticleEvent): void {
    this.removeTrack(track.id);
    if (track.type === 'neutrino') {
      this.combo = 1;
      this.clarity = Math.max(0, this.clarity - 15);
      this.cb.onSfx('error');
      this.cb.onBanner('An upward cosmic neutrino faded before logging!', 'warn', 2.4);
      if (this.clarity <= 0) {
        this.triggerGameOver();
      }
    }
    this.cb.onStateChange();
  }

  private checkShiftCompletion(): void {
    const shift = this.getCurrentShift();
    if (this.neutrinosTaggedInShift < shift.neutrinosNeeded) return;

    const profile =
      COSMIC_PROFILES.find((p) => p.id === shift.profileUnlockId) ?? COSMIC_PROFILES[0];
    const isNew = !this.unlockedProfiles.has(profile.id);
    this.unlockedProfiles.add(profile.id);

    this.shiftIndex = Math.min(this.shiftIndex + 1, SHIFTS.length - 1);
    this.neutrinosTaggedInShift = 0;
    this.clarity = Math.min(100, this.clarity + 25);
    this.activeTracks = [];
    this.selectedTrackId = null;
    this.stormActive = false;
    this.paused = true;

    this.cb.onSfx('unlock');
    this.cb.onSaveCheckpoint(this.buildSave());
    this.cb.onProfileUnlocked(profile, isNew, this.getCurrentShift().name);
  }

  private triggerGameOver(): void {
    this.screen = 'gameover';
    this.paused = true;
    this.stormActive = false;
    this.cb.onSaveCheckpoint(this.buildSave());
    this.cb.onStateChange();
  }

  private removeTrack(id: number): void {
    this.activeTracks = this.activeTracks.filter((t) => t.id !== id);
    if (this.selectedTrackId === id) {
      this.selectedTrackId = this.activeTracks.length > 0 ? this.activeTracks[0].id : null;
    }
  }

  private spawnEvent(type: ParticleType, isCalibration = false): ParticleEvent {
    const shift = this.getCurrentShift();
    const x1 = isCalibration ? -1.8 : (Math.random() - 0.5) * 6.8;
    const z1 = isCalibration ? -1.2 : (Math.random() - 0.5) * 6.8;
    const x2 = isCalibration ? 1.8 : (Math.random() - 0.5) * 6.8;
    const z2 = isCalibration ? 1.2 : (Math.random() - 0.5) * 6.8;

    const start = new THREE.Vector3(x1, type === 'muon' ? CUBE_SPAN : -CUBE_SPAN, z1);
    const end = new THREE.Vector3(x2, type === 'muon' ? -CUBE_SPAN : CUBE_SPAN, z2);

    const dir = new THREE.Vector3().subVectors(end, start).normalize();
    // Zenith angle: angle from +Y axis toward incoming direction (-dir).
    // Incoming from straight above (+Y) -> 0°, straight below (-Y, through Earth) -> 180°.
    const incomingY = -dir.y;
    const zenithDeg = Math.round(
      THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(incomingY, -1, 1)))
    );

    const energyTeV =
      type === 'neutrino'
        ? Math.round(28 + Math.random() * 210)
        : Math.round(3 + Math.random() * 19);

    // Find nearby DOM sensors within Cherenkov light radius
    const domIndices: number[] = [];
    const segVec = new THREE.Vector3().subVectors(end, start);
    const lenSq = Math.max(segVec.lengthSq(), 0.001);
    const radius = 2.15;

    for (const node of this.domNodes) {
      const t = THREE.MathUtils.clamp(
        ((node.position.x - start.x) * segVec.x +
          (node.position.y - start.y) * segVec.y +
          (node.position.z - start.z) * segVec.z) /
          lenSq,
        0,
        1
      );
      const px = start.x + segVec.x * t;
      const py = start.y + segVec.y * t;
      const pz = start.z + segVec.z * t;
      const dist = Math.hypot(node.position.x - px, node.position.y - py, node.position.z - pz);
      if (dist <= radius) {
        domIndices.push(node.index);
      }
    }

    const evt: ParticleEvent = {
      id: this.nextTrackId++,
      type,
      start,
      end,
      zenithDeg,
      energyTeV,
      domIndices,
      age: 0,
      maxLifetime: isCalibration ? 999 : shift.trackLifetimeSec,
      wavePhase: 0,
      resolved: false,
      isCalibration,
    };

    this.activeTracks.push(evt);
    if (this.selectedTrackId === null) {
      this.selectedTrackId = evt.id;
    }

    this.cb.onSfx(type === 'neutrino' ? 'cherenkov_up' : 'cherenkov_down');
    this.cb.onStateChange();
    return evt;
  }
}
