import { GLOSSARY_TERMS, RUNGS, formatLogLy, getRungById } from './data';
import {
  CalibrationRecord,
  CosmicTarget,
  PersistentStats,
  RungDefinition,
  RungId,
  TutorialStep,
} from './types';

export interface UICallbacks {
  onStart: () => void;
  onSliderInput: (logLy: number) => void;
  onSelectRungPill: (rungId: RungId) => void;
  onLockCalibration: () => void;
  onToggleMute: () => void;
  onOpenGlossary: () => void;
  onCloseGlossary: () => void;
  onPlayAgain: () => void;
}

export class GameUI {
  private titleScreen: HTMLElement;
  private titleBest: HTMLElement;
  private btnStart: HTMLButtonElement;
  private btnTitleMute: HTMLButtonElement;

  private topHud: HTMLElement;
  private hudProgress: HTMLElement;
  private hudScore: HTMLElement;
  private hudUncertainty: HTMLElement;
  private hudAnchors: HTMLElement;
  private btnGlossary: HTMLButtonElement;
  private btnMute: HTMLButtonElement;

  private targetCard: HTMLElement;
  private targetIcon: HTMLImageElement;
  private targetBadge: HTMLElement;
  private targetName: HTMLElement;
  private targetDesc: HTMLElement;
  private targetClues: HTMLUListElement;
  private feedbackBanner: HTMLElement;

  private sliderDock: HTMLElement;
  private sliderInput: HTMLInputElement;
  private sliderDistReadout: HTMLElement;
  private sliderRungReadout: HTMLElement;
  private rungPillsContainer: HTMLElement;
  private rungPillButtons: Map<RungId, HTMLButtonElement> = new Map();
  private btnLock: HTMLButtonElement;

  private wizardModal: HTMLElement;
  private wizardEyebrow: HTMLElement;
  private wizardTitle: HTMLElement;
  private wizardBody: HTMLElement;
  private wizardCallouts: HTMLElement;
  private wizardActions: HTMLElement;

  private glossaryModal: HTMLElement;
  private glossaryList: HTMLElement;
  private btnCloseGlossary: HTMLButtonElement;

  private summaryModal: HTMLElement;
  private summaryRank: HTMLElement;
  private summaryBody: HTMLElement;
  private sumScore: HTMLElement;
  private sumUncertainty: HTMLElement;
  private sumAnchors: HTMLElement;
  private summaryRungs: HTMLElement;
  private btnPlayAgain: HTMLButtonElement;

  private callbacks: UICallbacks;

  constructor(callbacks: UICallbacks) {
    this.callbacks = callbacks;

    this.titleScreen = this.req('title-screen');
    this.titleBest = this.req('title-best-record');
    this.btnStart = this.req('btn-start') as HTMLButtonElement;
    this.btnTitleMute = this.req('btn-title-mute') as HTMLButtonElement;

    this.topHud = this.req('top-hud');
    this.hudProgress = this.req('hud-progress');
    this.hudScore = this.req('hud-score');
    this.hudUncertainty = this.req('hud-uncertainty');
    this.hudAnchors = this.req('hud-anchors');
    this.btnGlossary = this.req('btn-glossary') as HTMLButtonElement;
    this.btnMute = this.req('btn-mute') as HTMLButtonElement;

    this.targetCard = this.req('target-card');
    this.targetIcon = this.req('target-icon') as HTMLImageElement;
    this.targetBadge = this.req('target-badge');
    this.targetName = this.req('target-name');
    this.targetDesc = this.req('target-desc');
    this.targetClues = this.req('target-clues') as HTMLUListElement;
    this.feedbackBanner = this.req('feedback-banner');

    this.sliderDock = this.req('slider-dock');
    this.sliderInput = this.req('distance-slider') as HTMLInputElement;
    this.sliderDistReadout = this.req('slider-distance-readout');
    this.sliderRungReadout = this.req('slider-rung-readout');
    this.rungPillsContainer = this.req('rung-pills');
    this.btnLock = this.req('btn-lock') as HTMLButtonElement;

    this.wizardModal = this.req('wizard-modal');
    this.wizardEyebrow = this.req('wizard-eyebrow');
    this.wizardTitle = this.req('wizard-title');
    this.wizardBody = this.req('wizard-body');
    this.wizardCallouts = this.req('wizard-callouts');
    this.wizardActions = this.req('wizard-actions');

    this.glossaryModal = this.req('glossary-modal');
    this.glossaryList = this.req('glossary-list');
    this.btnCloseGlossary = this.req('btn-close-glossary') as HTMLButtonElement;

    this.summaryModal = this.req('summary-modal');
    this.summaryRank = this.req('summary-rank');
    this.summaryBody = this.req('summary-body');
    this.sumScore = this.req('sum-score');
    this.sumUncertainty = this.req('sum-uncertainty');
    this.sumAnchors = this.req('sum-anchors');
    this.summaryRungs = this.req('summary-rungs');
    this.btnPlayAgain = this.req('btn-play-again') as HTMLButtonElement;

    this.buildRungPills();
    this.buildGlossary();
    this.bindEvents();
  }

