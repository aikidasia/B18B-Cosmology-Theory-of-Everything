import {
  CONCEPTS,
  GLOSSARY_ENTRIES,
  OBSERVATION_LOG_ENTRIES,
  SECTORS,
  SOURCE_SPECS,
  TUTORIAL_STEPS,
} from './content';
import type { ReionizationSimulation } from './simulation';
import type { ScanReading, ScreenState, SourceType, ToolId } from './types';

export interface UIHandlers {
  onStartGame: (sectorIndex: number) => void;
  onSelectTool: (tool: ToolId) => void;
  onSkipTutorial: () => void;
  onToggleMute: () => void;
  onSelectSector: (sectorIndex: number) => void;
  onReplaySector: () => void;
  onModalStateChange: (open: boolean) => void;
  onUiClick: () => void;
}

export class GameUI {
  private handlers: UIHandlers;
  private isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  private activeModal: 'none' | 'concept' | 'glossary' | 'log' | 'victory' = 'none';
  private conceptQueue: string[] = [];

  // Cached DOM references
  private titleOverlay: HTMLElement;
  private hudRoot: HTMLElement;
  private sectorNameEl: HTMLElement;
  private transparencyValEl: HTMLElement;
  private transparencyBarEl: HTMLElement;
  private epochValEl: HTMLElement;
  private energyValEl: HTMLElement;
  private muteBtn: HTMLButtonElement;
  private logBadgeEl: HTMLElement;
  private tutorialBanner: HTMLElement;
  private tutorialTitleEl: HTMLElement;
  private tutorialBodyEl: HTMLElement;
  private scanCard: HTMLElement;
  private toolButtons: Record<ToolId, HTMLButtonElement>;

  // Modals
  private modalBackdrop: HTMLElement;
  private conceptModal: HTMLElement;
  private glossaryModal: HTMLElement;
  private logModal: HTMLElement;
  private victoryModal: HTMLElement;
  private toastEl: HTMLElement;
  private toastTimer = 0;

  constructor(handlers: UIHandlers) {
    this.handlers = handlers;

    this.titleOverlay = this.byId('title-overlay');
    this.hudRoot = this.byId('hud-root');
    this.sectorNameEl = this.byId('hud-sector-name');
    this.transparencyValEl = this.byId('hud-transparency-val');
    this.transparencyBarEl = this.byId('hud-transparency-bar');
    this.epochValEl = this.byId('hud-epoch-val');
    this.energyValEl = this.byId('hud-energy-val');
    this.muteBtn = this.byId('btn-mute') as HTMLButtonElement;
    this.logBadgeEl = this.byId('log-badge');
    this.tutorialBanner = this.byId('tutorial-banner');
    this.tutorialTitleEl = this.byId('tutorial-title');
    this.tutorialBodyEl = this.byId('tutorial-body');
    this.scanCard = this.byId('scanner-card');

    this.toolButtons = {
      pop3: this.byId('tool-pop3') as HTMLButtonElement,
      dwarf: this.byId('tool-dwarf') as HTMLButtonElement,
      quasar: this.byId('tool-quasar') as HTMLButtonElement,
      scanner: this.byId('tool-scanner') as HTMLButtonElement,
    };

    this.modalBackdrop = this.byId('modal-backdrop');
    this.conceptModal = this.byId('modal-concept');
    this.glossaryModal = this.byId('modal-glossary');
    this.logModal = this.byId('modal-log');
    this.victoryModal = this.byId('modal-victory');
    this.toastEl = this.byId('status-toast');

    this.populateGlossary();
    this.bindEvents();
  }

  private byId(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing UI element #${id}`);
    return el;
  }

