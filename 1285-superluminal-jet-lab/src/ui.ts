import { GLOSSARY_ITEMS, MISSIONS, TUTORIAL_STEPS } from './content';
import type { ConceptCard, RelativisticMetrics, ToolId } from './types';

export interface UICallbacks {
  onStartLab: () => void;
  onAngleInput: (deg: number) => void;
  onBetaSelect: (beta: number) => void;
  onLaunch: () => void;
  onToggleSlowMo: () => void;
  onToggleTool: (tool: ToolId) => void;
  onToggleMute: () => void;
  onTutorialAction: () => void;
  onOpenGlossary: () => void;
  onCloseGlossary: () => void;
  onCloseConcept: () => void;
}

export class LabUI {
  private hudLayer: HTMLElement;
  private titleOverlay: HTMLElement;
  private conceptModal: HTMLElement;
  private glossaryModal: HTMLElement;
  private toastEl: HTMLElement;
  private toastTitle: HTMLElement;
  private toastMsg: HTMLElement;

  private valTrueSpeed: HTMLElement;
  private valAngle: HTMLElement;
  private valApparent: HTMLElement;
  private subApparent: HTMLElement;
  private valCompression: HTMLElement;
  private subCompression: HTMLElement;

  private angleSlider: HTMLInputElement;
  private sliderAngleReadout: HTMLElement;
  private btnBeta98: HTMLButtonElement;
  private btnBeta99: HTMLButtonElement;
  private btnLaunch: HTMLButtonElement;
  private btnSlowMo: HTMLButtonElement;
  private btnMute: HTMLButtonElement;

  private missionBanner: HTMLElement;
  private missionTag: HTMLElement;
  private missionText: HTMLElement;
  private missionHint: HTMLElement;
  private scoreBadge: HTMLElement;
  private btnTutorialAction: HTMLButtonElement;

  private toolButtons: Record<ToolId, HTMLButtonElement>;
  private toastTimeout: number | null = null;

  constructor(callbacks: UICallbacks) {
    this.hudLayer = this.req('hud-layer');
    this.titleOverlay = this.req('title-overlay');
    this.conceptModal = this.req('concept-modal');
    this.glossaryModal = this.req('glossary-modal');
    this.toastEl = this.req('milestone-toast');
    this.toastTitle = this.req('toast-title');
    this.toastMsg = this.req('toast-msg');

    this.valTrueSpeed = this.req('val-true-speed');
    this.valAngle = this.req('val-angle');
    this.valApparent = this.req('val-apparent');
    this.subApparent = this.req('sub-apparent');
    this.valCompression = this.req('val-compression');
    this.subCompression = this.req('sub-compression');

    this.angleSlider = this.req('angle-slider') as HTMLInputElement;
    this.sliderAngleReadout = this.req('slider-angle-readout');
    this.btnBeta98 = this.req('btn-beta-98') as HTMLButtonElement;
    this.btnBeta99 = this.req('btn-beta-99') as HTMLButtonElement;
    this.btnLaunch = this.req('btn-launch') as HTMLButtonElement;
    this.btnSlowMo = this.req('btn-slowmo') as HTMLButtonElement;
    this.btnMute = this.req('btn-mute') as HTMLButtonElement;

    this.missionBanner = this.req('mission-banner');
    this.missionTag = this.req('mission-tag');
    this.missionText = this.req('mission-text');
    this.missionHint = this.req('mission-hint');
    this.scoreBadge = this.req('score-badge');
    this.btnTutorialAction = this.req('btn-tutorial-action') as HTMLButtonElement;

    this.toolButtons = {
      skyPlane: this.req('tool-skyPlane') as HTMLButtonElement,
      wavefrontRuler: this.req('tool-wavefrontRuler') as HTMLButtonElement,
      beamingMeter: this.req('tool-beamingMeter') as HTMLButtonElement,
    };

    // Populate glossary once
    this.renderGlossary();

    // Wire events
    this.req('btn-start-lab').addEventListener('click', () => callbacks.onStartLab());
    this.angleSlider.addEventListener('input', () => {
      callbacks.onAngleInput(parseFloat(this.angleSlider.value));
    });
    this.btnBeta98.addEventListener('click', () => callbacks.onBetaSelect(0.98));
    this.btnBeta99.addEventListener('click', () => callbacks.onBetaSelect(0.99));
    this.btnLaunch.addEventListener('click', () => callbacks.onLaunch());
    this.btnSlowMo.addEventListener('click', () => callbacks.onToggleSlowMo());
    this.btnMute.addEventListener('click', () => callbacks.onToggleMute());
    this.btnTutorialAction.addEventListener('click', () => callbacks.onTutorialAction());

    this.req('btn-glossary').addEventListener('click', () => callbacks.onOpenGlossary());
    this.req('btn-glossary-close').addEventListener('click', () => callbacks.onCloseGlossary());
    this.req('btn-concept-close').addEventListener('click', () => callbacks.onCloseConcept());

    for (const id of ['skyPlane', 'wavefrontRuler', 'beamingMeter'] as ToolId[]) {
      this.toolButtons[id].addEventListener('click', () => callbacks.onToggleTool(id));
    }

    // Close modals when tapping backdrop
    this.glossaryModal.addEventListener('click', (e) => {
      if (e.target === this.glossaryModal) callbacks.onCloseGlossary();
    });
  }

