import { GLOSSARY, GRANT_TIERS, MODEL_LIST, TENURE_GOAL_K } from '../data/cosmologyData';
import type {
  CaseDossier,
  GrantAction,
  InstrumentSliderState,
  MultiverseModelId,
  TestabilityRating,
  ViewportRect,
  WizardTopic,
} from '../types';

export interface DeskUICallbacks {
  onStartGame: (skipTutorial: boolean) => void;
  onSliderInput: (id: InstrumentSliderState['id'], value: number) => void;
  onSelectModel: (model: MultiverseModelId) => void;
  onSelectTestability: (rating: TestabilityRating) => void;
  onTogglePeerReview: (itemId: string, checked: boolean) => void;
  onSelectGrantAction: (action: GrantAction) => void;
  onSubmitRuling: () => void;
  onScannerClick: (clientX: number, clientY: number) => void;
  onTutorialAdvance: () => void;
  onTutorialSkip: () => void;
  onToggleMute: () => void;
  onRestart: () => void;
  onUiClick: () => void;
}

export class DeskUI {
  private cb: DeskUICallbacks;
  private modalCallback: (() => void) | null = null;
  private sliderInputs = new Map<string, HTMLInputElement>();
  private sliderRows = new Map<string, HTMLElement>();
  private sliderStatuses = new Map<string, HTMLElement>();

  // Cached DOM refs
  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start-game') as HTMLButtonElement;
  private btnStartSkip = document.getElementById('btn-start-skip') as HTMLButtonElement;
  private hudBar = document.getElementById('hud-bar')!;
  private deskGrid = document.getElementById('desk-grid')!;
  private tutorialBanner = document.getElementById('tutorial-banner')!;
  private tutStepPill = document.getElementById('tut-step-pill')!;
  private tutMsg = document.getElementById('tut-msg')!;
  private btnTutNext = document.getElementById('btn-tut-next') as HTMLButtonElement;
  private btnTutSkip = document.getElementById('btn-tut-skip') as HTMLButtonElement;

  private hudTier = document.getElementById('hud-tier')!;
  private hudRigorVal = document.getElementById('hud-rigor-val')!;
  private hudRigorFill = document.getElementById('hud-rigor-fill')!;
  private hudFunding = document.getElementById('hud-funding')!;
  private hudCaseCount = document.getElementById('hud-case-count')!;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;

  private scannerPanel = document.getElementById('scanner-panel')!;
  private scannerSlot = document.getElementById('scanner-slot')!;
  private scannerModeLabel = document.getElementById('scanner-mode-label')!;
  private clarityPill = document.getElementById('clarity-pill')!;
  private scannerHint = document.getElementById('scanner-hint')!;
  private anomalyLog = document.getElementById('anomaly-log')!;

  private instrumentsPanel = document.getElementById('instruments-panel')!;
  private slidersContainer = document.getElementById('sliders-container')!;
  private driftStatusTag = document.getElementById('drift-status-tag')!;

  private caseCode = document.getElementById('case-code')!;
  private caseSource = document.getElementById('case-source')!;
  private caseTitle = document.getElementById('case-title')!;
  private caseSummary = document.getElementById('case-summary')!;
  private caseBullets = document.getElementById('case-bullets')!;

  private rulingPanel = document.getElementById('ruling-panel')!;
  private modelGrid = document.getElementById('model-grid')!;
  private scaleRow = document.getElementById('scale-row')!;
  private peerReviewBox = document.getElementById('peer-review-box')!;
  private peerReviewList = document.getElementById('peer-review-list')!;
  private grantEvalBox = document.getElementById('grant-eval-box')!;
  private submitHint = document.getElementById('submit-hint')!;
  private btnSubmitRuling = document.getElementById('btn-submit-ruling') as HTMLButtonElement;

