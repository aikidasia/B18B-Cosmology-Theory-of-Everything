import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { TribunalAudio } from './audio';
import { CosmicBackdrop } from './backdrop';
import {
  CANDIDATES,
  DATA_LEAKS,
  EXHIBITS,
  GLOSSARY,
  TARGET_THRESHOLD,
  TUTORIAL_STEPS,
} from './data';
import {
  candidateRotationVelocity,
  drawCmbSpectrum,
  drawRotationCurve,
  getBulletScanReadout,
  newtonianVisibleVelocity,
  observedVelocity,
} from './exhibits';
import type {
  ActiveLeakState,
  CandidateId,
  ExhibitControlsState,
  ExhibitId,
  GameScreen,
  GameStateSnapshot,
  ScoreRating,
} from './types';

interface SavedProgress {
  bestScore: number;
  tutorialSeen: boolean;
}

class DarkMatterTribunalGame {
  private root: HTMLElement;
  private backdrop: CosmicBackdrop;
  private audio: TribunalAudio;

  private screen: GameScreen = 'title';
  private credibility = 60; // Starts at 60; accurate exhibit scores + debunking leaks push up to 100+
  private bestScore = 0;
  private tutorialSeen = false;

  private currentExhibit: ExhibitId = 'rotation';
  private seenExhibits = new Set<ExhibitId>();
  private lockedExhibits = new Set<ExhibitId>();

  // Player ratings per exhibit per candidate (0 = unscored, 1 = Weak, 2 = Partial, 3 = Strong)
  private ratings: Record<ExhibitId, Record<CandidateId, ScoreRating>> = {
    rotation: { wimps: 0, axions: 0, pbh: 0, mond: 0 },
    cmb: { wimps: 0, axions: 0, pbh: 0, mond: 0 },
    bullet: { wimps: 0, axions: 0, pbh: 0, mond: 0 },
  };

  private controls: ExhibitControlsState = {
    radiusKpc: 22,
    selectedCurve: 'all',
    multipolePeak: 3,
    cmbCompare: 'mond',
    xrayOpacity: 85,
    lensingOpacity: 90,
    scanXPercent: 50,
  };

  // Modals & Popups
  private tutorialStepIndex: number | null = null;
  private activeIntroExhibit: ExhibitId | null = null;
  private activeGlossaryKey: string | null = null;

  // Mid-trial Data Leaks
  private activeLeak: ActiveLeakState | null = null;
  private leakQueueIndex = 0;
  private nextLeakTimer = 18;
  private leaksResolved = 0;
  private leaksMissed = 0;

  // Toast feedback
  private toastMessage = '';
  private toastKind: 'info' | 'good' | 'bad' = 'info';
  private toastTimer = 0;

  // Verdict result
  private finalScore = 0;
  private passedCase: boolean | null = null;

  // Loop state
  private paused = false;
  private rafId = 0;
  private lastTimestamp = 0;
  private leakDomTimerEl: HTMLElement | null = null;
  private leakDomFillEl: HTMLElement | null = null;

  constructor() {
    const appEl = document.getElementById('app');
    const bgCanvas = document.getElementById('bg-canvas') as HTMLCanvasElement | null;
    if (!appEl || !bgCanvas) {
      throw new Error('Missing #app or #bg-canvas elements');
    }
    this.root = appEl;
    this.backdrop = new CosmicBackdrop(bgCanvas);
    this.audio = new TribunalAudio();

    this.registerWindowHandle();
    this.bindKeyboardShortcuts();
    void this.hydrateProgress();

    document.fonts?.ready.then(() => {
      this.redrawActiveCanvas();
    });

    this.render();
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private async hydrateProgress(): Promise<void> {
    try {
      const saved = await loadState<SavedProgress>('dmt_progress_v1', {
        bestScore: 0,
        tutorialSeen: false,
      });
      this.bestScore = saved.bestScore || 0;
      this.tutorialSeen = Boolean(saved.tutorialSeen);
      if (this.screen === 'title') {
        this.render();
      }
    } catch {
      // Ignore storage errors; fallback defaults remain active
    }
  }

  private persistProgress(): void {
    void saveState<SavedProgress>('dmt_progress_v1', {
      bestScore: this.bestScore,
      tutorialSeen: this.tutorialSeen,
    });
  }

  private getStateSnapshot(): GameStateSnapshot {
    const score = this.screen === 'gameover' ? this.finalScore : this.credibility;
    return {
      screen: this.screen,
      score,
      lives: Math.max(0, 3 - this.leaksMissed),
      targetThreshold: TARGET_THRESHOLD,
      currentExhibit: this.currentExhibit,
      completedExhibits: Array.from(this.lockedExhibits),
      leaksResolved: this.leaksResolved,
      leaksMissed: this.leaksMissed,
      passedCase: this.passedCase,
      player: {
        credibility: this.credibility,
        exhibitsLocked: this.lockedExhibits.size,
      },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return self.getStateSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
        self.backdrop.render();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      triggerLeakNow() {
        if (self.screen === 'playing' && !self.activeLeak) {
          self.spawnNextLeak();
        }
      },
    };
  }

  private bindKeyboardShortcuts(): void {
    window.addEventListener('keydown', (e) => {
      if (this.screen !== 'playing') return;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        if (this.currentExhibit === 'rotation') {
          this.controls.radiusKpc = Math.min(29, this.controls.radiusKpc + 2);
        } else if (this.currentExhibit === 'cmb') {
          this.controls.multipolePeak = this.controls.multipolePeak === 3 ? 1 : ((this.controls.multipolePeak + 1) as 1 | 2 | 3);
        } else {
          this.controls.scanXPercent = Math.min(90, this.controls.scanXPercent + 8);
        }
        this.audio.play('scan', { volume: 0.25 });
        this.render();
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        if (this.currentExhibit === 'rotation') {
          this.controls.radiusKpc = Math.max(2, this.controls.radiusKpc - 2);
        } else if (this.currentExhibit === 'cmb') {
          this.controls.multipolePeak = this.controls.multipolePeak === 1 ? 3 : ((this.controls.multipolePeak - 1) as 1 | 2 | 3);
        } else {
          this.controls.scanXPercent = Math.max(10, this.controls.scanXPercent - 8);
        }
        this.audio.play('scan', { volume: 0.25 });
        this.render();
      } else if (e.code === 'Digit1') {
        this.openExhibit('rotation');
      } else if (e.code === 'Digit2') {
        this.openExhibit('cmb');
      } else if (e.code === 'Digit3') {
        this.openExhibit('bullet');
      } else if (e.code === 'Space') {
        if (this.activeGlossaryKey !== null) {
          this.activeGlossaryKey = null;
          this.render();
        } else if (this.tutorialStepIndex !== null) {
          if (this.tutorialStepIndex < TUTORIAL_STEPS.length - 1) {
            this.tutorialStepIndex++;
          } else {
            this.tutorialStepIndex = null;
            this.tutorialSeen = true;
            this.persistProgress();
          }
          this.render();
        } else if (this.activeIntroExhibit !== null) {
          this.activeIntroExhibit = null;
          this.render();
        }
      }
    });
  }

