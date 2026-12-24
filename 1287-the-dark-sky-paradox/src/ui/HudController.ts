import EventEmitter from 'eventemitter3';
import { getSkyStateId, SKY_STATE_ORDER, SKY_STATES, TOUR_STEPS } from '../cosmology';
import type { CosmicExpansion, SkyStateId, UniverseAge } from '../types';

export interface HudCallbacks {
  onStartExperience: () => void;
  onSetAge: (age: UniverseAge) => void;
  onSetExpansion: (expansion: CosmicExpansion) => void;
  onToggleMute: () => boolean;
  onTourStepSound: () => void;
  onTourComplete: () => void;
}

export class HudController {
  private readonly callbacks: HudCallbacks;
  private readonly bus: EventEmitter;

  // DOM elements
  private readonly titleOverlay = document.getElementById('title-overlay') as HTMLDivElement;
  private readonly btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private readonly uiLayer = document.getElementById('ui-layer') as HTMLDivElement;

  private readonly skyBadge = document.getElementById('sky-badge') as HTMLDivElement;
  private readonly skyDot = document.getElementById('sky-dot') as HTMLSpanElement;
  private readonly skyBadgeName = document.getElementById('sky-badge-name') as HTMLSpanElement;
  private readonly btnDiscoveries = document.getElementById('btn-discoveries') as HTMLButtonElement;
  private readonly discoveryCount = document.getElementById('discovery-count') as HTMLSpanElement;
  private readonly btnTour = document.getElementById('btn-tour') as HTMLButtonElement;
  private readonly btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private readonly muteIcon = document.getElementById('mute-icon') as HTMLSpanElement;
  private readonly muteLabel = document.getElementById('mute-label') as HTMLSpanElement;

  private readonly meterLightVal = document.getElementById('meter-light-val') as HTMLSpanElement;
  private readonly meterLightFill = document.getElementById('meter-light-fill') as HTMLDivElement;
  private readonly meterLightDesc = document.getElementById('meter-light-desc') as HTMLDivElement;
  private readonly meterRedshiftVal = document.getElementById('meter-redshift-val') as HTMLSpanElement;
  private readonly meterRedshiftDesc = document.getElementById('meter-redshift-desc') as HTMLDivElement;
  private readonly redshiftWavePath = document.getElementById('redshift-wave-path') as unknown as SVGPathElement;

  private readonly cardAge = document.getElementById('card-age') as HTMLDivElement;
  private readonly cardExpansion = document.getElementById('card-expansion') as HTMLDivElement;
  private readonly btnAgeInfinite = document.getElementById('btn-age-infinite') as HTMLButtonElement;
  private readonly btnAgeFinite = document.getElementById('btn-age-finite') as HTMLButtonElement;
  private readonly captionAge = document.getElementById('caption-age') as HTMLDivElement;
  private readonly btnExpStatic = document.getElementById('btn-exp-static') as HTMLButtonElement;
  private readonly btnExpExpanding = document.getElementById('btn-exp-expanding') as HTMLButtonElement;
  private readonly captionExpansion = document.getElementById('caption-expansion') as HTMLDivElement;

  private readonly sightlineToast = document.getElementById('sightline-toast') as HTMLDivElement;
  private readonly solvedBanner = document.getElementById('solved-banner') as HTMLDivElement;

  private readonly tourSpotlight = document.getElementById('tour-spotlight') as HTMLDivElement;
  private readonly tourCoach = document.getElementById('tour-coach') as HTMLDivElement;
  private readonly tourStepTag = document.getElementById('tour-step-tag') as HTMLDivElement;
  private readonly tourTitle = document.getElementById('tour-title') as HTMLHeadingElement;
  private readonly tourBody = document.getElementById('tour-body') as HTMLParagraphElement;
  private readonly btnTourSkip = document.getElementById('btn-tour-skip') as HTMLButtonElement;
  private readonly btnTourNext = document.getElementById('btn-tour-next') as HTMLButtonElement;