  private req(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing required HUD element: #${id}`);
    return el;
  }

  private buildRungPills(): void {
    this.rungPillsContainer.innerHTML = '';
    for (const rung of RUNGS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rung-pill-btn';
      btn.textContent = `${rung.id}. ${rung.shortName}`;
      btn.style.borderColor = rung.color;
      btn.addEventListener('click', () => this.callbacks.onSelectRungPill(rung.id));
      this.rungPillsContainer.appendChild(btn);
      this.rungPillButtons.set(rung.id, btn);
    }
  }

  private buildGlossary(): void {
    this.glossaryList.innerHTML = '';
    for (const item of GLOSSARY_TERMS) {
      const div = document.createElement('div');
      div.className = 'glossary-item';
      const rungTag = item.rungId ? ` • Rung ${item.rungId}` : '';
      div.innerHTML = `
        <div class="glossary-term">${item.term}<span style="color:#94a3b8;font-size:11px;font-weight:400">${rungTag}</span></div>
        <div class="glossary-def">${item.plainDefinition}</div>
        <div class="glossary-ex">Example: ${item.example}</div>
      `;
      this.glossaryList.appendChild(div);
    }
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => this.callbacks.onStart());
    this.btnTitleMute.addEventListener('click', () => this.callbacks.onToggleMute());
    this.btnMute.addEventListener('click', () => this.callbacks.onToggleMute());
    this.btnGlossary.addEventListener('click', () => this.callbacks.onOpenGlossary());
    this.btnCloseGlossary.addEventListener('click', () => this.callbacks.onCloseGlossary());
    this.btnPlayAgain.addEventListener('click', () => this.callbacks.onPlayAgain());
    this.btnLock.addEventListener('click', () => this.callbacks.onLockCalibration());

