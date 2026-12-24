import { GLOSSARY_ENTRIES, TUTORIAL_STEPS } from './glossary';
import { GlossaryEntry, LevelConfig, ToolMode } from './types';

export interface UICallbacks {
  onStart: () => void;
  onSelectTool: (tool: ToolMode) => void;
  onToggleHubble: () => void;
  onClear: () => void;
  onValidate: () => void;
  onToggleMute: () => void;
  onNextTutorial: () => void;
  onSkipTutorial: () => void;
  onNextSector: () => void;
  onStayInSector: () => void;
  onPopupOpened?: () => void;
}

export class CosmographyUI {
  private titleOverlay: HTMLElement;
  private uiRoot: HTMLElement;
  private hudSectorCode: HTMLElement;
  private hudSectorName: HTMLElement;
  private hudSectorSub: HTMLElement;
  private hudAccValue: HTMLElement;
  private hudAccFill: HTMLElement;
  private hudAccTarget: HTMLElement;

  private btnStart: HTMLButtonElement;
  private btnGlossary: HTMLButtonElement;
  private btnMute: HTMLButtonElement;
  private btnToolDraw: HTMLButtonElement;
  private btnToolErase: HTMLButtonElement;
  private btnToolProbe: HTMLButtonElement;
  private btnHubble: HTMLButtonElement;
  private dockSepHubble: HTMLElement;
  private btnClear: HTMLButtonElement;
  private btnValidate: HTMLButtonElement;

  private tutorialBanner: HTMLElement;
  private tutBadge: HTMLElement;
  private tutTitle: HTMLElement;
  private tutBody: HTMLElement;
  private tutHint: HTMLElement;
  private btnTutNext: HTMLButtonElement;
  private btnTutSkip: HTMLButtonElement;

  private feedbackToast: HTMLElement;
  private toastTimer: number | null = null;

  private conceptModal: HTMLElement;
  private conceptTag: HTMLElement;
  private conceptTitle: HTMLElement;
  private conceptSummary: HTMLElement;
  private conceptAnalogy: HTMLElement;
  private conceptReal: HTMLElement;
  private btnConceptClose: HTMLButtonElement;

  private glossaryModal: HTMLElement;
  private glossaryList: HTMLElement;
  private btnGlossaryClose: HTMLButtonElement;

  private completeModal: HTMLElement;
  private completeTag: HTMLElement;
  private completeTitle: HTMLElement;
  private completeScore: HTMLElement;
  private completeFact: HTMLElement;
  private btnCompleteNext: HTMLButtonElement;
  private btnCompleteStay: HTMLButtonElement;

  private callbacks: UICallbacks;

  constructor(callbacks: UICallbacks) {
    this.callbacks = callbacks;

    this.titleOverlay = this.el('title-overlay');
    this.uiRoot = this.el('ui-root');
    this.hudSectorCode = this.el('hud-sector-code');
    this.hudSectorName = this.el('hud-sector-name');
    this.hudSectorSub = this.el('hud-sector-sub');
    this.hudAccValue = this.el('hud-acc-value');
    this.hudAccFill = this.el('hud-acc-fill');
    this.hudAccTarget = this.el('hud-acc-target');

    this.btnStart = this.el('btn-start') as HTMLButtonElement;
    this.btnGlossary = this.el('btn-glossary') as HTMLButtonElement;
    this.btnMute = this.el('btn-mute') as HTMLButtonElement;
    this.btnToolDraw = this.el('btn-tool-draw') as HTMLButtonElement;
    this.btnToolErase = this.el('btn-tool-erase') as HTMLButtonElement;
    this.btnToolProbe = this.el('btn-tool-probe') as HTMLButtonElement;
    this.btnHubble = this.el('btn-hubble') as HTMLButtonElement;
    this.dockSepHubble = this.el('dock-sep-hubble');
    this.btnClear = this.el('btn-clear') as HTMLButtonElement;
    this.btnValidate = this.el('btn-validate') as HTMLButtonElement;

    this.tutorialBanner = this.el('tutorial-banner');
    this.tutBadge = this.el('tut-badge');
    this.tutTitle = this.el('tut-title');
    this.tutBody = this.el('tut-body');
    this.tutHint = this.el('tut-hint');
    this.btnTutNext = this.el('btn-tut-next') as HTMLButtonElement;
    this.btnTutSkip = this.el('btn-tut-skip') as HTMLButtonElement;

    this.feedbackToast = this.el('feedback-toast');

    this.conceptModal = this.el('concept-modal');
    this.conceptTag = this.el('concept-tag');
    this.conceptTitle = this.el('concept-title');
    this.conceptSummary = this.el('concept-summary');
    this.conceptAnalogy = this.el('concept-analogy');
    this.conceptReal = this.el('concept-real');
    this.btnConceptClose = this.el('btn-concept-close') as HTMLButtonElement;

    this.glossaryModal = this.el('glossary-modal');
    this.glossaryList = this.el('glossary-list');
    this.btnGlossaryClose = this.el('btn-glossary-close') as HTMLButtonElement;

    this.completeModal = this.el('complete-modal');
    this.completeTag = this.el('complete-tag');
    this.completeTitle = this.el('complete-title');
    this.completeScore = this.el('complete-score');
    this.completeFact = this.el('complete-fact');
    this.btnCompleteNext = this.el('btn-complete-next') as HTMLButtonElement;
    this.btnCompleteStay = this.el('btn-complete-stay') as HTMLButtonElement;

    this.bindEvents();
  }

