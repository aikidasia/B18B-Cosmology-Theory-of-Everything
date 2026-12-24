import {
  ENCYCLOPEDIA_ENTRIES,
  LAB_BADGES,
  LAB_MISSIONS,
  WIZARD_STEPS,
  type ConceptTrigger,
} from './content';
import { computeEffectiveWavelength } from './physics';
import type { ParticleType, SaveData, SimParams } from './types';

export interface UICallbacks {
  onStart: () => void;
  onParticleChange: (type: ParticleType) => void;
  onMomentumChange: (val: number) => void;
  onSlitWidthChange: (val: number) => void;
  onSlitSepChange: (val: number) => void;
  onWavelengthChange: (val: number) => void;
  onFireOne: () => void;
  onFireBurst: () => void;
  onToggleStream: () => void;
  onClearScreen: () => void;
  onToggleDetector: () => void;
  onToggleTheory: (show: boolean) => void;
  onToggleMute: () => void;
  onWizardNext: () => void;
  onWizardSkip: () => void;
  onRestartTutorial: () => void;
  onSelectPrediction: (missionId: string, optionId: string) => void;
  onPlayUiClick: () => void;
}

export class LabUI {
  private cb: UICallbacks;

  private titleOverlay: HTMLElement;
  private hud: HTMLElement;
  private topBar: HTMLElement;
  private controlDeck: HTMLElement;

  private statusDot: HTMLElement;
  private modeBadge: HTMLElement;
  private statShots: HTMLElement;
  private statLambda: HTMLElement;
  private statScore: HTMLElement;
  private navMissionsCount: HTMLElement;
  private navEncycCount: HTMLElement;
  private navBadgesCount: HTMLElement;
  private btnMute: HTMLButtonElement;

  private segBtns: HTMLButtonElement[];
  private labelMomentum: HTMLElement;
  private sliderMomentum: HTMLInputElement;
  private valMomentum: HTMLElement;
  private sliderSlitWidth: HTMLInputElement;
  private valSlitWidth: HTMLElement;
  private sliderSlitSep: HTMLInputElement;
  private valSlitSep: HTMLElement;
  private sliderWavelength: HTMLInputElement;
  private valWavelength: HTMLElement;

  private btnFireStream: HTMLButtonElement;
  private btnDetector: HTMLButtonElement;
  private detStateLabel: HTMLElement;
  private detSubLabel: HTMLElement;
  private chkTheory: HTMLInputElement;

  private wizardCard: HTMLElement;
  private wizardStepTag: HTMLElement;
  private wizardTitle: HTMLElement;
  private wizardBody: HTMLElement;
  private wizardHint: HTMLElement;
  private btnWizardNext: HTMLButtonElement;

  private conceptPopup: HTMLElement;
  private conceptTitle: HTMLElement;
  private conceptBody: HTMLElement;
  private conceptRealWorld: HTMLElement;

  private toastBanner: HTMLElement;
  private toastIcon: HTMLElement;
  private toastTitle: HTMLElement;
  private toastSub: HTMLElement;
  private toastTimer: number | null = null;

  private modalOverlay: HTMLElement;
  private modalTitle: HTMLElement;
  private modalBody: HTMLElement;
  private activeModal: 'missions' | 'encyclopedia' | 'badges' | null = null;
  private highlightedEl: Element | null = null;

