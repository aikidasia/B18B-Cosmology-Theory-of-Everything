import {
  CONCEPT_WIZARDS,
  GLOSSARY_TERMS,
  TUTORIAL_STEPS,
  getCartographerRank,
  renderWizardDiagramSvg,
} from './data/education';
import { ConceptWizard, GalaxyNode, SectorDefinition, ToolMode } from './types';

export interface UICallbacks {
  onStart: () => void;
  onSelectSector: (index: number) => void;
  onSelectTool: (tool: ToolMode) => void;
  onSliceChange: (mly: number) => void;
  onZoomDelta: (factor: number) => void;
  onZoomReset: () => void;
  onToggleMute: () => void;
  onToggleEpoch: () => void;
  onSkipTutorial: () => void;
  onCloseSpectro: () => void;
  onOpenGuide: () => void;
  onNextSector: () => void;
}

export class ObservatoryUI {
  private cb: UICallbacks;

  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start')!;
  private sectorSelect = document.getElementById('sector-select') as HTMLSelectElement;
  private progressPctEl = document.getElementById('hud-progress-pct')!;
  private progressFillEl = document.getElementById('hud-progress-fill')!;
  private rankEl = document.getElementById('hud-rank')!;
  private pointsEl = document.getElementById('hud-points')!;
  private btnMute = document.getElementById('btn-mute')!;
  private btnGuide = document.getElementById('btn-guide')!;
  private btnGlossary = document.getElementById('btn-glossary')!;
  private btnEpoch = document.getElementById('btn-epoch')!;

  private tutorialBanner = document.getElementById('tutorial-banner')!;
  private tutStepPill = document.getElementById('tut-step-pill')!;
  private tutText = document.getElementById('tut-text')!;
  private btnSkipTut = document.getElementById('btn-skip-tut')!;

  private objList = document.getElementById('obj-list')!;
  private spectroCard = document.getElementById('spectro-card')!;
  private spectroName = document.getElementById('spectro-name')!;
  private spectroZ = document.getElementById('spectro-z')!;
  private spectroMly = document.getElementById('spectro-mly')!;
  private spectroVel = document.getElementById('spectro-vel')!;
  private spectroClass = document.getElementById('spectro-class')!;
  private spectrumBar = document.getElementById('spectrum-bar')!;
  private btnCloseSpectro = document.getElementById('btn-close-spectro')!;

  private sliceReadout = document.getElementById('slice-readout')!;
  private sliceSlider = document.getElementById('slice-slider') as HTMLInputElement;
  private sliceMarkers = document.getElementById('slice-markers')!;
  private btnSliceDown = document.getElementById('btn-slice-down')!;
  private btnSliceUp = document.getElementById('btn-slice-up')!;

  private btnZoomOut = document.getElementById('btn-zoom-out')!;
  private btnZoomReset = document.getElementById('btn-zoom-reset')!;
  private btnZoomIn = document.getElementById('btn-zoom-in')!;

  private toastBar = document.getElementById('toast-bar')!;
  private toastTimer: number | null = null;

  private wizardModal = document.getElementById('wizard-modal')!;
  private wizardBadge = document.getElementById('wizard-badge')!;
  private wizardTitle = document.getElementById('wizard-title')!;
  private wizardDiagram = document.getElementById('wizard-diagram')!;
  private wizardBody = document.getElementById('wizard-body')!;
  private wizardAnalogy = document.getElementById('wizard-analogy')!;
  private wizardPages = document.getElementById('wizard-pages')!;
  private btnWizardPrev = document.getElementById('btn-wizard-prev') as HTMLButtonElement;
  private btnWizardNext = document.getElementById('btn-wizard-next') as HTMLButtonElement;

  private glossaryModal = document.getElementById('glossary-modal')!;
  private glossaryList = document.getElementById('glossary-list')!;
  private btnCloseGlossary = document.getElementById('btn-close-glossary')!;

  private completeModal = document.getElementById('complete-modal')!;
  private completeTitle = document.getElementById('complete-title')!;
  private completeBody = document.getElementById('complete-body')!;
  private completeAnalogy = document.getElementById('complete-analogy')!;
  private btnStaySector = document.getElementById('btn-stay-sector')!;
  private btnNextSector = document.getElementById('btn-next-sector')!;

