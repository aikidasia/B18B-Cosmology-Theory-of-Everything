import {
  CONCEPT_EXPLANATIONS,
  GLOSSARY_ENTRIES,
  MODE_CONFIG,
  TUTORIAL_STEPS,
} from '../data/education';
import { gameEvents } from '../systems/events';
import { ConceptId, LabMode, LabTelemetry } from '../types';

export class HudController {
  private titleOverlay: HTMLElement;
  private uiRoot: HTMLElement;
  private btnStart: HTMLButtonElement;

  private modePill: HTMLElement;
  private valContainment: HTMLElement;
  private barContainment: HTMLElement;
  private labelOutput: HTMLElement;
  private valOutput: HTMLElement;
  private barOutput: HTMLElement;
  private valStrain: HTMLElement;
  private barStrain: HTMLElement;
  private valProb: HTMLElement;
  private valScore: HTMLElement;

  private btnModeSwitch: HTMLButtonElement;
  private btnGlossary: HTMLButtonElement;
  private btnMute: HTMLButtonElement;
  private surgeBanner: HTMLElement;

  private tutorialCard: HTMLElement;
  private tutStepTag: HTMLElement;
  private tutTitle: HTMLElement;
  private tutBody: HTMLElement;
  private btnTutSkip: HTMLButtonElement;

  private sliderBarrier: HTMLInputElement;
  private sliderEnergy: HTMLInputElement;
  private sliderDx: HTMLInputElement;
  private readoutBarrier: HTMLElement;
  private readoutEnergy: HTMLElement;
  private readoutDx: HTMLElement;
  private btnLaunch: HTMLButtonElement;
  private btnAuto: HTMLButtonElement;

  private conceptModal: HTMLElement;
  private conceptKicker: HTMLElement;
  private conceptTitle: HTMLElement;
  private conceptBody: HTMLElement;
  private conceptRealworld: HTMLElement;
  private btnConceptOk: HTMLButtonElement;
  private btnConceptGlossary: HTMLButtonElement;

  private endModal: HTMLElement;
  private endKicker: HTMLElement;
  private endTitle: HTMLElement;
  private endBody: HTMLElement;
  private endStats: HTMLElement;
  private btnEndReplay: HTMLButtonElement;
  private btnEndNext: HTMLButtonElement;

  private glossaryDrawer: HTMLElement;
  private glossaryList: HTMLElement;
  private btnGlossaryClose: HTMLButtonElement;

  private currentMode: LabMode = 'stellar';
  private isCoarsePointer = false;

  constructor() {
    this.isCoarsePointer =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: coarse)').matches;

    this.titleOverlay = this.req('title-overlay');
    this.uiRoot = this.req('ui-root');
    this.btnStart = this.req('btn-start') as HTMLButtonElement;

    this.modePill = this.req('mode-pill');
    this.valContainment = this.req('val-containment');
    this.barContainment = this.req('bar-containment');
    this.labelOutput = this.req('label-output');
    this.valOutput = this.req('val-output');
    this.barOutput = this.req('bar-output');
    this.valStrain = this.req('val-strain');
    this.barStrain = this.req('bar-strain');
    this.valProb = this.req('val-prob');
    this.valScore = this.req('val-score');

    this.btnModeSwitch = this.req('btn-mode-switch') as HTMLButtonElement;
    this.btnGlossary = this.req('btn-glossary') as HTMLButtonElement;
    this.btnMute = this.req('btn-mute') as HTMLButtonElement;
    this.surgeBanner = this.req('surge-banner');

    this.tutorialCard = this.req('tutorial-card');
    this.tutStepTag = this.req('tut-step-tag');
    this.tutTitle = this.req('tut-title');
    this.tutBody = this.req('tut-body');
    this.btnTutSkip = this.req('btn-tut-skip') as HTMLButtonElement;

    this.sliderBarrier = this.req('slider-barrier') as HTMLInputElement;
    this.sliderEnergy = this.req('slider-energy') as HTMLInputElement;
    this.sliderDx = this.req('slider-dx') as HTMLInputElement;
    this.readoutBarrier = this.req('readout-barrier');
    this.readoutEnergy = this.req('readout-energy');
    this.readoutDx = this.req('readout-dx');
    this.btnLaunch = this.req('btn-launch') as HTMLButtonElement;
    this.btnAuto = this.req('btn-auto') as HTMLButtonElement;

    this.conceptModal = this.req('concept-modal');
    this.conceptKicker = this.req('concept-kicker');
    this.conceptTitle = this.req('concept-title');
    this.conceptBody = this.req('concept-body');
    this.conceptRealworld = this.req('concept-realworld');
    this.btnConceptOk = this.req('btn-concept-ok') as HTMLButtonElement;
    this.btnConceptGlossary = this.req('btn-concept-glossary') as HTMLButtonElement;

