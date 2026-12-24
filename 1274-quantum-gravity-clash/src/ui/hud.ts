import EventEmitter from 'eventemitter3';
import { CONCEPTS, GLOSSARY_ORDER, TUTORIAL_STEPS } from '../data/education';
import type { ConceptId, GameStateSnapshot, TheoryMode } from '../types';
import { gameAudio } from '../systems/audio';
import { getSaveData } from '../systems/storage';

export interface TouchInputState {
  left: boolean;
  right: boolean;
  jumpJustPressed: boolean;
  actionJustPressed: boolean;
}

export const gameBus = new EventEmitter();

export class HudController {
  private hudTop = document.getElementById('hud-top')!;
  private titleScreen = document.getElementById('title-screen')!;
  private conceptModal = document.getElementById('concept-modal')!;
  private glossaryModal = document.getElementById('glossary-modal')!;
  private endModal = document.getElementById('end-modal')!;
  private tutorialBar = document.getElementById('tutorial-bar')!;
  private touchControls = document.getElementById('touch-controls')!;
  private zoneBanner = document.getElementById('zone-banner')!;

  private fulcrumNeedle = document.getElementById('fulcrum-needle')!;
  private balanceLabel = document.getElementById('balance-label')!;
  private stabilityFill = document.getElementById('stability-fill')!;
  private stabilityPct = document.getElementById('stability-pct')!;
  private hudScale = document.getElementById('hud-scale')!;
  private hudEquations = document.getElementById('hud-equations')!;
  private hudScore = document.getElementById('hud-score')!;

  private btnModeLqg = document.getElementById('btn-mode-lqg') as HTMLButtonElement;
  private btnModeStr = document.getElementById('btn-mode-str') as HTMLButtonElement;
  private btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnTitleGlossary = document.getElementById('btn-title-glossary') as HTMLButtonElement;
  private btnConceptOk = document.getElementById('btn-concept-ok') as HTMLButtonElement;
  private btnGlossaryClose = document.getElementById('btn-glossary-close') as HTMLButtonElement;
  private btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;
  private btnEndGlossary = document.getElementById('btn-end-glossary') as HTMLButtonElement;
  private btnTutorialSkip = document.getElementById('tutorial-skip') as HTMLButtonElement;

  private tcLeft = document.getElementById('tc-left') as HTMLButtonElement;
  private tcRight = document.getElementById('tc-right') as HTMLButtonElement;
  private tcJump = document.getElementById('tc-jump') as HTMLButtonElement;
  private tcSwitch = document.getElementById('tc-switch') as HTMLButtonElement;
  private tcAction = document.getElementById('tc-action') as HTMLButtonElement;

  private titleControlsHint = document.getElementById('title-controls-hint')!;
  private tutorialStepLabel = document.getElementById('tutorial-step-label')!;
  private tutorialText = document.getElementById('tutorial-text')!;

  public touchState: TouchInputState = {
    left: false,
    right: false,
    jumpJustPressed: false,
    actionJustPressed: false,
  };

  private isTouchDevice = false;
  private bannerTimer: number | null = null;
  private modalOpen = false;
  private lastScreen: string = 'title';
  private sceneReady = false;
  private startQueued = false;

