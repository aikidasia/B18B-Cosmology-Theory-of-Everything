import EventEmitter from 'eventemitter3';
import { CONCEPTS, getTutorialSteps } from '../data/education';
import type { ConceptId, GameEvents, TelemetrySnapshot } from '../types';

export class HudController {
  private readonly bus: EventEmitter<GameEvents>;
  private readonly isTouch: boolean;

  private titleOverlay: HTMLElement;
  private uiRoot: HTMLElement;
  private btnStart: HTMLButtonElement;
  private titleControlsHint: HTMLElement;

  private zonePill: HTMLElement;
  private statEnergy: HTMLElement;
  private statMomentum: HTMLElement;
  private statSpin: HTMLElement;
  private statScore: HTMLElement;

  private missionTag: HTMLElement;
  private missionProgress: HTMLElement;
  private missionTitle: HTMLElement;
  private missionDesc: HTMLElement;

  private statusBanner: HTMLElement;
  private bannerTimeout: number | null = null;

  private btnCoRot: HTMLButtonElement;
  private btnCounterRot: HTMLButtonElement;
  private btnReset: HTMLButtonElement;
  private spinSlider: HTMLInputElement;
  private spinSliderVal: HTMLElement;
  private btnPenrose: HTMLButtonElement;
  private btnGuide: HTMLButtonElement;
  private btnMute: HTMLButtonElement;

  private modalBackdrop: HTMLElement;
  private modalKicker: HTMLElement;
  private modalTitle: HTMLElement;
  private modalBody: HTMLElement;
  private modalAnalogy: HTMLElement;
  private modalVocab: HTMLElement;
  private modalGuideList: HTMLElement;
  private modalBtnPrimary: HTMLButtonElement;
  private modalBtnSecondary: HTMLButtonElement;

  private tutorialBar: HTMLElement;
  private tutKicker: HTMLElement;
  private tutTitle: HTMLElement;
  private tutBody: HTMLElement;
  private tutSkip: HTMLButtonElement;
  private tutNext: HTMLButtonElement;

  private modalOpen = false;
  private modalOnPrimary: (() => void) | null = null;
  private modalOnSecondary: (() => void) | null = null;
  private tutorialStepIndex = 0;
  private tutorialOnDone: (() => void) | null = null;

  constructor(bus: EventEmitter<GameEvents>) {
    this.bus = bus;
    this.isTouch =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window);

    this.titleOverlay = document.getElementById('title-overlay')!;
    this.uiRoot = document.getElementById('ui-root')!;
    this.btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    this.titleControlsHint = document.getElementById('title-controls-hint')!;

    this.zonePill = document.getElementById('zone-pill')!;
    this.statEnergy = document.getElementById('stat-energy')!;
    this.statMomentum = document.getElementById('stat-momentum')!;
    this.statSpin = document.getElementById('stat-spin')!;
    this.statScore = document.getElementById('stat-score')!;

    this.missionTag = document.getElementById('mission-tag')!;
    this.missionProgress = document.getElementById('mission-progress')!;
    this.missionTitle = document.getElementById('mission-title')!;
    this.missionDesc = document.getElementById('mission-desc')!;

    this.statusBanner = document.getElementById('status-banner')!;

    this.btnCoRot = document.getElementById('btn-corot') as HTMLButtonElement;
    this.btnCounterRot = document.getElementById('btn-counterrot') as HTMLButtonElement;
    this.btnReset = document.getElementById('btn-reset') as HTMLButtonElement;
    this.spinSlider = document.getElementById('spin-slider') as HTMLInputElement;
    this.spinSliderVal = document.getElementById('spin-slider-val')!;
    this.btnPenrose = document.getElementById('btn-penrose') as HTMLButtonElement;
    this.btnGuide = document.getElementById('btn-guide') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

    this.modalBackdrop = document.getElementById('modal-backdrop')!;
    this.modalKicker = document.getElementById('modal-kicker')!;
    this.modalTitle = document.getElementById('modal-title')!;
    this.modalBody = document.getElementById('modal-body')!;
    this.modalAnalogy = document.getElementById('modal-analogy')!;
    this.modalVocab = document.getElementById('modal-vocab')!;
    this.modalGuideList = document.getElementById('modal-guide-list')!;
    this.modalBtnPrimary = document.getElementById('modal-btn-primary') as HTMLButtonElement;
    this.modalBtnSecondary = document.getElementById('modal-btn-secondary') as HTMLButtonElement;

