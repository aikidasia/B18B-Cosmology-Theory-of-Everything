import { CONCEPTS, STAGES, TUTORIAL_STEPS, UPGRADES } from './data';
import { NebulaSimulation } from './simulation';
import { BrushId, FilterMode, StageConfig, ToolId, UpgradeDefinition } from './types';

export interface UICallbacks {
  onStartGame: (skipTutorial: boolean) => void;
  onSelectBrush: (brush: BrushId) => void;
  onToggleCompanion: () => void;
  onCycleFilter: () => void;
  onToggleVectors: () => void;
  onToggleMute: () => boolean;
  onPurchaseUpgrade: (upgrade: UpgradeDefinition) => boolean;
  onNextStage: () => void;
  onFreeSculpt: () => void;
  onModalPauseChange: (paused: boolean) => void;
  onPlayClick: () => void;
}

const FILTER_LABELS: Record<FilterMode, string> = {
  all: 'Filter: ALL',
  oiii: 'Filter: O III (Teal)',
  halpha: 'Filter: Hα (Red)',
  nsii: 'Filter: N II (Violet)',
};

export class NebulaUI {
  private sim: NebulaSimulation;
  private cb: UICallbacks;
  public seenConcepts = new Set<string>();
  private conceptQueue: string[] = [];
  private activeModal: 'none' | 'concept' | 'upgrade' | 'stage' = 'none';

  // Cached DOM refs
  private titleOverlay = document.getElementById('title-overlay')!;
  private uiLayer = document.getElementById('ui-layer')!;
  private titleControlHint = document.getElementById('title-control-hint')!;

  private stageBadge = document.getElementById('hud-stage-badge')!;
  private stageTitle = document.getElementById('hud-stage-title')!;
  private scoreEl = document.getElementById('hud-score')!;
  private resVal = document.getElementById('hud-resonance-val')!;
  private resFill = document.getElementById('hud-resonance-fill')!;
  private resTarget = document.getElementById('hud-resonance-target')!;

  private energyEl = document.getElementById('hud-energy')!;
  private oiiiEl = document.getElementById('hud-oiii')!;
  private halphaEl = document.getElementById('hud-halpha')!;
  private nsiiEl = document.getElementById('hud-nsii')!;
  private alertBanner = document.getElementById('alert-banner')!;

  private btnMute = document.getElementById('btn-mute')!;
  private upgradeBadge = document.getElementById('upgrade-badge')!;
  private btnCompanion = document.getElementById('btn-companion')!;
  private btnFilter = document.getElementById('btn-filter')!;
  private btnVectors = document.getElementById('btn-vectors')!;
  private brushButtons: HTMLButtonElement[] = Array.from(
    document.querySelectorAll<HTMLButtonElement>('#brush-dock .tool-btn'),
  );

  // Tutorial
  private tutorialCard = document.getElementById('tutorial-card')!;
  private tutStepLabel = document.getElementById('tut-step-label')!;
  private tutTitle = document.getElementById('tut-title')!;
  private tutBody = document.getElementById('tut-body')!;
  private tutProgress = document.getElementById('tut-progress')!;
  private btnTutNext = document.getElementById('btn-tut-next')!;

  // Concept Modal
  private conceptModal = document.getElementById('concept-modal')!;
  private conceptKicker = document.getElementById('concept-kicker')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptBody = document.getElementById('concept-body')!;
  private conceptRealWorld = document.getElementById('concept-realworld')!;

  // Upgrade Modal
  private upgradeModal = document.getElementById('upgrade-modal')!;
  private upgradeList = document.getElementById('upgrade-list')!;

  // Stage Clear Modal
  private stageModal = document.getElementById('stage-modal')!;
  private stageModalKicker = document.getElementById('stage-modal-kicker')!;
  private stageModalTitle = document.getElementById('stage-modal-title')!;
  private stageModalBody = document.getElementById('stage-modal-body')!;
  private stageModalFact = document.getElementById('stage-modal-fact')!;
  private btnStageNext = document.getElementById('btn-stage-next')!;

  constructor(sim: NebulaSimulation, cb: UICallbacks) {
    this.sim = sim;
    this.cb = cb;
    this.bindEvents();
    this.updatePointerCopy();
  }

  private updatePointerCopy(): void {
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
    this.titleControlHint.textContent = isTouch
      ? 'Swipe & drag to sculpt stellar winds • Tap glowing spectra • Deflect flares'
      : 'Click & drag to sweep magnetic winds • Collect spectra • Deflect solar flares';
  }

