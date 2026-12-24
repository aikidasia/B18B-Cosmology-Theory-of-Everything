import {
  FILTER_LABELS,
  GLOSSARY_TERMS,
  TARGET_SHELLS,
  TUTORIAL_STEPS,
  getGlossaryTerm,
} from './education';
import type { BinarySimulation } from './sim';
import type { SavedProgress, SimSnapshot, WavelengthFilter } from './types';

export interface UIHandlers {
  onStart: () => void;
  onRestart: () => void;
  onToggleMute: () => boolean;
  onSetSpeed: (mult: number) => void;
  onForgeHoldChange: (holding: boolean) => void;
  onCycleFilter: () => WavelengthFilter;
  onToggleTelemetry: () => void;
  onToggleTracker: () => void;
  onTutorialNext: () => void;
  onTutorialSkip: () => void;
  onEnterSandbox: () => void;
  onUiClick: () => void;
}

export class ObservatoryUI {
  private handlers: UIHandlers;
  private isCoarsePointer: boolean;

  // Cached DOM refs
  private titleScreen = document.getElementById('title-screen')!;
  private titleBestRecord = document.getElementById('title-best-record')!;
  private uiRoot = document.getElementById('ui-root')!;

  private hudShells = document.getElementById('hud-shells')!;
  private hudYear = document.getElementById('hud-year')!;
  private hudPhase = document.getElementById('hud-phase')!;
  private hudProxFill = document.getElementById('hud-prox-fill') as HTMLDivElement;

  private btnMute = document.getElementById('btn-mute')!;
  private speedButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.speed-btn'));

  private forgeBtn = document.getElementById('forge-btn')!;
  private forgeBtnLabel = document.getElementById('forge-btn-label')!;
  private forgeBtnSub = document.getElementById('forge-btn-sub')!;

  private telemetryPanel = document.getElementById('telemetry-panel')!;
  private teleWrWind = document.getElementById('tele-wr-wind')!;
  private teleOWind = document.getElementById('tele-o-wind')!;
  private teleSep = document.getElementById('tele-sep')!;
  private teleTemp = document.getElementById('tele-temp')!;
  private teleDust = document.getElementById('tele-dust')!;

  private btnFilter = document.getElementById('btn-filter')!;
  private btnTelemetryToggle = document.getElementById('btn-telemetry-toggle')!;
  private btnTracker = document.getElementById('btn-tracker')!;
  private btnJwstReopen = document.getElementById('btn-jwst-reopen')!;
  private toolsLockedHint = document.getElementById('tools-locked-hint')!;

  private statusBanner = document.getElementById('status-banner')!;
  private statusTimer: number | null = null;

  private conceptPopup = document.getElementById('concept-popup')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptBody = document.getElementById('concept-body')!;
  private shownConcepts = new Set<string>();

  private tutorialWizard = document.getElementById('tutorial-wizard')!;
  private tutStepBadge = document.getElementById('tut-step-badge')!;
  private tutTitle = document.getElementById('tut-title')!;
  private tutBody = document.getElementById('tut-body')!;
  private tutHint = document.getElementById('tut-hint')!;
  private btnTutNext = document.getElementById('btn-tut-next')!;

  private glossaryModal = document.getElementById('glossary-modal')!;
  private glossaryList = document.getElementById('glossary-list')!;

  private jwstModal = document.getElementById('jwst-modal')!;
  private jwstScoreVal = document.getElementById('jwst-score-val')!;

  constructor(handlers: UIHandlers) {
    this.handlers = handlers;
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.populateGlossary();
    this.bindEvents();
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = '';
    for (const item of GLOSSARY_TERMS) {
      const card = document.createElement('div');
      card.className = 'glossary-item';
      card.innerHTML = `
        <h3>${item.term}</h3>
        <p>${item.shortDef}</p>
        <div class="glossary-fact">${item.funFact}</div>
      `;
      this.glossaryList.appendChild(card);
    }
  }

