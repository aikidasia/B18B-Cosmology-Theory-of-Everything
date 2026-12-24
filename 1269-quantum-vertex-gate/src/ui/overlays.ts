import { FAMILY_COLORS, FUNDAMENTAL_17, PARTICLES } from '../data/particles';
import { STAGES } from '../data/stages';
import {
  ConservationViolation,
  CuratorLogEntry,
  ParticleId,
  StageDef,
  WizardSlide,
} from '../types';

export interface OverlayCallbacks {
  onStart: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onClearMismatch: () => void;
  onClearAllSlots: () => void;
  onWizardDone: () => void;
  onNextStage: () => void;
  onReplayStage: () => void;
  onSelectStage: (stageId: number) => void;
  onOpenGlossary: () => void;
  onCloseGlossary: () => void;
  onOpenLog: () => void;
  onCloseLog: () => void;
}

export class OverlayController {
  private cb: OverlayCallbacks;

  // Root screens / panels
  private titleOverlay: HTMLElement;
  private hudBar: HTMLElement;
  private hudStageName: HTMLElement;
  private hudProgress: HTMLElement;
  private hudMass: HTMLElement;
  private hudScore: HTMLElement;
  private btnPause: HTMLButtonElement;
  private btnMute: HTMLButtonElement;
  private btnClearSlots: HTMLButtonElement;

  private tutorialStrip: HTMLElement;
  private conservationBanner: HTMLElement;
  private consHeadline: HTMLElement;
  private consBody: HTMLElement;
  private consHint: HTMLElement;

  private wizardModal: HTMLElement;
  private wizardBadge: HTMLElement;
  private wizardTitle: HTMLElement;
  private wizardBody: HTMLElement;
  private wizardFormula: HTMLElement;
  private wizardRealWorld: HTMLElement;
  private wizardBtn: HTMLButtonElement;
  private wizardSlides: WizardSlide[] = [];
  private wizardIdx = 0;
  private wizardIsStageClear = false;

  private glossaryModal: HTMLElement;
  private glossaryGrid: HTMLElement;
  private glossaryDetail: HTMLElement;

  private logModal: HTMLElement;
  private logList: HTMLElement;
  private stageGrid: HTMLElement;

  private selectedGlossaryId: ParticleId = 'u';

  constructor(cb: OverlayCallbacks) {
    this.cb = cb;

    this.titleOverlay = this.el('title-overlay');
    this.hudBar = this.el('hud-bar');
    this.hudStageName = this.el('hud-stage');
    this.hudProgress = this.el('hud-progress');
    this.hudMass = this.el('hud-mass');
    this.hudScore = this.el('hud-score');
    this.btnPause = this.el('btn-pause') as HTMLButtonElement;
    this.btnMute = this.el('btn-mute') as HTMLButtonElement;
    this.btnClearSlots = this.el('btn-clear-slots') as HTMLButtonElement;

    this.tutorialStrip = this.el('tutorial-strip');
    this.conservationBanner = this.el('conservation-banner');
    this.consHeadline = this.el('cons-headline');
    this.consBody = this.el('cons-body');
    this.consHint = this.el('cons-hint');

    this.wizardModal = this.el('wizard-modal');
    this.wizardBadge = this.el('wizard-badge');
    this.wizardTitle = this.el('wizard-title');
    this.wizardBody = this.el('wizard-body');
    this.wizardFormula = this.el('wizard-formula');
    this.wizardRealWorld = this.el('wizard-realworld');
    this.wizardBtn = this.el('wizard-next-btn') as HTMLButtonElement;

    this.glossaryModal = this.el('glossary-modal');
    this.glossaryGrid = this.el('glossary-grid');
    this.glossaryDetail = this.el('glossary-detail');

    this.logModal = this.el('log-modal');
    this.logList = this.el('log-list');
    this.stageGrid = this.el('stage-grid');

    this.bindEvents();
  }

  private el(id: string): HTMLElement {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing DOM element #${id}`);
    return node;
  }