  private bindEvents(): void {
    document.getElementById('btn-start')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onStartGame(false);
    });

    document.getElementById('btn-quick-play')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onStartGame(true);
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.btnMute.textContent = muted ? 'MUTED' : 'SFX';
    });

    document.getElementById('btn-upgrades')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.openUpgradeModal();
    });

    document.getElementById('btn-upgrade-close')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.closeModals();
    });

    document.getElementById('btn-codex')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.showConcept('white_dwarf', true);
    });

    document.getElementById('btn-concept-ok')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.dismissConceptModal();
    });

    for (const btn of this.brushButtons) {
      btn.addEventListener('click', () => {
        const brush = btn.dataset.brush as BrushId;
        if (!this.sim.unlockedBrushes.has(brush)) {
          this.cb.onPlayClick();
          this.openUpgradeModal();
          return;
        }
        this.cb.onPlayClick();
        this.cb.onSelectBrush(brush);
        this.syncHUD();
      });
    }

    this.btnCompanion.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onToggleCompanion();
      this.syncHUD();
    });

    this.btnFilter.addEventListener('click', () => {
      this.cb.onPlayClick();
      if (!this.sim.unlockedTools.has('emission_filter')) {
        this.openUpgradeModal();
        return;
      }
      this.cb.onCycleFilter();
      this.syncHUD();
    });

    this.btnVectors.addEventListener('click', () => {
      this.cb.onPlayClick();
      if (!this.sim.unlockedTools.has('vector_mapper')) {
        this.openUpgradeModal();
        return;
      }
      this.cb.onToggleVectors();
      this.syncHUD();
    });

    // Tutorial buttons
    this.btnTutNext.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.advanceTutorial();
    });

    document.getElementById('btn-tut-skip')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.sim.tutorialStep = -1;
      this.tutorialCard.classList.add('hidden');
    });

    // Stage modal buttons
    document.getElementById('btn-stage-next')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.closeModals();
      this.cb.onNextStage();
    });

    document.getElementById('btn-stage-replay')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.closeModals();
      this.cb.onFreeSculpt();
    });
  }

  public showGameplay(startTutorial: boolean): void {
    this.titleOverlay.classList.add('hidden');
    this.uiLayer.classList.remove('hidden');
    if (startTutorial) {
      this.sim.tutorialStep = 0;
      this.renderTutorialCard();
      this.tutorialCard.classList.remove('hidden');
    } else {
      this.sim.tutorialStep = -1;
      this.tutorialCard.classList.add('hidden');
    }
    this.syncHUD();
  }

  public setMutedLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'MUTED' : 'SFX';
  }

  private renderTutorialCard(): void {
    const step = this.sim.tutorialStep;
    if (step < 0 || step >= TUTORIAL_STEPS.length) {
      this.tutorialCard.classList.add('hidden');
      return;
    }
    const data = TUTORIAL_STEPS[step];
    this.tutStepLabel.textContent = `INTERACTIVE TUTORIAL ${step + 1} / ${TUTORIAL_STEPS.length}`;
    this.tutTitle.textContent = data.title;
    this.tutBody.textContent = data.body;
    this.tutProgress.textContent = data.goalText;
    this.btnTutNext.textContent = step === TUTORIAL_STEPS.length - 1 ? 'Finish Guide' : 'Next';
  }

  private advanceTutorial(): void {
    if (this.sim.tutorialStep < TUTORIAL_STEPS.length - 1) {
      this.sim.tutorialStep += 1;
      this.renderTutorialCard();
    } else {
      this.sim.tutorialStep = -1;
      this.tutorialCard.classList.add('hidden');
      this.showConcept('white_dwarf', false);
    }
  }

  public updateTutorialProgress(): void {
    const step = this.sim.tutorialStep;
    if (step < 0) return;

    if (step === 0 && this.sim.tutorialHasSwept) {
      this.tutProgress.textContent = 'Nice sweep! Click Next to continue.';
      this.tutProgress.style.color = '#00f5d4';
    } else if (step === 1 && this.sim.resonance >= 55) {
      this.tutProgress.textContent = 'Resonance climbing! Click Next.';
      this.tutProgress.style.color = '#00f5d4';
    } else if (step === 2 && this.sim.tutorialCollectedOrb) {
      this.tutProgress.textContent = 'Spectrum collected! Ready to sculpt.';
      this.tutProgress.style.color = '#00f5d4';
    }
  }

  public showConcept(conceptId: string, force = false): void {
    const def = CONCEPTS[conceptId];
    if (!def) return;
    if (!force && this.seenConcepts.has(conceptId)) return;

    this.seenConcepts.add(conceptId);

    if (this.activeModal !== 'none') {
      if (!this.conceptQueue.includes(conceptId)) {
        this.conceptQueue.push(conceptId);
      }
      return;
    }

    this.activeModal = 'concept';
    this.conceptKicker.textContent = def.kicker;
    this.conceptTitle.textContent = def.title;
    this.conceptBody.textContent = def.body;
    this.conceptRealWorld.textContent = def.realWorld;
    this.conceptModal.classList.remove('hidden');
    this.cb.onModalPauseChange(true);
  }

  private dismissConceptModal(): void {
    this.conceptModal.classList.add('hidden');
    this.activeModal = 'none';
    if (this.conceptQueue.length > 0) {
      const nextId = this.conceptQueue.shift()!;
      this.showConcept(nextId, true);
    } else {
      this.cb.onModalPauseChange(false);
    }
  }

  public openUpgradeModal(): void {
    this.activeModal = 'upgrade';
    this.renderUpgradeList();
    this.upgradeModal.classList.remove('hidden');
    this.cb.onModalPauseChange(true);
  }

  private renderUpgradeList(): void {
    this.upgradeList.innerHTML = '';
    for (const up of UPGRADES) {
      const unlocked =
        up.kind === 'brush'
          ? this.sim.unlockedBrushes.has(up.id as BrushId)
          : this.sim.unlockedTools.has(up.id as ToolId);

      const canAfford = this.canAffordUpgrade(up);

      const row = document.createElement('div');
      row.className = `upgrade-item${unlocked ? ' unlocked' : ''}`;

      const info = document.createElement('div');
      info.className = 'upgrade-info';
      const costParts = [`${up.energyCost} Energy`];
      if (up.oiiiCost > 0) costParts.push(`${up.oiiiCost} O III`);
      if (up.halphaCost > 0) costParts.push(`${up.halphaCost} Hα`);
      if (up.nsiiCost > 0) costParts.push(`${up.nsiiCost} N II`);

      info.innerHTML = `
        <h4>${up.name}</h4>
        <p>${up.description}</p>
        <div class="upgrade-cost">${unlocked ? 'UNLOCKED' : `Cost: ${costParts.join(' • ')}`}</div>
      `;

      const actionBtn = document.createElement('button');
      actionBtn.className = unlocked ? 'btn-secondary' : canAfford ? 'btn-primary' : 'btn-secondary';
      actionBtn.style.minHeight = '40px';
      actionBtn.style.padding = '8px 14px';
      actionBtn.style.fontSize = '12px';
      actionBtn.textContent = unlocked ? 'Ready' : canAfford ? 'Unlock' : 'Need More';
      actionBtn.disabled = unlocked || !canAfford;

      if (!unlocked && canAfford) {
        actionBtn.addEventListener('click', () => {
          if (this.cb.onPurchaseUpgrade(up)) {
            this.renderUpgradeList();
            this.syncHUD();
          }
        });
      }

      row.appendChild(info);
      row.appendChild(actionBtn);
      this.upgradeList.appendChild(row);
    }
  }

  public showStageComplete(stage: StageConfig, resonancePct: number): void {
    this.activeModal = 'stage';
    const isLast = stage.index >= STAGES.length - 1;
    this.stageModalKicker.textContent = isLast ? 'COSMIC MASTERPIECE' : 'NEBULA MASTERED';
    this.stageModalTitle.textContent = `${stage.name} (${stage.catalogName}) Sculpted!`;
    this.stageModalBody.textContent = isLast
      ? `Incredible! You achieved ${resonancePct}% Resonance Mastery across all four Planetary Nebula morphologies and earned +${stage.rewardEnergy} Stellar Energy.`
      : `You reached ${resonancePct}% Resonance Mastery and earned +${stage.rewardEnergy} Stellar Energy! Ready to sculpt the next cosmic shroud?`;
    this.stageModalFact.textContent = stage.realWorldFact;
    this.btnStageNext.textContent = isLast ? 'Restart Tour' : 'Next Nebula';
    this.stageModal.classList.remove('hidden');
    this.cb.onModalPauseChange(true);
  }

  public closeModals(): void {
    this.conceptModal.classList.add('hidden');
    this.upgradeModal.classList.add('hidden');
    this.stageModal.classList.add('hidden');
    this.activeModal = 'none';
    this.cb.onModalPauseChange(false);
  }

  private canAffordUpgrade(up: UpgradeDefinition): boolean {
    return (
      this.sim.energy >= up.energyCost &&
      this.sim.spectra.oiii >= up.oiiiCost &&
      this.sim.spectra.halpha >= up.halphaCost &&
      this.sim.spectra.nsii >= up.nsiiCost
    );
  }

  public syncHUD(): void {
    const st = this.sim.stage;
    const res = Math.round(this.sim.resonance);

    this.stageBadge.textContent = `STAGE ${st.index + 1} / ${STAGES.length}`;
    this.stageTitle.textContent = `${st.name} (${st.catalogName})`;
    this.scoreEl.textContent = `${this.sim.score} PTS`;
    this.resVal.textContent = `${res}% / ${st.targetResonance}%`;
    this.resFill.style.width = `${Math.max(0, Math.min(100, res))}%`;
    this.resTarget.style.left = `${st.targetResonance}%`;

    this.energyEl.textContent = String(Math.floor(this.sim.energy));
    this.oiiiEl.textContent = String(this.sim.spectra.oiii);
    this.halphaEl.textContent = String(this.sim.spectra.halpha);
    this.nsiiEl.textContent = String(this.sim.spectra.nsii);

    // Upgrade notification badge
    const anyAffordable = UPGRADES.some((u) => {
      const unlocked =
        u.kind === 'brush'
          ? this.sim.unlockedBrushes.has(u.id as BrushId)
          : this.sim.unlockedTools.has(u.id as ToolId);
      return !unlocked && this.canAffordUpgrade(u);
    });
    this.upgradeBadge.classList.toggle('hidden', !anyAffordable);

    // Brush dock states
    for (const btn of this.brushButtons) {
      const brush = btn.dataset.brush as BrushId;
      const unlocked = this.sim.unlockedBrushes.has(brush);
      btn.classList.toggle('locked', !unlocked);
      btn.classList.toggle('active', unlocked && this.sim.activeBrush === brush);
    }

    // Companion star button
    this.btnCompanion.textContent = this.sim.companion.enabled
      ? 'Companion: ON'
      : 'Companion: OFF';
    this.btnCompanion.classList.toggle('active-magenta', this.sim.companion.enabled);

    // Emission-Line Filter button
    const filterUnlocked = this.sim.unlockedTools.has('emission_filter');
    this.btnFilter.classList.toggle('locked', !filterUnlocked);
    this.btnFilter.classList.toggle('active', filterUnlocked && this.sim.filterMode !== 'all');
    this.btnFilter.textContent = filterUnlocked ? FILTER_LABELS[this.sim.filterMode] : 'Filter (Lock)';

    // Magnetic Vector Mapper button
    const vecUnlocked = this.sim.unlockedTools.has('vector_mapper');
    this.btnVectors.classList.toggle('locked', !vecUnlocked);
    this.btnVectors.classList.toggle('active', vecUnlocked && this.sim.showVectors);
    this.btnVectors.textContent = vecUnlocked
      ? this.sim.showVectors
        ? 'Vectors: ON'
        : 'Vectors: OFF'
      : 'Vectors (Lock)';

    // Contextual Hazard Alert Banner
    if (this.sim.storm.state === 'active') {
      this.alertBanner.textContent = 'FLUX SURGE ACTIVE — SWEEP CONTROLS INVERTED!';
      this.alertBanner.classList.remove('hidden');
    } else if (this.sim.storm.state === 'warning') {
      this.alertBanner.textContent = 'MAGNETIC STORM INCOMING — BRACE FOR FLUX SURGE';
      this.alertBanner.classList.remove('hidden');
    } else if (this.sim.flares.some((f) => !f.deflected)) {
      this.alertBanner.textContent = 'SOLAR FLARE CHARGING — SWEEP CONE TO DEFLECT!';
      this.alertBanner.classList.remove('hidden');
    } else {
      this.alertBanner.classList.add('hidden');
    }

    this.updateTutorialProgress();
  }
}