  private req(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing required UI element #${id}`);
    return el;
  }

  private renderGlossary(): void {
    const container = this.req('glossary-list');
    container.innerHTML = '';
    for (const item of GLOSSARY_ITEMS) {
      const card = document.createElement('div');
      card.className = 'glossary-entry';

      const termRow = document.createElement('div');
      termRow.className = 'glossary-term';
      const termName = document.createElement('span');
      termName.textContent = item.term;
      termRow.appendChild(termName);

      if (item.symbol) {
        const sym = document.createElement('span');
        sym.className = 'glossary-symbol';
        sym.textContent = item.symbol;
        termRow.appendChild(sym);
      }

      const def = document.createElement('div');
      def.className = 'glossary-def';
      def.textContent = item.plainDefinition;

      const ex = document.createElement('div');
      ex.className = 'glossary-ex';
      ex.textContent = `Example: ${item.example}`;

      card.appendChild(termRow);
      card.appendChild(def);
      card.appendChild(ex);
      container.appendChild(card);
    }
  }

  public showTitle(hasSavedProgress: boolean): void {
    this.titleOverlay.classList.remove('hidden');
    this.hudLayer.classList.add('hidden');
    const startBtn = this.req('btn-start-lab');
    startBtn.textContent = hasSavedProgress ? 'CONTINUE LAB' : 'START LAB';
  }

  public showGameplay(): void {
    this.titleOverlay.classList.add('hidden');
    this.hudLayer.classList.remove('hidden');
  }

  public updateTelemetry(metrics: RelativisticMetrics): void {
    this.valTrueSpeed.textContent = `${metrics.beta.toFixed(2)}c`;
    this.valAngle.textContent = `${metrics.thetaDeg.toFixed(1)}°`;
    this.sliderAngleReadout.textContent = `${metrics.thetaDeg.toFixed(1)}°`;
    if (document.activeElement !== this.angleSlider) {
      this.angleSlider.value = metrics.thetaDeg.toFixed(1);
    }

    this.valApparent.textContent = `${metrics.betaApparent.toFixed(2)}c`;
    if (metrics.isSuperluminal) {
      this.valApparent.classList.add('superluminal');
      this.subApparent.textContent = 'Superluminal Illusion!';
    } else {
      this.valApparent.classList.remove('superluminal');
      this.subApparent.textContent = 'Subluminal (Normal)';
    }

    this.valCompression.textContent = `${metrics.compression.toFixed(1)}×`;
    this.subCompression.textContent = `Δt_obs = ${metrics.timeFactor.toFixed(2)} Δt_emit`;

    this.btnBeta98.classList.toggle('active', Math.abs(metrics.beta - 0.98) < 0.004);
    this.btnBeta99.classList.toggle('active', Math.abs(metrics.beta - 0.99) < 0.004);
  }