  private readonly explanationModal = document.getElementById('explanation-modal') as HTMLDivElement;
  private readonly explanationCard = document.getElementById('explanation-card') as HTMLDivElement;
  private readonly expEyebrow = document.getElementById('exp-eyebrow') as HTMLDivElement;
  private readonly expTitle = document.getElementById('exp-title') as HTMLHeadingElement;
  private readonly expBody = document.getElementById('exp-body') as HTMLParagraphElement;
  private readonly expVocabTerm = document.getElementById('exp-vocab-term') as HTMLDivElement;
  private readonly expVocabDef = document.getElementById('exp-vocab-def') as HTMLDivElement;
  private readonly btnExpClose = document.getElementById('btn-exp-close') as HTMLButtonElement;

  private readonly notesModal = document.getElementById('notes-modal') as HTMLDivElement;
  private readonly notesList = document.getElementById('notes-list') as HTMLDivElement;
  private readonly btnNotesTour = document.getElementById('btn-notes-tour') as HTMLButtonElement;
  private readonly btnNotesClose = document.getElementById('btn-notes-close') as HTMLButtonElement;

  private tourActive = false;
  private tourStepIndex = 0;
  private wavePhase = 0;
  private currentWaveFreq = 11.5;
  private targetWaveFreq = 11.5;
  private currentWaveColor = '#fff2b2';
  private sightlineTimeout: number | null = null;
  private solvedBannerTimeout: number | null = null;
  private resizeListener: () => void;

  constructor(bus: EventEmitter, callbacks: HudCallbacks) {
    this.bus = bus;
    this.callbacks = callbacks;

    this.bindEvents();
    this.resizeListener = () => {
      if (this.tourActive) {
        this.positionTourCoach();
      }
    };
    window.addEventListener('resize', this.resizeListener);
    this.updateWaveSvg(0);
  }

