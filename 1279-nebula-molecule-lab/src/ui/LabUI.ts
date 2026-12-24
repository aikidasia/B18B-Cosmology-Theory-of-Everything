import type {
  ConceptPopup,
  GameScreen,
  GameStateSnapshot,
  MoleculeDef,
  SaveData,
} from '../types';
import { MOLECULES, MOLECULE_MAP } from '../data/molecules';
import { GLOSSARY_MAP, GLOSSARY_TERMS } from '../data/glossary';
import { CONCEPT_POPUPS, TUTORIAL_STEPS } from '../data/concepts';
import { drawMoleculeToCanvas } from '../render/moleculeCanvas';
import { drawSpectrumToCanvas } from '../render/spectrumCanvas';
import type { NebulaLabScene } from '../scenes/NebulaLabScene';
import type { LabSoundscape } from '../audio/soundscape';

export interface LabUICallbacks {
  onSaveRequested: (data: SaveData) => void;
}

export class LabUI {
  private scene: NebulaLabScene;
  private sound: LabSoundscape;
  private callbacks: LabUICallbacks;

  private screen: GameScreen = 'title';
  private save: SaveData;

  private currentTarget: MoleculeDef = MOLECULES[0];
  private candidates: MoleculeDef[] = [];
  private selectedCandidateId: string | null = null;
  private eliminatedIds = new Set<string>();
  private hintLevel = 0; // 0 = none, 1 = peak highlighted + clue, 2 = dim one distractor
  private matchedCurrent = false;

  private tutorialActive = false;
  private tutorialStep = 0;
  private activeConcept: ConceptPopup | null = null;
  private glossaryOpen = false;
  private atlasOpen = false;
  private diskFocusMode = false;
  private scanPhase = 0;

  // DOM references
  private titleOverlay!: HTMLElement;
  private hudRoot!: HTMLElement;
  private startBtn!: HTMLButtonElement;
  private catalogCountEl!: HTMLElement;
  private seedingPctEl!: HTMLElement;
  private seedingBarFill!: HTMLElement;
  private tierBadgeEl!: HTMLElement;
  private muteBtn!: HTMLButtonElement;
  private diskViewBtn!: HTMLButtonElement;
  private glossaryBtn!: HTMLButtonElement;
  private atlasBtn!: HTMLButtonElement;

  private mainPanelsEl!: HTMLElement;
  private spectrumCanvas!: HTMLCanvasElement;
  private spectrumTitleEl!: HTMLElement;
  private spectrumOverlayLabel!: HTMLElement;
  private feedbackBanner!: HTMLElement;
  private hintBtn!: HTMLButtonElement;
  private confirmBtn!: HTMLButtonElement;
  private candidateGrid!: HTMLElement;

  private discoveryOverlay!: HTMLElement;
  private discoveryCanvas!: HTMLCanvasElement;
  private discoveryNameEl!: HTMLElement;
  private discoveryFormulaEl!: HTMLElement;
  private discoveryCategoryEl!: HTMLElement;
  private discoverySummaryEl!: HTMLElement;
  private discoveryRealWorldEl!: HTMLElement;
  private discoveryTermsEl!: HTMLElement;
  private nextSignalBtn!: HTMLButtonElement;

  private tutorialOverlay!: HTMLElement;
  private tutorialBadgeEl!: HTMLElement;
  private tutorialTitleEl!: HTMLElement;
  private tutorialBodyEl!: HTMLElement;
  private tutorialNextBtn!: HTMLButtonElement;
  private tutorialSkipBtn!: HTMLButtonElement;

  private conceptOverlay!: HTMLElement;
  private conceptBadgeEl!: HTMLElement;
  private conceptTitleEl!: HTMLElement;
  private conceptBodyEl!: HTMLElement;
  private conceptFactEl!: HTMLElement;
  private conceptTermsEl!: HTMLElement;
  private conceptCloseBtn!: HTMLButtonElement;

  private glossaryDrawer!: HTMLElement;
  private glossaryListEl!: HTMLElement;
  private glossaryCloseBtn!: HTMLButtonElement;

  private atlasModal!: HTMLElement;
  private atlasGridEl!: HTMLElement;
  private atlasCloseBtn!: HTMLButtonElement;

  private victoryOverlay!: HTMLElement;
  private victoryRestartBtn!: HTMLButtonElement;
  private victoryAtlasBtn!: HTMLButtonElement;