  constructor(cb: UICallbacks) {
    this.cb = cb;

    this.titleOverlay = this.byId('title-overlay');
    this.hud = this.byId('hud');
    this.topBar = document.querySelector('.top-bar') as HTMLElement;
    this.controlDeck = this.byId('control-deck');

    this.statusDot = this.byId('status-dot');
    this.modeBadge = this.byId('mode-badge');
    this.statShots = this.byId('stat-shots');
    this.statLambda = this.byId('stat-lambda');
    this.statScore = this.byId('stat-score');
    this.navMissionsCount = this.byId('nav-missions-count');
    this.navEncycCount = this.byId('nav-encyc-count');
    this.navBadgesCount = this.byId('nav-badges-count');
    this.btnMute = this.byId('btn-mute') as HTMLButtonElement;

    this.segBtns = Array.from(document.querySelectorAll('.seg-btn'));
    this.labelMomentum = this.byId('label-momentum');
    this.sliderMomentum = this.byId('slider-momentum') as HTMLInputElement;
    this.valMomentum = this.byId('val-momentum');
    this.sliderSlitWidth = this.byId('slider-slit-width') as HTMLInputElement;
    this.valSlitWidth = this.byId('val-slit-width');
    this.sliderSlitSep = this.byId('slider-slit-sep') as HTMLInputElement;
    this.valSlitSep = this.byId('val-slit-sep');
    this.sliderWavelength = this.byId('slider-wavelength') as HTMLInputElement;
    this.valWavelength = this.byId('val-wavelength');

    this.btnFireStream = this.byId('btn-fire-stream') as HTMLButtonElement;
    this.btnDetector = this.byId('btn-detector') as HTMLButtonElement;
    this.detStateLabel = this.byId('det-state-label');
    this.detSubLabel = this.byId('det-sub-label');
    this.chkTheory = this.byId('chk-theory') as HTMLInputElement;

    this.wizardCard = this.byId('wizard-card');
    this.wizardStepTag = this.byId('wizard-step-tag');
    this.wizardTitle = this.byId('wizard-title');
    this.wizardBody = this.byId('wizard-body');
    this.wizardHint = this.byId('wizard-hint');
    this.btnWizardNext = this.byId('btn-wizard-next') as HTMLButtonElement;

    this.conceptPopup = this.byId('concept-popup');
    this.conceptTitle = this.byId('concept-title');
    this.conceptBody = this.byId('concept-body');
    this.conceptRealWorld = this.byId('concept-realworld');

    this.toastBanner = this.byId('toast-banner');
    this.toastIcon = this.byId('toast-icon');
    this.toastTitle = this.byId('toast-title');
    this.toastSub = this.byId('toast-sub');

    this.modalOverlay = this.byId('modal-overlay');
    this.modalTitle = this.byId('modal-title');
    this.modalBody = this.byId('modal-body');

    this.bindEvents();
  }

  private byId(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing DOM element #${id}`);
    return el;
  }

