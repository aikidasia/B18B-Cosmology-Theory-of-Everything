import { BRIEFINGS, GLOSSARY_ITEMS, TUTORIAL_STEPS } from './content';
import {
  classicalCeilingProb,
  isBellViolationMeasured,
  quantumMatchProb,
  relativeAngle,
  sampleEntangledPair
} from './physics';
import { BriefingId, LabState, PairResult, TrialStats } from './types';

export interface LabUICallbacks {
  onStartLab: () => void;
  onAnglesChanged: (thetaA: number, thetaB: number) => void;
  onFireSingle: (result: PairResult) => void;
  onFireBatch: (results: PairResult[]) => void;
  onBellViolationVisual: (active: boolean) => void;
  onPlayClick: () => void;
  onPlayDial: () => void;
  onPlayBell: () => void;
  onToggleMute: () => boolean;
}

export class LabUI {
  private cb: LabUICallbacks;

  private thetaA = 0;
  private thetaB = 22.5;
  private stats: TrialStats = this.emptyStats();

  private screen: 'title' | 'playing' = 'title';
  private tutorialActive = true;
  private tutorialStep = 0;
  private activeModal: 'none' | 'causality' | 'briefing' | 'glossary' = 'none';

  private unlockedBriefings = new Set<BriefingId>();
  private testedAngles = new Set<string>();
  private bellMilestone = false;
  private causalityMilestone = false;
  private causalitySentCount = 0;

  // Cached DOM references
  private titleOverlay = document.getElementById('title-overlay')!;
  private uiRoot = document.getElementById('ui-root')!;
  private btnStart = document.getElementById('btn-start-lab') as HTMLButtonElement;

  private pillBell = document.getElementById('pill-bell')!;
  private pillCausality = document.getElementById('pill-causality')!;
  private pillSweep = document.getElementById('pill-sweep')!;

  private btnCausality = document.getElementById('btn-causality') as HTMLButtonElement;
  private btnTutorial = document.getElementById('btn-tutorial') as HTMLButtonElement;
  private btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private tutorialBanner = document.getElementById('tutorial-banner')!;
  private tutStepTag = document.getElementById('tut-step-tag')!;
  private tutTitle = document.getElementById('tut-title')!;
  private tutBody = document.getElementById('tut-body')!;
  private btnTutSkip = document.getElementById('btn-tut-skip') as HTMLButtonElement;
  private btnTutNext = document.getElementById('btn-tut-next') as HTMLButtonElement;

  private sliderA = document.getElementById('slider-a') as HTMLInputElement;
  private sliderB = document.getElementById('slider-b') as HTMLInputElement;
  private readoutA = document.getElementById('readout-a')!;
  private readoutB = document.getElementById('readout-b')!;
  private streamA = document.getElementById('stream-a')!;
  private streamB = document.getElementById('stream-b')!;
  private statA = document.getElementById('stat-a')!;
  private statB = document.getElementById('stat-b')!;

  private btnFire1 = document.getElementById('btn-fire-1') as HTMLButtonElement;
  private btnFire100 = document.getElementById('btn-fire-100') as HTMLButtonElement;
  private btnReset = document.getElementById('btn-reset') as HTMLButtonElement;

  private deltaReadout = document.getElementById('delta-readout')!;
  private bellStatus = document.getElementById('bell-status')!;
  private barMeasured = document.getElementById('bar-measured')!;
  private barQuantum = document.getElementById('bar-quantum')!;
  private barClassical = document.getElementById('bar-classical')!;
  private valMeasured = document.getElementById('val-measured')!;
  private valQuantum = document.getElementById('val-quantum')!;
  private valClassical = document.getElementById('val-classical')!;
  private lastPairText = document.getElementById('last-pair-text')!;

  private causalityModal = document.getElementById('causality-modal')!;
  private btnSend0 = document.getElementById('btn-send-0') as HTMLButtonElement;
  private btnSend1 = document.getElementById('btn-send-1') as HTMLButtonElement;
  private aliceStatus = document.getElementById('alice-status')!;
  private bobStream = document.getElementById('bob-stream')!;
  private bobStats = document.getElementById('bob-stats')!;
  private causalityVerdict = document.getElementById('causality-verdict')!;
  private btnCloseCausality = document.getElementById('btn-close-causality') as HTMLButtonElement;

