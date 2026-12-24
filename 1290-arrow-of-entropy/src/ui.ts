import { GLOSSARY, STAGES } from './stages';
import { EntropySimulation } from './simulation';
import { MentorCard, StageConfig, StageId } from './types';

export interface UIHandlers {
  onStartNew: () => void;
  onContinue: () => void;
  onSpeedChange: (val: number) => void;
  onOrderChange: (val: number) => void;
  onReverseToggle: () => void;
  onScramble: () => void;
  onMentorDismiss: (cardId: string) => void;
  onNextStage: () => void;
  onReplayStage: () => void;
  onSelectStage: (index: number) => void;
  onToggleMute: () => void;
}

export class GameUI {
  private elStageDot = document.getElementById('hud-stage-dot')!;
  private elStageTitle = document.getElementById('hud-stage-title')!;
  private elScore = document.getElementById('hud-score')!;
  private elContext = document.getElementById('hud-context')!;
  private elObjective = document.getElementById('hud-objective')!;
  private elStabilityFill = document.getElementById('stability-fill')!;
  private elStabilityPct = document.getElementById('stability-pct')!;
  private elEntropy = document.getElementById('hud-entropy')!;
  private elBalanceState = document.getElementById('hud-balance-state')!;

  private elLabelSpeed = document.getElementById('label-speed')!;
  private elLabelOrder = document.getElementById('label-order')!;
  private elValSpeed = document.getElementById('val-speed')!;
  private elValOrder = document.getElementById('val-order')!;
  private sliderSpeed = document.getElementById('slider-speed') as HTMLInputElement;
  private sliderOrder = document.getElementById('slider-order') as HTMLInputElement;
  private btnReverse = document.getElementById('btn-reverse') as HTMLButtonElement;
  private btnReset = document.getElementById('btn-reset') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private btnStages = document.getElementById('btn-stages') as HTMLButtonElement;

  private overlayTitle = document.getElementById('overlay-title')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnContinue = document.getElementById('btn-continue') as HTMLButtonElement;

  private overlayMentor = document.getElementById('overlay-mentor')!;
  private elMentorTag = document.getElementById('mentor-tag')!;
  private elMentorTitle = document.getElementById('mentor-title')!;
  private elMentorBody = document.getElementById('mentor-body')!;
  private elMentorReal = document.getElementById('mentor-realworld')!;
  private btnMentorOk = document.getElementById('btn-mentor-ok') as HTMLButtonElement;

  private overlayClear = document.getElementById('overlay-clear')!;
  private elClearTitle = document.getElementById('clear-title')!;
  private elClearBody = document.getElementById('clear-body')!;
  private elClearTakeaway = document.getElementById('clear-takeaway')!;
  private btnClearNext = document.getElementById('btn-clear-next') as HTMLButtonElement;
  private btnClearReplay = document.getElementById('btn-clear-replay') as HTMLButtonElement;

  private overlaySummary = document.getElementById('overlay-summary')!;
  private elSummaryScore = document.getElementById('summary-score-line')!;
  private elSummaryBadges = document.getElementById('summary-badges')!;
  private btnSummaryRestart = document.getElementById('btn-summary-restart') as HTMLButtonElement;
  private btnSummaryStages = document.getElementById('btn-summary-stages') as HTMLButtonElement;

  private overlayGlossary = document.getElementById('overlay-glossary')!;
  private elGlossaryList = document.getElementById('glossary-list')!;
  private btnGlossaryClose = document.getElementById('btn-glossary-close') as HTMLButtonElement;

  private overlayStages = document.getElementById('overlay-stages')!;
  private elStageGrid = document.getElementById('stage-select-grid')!;
  private btnStagesClose = document.getElementById('btn-stages-close') as HTMLButtonElement;

  private activeMentorId = '';
  private handlers: UIHandlers;

  constructor(handlers: UIHandlers) {
    this.handlers = handlers;
    this.bindEvents();
    this.populateGlossary();
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => this.handlers.onStartNew());
    this.btnContinue.addEventListener('click', () => this.handlers.onContinue());

    this.sliderSpeed.addEventListener('input', () => {
      const val = Number(this.sliderSpeed.value);
      this.elValSpeed.textContent = `${val}%`;
      this.handlers.onSpeedChange(val);
    });

