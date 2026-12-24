import {
  BREAKTHROUGHS,
  CONCEPT_EXPLANATIONS,
  GLOSSARY_TERMS,
  TUTORIAL_STEPS,
} from './education';
import { ConceptId, SimState } from './types';

export interface UICallbacks {
  onStart: () => void;
  onFreqChange: (val: number) => void;
  onDMChange: (val: number) => void;
  onStandoffChange: (val: number) => void;
  onPowerDump: () => void;
  onToggleMute: () => boolean;
  onTutorialNext: () => void;
  onTutorialSkip: () => void;
  onTutorialReplay: () => void;
  onConceptDismiss: () => void;
  onLogToggle: (open: boolean) => void;
  onRestart: () => void;
  onContinueEndless: () => void;
  onUiClick: () => void;
}

export class ScopeUI {
  private cb: UICallbacks;
  private isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  private logOpen = false;
  private activeLogTab: 'breakthroughs' | 'glossary' = 'breakthroughs';
  private bannerTimeout: number | null = null;
  private endMode: 'gameover' | 'victory' = 'gameover';

  // Cached DOM elements
  private topHud = document.getElementById('top-hud')!;
  private controlDeck = document.getElementById('control-deck')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private titleSavedMeta = document.getElementById('title-saved-meta')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;

  private hudBreakthroughs = document.getElementById('hud-breakthroughs')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudIntegrity = document.getElementById('hud-integrity')!;
  private btnLog = document.getElementById('btn-log') as HTMLButtonElement;
  private logBadge = document.getElementById('log-badge')!;
  private btnTutorial = document.getElementById('btn-tutorial') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private muteLabel = document.getElementById('mute-label')!;
  private statusBanner = document.getElementById('status-banner')!;

  private decodeSignalName = document.getElementById('decode-signal-name')!;
  private lockStatusPill = document.getElementById('lock-status-pill')!;
  private decodeFill = document.getElementById('decode-fill')!;
  private btnPowerDump = document.getElementById('btn-power-dump') as HTMLButtonElement;
  private dumpKeyHint = document.getElementById('dump-key-hint')!;

  private cardFreq = document.getElementById('card-freq')!;
  private cardDM = document.getElementById('card-dm')!;
  private cardStandoff = document.getElementById('card-standoff')!;

  private sliderFreq = document.getElementById('slider-freq') as HTMLInputElement;
  private sliderDM = document.getElementById('slider-dm') as HTMLInputElement;
  private sliderStandoff = document.getElementById('slider-standoff') as HTMLInputElement;

  private valFreq = document.getElementById('val-freq')!;
  private valDM = document.getElementById('val-dm')!;
  private valStandoff = document.getElementById('val-standoff')!;
  private hintGauss = document.getElementById('hint-gauss')!;
  private hintZone = document.getElementById('hint-zone')!;

  // Tutorial modal
  private tutorialModal = document.getElementById('tutorial-modal')!;
  private tutKicker = document.getElementById('tut-kicker')!;
  private tutDots = document.getElementById('tut-dots')!;
  private tutTitle = document.getElementById('tut-title')!;
  private tutBody = document.getElementById('tut-body')!;
  private tutCallout = document.getElementById('tut-callout')!;
  private btnTutSkip = document.getElementById('btn-tut-skip') as HTMLButtonElement;
  private btnTutNext = document.getElementById('btn-tut-next') as HTMLButtonElement;

  // Concept popup modal
  private conceptModal = document.getElementById('concept-modal')!;
  private conceptCard = document.getElementById('concept-card')!;
  private conceptKicker = document.getElementById('concept-kicker')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptBody = document.getElementById('concept-body')!;
  private conceptCallout = document.getElementById('concept-callout')!;
  private btnConceptOk = document.getElementById('btn-concept-ok') as HTMLButtonElement;

  // Research log modal
  private logModal = document.getElementById('log-modal')!;
  private btnLogClose = document.getElementById('btn-log-close') as HTMLButtonElement;
  private tabBreakthroughs = document.getElementById('tab-breakthroughs') as HTMLButtonElement;
  private tabGlossary = document.getElementById('tab-glossary') as HTMLButtonElement;
  private logContent = document.getElementById('log-content')!;

