import {
  GLOSSARY_ENTRIES,
  PHASE_POPUPS,
  TUTORIAL_STEPS,
} from '../data/education';
import { AudioController } from '../systems/audio';
import { HorizonSimulation, WIN_MIN_BITS } from '../systems/simulation';
import { SimPhase, SimSnapshot } from '../types';

export class OverlayController {
  private sim: HorizonSimulation;
  private audio: AudioController;
  private isTouch: boolean;

  private titleOverlay = document.getElementById('title-overlay') as HTMLElement;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private topHud = document.getElementById('top-hud') as HTMLElement;
  private hintStrip = document.getElementById('hint-strip') as HTMLElement;

  private phasePill = document.getElementById('phase-pill') as HTMLElement;
  private phaseLabel = document.getElementById('phase-label') as HTMLElement;
  private bitsCounter = document.getElementById('bits-counter') as HTMLElement;
  private scoreCounter = document.getElementById('score-counter') as HTMLElement;
  private accuracyCounter = document.getElementById('accuracy-counter') as HTMLElement;

  private btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private btnTutorial = document.getElementById('btn-tutorial') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private tutorialCard = document.getElementById('tutorial-card') as HTMLElement;
  private tutorialStepBadge = document.getElementById('tutorial-step-badge') as HTMLElement;
  private tutorialTitle = document.getElementById('tutorial-title') as HTMLElement;
  private tutorialBody = document.getElementById('tutorial-body') as HTMLElement;
  private btnTutorialNext = document.getElementById('btn-tutorial-next') as HTMLButtonElement;
  private btnTutorialSkip = document.getElementById('btn-tutorial-skip') as HTMLButtonElement;

  private phaseModal = document.getElementById('phase-modal') as HTMLElement;
  private phaseModalKicker = document.getElementById('phase-modal-kicker') as HTMLElement;
  private phaseModalTitle = document.getElementById('phase-modal-title') as HTMLElement;
  private phaseModalBody = document.getElementById('phase-modal-body') as HTMLElement;
  private phaseModalCallout = document.getElementById('phase-modal-callout') as HTMLElement;
  private btnPhaseContinue = document.getElementById('btn-phase-continue') as HTMLButtonElement;

  private summaryModal = document.getElementById('summary-modal') as HTMLElement;
  private summaryKicker = document.getElementById('summary-kicker') as HTMLElement;
  private summaryTitle = document.getElementById('summary-title') as HTMLElement;
  private summaryBody = document.getElementById('summary-body') as HTMLElement;
  private summaryBits = document.getElementById('summary-bits') as HTMLElement;
  private summaryEntropy = document.getElementById('summary-entropy') as HTMLElement;
  private summaryAccuracy = document.getElementById('summary-accuracy') as HTMLElement;
  private summaryScore = document.getElementById('summary-score') as HTMLElement;
  private summaryTakeaway = document.getElementById('summary-takeaway') as HTMLElement;
  private btnSummaryGlossary = document.getElementById('btn-summary-glossary') as HTMLButtonElement;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  private glossaryBackdrop = document.getElementById('glossary-backdrop') as HTMLElement;
  private glossaryList = document.getElementById('glossary-list') as HTMLElement;
  private btnGlossaryClose = document.getElementById('btn-glossary-close') as HTMLButtonElement;

  private tutorialStepIdx = -1;
  private hasSeenTutorial = false;
  private pauseReasons: Set<string> = new Set();

  constructor(sim: HorizonSimulation, audio: AudioController) {
    this.sim = sim;
    this.audio = audio;
    this.isTouch = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;

    this.populateGlossary();
    this.bindEvents();
    this.updateMuteLabel();
  }