  private infoModal = document.getElementById('info-modal')!;
  private modalBadge = document.getElementById('modal-badge')!;
  private modalTitle = document.getElementById('modal-title')!;
  private modalDeltas = document.getElementById('modal-deltas')!;
  private modalBody = document.getElementById('modal-body')!;
  private modalTakeaway = document.getElementById('modal-takeaway')!;
  private btnModalOk = document.getElementById('btn-modal-ok') as HTMLButtonElement;

  private glossaryModal = document.getElementById('glossary-modal')!;
  private glossaryList = document.getElementById('glossary-list')!;
  private btnGlossaryClose = document.getElementById('btn-glossary-close') as HTMLButtonElement;

  private endModal = document.getElementById('end-modal')!;
  private endBadge = document.getElementById('end-badge')!;
  private endTitle = document.getElementById('end-title')!;
  private endBody = document.getElementById('end-body')!;
  private endStats = document.getElementById('end-stats')!;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  private vocabTooltip = document.getElementById('vocab-tooltip')!;
  private ttTerm = document.getElementById('tt-term')!;
  private ttDef = document.getElementById('tt-def')!;
  private ttAnalogy = document.getElementById('tt-analogy')!;
  private ttClose = document.getElementById('tt-close') as HTMLButtonElement;

  constructor(callbacks: DeskUICallbacks) {
    this.cb = callbacks;
    this.buildModelCards();
    this.buildGlossaryModal();
    this.bindEvents();
  }