  public updateScore(score: number): void {
    this.scoreBadge.textContent = `${score} PTS`;
  }

  public updateSlowMo(isSlow: boolean): void {
    this.btnSlowMo.classList.toggle('active', isSlow);
    this.btnSlowMo.textContent = isSlow ? 'Slow-Mo: On' : 'Slow-Mo';
  }

  public updateMute(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Audio: Off' : 'Audio: On';
  }

  public updateTools(unlocked: Set<ToolId>, active: Set<ToolId>): void {
    const labels: Record<ToolId, string> = {
      skyPlane: 'Sky-Plane',
      wavefrontRuler: 'VLBI Ruler',
      beamingMeter: 'Beaming',
    };
    for (const id of ['skyPlane', 'wavefrontRuler', 'beamingMeter'] as ToolId[]) {
      const btn = this.toolButtons[id];
      const isUnlocked = unlocked.has(id);
      const isActive = active.has(id);
      btn.classList.toggle('locked', !isUnlocked);
      btn.classList.toggle('active', isUnlocked && isActive);
      btn.textContent = isUnlocked ? labels[id] : `🔒 ${labels[id]}`;
    }
  }

  public showTutorialStep(stepIndex: number): void {
    const step = TUTORIAL_STEPS[Math.min(stepIndex, TUTORIAL_STEPS.length - 1)];
    this.missionBanner.className = 'mission-banner tutorial';
    this.missionTag.textContent = step.title;
    this.missionText.textContent = step.instruction;
    this.missionHint.textContent = step.hint;
    this.missionHint.className = 'mission-hint';
    this.btnTutorialAction.classList.remove('hidden');
    this.btnTutorialAction.textContent =
      stepIndex >= TUTORIAL_STEPS.length - 1 ? 'Finish Tutorial' : 'Skip';
  }

  public showMission(missionIndex: number, completedCount: number): void {
    this.btnTutorialAction.classList.add('hidden');
    if (missionIndex >= MISSIONS.length) {
      this.missionBanner.className = 'mission-banner complete';
      this.missionTag.textContent = `ALL ${MISSIONS.length} MISSIONS COMPLETE · FREE OBSERVATORY`;
      this.missionText.textContent =
        'Experiment freely! Compare 0.98c vs. 0.99c jets, toggle all observatory tools, and explore how light-cone geometry creates apparent superluminal motion.';
      this.missionHint.classList.add('hidden');
      return;
    }

    const m = MISSIONS[missionIndex];
    this.missionBanner.className = 'mission-banner';
    this.missionTag.textContent = `${m.code} (${completedCount}/${MISSIONS.length}) · ${m.title}`;
    this.missionText.textContent = m.objective;
    this.missionHint.textContent = m.brief;
    this.missionHint.className = 'mission-hint';
  }

  public showMissionFeedback(message: string, isSuccess: boolean): void {
    this.missionHint.textContent = message;
    this.missionHint.className = isSuccess ? 'mission-hint success' : 'mission-hint';
  }

  public showConcept(card: ConceptCard): void {
    this.req('concept-tag').textContent = card.tag;
    this.req('concept-title').textContent = card.title;
    this.req('concept-summary').textContent = card.summary;
    this.req('concept-analogy').textContent = card.analogy;
    this.req('concept-formula-label').textContent = card.formulaLabel;
    this.req('concept-formula-text').textContent = card.formulaText;
    this.conceptModal.classList.remove('hidden');
  }

  public hideConcept(): void {
    this.conceptModal.classList.add('hidden');
  }

  public isConceptOpen(): boolean {
    return !this.conceptModal.classList.contains('hidden');
  }

  public showGlossary(): void {
    this.glossaryModal.classList.remove('hidden');
  }

  public hideGlossary(): void {
    this.glossaryModal.classList.add('hidden');
  }

  public showToast(title: string, message: string): void {
    this.toastTitle.textContent = title;
    this.toastMsg.textContent = message;
    this.toastEl.classList.add('visible');
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
    }
    this.toastTimeout = window.setTimeout(() => {
      this.toastEl.classList.remove('visible');
      this.toastTimeout = null;
    }, 3600);
  }
}