  public markSceneReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'Start Simulation';
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = '';
    for (const entry of GLOSSARY_ENTRIES) {
      const item = document.createElement('div');
      item.className = 'glossary-item';
      item.innerHTML = `<div class="glossary-term">${entry.term}</div><p class="glossary-def">${entry.definition}</p>`;
      this.glossaryList.appendChild(item);
    }
  }

  private addPauseReason(reason: string): void {
    this.pauseReasons.add(reason);
    this.sim.paused = this.pauseReasons.size > 0;
  }

  private removePauseReason(reason: string): void {
    this.pauseReasons.delete(reason);
    this.sim.paused = this.pauseReasons.size > 0;
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.startSimulation();
    });

    this.btnGlossary.addEventListener('click', () => {
      this.audio.playClick();
      this.openGlossary();
    });

    this.btnGlossaryClose.addEventListener('click', () => {
      this.audio.playClick();
      this.closeGlossary();
    });

    this.glossaryBackdrop.addEventListener('click', (e) => {
      if (e.target === this.glossaryBackdrop) {
        this.audio.playClick();
        this.closeGlossary();
      }
    });

    this.btnTutorial.addEventListener('click', () => {
      this.audio.playClick();
      this.openTutorial();
    });

    this.btnTutorialNext.addEventListener('click', () => {
      this.audio.playClick();
      this.advanceTutorial();
    });

    this.btnTutorialSkip.addEventListener('click', () => {
      this.audio.playClick();
      this.closeTutorial();
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteLabel();
    });

    this.btnPhaseContinue.addEventListener('click', () => {
      this.audio.playClick();
      this.phaseModal.classList.add('hidden');
      this.removePauseReason('phase_popup');
    });

    this.btnSummaryGlossary.addEventListener('click', () => {
      this.audio.playClick();
      this.openGlossary();
    });

    this.btnRestart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.summaryModal.classList.add('hidden');
      this.pauseReasons.clear();
      this.sim.startNewRun();
      this.topHud.classList.remove('hidden');
      this.hintStrip.classList.remove('hidden');
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!this.glossaryBackdrop.classList.contains('hidden')) {
          this.closeGlossary();
        } else if (this.tutorialStepIdx >= 0) {
          this.closeTutorial();
        } else {
          this.sim.selectedPhotonId = null;
          this.sim.selectedTileId = null;
          this.sim.emitState();
        }
      } else if (e.key === 'g' || e.key === 'G') {
        if (this.sim.screen !== 'title') {
          if (this.glossaryBackdrop.classList.contains('hidden')) this.openGlossary();
          else this.closeGlossary();
        }
      } else if (e.key === 'm' || e.key === 'M') {
        this.audio.toggleMute();
        this.updateMuteLabel();
      }
    });

    // Subscribe to simulation events
    this.sim.on('stateChange', (snap) => this.syncHud(snap));
    this.sim.on('bitImprinted', () => this.audio.playImprint());
    this.sim.on('photonLogged', () => this.audio.playPhoton());
    this.sim.on('bitLinked', (_tid, _kind, streak) => {
      this.audio.playLink(streak);
      navigator.vibrate?.(15);
    });
    this.sim.on('mismatch', () => this.audio.playError());
    this.sim.on('horizonShrink', () => this.audio.playShrink());
    this.sim.on('phaseReached', (phase) => this.showPhasePopup(phase));
    this.sim.on('simFinished', (snap) => this.showSummary(snap));
  }

  public startSimulation(): void {
    this.titleOverlay.classList.add('hidden');
    this.summaryModal.classList.add('hidden');
    this.topHud.classList.remove('hidden');
    this.hintStrip.classList.remove('hidden');
    this.pauseReasons.clear();
    this.sim.startNewRun();

    if (!this.hasSeenTutorial) {
      this.hasSeenTutorial = true;
      this.openTutorial();
    }
  }

  private openTutorial(): void {
    this.tutorialStepIdx = 0;
    this.addPauseReason('tutorial');
    this.renderTutorialStep();
    this.tutorialCard.classList.remove('hidden');
  }

  private advanceTutorial(): void {
    this.tutorialStepIdx++;
    if (this.tutorialStepIdx >= TUTORIAL_STEPS.length) {
      this.closeTutorial();
    } else {
      this.renderTutorialStep();
    }
  }

  private renderTutorialStep(): void {
    const step = TUTORIAL_STEPS[this.tutorialStepIdx];
    this.tutorialStepBadge.textContent = `Step ${this.tutorialStepIdx + 1} of ${TUTORIAL_STEPS.length}`;
    this.tutorialTitle.textContent = step.title;
    this.tutorialBody.textContent = this.isTouch ? step.bodyTouch : step.bodyDesktop;
    this.btnTutorialNext.textContent =
      this.tutorialStepIdx === TUTORIAL_STEPS.length - 1 ? 'Start Lab' : 'Next';
    this.sim.tutorialHighlight = step.highlight;
  }

  private closeTutorial(): void {
    this.tutorialStepIdx = -1;
    this.sim.tutorialHighlight = null;
    this.tutorialCard.classList.add('hidden');
    this.removePauseReason('tutorial');
  }

  private showPhasePopup(phase: Exclude<SimPhase, 'early'>): void {
    const content = PHASE_POPUPS[phase];
    this.audio.playPhase();
    this.addPauseReason('phase_popup');
    this.phaseModalKicker.textContent = content.kicker;
    this.phaseModalTitle.textContent = content.title;
    this.phaseModalBody.textContent = content.body;
    this.phaseModalCallout.textContent = content.callout;
    this.phaseModal.classList.remove('hidden');
  }

  private openGlossary(): void {
    this.addPauseReason('glossary');
    this.glossaryBackdrop.classList.remove('hidden');
  }

  private closeGlossary(): void {
    this.glossaryBackdrop.classList.add('hidden');
    this.removePauseReason('glossary');
  }

  private showSummary(snap: SimSnapshot): void {
    this.phaseModal.classList.add('hidden');
    this.tutorialCard.classList.add('hidden');
    this.sim.tutorialHighlight = null;

    if (snap.victory) {
      this.audio.playVictory();
      this.summaryKicker.textContent = 'Quantum Information Preserved!';
      this.summaryTitle.textContent = 'Page Curve Verified';
      this.summaryBody.textContent =
        'Outstanding cosmology! By linking late-stage Hawking photons to the bits imprinted on the shrinking 2D event horizon, you proved that quantum information escaped rather than vanishing forever.';
      this.summaryTakeaway.textContent =
        'Key Takeaway: Instead of rising forever like classical physics predicted, your Entanglement Entropy peaked at Page Time and fell back down—matching the Holographic Principle and Don Page’s quantum curve!';
    } else {
      this.audio.playShrink();
      this.summaryKicker.textContent = 'Evaporation Complete • Residual Entropy';
      this.summaryTitle.textContent = 'Horizon Faded Before Full Recovery';
      this.summaryBody.textContent = `The black hole finished evaporating with ${snap.bitsRecovered} of ${snap.totalBits} bits decoded (goal: ${WIN_MIN_BITS}+ bits). Because the shrinking horizon faded before enough correlations were matched, entropy remained unrecovered.`;
      this.summaryTakeaway.textContent =
        'Tip: As soon as Page Time hits, watch for color-and-symbol-coded Hawking photons (↑, ↓, +, −) around the rim and quickly pair each one with its matching imprinted tile on the 2D grid!';
    }

    this.summaryBits.textContent = `${snap.bitsRecovered} / ${snap.totalBits}`;
    this.summaryEntropy.textContent = snap.currentEntropy.toFixed(2);
    this.summaryAccuracy.textContent = `${snap.accuracy}%`;
    this.summaryScore.textContent = `${snap.score}`;
    this.summaryModal.classList.remove('hidden');
  }

  private syncHud(snap: SimSnapshot): void {
    this.bitsCounter.textContent = `${snap.bitsRecovered} / ${snap.totalBits} bits`;
    this.scoreCounter.textContent = `${snap.score}`;
    this.accuracyCounter.textContent = `${snap.accuracy}%`;

    this.phasePill.className = `phase-pill phase-${snap.phase}`;
    const actionWord = this.isTouch ? 'Tap' : 'Click';

    if (snap.phase === 'early') {
      this.phaseLabel.textContent = 'Early Evaporation';
      this.hintStrip.textContent = `Early Stage: ${actionWord} random (?) Hawking photons to log rising entropy while bits imprint on the 2D horizon.`;
    } else if (snap.phase === 'page_time') {
      this.phaseLabel.textContent = 'Page Time';
      this.hintStrip.textContent =
        snap.selectedPhotonId !== null
          ? `Photon selected! Now ${actionWord.toLowerCase()} its matching symbol bit on the 2D grid.`
          : `Page Time! ${actionWord} a correlated Hawking photon (↑ ↓ + −), then its matching imprinted bit on the grid!`;
    } else {
      this.phaseLabel.textContent = 'Late Evaporation';
      this.hintStrip.textContent =
        snap.selectedPhotonId !== null
          ? `Link active! ${actionWord} the matching imprinted bit before the horizon shrinks!`
          : `Late Stage: Horizon shrinking! Rapidly link correlated photons to matching grid bits to drive entropy to zero!`;
    }
  }

  private updateMuteLabel(): void {
    this.btnMute.textContent = this.audio.isMuted() ? 'Sound: Off' : 'Sound: On';
  }
}
