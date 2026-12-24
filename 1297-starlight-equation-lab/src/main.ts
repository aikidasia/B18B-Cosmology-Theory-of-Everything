import { labAudio } from './audio';
import { getAstronomerRank, MISSIONS } from './missions';
import { TelescopePlotRenderer } from './plotRenderer';
import { ObservatoryStarfield } from './starfield';
import { bindLabAutoSave, DEFAULT_SAVE, loadLabSave, persistLabSave } from './storage';
import type { FormulaNode, GameHandle, GameStateSnapshot, MissionDef, SaveState } from './types';

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing required DOM element #${id}`);
  return el as T;
}

class StarlightEquationLab {
  private starfield: ObservatoryStarfield;
  private plotRenderer: TelescopePlotRenderer;

  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private save: SaveState = structuredClone(DEFAULT_SAVE);
  private currentMissionIndex = 0;
  private filledSlots: Record<string, string | null> = {};
  private slotStatus: Record<string, 'neutral' | 'correct' | 'incorrect'> = {};
  private selectedChipId: string | null = null;
  private missionSolved = false;
  private tutorialStep = 1; // 1: pick chip, 2: place in slot, 3: press compute, 0: done
  private conceptModalOpen = false;
  private passportModalOpen = false;
  private paused = false;

  // Pointer drag state
  private draggingChipId: string | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;

  // DOM refs
  private titleScreen = byId<HTMLElement>('title-screen');
  private labShell = byId<HTMLElement>('lab-shell');
  private btnStart = byId<HTMLButtonElement>('btn-start');
  private missionTabsEl = byId<HTMLElement>('mission-tabs');
  private headerStampsEl = byId<HTMLElement>('header-stamps');
  private passportCountEl = byId<HTMLElement>('passport-count');
  private btnPassport = byId<HTMLButtonElement>('btn-passport');
  private btnConcept = byId<HTMLButtonElement>('btn-concept');
  private btnMute = byId<HTMLButtonElement>('btn-mute');
  private tutorialBanner = byId<HTMLElement>('tutorial-banner');
  private tutorialStepBadge = byId<HTMLElement>('tutorial-step-badge');
  private tutorialText = byId<HTMLElement>('tutorial-text');
  private btnTutorialSkip = byId<HTMLButtonElement>('btn-tutorial-skip');

  private plotTitleEl = byId<HTMLElement>('plot-title');
  private targetReadoutEl = byId<HTMLElement>('target-readout');
  private plotHoverBadge = byId<HTMLElement>('plot-hover-badge');
  private chipsTrayEl = byId<HTMLElement>('chips-tray');
  private chipsInstructionEl = byId<HTMLElement>('chips-instruction');

  private eqTitleEl = byId<HTMLElement>('eq-title');
  private missionGoalPill = byId<HTMLElement>('mission-goal-pill');
  private missionPromptEl = byId<HTMLElement>('mission-prompt');
  private eqSymbolicEl = byId<HTMLElement>('equation-symbolic');
  private eqSlotsRowEl = byId<HTMLElement>('equation-slots-row');
  private tipBoxEl = byId<HTMLElement>('tip-box');
  private tipIconEl = byId<HTMLElement>('tip-icon');
  private tipContentEl = byId<HTMLElement>('tip-content');
  private btnClear = byId<HTMLButtonElement>('btn-clear');
  private btnCompute = byId<HTMLButtonElement>('btn-compute');

  private resultCard = byId<HTMLElement>('result-card');
  private resultStampImg = byId<HTMLImageElement>('result-stamp-img');
  private resultValueEl = byId<HTMLElement>('result-value');
  private resultMathEl = byId<HTMLElement>('result-math');
  private resultInsightEl = byId<HTMLElement>('result-insight');
  private stampEarnedTag = byId<HTMLElement>('stamp-earned-tag');
  private btnNextMission = byId<HTMLButtonElement>('btn-next-mission');

