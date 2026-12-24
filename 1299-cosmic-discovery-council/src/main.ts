import {
  deleteState,
  loadState,
  registerAutoSave,
  saveState,
} from '@pillowfort/web-kit/platform';
import { CouncilAudio } from './audio';
import { ObservatoryBoardCanvas } from './boardCanvas';
import {
  CONCEPT_BRIEFINGS,
  FACILITIES,
  GLOSSARY,
  MYSTERIES,
  POLICIES,
  TUTORIAL_STEPS,
  getFacilityById,
  getMysteryById,
} from './data';
import {
  TIER_LABELS,
  createInitialState,
  executeGrantCycle,
  getRemainingBudget,
  getSolvedCount,
  getSynergyBonusFor,
  hydrateState,
} from './simulation';
import type {
  ConceptBriefing,
  CycleSummary,
  FacilityId,
  GameStateData,
  LifetimeRecord,
  MysteryId,
  PolicyId,
} from './types';

const SAVE_KEY = 'cosmic_council_run_v1';
const RECORD_KEY = 'cosmic_council_records_v1';

class CosmicDiscoveryApp {
  private state: GameStateData = createInitialState();
  private records: LifetimeRecord = { bestScore: 0, victories: 0, fastestCycles: null };
  private audio = new CouncilAudio();
  private board: ObservatoryBoardCanvas;
  private paused = false;
  private lastTs = 0;
  private pendingBriefings: ConceptBriefing[] = [];
  private modalOpen = false;
  private hasSavedRun = false;

  // DOM Elements
  private elTopHud = document.getElementById('top-hud')!;
  private elBottomDeck = document.getElementById('bottom-deck')!;
  private elBoardHint = document.getElementById('board-hint-chip')!;
  private elTitleOverlay = document.getElementById('title-overlay')!;
  private elBtnStart = document.getElementById('btn-start-game')!;
  private elBtnContinue = document.getElementById('btn-continue-game')!;
  private elHudYear = document.getElementById('hud-year')!;
  private elHudCycle = document.getElementById('hud-cycle')!;
  private elHudBudget = document.getElementById('hud-budget')!;
  private elHudTrust = document.getElementById('hud-trust')!;
  private elHudTrustBar = document.getElementById('hud-trust-bar')!;
  private elHudSolved = document.getElementById('hud-solved')!;
  private elBtnGlossary = document.getElementById('btn-glossary')!;
  private elBtnMute = document.getElementById('btn-mute')!;
  private elFacilitiesGrid = document.getElementById('facilities-grid')!;
  private elDirectivesContainer = document.getElementById('directives-container')!;
  private elBtnAdvance = document.getElementById('btn-advance-cycle')!;
  private elTutorialCard = document.getElementById('tutorial-card')!;
  private elTutorialStepTag = document.getElementById('tutorial-step-tag')!;
  private elTutorialTitle = document.getElementById('tutorial-title')!;
  private elTutorialText = document.getElementById('tutorial-text')!;
  private elBtnTutorialNext = document.getElementById('btn-tutorial-next')!;
  private elBtnTutorialSkip = document.getElementById('btn-tutorial-skip')!;
  private elModalBackdrop = document.getElementById('modal-backdrop')!;
  private elModalCard = document.getElementById('modal-card')!;
  private elModalKicker = document.getElementById('modal-kicker')!;
  private elModalTitle = document.getElementById('modal-title')!;
  private elModalBody = document.getElementById('modal-body')!;
  private elModalFooter = document.getElementById('modal-footer')!;
  private elBtnModalClose = document.getElementById('btn-modal-close')!;

  constructor() {
    const canvas = document.getElementById('board-canvas') as HTMLCanvasElement;
    this.board = new ObservatoryBoardCanvas(
      canvas,
      (mysteryId) => this.handleMysteryNodeClick(mysteryId),
      () => this.computeSafeBoardBounds()
    );

    this.bindUIEvents();
    this.registerWindowHandle();
    void this.initAsync();
    this.startLoop();
  }

  private async initAsync(): Promise<void> {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness errors in restricted environments
    }

    const [savedRun, savedRec] = await Promise.all([
      loadState<GameStateData | null>(SAVE_KEY, null),
      loadState<LifetimeRecord>(RECORD_KEY, { bestScore: 0, victories: 0, fastestCycles: null }),
    ]);