    this.endModal = this.req('end-modal');
    this.endKicker = this.req('end-kicker');
    this.endTitle = this.req('end-title');
    this.endBody = this.req('end-body');
    this.endStats = this.req('end-stats');
    this.btnEndReplay = this.req('btn-end-replay') as HTMLButtonElement;
    this.btnEndNext = this.req('btn-end-next') as HTMLButtonElement;

    this.glossaryDrawer = this.req('glossary-drawer');
    this.glossaryList = this.req('glossary-list');
    this.btnGlossaryClose = this.req('btn-glossary-close') as HTMLButtonElement;

    this.populateGlossary();
    this.bindDom();
    this.bindEvents();
  }

  private req(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing DOM element #${id}`);
    return el;
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = '';
    for (const item of GLOSSARY_ENTRIES) {
      const card = document.createElement('div');
      card.className = 'glossary-item';
      card.innerHTML = `
        <div class="glossary-term">${item.term}</div>
        <div class="glossary-plain">${item.plain}</div>
        <div class="glossary-example"><strong>In Real Life:</strong> ${item.example}</div>
      `;
      this.glossaryList.appendChild(card);
    }
  }

  private bindDom(): void {
    const startAction = () => {
      this.titleOverlay.classList.add('hidden');
      this.uiRoot.classList.remove('hidden');
      this.endModal.classList.add('hidden');
      gameEvents.emit('ui:start');
    };

    this.btnStart.addEventListener('click', startAction);

    this.sliderBarrier.addEventListener('input', () => {
      gameEvents.emit('ui:params', {
        barrierThickness: Number(this.sliderBarrier.value) / 100,
      });
    });

    this.sliderEnergy.addEventListener('input', () => {
      gameEvents.emit('ui:params', {
        particleEnergy: Number(this.sliderEnergy.value) / 100,
      });
    });

    this.sliderDx.addEventListener('input', () => {
      gameEvents.emit('ui:params', {
        positionDeltaX: Number(this.sliderDx.value) / 100,
      });
    });

    this.btnLaunch.addEventListener('click', () => {
      gameEvents.emit('ui:launch');
    });

    this.btnAuto.addEventListener('click', () => {
      gameEvents.emit('ui:toggle-auto');
    });

    this.btnTutSkip.addEventListener('click', () => {
      gameEvents.emit('ui:skip-tutorial');
    });

    this.btnMute.addEventListener('click', () => {
      gameEvents.emit('ui:toggle-mute');
    });

    this.btnModeSwitch.addEventListener('click', () => {
      const next: LabMode = this.currentMode === 'stellar' ? 'microchip' : 'stellar';
      gameEvents.emit('ui:switch-mode', next);
    });

    this.btnGlossary.addEventListener('click', () => this.openGlossary());
    this.btnGlossaryClose.addEventListener('click', () => this.closeGlossary());

    this.btnConceptOk.addEventListener('click', () => {
      this.conceptModal.classList.add('hidden');
      gameEvents.emit('ui:pause-modal', false);
    });

    this.btnConceptGlossary.addEventListener('click', () => {
      this.conceptModal.classList.add('hidden');
      this.openGlossary();
    });

    this.btnEndReplay.addEventListener('click', () => {
      this.endModal.classList.add('hidden');
      gameEvents.emit('ui:replay');
    });

    this.btnEndNext.addEventListener('click', () => {
      this.endModal.classList.add('hidden');
      const next: LabMode = this.currentMode === 'stellar' ? 'microchip' : 'stellar';
      gameEvents.emit('ui:switch-mode', next);
    });
  }

  private bindEvents(): void {
    gameEvents.on('sim:telemetry', (t) => this.renderTelemetry(t));
    gameEvents.on('sim:concept', (id) => this.showConcept(id));
    gameEvents.on('sim:victory', (t) => this.showEndModal(true, t));
    gameEvents.on('sim:gameover', (t) => this.showEndModal(false, t));
    gameEvents.on('sim:mute-changed', (muted) => {
      this.btnMute.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
    });
  }

  private openGlossary(): void {
    this.conceptModal.classList.add('hidden');
    this.glossaryDrawer.classList.remove('hidden');
    gameEvents.emit('ui:pause-modal', true);
  }

  private closeGlossary(): void {
    this.glossaryDrawer.classList.add('hidden');
    gameEvents.emit('ui:pause-modal', false);
  }

  private showConcept(id: ConceptId): void {
    const info = CONCEPT_EXPLANATIONS[id];
    if (!info) return;
    this.conceptKicker.textContent = info.kicker;
    this.conceptTitle.textContent = info.title;
    this.conceptBody.textContent = info.body;
    this.conceptRealworld.textContent = info.realWorld;
    this.conceptModal.classList.remove('hidden');
    gameEvents.emit('ui:pause-modal', true);
  }

  private showEndModal(victory: boolean, t: LabTelemetry): void {
    this.conceptModal.classList.add('hidden');
    this.endModal.classList.remove('hidden');

    if (victory) {
      if (t.mode === 'stellar') {
        this.endKicker.textContent = 'Stellar Core Stabilized!';
        this.endTitle.textContent = 'The Sun Shines Bright!';
        this.endBody.textContent =
          'You harnessed Heisenberg Uncertainty and Quantum Tunneling to sustain proton-proton fusion while containing every thermal surge!';
        this.btnEndNext.textContent = 'Enter Microchip / STM Lab';
        this.btnEndNext.classList.remove('hidden');
      } else {
        this.endKicker.textContent = 'Quantum Engineering Mastery!';
        this.endTitle.textContent = 'STM Atomic Scan Complete!';
        this.endBody.textContent =
          'You precisely tuned nanometer electron tunneling currents across the microchip barrier—just like real Scanning Tunneling Microscopes and flash-memory engineers!';
        this.btnEndNext.textContent = 'Return to Stellar Core';
        this.btnEndNext.classList.remove('hidden');
      }
    } else {
      this.endKicker.textContent = 'Magnetic Containment Breach';
      this.endTitle.textContent = 'Chamber Overheated!';
      this.endBody.textContent =
        'Stray plasma packets drained the containment field to zero. Sweep the cyan Magnetic Ring over glowing stray orbs during thermal surges to stabilize the core!';
      this.btnEndNext.classList.add('hidden');
    }

    this.endStats.textContent = `Score: ${t.score}  |  Tunneled Waves: ${t.tunneledCount}  |  Stray Packets Contained: ${t.packetsCollected}`;
  }

  private renderTelemetry(t: LabTelemetry): void {
    this.currentMode = t.mode;

    if (t.screen === 'title') {
      this.titleOverlay.classList.remove('hidden');
      this.uiRoot.classList.add('hidden');
      return;
    }

    this.titleOverlay.classList.add('hidden');
    this.uiRoot.classList.remove('hidden');

    const cfg = MODE_CONFIG[t.mode];
    this.modePill.textContent = cfg.shortBadge;
    this.modePill.classList.toggle('microchip', t.mode === 'microchip');

    this.valContainment.textContent = `${t.containment}%`;
    this.barContainment.style.width = `${t.containment}%`;
    this.barContainment.classList.toggle('low', t.containment < 35);

    this.labelOutput.textContent = cfg.outputLabel;
    this.valOutput.textContent = `${t.output}%`;
    this.barOutput.style.width = `${t.output}%`;
    this.barOutput.classList.toggle('microchip', t.mode === 'microchip');

    this.valStrain.textContent = `${t.strain}%`;
    this.barStrain.style.width = `${t.strain}%`;

    this.valProb.textContent = `${Math.round(t.tunnelProbability * 100)}%`;
    this.valScore.textContent = `${t.score}`;

    this.btnAuto.textContent = t.autoPulse ? 'Auto: ON' : 'Auto: OFF';
    this.btnAuto.classList.toggle('active', t.autoPulse);

    if (t.microchipUnlocked) {
      this.btnModeSwitch.classList.remove('hidden');
      this.btnModeSwitch.textContent = t.mode === 'stellar' ? 'STM Lab' : 'Stellar Core';
    }

    // Sync slider values & readouts from simulation params
    const L = t.params.barrierThickness;
    const E = t.params.particleEnergy;
    const dx = t.params.positionDeltaX;
    this.sliderBarrier.value = String(Math.round(L * 100));
    this.sliderEnergy.value = String(Math.round(E * 100));
    this.sliderDx.value = String(Math.round(dx * 100));
    this.readoutBarrier.textContent = `${(L * cfg.thicknessScale).toFixed(2)} ${cfg.thicknessUnit}`;
    this.readoutEnergy.textContent = `${E.toFixed(2)} V₀`;
    this.readoutDx.textContent = `Δx ${dx.toFixed(2)} → Δp ${t.momentumSpread.toFixed(1)}`;

    // Thermal surge banner
    this.surgeBanner.classList.toggle('hidden', !t.surgeActive);

    // Tutorial card
    if (t.tutorialStep >= 0 && t.tutorialStep < TUTORIAL_STEPS.length && t.screen === 'playing') {
      const step = TUTORIAL_STEPS[t.tutorialStep];
      this.tutStepTag.textContent = `Interactive Guide • Step ${t.tutorialStep + 1} of ${TUTORIAL_STEPS.length}`;
      this.tutTitle.textContent = step.title;
      this.tutBody.textContent = this.isCoarsePointer ? step.bodyTouch : step.bodyDesktop;
      this.tutorialCard.classList.remove('hidden');
    } else {
      this.tutorialCard.classList.add('hidden');
    }
  }
}
