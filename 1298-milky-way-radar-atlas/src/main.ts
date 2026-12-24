import {
  deleteState,
  loadState,
  registerAutoSave,
  saveState,
} from '@pillowfort/web-kit/platform';
import { AtlasAudio } from './audio/sound';
import {
  GALACTIC_YEAR_MYR,
  GLOSSARY_TERMS,
  HYDROGEN_21CM_MHZ,
  MISSIONS,
  ORBIT_MILESTONES,
  TARGET_FILTER_GAIN,
  TARGET_NODES,
  TUTORIAL_STEPS,
  getGlossaryById,
  getTargetById,
} from './data/astronomy';
import { RadarRenderer } from './render/radarRenderer';
import type {
  AtlasState,
  GameHandle,
  SavedAtlasProgress,
  TargetNode,
  ViewMode,
  WizardCard,
} from './types';

const SAVE_KEY = 'milkyway_radar_atlas_v1';

const DEFAULT_SAVE: SavedAtlasProgress = {
  schemaVersion: 1,
  highestMission: 0,
  score: 0,
  plottedIds: [],
  dustCleared: false,
  orbitTraced: false,
};

function createInitialState(): AtlasState {
  return {
    screen: 'title',
    score: 0,
    lives: 3,
    missionIndex: 0,
    viewMode: 'dual',
    plottedIds: [],
    tutorialStep: 0,
    tutorialActive: false,
    activeWizard: null,
    tunerOpen: false,
    glossaryOpen: false,
    highlightedTermId: null,
    dustStorm: {
      active: false,
      cleared: false,
      frequencyMHz: 1392.0,
      targetFreqMHz: HYDROGEN_21CM_MHZ,
      filterGain: 28,
      targetGain: TARGET_FILTER_GAIN,
      lockQuality: 0,
      lockHoldSec: 0,
    },
    orbit: {
      enabled: false,
      playing: false,
      myr: 0,
      tracedFullOrbit: false,
      maxTracedMyr: 0,
    },
    radarAngle: 0,
    time: 0,
    muted: false,
    feedbackText: '',
    feedbackKind: 'info',
    feedbackTimer: 0,
    player: {
      x: 0,
      y: 26000,
      missionsCompleted: 0,
      targetsPlotted: 0,
    },
  };
}

class MilkyWayAtlasApp {
  public state: AtlasState;
  private renderer: RadarRenderer;
  private audio: AtlasAudio;
  private paused = false;
  private rafId: number | null = null;
  private lastTs = 0;
  private savedProgress: SavedAtlasProgress | null = null;
  private unsubscribeAutoSave: (() => void) | null = null;

  // DOM references
  private canvas: HTMLCanvasElement;
  private hudLayer: HTMLElement;
  private titleOverlay: HTMLElement;
  private btnStart: HTMLButtonElement;
  private btnContinue: HTMLButtonElement;
  private hudMissionCode: HTMLElement;
  private hudMissionTitle: HTMLElement;
  private hudProgress: HTMLElement;
  private hudObjLabel: HTMLElement;
  private hudObjText: HTMLElement;
  private btnOpenTuner: HTMLButtonElement;
  private btnReplayGuide: HTMLButtonElement;
  private btnGlossary: HTMLButtonElement;
  private btnMute: HTMLButtonElement;
  private viewButtons: NodeListOf<HTMLButtonElement>;

  private orbitBar: HTMLElement;
  private btnOrbitPlay: HTMLButtonElement;
  private orbitSlider: HTMLInputElement;
  private orbitMyrReadout: HTMLElement;
  private orbitEraLabel: HTMLElement;

  private feedbackToast: HTMLElement;

  private wizardModal: HTMLElement;
  private wizBadge: HTMLElement;
  private wizTitle: HTMLElement;
  private wizBody: HTMLElement;
  private wizRealworld: HTMLElement;
  private wizVocab: HTMLElement;
  private wizSkip: HTMLButtonElement;
  private wizAction: HTMLButtonElement;

  private tunerModal: HTMLElement;
  private tunerScope: HTMLCanvasElement;
  private tunerScopeCtx: CanvasRenderingContext2D;
  private tunerSignalLabel: HTMLElement;
  private tunerLockPct: HTMLElement;
  private tunerLockFill: HTMLElement;
  private tunerFreqVal: HTMLElement;
  private tunerGainVal: HTMLElement;
  private sliderFreq: HTMLInputElement;
  private sliderGain: HTMLInputElement;
  private btnTunerClose: HTMLButtonElement;