  private conceptModal = byId<HTMLElement>('concept-modal');
  private conceptEyebrow = byId<HTMLElement>('concept-modal-eyebrow');
  private conceptTitle = byId<HTMLElement>('concept-modal-title');
  private conceptFormulaBanner = byId<HTMLElement>('concept-formula-banner');
  private conceptBody = byId<HTMLElement>('concept-modal-body');
  private conceptGlossary = byId<HTMLElement>('concept-glossary');
  private btnConceptClose = byId<HTMLButtonElement>('btn-concept-close');

  private passportModal = byId<HTMLElement>('passport-modal');
  private passportRankEl = byId<HTMLElement>('passport-rank');
  private passportGridEl = byId<HTMLElement>('passport-grid');
  private btnPassportClose = byId<HTMLButtonElement>('btn-passport-close');
  private btnResetProgress = byId<HTMLButtonElement>('btn-reset-progress');
  private dragGhost = byId<HTMLElement>('drag-ghost');

  private lastFrameTs = 0;

  constructor() {
    this.starfield = new ObservatoryStarfield(byId<HTMLCanvasElement>('starfield-canvas'));
    this.plotRenderer = new TelescopePlotRenderer(
      byId<HTMLCanvasElement>('plot-canvas'),
      (chipId) => this.handlePlotNodeClick(chipId),
      (info) => {
        if (info) {
          this.plotHoverBadge.textContent = `${info.chip.label}: ${info.chip.valueText} — ${info.chip.plotHint}`;
          this.plotHoverBadge.classList.remove('hidden');
        } else {
          this.plotHoverBadge.classList.add('hidden');
        }
      },
    );

    this.adaptTouchCopy();
    this.bindEvents();
    this.exposeWindowHandle();
    void this.initAsync();

    this.lastFrameTs = performance.now();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  private async initAsync(): Promise<void> {
    void labAudio.preload();
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if fonts API unavailable
    }
    this.save = await loadLabSave();
    this.currentMissionIndex = this.save.currentMissionIndex;
    this.tutorialStep = this.save.tutorialDone ? 0 : 1;
    this.updateMuteIcon();
    this.renderHeaderStamps();
    bindLabAutoSave(() => ({ ...this.save, currentMissionIndex: this.currentMissionIndex }));
  }