  public setSceneReady(tutorialDoneBefore: boolean): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = tutorialDoneBefore ? 'Start' : 'Start Tutorial';
    this.btnStartSkip.classList.remove('hidden');
    this.btnStartSkip.textContent = tutorialDoneBefore ? 'Replay Tutorial' : 'Skip Tutorial';
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.cb.onUiClick();
      this.cb.onStartGame(false);
    });

    this.btnStartSkip.addEventListener('click', () => {
      this.cb.onUiClick();
      const isReplay = this.btnStartSkip.textContent?.includes('Replay') ?? false;
      this.cb.onStartGame(!isReplay);
    });

    this.btnTutNext.addEventListener('click', () => {
      this.cb.onUiClick();
      this.cb.onTutorialAdvance();
    });

    this.btnTutSkip.addEventListener('click', () => {
      this.cb.onUiClick();
      this.cb.onTutorialSkip();
    });

    this.btnMute.addEventListener('click', () => {
      this.cb.onToggleMute();
    });

    this.btnGlossary.addEventListener('click', () => {
      this.cb.onUiClick();
      this.openGlossary();
    });

    this.btnGlossaryClose.addEventListener('click', () => {
      this.cb.onUiClick();
      this.glossaryModal.classList.add('hidden');
    });

    this.btnModalOk.addEventListener('click', () => {
      this.cb.onUiClick();
      this.infoModal.classList.add('hidden');
      const fn = this.modalCallback;
      this.modalCallback = null;
      fn?.();
    });

    this.btnRestart.addEventListener('click', () => {
      this.cb.onUiClick();
      this.endModal.classList.add('hidden');
      this.cb.onRestart();
    });

    this.btnSubmitRuling.addEventListener('click', () => {
      this.cb.onSubmitRuling();
    });

    // Scanner slot click forwarding to Phaser
    this.scannerSlot.addEventListener('pointerdown', (e) => {
      this.cb.onScannerClick(e.clientX, e.clientY);
    });

    // Testability scale buttons
    this.scaleRow.querySelectorAll<HTMLButtonElement>('.scale-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onUiClick();
        const rating = btn.dataset.rating as TestabilityRating;
        this.scaleRow.querySelectorAll('.scale-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        this.cb.onSelectTestability(rating);
      });
    });

    // Grant evaluation buttons
    this.grantEvalBox.querySelectorAll<HTMLButtonElement>('.grant-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onUiClick();
        const action = btn.dataset.grant as GrantAction;
        this.grantEvalBox.querySelectorAll('.grant-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        this.cb.onSelectGrantAction(action);
      });
    });

    // Delegated accessible vocabulary tooltip trigger (works for tap & hover)
    document.addEventListener('click', (e) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const chip = target.closest('.vocab-chip') as HTMLElement | null;
      if (chip && chip.dataset.term) {
        e.stopPropagation();
        this.cb.onUiClick();
        this.showVocabTooltip(chip.dataset.term, chip);
        return;
      }
      if (!target.closest('#vocab-tooltip')) {
        this.hideVocabTooltip();
      }
    });

    this.ttClose.addEventListener('click', () => this.hideVocabTooltip());
  }

  private buildModelCards(): void {
    this.modelGrid.innerHTML = '';
    for (const m of MODEL_LIST) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'model-card';
      btn.dataset.model = m.id;
      btn.innerHTML = `
        <img src="${m.badgeUrl}" alt="${m.shortName}">
        <div>
          <div class="model-card-name">${m.name}</div>
          <div class="model-card-tag">${m.tagline}</div>
        </div>
      `;
      btn.addEventListener('click', () => {
        this.cb.onUiClick();
        this.modelGrid.querySelectorAll('.model-card').forEach((c) => c.classList.remove('selected'));
        btn.classList.add('selected');
        this.cb.onSelectModel(m.id);
      });
      this.modelGrid.appendChild(btn);
    }
  }

  private buildGlossaryModal(): void {
    this.glossaryList.innerHTML = '';
    for (const entry of Object.values(GLOSSARY)) {
      const div = document.createElement('div');
      div.className = 'glossary-entry';
      div.innerHTML = `
        <h4>${entry.term}</h4>
        <p>${entry.shortDef}</p>
        <div class="glossary-analogy">Everyday analogy: ${entry.analogy}</div>
      `;
      this.glossaryList.appendChild(div);
    }
  }

  public showPlayingUI(): void {
    this.titleOverlay.classList.add('hidden');
    this.endModal.classList.add('hidden');
    this.hudBar.classList.remove('hidden');
    this.deskGrid.classList.remove('hidden');
  }

  public getScannerViewportRect(): ViewportRect | null {
    if (this.deskGrid.classList.contains('hidden')) return null;
    const r = this.scannerSlot.getBoundingClientRect();
    if (r.width < 20 || r.height < 20) return null;
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  }

  public updateHud(opts: {
    rigor: number;
    fundingK: number;
    tier: 1 | 2 | 3;
    caseIndex: number;
    totalCases: number;
  }): void {
    const tierInfo = GRANT_TIERS.find((t) => t.tier === opts.tier) ?? GRANT_TIERS[0];
    this.hudTier.textContent = `${tierInfo.badge} · ${tierInfo.name}`;
    const rigorClamped = Math.max(0, Math.min(100, Math.round(opts.rigor)));
    this.hudRigorVal.textContent = `${rigorClamped}%`;
    this.hudRigorFill.style.width = `${rigorClamped}%`;
    this.hudRigorFill.classList.toggle('low', rigorClamped < 35);
    this.hudFunding.textContent = `$${opts.fundingK}k / $${TENURE_GOAL_K}k`;
    this.hudCaseCount.textContent = `${Math.min(opts.caseIndex + 1, opts.totalCases)} / ${opts.totalCases}`;
  }

  public setMuteLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
  }

  public renderSliders(sliders: InstrumentSliderState[], currentTier: 1 | 2 | 3): void {
    this.slidersContainer.innerHTML = '';
    this.sliderInputs.clear();
    this.sliderRows.clear();
    this.sliderStatuses.clear();

    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    this.driftStatusTag.textContent = isCoarse
      ? 'Drag or tap −/+ to hold green'
      : 'Drag or Q/A, W/S, E/D';

    for (const s of sliders) {
      if (s.unlockedAtTier > currentTier) continue;
      const row = document.createElement('div');
      row.className = 'slider-row in-zone';
      const leftPct = s.targetMin;
      const widthPct = s.targetMax - s.targetMin;

      row.innerHTML = `
        <div class="slider-head">
          <span>
            <button type="button" class="vocab-chip" data-term="${s.tooltipTerm}">${s.name}</button>
          </span>
          <span class="slider-status">LOCKED</span>
        </div>
        <div class="slider-controls">
          <button type="button" class="nudge-btn" data-dir="-1" aria-label="Decrease ${s.name}">−</button>
          <div class="slider-track-wrap">
            <div class="slider-green-zone" style="left:${leftPct}%; width:${widthPct}%;"></div>
            <input type="range" class="inst-slider" min="0" max="100" step="0.5" value="${s.value}" aria-label="${s.name}">
          </div>
          <button type="button" class="nudge-btn" data-dir="1" aria-label="Increase ${s.name}">+</button>
        </div>
      `;

      const input = row.querySelector('input') as HTMLInputElement;
      const status = row.querySelector('.slider-status') as HTMLElement;

      input.addEventListener('input', () => {
        this.cb.onSliderInput(s.id, Number(input.value));
      });

      row.querySelectorAll<HTMLButtonElement>('.nudge-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const dir = Number(btn.dataset.dir);
          const next = Math.max(0, Math.min(100, Number(input.value) + dir * 8));
          input.value = String(next);
          this.cb.onSliderInput(s.id, next);
        });
      });

      this.slidersContainer.appendChild(row);
      this.sliderInputs.set(s.id, input);
      this.sliderRows.set(s.id, row);
      this.sliderStatuses.set(s.id, status);
    }
  }

  public syncSliders(sliders: InstrumentSliderState[], clarityPct: number): void {
    for (const s of sliders) {
      const input = this.sliderInputs.get(s.id);
      const row = this.sliderRows.get(s.id);
      const status = this.sliderStatuses.get(s.id);
      if (!input || !row || !status) continue;
      input.value = String(Math.round(s.value * 2) / 2);
      row.classList.toggle('in-zone', s.inZone);
      row.classList.toggle('drifting', !s.inZone);
      status.textContent = s.inZone
        ? `OPTIMAL (${Math.round(s.value)})`
        : s.value < s.targetMin
          ? `DRIFT LOW (${Math.round(s.value)})`
          : `DRIFT HIGH (${Math.round(s.value)})`;
    }

    const rounded = Math.round(clarityPct);
    this.clarityPill.textContent = `CLARITY ${rounded}%`;
    this.clarityPill.classList.toggle('warn', rounded < 60);
  }

  public renderCase(dossier: CaseDossier, tier: 1 | 2 | 3): void {
    this.caseCode.textContent = dossier.caseNumber;
    this.caseSource.textContent = dossier.sourceLab;
    this.caseTitle.textContent = dossier.title;
    this.caseSummary.innerHTML = this.formatVocabMarkup(dossier.summaryMarkup);
    this.caseBullets.innerHTML = dossier.evidenceBullets
      .map((b) => `<li>${this.formatVocabMarkup(b)}</li>`)
      .join('');

    const modeLabels: Record<CaseDossier['visualizerMode'], string> = {
      cmb_map: 'LIVE CMB SKY-MAP SCANNER',
      horizon_cone: 'COSMIC HORIZON LIGHT-CONE',
      quantum_branch: 'QUANTUM DECOHERENCE INTERFEROMETER',
      landscape_manifold: 'THEORETICAL LANDSCAPE MANIFOLD',
    };
    this.scannerModeLabel.textContent = modeLabels[dossier.visualizerMode];
    this.scannerHint.textContent =
      dossier.visualizerMode === 'cmb_map'
        ? 'Balance sliders in green zone, then tap the circular CMB bruise ring!'
        : 'Balance sliders for clarity, then tap the glowing anomaly marker to inspect.';
    this.anomalyLog.classList.add('hidden');
    this.anomalyLog.textContent = '';

    // Reset selections
    this.modelGrid.querySelectorAll('.model-card').forEach((c) => c.classList.remove('selected'));
    this.scaleRow.querySelectorAll('.scale-btn').forEach((b) => b.classList.remove('selected'));
    this.grantEvalBox.querySelectorAll('.grant-btn').forEach((b) => b.classList.remove('selected'));

    // Tier 2+: Peer Review Checklist
    if (tier >= 2 && dossier.peerReviewChecklist && dossier.peerReviewChecklist.length > 0) {
      this.peerReviewBox.classList.remove('hidden');
      this.peerReviewList.innerHTML = '';
      for (const item of dossier.peerReviewChecklist) {
        const label = document.createElement('label');
        label.className = 'pr-item';
        label.innerHTML = `
          <input type="checkbox" data-pr="${item.id}">
          <span><strong>${item.label}</strong> — <span style="color:var(--text-dim); font-size:12px;">${item.detail}</span></span>
        `;
        const cb = label.querySelector('input') as HTMLInputElement;
        cb.addEventListener('change', () => {
          this.cb.onUiClick();
          this.cb.onTogglePeerReview(item.id, cb.checked);
        });
        this.peerReviewList.appendChild(label);
      }
    } else {
      this.peerReviewBox.classList.add('hidden');
    }

    // Tier 3+: Grant Evaluation
    if (tier >= 3 && dossier.correctGrantAction) {
      this.grantEvalBox.classList.remove('hidden');
    } else {
      this.grantEvalBox.classList.add('hidden');
    }

    this.setSubmitEnabled(false, 'Select a model and testability rating to stamp your ruling.');
  }

  public showAnomalyTagged(label: string, clueText: string): void {
    this.anomalyLog.classList.remove('hidden');
    this.anomalyLog.innerHTML = `<strong>TAGGED: ${label}</strong> — ${clueText}`;
  }

  public setSubmitEnabled(enabled: boolean, hint: string): void {
    this.btnSubmitRuling.disabled = !enabled;
    this.submitHint.textContent = hint;
  }

  public updateTutorial(active: boolean, step: number): void {
    this.scannerPanel.classList.remove('spotlight-pulse');
    this.instrumentsPanel.classList.remove('spotlight-pulse');
    this.rulingPanel.classList.remove('spotlight-pulse');

    if (!active) {
      this.tutorialBanner.classList.add('hidden');
      return;
    }

    this.tutorialBanner.classList.remove('hidden');
    this.tutStepPill.textContent = `TUTORIAL ${step}/4`;

    if (step === 1) {
      this.tutMsg.textContent =
        'Welcome, Referee! Read the dossier (tap dotted blue terms anytime for plain-language definitions), then click "Next".';
      this.btnTutNext.classList.remove('hidden');
      this.btnTutNext.textContent = 'Next';
    } else if (step === 2) {
      this.tutMsg.textContent =
        'Your instruments actively drift! Move BOTH sliders into their green optimal zones to clear scanner static.';
      this.btnTutNext.classList.add('hidden');
      this.instrumentsPanel.classList.add('spotlight-pulse');
    } else if (step === 3) {
      this.tutMsg.textContent =
        'Nice calibration! Now tap/click the glowing circular CMB bruise ring inside the Live Scanner to tag the evidence.';
      this.btnTutNext.classList.add('hidden');
      this.scannerPanel.classList.add('spotlight-pulse');
    } else if (step === 4) {
      this.tutMsg.textContent =
        'Great scan! Now pick "Eternal Inflation Bubbles" + "Testable Hypothesis" on the right, then click "Stamp Ruling".';
      this.btnTutNext.classList.add('hidden');
      this.rulingPanel.classList.add('spotlight-pulse');
    }
  }

  public showWizard(topic: WizardTopic, onClose?: () => void): void {
    this.modalBadge.textContent = topic.badge;
    this.modalTitle.textContent = topic.title;
    this.modalDeltas.classList.add('hidden');
    this.modalBody.textContent = topic.body;
    this.modalTakeaway.classList.remove('hidden');
    this.modalTakeaway.textContent = `Key Rule: ${topic.keyTakeaway}`;
    this.btnModalOk.textContent = 'Understood';
    this.modalCallback = onClose ?? null;
    this.infoModal.classList.remove('hidden');
  }

  public showRulingFeedback(opts: {
    perfect: boolean;
    title: string;
    body: string;
    rigorDelta: number;
    fundingDeltaK: number;
    takeaway: string;
    onClose: () => void;
  }): void {
    this.modalBadge.textContent = opts.perfect ? 'PEER REVIEW ACCEPTED' : 'REFEREE CORRECTION';
    this.modalTitle.textContent = opts.title;
    this.modalDeltas.classList.remove('hidden');
    const rigorSign = opts.rigorDelta >= 0 ? `+${opts.rigorDelta}` : `${opts.rigorDelta}`;
    const fundSign = opts.fundingDeltaK >= 0 ? `+$${opts.fundingDeltaK}k` : `$0k`;
    this.modalDeltas.innerHTML = `
      <span class="delta-chip ${opts.rigorDelta < 0 ? 'neg' : ''}">Rigor ${rigorSign}%</span>
      <span class="delta-chip ${opts.fundingDeltaK <= 0 ? 'neg' : ''}">Grant ${fundSign}</span>
    `;
    this.modalBody.textContent = opts.body;
    this.modalTakeaway.classList.remove('hidden');
    this.modalTakeaway.textContent = opts.takeaway;
    this.btnModalOk.textContent = 'Next Dossier';
    this.modalCallback = opts.onClose;
    this.infoModal.classList.remove('hidden');
  }

  public showEndScreen(opts: {
    victory: boolean;
    fundingK: number;
    bestFundingK: number;
    casesSolved: number;
    rigor: number;
  }): void {
    this.endBadge.textContent = opts.victory ? 'TENURE AWARDED' : 'FUNDING SUSPENDED';
    this.endTitle.textContent = opts.victory
      ? 'Frontier Cosmology Chair Achieved!'
      : 'Rigor Gauge Depleted';
    this.endBody.textContent = opts.victory
      ? 'Your honest separation of proven physics, testable hypotheses, and frontier speculation earned full peer-reviewed observatory funding!'
      : 'Too many unverified claims slipped past review. Re-calibrate your instruments, check the glossary clues, and try a fresh review cycle!';
    this.endStats.innerHTML = `
      <span class="delta-chip">Funding: $${opts.fundingK}k</span>
      <span class="delta-chip">Best: $${opts.bestFundingK}k</span>
      <span class="delta-chip">Cases Reviewed: ${opts.casesSolved}</span>
    `;
    this.endModal.classList.remove('hidden');
  }

  public openGlossary(): void {
    this.glossaryModal.classList.remove('hidden');
  }

  private formatVocabMarkup(text: string): string {
    return text.replace(/\[\[([^\]]+)\]\]/g, (_m, term: string) => {
      if (GLOSSARY[term]) {
        return `<button type="button" class="vocab-chip" data-term="${term}">${term}</button>`;
      }
      return term;
    });
  }

  private showVocabTooltip(term: string, anchor: HTMLElement): void {
    const entry = GLOSSARY[term];
    if (!entry) return;
    this.ttTerm.textContent = entry.term;
    this.ttDef.textContent = entry.shortDef;
    this.ttAnalogy.textContent = `Analogy: ${entry.analogy}`;
    this.vocabTooltip.classList.remove('hidden');

    const rect = anchor.getBoundingClientRect();
    const ttRect = this.vocabTooltip.getBoundingClientRect();
    let left = rect.left;
    let top = rect.bottom + 8;

    if (left + ttRect.width > window.innerWidth - 12) {
      left = window.innerWidth - ttRect.width - 12;
    }
    if (left < 12) left = 12;
    if (top + ttRect.height > window.innerHeight - 12) {
      top = Math.max(12, rect.top - ttRect.height - 8);
    }

    this.vocabTooltip.style.left = `${left}px`;
    this.vocabTooltip.style.top = `${top}px`;
  }

  private hideVocabTooltip(): void {
    this.vocabTooltip.classList.add('hidden');
  }
}
