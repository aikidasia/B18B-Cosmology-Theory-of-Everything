import { ObservatoryAudio } from './audio';
import {
  CONSTRAINTS,
  CONSTRAINT_BY_ID,
  describeBlackHoleSize,
  describeMassComparison,
  formatDarkMatterPercent,
  formatPowerOfTen,
  getRulingConstraints,
  isInViableAsteroidWindow,
} from './data/constraints';
import { GLOSSARY_ENTRIES, MISSION_STEPS, TUTORIAL_STEPS } from './data/glossary';
import { ExclusionPlotRenderer } from './plotRenderer';
import type { ConstraintId, GameHandle, GameStateSnapshot, ProbePoint, ScreenMode } from './types';

class DarkMatterBoundsApp {
  private readonly renderer: ExclusionPlotRenderer;
  private readonly audio: ObservatoryAudio;

  private screen: ScreenMode = 'title';
  private paused = false;
  private time = 0;
  private lastRafMs = 0;
  private rafId = 0;

  // Game & audit state
  private score = 0;
  private missionStep = 1; // 1..4
  private activeConstraints = new Set<ConstraintId>();
  private explainedConstraints = new Set<ConstraintId>();
  private revealProgress: Record<ConstraintId, number> = {
    hawking: 0,
    microlensing: 0,
    cmb: 0,
  };
  private hoverLog: { logM: number; logF: number } | null = { logM: 20.0, logF: -0.15 };
  private probe: ProbePoint | null = null;
  private probesAttempted = 0;
  private freeExplore = false;

  // Modals
  private tutorialActive = false;
  private tutorialIndex = 0;
  private glossaryOpen = false;
  private conceptPopupOpen = false;
  private readonly isCoarsePointer: boolean;

  // DOM references
  private readonly canvas: HTMLCanvasElement;
  private readonly titleOverlay: HTMLElement;
  private readonly hudRoot: HTMLElement;
  private readonly controlRail: HTMLElement;
  private readonly heldKeys = new Set<string>();
  private readonly stepPill: HTMLElement;
  private readonly missionTitle: HTMLElement;
  private readonly missionInstruction: HTMLElement;
  private readonly missionHint: HTMLElement;
  private readonly constraintButtons: Record<ConstraintId, HTMLButtonElement>;
  private readonly inspectMass: HTMLElement;
  private readonly inspectFraction: HTMLElement;
  private readonly inspectCompare: HTMLElement;
  private readonly inspectSize: HTMLElement;
  private readonly inspectStatus: HTMLElement;
  private readonly feedbackBanner: HTMLElement;
  private readonly submitBtn: HTMLButtonElement;
  private readonly muteBtn: HTMLButtonElement;
  private readonly titleMuteBtn: HTMLButtonElement;

  // Modal DOM
  private readonly tutorialModal: HTMLElement;
  private readonly tutorialBadge: HTMLElement;
  private readonly tutorialTitle: HTMLElement;
  private readonly tutorialBody: HTMLElement;
  private readonly tutorialNextBtn: HTMLButtonElement;
  private readonly conceptModal: HTMLElement;
  private readonly conceptTag: HTMLElement;
  private readonly conceptTitle: HTMLElement;
  private readonly conceptBody: HTMLElement;
  private readonly conceptRealWorld: HTMLElement;
  private readonly glossaryModal: HTMLElement;
  private readonly glossaryList: HTMLElement;
  private readonly reportModal: HTMLElement;
  private readonly reportMass: HTMLElement;
  private readonly reportCompare: HTMLElement;
  private readonly reportAccuracy: HTMLElement;
  private readonly reportRank: HTMLElement;