  private loop = (now: number): void => {
    const dt = Math.min((now - this.lastTimestamp) / 1000, 0.1);
    this.lastTimestamp = now;
    if (!this.paused) {
      this.stepSimulation(dt);
    }
    this.backdrop.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private stepSimulation(dt: number): void {
    this.backdrop.update(dt);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastTimer = 0;
        this.toastMessage = '';
        this.updateToastDom();
      }
    }

    if (this.screen !== 'playing') return;

    // Do not tick leak timers while player is reading tutorial, exhibit intro, or glossary
    const modalOpen =
      this.tutorialStepIndex !== null ||
      this.activeIntroExhibit !== null ||
      this.activeGlossaryKey !== null;

    if (modalOpen) return;

    if (this.activeLeak) {
      this.activeLeak.remainingSec -= dt;
      if (this.leakDomTimerEl) {
        this.leakDomTimerEl.textContent = `${Math.max(0, this.activeLeak.remainingSec).toFixed(1)}s`;
      }
      if (this.leakDomFillEl) {
        const pct = Math.max(
          0,
          (this.activeLeak.remainingSec / this.activeLeak.event.durationSec) * 100
        );
        this.leakDomFillEl.style.width = `${pct}%`;
      }
      if (this.activeLeak.remainingSec <= 0) {
        this.handleLeakTimeout();
      }
    } else if (this.leakQueueIndex < DATA_LEAKS.length) {
      this.nextLeakTimer -= dt;
      if (this.nextLeakTimer <= 0) {
        this.spawnNextLeak();
      }
    }
  }

  private spawnNextLeak(): void {
    if (this.leakQueueIndex >= DATA_LEAKS.length) return;
    const ev = DATA_LEAKS[this.leakQueueIndex];
    this.leakQueueIndex++;
    this.activeLeak = {
      event: ev,
      remainingSec: ev.durationSec,
    };
    this.audio.play('alarm');
    this.render();
  }

  private handleLeakTimeout(): void {
    const ev = this.activeLeak?.event;
    this.activeLeak = null;
    this.leaksMissed++;
    this.credibility = Math.max(0, this.credibility - 15);
    this.nextLeakTimer = 22;
    this.audio.play('penalty');
    this.showToast(
      `Data Leak Unchecked! -15 Credibility (${ev?.title ?? 'Telemetry Error'})`,
      'bad',
      4.2
    );
    this.render();
  }

  private handleLeakAction(action: 'debunk' | 'reclassify'): void {
    if (!this.activeLeak) return;
    const ev = this.activeLeak.event;
    this.activeLeak = null;
    this.nextLeakTimer = 24;

    if (action === ev.correctAction) {
      this.leaksResolved++;
      this.credibility = Math.min(100, this.credibility + 12);
      this.audio.play('debunk');
      this.showToast(`+12 Credibility! ${ev.explanation}`, 'good', 4.5);
    } else {
      this.leaksMissed++;
      this.credibility = Math.max(0, this.credibility - 10);
      this.audio.play('penalty');
      const expected = ev.correctAction === 'debunk' ? 'DEBUNK' : 'RE-CLASSIFY';
      this.showToast(`Wrong call (-10). Best action: ${expected}. ${ev.explanation}`, 'bad', 5.0);
    }
    this.render();
  }

  private showToast(msg: string, kind: 'info' | 'good' | 'bad', durationSec = 3.2): void {
    this.toastMessage = msg;
    this.toastKind = kind;
    this.toastTimer = durationSec;
    this.updateToastDom();
  }

  private updateToastDom(): void {
    let el = document.getElementById('dmt-toast');
    if (!this.toastMessage) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = 'dmt-toast';
      document.body.appendChild(el);
    }
    el.className = `toast ${this.toastKind}`;
    el.textContent = this.toastMessage;
  }

  private startNewTrial(openTutorial = false): void {
    void this.audio.unlockAndStart();
    this.audio.play('click');

    this.screen = 'playing';
    this.credibility = 60;
    this.currentExhibit = 'rotation';
    this.seenExhibits.clear();
    this.lockedExhibits.clear();
    this.ratings = {
      rotation: { wimps: 0, axions: 0, pbh: 0, mond: 0 },
      cmb: { wimps: 0, axions: 0, pbh: 0, mond: 0 },
      bullet: { wimps: 0, axions: 0, pbh: 0, mond: 0 },
    };
    this.controls = {
      radiusKpc: 22,
      selectedCurve: 'all',
      multipolePeak: 3,
      cmbCompare: 'mond',
      xrayOpacity: 85,
      lensingOpacity: 90,
      scanXPercent: 50,
    };
    this.activeLeak = null;
    this.leakQueueIndex = 0;
    this.nextLeakTimer = 17;
    this.leaksResolved = 0;
    this.leaksMissed = 0;
    this.passedCase = null;
    this.finalScore = 0;
    this.activeGlossaryKey = null;

    if (openTutorial || !this.tutorialSeen) {
      this.tutorialStepIndex = 0;
      this.activeIntroExhibit = null;
    } else {
      this.tutorialStepIndex = null;
      this.openExhibit('rotation', false);
      return;
    }

    this.render();
  }

  private openExhibit(id: ExhibitId, playSound = true): void {
    if (playSound) this.audio.play('toggle');
    this.currentExhibit = id;
    if (!this.seenExhibits.has(id)) {
      this.seenExhibits.add(id);
      this.activeIntroExhibit = id;
    }
    this.render();
  }

  private setCandidateRating(candId: CandidateId, rating: ScoreRating): void {
    if (this.lockedExhibits.has(this.currentExhibit)) return;
    this.ratings[this.currentExhibit][candId] = rating;
    this.audio.play('click', { rate: 0.92 + rating * 0.08 });
    this.render();
  }

  private lockCurrentExhibit(): void {
    const ex = EXHIBITS.find((e) => e.id === this.currentExhibit);
    if (!ex || this.lockedExhibits.has(ex.id)) return;

    const currentRatings = this.ratings[ex.id];
    const allRated = CANDIDATES.every((c) => currentRatings[c.id] > 0);
    if (!allRated) {
      this.audio.play('penalty');
      this.showToast('Rate all 4 candidates before locking this exhibit!', 'bad', 2.8);
      return;
    }

    // Score accuracy for this exhibit (up to +14 credibility per exhibit)
    let exactMatches = 0;
    let closeMatches = 0;
    for (const c of CANDIDATES) {
      const diff = Math.abs(currentRatings[c.id] - ex.truthRatings[c.id]);
      if (diff === 0) exactMatches++;
      else if (diff === 1) closeMatches++;
    }
    const delta = exactMatches * 4 + closeMatches * 1 - (4 - exactMatches - closeMatches) * 3;
    this.credibility = Math.max(0, Math.min(100, this.credibility + delta));
    this.lockedExhibits.add(ex.id);
    this.audio.play('score_up');

    const sign = delta >= 0 ? `+${delta}` : `${delta}`;
    this.showToast(
      `${ex.code} Locked! ${exactMatches}/4 exact evidence matches (${sign} Credibility).`,
      delta >= 6 ? 'good' : 'info',
      3.8
    );

    // Advance to next unlocked exhibit automatically if any remain
    const nextEx = EXHIBITS.find((e) => !this.lockedExhibits.has(e.id));
    if (nextEx) {
      this.currentExhibit = nextEx.id;
      if (!this.seenExhibits.has(nextEx.id)) {
        this.seenExhibits.add(nextEx.id);
        this.activeIntroExhibit = nextEx.id;
      }
    }
    this.render();
  }

  private deliverVerdict(): void {
    if (this.lockedExhibits.size < EXHIBITS.length) return;
    this.activeLeak = null;
    this.audio.play('gavel');

    // Compute final score (0..100) combining exhibit accuracy + credibility
    let totalDiff = 0;
    const maxDiff = EXHIBITS.length * CANDIDATES.length * 2;
    for (const ex of EXHIBITS) {
      for (const c of CANDIDATES) {
        totalDiff += Math.abs(this.ratings[ex.id][c.id] - ex.truthRatings[c.id]);
      }
    }
    const accuracyPct = Math.round(((maxDiff - totalDiff) / maxDiff) * 100);
    // Blend 65% evidence accuracy + 35% tribunal credibility (from handling data leaks)
    this.finalScore = Math.max(0, Math.min(100, Math.round(accuracyPct * 0.65 + this.credibility * 0.35)));
    this.passedCase = this.finalScore >= TARGET_THRESHOLD;

    if (this.finalScore > this.bestScore) {
      this.bestScore = this.finalScore;
      this.persistProgress();
    }

    if (this.passedCase) {
      this.backdrop.spawnBurst('#34d399');
    }

    this.screen = 'gameover';
    this.render();
  }

  private redrawActiveCanvas(): void {
    if (this.screen !== 'playing') return;
    if (this.currentExhibit === 'rotation') {
      const canvas = document.getElementById('rotation-canvas') as HTMLCanvasElement | null;
      if (canvas) drawRotationCurve(canvas, this.controls);
    } else if (this.currentExhibit === 'cmb') {
      const canvas = document.getElementById('cmb-canvas') as HTMLCanvasElement | null;
      if (canvas) drawCmbSpectrum(canvas, this.controls);
    }
  }

  private render(): void {
    this.leakDomTimerEl = null;
    this.leakDomFillEl = null;

    if (this.screen === 'title') {
      this.renderTitleScreen();
      return;
    }

    if (this.screen === 'gameover') {
      this.renderVerdictScreen();
      return;
    }

    this.renderPlayingScreen();
    requestAnimationFrame(() => this.redrawActiveCanvas());
  }

  private renderTitleScreen(): void {
    const bestBadge =
      this.bestScore > 0 ? `<div class="stat-pill good">Best Tribunal Score: ${this.bestScore}%</div>` : '';

    this.root.innerHTML = `
      <div class="title-screen">
        <div class="title-badge">Astrophysics Courtroom Simulation</div>
        <h1 class="title-heading">DARK MATTER TRIBUNAL</h1>
        <p class="title-sub">
          Preside as Astrophysics Judge! Cross-examine galaxy rotation curves, early-universe CMB peaks,
          and the colliding <strong>Bullet Cluster</strong> to decide which theory best explains missing galactic gravity.
        </p>
        <div class="title-candidates">
          ${CANDIDATES.map(
            (c) => `
            <div class="title-cand-card">
              <img src="${c.spritePath}" alt="${c.name}" />
              <div class="title-cand-name">${c.name}</div>
              <div class="title-cand-tag">${c.tagline}</div>
            </div>
          `
          ).join('')}
        </div>
        ${bestBadge}
        <div class="title-actions">
          <button id="btn-start-game" class="btn btn-primary">Start Tribunal</button>
          <button id="btn-start-tutorial" class="btn">Interactive Tutorial</button>
        </div>
      </div>
    `;

    document.getElementById('btn-start-game')?.addEventListener('click', () => {
      this.startNewTrial(false);
    });
    document.getElementById('btn-start-tutorial')?.addEventListener('click', () => {
      this.startNewTrial(true);
    });
  }

  private renderPlayingScreen(): void {
    const ex = EXHIBITS.find((e) => e.id === this.currentExhibit) ?? EXHIBITS[0];
    const exRatings = this.ratings[ex.id];
    const isLocked = this.lockedExhibits.has(ex.id);
    const allCurrentRated = CANDIDATES.every((c) => exRatings[c.id] > 0);
    const allExhibitsLocked = this.lockedExhibits.size === EXHIBITS.length;
    const credClass = this.credibility >= TARGET_THRESHOLD ? 'good' : this.credibility < 45 ? 'warn' : '';

    const glossaryOpen = this.activeGlossaryKey !== null;

    this.root.innerHTML = `
      <div class="hud-shell" style="${glossaryOpen ? 'display:none;' : ''}">
        <header class="top-bar">
          <div class="top-brand">
            <span class="top-title">DARK MATTER TRIBUNAL</span>
          </div>
          <nav class="exhibit-tabs" aria-label="Evidence Exhibits">
            ${EXHIBITS.map((item) => {
              const done = this.lockedExhibits.has(item.id);
              const active = item.id === this.currentExhibit;
              return `
                <button class="exhibit-tab ${active ? 'active' : ''} ${done ? 'done' : ''}" data-exhibit="${item.id}">
                  ${done ? '✓ ' : ''}${item.code}
                </button>
              `;
            }).join('')}
          </nav>
          <div class="top-stats">
            <span class="stat-pill ${credClass}">Credibility: ${this.credibility} / ${TARGET_THRESHOLD}+</span>
            <button id="btn-help" class="btn btn-sm" title="Tutorial">? Guide</button>
            <button id="btn-mute" class="btn btn-sm" title="Toggle Audio">${this.audio.isMuted() ? 'Audio: Off' : 'Audio: On'}</button>
          </div>
        </header>

        ${this.renderWizardBannerMarkup()}

        <main class="desk-grid">
          <section class="desk-panel">
            <div class="panel-header">
              <div class="panel-title-wrap">
                <span class="panel-kicker">${ex.code} · ${ex.instrument}</span>
                <h2 class="panel-title">${ex.title}</h2>
              </div>
              <button id="btn-exhibit-info" class="btn btn-sm">Explain Exhibit</button>
            </div>
            <div class="panel-body">
              ${this.renderExhibitBody(ex.id)}
              <div class="glossary-strip">
                <span style="font-size:12px;color:#94a3b8;font-weight:700;">Tap to define:</span>
                ${ex.glossaryKeys
                  .map((k) => {
                    const g = GLOSSARY[k];
                    return g ? `<button class="glossary-chip" data-glossary="${k}">${g.term}</button>` : '';
                  })
                  .join('')}
              </div>
            </div>
          </section>

          <section class="desk-panel">
            <div class="panel-header">
              <div class="panel-title-wrap">
                <span class="panel-kicker">Judge's Evidence Desk</span>
                <h2 class="panel-title">Score the 4 Candidates</h2>
              </div>
              <span class="stat-pill">${this.lockedExhibits.size}/3 Exhibits Locked</span>
            </div>
            <div class="panel-body">
              <div class="cand-list">
                ${CANDIDATES.map((cand) => {
                  const val = exRatings[cand.id];
                  return `
                    <div class="cand-row ${val > 0 ? 'scored' : ''}">
                      <div class="cand-top">
                        <img class="cand-icon" src="${cand.spritePath}" alt="${cand.name}" />
                        <div class="cand-meta">
                          <div class="cand-name">${cand.name}</div>
                          <div class="cand-desc">${cand.tagline}</div>
                        </div>
                      </div>
                      <div class="cand-clue"><strong>${ex.code}:</strong> ${ex.candidateClues[cand.id]}</div>
                      <div class="rating-group">
                        <button class="rate-btn ${val === 1 ? 'selected-1' : ''}" data-cand="${cand.id}" data-rate="1" ${isLocked ? 'disabled' : ''}>1 · Weak</button>
                        <button class="rate-btn ${val === 2 ? 'selected-2' : ''}" data-cand="${cand.id}" data-rate="2" ${isLocked ? 'disabled' : ''}>2 · Partial</button>
                        <button class="rate-btn ${val === 3 ? 'selected-3' : ''}" data-cand="${cand.id}" data-rate="3" ${isLocked ? 'disabled' : ''}>3 · Strong</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
            <div class="desk-footer">
              ${
                allExhibitsLocked
                  ? `<button id="btn-deliver-verdict" class="btn btn-gold" style="width:100%;">Deliver Final Verdict</button>`
                  : isLocked
                  ? `<span style="font-size:14px;color:#34d399;font-weight:700;">✓ ${ex.code} Locked! Switch tabs to finish remaining exhibits.</span>`
                  : `<button id="btn-lock-exhibit" class="btn btn-primary" style="width:100%;" ${allCurrentRated ? '' : 'disabled'}>
                      ${allCurrentRated ? `Confirm & Lock ${ex.code} Scores` : 'Rate all 4 candidates to lock exhibit'}
                    </button>`
              }
            </div>
          </section>
        </main>
      </div>
      ${glossaryOpen ? '' : this.renderActiveLeakMarkup()}
      ${this.renderModalMarkup()}
    `;

    this.bindPlayingEvents();
  }

  private renderWizardBannerMarkup(): string {
    if (this.tutorialStepIndex !== null) {
      const step = TUTORIAL_STEPS[this.tutorialStepIndex];
      const isLast = this.tutorialStepIndex === TUTORIAL_STEPS.length - 1;
      return `
        <section class="wizard-banner" aria-label="Interactive Tutorial">
          <div class="wizard-copy">
            <span class="wizard-kicker">Interactive Tutorial · Step ${step.stepNumber} of ${TUTORIAL_STEPS.length}</span>
            <div class="wizard-title">${step.title}</div>
            <div class="wizard-body">${step.body} <strong>${step.tip}</strong></div>
          </div>
          <div class="wizard-actions">
            <button id="btn-tut-skip" class="btn btn-sm">Skip</button>
            ${this.tutorialStepIndex > 0 ? `<button id="btn-tut-prev" class="btn btn-sm">Back</button>` : ''}
            <button id="btn-tut-next" class="btn btn-gold btn-sm">${isLast ? 'Start Trial' : 'Next'}</button>
          </div>
        </section>
      `;
    }

    if (this.activeIntroExhibit !== null) {
      const ex = EXHIBITS.find((e) => e.id === this.activeIntroExhibit);
      if (!ex) return '';
      return `
        <section class="wizard-banner" aria-label="Exhibit Explanation">
          <div class="wizard-copy">
            <span class="wizard-kicker">${ex.code} Auto-Briefing · ${ex.instrument}</span>
            <div class="wizard-title">${ex.introTitle}</div>
            <div class="wizard-body">${ex.introBody} <strong>Tip:</strong> ${ex.introKeyClue}</div>
          </div>
          <div class="wizard-actions">
            <button id="btn-close-intro" class="btn btn-primary btn-sm">Got It</button>
          </div>
        </section>
      `;
    }

    return '';
  }

  private renderExhibitBody(id: ExhibitId): string {
    if (id === 'rotation') {
      const r = this.controls.radiusKpc;
      const obsV = Math.round(observedVelocity(r));
      const newtV = Math.round(newtonianVisibleVelocity(r));
      const gap = Math.max(0, obsV - newtV);
      const selectedNote =
        this.controls.selectedCurve === 'all'
          ? 'Comparing WIMPs, PBHs, and MOND curves against real telescope data.'
          : `${CANDIDATES.find((c) => c.id === this.controls.selectedCurve)?.name}: predicts ${Math.round(
              candidateRotationVelocity(r, this.controls.selectedCurve)
            )} km/s at ${r} kpc.`;

      return `
        <div class="exhibit-stage">
          <canvas id="rotation-canvas" class="exhibit-canvas"></canvas>
        </div>
        <div class="controls-box">
          <div class="control-row">
            <span class="control-label">Galactic Radius Scanner</span>
            <span class="control-value">${r} kpc · Observed ${obsV} km/s vs Visible ${newtV} km/s</span>
          </div>
          <input id="slider-radius" type="range" min="2" max="29" step="1" value="${r}" />
          <div class="control-row">
            <span class="control-label">Overlay Model Curve:</span>
            <div class="pill-group">
              ${(['all', 'wimps', 'axions', 'pbh', 'mond'] as const)
                .map(
                  (key) => `
                  <button class="pill-btn ${this.controls.selectedCurve === key ? 'active' : ''}" data-curve="${key}">
                    ${key === 'all' ? 'All' : CANDIDATES.find((c) => c.id === key)?.shortName}
                  </button>
                `
                )
                .join('')}
            </div>
          </div>
        </div>
        <div class="readout-box">
          <strong>Missing Gravity Gap at ${r} kpc: +${gap} km/s.</strong> ${selectedNote}
        </div>
      `;
    }

    if (id === 'cmb') {
      const peak = this.controls.multipolePeak;
      const peakNotes: Record<1 | 2 | 3, string> = {
        1: 'Peak 1 measures the overall shape (flatness) of space—both models can roughly match Peak 1.',
        2: 'Peak 2 measures how much ordinary atomic (baryonic) matter bounced back from light pressure.',
        3: 'Peak 3 is the clincher! Only real non-glowing dark matter (WIMPs / Axions) keeps Peak 3 tall. MOND collapses here!',
      };

      return `
        <div class="exhibit-stage">
          <canvas id="cmb-canvas" class="exhibit-canvas"></canvas>
        </div>
        <div class="controls-box">
          <div class="control-row">
            <span class="control-label">Inspect Acoustic Peak:</span>
            <div class="pill-group">
              ${([1, 2, 3] as const)
                .map(
                  (p) => `
                  <button class="pill-btn ${peak === p ? 'active' : ''}" data-peak="${p}">Peak ${p}</button>
                `
                )
                .join('')}
            </div>
          </div>
          <div class="control-row">
            <span class="control-label">Compare Theoretical Fit:</span>
            <div class="pill-group">
              <button class="pill-btn ${this.controls.cmbCompare === 'cdm' ? 'active' : ''}" data-cmb-fit="cdm">Cold Dark Matter (WIMPs/Axions)</button>
              <button class="pill-btn pink ${this.controls.cmbCompare === 'mond' ? 'active' : ''}" data-cmb-fit="mond">MOND (No Dark Matter)</button>
            </div>
          </div>
        </div>
        <div class="readout-box">
          <strong>Peak ${peak} Inspector:</strong> ${peakNotes[peak]}
        </div>
      `;
    }

    // Exhibit C: Bullet Cluster interactive Pink X-Ray vs Blue Lensing map
    const scan = getBulletScanReadout(this.controls.scanXPercent);
    return `
      <div class="exhibit-stage">
        <div class="bullet-wrap">
          <img
            class="bullet-img xray"
            src="assets/exhibits/bullet_cluster_xray.png"
            alt="Bullet Cluster Pink X-Ray Gas"
            style="opacity: ${this.controls.xrayOpacity / 100};"
          />
          <img
            class="bullet-img lensing"
            src="assets/exhibits/bullet_cluster_lensing.png"
            alt="Bullet Cluster Blue Gravitational Lensing"
            style="opacity: ${this.controls.lensingOpacity / 100};"
          />
          <div class="bullet-scanline" style="left: ${this.controls.scanXPercent}%;"></div>
          <div class="bullet-overlay-badges">
            <span class="layer-tag pink">PINK: Hot Normal Gas (${this.controls.xrayOpacity}%)</span>
            <span class="layer-tag blue">BLUE: Gravity Lensing (${this.controls.lensingOpacity}%)</span>
          </div>
        </div>
      </div>
      <div class="controls-box">
        <div class="control-row">
          <span class="control-label">Spectrum Overlay Layers:</span>
          <div class="pill-group">
            <button id="btn-xray-toggle" class="pill-btn pink ${this.controls.xrayOpacity > 0 ? 'active' : ''}">
              ${this.controls.xrayOpacity > 0 ? 'Hide Pink' : 'Show Pink'}
            </button>
            <button id="btn-lens-toggle" class="pill-btn blue ${this.controls.lensingOpacity > 0 ? 'active' : ''}">
              ${this.controls.lensingOpacity > 0 ? 'Hide Blue' : 'Show Blue'}
            </button>
          </div>
        </div>
        <div class="control-row">
          <span class="control-label">Cross-Section Mass Scanner</span>
          <span class="control-value">Pink Gas ${scan.pinkGasPct}% · Blue Gravity ${scan.blueGravityPct}%</span>
        </div>
        <input id="slider-bullet-scan" class="gold-slider" type="range" min="10" max="90" step="1" value="${this.controls.scanXPercent}" />
      </div>
      <div class="readout-box">
        <strong>${scan.zoneLabel}:</strong> ${scan.insight}
      </div>
    `;
  }

  private renderActiveLeakMarkup(): string {
    if (!this.activeLeak) return '';
    const { event, remainingSec } = this.activeLeak;
    const pct = Math.max(0, (remainingSec / event.durationSec) * 100);
    return `
      <aside class="leak-overlay" role="alertdialog" aria-label="Sudden Data Leak Alert">
        <div class="leak-top">
          <span class="leak-badge">⚠ Sudden Data Leak · ${event.source}</span>
          <span id="leak-timer-text" class="leak-timer">${remainingSec.toFixed(1)}s</span>
        </div>
        <div class="leak-bar-track">
          <div id="leak-bar-fill" class="leak-bar-fill" style="width:${pct}%;"></div>
        </div>
        <div class="leak-title">${event.title}</div>
        <div class="leak-body">${event.claim}</div>
        <div class="leak-actions">
          <button id="btn-leak-debunk" class="btn btn-pink">Debunk (Bad Claim)</button>
          <button id="btn-leak-reclassify" class="btn btn-primary">Re-classify (Sensor Noise)</button>
        </div>
      </aside>
    `;
  }

  private renderModalMarkup(): string {
    if (this.activeGlossaryKey !== null) {
      const g = GLOSSARY[this.activeGlossaryKey];
      if (!g) return '';
      return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <span class="modal-kicker">Plain-Language Science Glossary</span>
            <h2 class="modal-title">${g.term}</h2>
            <p class="modal-text">${g.plainDefinition}</p>
            <div class="modal-callout"><strong>Everyday Analogy:</strong> ${g.everydayAnalogy}</div>
            <div class="modal-actions" style="justify-content:flex-end;">
              <button id="btn-close-glossary" class="btn btn-primary">Got It</button>
            </div>
          </div>
        </div>
      `;
    }

    return '';
  }

  private renderVerdictScreen(): void {
    const totals = CANDIDATES.map((c) => {
      const playerSum = EXHIBITS.reduce((acc, ex) => acc + this.ratings[ex.id][c.id], 0);
      const truthSum = EXHIBITS.reduce((acc, ex) => acc + ex.truthRatings[c.id], 0);
      return { cand: c, playerSum, truthSum };
    }).sort((a, b) => b.truthSum - a.truthSum);

    const passed = Boolean(this.passedCase);

    this.root.innerHTML = `
      <div class="modal-backdrop" style="background: rgba(4, 7, 18, 0.58);">
        <div class="modal-card" style="width: min(740px, 100%);">
          <span class="modal-kicker">Final Astrophysics Tribunal Verdict</span>
          <h2 class="modal-title">${passed ? 'Case Passed — Evidence Upheld!' : 'Case Needs Review — Below Threshold'}</h2>

          <div class="verdict-score-banner">
            <div>
              <div style="font-size:13px;color:#94a3b8;">Final Tribunal Score (Target: ${TARGET_THRESHOLD}%)</div>
              <div class="verdict-score-big">${this.finalScore}%</div>
            </div>
            <div style="text-align:right;">
              <div class="${passed ? 'verdict-status-pass' : 'verdict-status-fail'}">
                ${passed ? '✓ TRIBUNAL CERTIFIED' : '✕ RETRIAL RECOMMENDED'}
              </div>
              <div style="font-size:13px;color:#cbd5e1;">
                Leaks Handled: ${this.leaksResolved} · Missed: ${this.leaksMissed}
              </div>
            </div>
          </div>

          <div class="modal-callout">
            <strong>Why Particle Dark Matter Won:</strong> While MOND matches single galaxy rotation curves nicely,
            it struggles with the <strong>3rd CMB Acoustic Peak</strong> and breaks down in the <strong>Bullet Cluster</strong>,
            where blue gravitational lensing sailed cleanly past the pink hot normal gas. Real collisionless particles
            (like <strong>WIMPs</strong> and <strong>Ultralight Axions</strong>) explain all three exhibits together!
          </div>

          <div class="verdict-grid">
            ${totals
              .map(
                (t) => `
              <div class="verdict-card ${t.truthSum >= 9 ? 'winner' : ''}">
                <img src="${t.cand.spritePath}" alt="${t.cand.name}" />
                <div>
                  <div class="cand-name">${t.cand.name}</div>
                  <div style="font-size:13px;color:#cbd5e1;">
                    Your Score: <strong>${t.playerSum}/9</strong> · Evidence Consensus: <strong>${t.truthSum}/9</strong>
                  </div>
                  <div style="font-size:12px;color:#94a3b8;margin-top:2px;">${t.cand.realWorldNote}</div>
                </div>
              </div>
            `
              )
              .join('')}
          </div>

          <div class="modal-actions">
            <button id="btn-back-title" class="btn">Main Title</button>
            <button id="btn-play-again" class="btn btn-gold">Preside Over New Trial</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-back-title')?.addEventListener('click', () => {
      this.audio.play('click');
      this.screen = 'title';
      this.render();
    });
    document.getElementById('btn-play-again')?.addEventListener('click', () => {
      this.startNewTrial(false);
    });
  }

  private bindPlayingEvents(): void {
    // Exhibit tabs
    this.root.querySelectorAll<HTMLButtonElement>('[data-exhibit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.exhibit as ExhibitId;
        if (id) this.openExhibit(id);
      });
    });

    // Top controls
    document.getElementById('btn-help')?.addEventListener('click', () => {
      this.audio.play('click');
      this.tutorialStepIndex = 0;
      this.render();
    });
    document.getElementById('btn-mute')?.addEventListener('click', () => {
      this.audio.toggleMute();
      this.render();
    });
    document.getElementById('btn-exhibit-info')?.addEventListener('click', () => {
      this.audio.play('click');
      this.activeIntroExhibit = this.currentExhibit;
      this.render();
    });

    // Glossary chips
    this.root.querySelectorAll<HTMLButtonElement>('[data-glossary]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.play('click');
        this.activeGlossaryKey = btn.dataset.glossary ?? null;
        this.render();
      });
    });

    // Candidate rating buttons
    this.root.querySelectorAll<HTMLButtonElement>('[data-cand]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cand = btn.dataset.cand as CandidateId;
        const rate = Number(btn.dataset.rate) as ScoreRating;
        if (cand && rate) this.setCandidateRating(cand, rate);
      });
    });

    // Exhibit A controls
    const radiusSlider = document.getElementById('slider-radius') as HTMLInputElement | null;
    radiusSlider?.addEventListener('input', () => {
      this.controls.radiusKpc = Number(radiusSlider.value);
      this.audio.play('scan', { volume: 0.22 });
      this.render();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-curve]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.controls.selectedCurve = (btn.dataset.curve as CandidateId | 'all') || 'all';
        this.audio.play('toggle');
        this.render();
      });
    });

    // Exhibit B controls
    this.root.querySelectorAll<HTMLButtonElement>('[data-peak]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.controls.multipolePeak = Number(btn.dataset.peak) as 1 | 2 | 3;
        this.audio.play('scan', { volume: 0.35 });
        this.render();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-cmb-fit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.controls.cmbCompare = btn.dataset.cmbFit === 'cdm' ? 'cdm' : 'mond';
        this.audio.play('toggle');
        this.render();
      });
    });

    // Exhibit C controls
    document.getElementById('btn-xray-toggle')?.addEventListener('click', () => {
      this.controls.xrayOpacity = this.controls.xrayOpacity > 0 ? 0 : 88;
      this.audio.play('toggle');
      this.render();
    });
    document.getElementById('btn-lens-toggle')?.addEventListener('click', () => {
      this.controls.lensingOpacity = this.controls.lensingOpacity > 0 ? 0 : 92;
      this.audio.play('toggle');
      this.render();
    });
    const bulletSlider = document.getElementById('slider-bullet-scan') as HTMLInputElement | null;
    bulletSlider?.addEventListener('input', () => {
      this.controls.scanXPercent = Number(bulletSlider.value);
      this.audio.play('scan', { volume: 0.22 });
      this.render();
    });

    // Lock / Verdict buttons
    document.getElementById('btn-lock-exhibit')?.addEventListener('click', () => {
      this.lockCurrentExhibit();
    });
    document.getElementById('btn-deliver-verdict')?.addEventListener('click', () => {
      this.deliverVerdict();
    });

    // Data Leak controls
    this.leakDomTimerEl = document.getElementById('leak-timer-text');
    this.leakDomFillEl = document.getElementById('leak-bar-fill');
    document.getElementById('btn-leak-debunk')?.addEventListener('click', () => {
      this.handleLeakAction('debunk');
    });
    document.getElementById('btn-leak-reclassify')?.addEventListener('click', () => {
      this.handleLeakAction('reclassify');
    });

    // Modal controls
    document.getElementById('btn-tut-skip')?.addEventListener('click', () => {
      this.audio.play('click');
      this.tutorialStepIndex = null;
      this.tutorialSeen = true;
      this.persistProgress();
      if (!this.seenExhibits.has(this.currentExhibit)) {
        this.seenExhibits.add(this.currentExhibit);
        this.activeIntroExhibit = this.currentExhibit;
      }
      this.render();
    });
    document.getElementById('btn-tut-prev')?.addEventListener('click', () => {
      this.audio.play('click');
      if (this.tutorialStepIndex !== null && this.tutorialStepIndex > 0) {
        this.tutorialStepIndex--;
        this.render();
      }
    });
    document.getElementById('btn-tut-next')?.addEventListener('click', () => {
      this.audio.play('click');
      if (this.tutorialStepIndex === null) return;
      if (this.tutorialStepIndex < TUTORIAL_STEPS.length - 1) {
        this.tutorialStepIndex++;
        this.render();
      } else {
        this.tutorialStepIndex = null;
        this.tutorialSeen = true;
        this.persistProgress();
        if (!this.seenExhibits.has(this.currentExhibit)) {
          this.seenExhibits.add(this.currentExhibit);
          this.activeIntroExhibit = this.currentExhibit;
        }
        this.render();
      }
    });
    document.getElementById('btn-close-intro')?.addEventListener('click', () => {
      this.audio.play('click');
      this.activeIntroExhibit = null;
      this.render();
    });
    document.getElementById('btn-close-glossary')?.addEventListener('click', () => {
      this.audio.play('click');
      this.activeGlossaryKey = null;
      this.render();
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new DarkMatterTribunalGame();
});