  private el(id: string): HTMLElement {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing required UI element #${id}`);
    return node;
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => this.callbacks.onStart());
    this.btnToolDraw.addEventListener('click', () => this.callbacks.onSelectTool('draw'));
    this.btnToolErase.addEventListener('click', () => this.callbacks.onSelectTool('erase'));
    this.btnToolProbe.addEventListener('click', () => this.callbacks.onSelectTool('probe'));
    this.btnHubble.addEventListener('click', () => this.callbacks.onToggleHubble());
    this.btnClear.addEventListener('click', () => this.callbacks.onClear());
    this.btnValidate.addEventListener('click', () => this.callbacks.onValidate());
    this.btnMute.addEventListener('click', () => this.callbacks.onToggleMute());

    this.btnTutNext.addEventListener('click', () => this.callbacks.onNextTutorial());
    this.btnTutSkip.addEventListener('click', () => this.callbacks.onSkipTutorial());

    this.btnConceptClose.addEventListener('click', () => this.hideConceptPopup());
    this.btnGlossaryClose.addEventListener('click', () => this.hideGlossary());
    this.btnCompleteNext.addEventListener('click', () => {
      this.hideCompleteModal();
      this.callbacks.onNextSector();
    });
    this.btnCompleteStay.addEventListener('click', () => {
      this.hideCompleteModal();
      this.callbacks.onStayInSector();
    });