  constructor() {
    this.detectTouchMode();
    window.addEventListener('resize', () => this.detectTouchMode());
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') {
        this.isTouchDevice = true;
        this.updateTouchVisibility();
      }
    }, { passive: true });

    this.bindButtons();
    this.bindTouchPads();
    this.updateMuteIcon();
  }

  public markSceneReady(): void {
    this.sceneReady = true;
    if (this.startQueued) {
      this.startQueued = false;
      gameBus.emit('ui:start');
    }
  }

  private detectTouchMode(): void {
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const narrow = window.innerWidth <= 900;
    this.isTouchDevice = coarse || narrow || 'ontouchstart' in window;
    this.titleControlsHint.textContent = this.isTouchDevice
      ? 'Move: ◀ / ▶ · Jump: JUMP · Switch Theory: LQG⇄STR · Activate: LINK / TUNE or Tap Nodes'
      : 'Move: A/D or Arrows · Jump: Space · Theories: 1 & 2 · Activate Tool: E or Click';
    this.updateTouchVisibility();
  }

  private updateTouchVisibility(): void {
    const show = this.isTouchDevice && this.lastScreen === 'playing' && !this.modalOpen;
    this.touchControls.classList.toggle('active', show);
  }

  private bindButtons(): void {
    this.btnStart.addEventListener('click', () => {
      gameAudio.unlockAndStartBgm();
      gameAudio.playSfx('ui_click');
      if (this.sceneReady) {
        gameBus.emit('ui:start');
      } else {
        this.startQueued = true;
      }
    });

    this.btnPlayAgain.addEventListener('click', () => {
      gameAudio.unlockAndStartBgm();
      gameAudio.playSfx('ui_click');
      this.endModal.classList.add('hidden');
      this.modalOpen = false;
      gameBus.emit('ui:restart');
    });

    this.btnModeLqg.addEventListener('click', () => {
      gameAudio.unlockAndStartBgm();
      gameBus.emit('ui:setTheory', 'lqg');
    });

    this.btnModeStr.addEventListener('click', () => {
      gameAudio.unlockAndStartBgm();
      gameBus.emit('ui:setTheory', 'string');
    });

    this.btnGlossary.addEventListener('click', () => {
      gameAudio.playSfx('ui_click');
      this.openGlossary();
    });

    this.btnTitleGlossary.addEventListener('click', () => {
      gameAudio.playSfx('ui_click');
      this.openGlossary();
    });

    this.btnEndGlossary.addEventListener('click', () => {
      gameAudio.playSfx('ui_click');
      this.openGlossary();
    });

    this.btnGlossaryClose.addEventListener('click', () => {
      gameAudio.playSfx('ui_click');
      this.closeGlossary();
    });

    this.btnConceptOk.addEventListener('click', () => {
      gameAudio.playSfx('ui_click');
      this.closeConceptModal();
    });

    this.btnTutorialSkip.addEventListener('click', () => {
      gameAudio.playSfx('ui_click');
      gameBus.emit('ui:skipTutorial');
    });

    this.btnMute.addEventListener('click', () => {
      gameAudio.toggleMute();
      this.updateMuteIcon();
    });

    // Allow Enter/Space/Escape to dismiss concept or glossary modals
    window.addEventListener('keydown', (e) => {
      if (!this.conceptModal.classList.contains('hidden')) {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
          e.preventDefault();
          gameAudio.playSfx('ui_click');
          this.closeConceptModal();
        }
      } else if (!this.glossaryModal.classList.contains('hidden')) {
        if (e.code === 'Escape' || e.code === 'KeyG') {
          e.preventDefault();
          gameAudio.playSfx('ui_click');
          this.closeGlossary();
        }
      } else if (this.lastScreen === 'playing' && e.code === 'KeyG') {
        e.preventDefault();
        gameAudio.playSfx('ui_click');
        this.openGlossary();
      }
    });
  }

  private bindTouchPads(): void {
    const bindHold = (btn: HTMLButtonElement, onChange: (down: boolean) => void) => {
      const start = (e: Event) => {
        e.preventDefault();
        gameAudio.unlockAndStartBgm();
        btn.classList.add('pressed');
        onChange(true);
      };
      const end = (e: Event) => {
        e.preventDefault();
        btn.classList.remove('pressed');
        onChange(false);
      };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointercancel', end);
      btn.addEventListener('pointerleave', end);
    };

    bindHold(this.tcLeft, (d) => { this.touchState.left = d; });
    bindHold(this.tcRight, (d) => { this.touchState.right = d; });

    this.tcJump.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      gameAudio.unlockAndStartBgm();
      this.tcJump.classList.add('pressed');
      this.touchState.jumpJustPressed = true;
    });
    const clearJump = () => this.tcJump.classList.remove('pressed');
    this.tcJump.addEventListener('pointerup', clearJump);
    this.tcJump.addEventListener('pointercancel', clearJump);

    this.tcAction.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      gameAudio.unlockAndStartBgm();
      this.tcAction.classList.add('pressed');
      this.touchState.actionJustPressed = true;
    });
    const clearAction = () => this.tcAction.classList.remove('pressed');
    this.tcAction.addEventListener('pointerup', clearAction);
    this.tcAction.addEventListener('pointercancel', clearAction);

    this.tcSwitch.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      gameAudio.unlockAndStartBgm();
      this.tcSwitch.classList.add('pressed');
      gameBus.emit('ui:toggleTheory');
    });
    const clearSwitch = () => this.tcSwitch.classList.remove('pressed');
    this.tcSwitch.addEventListener('pointerup', clearSwitch);
    this.tcSwitch.addEventListener('pointercancel', clearSwitch);
  }

  private updateMuteIcon(): void {
    this.btnMute.textContent = gameAudio.isMuted() ? '🔇' : '🔊';
  }

  public isModalOpen(): boolean {
    return this.modalOpen;
  }

  public syncState(snap: GameStateSnapshot): void {
    this.lastScreen = snap.screen;

    if (snap.screen === 'title') {
      this.titleScreen.classList.remove('hidden');
      this.hudTop.classList.add('hidden');
      this.tutorialBar.classList.add('hidden');
      this.endModal.classList.add('hidden');
      this.updateTouchVisibility();
      return;
    }

    this.titleScreen.classList.add('hidden');
    this.hudTop.classList.remove('hidden');

    // Balance fulcrum needle: -100 -> 6%, 0 -> 50%, +100 -> 94%
    const clampedBal = Math.max(-100, Math.min(100, snap.balance));
    const pct = 50 + clampedBal * 0.44;
    this.fulcrumNeedle.style.left = `${pct.toFixed(1)}%`;

    if (Math.abs(clampedBal) <= 24) {
      this.balanceLabel.textContent = 'BALANCED';
      this.balanceLabel.style.color = '#4effb8';
    } else if (clampedBal < -24) {
      this.balanceLabel.textContent = 'TOO SMOOTH · USE LQG';
      this.balanceLabel.style.color = '#ffbe4d';
    } else {
      this.balanceLabel.textContent = 'FOAM SPIKE · USE STRINGS';
      this.balanceLabel.style.color = '#4de8ff';
    }

    const stab = Math.max(0, Math.min(100, Math.round(snap.stability)));
    this.stabilityFill.style.width = `${stab}%`;
    this.stabilityPct.textContent = `${stab}%`;
    if (stab > 55) {
      this.stabilityFill.style.background = 'linear-gradient(90deg, #4de8ff, #4effb8)';
    } else if (stab > 28) {
      this.stabilityFill.style.background = 'linear-gradient(90deg, #ffbe4d, #ff8f3a)';
    } else {
      this.stabilityFill.style.background = 'linear-gradient(90deg, #ff4b72, #f466d8)';
    }

    this.hudScale.textContent = snap.scaleLabel;
    this.hudEquations.textContent = `${snap.equationsCollected} / ${snap.totalEquations}`;
    this.hudScore.textContent = `${Math.round(snap.score)}`;

    this.updateTheoryButtons(snap.theoryMode);

    // Tutorial bar
    if (snap.screen === 'playing' && snap.tutorialStep >= 0 && snap.tutorialStep < TUTORIAL_STEPS.length) {
      const step = TUTORIAL_STEPS[snap.tutorialStep];
      this.tutorialStepLabel.textContent = `STEP ${snap.tutorialStep + 1} OF ${TUTORIAL_STEPS.length} · INTERACTIVE GUIDE`;
      this.tutorialText.textContent = this.isTouchDevice ? step.touchText : step.desktopText;
      this.tutorialBar.classList.remove('hidden');
    } else {
      this.tutorialBar.classList.add('hidden');
    }

    this.updateTouchVisibility();
  }

  private updateTheoryButtons(mode: TheoryMode): void {
    this.btnModeLqg.classList.toggle('active-lqg', mode === 'lqg');
    this.btnModeStr.classList.toggle('active-string', mode === 'string');
    this.tcAction.textContent = mode === 'lqg' ? 'LINK' : 'TUNE';
  }

  public showBanner(text: string, warning = false, durationMs = 2600): void {
    this.zoneBanner.textContent = text;
    this.zoneBanner.classList.toggle('warning', warning);
    this.zoneBanner.classList.add('visible');
    if (this.bannerTimer !== null) {
      window.clearTimeout(this.bannerTimer);
    }
    this.bannerTimer = window.setTimeout(() => {
      this.zoneBanner.classList.remove('visible');
    }, durationMs);
  }

  public showConceptModal(id: ConceptId): void {
    const entry = CONCEPTS[id];
    if (!entry) return;
    (document.getElementById('concept-tag')!).textContent = entry.tag;
    (document.getElementById('concept-title')!).textContent = entry.title;
    (document.getElementById('concept-body')!).textContent = entry.plainDefinition;
    (document.getElementById('concept-realworld')!).textContent = entry.realWorldConnection;

    this.conceptModal.classList.remove('hidden');
    this.modalOpen = true;
    this.updateTouchVisibility();
    gameBus.emit('ui:modalPaused', true);
  }

  public closeConceptModal(): void {
    this.conceptModal.classList.add('hidden');
    this.modalOpen = false;
    this.updateTouchVisibility();
    gameBus.emit('ui:modalPaused', false);
  }

  public openGlossary(): void {
    const list = document.getElementById('glossary-list')!;
    const discovered = new Set(getSaveData().discoveredConcepts);
    list.innerHTML = '';

    for (const id of GLOSSARY_ORDER) {
      const c = CONCEPTS[id];
      const isFound = discovered.has(id);
      const item = document.createElement('div');
      item.className = `glossary-item${isFound ? ' discovered' : ''}`;
      item.innerHTML = `
        <div class="glossary-item-head">
          <span class="glossary-term">${c.term}</span>
          <span class="glossary-status">${isFound ? 'Discovered' : 'Reference'}</span>
        </div>
        <p class="glossary-def">${c.plainDefinition}</p>
        <p class="glossary-real"><strong>Real World:</strong> ${c.realWorldConnection}</p>
      `;
      list.appendChild(item);
    }

    this.glossaryModal.classList.remove('hidden');
    this.modalOpen = true;
    this.updateTouchVisibility();
    gameBus.emit('ui:modalPaused', true);
  }

  public closeGlossary(): void {
    this.glossaryModal.classList.add('hidden');
    this.modalOpen = false;
    this.updateTouchVisibility();
    gameBus.emit('ui:modalPaused', false);
  }

  public showEndReport(params: {
    victory: boolean;
    score: number;
    stability: number;
    equationsCollected: number;
    totalEquations: number;
    workflows: string[];
  }): void {
    const eyebrow = document.getElementById('end-eyebrow')!;
    const title = document.getElementById('end-title')!;
    const summary = document.getElementById('end-summary')!;
    const scoreEl = document.getElementById('end-score')!;
    const stabEl = document.getElementById('end-stability')!;
    const eqEl = document.getElementById('end-equations')!;
    const wfEl = document.getElementById('end-workflows')!;

    if (params.victory) {
      eyebrow.textContent = 'PLANCK CORE STABILIZED · VICTORY';
      title.textContent = 'Singularity Tamed!';
      summary.textContent =
        'You bridged smooth General Relativity and jittery Quantum Foam using both Loop Quantum Gravity spin networks and vibrating 1D String harmonics!';
    } else {
      eyebrow.textContent = 'EQUATIONS DIVERGED · TRY AGAIN';
      title.textContent = 'Infinity Surge Overload';
      summary.textContent =
        'Spacetime stability collapsed into a mathematical infinity. Keep your Relativity ↔ Quantum balance near the center by combining LQG Spin Networks and String Theory harmonics!';
    }

    scoreEl.textContent = `${Math.round(params.score)}`;
    stabEl.textContent = `${Math.round(params.stability)}%`;
    eqEl.textContent = `${params.equationsCollected}/${params.totalEquations}`;
    wfEl.textContent =
      params.workflows.length > 0
        ? params.workflows.join(' · ')
        : 'Dimensional Analysis · Keep collecting Golden Equations to unlock real-world lab workflows!';

    this.endModal.classList.remove('hidden');
    this.modalOpen = true;
    this.updateTouchVisibility();
  }
}
