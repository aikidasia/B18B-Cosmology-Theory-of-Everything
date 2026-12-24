import {
  CONCEPTS,
  CONCEPT_BY_ID,
  ERAS,
  MILESTONES,
  TOTAL_SENSORS,
  TUTORIAL_STEPS,
  formatExponentHuman,
  getEraForExponent,
} from './data';
import type {
  BudgetAllocation,
  EraId,
  GameScreen,
  MilestoneSpec,
  ModalType,
} from './types';

export interface UICallbacks {
  onStartNew: () => void;
  onContinue: () => void;
  onTutorialNext: () => void;
  onTutorialSkip: () => void;
  onSelectMilestone: (id: string | null) => void;
  onStartCardDrag: (id: string, clientX: number, clientY: number) => void;
  onJumpToEra: (eraId: EraId) => void;
  onJumpToExp: (exp: number) => void;
  onZoom: (delta: number) => void;
  onOpenModal: (modal: ModalType) => void;
  onCloseModal: () => void;
  onToggleMute: () => void;
  onAdjustBudget: (eraId: EraId, delta: number) => void;
  onResetRun: () => void;
  onClickSound: () => void;
}

export class CosmicUI {
  private cb: UICallbacks;
  private titleScreen = document.getElementById('title-screen')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnContinue = document.getElementById('btn-continue') as HTMLButtonElement;

  private topHud = document.getElementById('top-hud')!;
  private hudExponent = document.getElementById('hud-exponent')!;
  private hudEraDot = document.getElementById('hud-era-dot')!;
  private hudEraName = document.getElementById('hud-era-name')!;
  private hudProgress = document.getElementById('hud-progress')!;
  private hudScore = document.getElementById('hud-score')!;

  private btnCalc = document.getElementById('btn-calculator') as HTMLButtonElement;
  private btnBudget = document.getElementById('btn-budget') as HTMLButtonElement;
  private btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private feedbackBanner = document.getElementById('feedback-banner')!;
  private feedbackText = document.getElementById('feedback-text')!;
  private feedbackClose = document.getElementById('feedback-close') as HTMLButtonElement;

  private bottomDock = document.getElementById('bottom-dock')!;
  private eraJumpBar = document.getElementById('era-jump-bar')!;
  private btnZoomOut = document.getElementById('btn-zoom-out') as HTMLButtonElement;
  private btnZoomIn = document.getElementById('btn-zoom-in') as HTMLButtonElement;
  private trayTitle = document.getElementById('tray-title')!;
  private trayHint = document.getElementById('tray-hint')!;
  private milestoneCardsEl = document.getElementById('milestone-cards')!;

  private tutorialOverlay = document.getElementById('tutorial-overlay')!;
  private tutorialStepTag = document.getElementById('tutorial-step-tag')!;
  private tutorialTitle = document.getElementById('tutorial-title')!;
  private tutorialBody = document.getElementById('tutorial-body')!;
  private btnTutorialSkip = document.getElementById('btn-tutorial-skip') as HTMLButtonElement;
  private btnTutorialNext = document.getElementById('btn-tutorial-next') as HTMLButtonElement;

  private modalBackdrop = document.getElementById('modal-backdrop')!;
  private modalDialog = document.getElementById('modal-dialog')!;

  private feedbackTimer: number | null = null;
  private calcTab: 'stars' | 'scale' = 'stars';
  private calcStarMass = 0.2;
  private calcExp = 13.0;

  constructor(callbacks: UICallbacks) {
    this.cb = callbacks;
    this.bindStaticEvents();
    this.updateControlCopy();
  }

