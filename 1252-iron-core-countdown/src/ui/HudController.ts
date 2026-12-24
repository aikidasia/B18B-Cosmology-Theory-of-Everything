import { FUSION_SHELLS, IRON_CORE_DEF, TOOLTIPS, TUTORIAL_SLIDES } from '../data/astrophysics';
import { ConceptNote, HudSnapshot } from '../types';
import { GameAudio } from '../systems/audio';
import { GameStorage } from '../systems/storage';
import { StarScene } from '../scenes/StarScene';

export class HudController {
  private scene: StarScene;
  private audio: GameAudio;
  private storage: GameStorage;

  // DOM references
  private hudHeaderGroup = document.getElementById('hud-header-group')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private titleBestRecord = document.getElementById('title-best-record')!;
  private btnStartMission = document.getElementById('btn-start-mission') as HTMLButtonElement;
  private btnStartQuick = document.getElementById('btn-start-quick') as HTMLButtonElement;

  private shellBadge = document.getElementById('shell-badge')!;
  private shellTitle = document.getElementById('shell-title')!;
  private shellTimescale = document.getElementById('shell-timescale')!;
  private timerLabel = document.getElementById('timer-label')!;
  private timerValue = document.getElementById('timer-value')!;
  private stabilityFill = document.getElementById('stability-fill')!;
  private scoreVal = document.getElementById('score-val')!;
  private btnNotes = document.getElementById('btn-notes') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private timelineStrip = document.getElementById('timeline-strip')!;
  private eventBanner = document.getElementById('event-banner')!;

  private eqPanel = document.getElementById('eq-panel')!;
  private eqSweetZone = document.getElementById('eq-sweet-zone')!;
  private eqNeedle = document.getElementById('eq-needle')!;
  private coreTempText = document.getElementById('core-temp-text')!;
  private eqStatusPill = document.getElementById('eq-status-pill')!;
  private shellProgressText = document.getElementById('shell-progress-text')!;

  private fusionControls = document.getElementById('fusion-controls')!;
  private btnVent = document.getElementById('btn-vent') as HTMLButtonElement;
  private btnBoost = document.getElementById('btn-boost') as HTMLButtonElement;
  private btnIgnite = document.getElementById('btn-ignite') as HTMLButtonElement;
  private igniteLabel = document.getElementById('ignite-label')!;

  private collapseControls = document.getElementById('collapse-controls')!;
  private btnSupernovaAction = document.getElementById('btn-supernova-action') as HTMLButtonElement;
  private supernovaActionLabel = document.getElementById('supernova-action-label')!;
  private supernovaActionHint = document.getElementById('supernova-action-hint')!;

  // Mentor modal (Tutorial + Field Notes)
  private mentorModal = document.getElementById('mentor-modal')!;
  private mentorTag = document.getElementById('mentor-tag')!;
  private mentorTitle = document.getElementById('mentor-title')!;
  private mentorBody = document.getElementById('mentor-body')!;
  private mentorFact = document.getElementById('mentor-fact')!;
  private mentorDots = document.getElementById('mentor-dots')!;
  private btnMentorSkip = document.getElementById('btn-mentor-skip') as HTMLButtonElement;
  private btnMentorNext = document.getElementById('btn-mentor-next') as HTMLButtonElement;

  // Summary modal
  private summaryModal = document.getElementById('summary-modal')!;
  private summaryKicker = document.getElementById('summary-kicker')!;
  private summaryTitle = document.getElementById('summary-title')!;
  private summaryGrade = document.getElementById('summary-grade')!;
  private summaryMessage = document.getElementById('summary-message')!;
  private sumYield = document.getElementById('sum-yield')!;
  private sumBounce = document.getElementById('sum-bounce')!;
  private sumReclaimed = document.getElementById('sum-reclaimed')!;
  private sumScore = document.getElementById('sum-score')!;
  private summaryElements = document.getElementById('summary-elements')!;
  private summaryFact = document.getElementById('summary-fact')!;
  private btnReplay = document.getElementById('btn-replay') as HTMLButtonElement;

  // Tooltip
  private tooltipEl = document.getElementById('tooltip-popover')!;
  private ttTitle = document.getElementById('tt-title')!;
  private ttBody = document.getElementById('tt-body')!;