    this.sliderOrder.addEventListener('input', () => {
      const val = Number(this.sliderOrder.value);
      this.elValOrder.textContent = `${val}%`;
      this.handlers.onOrderChange(val);
    });

    this.btnReverse.addEventListener('click', () => this.handlers.onReverseToggle());
    this.btnReset.addEventListener('click', () => this.handlers.onScramble());
    this.btnMute.addEventListener('click', () => this.handlers.onToggleMute());

    this.btnMentorOk.addEventListener('click', () => {
      const id = this.activeMentorId;
      this.hideMentor();
      this.handlers.onMentorDismiss(id);
    });

    this.btnClearNext.addEventListener('click', () => {
      this.overlayClear.classList.add('hidden');
      this.handlers.onNextStage();
    });

    this.btnClearReplay.addEventListener('click', () => {
      this.overlayClear.classList.add('hidden');
      this.handlers.onReplayStage();
    });

    this.btnSummaryRestart.addEventListener('click', () => {
      this.overlaySummary.classList.add('hidden');
      this.handlers.onStartNew();
    });

    this.btnSummaryStages.addEventListener('click', () => {
      this.overlaySummary.classList.add('hidden');
      this.overlayStages.classList.remove('hidden');
    });

    this.btnGlossary.addEventListener('click', () => {
      this.overlayGlossary.classList.remove('hidden');
    });
    this.btnGlossaryClose.addEventListener('click', () => {
      this.overlayGlossary.classList.add('hidden');
    });