  private glossaryDrawer: HTMLElement;
  private glossaryList: HTMLElement;
  private btnGlossaryClose: HTMLButtonElement;

  constructor() {
    this.state = createInitialState();
    this.canvas = document.getElementById('radar-canvas') as HTMLCanvasElement;
    this.renderer = new RadarRenderer(this.canvas);
    this.audio = new AtlasAudio();
    this.state.muted = this.audio.isMuted();

    this.hudLayer = document.getElementById('hud-layer')!;
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    this.btnContinue = document.getElementById('btn-continue') as HTMLButtonElement;
    this.hudMissionCode = document.getElementById('hud-mission-code')!;
    this.hudMissionTitle = document.getElementById('hud-mission-title')!;
    this.hudProgress = document.getElementById('hud-progress')!;
    this.hudObjLabel = document.getElementById('hud-obj-label')!;
    this.hudObjText = document.getElementById('hud-obj-text')!;
    this.btnOpenTuner = document.getElementById('btn-open-tuner') as HTMLButtonElement;
    this.btnReplayGuide = document.getElementById('btn-replay-guide') as HTMLButtonElement;
    this.btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.viewButtons = document.querySelectorAll<HTMLButtonElement>('[data-view]');

    this.orbitBar = document.getElementById('orbit-bar')!;
    this.btnOrbitPlay = document.getElementById('btn-orbit-play') as HTMLButtonElement;
    this.orbitSlider = document.getElementById('orbit-slider') as HTMLInputElement;
    this.orbitMyrReadout = document.getElementById('orbit-myr-readout')!;
    this.orbitEraLabel = document.getElementById('orbit-era-label')!;

    this.feedbackToast = document.getElementById('feedback-toast')!;

    this.wizardModal = document.getElementById('wizard-modal')!;
    this.wizBadge = document.getElementById('wiz-badge')!;
    this.wizTitle = document.getElementById('wiz-title')!;
    this.wizBody = document.getElementById('wiz-body')!;
    this.wizRealworld = document.getElementById('wiz-realworld')!;
    this.wizVocab = document.getElementById('wiz-vocab')!;
    this.wizSkip = document.getElementById('wiz-skip') as HTMLButtonElement;
    this.wizAction = document.getElementById('wiz-action') as HTMLButtonElement;

    this.tunerModal = document.getElementById('tuner-modal')!;
    this.tunerScope = document.getElementById('tuner-scope') as HTMLCanvasElement;
    this.tunerScopeCtx = this.tunerScope.getContext('2d')!;
    this.tunerSignalLabel = document.getElementById('tuner-signal-label')!;
    this.tunerLockPct = document.getElementById('tuner-lock-pct')!;
    this.tunerLockFill = document.getElementById('tuner-lock-fill')!;
    this.tunerFreqVal = document.getElementById('tuner-freq-val')!;
    this.tunerGainVal = document.getElementById('tuner-gain-val')!;
    this.sliderFreq = document.getElementById('slider-freq') as HTMLInputElement;
    this.sliderGain = document.getElementById('slider-gain') as HTMLInputElement;
    this.btnTunerClose = document.getElementById('btn-tuner-close') as HTMLButtonElement;

    this.glossaryDrawer = document.getElementById('glossary-drawer')!;
    this.glossaryList = document.getElementById('glossary-list')!;
    this.btnGlossaryClose = document.getElementById('btn-glossary-close') as HTMLButtonElement;

    this.renderGlossaryList();
    this.bindEvents();
    this.exposeGameHandle();
    this.hydrateSave();

    // Ensure fonts are loaded before main loop text renders cleanly
    void document.fonts?.ready.then(() => {
      this.renderer.resize();
    });

    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  private async hydrateSave(): Promise<void> {
    try {
      const loaded = await loadState<SavedAtlasProgress>(SAVE_KEY, DEFAULT_SAVE);
      if (loaded && Array.isArray(loaded.plottedIds) && loaded.plottedIds.length > 0) {
        this.savedProgress = {
          ...DEFAULT_SAVE,
          ...loaded,
          highestMission: Number.isFinite(loaded.highestMission) ? loaded.highestMission : 0,
          score: Number.isFinite(loaded.score) ? loaded.score : 0,
        };
        this.btnContinue.style.display = 'inline-flex';
      }
    } catch {
      // Ignore storage errors and run cleanly from fresh state
    }
  }

  private persistSave(): void {
    const payload: SavedAtlasProgress = {
      schemaVersion: 1,
      highestMission: this.state.missionIndex,
      score: this.state.score,
      plottedIds: [...this.state.plottedIds],
      dustCleared: this.state.dustStorm.cleared,
      orbitTraced: this.state.orbit.tracedFullOrbit,
    };
    void saveState(SAVE_KEY, payload);
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.renderer.resize());
    this.canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());