  // End modal
  private endModal = document.getElementById('end-modal')!;
  private endCard = document.getElementById('end-card')!;
  private endKicker = document.getElementById('end-kicker')!;
  private endTitle = document.getElementById('end-title')!;
  private endBody = document.getElementById('end-body')!;
  private endStats = document.getElementById('end-stats')!;
  private btnEndLog = document.getElementById('btn-end-log') as HTMLButtonElement;
  private btnEndRestart = document.getElementById('btn-end-restart') as HTMLButtonElement;

  constructor(callbacks: UICallbacks) {
    this.cb = callbacks;
    this.dumpKeyHint.textContent = this.isTouch ? 'TAP' : 'SPACE';
    this.bindEvents();
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.cb.onUiClick();
      this.cb.onStart();
    });

    this.sliderFreq.addEventListener('input', () => {
      this.cb.onFreqChange(Number(this.sliderFreq.value));
    });

    this.sliderDM.addEventListener('input', () => {
      this.cb.onDMChange(Number(this.sliderDM.value));
    });

    this.sliderStandoff.addEventListener('input', () => {
      this.cb.onStandoffChange(Number(this.sliderStandoff.value));
    });

    this.btnPowerDump.addEventListener('click', () => {
      this.cb.onPowerDump();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.updateMuteLabel(muted);
    });

    this.btnTutorial.addEventListener('click', () => {
      this.cb.onUiClick();
      this.cb.onTutorialReplay();
    });

    this.btnTutNext.addEventListener('click', () => {
      this.cb.onUiClick();
      this.cb.onTutorialNext();
    });

    this.btnTutSkip.addEventListener('click', () => {
      this.cb.onUiClick();
      this.cb.onTutorialSkip();
    });

    this.btnConceptOk.addEventListener('click', () => {
      this.cb.onUiClick();
      this.cb.onConceptDismiss();
    });

    this.btnLog.addEventListener('click', () => {
      this.cb.onUiClick();
      this.openLog('breakthroughs');
    });

    this.btnLogClose.addEventListener('click', () => {
      this.cb.onUiClick();
      this.closeLog();
    });

    this.tabBreakthroughs.addEventListener('click', () => {
      this.cb.onUiClick();
      this.activeLogTab = 'breakthroughs';
      this.tabBreakthroughs.classList.add('active');
      this.tabGlossary.classList.remove('active');
      if (this.lastState) this.renderLogContent(this.lastState);
    });

    this.tabGlossary.addEventListener('click', () => {
      this.cb.onUiClick();
      this.activeLogTab = 'glossary';
      this.tabGlossary.classList.add('active');
      this.tabBreakthroughs.classList.remove('active');
      if (this.lastState) this.renderLogContent(this.lastState);
    });

    this.btnEndLog.addEventListener('click', () => {
      this.cb.onUiClick();
      this.endModal.classList.remove('open');
      this.openLog('breakthroughs');
    });

    this.btnEndRestart.addEventListener('click', () => {
      this.cb.onUiClick();
      this.endModal.classList.remove('open');
      if (this.endMode === 'victory') {
        this.cb.onContinueEndless();
      } else {
        this.cb.onRestart();
      }
    });
  }

  private lastState: SimState | null = null;

  updateMuteLabel(muted: boolean): void {
    this.muteLabel.textContent = muted ? 'Muted' : 'SFX On';
  }

  getLayoutInsets(): { top: number; bottom: number } {
    const topRect = this.topHud.getBoundingClientRect();
    const deckRect = this.controlDeck.getBoundingClientRect();
    const top = Math.max(52, Math.ceil(topRect.bottom));
    const bottom = Math.max(130, Math.ceil(window.innerHeight - deckRect.top));
    return { top, bottom };
  }

  showBanner(text: string, danger = false): void {
    if (this.lastState?.tutorialActive && !danger) return;
    this.statusBanner.textContent = text;
    this.statusBanner.classList.toggle('danger', danger);
    this.statusBanner.classList.add('visible');

    if (this.bannerTimeout !== null) {
      window.clearTimeout(this.bannerTimeout);
    }
    this.bannerTimeout = window.setTimeout(() => {
      this.statusBanner.classList.remove('visible');
    }, danger ? 4500 : 3000);
  }

  showConceptPopup(id: ConceptId): void {
    const data = CONCEPT_EXPLANATIONS[id];
    this.conceptKicker.textContent = data.kicker;
    this.conceptTitle.textContent = data.title;
    this.conceptBody.innerHTML = data.body;
    this.conceptCallout.innerHTML = data.callout;

    this.conceptCard.classList.remove('violet-border', 'magenta-border');
    if (data.theme === 'violet') this.conceptCard.classList.add('violet-border');
    if (data.theme === 'magenta') this.conceptCard.classList.add('magenta-border');

    this.conceptModal.classList.add('open');
  }

  hideConceptPopup(): void {
    this.conceptModal.classList.remove('open');
  }

  openLog(tab: 'breakthroughs' | 'glossary' = 'breakthroughs'): void {
    this.logOpen = true;
    this.activeLogTab = tab;
    this.tabBreakthroughs.classList.toggle('active', tab === 'breakthroughs');
    this.tabGlossary.classList.toggle('active', tab === 'glossary');
    this.logModal.classList.add('open');
    this.cb.onLogToggle(true);
    if (this.lastState) this.renderLogContent(this.lastState);
  }

  closeLog(): void {
    if (!this.logOpen) return;
    this.logOpen = false;
    this.logModal.classList.remove('open');
    this.cb.onLogToggle(false);
  }

  isLogOpen(): boolean {
    return this.logOpen;
  }

  showEndModal(mode: 'gameover' | 'victory', state: SimState): void {
    this.endMode = mode;
    this.endCard.classList.remove('magenta-border', 'violet-border');

    if (mode === 'victory') {
      this.endCard.classList.add('violet-border');
      this.endKicker.textContent = 'MISSION ACCOMPLISHED // CHIEF ASTROPHYSICIST';
      this.endTitle.textContent = 'All 6 Magnetar Breakthroughs Decoded!';
      this.endBody.textContent =
        'Outstanding work! You mapped 10¹⁵ Gauss magnetic fields, measured intergalactic plasma with FRB dispersion sweeps, and weathered millimeter starquakes. You can keep monitoring deep-space FRBs or review your archive anytime.';
      this.btnEndRestart.textContent = 'Continue Monitoring';
    } else {
      this.endCard.classList.add('magenta-border');
      this.endKicker.textContent = 'RECEIVER SHIELD DEPLETED';
      this.endTitle.textContent = 'Oscilloscope Overloaded';
      this.endBody.textContent =
        'Gamma-ray starquake flares overwhelmed your receiver shield. Your unlocked Research Log entries are safely saved—recalibrate and jump back in!';
      this.btnEndRestart.textContent = 'Restart Observation';
    }

    this.endStats.innerHTML = `<strong>Score:</strong> ${state.score} &nbsp;|&nbsp; <strong>Best:</strong> ${state.highScore} &nbsp;|&nbsp; <strong>Breakthroughs:</strong> ${state.unlockedBreakthroughIds.length} / ${BREAKTHROUGHS.length}`;
    this.endModal.classList.add('open');
  }

  private renderLogContent(state: SimState): void {
    this.logContent.innerHTML = '';

    if (this.activeLogTab === 'breakthroughs') {
      for (const bt of BREAKTHROUGHS) {
        const unlocked = state.unlockedBreakthroughIds.includes(bt.id);
        const item = document.createElement('div');
        item.className = `log-item${unlocked ? '' : ' locked'}`;
        item.innerHTML = unlocked
          ? `
            <div class="log-item-head">
              <span class="log-item-title">${bt.title}</span>
              <span class="log-item-tag">${bt.code}</span>
            </div>
            <p class="log-item-body">${bt.summary}</p>
            <p class="log-item-body" style="margin-top:6px; color:#9EEFFF;"><strong>Real-World Science:</strong> ${bt.realWorld}</p>
          `
          : `
            <div class="log-item-head">
              <span class="log-item-title">Locked Signal Data</span>
              <span class="log-item-tag">${bt.code}</span>
            </div>
            <p class="log-item-body">Decode incoming Fast Radio Bursts on the oscilloscope to unlock this astrophysics breakthrough.</p>
          `;
        this.logContent.appendChild(item);
      }
    } else {
      for (const g of GLOSSARY_TERMS) {
        const item = document.createElement('div');
        item.className = 'log-item';
        item.innerHTML = `
          <div class="log-item-head">
            <span class="log-item-title">${g.term}</span>
            <span class="log-item-tag">${g.shortTag}</span>
          </div>
          <p class="log-item-body">${g.definition}</p>
          <p class="log-item-body" style="margin-top:6px; color:#D8B4FE;"><strong>Think of it like:</strong> ${g.analogy}</p>
        `;
        this.logContent.appendChild(item);
      }
    }
  }

  sync(state: SimState): void {
    this.lastState = state;
    const isTitle = state.screen === 'title';

    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.topHud.classList.toggle('hidden-hud', isTitle);
    this.controlDeck.classList.toggle('hidden-hud', isTitle);

    if (isTitle) {
      if (state.unlockedBreakthroughIds.length > 0) {
        this.titleSavedMeta.textContent = `Saved Archive: ${state.unlockedBreakthroughIds.length}/${BREAKTHROUGHS.length} Breakthroughs • Best Score: ${state.highScore}`;
      } else {
        this.titleSavedMeta.textContent = 'Interactive K-12 Astrophysics Simulation';
      }
      return;
    }

    // Top HUD readouts
    this.hudBreakthroughs.textContent = `${state.unlockedBreakthroughIds.length} / ${BREAKTHROUGHS.length}`;
    this.hudScore.textContent = String(state.score);
    this.logBadge.classList.toggle('visible', state.hasUnreadLog);

    const pips = this.hudIntegrity.children;
    for (let i = 0; i < pips.length; i++) {
      pips[i].classList.toggle('lost', i >= state.lives);
    }

    // Decode progress & lock status
    const bt = BREAKTHROUGHS[state.currentStageIndex % BREAKTHROUGHS.length];
    this.decodeSignalName.textContent = `${bt.code} • ${Math.round(state.decodeProgress)}%`;
    this.decodeFill.style.width = `${state.decodeProgress.toFixed(1)}%`;

    this.lockStatusPill.classList.toggle('locked', state.isLocked);
    this.lockStatusPill.textContent = state.isLocked
      ? `LOCKED (${Math.round(state.lockQuality * 100)}%)`
      : state.driftActive
        ? 'TRACKING DRIFT'
        : 'ALIGN CURVES';

    // Power Dump urgency
    this.btnPowerDump.classList.toggle('urgent', state.starquakeActive);

    // Sync sliders if not actively focused by pointer drag
    if (document.activeElement !== this.sliderFreq) {
      this.sliderFreq.value = String(Math.round(state.playerFreq));
    }
    if (document.activeElement !== this.sliderDM) {
      this.sliderDM.value = String(Math.round(state.playerDM));
    }
    if (document.activeElement !== this.sliderStandoff) {
      this.sliderStandoff.value = String(Math.round(state.standoffKm));
    }

    this.valFreq.textContent = `${Math.round(state.playerFreq)} MHz`;
    this.valDM.textContent = `${Math.round(state.playerDM)} pc/cm³`;
    this.valStandoff.textContent = `${Math.round(state.standoffKm)} km`;

    this.cardFreq.classList.toggle('matched', state.freqMatch >= 0.78);
    this.cardDM.classList.toggle('matched', state.dmMatch >= 0.78);

    const gaussStr = state.localGauss.toExponential(1).replace('+', '');
    this.hintGauss.textContent = `Field: ${gaussStr} G`;
    this.hintZone.textContent = state.standoffZone;

    this.valStandoff.classList.remove('warn', 'danger');
    if (state.standoffZone === 'WARP RISK') this.valStandoff.classList.add('danger');
    else if (state.standoffZone === 'SAFE') this.valStandoff.classList.add('warn');

    // Tutorial modal state
    if (state.tutorialActive) {
      const step = TUTORIAL_STEPS[state.tutorialStep] ?? TUTORIAL_STEPS[0];
      this.tutKicker.textContent = step.kicker;
      this.tutTitle.textContent = step.title;
      this.tutBody.innerHTML = step.body;
      this.tutCallout.innerHTML = step.callout;
      this.btnTutNext.textContent =
        state.tutorialStep >= TUTORIAL_STEPS.length - 1 ? 'Start Decoding!' : 'Next Step';

      this.tutDots.innerHTML = TUTORIAL_STEPS.map(
        (_, idx) => `<span class="step-dot${idx === state.tutorialStep ? ' active' : ''}"></span>`
      ).join('');

      this.cardFreq.classList.toggle('highlight-ring', step.highlightTarget === 'sliders');
      this.cardDM.classList.toggle('highlight-ring', step.highlightTarget === 'sliders');
      this.tutorialModal.classList.add('open');
    } else {
      this.tutorialModal.classList.remove('open');
      this.cardFreq.classList.remove('highlight-ring');
      this.cardDM.classList.remove('highlight-ring');
    }
  }
}