  public setSceneReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'Enter Observatory';
  }

  public showGameplayHud(): void {
    this.titleOverlay.classList.add('fade-out');
    window.setTimeout(() => {
      this.titleOverlay.classList.add('hidden');
    }, 420);
    this.uiLayer.classList.remove('hidden');
  }

  public isTourActive(): boolean {
    return this.tourActive;
  }

  public getTourStepIndex(): number {
    return this.tourStepIndex;
  }

  public updateCosmologyUI(
    age: UniverseAge,
    expansion: CosmicExpansion,
    discovered: Set<SkyStateId>
  ): void {
    const id = getSkyStateId(age, expansion);
    const info = SKY_STATES[id];

    // Badge
    this.skyBadgeName.textContent = info.badgeName;
    this.skyDot.style.background = info.badgeDotColor;
    this.skyDot.style.color = info.badgeDotColor;
    this.skyBadge.classList.toggle('solved', info.solved);

    // Discovery counter
    this.discoveryCount.textContent = `${discovered.size} / 4 Skies`;

    // Light-travel & redshift meter
    this.meterLightVal.textContent = info.lightLabel;
    this.meterLightFill.style.width = `${info.lightPercent}%`;
    this.meterLightFill.style.background = info.lightFillGradient;
    this.meterLightDesc.textContent = info.lightDesc;

    this.meterRedshiftVal.textContent = info.redshiftLabel;
    this.meterRedshiftDesc.textContent = info.redshiftDesc;
    this.targetWaveFreq = info.waveFrequency;
    this.currentWaveColor = info.waveColor;

    // Tactile toggle states
    this.btnAgeInfinite.classList.toggle('active', age === 'infinite');
    this.btnAgeFinite.classList.toggle('active', age === 'finite');
    this.btnAgeFinite.classList.toggle('cosmic-on', age === 'finite');
    this.captionAge.textContent = info.ageCaption;

    this.btnExpStatic.classList.toggle('active', expansion === 'static');
    this.btnExpExpanding.classList.toggle('active', expansion === 'expanding');
    this.btnExpExpanding.classList.toggle('cosmic-on', expansion === 'expanding');
    this.captionExpansion.textContent = info.expansionCaption;
  }

  public updateMuteUI(muted: boolean): void {
    this.muteIcon.textContent = muted ? '✕' : '♪';
    this.muteLabel.textContent = muted ? 'Muted' : 'Sound On';
  }

  public updateWaveSvg(dt: number): void {
    this.wavePhase += dt * 3.8;
    const smooth = Math.min(1, dt * 6);
    this.currentWaveFreq += (this.targetWaveFreq - this.currentWaveFreq) * smooth;

    const width = 240;
    const midY = 11;
    const amp = 7.2;
    let d = '';
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * width;
      const t = (i / steps) * Math.PI * 2 * this.currentWaveFreq - this.wavePhase;
      const y = midY + Math.sin(t) * amp;
      d += i === 0 ? `M ${x.toFixed(1)} ${y.toFixed(1)}` : ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    this.redshiftWavePath.setAttribute('d', d);
    this.redshiftWavePath.setAttribute('stroke', this.currentWaveColor);
  }

  public showSightlineToast(message: string, x: number, y: number): void {
    if (this.tourActive) return;
    this.sightlineToast.textContent = message;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const meterRect = document.getElementById('meter-panel')?.getBoundingClientRect();
    const dockRect = document.getElementById('controls-dock')?.getBoundingClientRect();
    const maxRightX =
      meterRect && meterRect.left > 240 ? meterRect.left - 165 : vw - 155;
    const clampedX = Math.max(155, Math.min(maxRightX, x));
    const maxBottomY = dockRect ? dockRect.top - 26 : vh - 180;
    const clampedY = Math.max(105, Math.min(maxBottomY, y));
    this.sightlineToast.style.left = `${clampedX}px`;
    this.sightlineToast.style.top = `${clampedY}px`;
    this.sightlineToast.classList.add('visible');

    if (this.sightlineTimeout !== null) {
      window.clearTimeout(this.sightlineTimeout);
    }
    this.sightlineTimeout = window.setTimeout(() => {
      this.sightlineToast.classList.remove('visible');
    }, 3000);
  }

  public showSolvedBanner(): void {
    this.solvedBanner.classList.add('visible');
    if (this.solvedBannerTimeout !== null) {
      window.clearTimeout(this.solvedBannerTimeout);
    }
    this.solvedBannerTimeout = window.setTimeout(() => {
      this.solvedBanner.classList.remove('visible');
    }, 4200);
  }

  public showExplanationModal(stateId: SkyStateId): void {
    const info = SKY_STATES[stateId];
    this.expEyebrow.textContent = info.modalEyebrow;
    this.expTitle.textContent = info.modalTitle;
    this.expBody.textContent = info.modalBody;
    this.expVocabTerm.textContent = info.vocabTerm;
    this.expVocabDef.textContent = info.vocabDef;
    this.explanationCard.classList.toggle('solved-card', info.solved);
    this.btnExpClose.textContent = info.solved ? 'Marvel at the Night Sky' : 'Keep Exploring';
    this.explanationModal.classList.remove('hidden');
  }

  public closeModals(): void {
    this.explanationModal.classList.add('hidden');
    this.notesModal.classList.add('hidden');
  }

  public openNotesModal(discovered: Set<SkyStateId>): void {
    this.notesList.innerHTML = '';
    for (const id of SKY_STATE_ORDER) {
      const info = SKY_STATES[id];
      const unlocked = discovered.has(id);
      const item = document.createElement('div');
      item.className = `note-item${unlocked ? '' : ' locked'}`;

      const head = document.createElement('div');
      head.className = 'note-item-head';

      const title = document.createElement('span');
      title.className = 'note-item-title';
      title.textContent = unlocked ? info.badgeName : 'Undiscovered Sky';

      const tag = document.createElement('span');
      tag.className = 'note-item-tag';
      tag.textContent = `${info.age === 'infinite' ? 'Infinite' : '13.8 Gyr'} · ${
        info.expansion === 'static' ? 'Static' : 'Expanding'
      }`;

      head.appendChild(title);
      head.appendChild(tag);

      const desc = document.createElement('div');
      desc.className = 'note-item-desc';
      desc.textContent = unlocked
        ? `${info.vocabTerm}: ${info.vocabDef}`
        : 'Toggle Universe Age and Cosmic Expansion to discover this universe!';

      item.appendChild(head);
      item.appendChild(desc);
      this.notesList.appendChild(item);
    }
    this.notesModal.classList.remove('hidden');
  }

  // ==================== INTERACTIVE STEP-BY-STEP TUTORIAL TOUR ====================

  public startTour(): void {
    this.closeModals();
    this.sightlineToast.classList.remove('visible');
    if (this.sightlineTimeout !== null) {
      window.clearTimeout(this.sightlineTimeout);
      this.sightlineTimeout = null;
    }
    this.tourActive = true;
    this.tourStepIndex = 0;
    this.renderTourStep();
  }

  public notifyTourEvent(eventName: 'age-changed' | 'expansion-changed'): void {
    if (!this.tourActive) return;
    const step = TOUR_STEPS[this.tourStepIndex];
    if (!step) return;
    if (step.advanceOnEvent === eventName) {
      this.nextTourStep();
    } else if (step.id === 'welcome') {
      // If user toggles a control immediately on Step 1, jump past that control's step
      this.tourStepIndex = eventName === 'age-changed' ? 2 : 1;
      this.renderTourStep();
    }
  }

  public nextTourStep(): void {
    if (!this.tourActive) return;
    this.callbacks.onTourStepSound();
    this.tourStepIndex += 1;
    if (this.tourStepIndex >= TOUR_STEPS.length) {
      this.endTour();
    } else {
      this.renderTourStep();
    }
  }

  public endTour(): void {
    this.tourActive = false;
    this.tourSpotlight.classList.add('hidden');
    this.tourCoach.classList.add('hidden');
    this.cardAge.classList.remove('tour-highlight');
    this.cardExpansion.classList.remove('tour-highlight');
    this.callbacks.onTourComplete();
  }

  private renderTourStep(): void {
    const step = TOUR_STEPS[this.tourStepIndex];
    if (!step) {
      this.endTour();
      return;
    }

    this.tourStepTag.textContent = `Step ${this.tourStepIndex + 1} of ${TOUR_STEPS.length}`;
    this.tourTitle.textContent = step.title;
    this.tourBody.textContent = step.body;
    this.btnTourNext.textContent = step.nextLabel;

    this.cardAge.classList.toggle('tour-highlight', step.targetSelector === '#card-age');
    this.cardExpansion.classList.toggle('tour-highlight', step.targetSelector === '#card-expansion');

    this.tourSpotlight.classList.remove('hidden');
    this.tourCoach.classList.remove('hidden');
    this.positionTourCoach();
  }

  private positionTourCoach(): void {
    const step = TOUR_STEPS[this.tourStepIndex];
    if (!step) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const coachW = Math.min(390, vw * 0.9);
    const coachH = this.tourCoach.offsetHeight || 190;

    let spotRect: { left: number; top: number; width: number; height: number };

    if (step.targetSelector) {
      const el = document.querySelector(step.targetSelector);
      if (el) {
        const r = el.getBoundingClientRect();
        const pad = 6;
        spotRect = {
          left: Math.max(4, r.left - pad),
          top: Math.max(4, r.top - pad),
          width: r.width + pad * 2,
          height: r.height + pad * 2,
        };
      } else {
        spotRect = { left: vw * 0.15, top: vh * 0.14, width: vw * 0.7, height: vh * 0.36 };
      }
    } else {
      // Spotlight the open upper sky-dome area without colliding with top-hud or meter-panel
      const meterEl = document.getElementById('meter-panel');
      const dockEl = document.getElementById('controls-dock');
      const meterRect = meterEl?.getBoundingClientRect();
      const dockRect = dockEl?.getBoundingClientRect();

      const isWide = vw >= 720;
      const topY = Math.max(76, vh * 0.13);
      const maxBottom = dockRect ? dockRect.top - coachH - 28 : vh * 0.50;
      const availH = Math.max(110, Math.min(220, maxBottom - topY));

      if (isWide && meterRect && meterRect.left > 320) {
        const leftX = Math.max(24, vw * 0.08);
        const rightX = meterRect.left - 24;
        spotRect = {
          left: leftX,
          top: topY,
          width: Math.max(240, rightX - leftX),
          height: availH,
        };
      } else {
        const belowMeterTop = meterRect ? Math.min(vh * 0.42, meterRect.bottom + 14) : topY;
        spotRect = {
          left: Math.max(16, vw * 0.08),
          top: belowMeterTop,
          width: vw * 0.84,
          height: Math.max(90, Math.min(150, (dockRect ? dockRect.top - belowMeterTop - coachH - 20 : 120))),
        };
      }
    }

    this.tourSpotlight.style.left = `${spotRect.left}px`;
    this.tourSpotlight.style.top = `${spotRect.top}px`;
    this.tourSpotlight.style.width = `${spotRect.width}px`;
    this.tourSpotlight.style.height = `${spotRect.height}px`;

    // Position coach card cleanly without overlapping the spotlighted element or bottom dock
    const dockRect = document.getElementById('controls-dock')?.getBoundingClientRect();
    const margin = 14;
    let coachLeft = spotRect.left + spotRect.width * 0.5 - coachW * 0.5;
    coachLeft = Math.max(12, Math.min(vw - coachW - 12, coachLeft));

    let coachTop: number;
    if (step.targetSelector === '#card-age' || step.targetSelector === '#card-expansion') {
      // Place cleanly above the spotlighted bottom toggle card
      coachTop = Math.max(66, spotRect.top - coachH - margin);
    } else if (step.targetSelector === '#meter-panel') {
      // Place to the left of meter panel on wide screens, or below it on narrow screens
      if (spotRect.left > coachW + 24) {
        coachLeft = spotRect.left - coachW - margin;
        coachTop = Math.max(72, Math.min(vh - coachH - 16, spotRect.top));
      } else {
        coachTop = Math.min(vh - coachH - 16, spotRect.top + spotRect.height + margin);
      }
    } else {
      // Step 1 (sky dome): place below spotlight, clamped above bottom controls dock
      const maxCoachTop = dockRect ? dockRect.top - coachH - 14 : vh - coachH - 16;
      coachTop = Math.max(66, Math.min(maxCoachTop, spotRect.top + spotRect.height + margin));
    }

    this.tourCoach.style.left = `${coachLeft}px`;
    this.tourCoach.style.top = `${coachTop}px`;
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      if (this.btnStart.disabled) return;
      this.callbacks.onStartExperience();
    });

    // Also allow tapping anywhere on the title overlay card background to start once ready
    this.titleOverlay.addEventListener('click', (e) => {
      if (e.target === this.titleOverlay && !this.btnStart.disabled) {
        this.callbacks.onStartExperience();
      }
    });

    this.btnAgeInfinite.addEventListener('click', () => this.callbacks.onSetAge('infinite'));
    this.btnAgeFinite.addEventListener('click', () => this.callbacks.onSetAge('finite'));
    this.btnExpStatic.addEventListener('click', () => this.callbacks.onSetExpansion('static'));
    this.btnExpExpanding.addEventListener('click', () => this.callbacks.onSetExpansion('expanding'));

    this.btnTour.addEventListener('click', () => {
      this.callbacks.onTourStepSound();
      this.startTour();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.updateMuteUI(muted);
    });

    this.btnDiscoveries.addEventListener('click', () => {
      this.callbacks.onTourStepSound();
      this.bus.emit('open-notes');
    });

    this.btnTourNext.addEventListener('click', () => this.nextTourStep());
    this.btnTourSkip.addEventListener('click', () => {
      this.callbacks.onTourStepSound();
      this.endTour();
    });

    this.btnExpClose.addEventListener('click', () => {
      this.callbacks.onTourStepSound();
      this.closeModals();
    });

    this.btnNotesClose.addEventListener('click', () => {
      this.callbacks.onTourStepSound();
      this.closeModals();
    });

    this.btnNotesTour.addEventListener('click', () => {
      this.callbacks.onTourStepSound();
      this.startTour();
    });

    // Close modals by clicking backdrop
    this.explanationModal.addEventListener('click', (e) => {
      if (e.target === this.explanationModal) this.closeModals();
    });
    this.notesModal.addEventListener('click', (e) => {
      if (e.target === this.notesModal) this.closeModals();
    });
  }

  public dispose(): void {
    window.removeEventListener('resize', this.resizeListener);
  }
}