  private bindEvents(): void {
    document.getElementById('btn-start')?.addEventListener('click', () => {
      this.handlers.onUiClick();
      this.handlers.onStart();
    });

    document.getElementById('btn-title-glossary')?.addEventListener('click', () => {
      this.handlers.onUiClick();
      this.openGlossary();
    });

    document.getElementById('btn-glossary')?.addEventListener('click', () => {
      this.handlers.onUiClick();
      this.openGlossary();
    });

    document.getElementById('btn-glossary-close')?.addEventListener('click', () => {
      this.handlers.onUiClick();
      this.closeGlossary();
    });

    this.glossaryModal.addEventListener('click', (e) => {
      if (e.target === this.glossaryModal) {
        this.closeGlossary();
      }
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.handlers.onToggleMute();
      this.updateMuteLabel(muted);
    });

    document.getElementById('btn-restart')?.addEventListener('click', () => {
      this.handlers.onUiClick();
      this.shownConcepts.clear();
      this.hideConceptPopup();
      this.closeJwstModal();
      this.handlers.onRestart();
    });

    for (const btn of this.speedButtons) {
      btn.addEventListener('click', () => {
        this.handlers.onUiClick();
        const speed = Number(btn.dataset.speed ?? '1');
        this.handlers.onSetSpeed(speed);
      });
    }

    // Primary Forge Shock button (supports touch and mouse hold)
    const startHold = (e: Event) => {
      e.preventDefault();
      this.forgeBtn.classList.add('holding');
      this.handlers.onForgeHoldChange(true);
    };
    const endHold = () => {
      this.forgeBtn.classList.remove('holding');
      this.handlers.onForgeHoldChange(false);
    };

    this.forgeBtn.addEventListener('pointerdown', startHold);
    window.addEventListener('pointerup', endHold);
    window.addEventListener('pointercancel', endHold);

    // Unlocked astrophysics tools
    this.btnFilter.addEventListener('click', () => {
      this.handlers.onUiClick();
      const next = this.handlers.onCycleFilter();
      this.btnFilter.textContent = FILTER_LABELS[next];
    });

    this.btnTelemetryToggle.addEventListener('click', () => {
      this.handlers.onUiClick();
      this.handlers.onToggleTelemetry();
    });

    this.btnTracker.addEventListener('click', () => {
      this.handlers.onUiClick();
      this.handlers.onToggleTracker();
    });

    this.btnJwstReopen.addEventListener('click', () => {
      this.handlers.onUiClick();
      this.jwstModal.classList.remove('hidden');
    });

    // Concept pop-up actions
    document.getElementById('btn-concept-close')?.addEventListener('click', () => {
      this.handlers.onUiClick();
      this.hideConceptPopup();
    });
    document.getElementById('btn-concept-more')?.addEventListener('click', () => {
      this.handlers.onUiClick();
      this.hideConceptPopup();
      this.openGlossary();
    });

    // Tutorial wizard actions
    this.btnTutNext.addEventListener('click', () => {
      this.handlers.onUiClick();
      this.handlers.onTutorialNext();
    });
    document.getElementById('btn-tut-skip')?.addEventListener('click', () => {
      this.handlers.onUiClick();
      this.handlers.onTutorialSkip();
    });

    // JWST 17-Shell Comparison Modal
    document.getElementById('btn-jwst-close')?.addEventListener('click', () => {
      this.handlers.onUiClick();
      this.closeJwstModal();
      this.handlers.onEnterSandbox();
    });
    document.getElementById('btn-jwst-sandbox')?.addEventListener('click', () => {
      this.handlers.onUiClick();
      this.closeJwstModal();
      this.handlers.onEnterSandbox();
    });
    document.getElementById('btn-jwst-restart')?.addEventListener('click', () => {
      this.handlers.onUiClick();
      this.shownConcepts.clear();
      this.closeJwstModal();
      this.handlers.onRestart();
    });
  }

  public setSavedRecord(saved: SavedProgress): void {
    if (saved.bestShells > 0) {
      this.titleBestRecord.innerHTML = `<strong>Best:</strong> ${saved.bestShells} / ${TARGET_SHELLS} Shells`;
    } else {
      this.titleBestRecord.innerHTML = '<strong>JWST MIRI</strong> Science Sim';
    }
  }