  constructor() {
    this.canvas = this.mustEl<HTMLCanvasElement>('plot-canvas');
    this.renderer = new ExclusionPlotRenderer(this.canvas);
    this.audio = new ObservatoryAudio();
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    this.titleOverlay = this.mustEl('title-overlay');
    this.hudRoot = this.mustEl('hud-root');
    this.controlRail = this.mustEl('control-rail');
    this.stepPill = this.mustEl('step-pill');
    this.missionTitle = this.mustEl('mission-title');
    this.missionInstruction = this.mustEl('mission-instruction');
    this.missionHint = this.mustEl('mission-hint');
    this.constraintButtons = {
      hawking: this.mustEl<HTMLButtonElement>('btn-constraint-hawking'),
      microlensing: this.mustEl<HTMLButtonElement>('btn-constraint-microlensing'),
      cmb: this.mustEl<HTMLButtonElement>('btn-constraint-cmb'),
    };
    this.inspectMass = this.mustEl('inspect-mass');
    this.inspectFraction = this.mustEl('inspect-fraction');
    this.inspectCompare = this.mustEl('inspect-compare');
    this.inspectSize = this.mustEl('inspect-size');
    this.inspectStatus = this.mustEl('inspect-status');
    this.feedbackBanner = this.mustEl('feedback-banner');
    this.submitBtn = this.mustEl<HTMLButtonElement>('btn-submit-audit');
    this.muteBtn = this.mustEl<HTMLButtonElement>('btn-mute');
    this.titleMuteBtn = this.mustEl<HTMLButtonElement>('btn-title-mute');

    this.tutorialModal = this.mustEl('tutorial-modal');
    this.tutorialBadge = this.mustEl('tutorial-badge');
    this.tutorialTitle = this.mustEl('tutorial-title');
    this.tutorialBody = this.mustEl('tutorial-body');
    this.tutorialNextBtn = this.mustEl<HTMLButtonElement>('btn-tutorial-next');

    this.conceptModal = this.mustEl('concept-modal');
    this.conceptTag = this.mustEl('concept-tag');
    this.conceptTitle = this.mustEl('concept-title');
    this.conceptBody = this.mustEl('concept-body');
    this.conceptRealWorld = this.mustEl('concept-realworld');

    this.glossaryModal = this.mustEl('glossary-modal');
    this.glossaryList = this.mustEl('glossary-list');

    this.reportModal = this.mustEl('report-modal');
    this.reportMass = this.mustEl('report-mass');
    this.reportCompare = this.mustEl('report-compare');
    this.reportAccuracy = this.mustEl('report-accuracy');
    this.reportRank = this.mustEl('report-rank');

    this.populateGlossary();
    this.bindEvents();
    this.registerWindowHandle();
    this.handleResize();
    this.syncUI();

    // Wait for offline fonts before crisp text renders, then start loop
    document.fonts?.ready?.then(() => {
      this.handleResize();
      this.renderer.render(this.buildRenderState());
    });

    this.lastRafMs = performance.now();
    this.rafId = requestAnimationFrame((now) => this.tick(now));
  }