    // Start fresh session
    this.btnStart.addEventListener('click', () => {
      this.audio.unlockAndStart();
      this.audio.playClick();
      void deleteState(SAVE_KEY);
      this.startFreshGame(true);
    });

    // Continue saved session
    this.btnContinue.addEventListener('click', () => {
      this.audio.unlockAndStart();
      this.audio.playClick();
      this.resumeSavedGame();
    });

    // View mode switching
    this.viewButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.view as ViewMode;
        if (!mode) return;
        this.audio.unlockAndStart();
        this.audio.playClick();
        this.setViewMode(mode);
      });
    });

    // Glossary toggle
    this.btnGlossary.addEventListener('click', () => {
      this.audio.unlockAndStart();
      this.audio.playClick();
      this.toggleGlossary(true);
    });
    this.btnGlossaryClose.addEventListener('click', () => {
      this.audio.playClick();
      this.toggleGlossary(false);
    });

    // Audio mute toggle
    this.btnMute.addEventListener('click', () => {
      this.audio.unlockAndStart();
      const muted = this.audio.toggleMute();
      this.state.muted = muted;
      this.btnMute.textContent = muted ? 'Audio: Off' : 'Audio: On';
    });

    // Open Radio Frequency Tuner
    this.btnOpenTuner.addEventListener('click', () => {
      this.audio.unlockAndStart();
      this.audio.playClick();
      this.openTuner(true);
    });
    this.btnTunerClose.addEventListener('click', () => {
      this.audio.playClick();
      this.openTuner(false);
    });

    // Replay current mission guide
    this.btnReplayGuide.addEventListener('click', () => {
      this.audio.unlockAndStart();
      this.audio.playClick();
      const m = MISSIONS[Math.min(this.state.missionIndex, MISSIONS.length - 1)];
      this.showWizard(m.introWizard, false);
    });

    // Wizard actions
    this.wizAction.addEventListener('click', () => {
      this.audio.unlockAndStart();
      this.audio.playClick();
      this.handleWizardAdvance();
    });
    this.wizSkip.addEventListener('click', () => {
      this.audio.unlockAndStart();
      this.audio.playClick();
      this.state.tutorialActive = false;
      this.closeWizard();
      this.showMissionIntro(0);
    });

    // Tuner dials
    this.sliderFreq.addEventListener('input', () => {
      this.setTunerValues(parseFloat(this.sliderFreq.value), this.state.dustStorm.filterGain);
    });
    this.sliderGain.addEventListener('input', () => {
      this.setTunerValues(this.state.dustStorm.frequencyMHz, parseFloat(this.sliderGain.value));
    });
    document.getElementById('btn-freq-down')!.addEventListener('click', () => {
      this.setTunerValues(this.state.dustStorm.frequencyMHz - 1.2, this.state.dustStorm.filterGain);
    });
    document.getElementById('btn-freq-up')!.addEventListener('click', () => {
      this.setTunerValues(this.state.dustStorm.frequencyMHz + 1.2, this.state.dustStorm.filterGain);
    });
    document.getElementById('btn-gain-down')!.addEventListener('click', () => {
      this.setTunerValues(this.state.dustStorm.frequencyMHz, this.state.dustStorm.filterGain - 4);
    });
    document.getElementById('btn-gain-up')!.addEventListener('click', () => {
      this.setTunerValues(this.state.dustStorm.frequencyMHz, this.state.dustStorm.filterGain + 4);
    });

    // Galactic Orbit scrubber
    this.btnOrbitPlay.addEventListener('click', () => {
      this.audio.unlockAndStart();
      this.audio.playClick();
      this.state.orbit.playing = !this.state.orbit.playing;
      this.btnOrbitPlay.textContent = this.state.orbit.playing ? 'Pause Orbit' : 'Play Orbit';
    });
    this.orbitSlider.addEventListener('input', () => {
      this.setOrbitMyr(parseFloat(this.orbitSlider.value));
    });

    // Canvas pointer interactions (mouse + touch)
    this.canvas.addEventListener('pointermove', (e) => {
      if (this.state.screen !== 'playing') return;
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      this.renderer.cursorReadout = this.renderer.screenToGalactic(px, py);
      const hovered = this.renderer.findTargetAtScreen(px, py, this.state, e.pointerType === 'touch');
      this.renderer.hoveredTargetId = hovered ? hovered.id : null;
      this.canvas.style.cursor = hovered ? 'pointer' : 'crosshair';
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.state.screen !== 'playing') return;
      if (this.state.activeWizard || this.state.tunerOpen) return;
      this.audio.unlockAndStart();

      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const hit = this.renderer.findTargetAtScreen(px, py, this.state, e.pointerType === 'touch');

      if (hit) {
        this.handleTargetClick(hit);
        return;
      }

      // Give helpful distance feedback when tapping empty space
      const pos = this.renderer.screenToGalactic(px, py);
      if (pos) {
        this.renderer.addRipple(pos.view, pos.xLy, pos.yLy, '#38bdf8');
        this.audio.playRadarPing();
        if (pos.view === 'topdown') {
          this.showFeedback(
            `Radar Ping: ${Math.round(pos.distLy).toLocaleString()} ly from Sgr A* — tap a pulsing beacon to lock!`,
            'info',
          );
        } else {
          const alt = Math.round(-pos.yLy);
          this.showFeedback(
            `Edge-On Ping: Altitude ${alt >= 0 ? '+' : ''}${alt.toLocaleString()} ly — tap a pulsing Fermi Bubble beacon!`,
            'info',
          );
        }
      }
    });

    // Keyboard shortcuts (Escape closes drawers, Space toggles orbit, Arrows tune radio)
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.state.glossaryOpen) this.toggleGlossary(false);
        else if (this.state.tunerOpen) this.openTuner(false);
      } else if (this.state.tunerOpen) {
        if (e.key === 'ArrowLeft') {
          this.setTunerValues(this.state.dustStorm.frequencyMHz - 0.8, this.state.dustStorm.filterGain);
        } else if (e.key === 'ArrowRight') {
          this.setTunerValues(this.state.dustStorm.frequencyMHz + 0.8, this.state.dustStorm.filterGain);
        } else if (e.key === 'ArrowUp') {
          this.setTunerValues(this.state.dustStorm.frequencyMHz, this.state.dustStorm.filterGain + 3);
        } else if (e.key === 'ArrowDown') {
          this.setTunerValues(this.state.dustStorm.frequencyMHz, this.state.dustStorm.filterGain - 3);
        }
      }
    });
  }

  public startFreshGame(showTutorial: boolean): void {
    const prevTime = this.state.time;
    const prevMuted = this.state.muted;
    this.state = createInitialState();
    this.state.time = prevTime;
    this.state.muted = prevMuted;
    this.state.screen = 'playing';

    this.titleOverlay.classList.add('hidden');
    this.hudLayer.classList.remove('hidden');
    this.btnMute.textContent = this.state.muted ? 'Audio: Off' : 'Audio: On';

    this.setupAutoSave();
    this.updateHud();

    if (showTutorial) {
      this.state.tutorialActive = true;
      this.state.tutorialStep = 0;
      this.showWizard(TUTORIAL_STEPS[0], true);
    } else {
      this.showMissionIntro(0);
    }
  }

  private resumeSavedGame(): void {
    if (!this.savedProgress) {
      this.startFreshGame(true);
      return;
    }
    this.startFreshGame(false);
    this.closeWizard();

    this.state.missionIndex = Math.min(this.savedProgress.highestMission, MISSIONS.length - 1);
    this.state.score = this.savedProgress.score;
    this.state.plottedIds = [...this.savedProgress.plottedIds];
    this.state.dustStorm.cleared = this.savedProgress.dustCleared;
    this.state.dustStorm.active = this.state.missionIndex >= 2 && !this.state.dustStorm.cleared;
    this.state.orbit.enabled = this.state.missionIndex >= 3;
    this.state.orbit.tracedFullOrbit = this.savedProgress.orbitTraced;
    this.state.player.targetsPlotted = this.state.plottedIds.length;
    this.state.player.missionsCompleted = this.state.missionIndex;
    this.updateHud();
    this.showFeedback('Welcome back, Cartographer! Your Milky Way Atlas has been restored.', 'info');
  }

  private setupAutoSave(): void {
    if (this.unsubscribeAutoSave) {
      this.unsubscribeAutoSave();
    }
    this.unsubscribeAutoSave = registerAutoSave(
      () => ({
        [SAVE_KEY]: {
          schemaVersion: 1,
          highestMission: this.state.missionIndex,
          score: this.state.score,
          plottedIds: [...this.state.plottedIds],
          dustCleared: this.state.dustStorm.cleared,
          orbitTraced: this.state.orbit.tracedFullOrbit,
        } satisfies SavedAtlasProgress,
      }),
      { intervalMs: 10000 },
    );
  }

  public setViewMode(mode: ViewMode): void {
    this.state.viewMode = mode;
    this.viewButtons.forEach((b) => {
      b.classList.toggle('active', b.dataset.view === mode);
    });
  }

  private syncHudVisibility(): void {
    const showHud =
      this.state.screen !== 'title' &&
      !this.state.activeWizard &&
      !this.state.tunerOpen;
    this.hudLayer.classList.toggle('hidden', !showHud);
  }

  private showWizard(card: WizardCard, canSkip: boolean): void {
    this.state.activeWizard = card;
    this.wizBadge.textContent = card.badge;
    this.wizTitle.textContent = card.title;
    this.wizBody.textContent = card.body;
    this.wizRealworld.textContent = `Real-World Astronomy: ${card.realWorldNote}`;
    this.wizAction.textContent = card.actionLabel;
    this.wizSkip.style.display = canSkip ? 'inline-flex' : 'none';

    this.wizVocab.innerHTML = '';
    for (const termId of card.glossaryIds) {
      const term = getGlossaryById(termId);
      if (!term) continue;
      const chip = document.createElement('button');
      chip.className = 'vocab-chip';
      chip.textContent = `? ${term.term}`;
      chip.addEventListener('click', () => {
        this.audio.playClick();
        this.toggleGlossary(true, term.id);
      });
      this.wizVocab.appendChild(chip);
    }

    this.wizardModal.classList.remove('hidden');
    this.syncHudVisibility();
  }

  private closeWizard(): void {
    this.state.activeWizard = null;
    this.wizardModal.classList.add('hidden');
    this.syncHudVisibility();
  }

  private handleWizardAdvance(): void {
    if (this.state.tutorialActive) {
      this.state.tutorialStep += 1;
      if (this.state.tutorialStep < TUTORIAL_STEPS.length) {
        this.showWizard(TUTORIAL_STEPS[this.state.tutorialStep], true);
        return;
      }
      this.state.tutorialActive = false;
      this.closeWizard();
      this.showMissionIntro(0);
      return;
    }

    const currentCard = this.state.activeWizard;
    this.closeWizard();

    // If Mission 3 intro just closed and dust isn't cleared, open Radio Tuner directly
    if (currentCard?.id === 'wiz-m3' && !this.state.dustStorm.cleared) {
      this.openTuner(true);
    }
  }

  private showMissionIntro(missionIdx: number): void {
    const mission = MISSIONS[missionIdx];
    if (!mission) return;
    this.setViewMode(mission.recommendedView);
    if (mission.requiresTuner && !this.state.dustStorm.cleared) {
      this.state.dustStorm.active = true;
    }
    if (mission.requiresOrbitTrace) {
      this.state.orbit.enabled = true;
    }
    this.updateHud();
    this.showWizard(mission.introWizard, false);
  }

  private handleTargetClick(target: TargetNode): void {
    if (this.state.plottedIds.includes(target.id)) {
      this.audio.playRadarPing();
      this.showFeedback(`${target.name}: ${target.discoveredFact}`, 'info');
      return;
    }

    if (target.requiresDustClear && this.state.dustStorm.active && !this.state.dustStorm.cleared) {
      this.audio.playMiss();
      this.showFeedback('Thick cosmic dust blocks this arm! Open the 21-cm Radio Tuner first.', 'warn');
      this.openTuner(true);
      return;
    }

    this.plotTarget(target);
  }

  public plotTarget(target: TargetNode): boolean {
    if (this.state.plottedIds.includes(target.id)) return false;

    this.state.plottedIds.push(target.id);
    this.state.score += 150;
    this.state.player.targetsPlotted = this.state.plottedIds.length;
    this.renderer.addRipple(target.view, target.xLy, target.yLy, target.color);
    this.audio.playTargetLock();

    if (navigator.vibrate) {
      navigator.vibrate(15);
    }

    this.showFeedback(`✓ Locked: ${target.name} (+150 pts) — ${target.discoveredFact}`, 'success');
    this.persistSave();
    this.checkMissionProgress();
    this.updateHud();
    return true;
  }

  private checkMissionProgress(): void {
    const mission = MISSIONS[this.state.missionIndex];
    if (!mission) return;

    const allTargetsPlotted = mission.targetIds.every((id) => this.state.plottedIds.includes(id));
    const tunerDone = !mission.requiresTuner || this.state.dustStorm.cleared;
    const orbitDone = !mission.requiresOrbitTrace || this.state.orbit.tracedFullOrbit;

    if (allTargetsPlotted && tunerDone && orbitDone) {
      this.audio.playMissionComplete();
      this.state.score += 300;
      this.state.player.missionsCompleted = Math.max(
        this.state.player.missionsCompleted,
        this.state.missionIndex + 1,
      );

      if (this.state.missionIndex < MISSIONS.length - 1) {
        this.state.missionIndex += 1;
        this.persistSave();
        this.showMissionIntro(this.state.missionIndex);
      } else {
        this.state.screen = 'complete';
        this.persistSave();
        this.showWizard(
          {
            id: 'wiz-complete',
            badge: 'ATLAS COMPLETE • MASTER CARTOGRAPHER',
            title: 'You Mapped the Milky Way!',
            body: `Incredible work! From inside the Orion Spur (~26,000 ly out), you anchored Sgr A* & the Central Bar, charted our Local Supernova Bubble, tuned 21-cm radio waves through a cosmic dust storm, revealed the twin gamma-ray Fermi Bubbles, and traced Earth's 230-million-year Galactic Year!`,
            realWorldNote: `Final Score: ${this.state.score.toLocaleString()} pts. You can keep exploring both views, the Orbit Scrubber, and the Glossary anytime.`,
            glossaryIds: ['sgr-a', 'orion-spur', 'fermi-bubbles', 'galactic-year'],
            actionLabel: 'Continue Free Explore',
          },
          false,
        );
      }
    }
  }

  public openTuner(open: boolean): void {
    this.state.tunerOpen = open;
    this.tunerModal.classList.toggle('hidden', !open);
    this.syncHudVisibility();
    if (open) {
      this.sliderFreq.value = String(this.state.dustStorm.frequencyMHz);
      this.sliderGain.value = String(this.state.dustStorm.filterGain);
      this.updateTunerLock();
    } else {
      this.audio.setTunerAudio(false, 0, 0.5);
    }
  }

  public setTunerValues(freqMHz: number, gain: number): void {
    const f = Math.max(1380, Math.min(1460, Math.round(freqMHz * 10) / 10));
    const g = Math.max(0, Math.min(100, Math.round(gain)));
    this.state.dustStorm.frequencyMHz = f;
    this.state.dustStorm.filterGain = g;
    this.sliderFreq.value = String(f);
    this.sliderGain.value = String(g);
    this.updateTunerLock();
  }

  private updateTunerLock(): void {
    const ds = this.state.dustStorm;
    const freqErr = Math.abs(ds.frequencyMHz - ds.targetFreqMHz);
    const gainErr = Math.abs(ds.filterGain - ds.targetGain);

    const freqScore = Math.max(0, 1 - freqErr / 14);
    const gainScore = Math.max(0, 1 - gainErr / 40);
    ds.lockQuality = Math.pow(freqScore, 1.3) * 0.72 + Math.pow(gainScore, 1.1) * 0.28;

    this.tunerFreqVal.textContent = `${ds.frequencyMHz.toFixed(1)} MHz`;
    this.tunerGainVal.textContent = `${Math.round(ds.filterGain)}%`;
    const pct = Math.round(ds.lockQuality * 100);
    this.tunerLockPct.textContent = `LOCK: ${pct}%`;
    this.tunerLockFill.style.width = `${pct}%`;

    if (ds.lockQuality >= 0.92) {
      this.tunerSignalLabel.textContent = '✓ 21-CM HYDROGEN LOCKED — CLEAR HUM';
      this.tunerSignalLabel.style.color = '#34d399';
    } else if (ds.lockQuality >= 0.65) {
      this.tunerSignalLabel.textContent = 'SIGNAL CLEARING — FINE-TUNE DIAL';
      this.tunerSignalLabel.style.color = '#38bdf8';
    } else {
      this.tunerSignalLabel.textContent = 'STATIC INTERFERENCE — TUNE TO 1420.4 MHz';
      this.tunerSignalLabel.style.color = '#fbbf24';
    }

    const freqRatio = (ds.frequencyMHz - 1380) / 80;
    this.audio.setTunerAudio(this.state.tunerOpen && !ds.cleared, ds.lockQuality, freqRatio);
  }

  private renderTunerScope(): void {
    if (!this.state.tunerOpen) return;
    const ctx = this.tunerScopeCtx;
    const w = this.tunerScope.width;
    const h = this.tunerScope.height;
    const q = this.state.dustStorm.lockQuality;

    ctx.fillStyle = '#020814';
    ctx.fillRect(0, 0, w, h);

    // Subtle oscilloscope grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    for (let x = 44; x < w; x += 44) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    ctx.stroke();

    // Waveform morphs from jagged noisy static to pure glowing cyan-mint sine wave
    ctx.strokeStyle = q >= 0.92 ? '#34d399' : q >= 0.65 ? '#38bdf8' : '#fbbf24';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const noiseAmp = (1 - q) * 34;
    const signalAmp = 10 + q * 24;
    for (let x = 0; x <= w; x += 3) {
      const t = x / w;
      const cleanWave = Math.sin(t * Math.PI * 10 + this.state.time * 7.5) * signalAmp;
      const jitter =
        (Math.sin(x * 1.9 + this.state.time * 43) * 0.6 +
          Math.cos(x * 3.7 - this.state.time * 61) * 0.4) *
        noiseAmp;
      const y = h * 0.5 + cleanWave + jitter;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  public setOrbitMyr(myr: number): void {
    const clamped = Math.max(0, Math.min(GALACTIC_YEAR_MYR, Math.round(myr)));
    this.state.orbit.myr = clamped;
    this.state.orbit.maxTracedMyr = Math.max(this.state.orbit.maxTracedMyr, clamped);
    this.orbitSlider.value = String(clamped);
    this.orbitMyrReadout.textContent = `${clamped} / ${GALACTIC_YEAR_MYR} Myr`;

    let nearest = ORBIT_MILESTONES[0];
    let bestDiff = Infinity;
    for (const m of ORBIT_MILESTONES) {
      const diff = Math.abs(m.myr - clamped);
      if (diff < bestDiff) {
        bestDiff = diff;
        nearest = m;
      }
    }
    this.orbitEraLabel.textContent = `${nearest.label} — ${nearest.detail}`;

    if (!this.state.orbit.tracedFullOrbit && this.state.orbit.maxTracedMyr >= 215) {
      this.state.orbit.tracedFullOrbit = true;
      this.showFeedback('✓ One full 230-Million-Year Galactic Year traced around Sgr A*!', 'success');
      this.checkMissionProgress();
      this.updateHud();
    }
  }

  private toggleGlossary(open: boolean, highlightId?: string): void {
    this.state.glossaryOpen = open;
    this.state.highlightedTermId = highlightId || null;
    this.glossaryDrawer.classList.toggle('open', open);

    const items = this.glossaryList.querySelectorAll<HTMLElement>('.glossary-item');
    items.forEach((el) => {
      const match = el.dataset.termId === highlightId;
      el.classList.toggle('highlighted', match);
      if (match) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }

  private renderGlossaryList(): void {
    this.glossaryList.innerHTML = '';
    for (const item of GLOSSARY_TERMS) {
      const card = document.createElement('div');
      card.className = 'glossary-item';
      card.dataset.termId = item.id;
      card.innerHTML = `
        <div class="glossary-item-head">
          <span class="glossary-term">${item.term}</span>
          <span class="glossary-cat">${item.category}</span>
        </div>
        <p class="glossary-def">${item.plainDefinition}</p>
        <p class="glossary-analogy"><strong>Everyday Analogy:</strong> ${item.everydayAnalogy}</p>
        <p class="glossary-tool"><strong>Real-World Tool:</strong> ${item.realWorldTool}</p>
      `;
      this.glossaryList.appendChild(card);
    }
  }

  private showFeedback(text: string, kind: 'info' | 'success' | 'warn'): void {
    this.state.feedbackText = text;
    this.state.feedbackKind = kind;
    this.state.feedbackTimer = 4.6;
    this.feedbackToast.textContent = text;
    this.feedbackToast.className = `visible ${kind}`;
  }

  private updateHud(): void {
    const mission = MISSIONS[Math.min(this.state.missionIndex, MISSIONS.length - 1)];
    this.hudMissionCode.textContent =
      this.state.screen === 'complete' ? 'ATLAS COMPLETE' : mission.code;
    this.hudMissionTitle.textContent =
      this.state.screen === 'complete' ? 'Free Explore Mode' : mission.title;
    this.hudProgress.textContent = `${this.state.plottedIds.length}/${TARGET_NODES.length} Mapped`;

    // Show Radio Tuner button during Mission 3 until cleared
    const needsTuner =
      this.state.missionIndex === 2 && this.state.dustStorm.active && !this.state.dustStorm.cleared;
    this.btnOpenTuner.style.display = needsTuner ? 'inline-flex' : 'none';

    // Show Orbit Scrubber once unlocked in Mission 4
    this.orbitBar.classList.toggle('hidden', !this.state.orbit.enabled);

    // Next objective guidance
    if (this.state.screen === 'complete') {
      this.hudObjLabel.textContent = 'FREE EXPLORE';
      this.hudObjText.textContent =
        'All 9 galactic structures charted! Scrub the 230-Myr orbit or tap any marker to revisit facts.';
      return;
    }

    if (needsTuner) {
      this.hudObjLabel.textContent = 'COSMIC DUST STORM';
      this.hudObjText.textContent =
        'Open the 21-cm Radio Tuner and lock onto 1420.4 MHz to clear static interference.';
      return;
    }

    const nextTargetId = mission.targetIds.find((id) => !this.state.plottedIds.includes(id));
    if (nextTargetId) {
      const target = getTargetById(nextTargetId);
      if (target) {
        this.hudObjLabel.textContent = `NEXT TARGET (${target.view === 'edgeon' ? 'EDGE-ON VIEW' : 'TOP-DOWN RADAR'})`;
        this.hudObjText.textContent = target.hint;
        return;
      }
    }

    if (mission.requiresOrbitTrace && !this.state.orbit.tracedFullOrbit) {
      this.hudObjLabel.textContent = 'GALACTIC YEAR LAB';
      this.hudObjText.textContent =
        'Press Play Orbit or drag the 230-Myr slider to trace one full orbit of Earth around Sgr A*!';
    }
  }

  public step(dt: number): void {
    const safeDt = Math.min(Math.max(dt, 0), 0.1);
    this.state.time += safeDt;
    this.state.radarAngle = (this.state.radarAngle + safeDt * 0.52) % (Math.PI * 2);

    this.renderer.update(safeDt);

    // Feedback toast timer
    if (this.state.feedbackTimer > 0) {
      this.state.feedbackTimer -= safeDt;
      if (this.state.feedbackTimer <= 0) {
        this.feedbackToast.classList.remove('visible');
      }
    }

    // Radio tuner lock-hold progression
    if (this.state.tunerOpen && this.state.dustStorm.active && !this.state.dustStorm.cleared) {
      if (this.state.dustStorm.lockQuality >= 0.92) {
        this.state.dustStorm.lockHoldSec += safeDt;
        if (this.state.dustStorm.lockHoldSec >= 0.65) {
          this.state.dustStorm.cleared = true;
          this.state.dustStorm.active = false;
          this.state.score += 250;
          this.audio.setTunerAudio(false, 1, 0.5);
          this.audio.playDustCleared();
          this.openTuner(false);
          this.persistSave();
          this.showFeedback(
            '✓ 21-cm Signal Locked! Dust storm pierced—Scutum-Centaurus & Outer Arm revealed!',
            'success',
          );
          this.updateHud();
        }
      } else {
        this.state.dustStorm.lockHoldSec = Math.max(0, this.state.dustStorm.lockHoldSec - safeDt);
      }
      this.renderTunerScope();
    }

    // Orbit playback animation
    if (this.state.orbit.enabled && this.state.orbit.playing) {
      const nextMyr = (this.state.orbit.myr + safeDt * 32) % (GALACTIC_YEAR_MYR + 1);
      this.setOrbitMyr(nextMyr);
    }

    this.renderer.render(this.state);
  }

  private loop = (ts: number): void => {
    const dt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    if (!this.paused) {
      this.step(dt);
    }
    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private exposeGameHandle(): void {
    const app = this;
    const handle: GameHandle = {
      get state() {
        return app.state;
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.step(dt);
        }
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      setViewMode: (mode: ViewMode) => {
        this.setViewMode(mode);
        this.renderer.render(this.state);
      },
      plotTargetById: (id: string) => {
        const target = getTargetById(id);
        if (!target) return false;
        return this.plotTarget(target);
      },
      tuneRadio: (freqMHz: number, gain: number) => {
        this.openTuner(true);
        this.setTunerValues(freqMHz, gain);
      },
      setOrbitMyr: (myr: number) => {
        this.state.orbit.enabled = true;
        this.setOrbitMyr(myr);
      },
      startMissionPlay: () => {
        this.startFreshGame(false);
        this.closeWizard();
      },
    };
    window.game = handle;
  }
}

new MilkyWayAtlasApp();