  private bindEvents(): void {
    this.el('btn-start').addEventListener('click', () => this.cb.onStart());
    this.btnPause.addEventListener('click', () => this.cb.onTogglePause());
    this.btnMute.addEventListener('click', () => this.cb.onToggleMute());
    this.btnClearSlots.addEventListener('click', () => this.cb.onClearAllSlots());
    this.el('btn-glossary').addEventListener('click', () => this.cb.onOpenGlossary());
    this.el('btn-log').addEventListener('click', () => this.cb.onOpenLog());

    this.el('btn-fix-mismatch').addEventListener('click', () => this.cb.onClearMismatch());

    this.wizardBtn.addEventListener('click', () => {
      if (this.wizardIdx < this.wizardSlides.length - 1) {
        this.wizardIdx++;
        this.renderWizardSlide();
      } else {
        this.hideWizard();
        if (this.wizardIsStageClear) {
          this.cb.onNextStage();
        } else {
          this.cb.onWizardDone();
        }
      }
    });

    this.el('btn-close-glossary').addEventListener('click', () => this.cb.onCloseGlossary());
    this.el('btn-close-log').addEventListener('click', () => this.cb.onCloseLog());
  }

  setTitleVisible(visible: boolean): void {
    this.titleOverlay.classList.toggle('hidden', !visible);
    this.hudBar.classList.toggle('hidden', visible);
  }

  updateHud(params: {
    stage: StageDef;
    progress: number;
    massU: number;
    score: number;
    paused: boolean;
    muted: boolean;
    hasFilledSlots: boolean;
  }): void {
    this.hudStageName.textContent = `S${params.stage.id}: ${params.stage.shortTitle}`;
    this.hudProgress.textContent = `${params.progress}/${params.stage.targetCompletions}`;
    this.hudMass.textContent = `${params.massU} u`;
    this.hudScore.textContent = `${params.score}`;
    this.btnPause.textContent = params.paused ? 'Play' : 'Pause';
    this.btnMute.textContent = params.muted ? 'Audio: Off' : 'Audio: On';
    this.btnClearSlots.disabled = !params.hasFilledSlots;
  }

  setTutorialTip(text: string | null): void {
    if (!text) {
      this.tutorialStrip.classList.add('hidden');
      return;
    }
    this.tutorialStrip.textContent = text;
    this.tutorialStrip.classList.remove('hidden');
  }

  showConservationPause(violation: ConservationViolation | null): void {
    if (!violation) {
      this.conservationBanner.classList.add('hidden');
      return;
    }
    this.consHeadline.textContent = violation.headline;
    this.consBody.textContent = violation.explanation;
    this.consHint.textContent = violation.fixHint;
    this.conservationBanner.classList.remove('hidden');
  }

  showWizard(slides: WizardSlide[], isStageClear = false): void {
    this.wizardSlides = slides;
    this.wizardIdx = 0;
    this.wizardIsStageClear = isStageClear;
    this.renderWizardSlide();
    this.hudBar.classList.add('hidden');
    this.tutorialStrip.classList.add('hidden');
    this.wizardModal.classList.remove('hidden');
  }

  hideWizard(): void {
    this.wizardModal.classList.add('hidden');
    if (this.titleOverlay.classList.contains('hidden')) {
      this.hudBar.classList.remove('hidden');
    }
  }

  isWizardOpen(): boolean {
    return !this.wizardModal.classList.contains('hidden');
  }

  private renderWizardSlide(): void {
    const slide = this.wizardSlides[this.wizardIdx];
    if (!slide) return;
    this.wizardBadge.textContent = slide.badge;
    this.wizardTitle.textContent = slide.title;
    this.wizardBody.textContent = slide.body;

    if (slide.formula) {
      this.wizardFormula.textContent = slide.formula;
      this.wizardFormula.classList.remove('hidden');
    } else {
      this.wizardFormula.classList.add('hidden');
    }

    if (slide.realWorld) {
      this.wizardRealWorld.textContent = slide.realWorld;
      this.wizardRealWorld.classList.remove('hidden');
    } else {
      this.wizardRealWorld.classList.add('hidden');
    }

    const isLast = this.wizardIdx >= this.wizardSlides.length - 1;
    if (!isLast) {
      this.wizardBtn.textContent = 'Next →';
    } else if (this.wizardIsStageClear) {
      this.wizardBtn.textContent = 'Continue to Next Stage →';
    } else {
      this.wizardBtn.textContent = 'Start Curating';
    }
  }

  openGlossary(unlocked: Set<ParticleId>): void {
    this.renderGlossary(unlocked);
    this.glossaryModal.classList.remove('hidden');
  }

  closeGlossary(): void {
    this.glossaryModal.classList.add('hidden');
  }

  isGlossaryOpen(): boolean {
    return !this.glossaryModal.classList.contains('hidden');
  }