    this.sliderInput.addEventListener('input', () => {
      const val = parseFloat(this.sliderInput.value);
      this.callbacks.onSliderInput(val);
    });
  }

  public showTitle(stats: PersistentStats): void {
    this.titleScreen.classList.remove('hidden');
    this.topHud.classList.add('hidden');
    this.targetCard.classList.add('hidden');
    this.sliderDock.classList.add('hidden');
    this.wizardModal.classList.add('hidden');
    this.glossaryModal.classList.add('hidden');
    this.summaryModal.classList.add('hidden');

    if (stats.completions > 0) {
      this.titleBest.classList.remove('hidden');
      this.titleBest.textContent = `Best Score: ${stats.bestScore} • Best Cascade Error: ±${stats.lowestUncertainty.toFixed(1)}%`;
    } else {
      this.titleBest.classList.add('hidden');
    }
  }

  public showPlaying(): void {
    this.titleScreen.classList.add('hidden');
    this.summaryModal.classList.add('hidden');
    this.topHud.classList.remove('hidden');
    this.targetCard.classList.remove('hidden');
    this.sliderDock.classList.remove('hidden');
  }

  public updateMuteButton(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Audio: OFF' : 'Audio: ON';
    this.btnTitleMute.textContent = muted ? 'Sound: OFF' : 'Sound: ON';
  }

  public updateTelemetry(
    targetIndex: number,
    totalTargets: number,
    score: number,
    uncertainty: number,
    anchorsBridged: number,
    totalAnchors: number
  ): void {
    this.hudProgress.textContent = `${Math.min(targetIndex + 1, totalTargets)} / ${totalTargets}`;
    this.hudScore.textContent = score.toLocaleString();
    this.hudUncertainty.textContent = `±${uncertainty.toFixed(1)}%`;
    this.hudUncertainty.className =
      uncertainty > 12
        ? 'stat-value warn'
        : uncertainty > 5
          ? 'stat-value gold'
          : 'stat-value good';
    this.hudAnchors.textContent = `${anchorsBridged} / ${totalAnchors}`;
  }

  public updateTargetCard(target: CosmicTarget): void {
    this.targetCard.classList.toggle('anchor-mode', target.isAnchor);
    this.targetIcon.src = `assets/sprites/${target.iconKey}.png`;
    this.targetBadge.textContent = target.categoryLabel;
    this.targetName.textContent = target.name;
    this.targetDesc.textContent = target.description;

    this.targetClues.innerHTML = '';
    for (const clue of target.clues) {
      const li = document.createElement('li');
      li.className = 'clue-item';
      li.textContent = clue;
      this.targetClues.appendChild(li);
    }

    this.clearFeedback();
    this.btnLock.textContent = target.isAnchor ? 'LOCK ANCHOR BRIDGE' : 'LOCK CALIBRATION';
  }

  public updateSliderReadout(logLy: number, selectedRung: RungId): void {
    this.sliderInput.value = logLy.toFixed(2);
    const rung = getRungById(selectedRung);
    this.sliderDistReadout.textContent = formatLogLy(logLy);
    this.sliderRungReadout.textContent = rung.name;
    this.sliderRungReadout.style.color = rung.color;

    for (const [id, btn] of this.rungPillButtons.entries()) {
      const r = getRungById(id);
      const isActive = id === selectedRung;
      btn.classList.toggle('active', isActive);
      btn.style.background = isActive ? r.color : 'rgba(15, 23, 42, 0.85)';
      btn.style.borderColor = isActive ? '#ffffff' : r.color;
    }
  }

  public showFeedback(type: 'success' | 'error', title: string, message: string): void {
    this.feedbackBanner.className = `feedback-banner ${type}`;
    this.feedbackBanner.innerHTML = `<strong>${title}</strong>${message}`;
  }

  public clearFeedback(): void {
    this.feedbackBanner.className = 'feedback-banner hidden';
    this.feedbackBanner.innerHTML = '';
  }

  public setLockButtonMode(mode: 'lock' | 'next', isAnchor = false): void {
    if (mode === 'next') {
      this.btnLock.textContent = 'NEXT TARGET →';
    } else {
      this.btnLock.textContent = isAnchor ? 'LOCK ANCHOR BRIDGE' : 'LOCK CALIBRATION';
    }
  }

  private setGameplayHudVisible(visible: boolean): void {
    this.topHud.classList.toggle('hidden', !visible);
    this.targetCard.classList.toggle('hidden', !visible);
    this.sliderDock.classList.toggle('hidden', !visible);
  }

  public showTutorialStep(
    step: TutorialStep,
    stepIndex: number,
    totalSteps: number,
    onNext: () => void,
    onSkip: () => void
  ): void {
    this.setGameplayHudVisible(false);
    this.wizardEyebrow.textContent = step.badge;
    this.wizardTitle.textContent = step.title;
    this.wizardBody.textContent = step.body;

    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    const controlsTip = isCoarse
      ? 'Touch Controls: Drag the bottom slider or tap any rung on the ladder, then tap LOCK CALIBRATION.'
      : 'Controls: Drag the bottom slider, click any rung, or use Left/Right arrows + Space to lock.';

    this.wizardCallouts.innerHTML = `
      <div class="callout-box tool">
        <div class="callout-title">HOW TO PLAY</div>
        <div>${controlsTip}</div>
      </div>
    `;

    this.wizardActions.innerHTML = '';

    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'btn-secondary';
    skipBtn.textContent = 'Skip Tutorial';
    skipBtn.addEventListener('click', onSkip);
    this.wizardActions.appendChild(skipBtn);

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'btn-primary';
    nextBtn.textContent = stepIndex + 1 < totalSteps ? 'NEXT STEP →' : 'BEGIN MISSION';
    nextBtn.addEventListener('click', onNext);
    this.wizardActions.appendChild(nextBtn);

    this.wizardModal.classList.remove('hidden');
  }

  public showRungWizard(rung: RungDefinition, isAnchorIntro: boolean, onContinue: () => void): void {
    this.setGameplayHudVisible(false);
    this.wizardEyebrow.textContent = isAnchorIntro
      ? `ANCHOR BRIDGE • RUNG ${rung.id} UNLOCKED`
      : `NEW RUNG UNLOCKED • ${rung.scaleLabel}`;
    this.wizardTitle.textContent = rung.name;
    this.wizardBody.textContent = rung.wizardSummary;

    this.wizardCallouts.innerHTML = `
      <div class="callout-box">
        <div class="callout-title">HOW IT INTERLOCKS</div>
        <div>${rung.interlockNote}</div>
      </div>
      <div class="callout-box tool">
        <div class="callout-title">REAL-WORLD OBSERVATORY TOOL</div>
        <div>${rung.realWorldTool}</div>
      </div>
      <div class="callout-box vocab">
        <div class="callout-title">KEY TERM: ${rung.vocabTerm}</div>
        <div>${rung.vocabDefinition}</div>
      </div>
    `;

    this.wizardActions.innerHTML = '';
    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'btn-primary';
    okBtn.textContent = 'GOT IT — CALIBRATE!';
    okBtn.addEventListener('click', onContinue);
    this.wizardActions.appendChild(okBtn);

    this.wizardModal.classList.remove('hidden');
  }

  public hideWizard(): void {
    this.wizardModal.classList.add('hidden');
    this.setGameplayHudVisible(true);
  }

  public showGlossary(): void {
    this.setGameplayHudVisible(false);
    this.glossaryModal.classList.remove('hidden');
  }

  public hideGlossary(): void {
    this.glossaryModal.classList.add('hidden');
    this.setGameplayHudVisible(true);
  }

  public showSummary(
    score: number,
    uncertainty: number,
    anchorsBridged: number,
    totalAnchors: number,
    records: CalibrationRecord[]
  ): void {
    this.topHud.classList.add('hidden');
    this.targetCard.classList.add('hidden');
    this.sliderDock.classList.add('hidden');
    this.wizardModal.classList.add('hidden');
    this.glossaryModal.classList.add('hidden');

    let rank = 'Senior Observatory Metrologist';
    if (uncertainty <= 2.5 && score >= 1400) {
      rank = 'Master Cosmic Cartographer';
    } else if (uncertainty > 10) {
      rank = 'Apprentice Astrometrist';
    }

    this.summaryRank.textContent = rank;
    this.summaryBody.textContent =
      uncertainty <= 4
        ? 'Extraordinary precision! You locked every overlapping anchor galaxy and prevented measurement errors from cascading across billions of light-years.'
        : 'All 6 rungs of the Cosmic Distance Ladder are calibrated! Recalibrate again to tighten your Cascade Uncertainty even closer to ±1.0%.';

    this.sumScore.textContent = score.toLocaleString();
    this.sumUncertainty.textContent = `±${uncertainty.toFixed(1)}%`;
    this.sumAnchors.textContent = `${anchorsBridged} / ${totalAnchors}`;

    this.summaryRungs.innerHTML = '';
    for (const rung of RUNGS) {
      const rungRecs = records.filter((r) => r.rungId === rung.id);
      const names = rungRecs.map((r) => r.targetName).join(', ') || rung.subtitle;
      const div = document.createElement('div');
      div.className = 'summary-rung-badge';
      div.style.borderLeftColor = rung.color;
      div.innerHTML = `<strong>${rung.name}</strong><br><span style="color:#94a3b8;font-size:11px">${names}</span>`;
      this.summaryRungs.appendChild(div);
    }

    this.summaryModal.classList.remove('hidden');
  }
}