  private adaptTouchCopy(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)')?.matches;
    if (isCoarse) {
      this.chipsInstructionEl.textContent = 'MEASURED DATA CHIPS — Tap or drag a chip into a slot';
      const hint = document.getElementById('title-control-hint');
      if (hint) {
        hint.textContent = 'Tap or drag live data chips from telescope plots into glowing equation slots';
      }
    }
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      labAudio.unlockAndStartBgm();
      labAudio.playSfx('click');
      this.enterObservatory();
    });

    this.btnMute.addEventListener('click', () => {
      labAudio.toggleMute();
      this.updateMuteIcon();
    });

    this.btnConcept.addEventListener('click', () => {
      labAudio.playSfx('click');
      this.openConceptModal(this.currentMission());
    });

    this.btnConceptClose.addEventListener('click', () => {
      labAudio.playSfx('click');
      this.closeConceptModal();
    });

    this.btnPassport.addEventListener('click', () => {
      labAudio.playSfx('click');
      this.openPassportModal();
    });

    this.btnPassportClose.addEventListener('click', () => {
      labAudio.playSfx('click');
      this.closePassportModal();
    });

    this.btnResetProgress.addEventListener('click', () => {
      labAudio.playSfx('click');
      this.save = structuredClone(DEFAULT_SAVE);
      void persistLabSave(this.save);
      this.tutorialStep = 1;
      this.closePassportModal();
      this.loadMission(0, false);
      this.renderHeaderStamps();
    });

    this.btnTutorialSkip.addEventListener('click', () => {
      labAudio.playSfx('click');
      this.completeTutorial();
    });

    this.btnClear.addEventListener('click', () => {
      labAudio.playSfx('click');
      this.clearSlots();
    });

    this.btnCompute.addEventListener('click', () => {
      this.evaluateEquation();
    });

    this.btnNextMission.addEventListener('click', () => {
      labAudio.playSfx('click');
      const next = (this.currentMissionIndex + 1) % MISSIONS.length;
      if (this.currentMissionIndex === MISSIONS.length - 1 && this.save.completedMissions.length >= MISSIONS.length) {
        this.openPassportModal();
      } else {
        this.loadMission(next, true);
      }
    });

    window.addEventListener('resize', () => {
      this.starfield.resize();
      this.plotRenderer.resize();
    });

    // Global pointer drag move / up
    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('pointerup', (e) => this.onPointerUp(e));
    window.addEventListener('pointercancel', () => this.cancelDrag());

    // Keyboard accessibility (Escape closes modals; Arrows/A/D cycle chips; Enter/Space slots or computes)
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.conceptModalOpen) this.closeConceptModal();
        if (this.passportModalOpen) this.closePassportModal();
        return;
      }
      if (this.screen !== 'playing' || this.conceptModalOpen || this.passportModalOpen || this.missionSolved) {
        return;
      }
      const mission = this.currentMission();
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        const idx = mission.chips.findIndex((c) => c.id === this.selectedChipId);
        const nextChip = mission.chips[(idx + 1) % mission.chips.length];
        labAudio.playSfx('pickup');
        this.selectChip(nextChip.id);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        const idx = mission.chips.findIndex((c) => c.id === this.selectedChipId);
        const prevIdx = idx <= 0 ? mission.chips.length - 1 : idx - 1;
        labAudio.playSfx('pickup');
        this.selectChip(mission.chips[prevIdx].id);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
        e.preventDefault();
        if (this.selectedChipId) {
          const emptySlot = mission.slots.find((s) => !this.filledSlots[s.id]);
          if (emptySlot) {
            this.assignChipToSlot(emptySlot.id, this.selectedChipId);
            return;
          }
        }
        if (!this.btnCompute.disabled) {
          this.evaluateEquation();
        }
      }
    });
  }

  private enterObservatory(): void {
    this.screen = 'playing';
    this.titleScreen.classList.add('hidden');
    this.labShell.classList.remove('hidden');
    // Mission 1 begins immediately with the live interactive 3-step tutorial banner;
    // Concept briefing modals auto-trigger when introducing new laws (Missions 2-4).
    this.loadMission(this.currentMissionIndex, this.currentMissionIndex > 0);
    requestAnimationFrame(() => {
      this.starfield.resize();
      this.plotRenderer.resize();
    });
  }

  private currentMission(): MissionDef {
    return MISSIONS[this.currentMissionIndex];
  }

  private loadMission(index: number, autoShowConcept: boolean): void {
    this.currentMissionIndex = Math.max(0, Math.min(MISSIONS.length - 1, index));
    this.save.currentMissionIndex = this.currentMissionIndex;
    const mission = this.currentMission();

    document.documentElement.style.setProperty('--accent', mission.accentColor);
    this.selectedChipId = null;
    this.missionSolved = false;
    this.filledSlots = {};
    this.slotStatus = {};
    for (const s of mission.slots) {
      this.filledSlots[s.id] = null;
      this.slotStatus[s.id] = 'neutral';
    }

    this.plotTitleEl.textContent = mission.plotTitle;
    this.targetReadoutEl.textContent = `TARGET: ${mission.targetName}`;
    this.eqTitleEl.textContent = mission.lawName;
    this.missionGoalPill.textContent = mission.goalLabel;
    this.missionPromptEl.textContent = mission.prompt;
    this.eqSymbolicEl.textContent = mission.symbolicFormula;

    this.resultCard.classList.add('hidden');
    this.plotRenderer.setMission(mission);
    this.plotRenderer.setSelectedChip(null);

    this.renderMissionTabs();
    this.renderChipsTray();
    this.renderEquationFrame();
    this.setTip(
      'info',
      '✦',
      'Drag a glowing Data Chip from the telescope plot (or tap a chip, then tap a slot) to build the equation.',
    );
    this.updateComputeButton();
    this.updateTutorialBanner();

    requestAnimationFrame(() => this.plotRenderer.resize());

    // Auto-trigger concept briefing when first encountering a mission
    if (autoShowConcept && !this.save.seenConcepts.includes(mission.id)) {
      this.save.seenConcepts.push(mission.id);
      void persistLabSave(this.save);
      this.openConceptModal(mission);
    }
  }

  private renderMissionTabs(): void {
    this.missionTabsEl.innerHTML = '';
    for (const m of MISSIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isDone = this.save.completedMissions.includes(m.id);
      btn.className = `mission-tab${m.index === this.currentMissionIndex ? ' active' : ''}${isDone ? ' completed' : ''}`;
      btn.innerHTML = `<span>${m.shortTitle}</span>${isDone ? '<span class="tab-check" aria-label="Completed">✓</span>' : ''}`;
      btn.addEventListener('click', () => {
        labAudio.playSfx('click');
        this.loadMission(m.index, true);
      });
      this.missionTabsEl.appendChild(btn);
    }
  }

  private renderHeaderStamps(): void {
    this.headerStampsEl.innerHTML = '';
    for (const m of MISSIONS) {
      const earned = this.save.completedMissions.includes(m.id);
      const wrap = document.createElement('span');
      wrap.className = `mini-stamp-dot${earned ? '' : ' locked'}`;
      wrap.title = `${m.stampName} (${earned ? 'Earned' : 'Locked'})`;
      const img = document.createElement('img');
      img.src = m.stampPath;
      img.alt = m.stampName;
      wrap.appendChild(img);
      this.headerStampsEl.appendChild(wrap);
    }
    this.passportCountEl.textContent = `${this.save.completedMissions.length}/${MISSIONS.length}`;
  }

  private renderChipsTray(): void {
    const mission = this.currentMission();
    const usedIds = new Set(Object.values(this.filledSlots).filter(Boolean));
    this.chipsTrayEl.innerHTML = '';

    for (const chip of mission.chips) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `data-chip${chip.isConstant ? ' constant-chip' : ''}${this.selectedChipId === chip.id ? ' selected' : ''}${usedIds.has(chip.id) ? ' used' : ''}`;
      el.dataset.chipId = chip.id;

      const topRow = document.createElement('div');
      topRow.className = 'chip-top-row';
      const label = document.createElement('span');
      label.className = 'chip-label';
      label.textContent = chip.label;
      topRow.appendChild(label);
      if (chip.isConstant) {
        const badge = document.createElement('span');
        badge.className = 'chip-badge';
        badge.textContent = 'CONST';
        topRow.appendChild(badge);
      }

      const val = document.createElement('span');
      val.className = 'chip-value';
      val.textContent = chip.valueText;

      el.appendChild(topRow);
      el.appendChild(val);

      el.addEventListener('pointerdown', (e) => {
        if (this.missionSolved) return;
        e.preventDefault();
        this.draggingChipId = chip.id;
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        this.dragMoved = false;
        labAudio.playSfx('pickup');
      });

      this.chipsTrayEl.appendChild(el);
    }
  }

  private renderEquationFrame(): void {
    const mission = this.currentMission();
    this.eqSlotsRowEl.innerHTML = '';
    for (const node of mission.formulaLayout) {
      this.eqSlotsRowEl.appendChild(this.buildFormulaNode(node, mission));
    }
  }

  private buildFormulaNode(node: FormulaNode, mission: MissionDef): HTMLElement {
    if (node.kind === 'text') {
      const span = document.createElement('span');
      span.className = 'eq-token';
      span.textContent = node.text;
      return span;
    }

    if (node.kind === 'fraction') {
      const frac = document.createElement('div');
      frac.className = 'eq-fraction';
      const num = document.createElement('div');
      num.className = 'eq-frac-num';
      for (const child of node.num) num.appendChild(this.buildFormulaNode(child, mission));
      const bar = document.createElement('div');
      bar.className = 'eq-frac-bar';
      const den = document.createElement('div');
      den.className = 'eq-frac-den';
      for (const child of node.den) den.appendChild(this.buildFormulaNode(child, mission));
      frac.append(num, bar, den);
      return frac;
    }

    if (node.kind === 'power') {
      const wrap = document.createElement('div');
      wrap.className = 'eq-power-wrap';
      wrap.appendChild(this.buildSlotElement(node.slotId, mission));
      const sup = document.createElement('span');
      sup.className = 'eq-sup';
      sup.textContent = node.exponent;
      wrap.appendChild(sup);
      return wrap;
    }

    return this.buildSlotElement(node.slotId, mission);
  }

  private buildSlotElement(slotId: string, mission: MissionDef): HTMLElement {
    const slotDef = mission.slots.find((s) => s.id === slotId);
    if (!slotDef) throw new Error(`Unknown slot ${slotId}`);

    const chipId = this.filledSlots[slotId];
    const chip = chipId ? mission.chips.find((c) => c.id === chipId) : null;
    const status = this.slotStatus[slotId] || 'neutral';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `eq-slot${chip ? ' filled' : ''}${status === 'correct' ? ' correct' : ''}${status === 'incorrect' ? ' incorrect' : ''}`;
    btn.dataset.slotId = slotId;

    if (chip) {
      btn.innerHTML = `<span class="slot-filled-val">${chip.valueText}</span><span class="slot-filled-sub">${slotDef.symbol} • tap to swap</span>`;
    } else {
      btn.innerHTML = `<span class="slot-symbol">${slotDef.symbol}</span><span class="slot-placeholder">${slotDef.placeholder}</span>`;
    }

    btn.addEventListener('click', () => {
      if (this.missionSolved) return;
      if (this.selectedChipId) {
        this.assignChipToSlot(slotId, this.selectedChipId);
      } else if (this.filledSlots[slotId]) {
        // Remove chip from slot
        this.filledSlots[slotId] = null;
        this.slotStatus[slotId] = 'neutral';
        labAudio.playSfx('click', 0.9);
        this.renderChipsTray();
        this.renderEquationFrame();
        this.updateComputeButton();
      } else {
        this.setTip('info', '✦', `Tap or drag a Data Chip from the telescope plot to fill ${slotDef.symbol} (${slotDef.placeholder}).`);
      }
    });

    return btn;
  }

  private handlePlotNodeClick(chipId: string): void {
    if (this.missionSolved) return;
    const chip = this.currentMission().chips.find((c) => c.id === chipId);
    if (!chip) return;
    this.selectChip(chipId);
    this.setTip('info', '✦', `Selected ${chip.label} (${chip.valueText}): ${chip.plotHint}. Now tap an equation slot!`);
  }

  private selectChip(chipId: string): void {
    this.selectedChipId = this.selectedChipId === chipId ? null : chipId;
    this.plotRenderer.setSelectedChip(this.selectedChipId);
    if (this.selectedChipId && this.tutorialStep === 1 && this.currentMissionIndex === 0) {
      this.tutorialStep = 2;
      this.updateTutorialBanner();
    }
    this.renderChipsTray();
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.draggingChipId) return;
    const dist = Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY);
    if (dist > 7) {
      this.dragMoved = true;
      const chip = this.currentMission().chips.find((c) => c.id === this.draggingChipId);
      if (chip) {
        this.dragGhost.textContent = `${chip.valueText}`;
        this.dragGhost.style.left = `${e.clientX}px`;
        this.dragGhost.style.top = `${e.clientY}px`;
        this.dragGhost.classList.remove('hidden');
      }
      this.highlightDropTarget(e.clientX, e.clientY);
    }
  }

  private onPointerUp(e: PointerEvent): void {
    if (!this.draggingChipId) return;
    const chipId = this.draggingChipId;
    const wasDrag = this.dragMoved;
    this.cancelDrag();

    if (wasDrag) {
      const slotEl = this.findSlotAtPoint(e.clientX, e.clientY);
      if (slotEl?.dataset.slotId) {
        this.assignChipToSlot(slotEl.dataset.slotId, chipId);
      } else {
        // Still leave chip selected for effortless follow-up tap
        this.selectedChipId = chipId;
        this.plotRenderer.setSelectedChip(chipId);
        this.renderChipsTray();
      }
    } else {
      // Clean click/tap selection fallback
      this.selectChip(chipId);
    }
  }

  private cancelDrag(): void {
    this.draggingChipId = null;
    this.dragMoved = false;
    this.dragGhost.classList.add('hidden');
    for (const el of this.eqSlotsRowEl.querySelectorAll('.eq-slot.drag-over')) {
      el.classList.remove('drag-over');
    }
  }

  private findSlotAtPoint(x: number, y: number): HTMLElement | null {
    const el = document.elementFromPoint(x, y);
    if (!el) return null;
    return el.closest('.eq-slot') as HTMLElement | null;
  }

  private highlightDropTarget(x: number, y: number): void {
    const target = this.findSlotAtPoint(x, y);
    for (const el of this.eqSlotsRowEl.querySelectorAll('.eq-slot')) {
      el.classList.toggle('drag-over', el === target);
    }
  }

  private assignChipToSlot(slotId: string, chipId: string): void {
    const mission = this.currentMission();
    const slotDef = mission.slots.find((s) => s.id === slotId);
    if (!slotDef) return;

    // Remove this chip from any other slot first
    for (const key of Object.keys(this.filledSlots)) {
      if (this.filledSlots[key] === chipId) {
        this.filledSlots[key] = null;
        this.slotStatus[key] = 'neutral';
      }
    }

    this.filledSlots[slotId] = chipId;
    this.selectedChipId = null;
    this.plotRenderer.setSelectedChip(null);

    if (chipId === slotDef.expectedChipId) {
      this.slotStatus[slotId] = 'correct';
      labAudio.playSfx('snap', 1.05);
      const chip = mission.chips.find((c) => c.id === chipId);
      this.setTip('success', '✓', `Nice lock-in! ${slotDef.symbol} = ${chip?.valueText ?? ''}.`);
    } else {
      // Friendly, non-punishing Guided Formula Tip!
      this.slotStatus[slotId] = 'incorrect';
      labAudio.playSfx('error');
      this.setTip('warning', '💡', `Guided Tip: ${slotDef.wrongTip}`);
    }

    if (this.currentMissionIndex === 0 && this.tutorialStep > 0) {
      const allFilled = mission.slots.every((s) => Boolean(this.filledSlots[s.id]));
      this.tutorialStep = allFilled ? 3 : 2;
      this.updateTutorialBanner();
    }

    this.renderChipsTray();
    this.renderEquationFrame();
    this.updateComputeButton();
  }

  private clearSlots(): void {
    const mission = this.currentMission();
    for (const s of mission.slots) {
      this.filledSlots[s.id] = null;
      this.slotStatus[s.id] = 'neutral';
    }
    this.selectedChipId = null;
    this.missionSolved = false;
    this.plotRenderer.setSelectedChip(null);
    this.resultCard.classList.add('hidden');
    this.setTip('info', '✦', 'Equation frame cleared. Ready for fresh telescope measurements!');
    this.renderChipsTray();
    this.renderEquationFrame();
    this.updateComputeButton();
  }

  private updateComputeButton(): void {
    const mission = this.currentMission();
    const allFilled = mission.slots.every((s) => Boolean(this.filledSlots[s.id]));
    this.btnCompute.disabled = !allFilled || this.missionSolved;
  }

  private evaluateEquation(): void {
    const mission = this.currentMission();
    let firstWrongSlot: (typeof mission.slots)[number] | null = null;

    for (const s of mission.slots) {
      const placed = this.filledSlots[s.id];
      if (placed === s.expectedChipId) {
        this.slotStatus[s.id] = 'correct';
      } else {
        this.slotStatus[s.id] = 'incorrect';
        if (!firstWrongSlot) firstWrongSlot = s;
      }
    }

    this.renderEquationFrame();

    if (firstWrongSlot) {
      labAudio.playSfx('error');
      this.setTip('warning', '💡', `Almost there! ${firstWrongSlot.wrongTip}`);
      return;
    }

    // Success!
    this.missionSolved = true;
    this.updateComputeButton();
    labAudio.playSfx('compute');
    this.starfield.spawnCelebration(mission.accentColor);

    const isNewStamp = !this.save.completedMissions.includes(mission.id);
    if (isNewStamp) {
      this.save.completedMissions.push(mission.id);
      setTimeout(() => labAudio.playSfx('stamp'), 280);
    }
    if (this.currentMissionIndex === 0) {
      this.completeTutorial();
    }
    void persistLabSave(this.save);

    this.renderHeaderStamps();
    this.renderMissionTabs();

    this.setTip('success', '★', `Calculation verified! ${mission.stampName} logged to your Spectral Passport.`);
    this.resultStampImg.src = mission.stampPath;
    this.resultValueEl.textContent = mission.resultValueText;
    this.resultMathEl.textContent = mission.resultMathSteps;
    this.resultInsightEl.textContent = mission.resultInsight;
    this.stampEarnedTag.textContent = isNewStamp ? `NEW STAMP: ${mission.stampName.toUpperCase()}` : `STAMP VERIFIED: ${mission.stampName.toUpperCase()}`;

    const allComplete = this.save.completedMissions.length >= MISSIONS.length;
    this.btnNextMission.textContent =
      this.currentMissionIndex === MISSIONS.length - 1
        ? allComplete
          ? 'VIEW FULL PASSPORT →'
          : 'BACK TO MISSION 1 →'
        : `NEXT: ${MISSIONS[this.currentMissionIndex + 1].shortTitle} →`;

    this.resultCard.classList.remove('hidden');
  }

  private setTip(kind: 'info' | 'warning' | 'success', icon: string, text: string): void {
    this.tipBoxEl.className = `tip-box ${kind}`;
    this.tipIconEl.textContent = icon;
    this.tipContentEl.textContent = text;
  }

  private updateTutorialBanner(): void {
    if (this.tutorialStep <= 0 || this.currentMissionIndex !== 0 || this.save.tutorialDone) {
      this.tutorialBanner.classList.add('hidden');
      return;
    }
    this.tutorialBanner.classList.remove('hidden');
    this.tutorialStepBadge.textContent = `STEP ${this.tutorialStep}/3`;
    if (this.tutorialStep === 1) {
      this.tutorialText.textContent =
        'Drag or tap a glowing Data Chip (like Peak Crest 264 nm or Wien’s Constant) from the Telescope Plot.';
    } else if (this.tutorialStep === 2) {
      this.tutorialText.textContent =
        'Drop or tap that chip into its matching glowing variable slot inside Wien’s Law.';
    } else {
      this.tutorialText.textContent =
        'All slots are filled! Press COMPUTE RESULT to calculate Rigel’s surface temperature and earn your first stamp.';
    }
  }

  private completeTutorial(): void {
    this.tutorialStep = 0;
    this.save.tutorialDone = true;
    this.tutorialBanner.classList.add('hidden');
    void persistLabSave(this.save);
  }

  private openConceptModal(mission: MissionDef): void {
    this.conceptModalOpen = true;
    this.conceptEyebrow.textContent = mission.conceptEyebrow;
    this.conceptTitle.textContent = mission.conceptTitle;
    this.conceptFormulaBanner.textContent = mission.symbolicFormula;
    this.conceptBody.textContent = mission.conceptBody;

    this.conceptGlossary.innerHTML = '';
    for (const item of mission.glossary) {
      const card = document.createElement('div');
      card.className = 'glossary-item';
      card.innerHTML = `<div class="glossary-term">${item.term}</div><div class="glossary-def">${item.definition}</div>`;
      this.conceptGlossary.appendChild(card);
    }
    this.conceptModal.classList.remove('hidden');
  }

  private closeConceptModal(): void {
    this.conceptModalOpen = false;
    this.conceptModal.classList.add('hidden');
  }

  private openPassportModal(): void {
    this.passportModalOpen = true;
    const earnedCount = this.save.completedMissions.length;
    this.passportRankEl.textContent = `${getAstronomerRank(earnedCount)} (${earnedCount}/4)`;

    this.passportGridEl.innerHTML = '';
    for (const m of MISSIONS) {
      const earned = this.save.completedMissions.includes(m.id);
      const entry = document.createElement('div');
      entry.className = `passport-entry ${earned ? 'earned' : 'locked'}`;
      entry.innerHTML = `
        <img class="passport-entry-img" src="${m.stampPath}" alt="${m.stampName}" />
        <div>
          <div class="passport-entry-title">${m.stampName}</div>
          <div class="passport-entry-sub">${m.lawName} • ${m.targetName}</div>
          <div class="passport-entry-result">${earned ? m.resultValueText : 'Not yet measured — complete mission to stamp!'}</div>
        </div>
      `;
      this.passportGridEl.appendChild(entry);
    }
    this.passportModal.classList.remove('hidden');
  }

  private closePassportModal(): void {
    this.passportModalOpen = false;
    this.passportModal.classList.add('hidden');
  }

  private updateMuteIcon(): void {
    this.btnMute.textContent = labAudio.isMuted() ? '🔇' : '🔊';
  }

  private stepSimulation(dt: number): void {
    this.starfield.update(dt);
    this.starfield.render();
    if (this.screen === 'playing') {
      this.plotRenderer.update(dt);
      this.plotRenderer.render();
    }
  }

  private loop(ts: number): void {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastFrameTs) / 1000));
    this.lastFrameTs = ts;
    if (!this.paused) {
      this.stepSimulation(dt);
    }
    requestAnimationFrame((nextTs) => this.loop(nextTs));
  }

  private getSnapshot(): GameStateSnapshot {
    const earned = this.save.completedMissions.length;
    return {
      screen: this.screen,
      score: earned * 250,
      lives: 3,
      player: {
        rank: getAstronomerRank(earned),
        stampsEarned: earned,
        currentMission: this.currentMission().id,
      },
      missionIndex: this.currentMissionIndex,
      completedMissions: [...this.save.completedMissions],
      filledSlots: { ...this.filledSlots },
      conceptModalOpen: this.conceptModalOpen,
      passportModalOpen: this.passportModalOpen,
      tutorialStep: this.tutorialStep,
    };
  }

  private exposeWindowHandle(): void {
    const handle: GameHandle = {
      get state() {
        return lab.getSnapshot();
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(dt);
        }
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      selectMission: (index: number) => {
        if (this.screen === 'title') this.enterObservatory();
        this.closeConceptModal();
        this.closePassportModal();
        this.loadMission(index, false);
      },
      openPassport: () => {
        if (this.screen === 'title') this.enterObservatory();
        this.closeConceptModal();
        this.openPassportModal();
      },
      autoSolveCurrent: () => {
        if (this.screen === 'title') this.enterObservatory();
        this.closeConceptModal();
        const m = this.currentMission();
        for (const s of m.slots) {
          this.assignChipToSlot(s.id, s.expectedChipId);
        }
        this.evaluateEquation();
      },
    };
    const lab = this;
    window.game = handle;
  }
}

new StarlightEquationLab();