    // Close glossary/concept on backdrop click
    this.glossaryModal.addEventListener('click', (e) => {
      if (e.target === this.glossaryModal) this.hideGlossary();
    });
    this.conceptModal.addEventListener('click', (e) => {
      if (e.target === this.conceptModal) this.hideConceptPopup();
    });
  }

  bindGlossaryButton(onOpen: () => void): void {
    this.btnGlossary.addEventListener('click', onOpen);
  }

  showTitleScreen(show: boolean): void {
    this.titleOverlay.classList.toggle('hidden', !show);
    this.uiRoot.classList.toggle('hidden', show);
  }

  updateLevelHeader(level: LevelConfig): void {
    this.hudSectorCode.textContent = level.code;
    this.hudSectorName.textContent = level.name;
    this.hudSectorSub.textContent = level.subtitle;
    this.hudAccTarget.style.left = `${level.targetAccuracy}%`;

    this.btnToolProbe.classList.toggle('hidden', !level.probeUnlocked);
    this.btnHubble.classList.toggle('hidden', !level.hubbleUnlocked);
    this.dockSepHubble.classList.toggle('hidden', !level.hubbleUnlocked);
  }

  updateAccuracy(accuracy: number, target: number): void {
    this.hudAccValue.textContent = `${accuracy}% / ${target}%`;
    this.hudAccFill.style.width = `${Math.max(0, Math.min(100, accuracy))}%`;
    this.hudAccValue.style.color = accuracy >= target ? '#4ADE80' : '#72EFDD';
  }

  updateToolSelection(tool: ToolMode): void {
    this.btnToolDraw.classList.toggle('active', tool === 'draw');
    this.btnToolErase.classList.toggle('active', tool === 'erase');
    this.btnToolProbe.classList.toggle('active', tool === 'probe');
  }

  updateHubbleButton(subtracted: boolean, unlocked: boolean): void {
    if (!unlocked) return;
    this.btnHubble.textContent = subtracted
      ? 'Hubble Subtracted: ON'
      : 'Subtract Hubble Flow';
    this.btnHubble.classList.toggle('hubble-on', subtracted);
    this.btnHubble.classList.toggle('hubble-warn', !subtracted);
  }

  updateMuteButton(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
  }

  updateTutorial(active: boolean, stepIndex: number): void {
    if (!active || stepIndex < 0 || stepIndex >= TUTORIAL_STEPS.length) {
      this.tutorialBanner.classList.add('hidden');
      this.btnValidate.classList.remove('hubble-warn');
      return;
    }

    const step = TUTORIAL_STEPS[stepIndex];
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    this.tutorialBanner.classList.remove('hidden');
    this.tutBadge.textContent = step.badge;
    this.tutTitle.textContent = step.title;
    this.tutBody.textContent = isTouch
      ? step.body.replace('Click and drag (or touch and drag)', 'Touch and drag')
      : step.body;
    this.tutHint.textContent = step.actionHint;

    this.btnTutNext.textContent =
      stepIndex === TUTORIAL_STEPS.length - 1 ? 'Got It' : 'Next Step';
    this.btnValidate.classList.toggle('hubble-warn', step.highlightElement === 'btn-validate');
  }

  showToast(message: string, durationMs = 4400): void {
    this.feedbackToast.textContent = message;
    this.feedbackToast.classList.remove('hidden');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.feedbackToast.classList.add('hidden');
      this.toastTimer = null;
    }, durationMs);
  }

  hideToast(): void {
    this.feedbackToast.classList.add('hidden');
  }

  showConceptPopup(entry: GlossaryEntry): void {
    this.conceptTag.textContent = `NEW CONCEPT • ${entry.shortTag}`;
    this.conceptTag.className = `modal-tag ${entry.accent}`;
    this.conceptTitle.textContent = entry.term;
    this.conceptSummary.textContent = entry.summary;
    this.conceptAnalogy.textContent = entry.analogy;
    this.conceptReal.textContent = entry.realWorld;
    this.conceptModal.classList.remove('hidden');
    this.callbacks.onPopupOpened?.();
  }

  hideConceptPopup(): void {
    this.conceptModal.classList.add('hidden');
  }

  showGlossary(unlockedIds: Set<string>): void {
    this.glossaryList.innerHTML = '';
    for (const entry of GLOSSARY_ENTRIES) {
      const unlocked = unlockedIds.has(entry.id);
      const item = document.createElement('div');
      item.className = `glossary-item${unlocked ? '' : ' locked'}`;

      const head = document.createElement('div');
      head.className = 'glossary-item-head';

      const termEl = document.createElement('span');
      termEl.className = 'glossary-term';
      termEl.textContent = entry.term;

      const chipEl = document.createElement('span');
      chipEl.className = `glossary-chip ${entry.accent}`;
      chipEl.textContent = unlocked
        ? entry.shortTag
        : `Unlocks in Sector 0${entry.unlockSector}`;

      head.appendChild(termEl);
      head.appendChild(chipEl);
      item.appendChild(head);

      if (unlocked) {
        const desc = document.createElement('p');
        desc.className = 'glossary-desc';
        desc.textContent = entry.summary;
        const ana = document.createElement('p');
        ana.className = 'glossary-analogy';
        ana.textContent = `Analogy: ${entry.analogy}`;
        item.appendChild(desc);
        item.appendChild(ana);
      } else {
        const lockedP = document.createElement('p');
        lockedP.className = 'glossary-desc';
        lockedP.textContent = 'Continue mapping cosmic sectors to unlock this cosmography field entry.';
        item.appendChild(lockedP);
      }

      this.glossaryList.appendChild(item);
    }

    this.glossaryModal.classList.remove('hidden');
  }

  hideGlossary(): void {
    this.glossaryModal.classList.add('hidden');
  }

  showCompleteModal(level: LevelConfig, accuracy: number, isFinalLevel: boolean): void {
    this.completeTag.textContent = `${level.code} VERIFIED`;
    this.completeTitle.textContent = isFinalLevel
      ? 'Full Laniakea Supercluster Mapped!'
      : `${level.name} Cleared!`;
    this.completeScore.textContent = `${accuracy}%`;
    this.completeFact.textContent = level.completionFact;
    this.btnCompleteNext.textContent = isFinalLevel ? 'Replay From Sector 01' : 'Next Sector';
    this.completeModal.classList.remove('hidden');
  }

  hideCompleteModal(): void {
    this.completeModal.classList.add('hidden');
  }

  isAnyModalOpen(): boolean {
    return (
      !this.conceptModal.classList.contains('hidden') ||
      !this.glossaryModal.classList.contains('hidden') ||
      !this.completeModal.classList.contains('hidden')
    );
  }
}