    if (savedRec && typeof savedRec === 'object') {
      this.records = {
        bestScore: Number.isFinite(savedRec.bestScore) ? savedRec.bestScore : 0,
        victories: Number.isFinite(savedRec.victories) ? savedRec.victories : 0,
        fastestCycles: typeof savedRec.fastestCycles === 'number' ? savedRec.fastestCycles : null,
      };
    }

    if (savedRun && typeof savedRun === 'object' && savedRun.cycle >= 1 && savedRun.cycle <= 10) {
      this.hasSavedRun = true;
      this.state = hydrateState(savedRun);
      this.elBtnContinue.classList.remove('hidden');
    }

    registerAutoSave(
      () => ({
        [SAVE_KEY]: this.state.screen === 'playing' ? this.state : null,
        [RECORD_KEY]: this.records,
      }),
      { intervalMs: 10000 }
    );

    this.updateMuteButton();
    this.renderAllUI();
  }

  private computeSafeBoardBounds(): { top: number; bottom: number } {
    const h = window.innerHeight;
    if (this.state.screen === 'title') {
      return { top: 40, bottom: h - 40 };
    }
    const spacer = document.getElementById('board-spacer');
    if (spacer) {
      const r = spacer.getBoundingClientRect();
      if (r.height > 40) {
        return { top: r.top + 8, bottom: r.bottom - 8 };
      }
    }
    const topRect = this.elTopHud.getBoundingClientRect();
    const botRect = this.elBottomDeck.getBoundingClientRect();
    const top = Math.max(60, (topRect.height > 0 ? topRect.bottom : 64) + 12);
    const bottom = Math.min(h - 140, (botRect.height > 0 ? botRect.top : h - 220) - 10);
    return { top, bottom: Math.max(top + 80, bottom) };
  }

  private bindUIEvents(): void {
    window.addEventListener('resize', () => {
      this.board.resize();
    });

    this.elBtnStart.addEventListener('click', () => {
      void this.startNewRun();
    });

    this.elBtnContinue.addEventListener('click', () => {
      void this.continueSavedRun();
    });

    this.elBtnGlossary.addEventListener('click', () => {
      this.audio.play('click');
      this.openGlossaryModal();
    });

    this.elBtnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteButton();
    });

    this.elBtnAdvance.addEventListener('click', () => {
      this.handleAdvanceCycle();
    });

    this.elBtnTutorialNext.addEventListener('click', () => {
      this.audio.play('click');
      if (this.state.tutorialStep + 1 < TUTORIAL_STEPS.length) {
        this.state.tutorialStep += 1;
      } else {
        this.state.tutorialActive = false;
      }
      this.renderTutorial();
      this.syncHandle();
    });

    this.elBtnTutorialSkip.addEventListener('click', () => {
      this.audio.play('click');
      this.state.tutorialActive = false;
      this.renderTutorial();
      this.syncHandle();
    });

    this.elBtnModalClose.addEventListener('click', () => {
      this.audio.play('click');
      this.closeModal();
    });

    this.elModalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.elModalBackdrop) {
        this.audio.play('click');
        this.closeModal();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.modalOpen) {
        this.closeModal();
      }
    });
  }

  private startNewRun(): void {
    void this.audio.unlockAndStart().then(() => this.audio.play('allocate'));
    this.state = createInitialState();
    this.state.screen = 'playing';
    this.state.tutorialActive = true;
    this.state.tutorialStep = 0;
    this.hasSavedRun = false;
    void deleteState(SAVE_KEY);
    this.showGameplayChrome();
    this.renderAllUI();
    this.syncHandle();
  }

  private continueSavedRun(): void {
    void this.audio.unlockAndStart().then(() => this.audio.play('click'));
    this.state.screen = 'playing';
    this.showGameplayChrome();
    this.renderAllUI();
    this.syncHandle();
  }

  private showGameplayChrome(): void {
    this.elTitleOverlay.classList.add('hidden');
    this.elTopHud.classList.remove('hidden');
    this.elBottomDeck.classList.remove('hidden');
    this.elBoardHint.classList.remove('hidden');
  }

  private updateMuteButton(): void {
    const muted = this.audio.isMuted();
    this.elBtnMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
  }

  private adjustFacilityTier(facilityId: FacilityId, delta: number): void {
    const f = getFacilityById(facilityId);
    const curTier = this.state.allocations[facilityId];
    const nextTier = Math.max(0, Math.min(3, curTier + delta));
    if (nextTier === curTier) return;

    const costDiff = f.tierCosts[nextTier] - f.tierCosts[curTier];
    if (costDiff > getRemainingBudget(this.state)) return;

    this.state.allocations[facilityId] = nextTier;
    this.audio.play(delta > 0 ? 'allocate' : 'deallocate');
    navigator.vibrate?.(10);
    this.renderAllUI();
    this.syncHandle();
  }

  private togglePolicy(policyId: PolicyId): void {
    const next: PolicyId = this.state.selectedPolicy === policyId ? 'none' : policyId;
    const prevCost = POLICIES.find((p) => p.id === this.state.selectedPolicy)?.cost ?? 0;
    const nextCost = POLICIES.find((p) => p.id === next)?.cost ?? 0;
    if (nextCost - prevCost > getRemainingBudget(this.state)) return;

    this.state.selectedPolicy = next;
    this.audio.play(next === 'none' ? 'deallocate' : 'allocate');
    this.renderAllUI();
    this.syncHandle();
  }

  private handleAdvanceCycle(): void {
    if (this.state.screen !== 'playing') return;
    if (this.state.tutorialActive) {
      this.state.tutorialActive = false;
      this.renderTutorial();
    }

    this.audio.play('cycle');
    this.board.triggerCyclePulse();

    const summary = executeGrantCycle(this.state);

    // Trigger visual celebrations & audio for breakthroughs / synergies / shortfalls
    if (summary.newlySolved.length > 0) {
      this.audio.play('breakthrough');
      for (const mId of summary.newlySolved) {
        const m = getMysteryById(mId);
        this.board.triggerCelebration(mId, m.color);
      }
      navigator.vibrate?.([20, 40, 30]);
    } else if (summary.newSynergies.length > 0) {
      this.audio.play('synergy');
    } else if (summary.hadShortfall) {
      this.audio.play('shortfall');
    }

    // Queue automatic in-game educational briefings (once per concept)
    this.enqueueBriefingIfNew('first_breakthrough', summary.newlySolved.length > 0);
    this.enqueueBriefingIfNew('first_synergy', summary.newSynergies.length > 0);
    this.enqueueBriefingIfNew('first_shortfall', summary.hadShortfall);
    this.enqueueBriefingIfNew('council_workflow', this.state.cycle === 2 && this.state.screen === 'playing');

    // Persist progress / records
    const postScreen = this.state.screen as string;
    if (postScreen === 'victory' || postScreen === 'gameover') {
      if (this.state.score > this.records.bestScore) {
        this.records.bestScore = this.state.score;
      }
      if (postScreen === 'victory') {
        this.records.victories += 1;
        if (this.records.fastestCycles === null || summary.cycleCompleted < this.records.fastestCycles) {
          this.records.fastestCycles = summary.cycleCompleted;
        }
        this.audio.play('victory');
      } else {
        this.audio.play('gameover');
      }
      void saveState(RECORD_KEY, this.records);
      void deleteState(SAVE_KEY);
    } else {
      void saveState(SAVE_KEY, this.state);
    }

    this.renderAllUI();
    this.syncHandle();
    this.openCycleSummaryModal(summary);
  }

  private enqueueBriefingIfNew(id: string, condition: boolean): void {
    if (!condition) return;
    if (this.state.seenBriefings.includes(id)) return;
    const b = CONCEPT_BRIEFINGS[id];
    if (!b) return;
    this.state.seenBriefings.push(id);
    this.pendingBriefings.push(b);
  }

  private renderAllUI(): void {
    // Top HUD
    const currentYear = this.state.startYear + (this.state.cycle - 1) * 5;
    const remBudget = getRemainingBudget(this.state);
    const solved = getSolvedCount(this.state);

    this.elHudYear.textContent = `${currentYear}`;
    this.elHudCycle.textContent = `(${this.state.cycle}/${this.state.maxCycles})`;
    this.elHudBudget.textContent = `$${remBudget}B / $${this.state.budgetTotal}B`;
    this.elHudTrust.textContent = `${this.state.publicTrust}%`;
    this.elHudTrust.className = `stat-value ${
      this.state.publicTrust >= 60 ? 'emerald' : this.state.publicTrust >= 35 ? 'gold' : 'danger'
    }`;
    this.elHudTrustBar.style.width = `${this.state.publicTrust}%`;
    this.elHudTrustBar.style.background =
      this.state.publicTrust >= 60
        ? 'linear-gradient(90deg, #34d399, #38bdf8)'
        : this.state.publicTrust >= 35
          ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
          : 'linear-gradient(90deg, #ef4444, #f87171)';
    this.elHudSolved.textContent = `${solved}/5`;

    this.renderFacilities();
    this.renderPolicies();
    this.renderTutorial();
  }

  private renderFacilities(): void {
    const rem = getRemainingBudget(this.state);
    const auditBonus = this.state.selectedPolicy === 'peer_audit' ? 10 : 0;
    this.elFacilitiesGrid.innerHTML = '';

    for (const f of FACILITIES) {
      const tier = this.state.allocations[f.id];
      const cost = f.tierCosts[tier];
      const nextCostDiff = tier < 3 ? f.tierCosts[tier + 1] - cost : 999;
      const canInc = tier < 3 && nextCostDiff <= rem;
      const canDec = tier > 0;
      const effRisk = Math.max(4, f.baseRiskPct - auditBonus + (tier === 3 ? 4 : 0));
      const riskClass = effRisk <= 15 ? 'low' : effRisk >= 24 ? 'high' : '';
      const idleWarning = this.state.unfundedStreak[f.id] >= 1 && tier === 0;

      const card = document.createElement('div');
      card.className = `facility-card ${tier > 0 ? 'funded' : ''} ${idleWarning ? 'shortfall-risk' : ''}`;

      const targetsHtml = f.targets
        .map((t) => {
          const m = getMysteryById(t.mystery);
          return `<span class="target-chip" style="border-color:${m.color}66;color:${m.color}">${m.shortName}</span>`;
        })
        .join('');

      card.innerHTML = `
        <div class="facility-head">
          <img class="facility-thumb" src="${f.spritePath}" alt="${f.shortName}" />
          <div class="facility-meta">
            <div class="facility-name">${f.shortName}</div>
            <div class="facility-risk">
              <span class="risk-badge ${riskClass}">Risk ${effRisk}%</span>
              ${idleWarning ? '<span style="color:#fca5a5;font-weight:700">Idle Risk!</span>' : ''}
            </div>
          </div>
          <button class="info-mini-btn" type="button" data-info="${f.id}" title="Peer-Review Report & Details">?</button>
        </div>
        <div class="facility-targets">${targetsHtml}</div>
        <div class="facility-controls">
          <div class="stepper">
            <button class="step-btn" type="button" data-dec="${f.id}" ${canDec ? '' : 'disabled'} aria-label="Decrease ${f.shortName} funding">&minus;</button>
            <div class="tier-readout">
              <span class="tier-label">${TIER_LABELS[tier]}</span>
              <span class="tier-cost">$${cost}B</span>
            </div>
            <button class="step-btn" type="button" data-inc="${f.id}" ${canInc ? '' : 'disabled'} aria-label="Increase ${f.shortName} funding">+</button>
          </div>
        </div>
      `;

      card.querySelector(`[data-dec="${f.id}"]`)?.addEventListener('click', () => this.adjustFacilityTier(f.id, -1));
      card.querySelector(`[data-inc="${f.id}"]`)?.addEventListener('click', () => this.adjustFacilityTier(f.id, 1));
      card.querySelector(`[data-info="${f.id}"]`)?.addEventListener('click', () => {
        this.audio.play('click');
        this.openFacilityModal(f.id);
      });

      this.elFacilitiesGrid.appendChild(card);
    }
  }

  private renderPolicies(): void {
    const rem = getRemainingBudget(this.state);
    const activePolicyCost = POLICIES.find((p) => p.id === this.state.selectedPolicy)?.cost ?? 0;

    this.elDirectivesContainer.innerHTML = '<span class="directive-title">Council Policy:</span>';
    for (const p of POLICIES) {
      const active = this.state.selectedPolicy === p.id;
      const affordable = active || p.cost - activePolicyCost <= rem;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `directive-btn ${active ? 'active' : ''}`;
      btn.textContent = p.shortName;
      btn.title = p.summary;
      btn.disabled = !affordable;
      if (!affordable) btn.style.opacity = '0.45';
      btn.addEventListener('click', () => this.togglePolicy(p.id));
      this.elDirectivesContainer.appendChild(btn);
    }
  }

  private renderTutorial(): void {
    if (this.state.screen !== 'playing' || !this.state.tutorialActive) {
      this.elTutorialCard.classList.add('hidden');
      if (this.state.screen === 'playing') {
        this.elBoardHint.classList.remove('hidden');
      }
      return;
    }
    const step = TUTORIAL_STEPS[this.state.tutorialStep];
    if (!step) {
      this.elTutorialCard.classList.add('hidden');
      this.elBoardHint.classList.remove('hidden');
      return;
    }
    this.elBoardHint.classList.add('hidden');
    this.elTutorialCard.classList.remove('hidden');
    this.elTutorialStepTag.textContent = `Interactive Tour • Step ${this.state.tutorialStep + 1} of ${TUTORIAL_STEPS.length}`;
    this.elTutorialTitle.textContent = step.title;
    this.elTutorialText.textContent = step.text;
    this.elBtnTutorialNext.textContent =
      this.state.tutorialStep + 1 === TUTORIAL_STEPS.length ? 'Begin Grant Term!' : 'Next →';
  }

  private handleMysteryNodeClick(mysteryId: MysteryId): void {
    if (this.state.screen !== 'playing' || this.modalOpen) return;
    this.audio.play('click');
    const m = getMysteryById(mysteryId);
    const pct = this.state.progress[mysteryId];
    const { bonusFraction, activeSources } = getSynergyBonusFor(this.state.progress, mysteryId);

    const outgoingHtml = m.synergies
      .map((s) => {
        const target = getMysteryById(s.target);
        return `<div class="report-row synergy"><strong>Boosts ${target.name}:</strong> ${s.reason}</div>`;
      })
      .join('');

    const activeInHtml =
      activeSources.length > 0
        ? `<div class="report-row good"><strong>Active Incoming Synergy (+${Math.round(bonusFraction * 100)}% speed):</strong> ${activeSources
            .map((a) => `${getMysteryById(a.from).shortName} (+${a.pct}%)`)
            .join(', ')}</div>`
        : `<div class="report-row"><strong>Incoming Synergy:</strong> None yet. Push connected mysteries to 50% (Major Clue) to unlock speed bonuses!</div>`;

    const glossaryHtml = this.buildGlossaryButtonsHtml(m.glossaryTerms);

    this.openModal({
      kicker: `Mystery Progress: ${pct}% ${pct >= 100 ? '• SOLVED!' : pct >= 50 ? '• Major Clue Active' : ''}`,
      title: m.name,
      borderClass: pct >= 100 ? 'gold-border' : '',
      bodyHtml: `
        <p><strong>${m.tagline}</strong></p>
        <p>${m.plainExplanation}</p>
        ${activeInHtml}
        <div class="report-list">${outgoingHtml}</div>
        <div class="realworld-box"><strong>Real-World Physics:</strong> ${m.realWorldNote}</div>
        ${glossaryHtml}
      `,
      footerButtons: [{ label: 'Back to Board', primary: true, onClick: () => this.closeModal() }],
    });
  }

  private openFacilityModal(facilityId: FacilityId): void {
    const f = getFacilityById(facilityId);
    const glossaryHtml = this.buildGlossaryButtonsHtml(f.glossaryTerms);
    const targetsList = f.targets
      .map((t) => `${getMysteryById(t.mystery).name} (Base +${t.baseGain}% / cycle)`)
      .join('<br/>');

    this.openModal({
      kicker: 'Peer-Review Facility Dossier',
      title: f.name,
      bodyHtml: `
        <p>${f.plainDescription}</p>
        <div class="report-row"><strong>Target Mysteries:</strong><br/>${targetsList}</div>
        <div class="report-row"><strong>Peer-Review Risk Report:</strong> ${f.baseRiskPct}% delay chance &bull; ${f.breakthroughPct}% breakthrough surge chance.<br/><em>${f.peerReviewNote}</em></div>
        <div class="report-row"><strong>Funding Tiers:</strong> Idle ($0B) &bull; Standard ($${f.tierCosts[1]}B) &bull; Priority ($${f.tierCosts[2]}B) &bull; Mega-Push ($${f.tierCosts[3]}B)</div>
        ${glossaryHtml}
      `,
      footerButtons: [{ label: 'Got It', primary: true, onClick: () => this.closeModal() }],
    });
  }

  private openCycleSummaryModal(summary: CycleSummary): void {
    const rowsHtml = summary.entries
      .map((e) => `<div class="report-row ${e.kind}">${e.text}</div>`)
      .join('');
    const trustSign = summary.trustDelta >= 0 ? `+${summary.trustDelta}%` : `${summary.trustDelta}%`;

    const isEnd = this.state.screen === 'victory' || this.state.screen === 'gameover';
    const nextAction = () => {
      this.closeModal();
      if (this.state.screen === 'victory' || this.state.screen === 'gameover') {
        this.openEndGameModal();
      } else {
        this.flushNextBriefing();
      }
    };

    this.openModal({
      kicker: `Cycle ${summary.cycleCompleted} Complete (${summary.yearStart}–${summary.yearEnd})`,
      title:
        summary.newlySolved.length > 0
          ? 'Breakthrough Achieved!'
          : summary.hadShortfall
            ? 'Progress & Shortfall Report'
            : '5-Year Discovery Report',
      borderClass: summary.newlySolved.length > 0 ? 'gold-border' : summary.hadShortfall ? 'danger-border' : '',
      bodyHtml: `
        <p><strong>Public Trust Change:</strong> ${trustSign} (Now ${this.state.publicTrust}%)</p>
        <div class="report-list">${rowsHtml}</div>
        <div class="realworld-box">${summary.realWorldReflection}</div>
      `,
      footerButtons: [
        {
          label: isEnd ? 'View Final Legacy →' : 'Continue to Next Cycle →',
          primary: true,
          onClick: nextAction,
        },
      ],
    });
  }

  private flushNextBriefing(): void {
    if (this.pendingBriefings.length === 0) return;
    const b = this.pendingBriefings.shift()!;
    this.openModal({
      kicker: b.kicker,
      title: b.title,
      borderClass: 'gold-border',
      bodyHtml: `
        ${b.paragraphs.map((p) => `<p>${p.replace(/\n/g, '<br/>')}</p>`).join('')}
        <div class="realworld-box">${b.realWorldTip}</div>
      `,
      footerButtons: [
        {
          label: 'Understood!',
          primary: true,
          onClick: () => {
            this.closeModal();
            this.flushNextBriefing();
          },
        },
      ],
    });
  }

  private openEndGameModal(): void {
    const won = this.state.screen === 'victory';
    const solved = getSolvedCount(this.state);
    const reason =
      won
        ? `Remarkable leadership, Chair! Your 50-year council cracked all 5 fundamental mysteries of modern physics with ${this.state.publicTrust}% Public Trust remaining!`
        : this.state.publicTrust <= 0
          ? `Public Trust dropped to 0%, and international partners suspended the Council charter after solving ${solved}/5 mysteries.`
          : `The 50-year grant era (2025–2075) concluded with ${solved}/5 cosmic mysteries fully solved. Future generations will build on your clues!`;

    this.openModal({
      kicker: won ? 'Historic Scientific Triumph' : '50-Year Grant Term Concluded',
      title: won ? 'Theory of Everything Unlocked!' : 'Council Charter Complete',
      borderClass: won ? 'gold-border' : 'danger-border',
      bodyHtml: `
        <p>${reason}</p>
        <div class="report-list">
          <div class="report-row good"><strong>Final Council Score:</strong> ${this.state.score} (Best: ${this.records.bestScore})</div>
          <div class="report-row"><strong>Mysteries Solved:</strong> ${solved} / 5 &bull; <strong>Final Public Trust:</strong> ${this.state.publicTrust}%</div>
          <div class="report-row"><strong>Breakthroughs:</strong> ${this.state.breakthroughCount} &bull; <strong>Shortfalls Survived:</strong> ${this.state.shortfallCount}</div>
        </div>
        <div class="realworld-box">Thank you for exploring what science doesn’t know yet! Try balancing low-risk observatories with bold high-synergy colliders on your next 50-year term.</div>
      `,
      footerButtons: [
        {
          label: 'Start New 50-Year Term',
          primary: true,
          onClick: () => {
            this.closeModal();
            void this.startNewRun();
          },
        },
      ],
    });
  }

  private openGlossaryModal(highlightKey?: string): void {
    const items = GLOSSARY.map((g) => {
      const hl = highlightKey && g.key.toLowerCase() === highlightKey.toLowerCase();
      return `
        <div class="glossary-item" style="${hl ? 'border-color:#fbbf24;box-shadow:0 0 12px rgba(251,191,36,0.28);' : ''}">
          <div class="glossary-item-title">${g.term}</div>
          <div class="glossary-item-def">${g.plainDef}<br/><em style="color:#93c5fd">Example: ${g.example}</em></div>
        </div>
      `;
    }).join('');

    this.openModal({
      kicker: 'Plain-Language Guide (K–12 & Parents)',
      title: 'Physics Discovery Glossary',
      bodyHtml: `<div class="glossary-list">${items}</div>`,
      footerButtons: [{ label: 'Close Glossary', primary: true, onClick: () => this.closeModal() }],
    });
  }

  private buildGlossaryButtonsHtml(terms: string[]): string {
    if (terms.length === 0) return '';
    const chips = terms
      .map((t) => `<button type="button" class="glossary-term-btn" data-glossary="${t}">${t}</button>`)
      .join(' ');
    return `<p style="margin-top:10px;font-size:13px;color:#94a3b8">Tap to define: ${chips}</p>`;
  }

  private openModal(opts: {
    kicker: string;
    title: string;
    bodyHtml: string;
    borderClass?: string;
    footerButtons: { label: string; primary?: boolean; onClick: () => void }[];
  }): void {
    this.modalOpen = true;
    this.elModalCard.className = `modal-card ${opts.borderClass ?? ''}`;
    this.elModalKicker.textContent = opts.kicker;
    this.elModalTitle.textContent = opts.title;
    this.elModalBody.innerHTML = opts.bodyHtml;
    this.elModalFooter.innerHTML = '';

    this.elModalBody.querySelectorAll<HTMLButtonElement>('[data-glossary]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.play('click');
        this.openGlossaryModal(btn.dataset.glossary);
      });
    });

    for (const b of opts.footerButtons) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = b.primary ? 'primary-cta gold-cta' : 'icon-btn';
      btn.textContent = b.label;
      btn.addEventListener('click', () => {
        this.audio.play('click');
        b.onClick();
      });
      this.elModalFooter.appendChild(btn);
    }

    this.elModalBackdrop.classList.remove('hidden');
  }

  private closeModal(): void {
    this.modalOpen = false;
    this.elModalBackdrop.classList.add('hidden');
  }

  private startLoop(): void {
    const tick = (ts: number) => {
      if (!this.lastTs) this.lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      if (!this.paused) {
        this.board.update(dt, this.state);
        this.board.render(this.state);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: this.state.screen,
        score: this.state.score,
        lives: this.state.publicTrust,
        cycle: this.state.cycle,
        publicTrust: this.state.publicTrust,
        solvedCount: getSolvedCount(this.state),
        budgetRemaining: getRemainingBudget(this.state),
        tutorialActive: this.state.tutorialActive,
        player: { role: 'Council Chair', trust: this.state.publicTrust },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.board.update(1 / 60, this.state);
        }
        this.board.render(this.state);
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      advanceCycleForTest: () => {
        this.handleAdvanceCycle();
      },
    };
  }

  private syncHandle(): void {
    if (!window.game) return;
    window.game.state.screen = this.state.screen;
    window.game.state.score = this.state.score;
    window.game.state.lives = this.state.publicTrust;
    window.game.state.cycle = this.state.cycle;
    window.game.state.publicTrust = this.state.publicTrust;
    window.game.state.solvedCount = getSolvedCount(this.state);
    window.game.state.budgetRemaining = getRemainingBudget(this.state);
    window.game.state.tutorialActive = this.state.tutorialActive;
    window.game.state.player.trust = this.state.publicTrust;
  }
}

new CosmicDiscoveryApp();