  public updateMuteLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Sound: OFF' : 'Sound: ON';
    this.btnMute.classList.toggle('active', !muted);
  }

  public openGlossary(): void {
    this.glossaryModal.classList.remove('hidden');
  }

  public closeGlossary(): void {
    this.glossaryModal.classList.add('hidden');
  }

  public showJwstModal(avgQuality: number): void {
    this.jwstScoreVal.textContent = `${avgQuality}%`;
    this.jwstModal.classList.remove('hidden');
  }

  public closeJwstModal(): void {
    this.jwstModal.classList.add('hidden');
  }

  public showBanner(message: string, durationMs = 2600): void {
    this.statusBanner.textContent = message;
    this.statusBanner.classList.remove('hidden');
    if (this.statusTimer !== null) {
      window.clearTimeout(this.statusTimer);
    }
    this.statusTimer = window.setTimeout(() => {
      this.statusBanner.classList.add('hidden');
      this.statusTimer = null;
    }, durationMs);
  }

  public triggerConceptPopup(termId: string, tutorialActive: boolean): void {
    if (tutorialActive || this.shownConcepts.has(termId)) return;
    const term = getGlossaryTerm(termId);
    if (!term) return;
    this.shownConcepts.add(termId);
    this.conceptTitle.textContent = term.term;
    this.conceptBody.textContent = `${term.shortDef} ${term.funFact}`;
    this.conceptPopup.classList.remove('hidden');
  }

  public hideConceptPopup(): void {
    this.conceptPopup.classList.add('hidden');
  }

  public sync(sim: BinarySimulation, snap: SimSnapshot): void {
    const isTitle = snap.screen === 'title';
    this.titleScreen.classList.toggle('hidden', !isTitle);
    this.uiRoot.classList.toggle('hidden', isTitle);
    if (isTitle) {
      this.tutorialWizard.classList.add('hidden');
      return;
    }

    // Top HUD counters
    const shellText = snap.sandboxMode
      ? `${snap.shellsForged} (Sandbox)`
      : `${snap.shellsForged} / ${snap.targetShells}`;
    this.hudShells.textContent = shellText;
    this.hudYear.textContent = `Yr ${snap.orbitalYear.toFixed(1)}`;
    this.hudPhase.textContent = snap.phaseLabel;
    this.hudPhase.classList.toggle('highlight', snap.inPeriastronWindow);
    this.hudProxFill.style.width = `${Math.round(snap.periastronProximity * 100)}%`;

    // Speed buttons active state
    for (const btn of this.speedButtons) {
      const spd = Number(btn.dataset.speed ?? '1');
      btn.classList.toggle('active', snap.speedMultiplier === spd);
    }

    // Primary Forge Shock button dynamic state
    const canForge = snap.inPeriastronWindow && !snap.forgedThisOrbit;
    this.forgeBtn.classList.toggle('in-window', canForge);
    if (canForge) {
      const pct = Math.round(snap.shockCharge * 100);
      this.forgeBtnLabel.textContent = pct > 0 ? `FOCUSING SHOCK ${pct}%` : 'FORGE DUST SHELL!';
      this.forgeBtnSub.textContent = this.isCoarsePointer ? 'Press & Hold Now!' : 'Hold SPACE or Hold Button';
    } else if (snap.forgedThisOrbit && snap.inPeriastronWindow) {
      this.forgeBtnLabel.textContent = 'SHELL IGNITED!';
      this.forgeBtnSub.textContent = 'Carbon dust expanding outward';
    } else {
      this.forgeBtnLabel.textContent = 'WAIT FOR PERIASTRON';
      this.forgeBtnSub.textContent = this.isCoarsePointer ? 'Tap Speed 2x / 4x to Fast-Forward' : 'Hold SPACE inside Golden Arc';
    }

    // Unlocked tools bar
    this.btnFilter.classList.toggle('hidden', !snap.unlockedTools.filter);
    this.btnFilter.textContent = FILTER_LABELS[snap.filter];

    this.btnTelemetryToggle.classList.toggle('hidden', !snap.unlockedTools.telemetry);
    this.btnTelemetryToggle.classList.toggle('active', snap.telemetryEnabled);
    this.telemetryPanel.classList.toggle('hidden', !snap.unlockedTools.telemetry || !snap.telemetryEnabled);
    this.telemetryPanel.classList.toggle('mobile-open', snap.unlockedTools.telemetry && snap.telemetryEnabled);

    this.btnTracker.classList.toggle('hidden', !snap.unlockedTools.tracker);
    this.btnTracker.textContent = snap.trackerEnabled ? 'Tracker: ON' : 'Tracker: OFF';
    this.btnTracker.classList.toggle('active', snap.trackerEnabled);

    this.btnJwstReopen.classList.toggle('hidden', !snap.sandboxMode);

    if (!snap.unlockedTools.filter) {
      this.toolsLockedHint.textContent = `Filter unlocks at 3 shells`;
      this.toolsLockedHint.classList.remove('hidden');
    } else if (!snap.unlockedTools.telemetry) {
      this.toolsLockedHint.textContent = `Telemetry at 8 shells`;
      this.toolsLockedHint.classList.remove('hidden');
    } else if (!snap.unlockedTools.tracker) {
      this.toolsLockedHint.textContent = `Tracker at 13 shells`;
      this.toolsLockedHint.classList.remove('hidden');
    } else {
      this.toolsLockedHint.classList.add('hidden');
    }

    // Live Telemetry numbers
    if (snap.unlockedTools.telemetry && snap.telemetryEnabled) {
      this.teleWrWind.textContent = `${snap.wrWindKms.toLocaleString()} km/s`;
      this.teleOWind.textContent = `${snap.oWindKms.toLocaleString()} km/s`;
      this.teleSep.textContent = `${snap.separationAU.toFixed(1)} AU`;
      this.teleTemp.textContent = `${snap.shockTempMK} MK`;
      this.teleDust.textContent = `${snap.dustSpeedKms.toLocaleString()} km/s`;
    }

    // Interactive Tutorial Wizard
    if (sim.tutorialActive && sim.tutorialStep < TUTORIAL_STEPS.length) {
      const step = TUTORIAL_STEPS[sim.tutorialStep];
      this.tutorialWizard.classList.remove('hidden');
      this.tutStepBadge.textContent = `STEP ${sim.tutorialStep + 1} OF ${TUTORIAL_STEPS.length}`;
      this.tutTitle.textContent = step.title;
      this.tutBody.textContent = step.body;
      this.tutHint.textContent = step.hint;
      if (step.requiresForge) {
        this.btnTutNext.classList.add('hidden');
      } else {
        this.btnTutNext.classList.remove('hidden');
        this.btnTutNext.textContent =
          sim.tutorialStep === TUTORIAL_STEPS.length - 1 ? 'Start Observing!' : 'Next';
      }
    } else {
      this.tutorialWizard.classList.add('hidden');
    }
  }
}