  private briefingModal = document.getElementById('briefing-modal')!;
  private briefingKicker = document.getElementById('briefing-kicker')!;
  private briefingTitle = document.getElementById('briefing-title')!;
  private briefingBody = document.getElementById('briefing-body')!;
  private btnCloseBriefing = document.getElementById('btn-close-briefing') as HTMLButtonElement;

  private glossaryModal = document.getElementById('glossary-modal')!;
  private glossaryList = document.getElementById('glossary-list')!;
  private btnCloseGlossary = document.getElementById('btn-close-glossary') as HTMLButtonElement;

  constructor(callbacks: LabUICallbacks) {
    this.cb = callbacks;
    this.populateGlossary();
    this.bindEvents();
    this.renderAll();
  }

  private emptyStats(): TrialStats {
    return {
      trials: 0,
      matches: 0,
      aPass: 0,
      bPass: 0,
      recentA: [],
      recentB: [],
      lastPair: null
    };
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = '';
    for (const item of GLOSSARY_ITEMS) {
      const div = document.createElement('div');
      div.className = 'glossary-item';
      div.innerHTML = `<strong>${item.term}</strong><p>${item.definition}</p>`;
      this.glossaryList.appendChild(div);
    }
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => this.startLab());

    this.sliderA.addEventListener('input', () => {
      this.setAngles(parseFloat(this.sliderA.value), this.thetaB, true);
    });
    this.sliderB.addEventListener('input', () => {
      this.setAngles(this.thetaA, parseFloat(this.sliderB.value), true);
    });