  private tutorialIndex = -1;
  private activeModalType: 'none' | 'tutorial' | 'note' = 'none';
  private timelineNodes: HTMLDivElement[] = [];
  private isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  private lastSummaryShown = false;

  constructor(scene: StarScene, audio: GameAudio, storage: GameStorage) {
    this.scene = scene;
    this.audio = audio;
    this.storage = storage;

    this.buildTimelineStrip();
    this.bindEvents();
    this.syncSettingsUi();
  }

  private buildTimelineStrip(): void {
    this.timelineStrip.innerHTML = '';
    this.timelineNodes = [];
    const all = [...FUSION_SHELLS, IRON_CORE_DEF];
    for (const sh of all) {
      const node = document.createElement('div');
      node.className = 'tl-node';
      node.innerHTML = `<span class="tl-dot" style="background:${sh.colorHex}"></span><span>${sh.symbol}</span>`;
      this.timelineStrip.appendChild(node);
      this.timelineNodes.push(node);
    }
  }

  private bindEvents(): void {
    // Title buttons
    this.btnStartMission.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('ui_click');
      this.startMissionFlow(false);
    });

    this.btnStartQuick.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('ui_click');
      this.startMissionFlow(true);
    });

    // Hold controls (pointerdown/up/leave/cancel works cleanly on touch & mouse)
    const bindHold = (btn: HTMLButtonElement, onChange: (held: boolean) => void) => {
      const start = (e: Event) => {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        btn.classList.add('pressed');
        onChange(true);
      };
      const end = () => {
        btn.classList.remove('pressed');
        onChange(false);
      };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointerleave', end);
      btn.addEventListener('pointercancel', end);
    };

    bindHold(this.btnBoost, (held) => this.scene.setBoostHeld(held));
    bindHold(this.btnVent, (held) => this.scene.setVentHeld(held));

    this.btnIgnite.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.scene.handlePrimaryAction();
    });

    this.btnSupernovaAction.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.audio.unlockAndStartBgm();
      this.scene.handlePrimaryAction();
    });

    // Top bar toggles
    this.btnMute.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.toggleMute();
      this.syncSettingsUi();
    });

    this.btnNotes.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('ui_click');
      this.storage.data.autoNotes = !this.storage.data.autoNotes;
      void this.storage.saveNow();
      this.syncSettingsUi();
    });

    // Mentor modal actions
    this.btnMentorNext.addEventListener('click', () => {
      this.audio.play('ui_click');
      this.advanceMentorModal();
    });

    this.btnMentorSkip.addEventListener('click', () => {
      this.audio.play('ui_click');
      this.closeMentorModal();
    });

    // Keyboard shortcut to dismiss mentor modal
    window.addEventListener('keydown', (e) => {
      if (this.activeModalType !== 'none' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        this.audio.play('ui_click');
        this.advanceMentorModal();
      }
    });

    // Replay button
    this.btnReplay.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('ui_click');
      this.summaryModal.classList.add('hidden');
      this.lastSummaryShown = false;
      this.scene.startNewMission(false);
    });

    // Tooltips (hover on desktop, tap on mobile)
    const tipTargets = document.querySelectorAll<HTMLElement>('[data-tooltip]');
    tipTargets.forEach((el) => {
      const id = el.dataset.tooltip!;
      el.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') this.showTooltip(id, el);
      });
      el.addEventListener('pointerleave', () => this.hideTooltip());
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.showTooltip(id, el);
      });
    });

    document.addEventListener('pointerdown', (e) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-tooltip]')) {
        this.hideTooltip();
      }
    });
  }

  public syncSettingsUi(): void {
    const muted = this.audio.isMuted();
    this.btnMute.textContent = muted ? 'MUTE' : 'SFX';
    this.btnMute.classList.toggle('active', !muted);

    const autoNotes = this.storage.data.autoNotes;
    this.btnNotes.textContent = autoNotes ? 'NOTES: ON' : 'NOTES: OFF';
    this.btnNotes.classList.toggle('active', autoNotes);

    if (this.storage.data.highScore > 0) {
      this.titleBestRecord.classList.remove('hidden');
      this.titleBestRecord.textContent = `BEST YIELD: ${this.storage.data.bestYieldFoe.toFixed(2)} FOE  •  HIGH SCORE: ${this.storage.data.highScore}`;
    } else {
      this.titleBestRecord.classList.add('hidden');
    }
  }

  public startMissionFlow(skipTutorial: boolean): void {
    this.titleOverlay.classList.add('hidden');
    this.summaryModal.classList.add('hidden');
    this.lastSummaryShown = false;

    const shouldShowTutorial = !skipTutorial && !this.storage.data.tutorialSeen;
    if (shouldShowTutorial) {
      this.scene.startNewMission(false);
      this.scene.setPaused(true);
      this.tutorialIndex = 0;
      this.activeModalType = 'tutorial';
      this.renderTutorialSlide();
    } else {
      this.scene.startNewMission(!skipTutorial);
    }
  }

  public showConceptNote(note: ConceptNote): void {
    this.activeModalType = 'note';
    this.hudHeaderGroup.classList.add('hidden');
    this.hudBottom.classList.add('hidden');
    this.eventBanner.classList.add('hidden');
    this.mentorTag.textContent = note.tag;
    this.mentorTitle.textContent = note.title;
    this.mentorBody.textContent = note.body;
    this.mentorFact.textContent = note.fact;
    this.mentorDots.innerHTML = '';
    this.btnMentorSkip.classList.add('hidden');
    this.btnMentorNext.textContent = 'Got It — Continue';
    this.mentorModal.classList.remove('hidden');
  }

  private renderTutorialSlide(): void {
    this.hudHeaderGroup.classList.add('hidden');
    this.hudBottom.classList.add('hidden');
    this.eventBanner.classList.add('hidden');
    const slide = TUTORIAL_SLIDES[this.tutorialIndex];
    this.mentorTag.textContent = slide.tag;
    this.mentorTitle.textContent = slide.title;
    this.mentorBody.textContent = slide.body;
    this.mentorFact.textContent = slide.fact;

    this.mentorDots.innerHTML = TUTORIAL_SLIDES.map(
      (_s, idx) => `<span class="step-dot ${idx === this.tutorialIndex ? 'active' : ''}"></span>`,
    ).join('');

    this.btnMentorSkip.classList.remove('hidden');
    this.btnMentorSkip.textContent = 'Skip Tutorial';
    this.btnMentorNext.textContent =
      this.tutorialIndex < TUTORIAL_SLIDES.length - 1 ? 'Next Step' : 'Start Countdown!';
    this.mentorModal.classList.remove('hidden');
  }

  private advanceMentorModal(): void {
    if (this.activeModalType === 'tutorial') {
      if (this.tutorialIndex < TUTORIAL_SLIDES.length - 1) {
        this.tutorialIndex += 1;
        this.renderTutorialSlide();
        return;
      }
      this.storage.data.tutorialSeen = true;
      void this.storage.saveNow();
      this.closeMentorModal();
      return;
    }

    this.closeMentorModal();
  }

  private closeMentorModal(): void {
    if (this.activeModalType === 'tutorial') {
      this.storage.data.tutorialSeen = true;
      void this.storage.saveNow();
    }
    this.activeModalType = 'none';
    this.mentorModal.classList.add('hidden');
    this.scene.setPaused(false);
  }

  public update(snap: HudSnapshot): void {
    const modalOpen = this.activeModalType !== 'none';
    const isPlaying = snap.screen === 'playing';
    this.hudHeaderGroup.classList.toggle('hidden', !isPlaying || modalOpen);
    this.hudBottom.classList.toggle('hidden', !isPlaying || modalOpen);
    this.titleOverlay.classList.toggle('hidden', snap.screen !== 'title');

    if (snap.screen === 'gameover' && snap.summary && !this.lastSummaryShown) {
      this.lastSummaryShown = true;
      this.renderSummary(snap.summary);
      this.syncSettingsUi();
    }

    if (!isPlaying || modalOpen) {
      this.eventBanner.classList.add('hidden');
      return;
    }

    // Top Shell Card
    this.shellBadge.textContent = snap.shell.symbol;
    this.shellBadge.style.background = snap.shell.colorHex;
    this.shellBadge.style.boxShadow = `0 0 16px ${snap.shell.colorHex}`;
    this.shellTitle.textContent = snap.shell.name;
    this.shellTimescale.textContent = snap.shell.realTimescale;

    // Timer Card
    if (snap.phase === 'iron_bounce') {
      this.timerLabel.textContent = 'IRON COLLAPSE (SLOW-MO)';
      this.timerValue.textContent = `${(snap.ironTimerMs / 1000).toFixed(3)}s`;
      this.timerValue.classList.add('urgent');
    } else if (snap.phase === 'neutrino_wave') {
      this.timerLabel.textContent = 'NEUTRINO CHARGE';
      this.timerValue.textContent = `${Math.round(snap.neutrinoCharge * 100)}%`;
      this.timerValue.classList.add('urgent');
    } else if (snap.phase === 'gravity_harvest') {
      this.timerLabel.textContent = 'SHOCKWAVE HARVEST';
      this.timerValue.textContent = `${snap.particlesReclaimed} FORGED`;
      this.timerValue.classList.remove('urgent');
    } else {
      this.timerLabel.textContent = 'SHELL COUNTDOWN';
      this.timerValue.textContent = snap.countdown > 0 ? `${snap.countdown.toFixed(1)}s` : 'READY!';
      this.timerValue.classList.toggle('urgent', snap.countdown <= 3.0 && snap.countdown > 0);
    }

    // Stability & Yield
    this.stabilityFill.style.width = `${Math.round(snap.stability)}%`;
    this.stabilityFill.style.background =
      snap.stability < 35
        ? 'linear-gradient(90deg, #ef4444, #fb7185)'
        : snap.stability < 65
          ? 'linear-gradient(90deg, #f59e0b, #fde047)'
          : 'linear-gradient(90deg, #34d399, #22d3ee)';
    this.scoreVal.textContent = `${snap.score}`;

    // Timeline Strip
    this.timelineNodes.forEach((node, idx) => {
      node.classList.remove('done', 'active', 'iron-active');
      if (snap.phase === 'fusion') {
        if (idx < snap.shellIndex) node.classList.add('done');
        else if (idx === snap.shellIndex) node.classList.add('active');
      } else {
        if (idx < FUSION_SHELLS.length) node.classList.add('done');
        else node.classList.add('iron-active');
      }
    });

    // Event Banner
    if (snap.bannerText) {
      this.eventBanner.textContent = snap.bannerText;
      this.eventBanner.classList.remove('hidden');
      this.eventBanner.classList.toggle('info', snap.bannerTone === 'info');
    } else {
      this.eventBanner.classList.add('hidden');
    }

    // Bottom Console Mode
    if (snap.phase === 'fusion') {
      this.eqPanel.classList.remove('hidden');
      this.fusionControls.classList.remove('hidden');
      this.collapseControls.classList.add('hidden');

      const leftPct = (0.5 - snap.sweetSpotHalf) * 100;
      const widthPct = snap.sweetSpotHalf * 2 * 100;
      this.eqSweetZone.style.left = `${leftPct}%`;
      this.eqSweetZone.style.width = `${widthPct}%`;
      this.eqNeedle.style.left = `${snap.equilibrium * 100}%`;

      this.coreTempText.textContent = `Core Temp: ${snap.shell.tempLabel}`;
      this.shellProgressText.textContent = `Fusion: ${Math.round(snap.shellProgress * 100)}%`;
      this.eqStatusPill.textContent = snap.inSweetSpot
        ? 'BALANCED EQUILIBRIUM'
        : snap.equilibrium < 0.5
          ? 'GRAVITY CRUSHING!'
          : 'THERMAL SURGE!';
      this.eqStatusPill.classList.toggle('warn', !snap.inSweetSpot);

      this.btnIgnite.disabled = !snap.canIgniteNext;
      this.btnIgnite.classList.toggle('ready', snap.canIgniteNext);
      this.igniteLabel.textContent = snap.canIgniteNext
        ? snap.shellIndex < FUSION_SHELLS.length - 1
          ? 'IGNITE NEXT'
          : 'TRIGGER IRON'
        : 'FUSING...';
    } else {
      this.eqPanel.classList.add('hidden');
      this.fusionControls.classList.add('hidden');
      this.collapseControls.classList.remove('hidden');

      if (snap.phase === 'iron_bounce') {
        this.btnSupernovaAction.className = 'ctrl-btn supernova-cta';
        this.btnSupernovaAction.disabled = false;
        this.supernovaActionLabel.textContent = snap.bounceInWindow
          ? 'NOW! BOUNCE OFF NEUTRON CORE!'
          : 'WAIT FOR GOLD RING — BOUNCE CORE!';
        this.supernovaActionHint.textContent = this.isCoarsePointer
          ? 'TAP RIGHT WHEN RING HITS GOLD TARGET'
          : 'PRESS [SPACE] OR CLICK IN GOLD RING';
      } else if (snap.phase === 'neutrino_wave') {
        this.btnSupernovaAction.className = 'ctrl-btn ignite ready';
        this.btnSupernovaAction.disabled = false;
        this.supernovaActionLabel.textContent = `PUMP NEUTRINO SHOCKWAVE! (${Math.round(snap.neutrinoCharge * 100)}%)`;
        this.supernovaActionHint.textContent = this.isCoarsePointer
          ? 'TAP RAPIDLY TO BLAST THE STAR APART!'
          : 'TAP [SPACE] OR CLICK RAPIDLY!';
      } else if (snap.phase === 'gravity_harvest') {
        this.btnSupernovaAction.className = 'ctrl-btn gravity-rev';
        this.btnSupernovaAction.disabled = snap.gravityCharges <= 0 || snap.gravityReversing;
        this.supernovaActionLabel.textContent = snap.gravityReversing
          ? 'PULLING ESCAPING MATTER INWARD...'
          : `GRAVITY REVERSAL (${snap.gravityCharges} LEFT)`;
        this.supernovaActionHint.textContent = this.isCoarsePointer
          ? 'TAP TO PULL PARTICLES INTO SHOCKWAVE'
          : 'PRESS [G] OR [SPACE] TO FORGE GOLD!';
      }
    }
  }

  private renderSummary(sum: NonNullable<HudSnapshot['summary']>): void {
    this.summaryKicker.textContent = sum.won
      ? sum.isNewBest
        ? 'NEW OBSERVATORY RECORD!'
        : 'SUPERNOVA OBSERVATION COMPLETE'
      : 'SIMULATION HALTED';
    this.summaryTitle.textContent = sum.title;
    this.summaryGrade.textContent = sum.grade;
    this.summaryGrade.classList.toggle('fail', !sum.won);
    this.summaryMessage.textContent = sum.message;
    this.sumYield.textContent = `${sum.yieldFoe.toFixed(2)} Foe`;
    this.sumBounce.textContent = sum.bounceRating;
    this.sumReclaimed.textContent = `${sum.particlesReclaimed}`;
    this.sumScore.textContent = `${sum.score}`;
    this.summaryFact.textContent = sum.realWorldFact;

    this.summaryElements.innerHTML = sum.elementsForged
      .map((el) => `<span class="elem-chip">${el}</span>`)
      .join('');

    this.summaryModal.classList.remove('hidden');
  }

  private showTooltip(id: string, anchor: HTMLElement): void {
    const def = TOOLTIPS[id];
    if (!def) return;
    this.ttTitle.textContent = def.title;
    this.ttBody.textContent = def.body;
    this.tooltipEl.classList.remove('hidden');

    const rect = anchor.getBoundingClientRect();
    const ttRect = this.tooltipEl.getBoundingClientRect();
    let left = rect.left + rect.width * 0.5 - ttRect.width * 0.5;
    left = Math.max(12, Math.min(window.innerWidth - ttRect.width - 12, left));
    let top = rect.bottom + 8;
    if (top + ttRect.height > window.innerHeight - 12) {
      top = Math.max(12, rect.top - ttRect.height - 8);
    }
    this.tooltipEl.style.left = `${left}px`;
    this.tooltipEl.style.top = `${top}px`;
  }

  private hideTooltip(): void {
    this.tooltipEl.classList.add('hidden');
  }
}