  private rafHandle = 0;

  constructor(
    scene: NebulaLabScene,
    sound: LabSoundscape,
    initialSave: SaveData,
    callbacks: LabUICallbacks,
  ) {
    this.scene = scene;
    this.sound = sound;
    this.save = initialSave;
    this.callbacks = callbacks;

    this.bindDOM();
    this.populateGlossary();
    this.updateMuteButton();
    this.scene.setCatalogedMolecules(this.save.catalogedIds);
    this.scene.setDiskViewMode(true);
    this.startCanvasLoop();
  }

  private q<T extends HTMLElement>(id: string): T {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing required UI element #${id}`);
    return el as T;
  }

  private bindDOM(): void {
    this.titleOverlay = this.q('title-overlay');
    this.hudRoot = this.q('hud-root');
    this.startBtn = this.q('start-btn');

    this.catalogCountEl = this.q('catalog-count');
    this.seedingPctEl = this.q('seeding-pct');
    this.seedingBarFill = this.q('seeding-bar-fill');
    this.tierBadgeEl = this.q('tier-badge');
    this.muteBtn = this.q('mute-btn');
    this.diskViewBtn = this.q('disk-view-btn');
    this.glossaryBtn = this.q('glossary-btn');
    this.atlasBtn = this.q('atlas-btn');

    this.mainPanelsEl = this.q('lab-panels');
    this.spectrumCanvas = this.q('spectrum-canvas');
    this.spectrumTitleEl = this.q('spectrum-title');
    this.spectrumOverlayLabel = this.q('spectrum-overlay-label');
    this.feedbackBanner = this.q('feedback-banner');
    this.hintBtn = this.q('hint-btn');
    this.confirmBtn = this.q('confirm-btn');
    this.candidateGrid = this.q('candidate-grid');

    this.discoveryOverlay = this.q('discovery-card');
    this.discoveryCanvas = this.q('discovery-mol-canvas');
    this.discoveryNameEl = this.q('discovery-name');
    this.discoveryFormulaEl = this.q('discovery-formula');
    this.discoveryCategoryEl = this.q('discovery-category');
    this.discoverySummaryEl = this.q('discovery-summary');
    this.discoveryRealWorldEl = this.q('discovery-realworld');
    this.discoveryTermsEl = this.q('discovery-terms');
    this.nextSignalBtn = this.q('next-signal-btn');

    this.tutorialOverlay = this.q('tutorial-overlay');
    this.tutorialBadgeEl = this.q('tutorial-badge');
    this.tutorialTitleEl = this.q('tutorial-title');
    this.tutorialBodyEl = this.q('tutorial-body');
    this.tutorialNextBtn = this.q('tutorial-next-btn');
    this.tutorialSkipBtn = this.q('tutorial-skip-btn');

    this.conceptOverlay = this.q('concept-overlay');
    this.conceptBadgeEl = this.q('concept-badge');
    this.conceptTitleEl = this.q('concept-title');
    this.conceptBodyEl = this.q('concept-body');
    this.conceptFactEl = this.q('concept-fact');
    this.conceptTermsEl = this.q('concept-terms');
    this.conceptCloseBtn = this.q('concept-close-btn');

    this.glossaryDrawer = this.q('glossary-drawer');
    this.glossaryListEl = this.q('glossary-list');
    this.glossaryCloseBtn = this.q('glossary-close-btn');

    this.atlasModal = this.q('atlas-modal');
    this.atlasGridEl = this.q('atlas-grid');
    this.atlasCloseBtn = this.q('atlas-close-btn');

    this.victoryOverlay = this.q('victory-overlay');
    this.victoryRestartBtn = this.q('victory-restart-btn');
    this.victoryAtlasBtn = this.q('victory-atlas-btn');

    // Event bindings
    this.startBtn.addEventListener('click', () => this.startGame());
    this.titleOverlay.addEventListener('click', (e) => {
      if (e.target === this.titleOverlay) this.startGame();
    });

    this.hintBtn.addEventListener('click', () => this.triggerHint());
    this.confirmBtn.addEventListener('click', () => this.submitMatch());
    this.nextSignalBtn.addEventListener('click', () => this.advanceToNextSignal());

    this.muteBtn.addEventListener('click', () => {
      const muted = this.sound.toggleMute();
      this.save.muted = muted;
      this.updateMuteButton();
      this.callbacks.onSaveRequested(this.save);
    });

    this.diskViewBtn.addEventListener('click', () => {
      this.sound.playClick();
      this.diskFocusMode = !this.diskFocusMode;
      this.scene.setDiskViewMode(this.diskFocusMode);
      this.mainPanelsEl.classList.toggle('is-hidden', this.diskFocusMode);
      this.diskViewBtn.textContent = this.diskFocusMode ? 'Lab Bench' : 'Disk View';
    });

    this.glossaryBtn.addEventListener('click', () => {
      this.sound.playClick();
      this.openGlossary();
    });
    this.glossaryCloseBtn.addEventListener('click', () => {
      this.sound.playClick();
      this.closeGlossary();
    });

    this.atlasBtn.addEventListener('click', () => {
      this.sound.playClick();
      this.openAtlas();
    });
    this.atlasCloseBtn.addEventListener('click', () => {
      this.sound.playClick();
      this.closeAtlas();
    });

    this.tutorialNextBtn.addEventListener('click', () => {
      this.sound.playClick();
      this.tutorialStep++;
      if (this.tutorialStep >= TUTORIAL_STEPS.length) {
        this.finishTutorial();
      } else {
        this.renderTutorialStep();
      }
    });
    this.tutorialSkipBtn.addEventListener('click', () => {
      this.sound.playClick();
      this.finishTutorial();
    });

    this.conceptCloseBtn.addEventListener('click', () => {
      this.sound.playClick();
      this.dismissConceptPopup();
    });

    this.victoryRestartBtn.addEventListener('click', () => {
      this.sound.playClick();
      this.resetProgressForNewRun();
    });
    this.victoryAtlasBtn.addEventListener('click', () => {
      this.sound.playClick();
      this.victoryOverlay.classList.add('is-hidden');
      this.openAtlas();
    });

    // Keyboard shortcuts (desktop convenience; touch works directly)
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startGame();
        return;
      }
      if (this.screen !== 'playing') return;
      if (this.activeConcept || this.glossaryOpen || this.atlasOpen) {
        if (e.key === 'Escape') {
          this.closeGlossary();
          this.closeAtlas();
          if (this.activeConcept) this.dismissConceptPopup();
        }
        return;
      }
      if (this.matchedCurrent && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.advanceToNextSignal();
        return;
      }
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (this.candidates[idx]) this.selectCandidate(this.candidates[idx].id, idx);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'd' || e.key === 'D') {
        const curIdx = this.candidates.findIndex((c) => c.id === this.selectedCandidateId);
        const nextIdx = (curIdx + 1) % this.candidates.length;
        if (this.candidates[nextIdx]) this.selectCandidate(this.candidates[nextIdx].id, nextIdx);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'a' || e.key === 'A') {
        const curIdx = this.candidates.findIndex((c) => c.id === this.selectedCandidateId);
        const prevIdx = (curIdx <= 0 ? this.candidates.length - 1 : curIdx - 1);
        if (this.candidates[prevIdx]) this.selectCandidate(this.candidates[prevIdx].id, prevIdx);
      } else if ((e.key === 'Enter' || e.key === ' ') && this.selectedCandidateId) {
        e.preventDefault();
        this.submitMatch();
      } else if (e.key.toLowerCase() === 'h') {
        this.triggerHint();
      }
    });
  }

  enableStartButton(): void {
    this.startBtn.disabled = false;
    this.startBtn.textContent =
      this.save.catalogedIds.length > 0 && this.save.catalogedIds.length < MOLECULES.length
        ? `Continue Lab (${this.save.catalogedIds.length}/${MOLECULES.length})`
        : 'Enter Nebula Lab';
  }

  startGame(): void {
    if (this.screen === 'playing') return;
    this.sound.unlockAndStartBgm();
    this.sound.playClick();

    this.screen = 'playing';
    this.titleOverlay.classList.add('is-hidden');
    this.hudRoot.classList.remove('is-hidden');
    this.diskFocusMode = false;
    this.scene.setDiskViewMode(false);
    this.mainPanelsEl.classList.remove('is-hidden');
    this.diskViewBtn.textContent = 'Disk View';

    this.loadNextUncatalogedMolecule();
    this.updateTopBar();

    if (!this.save.tutorialDone) {
      this.tutorialActive = true;
      this.tutorialStep = 0;
      this.renderTutorialStep();
      this.tutorialOverlay.classList.remove('is-hidden');
    } else {
      this.checkConceptPopups();
    }
  }

  private renderTutorialStep(): void {
    const step = TUTORIAL_STEPS[this.tutorialStep];
    if (!step) return;
    this.tutorialBadgeEl.textContent = step.badge;
    this.tutorialTitleEl.textContent = step.title;
    this.tutorialBodyEl.textContent = step.body;
    this.tutorialNextBtn.textContent =
      this.tutorialStep === TUTORIAL_STEPS.length - 1 ? 'Start Cataloging' : 'Next';
  }

  finishTutorial(): void {
    this.tutorialActive = false;
    this.save.tutorialDone = true;
    this.tutorialOverlay.classList.add('is-hidden');
    this.callbacks.onSaveRequested(this.save);
    this.checkConceptPopups();
  }

  private checkConceptPopups(): void {
    const count = this.save.catalogedIds.length;
    const tier = this.currentTarget.tier;
    let toShow: string | null = null;

    if (!this.save.seenConcepts.includes('spectroscopy')) {
      toShow = 'spectroscopy';
    } else if (count >= 3 && !this.save.seenConcepts.includes('catalysis')) {
      toShow = 'catalysis';
    } else if (tier >= 2 && !this.save.seenConcepts.includes('aromatics')) {
      toShow = 'aromatics';
    } else if (tier >= 3 && !this.save.seenConcepts.includes('seeding')) {
      toShow = 'seeding';
    }

    if (toShow && CONCEPT_POPUPS[toShow]) {
      this.showConceptPopup(CONCEPT_POPUPS[toShow]);
    }
  }

  private showConceptPopup(popup: ConceptPopup): void {
    this.activeConcept = popup;
    this.conceptBadgeEl.textContent = popup.badge;
    this.conceptTitleEl.textContent = popup.title;
    this.conceptBodyEl.textContent = popup.body;
    this.conceptFactEl.textContent = popup.realWorldFact;
    this.renderTermPills(this.conceptTermsEl, popup.terms);
    this.mainPanelsEl.classList.add('is-hidden');
    this.conceptOverlay.classList.remove('is-hidden');
    this.sound.playTierUnlock();
  }

  dismissConceptPopup(): void {
    if (!this.activeConcept) return;
    if (!this.save.seenConcepts.includes(this.activeConcept.id)) {
      this.save.seenConcepts.push(this.activeConcept.id);
      this.callbacks.onSaveRequested(this.save);
    }
    this.activeConcept = null;
    this.conceptOverlay.classList.add('is-hidden');
    if (!this.diskFocusMode && this.screen === 'playing') {
      this.mainPanelsEl.classList.remove('is-hidden');
    }
  }

  private loadNextUncatalogedMolecule(): void {
    const remaining = MOLECULES.filter((m) => !this.save.catalogedIds.includes(m.id));
    if (remaining.length === 0) {
      this.showVictoryScreen();
      return;
    }

    this.currentTarget = remaining[0];
    this.selectedCandidateId = null;
    this.eliminatedIds.clear();
    this.hintLevel = 0;
    this.matchedCurrent = false;
    this.discoveryOverlay.classList.add('is-hidden');

    // Choose 3 distractors from same or adjacent tier for fair, educational comparison
    const pool = MOLECULES.filter(
      (m) => m.id !== this.currentTarget.id && Math.abs(m.tier - this.currentTarget.tier) <= 1,
    );
    // Deterministic-friendly shuffle seeded slightly by target index
    const shuffled = [...pool].sort((a, b) => {
      const ha = this.hashStr(this.currentTarget.id + a.id);
      const hb = this.hashStr(this.currentTarget.id + b.id);
      return ha - hb;
    });
    const distractors = shuffled.slice(0, 3);
    this.candidates = [this.currentTarget, ...distractors].sort((a, b) => {
      const ha = this.hashStr(a.id + this.currentTarget.formula);
      const hb = this.hashStr(b.id + this.currentTarget.formula);
      return ha - hb;
    });

    this.spectrumTitleEl.textContent = `Incoming Cloud Signal • ${this.currentTarget.tierLabel}`;
    this.spectrumOverlayLabel.textContent = 'Select a candidate molecule to overlay its peaks';
    this.setFeedback(
      'Tap a molecule below to compare its dashed cyan radio peaks against the cloud signal.',
      'neutral',
    );
    this.confirmBtn.disabled = true;
    this.hintBtn.disabled = false;
    this.hintBtn.textContent = 'Gentle Hint';

    this.renderCandidateCards();
    this.updateTopBar();
  }

  private hashStr(s: string): number {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  private renderCandidateCards(): void {
    this.candidateGrid.innerHTML = '';
    this.candidates.forEach((mol, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'mol-card';
      card.dataset.molId = mol.id;
      if (this.selectedCandidateId === mol.id) card.classList.add('is-selected');
      if (this.eliminatedIds.has(mol.id)) card.classList.add('is-dimmed');

      const canvas = document.createElement('canvas');
      canvas.className = 'mol-card-canvas';
      canvas.width = 128;
      canvas.height = 76;

      const meta = document.createElement('div');
      meta.className = 'mol-card-meta';
      meta.innerHTML = `
        <div class="mol-card-name">${mol.name}</div>
        <div class="mol-card-formula">${mol.formula}</div>
      `;

      card.appendChild(canvas);
      card.appendChild(meta);
      card.addEventListener('click', () => this.selectCandidate(mol.id, idx));
      this.candidateGrid.appendChild(card);

      // Draw molecule structure onto the card canvas
      drawMoleculeToCanvas(canvas, mol, {
        showLabels: true,
        highlight: this.selectedCandidateId === mol.id,
      });
    });
  }

  selectCandidate(id: string, index = 0): void {
    if (this.matchedCurrent) return;
    const mol = MOLECULE_MAP[id];
    if (!mol) return;

    this.selectedCandidateId = id;
    this.sound.playSelectCandidate(index);
    this.confirmBtn.disabled = false;
    this.spectrumOverlayLabel.textContent = `Comparing: ${mol.name} (${mol.formula}) — cyan dashed peaks`;

    // Update card selection styling
    const cards = this.candidateGrid.querySelectorAll<HTMLButtonElement>('.mol-card');
    cards.forEach((c) => {
      const isSel = c.dataset.molId === id;
      c.classList.toggle('is-selected', isSel);
      const cMol = c.dataset.molId ? MOLECULE_MAP[c.dataset.molId] : undefined;
      const cv = c.querySelector('canvas');
      if (cv && cMol) {
        drawMoleculeToCanvas(cv, cMol, { showLabels: true, highlight: isSel });
      }
    });
  }

  triggerHint(): void {
    if (this.matchedCurrent) return;
    this.sound.playHintChime();

    if (this.hintLevel === 0) {
      this.hintLevel = 1;
      this.setFeedback(`Gentle Hint: ${this.currentTarget.hintClue}`, 'hint');
      this.hintBtn.textContent = 'Narrow Down';
    } else {
      // Gently dim one non-target distractor without penalty
      const remainingDistractors = this.candidates.filter(
        (m) => m.id !== this.currentTarget.id && !this.eliminatedIds.has(m.id),
      );
      if (remainingDistractors.length > 0) {
        this.eliminatedIds.add(remainingDistractors[0].id);
        this.renderCandidateCards();
        this.setFeedback(
          `Gentle Hint: ${remainingDistractors[0].name} doesn’t match the main peak—narrowed down! ${this.currentTarget.hintClue}`,
          'hint',
        );
      } else {
        this.setFeedback(
          `Gentle Hint: Try selecting ${this.currentTarget.name} (${this.currentTarget.formula}) to see its peaks align!`,
          'hint',
        );
      }
      this.hintLevel = 2;
    }
  }

  submitMatch(): boolean {
    if (this.matchedCurrent || !this.selectedCandidateId) return false;

    if (this.selectedCandidateId === this.currentTarget.id) {
      this.matchedCurrent = true;
      if (!this.save.catalogedIds.includes(this.currentTarget.id)) {
        this.save.catalogedIds.push(this.currentTarget.id);
        this.save.score += 100 * this.currentTarget.tier;
      }
      this.callbacks.onSaveRequested(this.save);
      this.updateTopBar();

      // Trigger Phaser Constellation Bloom & Disk Seeding animation!
      this.scene.triggerConstellationBloom(this.currentTarget);
      this.sound.playConstellationBloom();
      navigator.vibrate?.(18);

      this.setFeedback(
        `Spectrum matched! ${this.currentTarget.name} (${this.currentTarget.formula}) is weaving into the constellation canopy and seeding the protoplanetary disk.`,
        'success',
      );
      this.showDiscoveryCard(this.currentTarget);
      return true;
    } else {
      const picked = MOLECULE_MAP[this.selectedCandidateId];
      this.sound.playGentleMismatch();
      const mainPeak = this.getStrongestPeak(this.currentTarget);
      this.setFeedback(
        `Not quite ${picked?.name ?? 'that one'}—compare the brightest cloud peak near ${mainPeak.freq.toFixed(1)} GHz, or tap Gentle Hint anytime!`,
        'warn',
      );
      return false;
    }
  }

  private getStrongestPeak(mol: MoleculeDef) {
    return mol.peaks.reduce((best, p) => (p.intensity > best.intensity ? p : best), mol.peaks[0]);
  }

  private showDiscoveryCard(mol: MoleculeDef): void {
    this.discoveryNameEl.textContent = mol.name;
    this.discoveryFormulaEl.textContent = mol.formula;
    this.discoveryCategoryEl.textContent = `${mol.category} • Seeded into Disk`;
    this.discoverySummaryEl.textContent = mol.plainSummary;
    this.discoveryRealWorldEl.textContent = mol.realWorldLink;
    this.renderTermPills(this.discoveryTermsEl, mol.terms);

    const remaining = MOLECULES.length - this.save.catalogedIds.length;
    this.nextSignalBtn.textContent =
      remaining === 0 ? 'Complete Disk Seeding' : `Next Cloud Signal (${remaining} left)`;

    this.discoveryOverlay.classList.remove('is-hidden');
    drawMoleculeToCanvas(this.discoveryCanvas, mol, {
      showLabels: true,
      highlight: true,
      scale: 1.05,
    });
  }

  private advanceToNextSignal(): void {
    this.sound.playClick();
    this.discoveryOverlay.classList.add('is-hidden');
    this.loadNextUncatalogedMolecule();
    if (this.screen === 'playing') {
      this.checkConceptPopups();
    }
  }

  private showVictoryScreen(): void {
    this.screen = 'gameover';
    this.scene.setDiskViewMode(true);
    this.mainPanelsEl.classList.add('is-hidden');
    this.victoryOverlay.classList.remove('is-hidden');
    this.sound.playTierUnlock();
  }

  private resetProgressForNewRun(): void {
    this.save.catalogedIds = [];
    this.save.score = 0;
    this.callbacks.onSaveRequested(this.save);
    this.scene.setCatalogedMolecules([]);
    this.victoryOverlay.classList.add('is-hidden');
    this.screen = 'playing';
    this.diskFocusMode = false;
    this.scene.setDiskViewMode(false);
    this.mainPanelsEl.classList.remove('is-hidden');
    this.diskViewBtn.textContent = 'Disk View';
    this.loadNextUncatalogedMolecule();
  }

  private renderTermPills(container: HTMLElement, termIds: string[]): void {
    container.innerHTML = '';
    for (const id of termIds) {
      const term = GLOSSARY_MAP[id];
      if (!term) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'term-pill';
      btn.textContent = `? ${term.term}`;
      btn.addEventListener('click', () => {
        this.sound.playClick();
        this.openGlossary(id);
      });
      container.appendChild(btn);
    }
  }

  private populateGlossary(): void {
    this.glossaryListEl.innerHTML = '';
    for (const item of GLOSSARY_TERMS) {
      const card = document.createElement('div');
      card.className = 'glossary-item';
      card.id = `gloss-${item.id}`;
      card.innerHTML = `
        <div class="glossary-term-row">
          <span class="glossary-term">${item.term}</span>
          ${item.pronunciation ? `<span class="glossary-pron">${item.pronunciation}</span>` : ''}
        </div>
        <p class="glossary-def">${item.shortDef}</p>
        <p class="glossary-ex"><strong>In Space:</strong> ${item.example}</p>
      `;
      this.glossaryListEl.appendChild(card);
    }
  }

  openGlossary(focusTermId?: string): void {
    this.glossaryOpen = true;
    this.glossaryDrawer.classList.remove('is-hidden');
    this.glossaryListEl
      .querySelectorAll('.glossary-item.is-highlighted')
      .forEach((el) => el.classList.remove('is-highlighted'));

    if (focusTermId) {
      const target = document.getElementById(`gloss-${focusTermId}`);
      if (target) {
        target.classList.add('is-highlighted');
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }

  closeGlossary(): void {
    this.glossaryOpen = false;
    this.glossaryDrawer.classList.add('is-hidden');
  }

  openAtlas(): void {
    this.atlasOpen = true;
    this.atlasGridEl.innerHTML = '';
    for (const mol of MOLECULES) {
      const unlocked = this.save.catalogedIds.includes(mol.id);
      const cell = document.createElement('div');
      cell.className = `atlas-card ${unlocked ? 'is-unlocked' : 'is-locked'}`;

      const cv = document.createElement('canvas');
      cv.className = 'atlas-canvas';
      cv.width = 110;
      cv.height = 68;

      const info = document.createElement('div');
      info.className = 'atlas-info';
      info.innerHTML = `
        <div class="atlas-name">${unlocked ? mol.name : 'Uncharted Signal'}</div>
        <div class="atlas-formula">${unlocked ? mol.formula : `Tier ${mol.tier} • ???`}</div>
        <div class="atlas-cat">${unlocked ? mol.category : 'Catalog in Lab'}</div>
      `;

      cell.appendChild(cv);
      cell.appendChild(info);
      this.atlasGridEl.appendChild(cell);

      if (unlocked) {
        drawMoleculeToCanvas(cv, mol, { showLabels: false, highlight: true });
      }
    }
    this.atlasModal.classList.remove('is-hidden');
  }

  closeAtlas(): void {
    this.atlasOpen = false;
    this.atlasModal.classList.add('is-hidden');
  }

  private setFeedback(msg: string, tone: 'neutral' | 'hint' | 'warn' | 'success'): void {
    this.feedbackBanner.textContent = msg;
    this.feedbackBanner.dataset.tone = tone;
  }

  private updateTopBar(): void {
    const count = this.save.catalogedIds.length;
    const total = MOLECULES.length;
    const pct = Math.round((count / total) * 100);
    this.catalogCountEl.textContent = `${count} / ${total}`;
    this.seedingPctEl.textContent = `${pct}%`;
    this.seedingBarFill.style.width = `${pct}%`;
    this.tierBadgeEl.textContent = this.currentTarget.tierLabel;
  }

  private updateMuteButton(): void {
    const muted = this.sound.isMuted();
    this.muteBtn.textContent = muted ? 'Sound: Off' : 'Sound: On';
    this.muteBtn.setAttribute('aria-pressed', String(!muted));
  }

  private startCanvasLoop(): void {
    const tick = () => {
      this.scanPhase = (this.scanPhase + 0.004) % 1;
      if (this.screen === 'playing' && !this.diskFocusMode) {
        const overlayMol = this.selectedCandidateId
          ? MOLECULE_MAP[this.selectedCandidateId] ?? null
          : null;
        let strongestIdx = 0;
        this.currentTarget.peaks.forEach((p, idx) => {
          if (p.intensity > this.currentTarget.peaks[strongestIdx].intensity) {
            strongestIdx = idx;
          }
        });
        drawSpectrumToCanvas(this.spectrumCanvas, {
          target: this.currentTarget,
          overlay: overlayMol,
          hintPeakIndex: this.hintLevel > 0 ? strongestIdx : null,
          matched: this.matchedCurrent,
          scanPhase: this.scanPhase,
        });
      }
      this.rafHandle = requestAnimationFrame(tick);
    };
    this.rafHandle = requestAnimationFrame(tick);
  }

  getStateSnapshot(): GameStateSnapshot {
    const count = this.save.catalogedIds.length;
    const rank =
      count >= 21
        ? 'Master Astrochemist'
        : count >= 15
          ? 'Prebiotic Specialist'
          : count >= 8
            ? 'Organic Spectroscopist'
            : 'Nebula Observer';

    return {
      screen: this.screen,
      score: this.save.score,
      lives: 99,
      catalogedCount: count,
      totalMolecules: MOLECULES.length,
      seedingPercent: Math.round((count / MOLECULES.length) * 100),
      currentTier: this.currentTarget.tier,
      currentMoleculeId: this.currentTarget.id,
      selectedCandidateId: this.selectedCandidateId,
      tutorialActive: this.tutorialActive,
      player: {
        rank,
        catalogedCount: count,
      },
    };
  }

  dispose(): void {
    cancelAnimationFrame(this.rafHandle);
  }
}