  private bindStaticEvents(): void {
    this.btnStart.addEventListener('click', () => this.cb.onStartNew());
    this.btnContinue.addEventListener('click', () => this.cb.onContinue());
    this.btnTutorialNext.addEventListener('click', () => this.cb.onTutorialNext());
    this.btnTutorialSkip.addEventListener('click', () => this.cb.onTutorialSkip());

    this.btnCalc.addEventListener('click', () => this.cb.onOpenModal('calculator'));
    this.btnBudget.addEventListener('click', () => this.cb.onOpenModal('budget'));
    this.btnGlossary.addEventListener('click', () => this.cb.onOpenModal('glossary'));
    this.btnMute.addEventListener('click', () => this.cb.onToggleMute());

    this.btnZoomIn.addEventListener('click', () => this.cb.onZoom(1.32));
    this.btnZoomOut.addEventListener('click', () => this.cb.onZoom(1 / 1.32));
    this.feedbackClose.addEventListener('click', () => this.hideFeedback());

    this.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.modalBackdrop) {
        this.cb.onCloseModal();
      }
    });
  }

  private updateControlCopy(): void {
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
    this.trayHint.textContent = isTouch
      ? 'Tap a card, then tap the timeline to place it • Swipe to scroll'
      : 'Drag a card onto the 10^n timeline — or click a card, then click the timeline';
  }

  setHasSave(hasSave: boolean): void {
    this.btnContinue.classList.toggle('hidden', !hasSave);
  }

  setMuteLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
  }

  setScreen(screen: GameScreen, tutorialStep: number): void {
    this.titleScreen.classList.toggle('hidden', screen !== 'title');
    this.tutorialOverlay.classList.toggle('hidden', screen !== 'tutorial');
    const showHud = screen === 'playing' || screen === 'gameover';
    this.topHud.classList.toggle('hidden', !showHud);
    this.bottomDock.classList.toggle('hidden', !showHud);

    if (screen === 'tutorial') {
      const step = TUTORIAL_STEPS[Math.min(tutorialStep, TUTORIAL_STEPS.length - 1)];
      this.tutorialStepTag.textContent = step.tag;
      this.tutorialTitle.textContent = step.title;
      this.tutorialBody.textContent = step.body;
      this.btnTutorialNext.textContent = step.ctaLabel;
    }
  }

  updateHud(
    cameraExp: number,
    placedCount: number,
    score: number,
    budget: BudgetAllocation,
    needsBudgetHint: boolean,
  ): void {
    const era = getEraForExponent(cameraExp);
    this.hudExponent.textContent = `10^${cameraExp.toFixed(1)} yrs`;
    this.hudEraName.textContent = era.name;
    this.hudEraDot.style.background = era.accentColor;
    this.hudProgress.textContent = `${placedCount} / ${MILESTONES.length}`;
    this.hudScore.textContent = `${score}`;
    this.btnBudget.classList.toggle('highlight', needsBudgetHint);

    // Update Era Jump Buttons
    this.eraJumpBar.innerHTML = '';
    for (const e of ERAS) {
      const unlocked = budget[e.id] >= e.minSensors;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `era-jump-btn${era.id === e.id ? ' active' : ''}${unlocked ? '' : ' locked'}`;
      btn.textContent = unlocked ? `${e.shortName} (10^${e.startExp})` : `🔒 ${e.shortName}`;
      btn.addEventListener('click', () => this.cb.onJumpToEra(e.id));
      this.eraJumpBar.appendChild(btn);
    }
  }

  renderMilestoneTray(
    placedIds: Set<string>,
    selectedId: string | null,
    budget: BudgetAllocation,
  ): void {
    const remaining = MILESTONES.filter((m) => !placedIds.has(m.id));
    this.trayTitle.textContent =
      remaining.length > 0
        ? `Uncharted Milestones (${remaining.length} left)`
        : 'All 12 Deep-Time Milestones Archived!';

    this.milestoneCardsEl.innerHTML = '';
    if (remaining.length === 0) {
      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = 'btn-primary';
      doneBtn.style.fontSize = '15px';
      doneBtn.style.padding = '8px 18px';
      doneBtn.textContent = 'View Completed Cosmic Archive';
      doneBtn.addEventListener('click', () => this.cb.onOpenModal('complete'));
      this.milestoneCardsEl.appendChild(doneBtn);
      return;
    }

    for (const m of remaining) {
      const era = ERAS.find((e) => e.id === m.eraId)!;
      const unlocked = budget[m.eraId] >= era.minSensors;
      const card = document.createElement('div');
      card.className = `milestone-card${selectedId === m.id ? ' selected' : ''}${unlocked ? '' : ' locked'}`;
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');

      const img = document.createElement('img');
      img.src = `assets/sprites/${m.sprite}.png`;
      img.alt = m.title;

      const info = document.createElement('div');
      info.className = 'milestone-card-info';

      const title = document.createElement('div');
      title.className = 'milestone-card-title';
      title.textContent = m.title;

      const eraLabel = document.createElement('div');
      eraLabel.className = 'milestone-card-era';
      eraLabel.style.color = unlocked ? era.accentColor : '#b9b5d6';
      eraLabel.textContent = unlocked
        ? era.shortName
        : `Assign ${era.minSensors} Budget Sensors`;

      info.appendChild(title);
      info.appendChild(eraLabel);
      card.appendChild(img);
      card.appendChild(info);

      if (!unlocked) {
        card.addEventListener('click', () => {
          this.cb.onClickSound();
          this.cb.onOpenModal('budget');
        });
      } else {
        card.addEventListener('pointerdown', (e) => {
          if (e.button !== 0 && e.pointerType === 'mouse') return;
          this.cb.onSelectMilestone(selectedId === m.id ? null : m.id);
          this.cb.onStartCardDrag(m.id, e.clientX, e.clientY);
        });
      }

      this.milestoneCardsEl.appendChild(card);
    }
  }

  showFeedback(message: string, kind: 'hint' | 'success' = 'hint', durationMs = 6500): void {
    this.feedbackText.textContent = message;
    this.feedbackBanner.classList.remove('hidden', 'hint', 'success');
    this.feedbackBanner.classList.add(kind);
    if (this.feedbackTimer !== null) {
      window.clearTimeout(this.feedbackTimer);
    }
    this.feedbackTimer = window.setTimeout(() => this.hideFeedback(), durationMs);
  }

  hideFeedback(): void {
    this.feedbackBanner.classList.add('hidden');
    if (this.feedbackTimer !== null) {
      window.clearTimeout(this.feedbackTimer);
      this.feedbackTimer = null;
    }
  }

  closeModal(): void {
    this.modalBackdrop.classList.add('hidden');
    this.modalDialog.innerHTML = '';
  }

  openConceptModal(conceptId: string): void {
    const note = CONCEPT_BY_ID[conceptId];
    if (!note) return;
    this.modalDialog.innerHTML = `
      <div class="modal-header">
        <div>
          <div class="tutorial-step-tag" style="margin-bottom:4px;">Archivist's Field Note &bull; ${note.eraTag}</div>
          <h2 class="modal-title">${note.term}</h2>
        </div>
        <button class="modal-close" type="button" aria-label="Close">&times;</button>
      </div>
      <p class="story-science">${note.plainLanguage}</p>
      <div class="calc-box">
        <div class="calc-stat-label" style="color:#7be3f6;margin-bottom:4px;">Everyday Comparison</div>
        <div style="font-size:15px;line-height:1.45;">${note.everydayAnalogy}</div>
      </div>
      <div style="display:flex;justify-content:flex-end;">
        <button id="concept-ok" class="btn-primary" type="button" style="font-size:15px;padding:10px 22px;">Got It!</button>
      </div>
    `;
    this.modalBackdrop.classList.remove('hidden');
    this.modalDialog.querySelector('.modal-close')?.addEventListener('click', () => this.cb.onCloseModal());
    this.modalDialog.querySelector('#concept-ok')?.addEventListener('click', () => this.cb.onCloseModal());
  }

  openStoryModal(milestone: MilestoneSpec, isNewPlacement: boolean): void {
    const era = ERAS.find((e) => e.id === milestone.eraId)!;
    this.modalDialog.innerHTML = `
      <div class="modal-header">
        <div>
          <div class="tutorial-step-tag" style="color:${era.accentColor};">
            ${isNewPlacement ? 'Milestone Archived! +100 pts' : 'Archived Entry'} &bull; 10^${milestone.targetExp.toFixed(1)} Years
          </div>
          <h2 class="modal-title">${milestone.title}</h2>
          <p class="modal-subtitle">${era.name} (${era.tagline})</p>
        </div>
        <button class="modal-close" type="button" aria-label="Close">&times;</button>
      </div>
      <div class="story-hero">
        <img src="assets/sprites/${milestone.sprite}.png" alt="${milestone.title}" />
        <p class="story-poetic" style="margin:0;">“${milestone.poeticSummary}”</p>
      </div>
      <p class="story-science">${milestone.plainExplanation}</p>
      <div class="calc-box">
        <div class="calc-stat-label" style="color:#7be3f6;margin-bottom:4px;">Real-World Science Connection</div>
        <div style="font-size:14px;line-height:1.45;">${milestone.realWorldLink}</div>
      </div>
      <div style="display:flex;justify-content:flex-end;">
        <button id="story-ok" class="btn-primary" type="button" style="font-size:15px;padding:10px 22px;">Continue Charting</button>
      </div>
    `;
    this.modalBackdrop.classList.remove('hidden');
    this.modalDialog.querySelector('.modal-close')?.addEventListener('click', () => this.cb.onCloseModal());
    this.modalDialog.querySelector('#story-ok')?.addEventListener('click', () => this.cb.onCloseModal());
  }

  openCalculatorModal(): void {
    this.renderCalculatorContent();
    this.modalBackdrop.classList.remove('hidden');
  }

  private renderCalculatorContent(): void {
    // Lifespan scaling: t = 10^10 * M^(-2.5) years
    const mass = this.calcStarMass;
    const sunMultiple = Math.pow(mass, -2.5);
    const lifeExp = 10 + Math.log10(sunMultiple);
    const starClass =
      mass < 0.45
        ? 'Red Dwarf (Thrifty & Ancient)'
        : mass < 0.85
          ? 'Orange Dwarf (Steady)'
          : mass < 1.35
            ? 'Yellow Sun-like Star'
            : mass < 5
              ? 'Bright White-Blue Star'
              : 'Blue Supergiant (Lives Fast!)';
    const starColor =
      mass < 0.45
        ? '#ff6b4a'
        : mass < 0.85
          ? '#ffb35c'
          : mass < 1.35
            ? '#ffe285'
            : mass < 5
              ? '#c2e4ff'
              : '#7ec8ff';

    const scaleInfo = formatExponentHuman(this.calcExp);
    const scaleEra = getEraForExponent(this.calcExp);

    this.modalDialog.innerHTML = `
      <div class="modal-header">
        <div>
          <h2 class="modal-title">Bespoke Cosmic Calculator</h2>
          <p class="modal-subtitle">Compare star longevity &amp; translate huge 10^n powers of ten</p>
        </div>
        <button class="modal-close" type="button" aria-label="Close">&times;</button>
      </div>
      <div class="tab-row">
        <button id="tab-stars" class="tab-btn${this.calcTab === 'stars' ? ' active' : ''}" type="button">Star Mass vs. Lifespan</button>
        <button id="tab-scale" class="tab-btn${this.calcTab === 'scale' ? ' active' : ''}" type="button">10^n Scale Converter</button>
      </div>
      ${
        this.calcTab === 'stars'
          ? `
        <div class="calc-box">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <div>
              <div class="calc-stat-label">Star Mass (compared to our Sun = 1.0 M☉)</div>
              <div style="font-size:20px;font-weight:700;color:${starColor};margin-top:2px;">${mass.toFixed(2)} M☉ &mdash; ${starClass}</div>
            </div>
            <div style="width:44px;height:44px;border-radius:50%;background:${starColor};box-shadow:0 0 22px ${starColor};flex-shrink:0;"></div>
          </div>
          <input id="slider-mass" class="calc-slider" type="range" min="0.08" max="15" step="0.02" value="${mass}" />
          <div class="calc-readout-grid">
            <div class="calc-stat">
              <div class="calc-stat-label">Estimated Lifespan</div>
              <div class="calc-stat-val">10^${lifeExp.toFixed(1)} yrs</div>
            </div>
            <div class="calc-stat">
              <div class="calc-stat-label">Compared to Our Sun</div>
              <div class="calc-stat-val">${sunMultiple >= 1 ? `${Math.round(sunMultiple).toLocaleString()}× longer` : `${(sunMultiple * 100).toFixed(2)}% of Sun`}</div>
            </div>
          </div>
          <p style="margin:12px 0 0;font-size:14px;color:#b9b5d6;line-height:1.45;">
            Rule of thumb: Heavier stars have crushing gravity that burns fuel recklessly fast. Tiny Red Dwarfs (~0.1 M☉) sip fuel slowly and outlast our Sun by 1,000×!
          </p>
        </div>
        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <button id="btn-preset-rd" class="btn-secondary" type="button">Try Red Dwarf (0.1 M☉)</button>
          <button id="btn-jump-calc" class="btn-primary" type="button" style="font-size:15px;padding:9px 18px;">Jump Timeline to 10^${lifeExp.toFixed(1)}</button>
        </div>
      `
          : `
        <div class="calc-box">
          <div class="calc-stat-label">Choose Exponent n in 10^n Years</div>
          <div style="font-size:24px;font-weight:700;color:#f5ce78;margin-top:2px;" class="mono">10^${this.calcExp.toFixed(1)} years</div>
          <input id="slider-exp" class="calc-slider" type="range" min="6" max="105" step="0.5" value="${this.calcExp}" />
          <div class="calc-readout-grid">
            <div class="calc-stat">
              <div class="calc-stat-label">Number Scale</div>
              <div class="calc-stat-val" style="font-size:14px;">${scaleInfo.name}</div>
            </div>
            <div class="calc-stat">
              <div class="calc-stat-label">Cosmic Era</div>
              <div class="calc-stat-val" style="font-size:14px;color:${scaleEra.accentColor};">${scaleEra.name}</div>
            </div>
          </div>
          <p style="margin:12px 0 0;font-size:15px;line-height:1.45;">${scaleInfo.comparison}</p>
        </div>
        <div style="display:flex;justify-content:flex-end;">
          <button id="btn-jump-scale" class="btn-primary" type="button" style="font-size:15px;padding:9px 18px;">Jump Timeline to 10^${this.calcExp.toFixed(1)}</button>
        </div>
      `
      }
    `;

    this.modalDialog.querySelector('.modal-close')?.addEventListener('click', () => this.cb.onCloseModal());
    this.modalDialog.querySelector('#tab-stars')?.addEventListener('click', () => {
      this.cb.onClickSound();
      this.calcTab = 'stars';
      this.renderCalculatorContent();
    });
    this.modalDialog.querySelector('#tab-scale')?.addEventListener('click', () => {
      this.cb.onClickSound();
      this.calcTab = 'scale';
      this.renderCalculatorContent();
    });

    const massSlider = this.modalDialog.querySelector('#slider-mass') as HTMLInputElement | null;
    massSlider?.addEventListener('input', () => {
      this.calcStarMass = parseFloat(massSlider.value);
      this.renderCalculatorContent();
    });

    this.modalDialog.querySelector('#btn-preset-rd')?.addEventListener('click', () => {
      this.cb.onClickSound();
      this.calcStarMass = 0.1;
      this.renderCalculatorContent();
    });

    this.modalDialog.querySelector('#btn-jump-calc')?.addEventListener('click', () => {
      this.cb.onCloseModal();
      this.cb.onJumpToExp(Math.max(8.5, Math.min(106, lifeExp)));
    });

    const expSlider = this.modalDialog.querySelector('#slider-exp') as HTMLInputElement | null;
    expSlider?.addEventListener('input', () => {
      this.calcExp = parseFloat(expSlider.value);
      this.renderCalculatorContent();
    });

    this.modalDialog.querySelector('#btn-jump-scale')?.addEventListener('click', () => {
      this.cb.onCloseModal();
      this.cb.onJumpToExp(Math.max(8.5, Math.min(106, this.calcExp)));
    });
  }

  openBudgetModal(budget: BudgetAllocation): void {
    const used = budget.stelliferous + budget.degenerate + budget.blackhole + budget.dark;
    const free = TOTAL_SENSORS - used;

    const rowsHtml = ERAS.map((era) => {
      const val = budget[era.id];
      const unlocked = val >= era.minSensors;
      const boosted = val > era.minSensors;
      const statusText = boosted
        ? 'Unlocked + Deep-Scan Hint Aura!'
        : unlocked
          ? 'Unlocked for Archiving'
          : `Needs ${era.minSensors} sensors to unlock`;

      return `
        <div class="budget-row">
          <div style="flex:1;min-width:190px;">
            <div style="font-weight:700;font-size:16px;color:${era.accentColor};">${era.name}</div>
            <div style="font-size:13px;color:#b9b5d6;">${era.sensorName} &bull; <span style="color:${unlocked ? '#6ee7b7' : '#f2a65a'}">${statusText}</span></div>
          </div>
          <div class="budget-controls">
            <button class="budget-step-btn" data-era="${era.id}" data-delta="-1" type="button" ${val <= 0 ? 'disabled' : ''}>−</button>
            <span class="mono" style="min-width:48px;text-align:center;font-weight:700;font-size:16px;">${val} / ${era.minSensors}</span>
            <button class="budget-step-btn" data-era="${era.id}" data-delta="1" type="button" ${free <= 0 ? 'disabled' : ''}>+</button>
          </div>
        </div>
      `;
    }).join('');

    this.modalDialog.innerHTML = `
      <div class="modal-header">
        <div>
          <h2 class="modal-title">Era Observatory Budget</h2>
          <p class="modal-subtitle">Balance your ${TOTAL_SENSORS} cosmic sensors across the four eras</p>
        </div>
        <button class="modal-close" type="button" aria-label="Close">&times;</button>
      </div>
      <div class="calc-box" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <div class="calc-stat-label">Unassigned Sensors Available</div>
          <div class="calc-stat-val" style="color:${free > 0 ? '#6ee7b7' : '#f5ce78'};">${free} of ${TOTAL_SENSORS} Sensors Free</div>
        </div>
        <div style="font-size:13px;color:#b9b5d6;max-width:340px;">
          Meet an era's minimum to unlock its milestone cards. Assign extra sensors above the minimum to reveal glowing <strong>Deep-Scan Hint Auras</strong> on the timeline!
        </div>
      </div>
      ${rowsHtml}
      <div style="display:flex;justify-content:flex-end;margin-top:12px;">
        <button id="budget-done" class="btn-primary" type="button" style="font-size:15px;padding:10px 22px;">Apply Allocation</button>
      </div>
    `;

    this.modalBackdrop.classList.remove('hidden');
    this.modalDialog.querySelector('.modal-close')?.addEventListener('click', () => this.cb.onCloseModal());
    this.modalDialog.querySelector('#budget-done')?.addEventListener('click', () => this.cb.onCloseModal());

    this.modalDialog.querySelectorAll<HTMLButtonElement>('.budget-step-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const eraId = btn.dataset.era as EraId;
        const delta = parseInt(btn.dataset.delta || '0', 10);
        this.cb.onAdjustBudget(eraId, delta);
      });
    });
  }

  openGlossaryModal(): void {
    const itemsHtml = CONCEPTS.map(
      (c) => `
      <div class="glossary-item">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div class="glossary-term">${c.term}</div>
          <span class="mono" style="font-size:11px;color:#b9b5d6;">${c.eraTag}</span>
        </div>
        <p class="glossary-plain">${c.plainLanguage}</p>
        <p class="glossary-analogy">Analogy: ${c.everydayAnalogy}</p>
      </div>
    `,
    ).join('');

    this.modalDialog.innerHTML = `
      <div class="modal-header">
        <div>
          <h2 class="modal-title">Archivist's Plain-Language Guide</h2>
          <p class="modal-subtitle">Approachable explanations of deep-time cosmology for K–12 explorers &amp; families</p>
        </div>
        <button class="modal-close" type="button" aria-label="Close">&times;</button>
      </div>
      <div class="glossary-grid">${itemsHtml}</div>
    `;
    this.modalBackdrop.classList.remove('hidden');
    this.modalDialog.querySelector('.modal-close')?.addEventListener('click', () => this.cb.onCloseModal());
  }

  openCompleteModal(score: number): void {
    this.modalDialog.innerHTML = `
      <div class="modal-header">
        <div>
          <div class="tutorial-step-tag" style="color:#6ee7b7;">Cosmic Atlas Complete</div>
          <h2 class="modal-title">Master of Deep Time</h2>
        </div>
        <button class="modal-close" type="button" aria-label="Close">&times;</button>
      </div>
      <p class="story-poetic">
        “From our warm golden Sun to the hushed violet hush past 10^100 years, you have charted all four grand eras of the universe’s future.”
      </p>
      <div class="calc-readout-grid" style="margin-bottom:16px;">
        <div class="calc-stat">
          <div class="calc-stat-label">Milestones Charted</div>
          <div class="calc-stat-val">${MILESTONES.length} / ${MILESTONES.length}</div>
        </div>
        <div class="calc-stat">
          <div class="calc-stat-label">Archive Score</div>
          <div class="calc-stat-val">${score}</div>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <button id="complete-replay" class="btn-secondary" type="button">Start Fresh Archive</button>
        <button id="complete-explore" class="btn-primary" type="button" style="font-size:15px;padding:10px 22px;">Keep Exploring Timeline</button>
      </div>
    `;
    this.modalBackdrop.classList.remove('hidden');
    this.modalDialog.querySelector('.modal-close')?.addEventListener('click', () => this.cb.onCloseModal());
    this.modalDialog.querySelector('#complete-explore')?.addEventListener('click', () => this.cb.onCloseModal());
    this.modalDialog.querySelector('#complete-replay')?.addEventListener('click', () => this.cb.onResetRun());
  }
}