  private renderGlossary(unlocked: Set<ParticleId>): void {
    this.glossaryGrid.innerHTML = '';

    // Build 4x5 Standard Model periodic table grid
    const gridCells: (ParticleId | null)[][] = Array.from({ length: 4 }, () =>
      Array.from({ length: 5 }, () => null),
    );
    for (const id of FUNDAMENTAL_17) {
      const pos = PARTICLES[id].tablePos;
      if (pos) gridCells[pos.row][pos.col] = id;
    }

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 5; c++) {
        const id = gridCells[r][c];
        const cell = document.createElement('button');
        cell.type = 'button';
        if (!id) {
          cell.className = 'sm-tile sm-empty';
          cell.disabled = true;
          this.glossaryGrid.appendChild(cell);
          continue;
        }
        const def = PARTICLES[id];
        const isUnlocked = unlocked.has(id);
        const pal = FAMILY_COLORS[def.family];
        cell.className = `sm-tile ${isUnlocked ? 'unlocked' : 'locked'} ${this.selectedGlossaryId === id ? 'selected' : ''}`;
        cell.style.borderColor = isUnlocked ? pal.border : 'rgba(148,163,184,0.22)';
        cell.style.background = isUnlocked ? pal.fill : 'rgba(15,23,42,0.55)';
        cell.innerHTML = `
          <span class="sm-charge" style="color:${isUnlocked ? pal.badge : '#64748b'}">${def.chargeLabel}</span>
          <span class="sm-sym" style="color:${isUnlocked ? pal.text : '#64748b'}">${isUnlocked ? def.symbol : '?'}</span>
          <span class="sm-name">${isUnlocked ? def.name.split(' ')[0] : `Stage ${def.unlockStage}`}</span>
        `;
        cell.addEventListener('click', () => {
          this.selectedGlossaryId = id;
          this.renderGlossary(unlocked);
        });
        this.glossaryGrid.appendChild(cell);
      }
    }

    // Detail card for selected particle
    const sel = PARTICLES[this.selectedGlossaryId];
    const isSelUnlocked = unlocked.has(this.selectedGlossaryId);
    const pal = FAMILY_COLORS[sel.family];
    if (isSelUnlocked) {
      this.glossaryDetail.innerHTML = `
        <div class="detail-head">
          <span class="detail-pill" style="border-color:${pal.border};color:${pal.text};background:${pal.fill}">${sel.symbol}</span>
          <div>
            <h4>${sel.name} <span class="detail-fam">(${sel.family.toUpperCase()})</span></h4>
            <p class="detail-stats">Charge: <strong>${sel.chargeLabel}</strong> • Mass: <strong>${sel.massLabel}</strong> • Spin: <strong>${sel.spinLabel}</strong> • Lepton #: <strong>${sel.leptonNumber}</strong></p>
          </div>
        </div>
        <p class="detail-summary">${sel.summary}</p>
        <p class="detail-real"><strong>Real World:</strong> ${sel.realWorld}</p>
      `;
    } else {
      this.glossaryDetail.innerHTML = `
        <h4>Locked Fundamental Field</h4>
        <p class="detail-summary">Reach <strong>Stage ${sel.unlockStage}</strong> by clearing atomic mass milestones to unlock this particle in your Standard Model Periodic Table!</p>
      `;
    }
  }

  openLog(entries: CuratorLogEntry[], currentStage: number, highestStage: number): void {
    this.logList.innerHTML = '';
    if (entries.length === 0) {
      this.logList.innerHTML =
        '<div class="log-empty">No detector events recorded yet. Assemble your first valid Feynman vertex!</div>';
    } else {
      for (const e of entries.slice(0, 14)) {
        const row = document.createElement('div');
        row.className = 'log-row';
        row.innerHTML = `
          <span class="log-sym">${e.resultSymbol}</span>
          <div class="log-info">
            <div class="log-title">${e.resultName} <span class="log-mass">+${e.massGainU} u</span></div>
            <div class="log-note">${e.detectorNote}</div>
          </div>
        `;
        this.logList.appendChild(row);
      }
    }

    this.stageGrid.innerHTML = '';
    for (const s of STAGES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const unlocked = s.id <= highestStage;
      btn.className = `stage-chip ${s.id === currentStage ? 'active' : ''} ${unlocked ? '' : 'locked'}`;
      btn.disabled = !unlocked;
      btn.innerHTML = `<strong>S${s.id}</strong><span>${s.shortTitle}</span>`;
      btn.addEventListener('click', () => {
        this.closeLog();
        this.cb.onSelectStage(s.id);
      });
      this.stageGrid.appendChild(btn);
    }

    this.logModal.classList.remove('hidden');
  }

  closeLog(): void {
    this.logModal.classList.add('hidden');
  }

  isLogOpen(): boolean {
    return !this.logModal.classList.contains('hidden');
  }
}
