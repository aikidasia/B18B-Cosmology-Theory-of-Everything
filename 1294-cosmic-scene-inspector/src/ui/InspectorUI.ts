import {
  CaseResult,
  GameScreen,
  MovieSceneCase,
  SaveData,
  ScientistId,
  VerdictType,
} from '../types';
import { GLOSSARY_ORDER, GLOSSARY_TERMS } from '../data/glossary';
import { getConsultantRank, MOVIE_SCENES, VERDICT_META } from '../data/scenes';
import { InspectorAudio } from '../audio';
import { StampEffectsOverlay } from './StampEffects';

export interface InspectorCallbacks {
  onStampImpact: (verdict: VerdictType) => void;
  onSaveRequested: (data: SaveData) => void;
  onResetRunRequested: (data: SaveData) => void;
}

type ModalState =
  | { type: 'none' }
  | { type: 'tutorial'; step: number }
  | { type: 'term_brief'; termIds: string[]; termIndex: number; autoTriggered: boolean }
  | { type: 'feedback'; verdict: VerdictType; correct: boolean; points: number; caseData: MovieSceneCase }
  | { type: 'glossary' };

export class InspectorUI {
  private root: HTMLElement;
  private audio: InspectorAudio;
  private fx: StampEffectsOverlay;
  private callbacks: InspectorCallbacks;

  private screen: GameScreen = 'title';
  private save: SaveData;
  private modal: ModalState = { type: 'none' };
  private attemptsOnCurrent = 0;
  private stampedVerdict: VerdictType | null = null;
  private stampLocked = false;
  private seenAutoTerms = new Set<string>();
  private diplomaTab: 'diploma' | 'facts' = 'diploma';
  private pendingTimer: number | null = null;