    document.querySelectorAll<HTMLButtonElement>('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const parent = btn.closest('.preset-row') as HTMLElement | null;
        const det = parent?.dataset.detector;
        const angle = parseFloat(btn.dataset.angle ?? '0');
        if (det === 'A') {
          this.setAngles(angle, this.thetaB, true);
        } else if (det === 'B') {
          this.setAngles(this.thetaA, angle, true);
        }
      });
    });

    this.btnFire1.addEventListener('click', () => this.fireSingle());
    this.btnFire100.addEventListener('click', () => this.fireBatch(100));
    this.btnReset.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.resetStats();
    });

    this.btnCausality.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.openCausalityModal();
    });
    this.btnCloseCausality.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.closeModals();
      if (this.causalityMilestone && !this.unlockedBriefings.has('causality_intact')) {
        this.showBriefing('causality_intact');
      }
    });

    this.btnSend0.addEventListener('click', () => this.runCausalityBurst(0));
    this.btnSend1.addEventListener('click', () => this.runCausalityBurst(1));

    this.btnTutorial.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.tutorialActive = !this.tutorialActive;
      this.renderTutorial();
    });
    this.btnTutSkip.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.tutorialActive = false;
      this.renderTutorial();
    });
    this.btnTutNext.addEventListener('click', () => {
      this.cb.onPlayClick();
      if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
        this.tutorialStep++;
      } else {
        this.tutorialActive = false;
      }
      this.renderTutorial();
    });

    this.btnGlossary.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.openGlossaryModal();
    });
    this.btnCloseGlossary.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.closeModals();
    });
    this.btnCloseBriefing.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.closeModals();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.btnMute.textContent = muted ? 'Sound: OFF' : 'Sound: ON';
    });

    // Keyboard shortcuts (Space = Fire 1, Enter = Fire 100, Escape = close modal)
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        this.startLab();
        return;
      }
      if (this.screen !== 'playing') return;
      if (e.code === 'Escape' && this.activeModal !== 'none') {
        this.closeModals();
      } else if (this.activeModal === 'none' && e.code === 'Space') {
        e.preventDefault();
        this.fireSingle();
      } else if (this.activeModal === 'none' && e.code === 'Enter') {
        e.preventDefault();
        this.fireBatch(100);
      }
    });
  }

  public startLab(): void {
    if (this.screen === 'playing') return;
    this.screen = 'playing';
    this.titleOverlay.classList.add('hidden');
    this.uiRoot.classList.remove('hidden');
    this.cb.onStartLab();
    this.cb.onAnglesChanged(this.thetaA, this.thetaB);
    this.renderAll();
  }

  public setAngles(thetaA: number, thetaB: number, fromUser = false): void {
    const changed = thetaA !== this.thetaA || thetaB !== this.thetaB;
    this.thetaA = Math.max(0, Math.min(90, thetaA));
    this.thetaB = Math.max(0, Math.min(90, thetaB));

    if (changed) {
      if (fromUser) this.cb.onPlayDial();
      this.stats = this.emptyStats();
      this.cb.onBellViolationVisual(false);
    }

    this.cb.onAnglesChanged(this.thetaA, this.thetaB);

    // Auto-advance tutorial step 2 when player sets Δθ = 22.5°
    const delta = relativeAngle(this.thetaA, this.thetaB);
    if (this.tutorialActive && this.tutorialStep === 1 && Math.abs(delta - 22.5) < 0.5) {
      this.tutorialStep = 2;
    }

    this.renderAll();
  }

  public resetStats(): void {
    this.stats = this.emptyStats();
    this.cb.onBellViolationVisual(false);
    this.renderAll();
  }

  public fireSingle(): void {
    if (this.screen !== 'playing') return;
    const result = sampleEntangledPair(this.thetaA, this.thetaB);
    this.recordResults([result]);
    this.cb.onFireSingle(result);

    if (this.tutorialActive && this.tutorialStep === 0) {
      this.tutorialStep = 1;
      this.renderTutorial();
    }
  }

  public fireBatch(count = 100): void {
    if (this.screen !== 'playing') return;
    const results: PairResult[] = [];
    for (let i = 0; i < count; i++) {
      results.push(sampleEntangledPair(this.thetaA, this.thetaB));
    }
    this.recordResults(results);
    this.cb.onFireBatch(results);

    if (this.tutorialActive && this.tutorialStep <= 2) {
      const delta = relativeAngle(this.thetaA, this.thetaB);
      if (isBellViolationMeasured(this.stats.trials, this.stats.matches, delta)) {
        this.tutorialStep = 3;
      } else if (this.tutorialStep === 0) {
        this.tutorialStep = 1;
      }
      this.renderTutorial();
    }
  }

  private recordResults(results: PairResult[]): void {
    for (const r of results) {
      this.stats.trials++;
      if (r.matched) this.stats.matches++;
      if (r.a === 1) this.stats.aPass++;
      if (r.b === 1) this.stats.bPass++;
      this.stats.recentA.push(r.a);
      this.stats.recentB.push(r.b);
      if (this.stats.recentA.length > 10) this.stats.recentA.shift();
      if (this.stats.recentB.length > 10) this.stats.recentB.shift();
      this.stats.lastPair = r;
    }

    const delta = relativeAngle(this.thetaA, this.thetaB);
    if (this.stats.trials >= 20) {
      this.testedAngles.add(delta.toFixed(1));
    }

    const violated = isBellViolationMeasured(this.stats.trials, this.stats.matches, delta);
    this.cb.onBellViolationVisual(violated);

    if (violated && !this.bellMilestone) {
      this.bellMilestone = true;
      this.cb.onPlayBell();
      if (!this.unlockedBriefings.has('bell_violation')) {
        this.showBriefing('bell_violation');
      }
    } else if (
      this.testedAngles.size >= 3 &&
      this.bellMilestone &&
      this.causalityMilestone &&
      !this.unlockedBriefings.has('lab_mastery')
    ) {
      this.cb.onPlayBell();
      this.showBriefing('lab_mastery');
    }

    this.renderAll();
  }

  public openCausalityModal(): void {
    this.closeModals();
    this.activeModal = 'causality';
    this.uiRoot.classList.add('hidden');
    this.causalityModal.classList.remove('hidden');
    this.btnCausality.classList.add('active-mode');
    if (this.tutorialActive && this.tutorialStep === 3) {
      this.tutorialActive = false;
      this.renderTutorial();
    }
  }

  private runCausalityBurst(bit: 0 | 1): void {
    this.cb.onPlayClick();
    const aliceAngle = bit === 0 ? 0 : 90;
    const bobAngle = 22.5;
    let bobPasses = 0;
    let streamChars = '';
    const burstResults: PairResult[] = [];

    for (let i = 0; i < 100; i++) {
      const r = sampleEntangledPair(aliceAngle, bobAngle);
      burstResults.push(r);
      if (r.b === 1) bobPasses++;
      if (i < 48) {
        streamChars += r.b === 1 ? '+' : '-';
      }
    }

    this.cb.onFireBatch(burstResults);
    this.causalitySentCount++;
    this.causalityMilestone = true;

    this.aliceStatus.innerHTML = `Alice set <strong>θA = ${aliceAngle}°</strong> to send secret bit <strong>"${bit}"</strong> across 4.2 light-years!`;
    this.bobStream.textContent = streamChars + ' … (100 photons)';
    this.bobStats.textContent = `Bob's PASS (+1) rate: ${bobPasses}%  |  BLOCK (-1): ${100 - bobPasses}%`;

    this.causalityVerdict.classList.remove('hidden');
    if (this.causalitySentCount === 1) {
      this.causalityVerdict.innerHTML =
        `<strong>Notice anything?</strong> Bob received ${bobPasses}% +1s — totally random 50/50 noise! Try clicking the <em>other</em> secret bit ("${bit === 0 ? 1 : 0}") to see if Bob can tell the difference.`;
    } else {
      this.causalityVerdict.innerHTML =
        `<strong>Causality Confirmed!</strong> Whether Alice picks 0° or 90°, Bob ALWAYS sees ~50% +1 and ~50% -1 random noise. Entanglement creates spooky correlations when notebooks are compared later, but <strong>cannot send faster-than-light messages</strong>!`;
    }

    this.renderMilestones();
  }

  private openGlossaryModal(): void {
    this.closeModals();
    this.activeModal = 'glossary';
    this.uiRoot.classList.add('hidden');
    this.glossaryModal.classList.remove('hidden');
  }

  private showBriefing(id: BriefingId): void {
    this.unlockedBriefings.add(id);
    const data = BRIEFINGS[id];
    this.closeModals();
    this.activeModal = 'briefing';
    this.uiRoot.classList.add('hidden');
    this.briefingKicker.textContent = data.kicker;
    this.briefingTitle.textContent = data.title;
    this.briefingBody.innerHTML = `
      ${data.paragraphs.map((p) => `<p>${p}</p>`).join('')}
      <div class="callout-box violet">
        <strong>${data.realWorldTitle}:</strong> ${data.realWorldBody}
      </div>
    `;
    this.briefingModal.classList.remove('hidden');
  }

  public closeModals(): void {
    this.activeModal = 'none';
    this.causalityModal.classList.add('hidden');
    this.briefingModal.classList.add('hidden');
    this.glossaryModal.classList.add('hidden');
    this.btnCausality.classList.remove('active-mode');
    if (this.screen === 'playing') {
      this.uiRoot.classList.remove('hidden');
    }
  }

  private renderAll(): void {
    this.sliderA.value = String(this.thetaA);
    this.sliderB.value = String(this.thetaB);
    this.readoutA.textContent = `${this.thetaA.toFixed(1)}°`;
    this.readoutB.textContent = `${this.thetaB.toFixed(1)}°`;

    // Sync preset highlights
    document.querySelectorAll<HTMLButtonElement>('.preset-row[data-detector="A"] .preset-btn').forEach((btn) => {
      btn.classList.toggle('selected', Math.abs(parseFloat(btn.dataset.angle ?? '-1') - this.thetaA) < 0.1);
    });
    document.querySelectorAll<HTMLButtonElement>('.preset-row[data-detector="B"] .preset-btn').forEach((btn) => {
      btn.classList.toggle('selected', Math.abs(parseFloat(btn.dataset.angle ?? '-1') - this.thetaB) < 0.1);
    });

    // Streams
    this.renderStream(this.streamA, this.stats.recentA);
    this.renderStream(this.streamB, this.stats.recentB);
    if (this.stats.trials > 0) {
      const aPct = Math.round((this.stats.aPass / this.stats.trials) * 100);
      const bPct = Math.round((this.stats.bPass / this.stats.trials) * 100);
      this.statA.textContent = `PASS: ${aPct}%`;
      this.statB.textContent = `PASS: ${bPct}%`;
    } else {
      this.statA.textContent = 'PASS: --%';
      this.statB.textContent = 'PASS: --%';
    }

    // Correlation Meter & Comparison Bar Chart
    const delta = relativeAngle(this.thetaA, this.thetaB);
    const qPct = quantumMatchProb(delta) * 100;
    const cPct = classicalCeilingProb(delta) * 100;
    const hasTrials = this.stats.trials > 0;
    const mPct = hasTrials ? (this.stats.matches / this.stats.trials) * 100 : 0;
    const violated = isBellViolationMeasured(this.stats.trials, this.stats.matches, delta);

    this.deltaReadout.textContent = `Angle Gap Δθ = ${delta.toFixed(1)}° • Trials: ${this.stats.trials}`;

    this.barMeasured.style.width = `${hasTrials ? mPct.toFixed(1) : 0}%`;
    this.valMeasured.textContent = hasTrials ? `${mPct.toFixed(1)}%` : '--%';

    this.barQuantum.style.width = `${qPct.toFixed(1)}%`;
    this.valQuantum.textContent = `${qPct.toFixed(1)}%`;

    this.barClassical.style.width = `${cPct.toFixed(1)}%`;
    this.valClassical.textContent = `${cPct.toFixed(1)}%`;

    if (violated) {
      this.bellStatus.textContent = '★ BELL VIOLATION!';
      this.bellStatus.classList.add('violated');
    } else if (!hasTrials) {
      this.bellStatus.textContent = 'Ready to Measure';
      this.bellStatus.classList.remove('violated');
    } else if (this.stats.trials < 20) {
      this.bellStatus.textContent = 'Fire 100 for Proof';
      this.bellStatus.classList.remove('violated');
    } else {
      this.bellStatus.textContent = 'Classical-Compatible Angle';
      this.bellStatus.classList.remove('violated');
    }

    if (this.stats.lastPair) {
      const lp = this.stats.lastPair;
      this.lastPairText.textContent = `Last: A=${lp.a > 0 ? '+1' : '-1'} B=${lp.b > 0 ? '+1' : '-1'} (${lp.matched ? 'MATCH' : 'DIFF'})`;
    } else {
      this.lastPairText.textContent = 'Last Pair: —';
    }

    this.renderMilestones();
    this.renderTutorial();
  }

  private renderStream(container: HTMLElement, outcomes: (1 | -1)[]): void {
    container.innerHTML = '';
    if (outcomes.length === 0) {
      container.innerHTML = '<span style="color:#64748b;font-size:11px;">No hits yet</span>';
      return;
    }
    for (const o of outcomes) {
      const span = document.createElement('span');
      span.className = `hit-dot ${o === 1 ? 'pass' : 'block'}`;
      span.textContent = o === 1 ? '+' : '-';
      container.appendChild(span);
    }
  }

  private renderMilestones(): void {
    this.pillBell.classList.toggle('done', this.bellMilestone);
    this.pillBell.textContent = this.bellMilestone ? '✓ Bell Test' : 'Bell Test';

    this.pillCausality.classList.toggle('done', this.causalityMilestone);
    this.pillCausality.textContent = this.causalityMilestone ? '✓ Causality' : 'Causality';

    const count = Math.min(3, this.testedAngles.size);
    this.pillSweep.classList.toggle('done', count >= 3);
    this.pillSweep.textContent = count >= 3 ? '✓ 3 Angles' : `${count}/3 Angles`;
  }

  private renderTutorial(): void {
    if (this.screen !== 'playing' || !this.tutorialActive) {
      this.tutorialBanner.classList.add('hidden');
      this.btnTutorial.classList.remove('active-mode');
      return;
    }
    this.tutorialBanner.classList.remove('hidden');
    this.btnTutorial.classList.add('active-mode');
    const step = TUTORIAL_STEPS[this.tutorialStep] ?? TUTORIAL_STEPS[0];
    this.tutStepTag.textContent = `Interactive Guide • Step ${this.tutorialStep + 1} of ${TUTORIAL_STEPS.length}`;
    this.tutTitle.textContent = step.title;
    this.tutBody.textContent = step.body;
    this.btnTutNext.textContent = this.tutorialStep === TUTORIAL_STEPS.length - 1 ? 'Done' : 'Next';
  }

  public getState(): LabState {
    const delta = relativeAngle(this.thetaA, this.thetaB);
    const measuredPct = this.stats.trials > 0 ? Math.round((this.stats.matches / this.stats.trials) * 1000) / 10 : 0;
    const quantumPct = Math.round(quantumMatchProb(delta) * 1000) / 10;
    const classicalPct = Math.round(classicalCeilingProb(delta) * 1000) / 10;
    const bellViolated = isBellViolationMeasured(this.stats.trials, this.stats.matches, delta);

    const score =
      (this.bellMilestone ? 500 : 0) +
      (this.causalityMilestone ? 500 : 0) +
      this.testedAngles.size * 150 +
      Math.min(this.stats.trials, 500);

    return {
      screen: this.screen,
      score,
      lives: 3,
      player: {
        thetaA: this.thetaA,
        thetaB: this.thetaB,
        deltaDeg: delta
      },
      trials: this.stats.trials,
      matches: this.stats.matches,
      measuredPct,
      quantumPct,
      classicalPct,
      bellViolated,
      milestones: {
        bellViolation: this.bellMilestone,
        causalityChecked: this.causalityMilestone,
        anglesTestedCount: this.testedAngles.size
      },
      tutorialStep: this.tutorialStep,
      tutorialActive: this.tutorialActive,
      activeModal: this.activeModal
    };
  }
}