  private bindEvents(): void {
    this.byId('btn-start').addEventListener('click', () => this.cb.onStart());

    this.segBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.particle as ParticleType;
        this.cb.onParticleChange(type);
      });
    });

    this.sliderMomentum.addEventListener('input', () => {
      this.cb.onMomentumChange(parseFloat(this.sliderMomentum.value));
    });
    this.sliderSlitWidth.addEventListener('input', () => {
      this.cb.onSlitWidthChange(parseFloat(this.sliderSlitWidth.value));
    });
    this.sliderSlitSep.addEventListener('input', () => {
      this.cb.onSlitSepChange(parseFloat(this.sliderSlitSep.value));
    });
    this.sliderWavelength.addEventListener('input', () => {
      this.cb.onWavelengthChange(parseFloat(this.sliderWavelength.value));
    });

    this.byId('btn-fire-one').addEventListener('click', () => this.cb.onFireOne());
    this.byId('btn-fire-burst').addEventListener('click', () => this.cb.onFireBurst());
    this.btnFireStream.addEventListener('click', () => this.cb.onToggleStream());
    this.byId('btn-clear').addEventListener('click', () => this.cb.onClearScreen());
    this.btnDetector.addEventListener('click', () => this.cb.onToggleDetector());
    this.chkTheory.addEventListener('change', () => this.cb.onToggleTheory(this.chkTheory.checked));

    this.btnMute.addEventListener('click', () => this.cb.onToggleMute());
    this.byId('btn-tutorial').addEventListener('click', () => this.cb.onRestartTutorial());

    this.btnWizardNext.addEventListener('click', () => this.cb.onWizardNext());
    this.byId('btn-wizard-skip').addEventListener('click', () => this.cb.onWizardSkip());

    this.byId('btn-concept-close').addEventListener('click', () => this.hideConceptPopup());
    this.byId('btn-concept-ok').addEventListener('click', () => {
      this.cb.onPlayUiClick();
      this.hideConceptPopup();
    });
    this.byId('btn-concept-encyc').addEventListener('click', () => {
      this.cb.onPlayUiClick();
      this.hideConceptPopup();
      this.openModal('encyclopedia');
    });

    this.byId('btn-missions').addEventListener('click', () => {
      this.cb.onPlayUiClick();
      this.openModal('missions');
    });
    this.byId('btn-encyclopedia').addEventListener('click', () => {
      this.cb.onPlayUiClick();
      this.openModal('encyclopedia');
    });
    this.byId('btn-badges').addEventListener('click', () => {
      this.cb.onPlayUiClick();
      this.openModal('badges');
    });

    this.byId('btn-modal-close').addEventListener('click', () => {
      this.cb.onPlayUiClick();
      this.closeModal();
    });
    this.modalOverlay.addEventListener('click', (e) => {
      if (e.target === this.modalOverlay) {
        this.closeModal();
      }
    });
  }

  public showGameplay(): void {
    this.titleOverlay.classList.add('hidden');
    this.hud.classList.remove('hidden');
  }

  public getSafeBenchBounds(): { top: number; bottom: number } {
    if (this.hud.classList.contains('hidden')) {
      return { top: 24, bottom: window.innerHeight - 24 };
    }
    const topRect = this.topBar.getBoundingClientRect();
    const deckRect = this.controlDeck.getBoundingClientRect();
    return {
      top: topRect.bottom > 0 ? topRect.bottom : 64,
      bottom: deckRect.top > 0 ? deckRect.top : window.innerHeight - 130,
    };
  }

  public syncControls(params: SimParams, shots: number, save: SaveData, muted: boolean): void {
    this.segBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.particle === params.particleType);
    });

    this.labelMomentum.textContent =
      params.particleType === 'photon' ? 'Photon Energy' :
      params.particleType === 'atom' ? 'Mass / Speed' : 'Speed / Energy';

    this.sliderMomentum.value = String(params.momentumScale);
    this.valMomentum.textContent = `${params.momentumScale.toFixed(2)}×`;

    this.sliderSlitWidth.value = String(params.slitWidth);
    this.valSlitWidth.textContent = `${params.slitWidth.toFixed(2)} μm`;

    this.sliderSlitSep.value = String(params.slitSeparation);
    this.valSlitSep.textContent = `${params.slitSeparation.toFixed(2)} μm`;

    this.sliderWavelength.value = String(params.wavelengthScale);
    this.valWavelength.textContent = `${params.wavelengthScale.toFixed(2)}×`;

    this.btnFireStream.classList.toggle('active', params.streaming);
    this.btnFireStream.setAttribute('aria-pressed', String(params.streaming));
    this.btnFireStream.textContent = params.streaming ? 'Stop Stream' : 'Stream';

    this.btnDetector.classList.toggle('active', params.detectorOn);
    this.btnDetector.setAttribute('aria-pressed', String(params.detectorOn));
    this.detStateLabel.textContent = params.detectorOn ? 'DETECTOR: ON' : 'DETECTOR: OFF';
    this.detSubLabel.textContent = params.detectorOn
      ? 'Wave Collapsed (2 Bands)'
      : 'Wave Interference Active';

    this.statusDot.classList.toggle('collapsed', params.detectorOn);
    this.modeBadge.classList.toggle('collapsed', params.detectorOn);
    this.modeBadge.textContent = params.detectorOn ? 'COLLAPSE MODE' : 'WAVE MODE';

    this.chkTheory.checked = params.showTheoryCurve;

    const { displayNm, unitLabel } = computeEffectiveWavelength(params);
    this.statShots.textContent = shots.toLocaleString();
    this.statLambda.textContent = `${displayNm} ${unitLabel}`;
    this.statScore.textContent = save.score.toLocaleString();

    this.navMissionsCount.textContent = `${save.completedMissions.length}/${LAB_MISSIONS.length}`;
    this.navEncycCount.textContent = `${save.unlockedEncyclopedia.length}/${ENCYCLOPEDIA_ENTRIES.length}`;
    this.navBadgesCount.textContent = `${save.unlockedBadges.length}/${LAB_BADGES.length}`;

    this.btnMute.textContent = muted ? '🔇' : '🔊';

    if (this.activeModal) {
      this.renderModalContent(save);
    }
  }

  public updateWizard(stepIndex: number): void {
    this.clearHighlight();
    if (stepIndex < 0 || stepIndex >= WIZARD_STEPS.length) {
      this.wizardCard.classList.add('hidden');
      return;
    }

    const step = WIZARD_STEPS[stepIndex];
    this.wizardCard.classList.remove('hidden');
    this.wizardStepTag.textContent = `STEP ${stepIndex + 1} OF ${WIZARD_STEPS.length}`;
    this.wizardTitle.textContent = step.title;
    this.wizardBody.textContent = step.body;
    this.wizardHint.textContent = step.hint;
    this.btnWizardNext.textContent = stepIndex === WIZARD_STEPS.length - 1 ? 'Finish Tour' : 'Next';

    // Keep wizard card strictly below the top telemetry bar on landscape/desktop viewports
    const isPortraitPhone = window.innerWidth <= 600 && window.innerHeight > window.innerWidth;
    if (!isPortraitPhone) {
      const topRect = this.topBar.getBoundingClientRect();
      this.wizardCard.style.top = `${Math.max(54, Math.ceil(topRect.bottom + 8))}px`;
    } else {
      this.wizardCard.style.top = '';
    }

    if (step.highlightSelector) {
      const target = document.querySelector(step.highlightSelector);
      if (target) {
        target.classList.add('wizard-highlight');
        this.highlightedEl = target;
      }
    }
  }

  private clearHighlight(): void {
    if (this.highlightedEl) {
      this.highlightedEl.classList.remove('wizard-highlight');
      this.highlightedEl = null;
    }
  }

  public showConceptPopup(trigger: ConceptTrigger): void {
    this.conceptTitle.textContent = trigger.title;
    this.conceptBody.textContent = trigger.body;
    this.conceptRealWorld.textContent = trigger.realWorld;
    this.conceptPopup.classList.remove('hidden');
  }

  public hideConceptPopup(): void {
    this.conceptPopup.classList.add('hidden');
  }

  public showToast(icon: string, title: string, subtitle: string): void {
    this.toastIcon.textContent = icon;
    this.toastTitle.textContent = title;
    this.toastSub.textContent = subtitle;
    this.toastBanner.classList.remove('hidden');

    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastBanner.classList.add('hidden');
      this.toastTimer = null;
    }, 3400);
  }

  public openModal(kind: 'missions' | 'encyclopedia' | 'badges', save?: SaveData): void {
    this.activeModal = kind;
    this.modalOverlay.classList.remove('hidden');
    if (save) {
      this.renderModalContent(save);
    } else {
      // Request refresh via custom event or wait for next sync
      window.dispatchEvent(new CustomEvent('lab-refresh-modal'));
    }
  }

  public closeModal(): void {
    this.activeModal = null;
    this.modalOverlay.classList.add('hidden');
  }

  public renderModalContent(save: SaveData): void {
    if (!this.activeModal) return;

    if (this.activeModal === 'missions') {
      this.modalTitle.textContent = 'Lab Missions & Predictions';
      this.modalBody.innerHTML = '';

      for (const m of LAB_MISSIONS) {
        const done = save.completedMissions.includes(m.id);
        const picked = save.predictions[m.id];

        const card = document.createElement('div');
        card.className = `card-item ${done ? 'unlocked' : ''}`;

        const head = document.createElement('div');
        head.className = 'card-head';
        head.innerHTML = `
          <span class="card-title">${m.title}</span>
          <span class="status-pill ${done ? 'done' : ''}">${done ? 'COMPLETED ✓' : `+${m.points} PTS`}</span>
        `;

        const desc = document.createElement('p');
        desc.className = 'card-desc';
        desc.textContent = m.goalText;

        const predBox = document.createElement('div');
        predBox.className = 'prediction-box';

        const q = document.createElement('div');
        q.className = 'prediction-q';
        q.textContent = m.predictionQuestion;
        predBox.appendChild(q);

        const opts = document.createElement('div');
        opts.className = 'prediction-opts';

        for (const opt of m.predictionOptions) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `btn-predict ${picked === opt.id ? 'selected' : ''}`;
          let label = opt.label;
          if (done && picked === opt.id) {
            label += opt.correct ? ' ✓ Right!' : ' (Surprising, right!)';
          }
          btn.textContent = label;
          btn.addEventListener('click', () => {
            this.cb.onSelectPrediction(m.id, opt.id);
          });
          opts.appendChild(btn);
        }

        predBox.appendChild(opts);
        card.appendChild(head);
        card.appendChild(desc);
        card.appendChild(predBox);
        this.modalBody.appendChild(card);
      }
      return;
    }

    if (this.activeModal === 'encyclopedia') {
      this.modalTitle.textContent = 'Quantum Optics Encyclopedia';
      this.modalBody.innerHTML = '';

      for (const entry of ENCYCLOPEDIA_ENTRIES) {
        const unlocked = save.unlockedEncyclopedia.includes(entry.id);
        const card = document.createElement('div');
        card.className = `card-item ${unlocked ? 'unlocked' : 'locked'}`;

        card.innerHTML = `
          <div class="card-head">
            <span class="card-title">${unlocked ? entry.title : '🔒 Undiscovered Concept'}</span>
            <span class="status-pill ${unlocked ? 'done' : ''}">${unlocked ? 'UNLOCKED' : 'LOCKED'}</span>
          </div>
          <p class="card-desc">${unlocked ? entry.explanation : 'Experiment with the bench tools and Lab Missions to unlock this encyclopedia entry.'}</p>
          ${unlocked ? `<div class="card-extra">${entry.realWorld}</div>` : ''}
        `;
        this.modalBody.appendChild(card);
      }
      return;
    }

    if (this.activeModal === 'badges') {
      this.modalTitle.textContent = 'Lab Badges & Research Awards';
      this.modalBody.innerHTML = '';

      const grid = document.createElement('div');
      grid.className = 'badge-grid';

      for (const badge of LAB_BADGES) {
        const earned = save.unlockedBadges.includes(badge.id);
        const card = document.createElement('div');
        card.className = `badge-card ${earned ? 'earned' : ''}`;
        card.innerHTML = `
          <div class="badge-icon">${earned ? badge.icon : '🔒'}</div>
          <div class="badge-name">${badge.name}</div>
          <div class="badge-req">${badge.description}</div>
        `;
        grid.appendChild(card);
      }

      this.modalBody.appendChild(grid);
    }
  }
}