  private mustEl<T extends HTMLElement = HTMLElement>(id: string): T {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing required DOM element #${id}`);
    return el as T;
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = '';
    for (const entry of GLOSSARY_ENTRIES) {
      const card = document.createElement('div');
      card.className = 'glossary-card';
      card.innerHTML = `
        <div class="glossary-head">
          <span class="glossary-term">${entry.term}</span>
          <span class="glossary-cat">${entry.category}</span>
        </div>
        <p class="glossary-def">${entry.plainDefinition}</p>
        <p class="glossary-fact"><strong>Observatory Note:</strong> ${entry.funFact}</p>
      `;
      this.glossaryList.appendChild(card);
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.handleResize());

    // Title screen Start CTA
    const startBtn = this.mustEl<HTMLButtonElement>('btn-start-audit');
    startBtn.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      this.audio.play('click');
      this.startAudit(true);
    });

    // Audio mute buttons
    const onMuteToggle = () => {
      void this.audio.unlockAndStart();
      this.audio.toggleMute();
      this.syncMuteLabels();
    };
    this.muteBtn.addEventListener('click', onMuteToggle);
    this.titleMuteBtn.addEventListener('click', onMuteToggle);

    // Top bar Glossary & Tutorial triggers
    this.mustEl('btn-glossary').addEventListener('click', () => {
      void this.audio.unlockAndStart();
      this.audio.play('click');
      this.glossaryOpen = !this.glossaryOpen;
      this.syncUI();
    });
    this.mustEl('btn-close-glossary').addEventListener('click', () => {
      this.audio.play('click');
      this.glossaryOpen = false;
      this.syncUI();
    });
    this.mustEl('btn-tutorial').addEventListener('click', () => {
      void this.audio.unlockAndStart();
      this.audio.play('click');
      this.tutorialIndex = 0;
      this.tutorialActive = true;
      this.syncUI();
    });

    // Tutorial modal buttons
    this.tutorialNextBtn.addEventListener('click', () => {
      this.audio.play('click');
      if (this.tutorialIndex < TUTORIAL_STEPS.length - 1) {
        this.tutorialIndex += 1;
      } else {
        this.tutorialActive = false;
      }
      this.syncUI();
    });
    this.mustEl('btn-tutorial-skip').addEventListener('click', () => {
      this.audio.play('click');
      this.tutorialActive = false;
      this.syncUI();
    });

    // Concept explanation popup dismiss
    this.mustEl('btn-concept-close').addEventListener('click', () => {
      this.audio.play('click');
      this.conceptPopupOpen = false;
      this.syncUI();
    });

    // Constraint toggle buttons
    for (const c of CONSTRAINTS) {
      this.constraintButtons[c.id].addEventListener('click', () => {
        void this.audio.unlockAndStart();
        this.toggleConstraint(c.id);
      });
    }

    // Submit Audit button
    this.submitBtn.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      this.submitAudit();
    });

    // Audit Report buttons
    this.mustEl('btn-report-explore').addEventListener('click', () => {
      this.audio.play('click');
      this.freeExplore = true;
      this.screen = 'playing';
      this.syncUI();
    });
    this.mustEl('btn-report-restart').addEventListener('click', () => {
      this.audio.play('click');
      this.resetAudit();
    });

    // Canvas hover & click/tap inspection + probe placement
    this.canvas.addEventListener('pointermove', (e) => {
      if (this.screen !== 'playing') return;
      const pt = this.pointerToPlot(e);
      if (pt) {
        this.hoverLog = pt;
        this.syncInspector(pt.logM, pt.logF);
      }
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing') return;
      if (this.conceptPopupOpen || this.glossaryOpen) return;
      void this.audio.unlockAndStart();
      const pt = this.pointerToPlot(e);
      if (pt) {
        this.hoverLog = pt;
        this.probeAt(pt.logM, pt.logF);
      }
    });

    // Keyboard shortcuts (WASD/Arrows move inspection crosshair; Space probes; 1/2/3 toggles curves; Escape closes modals)
    window.addEventListener('keydown', (e) => {
      this.heldKeys.add(e.key.toLowerCase());
      if (e.key === 'Escape') {
        if (this.glossaryOpen || this.conceptPopupOpen || this.tutorialActive) {
          this.glossaryOpen = false;
          this.conceptPopupOpen = false;
          this.tutorialActive = false;
          this.syncUI();
        }
        return;
      }
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        void this.audio.unlockAndStart();
        this.startAudit(true);
        return;
      }
      if (this.screen !== 'playing' || this.glossaryOpen || this.conceptPopupOpen) return;
      if (e.key === '1') this.toggleConstraint('hawking');
      if (e.key === '2') this.toggleConstraint('microlensing');
      if (e.key === '3') this.toggleConstraint('cmb');
      if (e.key === ' ') {
        e.preventDefault();
        const cur = this.hoverLog ?? { logM: 20.0, logF: -0.15 };
        this.probeAt(cur.logM, cur.logF);
      }
      if (e.key === 'Enter' && this.probe?.viable && this.activeConstraints.size === 3) {
        this.submitAudit();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.heldKeys.delete(e.key.toLowerCase());
    });
  }

  private pointerToPlot(e: PointerEvent): { logM: number; logF: number } | null {
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    return this.renderer.screenToLog(px, py);
  }

  private handleResize(): void {
    this.renderer.resize();
  }

  public startAudit(showTutorial = true): void {
    this.screen = 'playing';
    this.missionStep = 1;
    this.score = 0;
    this.activeConstraints.clear();
    this.explainedConstraints.clear();
    this.revealProgress = { hawking: 0, microlensing: 0, cmb: 0 };
    this.probe = null;
    this.probesAttempted = 0;
    this.freeExplore = false;
    this.tutorialIndex = 0;
    this.tutorialActive = showTutorial;
    this.conceptPopupOpen = false;
    this.glossaryOpen = false;
    this.setFeedback('Overlay telescope limits to audit viable PBH masses.', 'neutral');
    this.syncUI();
    this.handleResize();
  }

  public resetAudit(): void {
    this.startAudit(false);
  }

  public toggleConstraint(id: ConstraintId): void {
    if (this.screen !== 'playing') return;

    const enabling = !this.activeConstraints.has(id);
    if (enabling) {
      this.activeConstraints.add(id);
      this.audio.play('toggleOn');

      // Show plain-language concept explanation popup the first time each constraint is activated
      if (!this.explainedConstraints.has(id)) {
        this.explainedConstraints.add(id);
        const def = CONSTRAINT_BY_ID[id];
        this.showConceptPopup(def.surveyLabel, def.popupTitle, def.popupBody, def.realWorldNote, def.color);
      }
    } else {
      this.activeConstraints.delete(id);
      this.audio.play('toggleOff');
    }

    // Re-evaluate existing probe if one is placed
    if (this.probe) {
      const ruled = getRulingConstraints(this.probe.logM, this.probe.logF, this.activeConstraints);
      this.probe = {
        ...this.probe,
        ruledOutBy: ruled,
        viable: ruled.length === 0 && isInViableAsteroidWindow(this.probe.logM, this.probe.logF),
      };
    }

    this.advanceMissionIfReady();
    if (this.hoverLog) {
      this.syncInspector(this.hoverLog.logM, this.hoverLog.logF);
    }
    this.syncUI();
  }

  public probeAt(logM: number, logF: number): void {
    if (this.screen !== 'playing') return;
    this.probesAttempted += 1;
    const ruledBy = getRulingConstraints(logM, logF, this.activeConstraints);
    const inViable = ruledBy.length === 0 && isInViableAsteroidWindow(logM, logF);

    this.probe = {
      logM,
      logF,
      viable: inViable,
      ruledOutBy: ruledBy,
    };

    if (ruledBy.length > 0) {
      this.audio.play('probeRuledOut');
      const names = ruledBy.map((id) => CONSTRAINT_BY_ID[id].name).join(' & ');
      this.setFeedback(
        `Ruled out by ${names}! Try probing an unshaded region near f_PBH = 100%.`,
        'warn',
      );
    } else if (inViable && this.activeConstraints.size === 3) {
      this.audio.play('probeValid');
      this.score = Math.max(this.score, 750);
      this.setFeedback(
        `Viable candidate locked at ${formatPowerOfTen(logM)} g! Click "Submit Audit" to file your report.`,
        'success',
      );
    } else if (this.activeConstraints.size < 3) {
      this.audio.play('click');
      this.setFeedback(
        `Inspected ${formatPowerOfTen(logM)} g (${describeMassComparison(logM)}). Activate all 3 constraints first!`,
        'neutral',
      );
    } else {
      this.audio.play('probeRuledOut');
      this.setFeedback(
        `Open region, but f_PBH = ${formatDarkMatterPercent(logF)} is below 100% DM. Probe higher in the emerald corridor!`,
        'warn',
      );
    }

    this.syncInspector(logM, logF);
    this.syncUI();
  }

  public submitAudit(): void {
    if (this.screen !== 'playing') return;
    if (this.activeConstraints.size < 3 || !this.probe || !this.probe.viable) {
      this.audio.play('probeRuledOut');
      this.setFeedback(
        'Enable all 3 telescope limits and place your probe inside the glowing emerald Asteroid-Mass Window first.',
        'warn',
      );
      return;
    }

    this.audio.play('reportWin', 0.8);
    const extraTries = Math.max(0, this.probesAttempted - 1);
    const accuracy = Math.max(60, 100 - extraTries * 10);
    this.score = 1000 + accuracy * 5;
    this.screen = 'gameover';

    this.reportMass.innerHTML = `${this.formatPowerHtml(this.probe.logM)} g (${formatDarkMatterPercent(this.probe.logF)} DM)`;
    this.reportCompare.textContent = `${describeMassComparison(this.probe.logM)} — Horizon: ${describeBlackHoleSize(this.probe.logM)}`;
    this.reportAccuracy.textContent = `${accuracy}% (${this.probesAttempted} probe${this.probesAttempted === 1 ? '' : 's'})`;
    this.reportRank.textContent =
      accuracy >= 90 ? 'Lead Dark-Matter Theorist' : accuracy >= 75 ? 'Senior Cosmology Auditor' : 'Observatory Fellow';

    this.syncUI();
  }

  private formatPowerHtml(exp: number): string {
    const rounded = Math.round(exp * 10) / 10;
    const expStr = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
    return `10<sup>${expStr}</sup>`;
  }

  private advanceMissionIfReady(): void {
    const prevStep = this.missionStep;
    if (this.activeConstraints.has('hawking') && this.missionStep === 1) {
      this.missionStep = 2;
      this.score = Math.max(this.score, 200);
    }
    if (this.activeConstraints.has('hawking') && this.activeConstraints.has('microlensing') && this.missionStep <= 2) {
      this.missionStep = 3;
      this.score = Math.max(this.score, 400);
    }
    if (this.activeConstraints.size === 3 && this.missionStep <= 3) {
      this.missionStep = 4;
      this.score = Math.max(this.score, 600);
      this.setFeedback(
        'All 3 exclusion curves overlaid! The emerald Asteroid-Mass Window (10¹⁷–10²³ g) is isolated.',
        'success',
      );
    }
    if (this.missionStep > prevStep) {
      this.audio.play('stepComplete', 0.65);
    }
  }

  private showConceptPopup(tag: string, title: string, body: string, realWorld: string, accentColor: string): void {
    this.conceptTag.textContent = tag;
    this.conceptTag.style.color = accentColor;
    this.conceptTitle.textContent = title;
    this.conceptBody.textContent = body;
    this.conceptRealWorld.textContent = realWorld;
    this.conceptPopupOpen = true;
  }

  private setFeedback(text: string, tone: 'neutral' | 'success' | 'warn'): void {
    this.feedbackBanner.textContent = text;
    this.feedbackBanner.dataset.tone = tone;
  }

  private syncInspector(logM: number, logF: number): void {
    const ruledBy = getRulingConstraints(logM, logF, this.activeConstraints);
    const inViable = ruledBy.length === 0 && isInViableAsteroidWindow(logM, logF);

    this.inspectMass.innerHTML = `${this.formatPowerHtml(logM)} g`;
    this.inspectFraction.textContent = formatDarkMatterPercent(logF);
    this.inspectCompare.textContent = describeMassComparison(logM);
    this.inspectSize.textContent = describeBlackHoleSize(logM);

    if (ruledBy.length > 0) {
      const first = CONSTRAINT_BY_ID[ruledBy[0]].shortName;
      this.inspectStatus.textContent = `RULED OUT (${first})`;
      this.inspectStatus.dataset.status = 'ruled';
    } else if (inViable && this.activeConstraints.size === 3) {
      this.inspectStatus.textContent = 'VIABLE 100% DM WINDOW';
      this.inspectStatus.dataset.status = 'viable';
    } else {
      this.inspectStatus.textContent = 'UNSHADED / OPEN';
      this.inspectStatus.dataset.status = 'open';
    }
  }

  private syncMuteLabels(): void {
    const muted = this.audio.isMuted();
    this.muteBtn.textContent = muted ? 'Audio: Off' : 'Audio: On';
    this.titleMuteBtn.textContent = muted ? 'Audio: Off' : 'Audio: On';
  }

  private syncUI(): void {
    this.titleOverlay.classList.toggle('hidden', this.screen !== 'title');
    this.hudRoot.classList.toggle('hidden', this.screen === 'title');
    this.controlRail.classList.toggle('hidden', this.screen === 'title');

    // Step pill & mission card
    const currentDef = MISSION_STEPS[Math.min(this.missionStep - 1, MISSION_STEPS.length - 1)];
    this.stepPill.textContent = this.freeExplore
      ? 'Free Explore Mode'
      : `Audit Step ${this.missionStep} / 4`;
    this.missionTitle.textContent = this.freeExplore ? 'Free Observatory Exploration' : currentDef.title;
    this.missionInstruction.textContent = this.freeExplore
      ? 'Toggle any constraint curves and tap/hover anywhere on the plot to explore PBH physics.'
      : this.isCoarsePointer
        ? currentDef.touchInstruction
        : currentDef.instruction;
    this.missionHint.textContent = this.freeExplore ? 'Open Glossary anytime for K–12 definitions.' : currentDef.hint;

    // Constraint cards
    for (const c of CONSTRAINTS) {
      const btn = this.constraintButtons[c.id];
      const active = this.activeConstraints.has(c.id);
      const isRecommended = !this.freeExplore && currentDef.targetConstraint === c.id && !active;
      btn.classList.toggle('active', active);
      btn.classList.toggle('recommended', isRecommended);
      btn.setAttribute('aria-pressed', String(active));
      const stateBadge = btn.querySelector('.constraint-state');
      if (stateBadge) {
        stateBadge.textContent = active ? 'ACTIVE' : 'OFF';
      }
    }

    // Submit Audit button
    const canSubmit = this.activeConstraints.size === 3 && Boolean(this.probe?.viable);
    this.submitBtn.disabled = !canSubmit;
    this.submitBtn.classList.toggle('ready', canSubmit);

    // Tutorial modal
    this.tutorialModal.classList.toggle('hidden', !(this.screen === 'playing' && this.tutorialActive));
    if (this.tutorialActive) {
      const tStep = TUTORIAL_STEPS[this.tutorialIndex];
      this.tutorialBadge.textContent = tStep.badge;
      this.tutorialTitle.textContent = tStep.title;
      this.tutorialBody.textContent = tStep.body;
      this.tutorialNextBtn.textContent =
        this.tutorialIndex < TUTORIAL_STEPS.length - 1 ? 'Next' : 'Begin Audit';
    }

    // Concept popup & Glossary & Report modals
    this.conceptModal.classList.toggle(
      'hidden',
      !(this.screen === 'playing' && this.conceptPopupOpen && !this.tutorialActive),
    );
    this.glossaryModal.classList.toggle('hidden', !this.glossaryOpen);
    this.reportModal.classList.toggle('hidden', this.screen !== 'gameover');

    this.syncMuteLabels();
  }

  private buildRenderState() {
    return {
      time: this.time,
      activeConstraints: this.activeConstraints,
      revealProgress: this.revealProgress,
      hoverLog: this.hoverLog,
      probe: this.probe,
      highlightWindow: this.activeConstraints.size === 3,
      isTitleScreen: this.screen === 'title',
      isCoarsePointer: this.isCoarsePointer,
    };
  }

  private stepSimulation(dt: number): void {
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    this.time += clampedDt;

    // Smoothly animate constraint curve reveal/hide transitions
    const speed = 4.2;
    for (const c of CONSTRAINTS) {
      const target = this.activeConstraints.has(c.id) ? 1 : 0;
      const cur = this.revealProgress[c.id];
      if (cur < target) {
        this.revealProgress[c.id] = Math.min(target, cur + clampedDt * speed);
      } else if (cur > target) {
        this.revealProgress[c.id] = Math.max(target, cur - clampedDt * speed);
      }
    }
  }

  private tick(nowMs: number): void {
    const dt = (nowMs - this.lastRafMs) / 1000;
    this.lastRafMs = nowMs;
    if (!this.paused) {
      this.stepSimulation(dt);
    }
    this.renderer.render(this.buildRenderState());
    this.rafId = requestAnimationFrame((t) => this.tick(t));
  }

  private getSnapshot(): GameStateSnapshot {
    const curLog = this.probe ?? this.hoverLog ?? { logM: 20, logF: -0.15 };
    const screenPos = this.renderer.logToScreen(curLog.logM, curLog.logF);
    return {
      screen: this.screen,
      score: this.score,
      lives: 1,
      player: {
        x: Math.round(screenPos.x),
        y: Math.round(screenPos.y),
        logM: Number(curLog.logM.toFixed(2)),
        logF: Number(curLog.logF.toFixed(2)),
      },
      missionStep: this.missionStep,
      activeConstraints: Array.from(this.activeConstraints),
      probePlaced: Boolean(this.probe),
      probeViable: Boolean(this.probe?.viable),
      tutorialActive: this.tutorialActive,
      freeExplore: this.freeExplore,
      probesAttempted: this.probesAttempted,
    };
  }

  private registerWindowHandle(): void {
    const app = this;
    const handle: GameHandle = {
      get state(): GameStateSnapshot {
        return app.getSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.ceil(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          app.stepSimulation(dt);
        }
        app.renderer.render(app.buildRenderState());
      },
      pause(): void {
        app.paused = true;
      },
      resume(): void {
        app.paused = false;
      },
      startAudit(): void {
        app.startAudit(false);
      },
      toggleConstraint(id: ConstraintId): void {
        app.toggleConstraint(id);
      },
      probeAt(logM: number, logF: number): void {
        app.probeAt(logM, logF);
      },
      submitAudit(): void {
        app.submitAudit();
      },
      resetAudit(): void {
        app.resetAudit();
      },
    };
    window.game = handle;
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new DarkMatterBoundsApp();
});