  constructor(
    root: HTMLElement,
    audio: InspectorAudio,
    fx: StampEffectsOverlay,
    initialSave: SaveData,
    callbacks: InspectorCallbacks
  ) {
    this.root = root;
    this.audio = audio;
    this.fx = fx;
    this.save = { ...initialSave };
    this.callbacks = callbacks;

    for (const id of this.save.unlockedTermIds) {
      this.seenAutoTerms.add(id);
    }

    this.bindKeyboard();
    this.render();
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startNewOrContinue(false);
        return;
      }
      if (this.modal.type === 'tutorial' && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) {
        e.preventDefault();
        if (e.key === 'Escape') {
          this.skipTutorial();
        } else {
          this.advanceTutorial();
        }
        return;
      }
      if (this.screen === 'playing' && this.modal.type === 'none' && !this.stampLocked) {
        if (e.key === '1') this.submitStamp('spot_on');
        if (e.key === '2') this.submitStamp('creative');
        if (e.key === '3') this.submitStamp('broken');
      } else if (this.modal.type === 'feedback' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        if (this.modal.correct) {
          this.nextCase();
        }
      } else if (this.modal.type === 'term_brief' && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) {
        e.preventDefault();
        this.advanceTermBrief();
      } else if (this.modal.type === 'glossary' && e.key === 'Escape') {
        e.preventDefault();
        this.closeModal();
      }
    });
  }

  public getPublicState() {
    const currentCase = this.getCurrentCase();
    const correctCount = this.save.results.filter((r) => r.firstTryCorrect).length;
    const totalDone = this.save.results.length;
    const accuracy = totalDone > 0 ? Math.round((correctCount / totalDone) * 100) : 100;
    const rank = getConsultantRank(correctCount);

    return {
      screen: this.screen,
      score: this.save.score,
      lives: 3,
      caseIndex: this.save.currentCaseIndex,
      totalCases: MOVIE_SCENES.length,
      currentCaseId: currentCase ? currentCase.id : 0,
      currentFilm: currentCase ? currentCase.filmTitle : '',
      rank,
      accuracy,
      stampedCurrent: this.stampedVerdict !== null,
      activeModal: this.modal.type === 'none' ? null : this.modal.type,
      player: { x: 0, y: 0, rank },
    };
  }

  public getSaveSnapshot(): SaveData {
    return {
      ...this.save,
      unlockedTermIds: Array.from(new Set(this.save.unlockedTermIds)),
    };
  }

  private getCurrentCase(): MovieSceneCase {
    const idx = Math.max(0, Math.min(MOVIE_SCENES.length - 1, this.save.currentCaseIndex));
    return MOVIE_SCENES[idx];
  }

  private getActiveToolLabel(): string {
    const idx = this.save.currentCaseIndex;
    if (idx >= 9) return 'Relativistic Spectrometer';
    if (idx >= 6) return 'Orbital Vector Scope';
    if (idx >= 3) return 'Vacuum & Pressure Gauge';
    return 'Field Magnifier';
  }

  public startNewOrContinue(forceNew: boolean): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();

    if (forceNew || this.save.results.length >= MOVIE_SCENES.length) {
      this.save = {
        ...this.save,
        currentCaseIndex: 0,
        results: [],
        score: 0,
      };
      this.seenAutoTerms.clear();
      this.callbacks.onResetRunRequested(this.getSaveSnapshot());
    }

    this.attemptsOnCurrent = 0;
    this.stampedVerdict = null;
    this.stampLocked = false;

    if (!this.save.tutorialSeen && this.save.currentCaseIndex === 0 && this.save.results.length === 0) {
      this.screen = 'tutorial';
      this.modal = { type: 'tutorial', step: 0 };
      this.audio.playPopup();
      this.render();
    } else {
      this.screen = 'playing';
      this.modal = { type: 'none' };
      this.render();
      this.maybeTriggerAutoTermBrief();
    }
  }

  public skipTutorial(): void {
    this.audio.playClick();
    this.save.tutorialSeen = true;
    this.screen = 'playing';
    this.modal = { type: 'none' };
    this.callbacks.onSaveRequested(this.getSaveSnapshot());
    this.render();
    this.maybeTriggerAutoTermBrief();
  }

  private advanceTutorial(): void {
    this.audio.playClick();
    if (this.modal.type !== 'tutorial') return;
    if (this.modal.step < 2) {
      this.modal = { type: 'tutorial', step: this.modal.step + 1 };
      this.render();
    } else {
      this.skipTutorial();
    }
  }

  private maybeTriggerAutoTermBrief(): void {
    const c = this.getCurrentCase();
    const unseen = c.newTermIds.filter((id) => !this.seenAutoTerms.has(id) && GLOSSARY_TERMS[id]);
    if (unseen.length > 0) {
      for (const id of unseen) {
        this.seenAutoTerms.add(id);
        if (!this.save.unlockedTermIds.includes(id)) {
          this.save.unlockedTermIds.push(id);
        }
      }
      this.modal = { type: 'term_brief', termIds: unseen, termIndex: 0, autoTriggered: true };
      this.audio.playPopup();
      this.callbacks.onSaveRequested(this.getSaveSnapshot());
      this.render();
    }
  }

  public openTermModal(termId: string): void {
    if (!GLOSSARY_TERMS[termId]) return;
    this.audio.playPopup();
    if (!this.save.unlockedTermIds.includes(termId)) {
      this.save.unlockedTermIds.push(termId);
    }
    this.modal = { type: 'term_brief', termIds: [termId], termIndex: 0, autoTriggered: false };
    this.render();
  }

  private advanceTermBrief(): void {
    this.audio.playClick();
    if (this.modal.type !== 'term_brief') return;
    if (this.modal.termIndex + 1 < this.modal.termIds.length) {
      this.modal = {
        ...this.modal,
        termIndex: this.modal.termIndex + 1,
      };
      this.render();
    } else {
      this.modal = { type: 'none' };
      this.render();
    }
  }

  public openGlossary(): void {
    this.audio.playClick();
    this.modal = { type: 'glossary' };
    this.render();
  }

  public closeModal(): void {
    this.audio.playClick();
    this.modal = { type: 'none' };
    this.render();
  }

  public submitStamp(verdict: VerdictType): void {
    if (this.screen !== 'playing' || this.stampLocked || this.modal.type !== 'none') return;

    const currentCase = this.getCurrentCase();
    this.stampLocked = true;
    this.attemptsOnCurrent += 1;
    this.stampedVerdict = verdict;

    // Unlock all terms in this case
    for (const id of currentCase.allTermIds) {
      if (!this.save.unlockedTermIds.includes(id)) {
        this.save.unlockedTermIds.push(id);
      }
    }

    // Trigger rubber-stamp thud, haptic pulse, Phaser camera punch, and ink-splatter burst!
    this.audio.playStamp();
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(18);
    }
    this.callbacks.onStampImpact(verdict);

    const dossierEl = this.root.querySelector('.dossier-card') as HTMLElement | null;
    let burstX = window.innerWidth * 0.65;
    let burstY = window.innerHeight * 0.56;
    if (dossierEl) {
      const rect = dossierEl.getBoundingClientRect();
      burstX = rect.right - 95;
      burstY = rect.bottom - 52;
    }
    this.fx.triggerStampBurst(verdict, burstX, burstY);

    this.render();

    const isCorrect = verdict === currentCase.correctVerdict;
    const points = isCorrect ? (this.attemptsOnCurrent === 1 ? 100 : 60) : 0;

    if (this.pendingTimer !== null) {
      window.clearTimeout(this.pendingTimer);
    }

    this.pendingTimer = window.setTimeout(() => {
      this.pendingTimer = null;
      if (isCorrect) {
        this.recordCaseResult(currentCase, verdict, points, this.attemptsOnCurrent === 1);
        this.audio.playCorrect();
      } else {
        this.audio.playNudge();
      }
      this.modal = {
        type: 'feedback',
        verdict,
        correct: isCorrect,
        points,
        caseData: currentCase,
      };
      this.render();
    }, 360);
  }

  private recordCaseResult(
    caseData: MovieSceneCase,
    verdict: VerdictType,
    points: number,
    firstTryCorrect: boolean
  ): void {
    const existingIdx = this.save.results.findIndex((r) => r.caseId === caseData.id);
    const entry: CaseResult = {
      caseId: caseData.id,
      firstTryCorrect,
      finalVerdict: verdict,
      attempts: this.attemptsOnCurrent,
      pointsEarned: points,
    };

    if (existingIdx >= 0) {
      this.save.results[existingIdx] = entry;
    } else {
      this.save.results.push(entry);
      this.save.score += points;
    }

    this.save.bestScore = Math.max(this.save.bestScore, this.save.score);
    this.callbacks.onSaveRequested(this.getSaveSnapshot());
  }

  private retryCurrentCase(): void {
    this.audio.playClick();
    this.modal = { type: 'none' };
    this.stampedVerdict = null;
    this.stampLocked = false;
    this.render();
  }

  public nextCase(): void {
    const currentCase = this.getCurrentCase();
    // If player chose "Continue Anyway" after a misgrade, record 0 pts / not first-try
    if (!this.save.results.some((r) => r.caseId === currentCase.id)) {
      this.recordCaseResult(currentCase, this.stampedVerdict || 'creative', 0, false);
    }

    this.modal = { type: 'none' };
    this.stampedVerdict = null;
    this.stampLocked = false;
    this.attemptsOnCurrent = 0;

    if (this.save.currentCaseIndex + 1 < MOVIE_SCENES.length) {
      this.save.currentCaseIndex += 1;
      this.audio.playPaper();
      this.callbacks.onSaveRequested(this.getSaveSnapshot());
      this.render();
      this.maybeTriggerAutoTermBrief();
    } else {
      // Completed all 12 scenes!
      const correctCount = this.save.results.filter((r) => r.firstTryCorrect).length;
      const acc = Math.round((correctCount / MOVIE_SCENES.length) * 100);
      this.save.bestAccuracy = Math.max(this.save.bestAccuracy, acc);
      this.save.bestScore = Math.max(this.save.bestScore, this.save.score);
      this.save.completedRuns += 1;
      this.callbacks.onSaveRequested(this.getSaveSnapshot());
      this.screen = 'diploma';
      this.diplomaTab = 'diploma';
      this.audio.playFanfare();
      this.render();
    }
  }

  private scientistPortraitPath(id: ScientistId): string {
    return id === 'vega' ? 'assets/sprites/dr_vega.png' : 'assets/sprites/prof_nova.png';
  }

  private scientistName(id: ScientistId): string {
    return id === 'vega' ? 'Dr. Vega • Lead Astrophysicist' : 'Prof. Nova • Orbital Physics Mentor';
  }

  private render(): void {
    if (this.screen === 'title') {
      this.renderTitleScreen();
      return;
    }

    if (this.screen === 'diploma') {
      this.renderDiplomaScreen();
      return;
    }

    this.renderDeskWorkspace();
  }

  private renderTitleScreen(): void {
    const hasMidRun =
      this.save.results.length > 0 && this.save.results.length < MOVIE_SCENES.length;
    const bestText =
      this.save.completedRuns > 0 || this.save.bestScore > 0
        ? `Best Score: ${this.save.bestScore} pts • Best Accuracy: ${this.save.bestAccuracy}%`
        : '12 Original Sci-Fi Movie Reels • K-12 Astrophysics Lab';

    this.root.innerHTML = `
      <div class="title-overlay">
        <div class="title-card">
          <div class="title-badge">★ COSMIC FILM BOARD • PHYSICS EVIDENCE DESK ★</div>
          <h1 class="title-heading">Cosmic Scene Inspector</h1>
          <p class="title-subtitle">
            Step into the astrophysics consultant’s chair! Inspect 12 dramatic sci-fi movie scenes,
            check the real-world space physics, and slam down your verdict stamp.
          </p>
          <div class="title-cast">
            <div class="title-avatar">
              <img src="assets/sprites/dr_vega.png" alt="Dr. Vega">
              <span>Dr. Vega</span>
            </div>
            <div class="title-avatar">
              <img src="assets/sprites/prof_nova.png" alt="Prof. Nova">
              <span>Prof. Nova</span>
            </div>
          </div>
          <div class="title-stamps-row">
            <span class="mini-pill spot">✓ Scientifically Spot-On</span>
            <span class="mini-pill creative">★ Creative License</span>
            <span class="mini-pill broken">✕ Physics Broken</span>
          </div>
          <div class="title-actions">
            <button id="btn-start-game" class="btn-primary">
              ${hasMidRun ? `Continue Reel ${this.save.currentCaseIndex + 1} / 12` : 'Start Inspection'}
            </button>
            ${
              hasMidRun
                ? '<button id="btn-new-run" class="btn-secondary">New Inspection</button>'
                : ''
            }
          </div>
          <div class="title-best-meta">${bestText}</div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-start-game')?.addEventListener('click', () => {
      this.startNewOrContinue(false);
    });
    this.root.querySelector('#btn-new-run')?.addEventListener('click', () => {
      this.startNewOrContinue(true);
    });
  }

  private renderDeskWorkspace(): void {
    if (this.modal.type !== 'none') {
      this.root.innerHTML = this.renderModalHtml();
      this.bindModalEvents();
      return;
    }

    const c = this.getCurrentCase();
    const correctCount = this.save.results.filter((r) => r.firstTryCorrect).length;
    const rank = getConsultantRank(correctCount);
    const pct = Math.round(((this.save.currentCaseIndex + (this.stampedVerdict ? 1 : 0)) / MOVIE_SCENES.length) * 100);
    const muted = this.audio.isMuted();
    const toolLabel = this.getActiveToolLabel();

    const stampClass = this.stampedVerdict ? `visible ${this.stampedVerdict}` : '';
    const stampLabel = this.stampedVerdict ? VERDICT_META[this.stampedVerdict].stampText : '';

    this.root.innerHTML = `
      <header class="hud-bar interactive">
        <div class="hud-group">
          <div class="hud-stat">
            <span class="hud-label">Film Reel</span>
            <span class="hud-value gold">${c.id} / ${MOVIE_SCENES.length}</span>
          </div>
          <div class="progress-wrap">
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          </div>
          <div class="hud-stat">
            <span class="hud-label">Consultant Rank</span>
            <span class="hud-value">${rank}</span>
          </div>
          <div class="hud-stat">
            <span class="hud-label">Score</span>
            <span class="hud-value emerald">${this.save.score}</span>
          </div>
        </div>
        <div class="hud-group">
          <button id="btn-glossary" class="hud-btn" title="Open Physics Glossary">
            📘 Glossary (${this.save.unlockedTermIds.length})
          </button>
          <button id="btn-mute" class="hud-btn" title="Toggle Audio">
            ${muted ? '🔇 Muted' : '🔊 Sound'}
          </button>
        </div>
      </header>

      <main class="desk-workspace">
        <section class="reel-card interactive">
          <div class="reel-sprockets">
            <span>🎞 ${c.caseCode} • ${c.releaseTag}</span>
            <span>TOOL: ${toolLabel}</span>
          </div>
          <div class="reel-frame-wrap">
            <img class="reel-frame-img" src="${c.imagePath}" alt="${c.filmTitle} storyboard">
            <div class="reel-frame-badge">${c.sceneTitle}</div>
          </div>
          <div class="telemetry-strip">
            ${c.telemetry
              .map(
                (t) => `
              <div class="tele-box ${t.status}">
                <span class="tele-label">${t.label}</span>
                <span class="tele-val">${t.value}${t.unit ? ' ' + t.unit : ''}</span>
              </div>
            `
              )
              .join('')}
          </div>
        </section>

        <section class="dossier-card interactive">
          <div class="dossier-header">
            <div>
              <h2 class="dossier-film">${c.filmTitle}</h2>
              <div class="dossier-scene-sub">Scene: ${c.sceneTitle}</div>
            </div>
            <span class="dossier-tag">EVIDENCE #${String(c.id).padStart(2, '0')}</span>
          </div>

          <p class="dossier-synopsis">${c.synopsis}</p>

          <div class="clues-box">
            <div class="clues-title">
              <span>Astrophysics Evidence Notes</span>
              <span>Inspect Carefully</span>
            </div>
            <ul class="clues-list">
              ${c.evidenceClues.map((clue) => `<li>${clue}</li>`).join('')}
            </ul>
          </div>

          <div>
            <div class="clues-title" style="margin-bottom:6px;">
              <span>Tap a Physics Term for K-12 Guide</span>
            </div>
            <div class="terms-row">
              ${c.allTermIds
                .filter((id) => GLOSSARY_TERMS[id])
                .map((id) => {
                  const g = GLOSSARY_TERMS[id];
                  return `<button class="term-chip" data-term="${id}">${g.icon} ${g.shortLabel}</button>`;
                })
                .join('')}
            </div>
          </div>

          <div class="stamp-imprint ${stampClass}">${stampLabel}</div>
        </section>
      </main>

      <footer class="stamp-tray interactive">
        <button class="stamp-btn spot_on" data-verdict="spot_on" ${this.stampLocked ? 'disabled' : ''}>
          <span class="key-cap">1</span>
          <img src="assets/sprites/stamp_spot_on.png" alt="Scientifically Spot-On Stamp">
          <div class="stamp-btn-text">
            <span class="stamp-btn-title">Scientifically Spot-On</span>
            <span class="stamp-btn-sub">Backed by real astrophysics</span>
          </div>
        </button>

        <button class="stamp-btn creative" data-verdict="creative" ${this.stampLocked ? 'disabled' : ''}>
          <span class="key-cap">2</span>
          <img src="assets/sprites/stamp_creative.png" alt="Creative License Stamp">
          <div class="stamp-btn-text">
            <span class="stamp-btn-title">Creative License</span>
            <span class="stamp-btn-sub">Real idea, stylized for drama</span>
          </div>
        </button>

        <button class="stamp-btn broken" data-verdict="broken" ${this.stampLocked ? 'disabled' : ''}>
          <span class="key-cap">3</span>
          <img src="assets/sprites/stamp_broken.png" alt="Physics Broken Stamp">
          <div class="stamp-btn-text">
            <span class="stamp-btn-title">Physics Broken</span>
            <span class="stamp-btn-sub">Breaks real-world physics</span>
          </div>
        </button>
      </footer>

      ${this.renderModalHtml()}
    `;

    // Bind HUD buttons
    this.root.querySelector('#btn-glossary')?.addEventListener('click', () => this.openGlossary());
    this.root.querySelector('#btn-mute')?.addEventListener('click', () => {
      this.audio.toggleMute();
      this.render();
    });

    // Bind term chips
    this.root.querySelectorAll<HTMLButtonElement>('.term-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.term;
        if (id) this.openTermModal(id);
      });
    });

    // Bind rubber stamps
    this.root.querySelectorAll<HTMLButtonElement>('.stamp-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const verdict = btn.dataset.verdict as VerdictType | undefined;
        if (verdict) this.submitStamp(verdict);
      });
    });

    // Bind modal controls
    this.bindModalEvents();
  }

  private renderModalHtml(): string {
    if (this.modal.type === 'none') return '';

    if (this.modal.type === 'tutorial') {
      const steps = [
        {
          scientist: 'vega' as ScientistId,
          kicker: 'ORIENTATION • STEP 1 OF 3',
          title: 'Welcome to the Cosmic Film Board!',
          body: 'You are our new Astrophysics Film Consultant! Studio directors have sent us 12 dramatic sci-fi movie scenes. Your job is to check each scene against real space physics.',
          tip: 'Read the film storyboard on the left and the evidence dossier on the right before stamping.',
          cta: 'Next Step →',
        },
        {
          scientist: 'nova' as ScientistId,
          kicker: 'ORIENTATION • STEP 2 OF 3',
          title: 'Use Your Evidence & Physics Glossary',
          body: 'Whenever a new astrophysics term appears—like Gravitational Lensing or Vacuum—a friendly Physics Brief pops up with plain K-12 examples. You can also tap any blue term chip anytime!',
          tip: 'As you clear reels, you will unlock upgraded Consultant Instruments like Pressure Sensors and Orbital Scopes.',
          cta: 'Next Step →',
        },
        {
          scientist: 'vega' as ScientistId,
          kicker: 'ORIENTATION • STEP 3 OF 3',
          title: 'Choose Your Rubber Stamp!',
          body: 'Tap one of the three rubber stamps at the bottom of your desk (or press keys 1, 2, or 3): Green for Scientifically Spot-On, Amber for Creative License, or Red for Physics Broken.',
          tip: 'No worries if you miss one—Prof. Nova and I will walk through the real science with you!',
          cta: "Let's Inspect Reel 1!",
        },
      ];
      const s = steps[this.modal.step];
      return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="scientist-row">
              <img class="scientist-portrait" src="${this.scientistPortraitPath(s.scientist)}" alt="Scientist Mentor">
              <div>
                <div class="modal-kicker">${s.kicker}</div>
                <h3 class="modal-title">${s.title}</h3>
                <p class="modal-body">${s.body}</p>
                <div class="analogy-box"><strong>Consultant Tip:</strong> ${s.tip}</div>
              </div>
            </div>
            <div class="modal-actions">
              <button id="btn-tut-skip" class="btn-secondary">Skip Guide</button>
              <button id="btn-tut-next" class="btn-primary">${s.cta}</button>
            </div>
          </div>
        </div>
      `;
    }

    if (this.modal.type === 'term_brief') {
      const termId = this.modal.termIds[this.modal.termIndex];
      const term = GLOSSARY_TERMS[termId];
      if (!term) return '';
      const hasMore = this.modal.termIndex + 1 < this.modal.termIds.length;
      return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="modal-kicker">
              ${this.modal.autoTriggered ? 'NEW ASTROPHYSICS CONCEPT UNLOCKED' : 'FIELD GLOSSARY BRIEF'}
              ${this.modal.termIds.length > 1 ? ` • ${this.modal.termIndex + 1} / ${this.modal.termIds.length}` : ''}
            </div>
            <h3 class="modal-title">${term.icon} ${term.term}</h3>
            <p class="modal-body">${term.simpleDefinition}</p>
            <div class="analogy-box">
              <strong>Everyday Analogy:</strong> ${term.everydayAnalogy}
            </div>
            <div class="fact-box">
              <strong>Real-World Space Fact:</strong> ${term.realWorldFact}
            </div>
            <div class="modal-actions">
              <button id="btn-term-next" class="btn-primary">
                ${hasMore ? 'Next Concept →' : 'Got It! Back to Desk'}
              </button>
            </div>
          </div>
        </div>
      `;
    }

    if (this.modal.type === 'feedback') {
      const { correct, verdict, points, caseData } = this.modal;
      const meta = VERDICT_META[verdict];
      const correctMeta = VERDICT_META[caseData.correctVerdict];
      const isLast = this.save.currentCaseIndex + 1 >= MOVIE_SCENES.length;

      return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="scientist-row">
              <img class="scientist-portrait" src="${this.scientistPortraitPath(caseData.leadScientist)}" alt="Scientist Feedback">
              <div>
                <div class="modal-kicker">${this.scientistName(caseData.leadScientist)}</div>
                <h3 class="modal-title" style="color:${correct ? '#6ee7b7' : '#fcd34d'}">
                  ${correct ? `✓ Great Call! (+${points} pts)` : 'Let’s Double-Check the Physics!'}
                </h3>
                <p class="modal-body">
                  ${correct ? caseData.correctFeedback : caseData.gentleCorrection}
                </p>
                <div class="fact-box">
                  <strong>You Stamped:</strong> ${meta.label}
                  ${correct ? '' : `<br><strong>Target Verdict:</strong> ${correctMeta.label}`}
                </div>
                ${
                  correct && caseData.consultantToolUnlock
                    ? `<div class="tool-unlock-banner">
                        <strong>★ NEW CONSULTANT TOOL UNLOCKED: ${caseData.consultantToolUnlock.name}</strong><br>
                        ${caseData.consultantToolUnlock.description}
                      </div>`
                    : ''
                }
              </div>
            </div>
            <div class="modal-actions">
              ${
                correct
                  ? `<button id="btn-next-case" class="btn-primary">${isLast ? 'Claim Master Diploma! ★' : 'Next Film Reel →'}</button>`
                  : `<button id="btn-retry-stamp" class="btn-primary">Try Correct Stamp</button>
                     <button id="btn-next-case" class="btn-secondary">${isLast ? 'Finish Inspection' : 'Continue Anyway →'}</button>`
              }
            </div>
          </div>
        </div>
      `;
    }

    if (this.modal.type === 'glossary') {
      const unlocked = new Set(this.save.unlockedTermIds);
      const items = GLOSSARY_ORDER.filter((id) => unlocked.has(id)).map((id) => GLOSSARY_TERMS[id]);
      return `
        <div class="modal-backdrop">
          <div class="modal-card wide">
            <div class="modal-kicker">K-12 ASTROPHYSICS FIELD HANDBOOK</div>
            <h3 class="modal-title">Unlocked Physics Glossary (${items.length} / ${GLOSSARY_ORDER.length})</h3>
            ${
              items.length === 0
                ? '<p class="modal-body">Inspect film reels to unlock plain-language physics concepts here!</p>'
                : `<div class="glossary-grid">
                    ${items
                      .map(
                        (t) => `
                      <div class="glossary-item">
                        <h4>${t.icon} ${t.term}</h4>
                        <p>${t.simpleDefinition}</p>
                      </div>
                    `
                      )
                      .join('')}
                  </div>`
            }
            <div class="modal-actions">
              <button id="btn-close-modal" class="btn-primary">Close Glossary</button>
            </div>
          </div>
        </div>
      `;
    }

    return '';
  }

  private bindModalEvents(): void {
    this.root.querySelector('#btn-tut-skip')?.addEventListener('click', () => this.skipTutorial());
    this.root.querySelector('#btn-tut-next')?.addEventListener('click', () => this.advanceTutorial());
    this.root.querySelector('#btn-term-next')?.addEventListener('click', () => this.advanceTermBrief());
    this.root.querySelector('#btn-retry-stamp')?.addEventListener('click', () => this.retryCurrentCase());
    this.root.querySelector('#btn-next-case')?.addEventListener('click', () => this.nextCase());
    this.root.querySelector('#btn-close-modal')?.addEventListener('click', () => this.closeModal());
  }

  private renderDiplomaScreen(): void {
    const firstTryCorrect = this.save.results.filter((r) => r.firstTryCorrect).length;
    const accuracy = Math.round((firstTryCorrect / MOVIE_SCENES.length) * 100);
    const rank = getConsultantRank(firstTryCorrect);

    this.root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card wide">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
            <div>
              <div class="modal-kicker">ALL 12 FILM REELS INSPECTED</div>
              <h2 class="modal-title" style="margin:0;">Graduation & Space Facts Archive</h2>
            </div>
            <div style="display:flex; gap:8px;">
              <button id="tab-diploma" class="${this.diplomaTab === 'diploma' ? 'btn-primary' : 'btn-secondary'}" style="font-size:14px; padding:8px 14px; min-height:40px;">
                🏆 Diploma
              </button>
              <button id="tab-facts" class="${this.diplomaTab === 'facts' ? 'btn-primary' : 'btn-secondary'}" style="font-size:14px; padding:8px 14px; min-height:40px;">
                🚀 12 Space Facts
              </button>
            </div>
          </div>

          ${
            this.diplomaTab === 'diploma'
              ? `
                <div class="diploma-paper">
                  <div style="font-family:var(--font-mono); font-size:12px; letter-spacing:0.14em; color:#7c5812;">
                    COSMIC FILM BOARD • ACADEMY OF ASTROPHYSICS
                  </div>
                  <h2 style="margin:8px 0 4px; font-size:clamp(24px, 4vw, 34px); color:#131c31;">
                    Master Consultant Diploma
                  </h2>
                  <p style="margin:0 0 8px; font-size:15px; color:#334155;">
                    Awarded for completing all 12 sci-fi physics inspections with scientific curiosity and precision.
                  </p>
                  <div class="diploma-seal">★ RANK EARNED: ${rank.toUpperCase()} ★</div>
                  <div class="diploma-stats">
                    <div class="diploma-stat">
                      <strong>${this.save.score}</strong>
                      <span>Final Score</span>
                    </div>
                    <div class="diploma-stat">
                      <strong>${accuracy}%</strong>
                      <span>First-Try Accuracy</span>
                    </div>
                    <div class="diploma-stat">
                      <strong>${firstTryCorrect} / 12</strong>
                      <span>Spot-On Grades</span>
                    </div>
                  </div>
                  <p style="margin:6px 0 0; font-size:13.5px; color:#475569;">
                    Signed by <strong>Dr. Vega</strong> & <strong>Prof. Nova</strong> — Cosmic Film Board Mentors
                  </p>
                </div>
              `
              : `
                <div class="facts-summary-list">
                  ${MOVIE_SCENES.map((m) => {
                    const vm = VERDICT_META[m.correctVerdict];
                    return `
                      <div class="fact-row">
                        <strong>#${m.id} ${m.filmTitle}</strong>
                        <span style="color:${vm.colorHex}; font-weight:700; margin-left:6px;">[${vm.label}]</span><br>
                        ${m.realWorldSummaryFact}
                      </div>
                    `;
                  }).join('')}
                </div>
              `
          }

          <div class="modal-actions">
            <button id="btn-print-diploma" class="btn-secondary">🖨 Print / Save</button>
            <button id="btn-play-again" class="btn-primary">Inspect Again</button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#tab-diploma')?.addEventListener('click', () => {
      this.audio.playClick();
      this.diplomaTab = 'diploma';
      this.render();
    });
    this.root.querySelector('#tab-facts')?.addEventListener('click', () => {
      this.audio.playClick();
      this.diplomaTab = 'facts';
      this.render();
    });
    this.root.querySelector('#btn-print-diploma')?.addEventListener('click', () => {
      this.audio.playClick();
      window.print();
    });
    this.root.querySelector('#btn-play-again')?.addEventListener('click', () => {
      this.startNewOrContinue(true);
    });
  }
}