    this.btnStages.addEventListener('click', () => {
      this.overlayStages.classList.remove('hidden');
    });
    this.btnStagesClose.addEventListener('click', () => {
      this.overlayStages.classList.add('hidden');
    });
  }

  private populateGlossary(): void {
    this.elGlossaryList.innerHTML = GLOSSARY.map(
      (g) => `
        <div class="glossary-item">
          <div class="g-term">${g.term}</div>
          <div class="g-def">${g.definition}</div>
        </div>
      `,
    ).join('');
  }

  refreshStageSelect(completed: StageId[], currentIdx: number): void {
    this.elStageGrid.innerHTML = '';
    for (const st of STAGES) {
      const done = completed.includes(st.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stage-select-btn';
      btn.innerHTML = `
        <div>
          <div class="s-name">${st.fullTitle}</div>
          <div class="s-sub">${st.realWorldBadge}</div>
        </div>
        <div class="s-status">${done ? '✓ Mastered' : st.index === currentIdx ? 'Active' : 'Explore'}</div>
      `;
      btn.addEventListener('click', () => {
        this.overlayStages.classList.add('hidden');
        this.handlers.onSelectStage(st.index);
      });
      this.elStageGrid.appendChild(btn);
    }
  }

  setContinueVisible(visible: boolean): void {
    this.btnContinue.style.display = visible ? 'inline-flex' : 'none';
  }

  hideTitle(): void {
    document.getElementById('app')?.classList.remove('title-active');
    this.overlayTitle.classList.add('hidden');
  }

  showTitle(): void {
    document.getElementById('app')?.classList.add('title-active');
    this.overlayTitle.classList.remove('hidden');
  }

  showMentor(card: MentorCard): void {
    this.activeMentorId = card.id;
    this.elMentorTag.textContent = card.tag;
    this.elMentorTitle.textContent = card.title;
    this.elMentorBody.textContent = card.body;
    this.elMentorReal.innerHTML = `<strong>${card.realWorldLabel}:</strong> ${card.realWorldText}`;
    this.overlayMentor.classList.remove('hidden');
  }

  hideMentor(): void {
    this.overlayMentor.classList.add('hidden');
    this.activeMentorId = '';
  }

  isMentorOpen(): boolean {
    return !this.overlayMentor.classList.contains('hidden');
  }

  isAnyModalOpen(): boolean {
    return (
      !this.overlayTitle.classList.contains('hidden') ||
      !this.overlayMentor.classList.contains('hidden') ||
      !this.overlayClear.classList.contains('hidden') ||
      !this.overlaySummary.classList.contains('hidden') ||
      !this.overlayGlossary.classList.contains('hidden') ||
      !this.overlayStages.classList.contains('hidden')
    );
  }

  dismissActiveModal(): void {
    if (!this.overlayMentor.classList.contains('hidden')) {
      const id = this.activeMentorId;
      this.hideMentor();
      this.handlers.onMentorDismiss(id);
    } else if (!this.overlayGlossary.classList.contains('hidden')) {
      this.overlayGlossary.classList.add('hidden');
    } else if (!this.overlayStages.classList.contains('hidden')) {
      this.overlayStages.classList.add('hidden');
    }
  }

  showStageClear(stage: StageConfig, isFinalStage: boolean): void {
    this.elClearTitle.textContent = stage.clearTitle;
    this.elClearBody.textContent = stage.clearBody;
    this.elClearTakeaway.innerHTML = `<strong>Physics Takeaway:</strong> ${stage.clearTakeaway}`;
    this.btnClearNext.textContent = isFinalStage ? "View Philosopher's Summary" : 'Next Stage →';
    this.overlayClear.classList.remove('hidden');
  }

  showPhilosopherSummary(score: number): void {
    this.elSummaryScore.textContent = `Order Mastery Score: ${score} — You explored reversible micro-collisions, gas diffusion, melting ice, and the ultra-ordered Big Bang!`;
    this.elSummaryBadges.innerHTML = STAGES.map(
      (s) => `
        <div class="discovery-badge">
          <div class="b-title">✦ ${s.discoveryTitle}</div>
          <div class="b-desc">${s.discoveryDesc}</div>
        </div>
      `,
    ).join('');
    this.overlaySummary.classList.remove('hidden');
  }

  applyStageChrome(stage: StageConfig, sim: EntropySimulation): void {
    this.elStageDot.style.background = stage.dotColor;
    this.elStageTitle.textContent = stage.shortTitle;
    this.elContext.textContent = stage.realWorldBadge;
    this.elLabelSpeed.textContent = stage.speedLabel;
    this.elLabelOrder.textContent = stage.orderLabel;
    this.syncSliders(sim);
  }

  syncSliders(sim: EntropySimulation): void {
    this.sliderSpeed.value = String(Math.round(sim.speedControl));
    this.elValSpeed.textContent = `${Math.round(sim.speedControl)}%`;
    this.sliderOrder.value = String(Math.round(sim.orderWeight));
    this.elValOrder.textContent = `${Math.round(sim.orderWeight)}%`;
  }

  updateLiveHud(sim: EntropySimulation, score: number, muted: boolean): void {
    this.elScore.textContent = `Score: ${score}`;
    this.btnMute.textContent = muted ? 'Muted' : 'Sound';

    const sVal = Math.round(sim.entropy);
    const ordered = sim.entropy <= sim.stage.targetEntropy;
    this.elEntropy.textContent = `S = ${sVal}%`;
    this.elEntropy.classList.toggle('ordered', ordered);

    const pct = Math.round(sim.stability * 100);
    this.elStabilityFill.style.width = `${pct}%`;
    this.elStabilityPct.textContent = `${pct}%`;

    if (sim.fulcrumTilt < -0.15) {
      this.elBalanceState.textContent = 'Order Winning';
      this.elBalanceState.style.color = '#469E8D';
    } else if (sim.fulcrumTilt > 0.15) {
      this.elBalanceState.textContent = 'Drift Rising';
      this.elBalanceState.style.color = '#D96462';
    } else {
      this.elBalanceState.textContent = 'Balanced';
      this.elBalanceState.style.color = '#576574';
    }

    this.btnReverse.classList.toggle('active-reverse', sim.reversed);
    this.btnReverse.textContent = sim.reversed ? '⟲ Reversed' : '⟲ Reverse Time';

    const highlightReverse =
      !sim.titleDemoMode &&
      sim.stage.id === 'tutorial' &&
      sim.tutorialStep === 1 &&
      !sim.hasReversedInTutorial;
    this.btnReverse.classList.toggle('pulse-hint', highlightReverse);

    if (sim.stage.id === 'tutorial') {
      if (sim.tutorialStep === 1) {
        this.elObjective.textContent = sim.hasReversedInTutorial
          ? 'Watch! The 3 particles retrace their bounce naturally in reverse.'
          : 'Tap "Reverse Time" to see how tiny physics looks identical backward.';
      } else {
        this.elObjective.textContent =
          'Lower Thermal Energy & raise Order Weight to hold S inside the mint zone.';
      }
    } else {
      this.elObjective.textContent = sim.stage.objectiveText;
    }
  }
}