  private bindEvents(): void {
    // Primary Start CTA on Title Screen
    this.byId('btn-start-game').addEventListener('click', () => {
      this.handlers.onUiClick();
      this.handlers.onStartGame(0);
    });

    // Sector quick-select pills on Title Screen
    document.querySelectorAll<HTMLButtonElement>('[data-start-sector]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.startSector ?? '0');
        this.handlers.onUiClick();
        this.handlers.onStartGame(Number.isFinite(idx) ? idx : 0);
      });
    });

    // Tool dock buttons
    (Object.keys(this.toolButtons) as ToolId[]).forEach((toolId) => {
      this.toolButtons[toolId].addEventListener('click', () => {
        this.handlers.onUiClick();
        this.handlers.onSelectTool(toolId);
      });
    });

    // HUD buttons
    this.byId('btn-glossary').addEventListener('click', () => {
      this.handlers.onUiClick();
      this.openGlossary();
    });
    this.byId('btn-log').addEventListener('click', () => {
      this.handlers.onUiClick();
      this.openObservationLog();
    });
    this.muteBtn.addEventListener('click', () => {
      this.handlers.onToggleMute();
    });
    this.byId('btn-skip-tutorial').addEventListener('click', () => {
      this.handlers.onUiClick();
      this.handlers.onSkipTutorial();
    });
    this.byId('btn-close-scan').addEventListener('click', () => {
      this.handlers.onUiClick();
      this.scanCard.classList.add('hidden');
    });

    // Modal close buttons
    this.byId('btn-concept-ok').addEventListener('click', () => {
      this.handlers.onUiClick();
      this.closeCurrentModal();
    });
    this.byId('btn-glossary-close').addEventListener('click', () => {
      this.handlers.onUiClick();
      this.closeCurrentModal();
    });
    this.byId('btn-log-close').addEventListener('click', () => {
      this.handlers.onUiClick();
      this.closeCurrentModal();
    });
    this.byId('btn-victory-next').addEventListener('click', () => {
      this.handlers.onUiClick();
      const nextIdx = Number(this.byId('btn-victory-next').dataset.nextSector ?? '0');
      this.closeCurrentModal();
      this.handlers.onSelectSector(nextIdx);
    });
    this.byId('btn-victory-replay').addEventListener('click', () => {
      this.handlers.onUiClick();
      this.closeCurrentModal();
      this.handlers.onReplaySector();
    });

    // Click backdrop to close glossary/log
    this.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.modalBackdrop && (this.activeModal === 'glossary' || this.activeModal === 'log')) {
        this.handlers.onUiClick();
        this.closeCurrentModal();
      }
    });
  }

  public setTouchMode(touch: boolean): void {
    this.isTouch = touch;
  }

  public setScreen(screen: ScreenState): void {
    if (screen === 'title') {
      this.titleOverlay.classList.remove('hidden');
      this.hudRoot.classList.add('hidden');
      this.closeAllModals();
    } else {
      this.titleOverlay.classList.add('hidden');
      this.hudRoot.classList.remove('hidden');
    }
  }

  public setMuted(muted: boolean): void {
    this.muteBtn.textContent = muted ? 'Muted' : 'Audio';
    this.muteBtn.setAttribute('aria-pressed', String(muted));
  }

  public isModalOpen(): boolean {
    return this.activeModal !== 'none';
  }

  public updateHUD(sim: ReionizationSimulation, dt: number): void {
    this.sectorNameEl.textContent = sim.sector.name;
    const pct = Math.round(sim.transparency);
    this.transparencyValEl.textContent = `${pct}%`;
    this.transparencyBarEl.style.width = `${Math.min(100, sim.transparency).toFixed(1)}%`;

    const epochStr =
      sim.epochMyr >= 995
        ? '1.0B yrs'
        : `${Math.round(sim.epochMyr)}M yrs`;
    this.epochValEl.textContent = `${epochStr} · z=${sim.redshift.toFixed(1)}`;
    this.energyValEl.textContent = `${Math.floor(sim.energy)}`;

    // Observation log badge count
    const unlockedCount = sim.getUnlockedObservations().length;
    this.logBadgeEl.textContent = `${unlockedCount}/${OBSERVATION_LOG_ENTRIES.length}`;

    // Update tool dock buttons
    (['pop3', 'dwarf', 'quasar'] as SourceType[]).forEach((id) => {
      const btn = this.toolButtons[id];
      const spec = SOURCE_SPECS[id];
      const unlocked = sim.unlockedSources.has(id);
      const affordable = sim.energy >= spec.cost;
      btn.classList.toggle('active', sim.selectedTool === id);
      btn.classList.toggle('locked', !unlocked);
      btn.classList.toggle('unaffordable', unlocked && !affordable);
      btn.disabled = !unlocked;
      const costEl = btn.querySelector('.tool-cost');
      if (costEl) {
        costEl.textContent = unlocked ? `${spec.cost} Energy` : 'Locked';
      }
    });

    this.toolButtons.scanner.classList.toggle('active', sim.selectedTool === 'scanner');
    this.toolButtons.scanner.classList.toggle(
      'pulse-highlight',
      sim.tutorialActive && sim.tutorialStep === 2 && sim.selectedTool !== 'scanner'
    );

    // Tutorial banner
    if (sim.tutorialActive && sim.tutorialStep < TUTORIAL_STEPS.length) {
      const step = TUTORIAL_STEPS[sim.tutorialStep];
      this.tutorialBanner.classList.remove('hidden');
      this.tutorialTitleEl.textContent = step.title;
      this.tutorialBodyEl.textContent = this.isTouch ? step.touchBody : step.body;
    } else {
      this.tutorialBanner.classList.add('hidden');
    }

    // Live spectrometer readout card
    if (sim.lastScan) {
      this.renderScanCard(sim.lastScan);
    }

    // Status toast auto-hide
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastEl.classList.add('hidden');
      }
    }
  }

  public showToast(msg: string, duration = 2.6): void {
    this.toastEl.textContent = msg;
    this.toastEl.classList.remove('hidden');
    this.toastTimer = duration;
  }

  public renderScanCard(scan: ScanReading): void {
    this.scanCard.classList.remove('hidden');
    this.byId('scan-coords').textContent = `Tile (${scan.col + 1}, ${scan.row + 1})`;

    const terrainLabel =
      scan.terrain === 'dense'
        ? 'Dense Hydrogen Cloud'
        : scan.terrain === 'filament'
          ? 'Primordial Gas Filament (+35% Yield)'
          : 'Intergalactic Medium';
    this.byId('scan-terrain').textContent = terrainLabel;
    this.byId('scan-hi').textContent = `${scan.neutralPercent}% Opaque`;
    this.byId('scan-hii').textContent = `${scan.ionizedPercent}% Clear`;
    this.byId('scan-flux').textContent = scan.inOverlap
      ? `${scan.uvFluxDisplay} (+45%)`
      : scan.uvFluxDisplay;
    this.byId('scan-redshift').textContent = `z = ${scan.redshift} (${scan.epochMyr}M yrs)`;

    const spectrumFill = this.byId('scan-spectrum-fill');
    spectrumFill.style.width = `${Math.round(scan.lymanTransmission * 100)}%`;
  }

  public hideScanCard(): void {
    this.scanCard.classList.add('hidden');
  }

  public queueConceptModal(conceptId: string): void {
    if (!CONCEPTS[conceptId]) return;
    if (this.activeModal === 'none') {
      this.showConceptModal(conceptId);
    } else {
      if (!this.conceptQueue.includes(conceptId)) {
        this.conceptQueue.push(conceptId);
      }
    }
  }

  private showConceptModal(conceptId: string): void {
    const c = CONCEPTS[conceptId];
    if (!c) return;
    this.byId('concept-badge').textContent = c.badge;
    this.byId('concept-title').textContent = c.title;
    this.byId('concept-plain').textContent = c.plainLanguage;
    this.byId('concept-fact').textContent = c.realSpaceFact;
    this.openModal('concept');
  }

  public openGlossary(): void {
    this.openModal('glossary');
  }

  public openObservationLog(unlockedIds?: string[]): void {
    if (unlockedIds) {
      this.populateObservationLog(unlockedIds);
    }
    this.openModal('log');
  }

  public populateObservationLog(unlockedIds: string[]): void {
    const set = new Set(unlockedIds);
    const list = this.byId('log-list');
    list.innerHTML = '';
    for (const entry of OBSERVATION_LOG_ENTRIES) {
      const unlocked = set.has(entry.id);
      const card = document.createElement('div');
      card.className = `log-card ${unlocked ? 'unlocked' : 'locked'}`;
      card.innerHTML = unlocked
        ? `
          <div class="log-card-top">
            <span class="log-title">${entry.title}</span>
            <span class="log-epoch">${entry.epochLabel}</span>
          </div>
          <div class="log-instrument">Instrument: ${entry.instrument}</div>
          <p class="log-summary">${entry.summary}</p>
        `
        : `
          <div class="log-card-top">
            <span class="log-title">Undiscovered Observation</span>
            <span class="log-epoch">Locked</span>
          </div>
          <p class="log-summary">How to unlock: ${entry.unlockHint}</p>
        `;
      list.appendChild(card);
    }
  }

  public showVictoryModal(sim: ReionizationSimulation): void {
    this.byId('victory-sector-title').textContent = `${sim.sector.name} Cleared!`;
    this.byId('victory-fact').textContent = sim.sector.completionFact;
    this.byId('victory-sources').textContent = `${sim.sources.length}`;
    this.byId('victory-merges').textContent = `${sim.mergeCount}`;
    this.byId('victory-score').textContent = `${sim.score}`;

    const nextBtn = this.byId('btn-victory-next') as HTMLButtonElement;
    const hasNext = sim.sector.index + 1 < SECTORS.length;
    if (hasNext) {
      const nextSector = SECTORS[sim.sector.index + 1];
      nextBtn.textContent = `Next: ${nextSector.name}`;
      nextBtn.dataset.nextSector = String(nextSector.index);
    } else {
      nextBtn.textContent = 'Play Sector I Again';
      nextBtn.dataset.nextSector = '0';
    }
    this.openModal('victory');
  }

  private openModal(type: 'concept' | 'glossary' | 'log' | 'victory'): void {
    this.activeModal = type;
    this.modalBackdrop.classList.remove('hidden');
    this.conceptModal.classList.toggle('hidden', type !== 'concept');
    this.glossaryModal.classList.toggle('hidden', type !== 'glossary');
    this.logModal.classList.toggle('hidden', type !== 'log');
    this.victoryModal.classList.toggle('hidden', type !== 'victory');
    this.handlers.onModalStateChange(true);
  }

  public closeCurrentModal(): void {
    if (this.activeModal === 'concept' && this.conceptQueue.length > 0) {
      const nextId = this.conceptQueue.shift()!;
      this.showConceptModal(nextId);
      return;
    }
    this.closeAllModals();
  }

  public closeAllModals(): void {
    this.activeModal = 'none';
    this.modalBackdrop.classList.add('hidden');
    this.conceptModal.classList.add('hidden');
    this.glossaryModal.classList.add('hidden');
    this.logModal.classList.add('hidden');
    this.victoryModal.classList.add('hidden');
    this.handlers.onModalStateChange(false);
  }

  private populateGlossary(): void {
    const list = this.byId('glossary-list');
    list.innerHTML = '';
    for (const item of GLOSSARY_ENTRIES) {
      const card = document.createElement('div');
      card.className = 'glossary-card';
      card.innerHTML = `
        <div class="glossary-head">
          <span class="glossary-term">${item.term}</span>
          <span class="glossary-tag">${item.shortTag}</span>
        </div>
        <p class="glossary-def">${item.definition}</p>
      `;
      list.appendChild(card);
    }
  }
}