    this.tutorialBar = document.getElementById('tutorial-bar')!;
    this.tutKicker = document.getElementById('tut-kicker')!;
    this.tutTitle = document.getElementById('tut-title')!;
    this.tutBody = document.getElementById('tut-body')!;
    this.tutSkip = document.getElementById('tut-skip') as HTMLButtonElement;
    this.tutNext = document.getElementById('tut-next') as HTMLButtonElement;

    if (this.isTouch) {
      this.titleControlsHint.textContent = 'Drag Anywhere to Thrust • Tap Buttons for Orbits & Penrose Split';
    }

    this.bindControls();
    this.bindBus();
  }

  private bindControls(): void {
    this.btnStart.addEventListener('click', () => {
      this.titleOverlay.classList.add('hidden');
      this.uiRoot.classList.remove('hidden');
      this.bus.emit('game:start');
    });

    this.btnCoRot.addEventListener('click', () => {
      this.bus.emit('ui:launchOrbit', 'corotating');
    });

    this.btnCounterRot.addEventListener('click', () => {
      this.bus.emit('ui:launchOrbit', 'counterrotating');
    });

    this.btnReset.addEventListener('click', () => {
      this.bus.emit('ui:resetOrbit');
    });

    this.spinSlider.addEventListener('input', () => {
      const val = parseFloat(this.spinSlider.value);
      this.spinSliderVal.textContent = val.toFixed(2);
      this.bus.emit('ui:setSpin', val);
    });

    this.btnPenrose.addEventListener('click', () => {
      this.bus.emit('ui:triggerPenrose');
    });

    this.btnGuide.addEventListener('click', () => {
      this.openFieldGuide();
    });

    this.btnMute.addEventListener('click', () => {
      this.bus.emit('ui:toggleMute');
    });

    this.tutNext.addEventListener('click', () => {
      const steps = getTutorialSteps(this.isTouch);
      this.tutorialStepIndex++;
      if (this.tutorialStepIndex >= steps.length) {
        this.closeTutorial();
      } else {
        this.renderTutorialStep();
      }
    });

    this.tutSkip.addEventListener('click', () => {
      this.closeTutorial();
    });

    this.modalBtnPrimary.addEventListener('click', () => {
      const cb = this.modalOnPrimary;
      if (cb) {
        cb();
      } else {
        this.closeModal();
      }
    });

    this.modalBtnSecondary.addEventListener('click', () => {
      const cb = this.modalOnSecondary;
      if (cb) {
        cb();
      } else {
        this.closeModal();
      }
    });

    // Keyboard shortcut to dismiss modals cleanly with Enter
    window.addEventListener('keydown', (e) => {
      if (this.modalOpen && (e.key === 'Enter' || e.key === 'Escape')) {
        e.preventDefault();
        if (this.modalOnPrimary) {
          this.modalOnPrimary();
        } else {
          this.closeModal();
        }
      }
    });
  }

  private bindBus(): void {
    this.bus.on('game:telemetry', (t) => this.renderTelemetry(t));
    this.bus.on('game:concept', (id) => this.openConceptModal(id));
    this.bus.on('game:banner', (text, ms) => this.showBanner(text, ms));
    this.bus.on('game:missionComplete', (idx, title, nextTitle) => {
      this.openMissionCompleteModal(idx, title, nextTitle);
    });
  }

  setMuteLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Muted' : 'SFX On';
  }

  isModalOpen(): boolean {
    return this.modalOpen;
  }

  dismissModal(): void {
    if (this.modalOpen) {
      if (this.modalOnPrimary) {
        this.modalOnPrimary();
      } else {
        this.closeModal();
      }
      return;
    }
    if (!this.tutorialBar.classList.contains('hidden')) {
      this.closeTutorial();
    }
  }

  startTutorial(onDone?: () => void): void {
    this.tutorialStepIndex = 0;
    this.tutorialOnDone = onDone ?? null;
    this.tutorialBar.classList.remove('hidden');
    this.renderTutorialStep();
  }

  private renderTutorialStep(): void {
    const steps = getTutorialSteps(this.isTouch);
    const step = steps[this.tutorialStepIndex];
    if (!step) {
      this.closeTutorial();
      return;
    }
    this.tutKicker.textContent = step.kicker;
    this.tutTitle.textContent = step.title;
    this.tutBody.textContent = step.body;
    this.tutNext.textContent = step.primaryLabel;
    this.tutSkip.classList.toggle('hidden', this.tutorialStepIndex >= steps.length - 1);
  }

  private closeTutorial(): void {
    this.tutorialBar.classList.add('hidden');
    const cb = this.tutorialOnDone;
    this.tutorialOnDone = null;
    cb?.();
  }

  openConceptModal(id: ConceptId): void {
    const entry = CONCEPTS[id];
    if (!entry) return;
    this.openModal({
      kicker: entry.kicker,
      title: entry.title,
      body: entry.body,
      analogy: entry.analogy,
      vocab: entry.vocab,
      primaryLabel: id === 'event_horizon' ? 'Reset to Safe Orbit' : 'Got It!',
      onPrimary: () => {
        this.closeModal();
        if (id === 'event_horizon') {
          this.bus.emit('ui:resetOrbit');
        }
      },
    });
  }

  openMissionCompleteModal(missionIdx: number, title: string, nextTitle: string | null): void {
    if (nextTitle) {
      this.openModal({
        kicker: `Mission ${missionIdx + 1} Complete!`,
        title: `${title} — Cleared`,
        body: `Outstanding relativistic navigation! Your telemetry data has been logged. Next up: ${nextTitle}.`,
        analogy: 'Pro Tip: Watch how the Ergosphere widens and the Co-Rotating ISCO pulls closer whenever you increase Spin (a/M).',
        vocab: [`+500 Research Score`, `Next: ${nextTitle}`],
        primaryLabel: 'Continue Mission',
        onPrimary: () => this.closeModal(),
      });
    } else {
      this.openModal({
        kicker: 'All 4 Missions Complete!',
        title: 'Master Kerr Navigator',
        body: 'You mastered Frame Dragging, Co-Rotating vs. Counter-Rotating ISCOs, and the Penrose Process! Free Relativistic Lab is now active—experiment with Spin (a/M) from 0.00 (non-spinning) to 0.99 (near light-speed spin)!',
        analogy: 'Try setting Spin to 0.00 to watch the Ergosphere vanish completely, then crank it back to 0.99 to see spacetime whirl!',
        vocab: ['Free Lab Unlocked', 'Schwarzschild (a=0) vs Kerr (a>0)'],
        primaryLabel: 'Explore Free Lab',
        onPrimary: () => this.closeModal(),
      });
    }
  }

  openFieldGuide(): void {
    this.modalKicker.textContent = 'Astrophysics Field Guide';
    this.modalTitle.textContent = 'Kerr Black Hole Concepts';
    this.modalBody.textContent = 'Plain-English definitions of every relativistic phenomenon you surf in Ergosphere Surf:';
    this.modalAnalogy.classList.add('hidden');
    this.modalVocab.classList.add('hidden');

    this.modalGuideList.innerHTML = '';
    const order: ConceptId[] = [
      'frame_dragging',
      'isco',
      'ergosphere',
      'penrose_process',
      'event_horizon',
    ];
    for (const id of order) {
      const c = CONCEPTS[id];
      const div = document.createElement('div');
      div.className = 'guide-entry';
      div.innerHTML = `<h4>${c.title}</h4><p>${c.body}</p>`;
      this.modalGuideList.appendChild(div);
    }
    this.modalGuideList.classList.remove('hidden');

    this.modalBtnSecondary.classList.add('hidden');
    this.modalBtnPrimary.textContent = 'Back to Orbit';
    this.modalOnPrimary = () => this.closeModal();
    this.modalOnSecondary = null;

    this.uiRoot.classList.add('hidden');
    this.modalBackdrop.classList.remove('hidden');
    this.modalOpen = true;
    this.bus.emit('ui:modalOpen', true);
  }

  private openModal(opts: {
    kicker: string;
    title: string;
    body: string;
    analogy?: string;
    vocab?: string[];
    primaryLabel: string;
    secondaryLabel?: string;
    onPrimary?: () => void;
    onSecondary?: () => void;
  }): void {
    this.modalKicker.textContent = opts.kicker;
    this.modalTitle.textContent = opts.title;
    this.modalBody.textContent = opts.body;
    this.modalGuideList.classList.add('hidden');

    if (opts.analogy) {
      this.modalAnalogy.textContent = opts.analogy;
      this.modalAnalogy.classList.remove('hidden');
    } else {
      this.modalAnalogy.classList.add('hidden');
    }

    if (opts.vocab && opts.vocab.length > 0) {
      this.modalVocab.innerHTML = '';
      for (const item of opts.vocab) {
        const span = document.createElement('span');
        span.className = 'vocab-chip';
        span.textContent = item;
        this.modalVocab.appendChild(span);
      }
      this.modalVocab.classList.remove('hidden');
    } else {
      this.modalVocab.classList.add('hidden');
    }

    this.modalBtnPrimary.textContent = opts.primaryLabel;
    this.modalOnPrimary = opts.onPrimary ?? null;

    if (opts.secondaryLabel) {
      this.modalBtnSecondary.textContent = opts.secondaryLabel;
      this.modalBtnSecondary.classList.remove('hidden');
      this.modalOnSecondary = opts.onSecondary ?? null;
    } else {
      this.modalBtnSecondary.classList.add('hidden');
      this.modalOnSecondary = null;
    }

    this.uiRoot.classList.add('hidden');
    this.modalBackdrop.classList.remove('hidden');
    this.modalOpen = true;
    this.bus.emit('ui:modalOpen', true);
  }

  private closeModal(): void {
    this.modalBackdrop.classList.add('hidden');
    this.uiRoot.classList.remove('hidden');
    this.modalOpen = false;
    this.modalOnPrimary = null;
    this.modalOnSecondary = null;
    this.bus.emit('ui:modalOpen', false);
  }

  showBanner(text: string, durationMs = 3200): void {
    this.statusBanner.textContent = text;
    this.statusBanner.classList.remove('hidden');
    if (this.bannerTimeout !== null) {
      window.clearTimeout(this.bannerTimeout);
    }
    this.bannerTimeout = window.setTimeout(() => {
      this.statusBanner.classList.add('hidden');
      this.bannerTimeout = null;
    }, durationMs);
  }

  private renderTelemetry(t: TelemetrySnapshot): void {
    this.zonePill.textContent = t.zoneLabel;
    this.zonePill.className = 'zone-pill';
    if (t.zone === 'EVENT_HORIZON') this.zonePill.classList.add('zone-horizon');
    else if (t.zone === 'ERGOSPHERE') this.zonePill.classList.add('zone-ergosphere');
    else if (t.zone === 'ISCO_ZONE') this.zonePill.classList.add('zone-isco');
    else this.zonePill.classList.add('zone-safe');

    this.statEnergy.textContent = t.energy.toFixed(3);
    this.statEnergy.classList.toggle('boosted', t.penroseBoosted || t.energy >= 1.15);

    const sign = t.angularMomentum >= 0 ? '+' : '';
    this.statMomentum.textContent = `${sign}${t.angularMomentum.toFixed(2)}`;
    this.statSpin.textContent = t.spin.toFixed(2);
    this.statScore.textContent = String(Math.round(t.score));

    // Sync slider display if changed programmatically
    if (Math.abs(parseFloat(this.spinSlider.value) - t.spin) > 0.005) {
      this.spinSlider.value = t.spin.toFixed(2);
      this.spinSliderVal.textContent = t.spin.toFixed(2);
    }

    this.btnCoRot.classList.toggle('active-pro', t.orbitMode === 'corotating');
    this.btnCounterRot.classList.toggle('active-retro', t.orbitMode === 'counterrotating');

    if (t.missionIndex < t.missionCount) {
      this.missionTag.textContent = `Mission ${t.missionIndex + 1} / ${t.missionCount}`;
    } else {
      this.missionTag.textContent = 'Free Relativistic Lab';
    }
    this.missionProgress.textContent = t.missionProgressText;
    this.missionTitle.textContent = t.missionTitle;
    this.missionDesc.textContent = t.missionDesc;

    if (t.canPenroseSplit) {
      this.btnPenrose.classList.add('ready');
      this.btnPenrose.textContent = this.isTouch
        ? 'DROP BALLAST — PENROSE SPLIT!'
        : 'DROP BALLAST [SPACE]';
    } else if (!t.hasBallast) {
      this.btnPenrose.classList.remove('ready');
      this.btnPenrose.textContent = 'Penrose Boosted! Escape to Recharge';
    } else {
      this.btnPenrose.classList.remove('ready');
      this.btnPenrose.textContent = 'Drop Ballast (Dive into Ergosphere)';
    }
  }
}