  private activeWizard: ConceptWizard | null = null;
  private wizardPageIndex = 0;

  constructor(cb: UICallbacks) {
    this.cb = cb;
    this.populateGlossary();
    this.bindEvents();
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => this.cb.onStart());
    // Allow tapping anywhere on title card backdrop to also start if clicking the card CTA
    this.sectorSelect.addEventListener('change', () => {
      this.cb.onSelectSector(Number(this.sectorSelect.value));
    });

    document.querySelectorAll<HTMLButtonElement>('.tool-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tool = btn.dataset.tool as ToolMode;
        if (tool) this.cb.onSelectTool(tool);
      });
    });

    this.sliceSlider.addEventListener('input', () => {
      this.cb.onSliceChange(Number(this.sliceSlider.value));
    });
    this.btnSliceDown.addEventListener('click', () => {
      this.cb.onSliceChange(Number(this.sliceSlider.value) - 20);
    });
    this.btnSliceUp.addEventListener('click', () => {
      this.cb.onSliceChange(Number(this.sliceSlider.value) + 20);
    });

    this.btnZoomOut.addEventListener('click', () => this.cb.onZoomDelta(0.84));
    this.btnZoomIn.addEventListener('click', () => this.cb.onZoomDelta(1.2));
    this.btnZoomReset.addEventListener('click', () => this.cb.onZoomReset());

    this.btnMute.addEventListener('click', () => this.cb.onToggleMute());
    this.btnGuide.addEventListener('click', () => this.cb.onOpenGuide());
    this.btnGlossary.addEventListener('click', () => this.openGlossary());
    this.btnCloseGlossary.addEventListener('click', () => this.closeGlossary());
    this.btnEpoch.addEventListener('click', () => this.cb.onToggleEpoch());
    this.btnSkipTut.addEventListener('click', () => this.cb.onSkipTutorial());
    this.btnCloseSpectro.addEventListener('click', () => this.cb.onCloseSpectro());

    this.btnWizardPrev.addEventListener('click', () => {
      if (this.wizardPageIndex > 0) {
        this.wizardPageIndex--;
        this.renderWizardPage();
      }
    });
    this.btnWizardNext.addEventListener('click', () => {
      if (!this.activeWizard) return;
      if (this.wizardPageIndex < this.activeWizard.pages.length - 1) {
        this.wizardPageIndex++;
        this.renderWizardPage();
      } else {
        this.closeWizard();
      }
    });

    this.btnStaySector.addEventListener('click', () => {
      this.completeModal.classList.add('hidden');
      this.setHudHidden(false);
    });
    this.btnNextSector.addEventListener('click', () => {
      this.completeModal.classList.add('hidden');
      this.setHudHidden(false);
      this.cb.onNextSector();
    });
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = GLOSSARY_TERMS.map(
      (item) => `
        <div class="glossary-item">
          <div class="glossary-term">${item.term}</div>
          <div class="glossary-def">${item.definition}</div>
          <div class="glossary-analogy">Analogy: ${item.analogy}</div>
        </div>`
    ).join('');
  }

  hideTitle(): void {
    this.titleOverlay.classList.add('hidden');
    document.getElementById('ui-root')?.classList.remove('hud-hidden');
  }

  updateSectorsDropdown(sectors: SectorDefinition[], currentIndex: number, unlockedIndex: number): void {
    this.sectorSelect.innerHTML = sectors
      .map((s, idx) => {
        const locked = idx > unlockedIndex;
        return `<option value="${idx}" ${idx === currentIndex ? 'selected' : ''} ${locked ? 'disabled' : ''}>
          ${locked ? '🔒 ' : ''}${s.shortTitle}
        </option>`;
      })
      .join('');
    this.sectorSelect.value = String(currentIndex);
  }

  configureSliceRange(sector: SectorDefinition, sliceMly: number): void {
    this.sliceSlider.min = String(sector.minMly);
    this.sliceSlider.max = String(sector.maxMly);
    this.sliceSlider.value = String(Math.round(sliceMly));
    this.updateSliceReadout(sliceMly);
    this.updateSliceMarkers(sector);

    if (sector.hasDarkEnergyToggle) {
      this.btnEpoch.classList.remove('hidden');
    } else {
      this.btnEpoch.classList.add('hidden');
      this.btnEpoch.classList.remove('active');
    }
  }

  updateSliceReadout(sliceMly: number): void {
    const z = (sliceMly / 13950).toFixed(3);
    this.sliceReadout.textContent = `${Math.round(sliceMly)} Mly (z = ${z})`;
    this.sliceSlider.value = String(Math.round(sliceMly));
  }

  updateSliceMarkers(sector: SectorDefinition): void {
    const span = Math.max(1, sector.maxMly - sector.minMly);
    const markers: string[] = [];

    for (const f of sector.targetFilaments) {
      const pct = ((f.sliceCenterMly - sector.minMly) / span) * 100;
      markers.push(
        `<span class="slice-marker ${f.traced ? 'done-m' : ''}" style="left:${pct.toFixed(1)}%" title="${f.name} (${f.sliceCenterMly} Mly)"></span>`
      );
    }
    for (const v of sector.targetVoids) {
      const pct = ((v.zMly - sector.minMly) / span) * 100;
      markers.push(
        `<span class="slice-marker void-m ${v.mapped ? 'done-m' : ''}" style="left:${pct.toFixed(1)}%" title="${v.name} (${v.zMly} Mly)"></span>`
      );
    }
    this.sliceMarkers.innerHTML = markers.join('');
  }

  updateToolButtons(activeTool: ToolMode): void {
    document.querySelectorAll<HTMLButtonElement>('.tool-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tool === activeTool);
    });
  }

  updateEpochButton(expanded: boolean): void {
    this.btnEpoch.classList.toggle('active', expanded);
    this.btnEpoch.textContent = expanded ? 'Epoch: +5 Gyr' : '+5 Gyr Expansion';
  }

  updateMuteButton(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Muted' : 'SFX On';
  }

  updateHudProgress(sector: SectorDefinition, points: number, scannedCount: number): number {
    const traced = sector.targetFilaments.filter((f) => f.traced).length;
    const totalF = sector.targetFilaments.length;
    const mapped = sector.targetVoids.filter((v) => v.mapped).length;
    const totalV = sector.targetVoids.length;
    const cappedSpec = Math.min(scannedCount, sector.spectrographGoal);

    const totalTasks = totalF + totalV + sector.spectrographGoal;
    const doneTasks = traced + mapped + cappedSpec;
    const pct = Math.round((doneTasks / Math.max(1, totalTasks)) * 100);

    this.progressPctEl.textContent = `${pct}%`;
    this.progressFillEl.style.width = `${pct}%`;
    this.rankEl.textContent = getCartographerRank(points);
    this.pointsEl.textContent = `${points} PTS`;

    this.objList.innerHTML = `
      <div class="obj-row ${cappedSpec >= sector.spectrographGoal ? 'done' : ''}">
        <span>Spectrograph Scans</span>
        <span class="obj-count">${cappedSpec}/${sector.spectrographGoal}</span>
      </div>
      <div class="obj-row ${traced >= totalF ? 'done' : ''}">
        <span>Filaments Traced</span>
        <span class="obj-count">${traced}/${totalF}</span>
      </div>
      <div class="obj-row ${mapped >= totalV ? 'done' : ''}">
        <span>Cosmic Voids Mapped</span>
        <span class="obj-count">${mapped}/${totalV}</span>
      </div>
    `;

    this.updateSliceMarkers(sector);
    return pct;
  }

  updateTutorialStep(step: number, completed: boolean): void {
    if (completed || step < 1 || step > TUTORIAL_STEPS.length) {
      this.tutorialBanner.classList.add('hidden');
      return;
    }
    const info = TUTORIAL_STEPS[step - 1];
    this.tutStepPill.textContent = `STEP ${step}/${TUTORIAL_STEPS.length}`;
    this.tutText.innerHTML = info.text;
    this.tutorialBanner.classList.remove('hidden');
  }

  showSpectrograph(galaxy: GalaxyNode | null): void {
    if (!galaxy) {
      this.spectroCard.classList.add('hidden');
      return;
    }
    this.spectroCard.classList.remove('hidden');
    this.spectroName.textContent = galaxy.name;
    this.spectroZ.textContent = galaxy.redshift.toFixed(4);
    this.spectroMly.textContent = `${Math.round(galaxy.zMly)} Mly`;
    this.spectroVel.textContent = `${galaxy.velocityKms.toLocaleString()} km/s`;
    this.spectroClass.textContent =
      galaxy.massClass === 'cluster'
        ? 'Galaxy Cluster'
        : galaxy.spectrumType === 'quasar'
          ? 'Quasar Beacon'
          : galaxy.spectrumType === 'spiral'
            ? 'Spiral Galaxy'
            : 'Elliptical Galaxy';

    // Draw rest-frame vs redshifted spectral absorption lines (Ca H/K, H-beta, H-alpha)
    const restPcts = [18, 44, 72];
    // Visually exaggerate redshift shift slightly so K-12 learners immediately see lines moving right (redder)
    const shiftPct = Math.min(24, galaxy.redshift * 210);
    this.spectrumBar.innerHTML = restPcts
      .map(
        (p) =>
          `<div class="spectrum-line rest" style="left:${p}%"></div>
           <div class="spectrum-line" style="left:${Math.min(97, p + shiftPct).toFixed(1)}%"></div>`
      )
      .join('');
  }

  showToast(message: string, tone: 'info' | 'good' | 'warn' = 'info'): void {
    this.toastBar.textContent = message;
    this.toastBar.className = `visible ${tone === 'warn' ? 'warn' : tone === 'good' ? 'good' : ''}`;
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastBar.classList.remove('visible');
    }, 3100);
  }

  private setHudHidden(hidden: boolean): void {
    document.getElementById('ui-root')?.classList.toggle('hud-hidden', hidden);
  }

  openWizard(wizardId: string): boolean {
    const wiz = CONCEPT_WIZARDS[wizardId];
    if (!wiz) return false;
    this.activeWizard = wiz;
    this.wizardPageIndex = 0;
    this.renderWizardPage();
    this.wizardModal.classList.remove('hidden');
    this.setHudHidden(true);
    return true;
  }

  private renderWizardPage(): void {
    if (!this.activeWizard) return;
    const page = this.activeWizard.pages[this.wizardPageIndex];
    const total = this.activeWizard.pages.length;
    this.wizardBadge.textContent = this.activeWizard.badge;
    this.wizardTitle.textContent = page.heading;
    this.wizardDiagram.innerHTML = renderWizardDiagramSvg(page.diagram);
    this.wizardBody.textContent = page.body;
    this.wizardAnalogy.innerHTML = `<strong>Think of it like...</strong>${page.analogy}`;
    this.wizardPages.textContent = total > 1 ? `Page ${this.wizardPageIndex + 1} of ${total}` : 'Field Briefing';
    this.btnWizardPrev.style.display = this.wizardPageIndex > 0 ? 'inline-flex' : 'none';
    this.btnWizardNext.textContent = this.wizardPageIndex < total - 1 ? 'Next' : 'Got It!';
  }

  closeWizard(): void {
    this.activeWizard = null;
    this.wizardModal.classList.add('hidden');
    this.setHudHidden(false);
  }

  isWizardOpen(): boolean {
    return !this.wizardModal.classList.contains('hidden');
  }

  openGlossary(): void {
    this.glossaryModal.classList.remove('hidden');
    this.setHudHidden(true);
  }

  closeGlossary(): void {
    this.glossaryModal.classList.add('hidden');
    this.setHudHidden(false);
  }

  showSectorComplete(sector: SectorDefinition, hasNext: boolean): void {
    this.completeTitle.textContent = `${sector.title} Complete!`;
    this.completeBody.textContent = sector.completionTakeaway;
    this.completeAnalogy.innerHTML = `<strong>Astrophysics Takeaway</strong>${sector.completionFact}`;
    this.btnNextSector.textContent = hasNext ? 'Launch Next Sector' : 'Replay Survey';
    this.completeModal.classList.remove('hidden');
    this.setHudHidden(true);
  }
}
