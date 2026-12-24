import EventEmitter from 'eventemitter3';
import { GLOSSARY_TERMS, TUTORIAL_CARDS } from './data';
import { HubbleChart } from './HubbleChart';
import type { CosmicAudio } from './audio';
import type { CosmicScene } from './CosmicScene';
import type { GameSnapshot, MascotExpression } from './types';

export class HudController {
  private scene: CosmicScene;
  private audio: CosmicAudio;
  private bus: EventEmitter;
  private chart: HubbleChart;

  // DOM refs
  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnStartSandbox = document.getElementById('btn-start-sandbox') as HTMLButtonElement;
  private gameplayHud = document.getElementById('gameplay-hud')!;

  private hudSeatName = document.getElementById('hud-seat-name')!;
  private seatPills = document.getElementById('seat-pills')!;
  private hudMeasurePill = document.getElementById('hud-measure-pill')!;
  private hudMeasureCount = document.getElementById('hud-measure-count')!;

  private btnToolSeat = document.getElementById('btn-tool-seat') as HTMLButtonElement;
  private btnToolRuler = document.getElementById('btn-tool-ruler') as HTMLButtonElement;
  private btnToggleArrows = document.getElementById('btn-toggle-arrows') as HTMLButtonElement;
  private btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private btnChartToggle = document.getElementById('btn-chart-toggle') as HTMLButtonElement;
  private btnChartClose = document.getElementById('btn-chart-close') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private rulerBanner = document.getElementById('ruler-banner')!;
  private rulerPromptText = document.getElementById('ruler-prompt-text')!;
  private btnRulerCancel = document.getElementById('btn-ruler-cancel') as HTMLButtonElement;

  private hubblePanel = document.getElementById('hubble-panel')!;
  private latestReadout = document.getElementById('latest-readout')!;

  private mascotCard = document.getElementById('mascot-card')!;
  private mascotImgs: Record<MascotExpression, HTMLImageElement> = {
    welcome: document.getElementById('mascot-img-welcome') as HTMLImageElement,
    eureka: document.getElementById('mascot-img-eureka') as HTMLImageElement,
    proud: document.getElementById('mascot-img-proud') as HTMLImageElement,
  };
  private mascotStepBadge = document.getElementById('mascot-step-badge')!;
  private mascotTitle = document.getElementById('mascot-title')!;
  private mascotText = document.getElementById('mascot-text')!;
  private mascotChips = document.getElementById('mascot-chips')!;
  private mascotGoal = document.getElementById('mascot-goal')!;
  private btnMascotClose = document.getElementById('btn-mascot-close') as HTMLButtonElement;
  private btnMascotAction = document.getElementById('btn-mascot-action') as HTMLButtonElement;
  private btnMascotReopen = document.getElementById('btn-mascot-reopen') as HTMLButtonElement;

  private btnPlayPause = document.getElementById('btn-play-pause') as HTMLButtonElement;
  private btnStepExpand = document.getElementById('btn-step-expand') as HTMLButtonElement;
  private btnResetScale = document.getElementById('btn-reset-scale') as HTMLButtonElement;
  private sliderScale = document.getElementById('slider-scale') as HTMLInputElement;
  private hudScaleVal = document.getElementById('hud-scale-val')!;

  private sandboxBar = document.getElementById('sandbox-bar')!;
  private sliderHubble = document.getElementById('slider-hubble') as HTMLInputElement;
  private hudHVal = document.getElementById('hud-h-val')!;
  private btnToolAdd = document.getElementById('btn-tool-add') as HTMLButtonElement;
  private btnSandboxReset = document.getElementById('btn-sandbox-reset') as HTMLButtonElement;
  private btnViewCert = document.getElementById('btn-view-cert') as HTMLButtonElement;

  private termPopover = document.getElementById('term-popover')!;
  private popoverTitle = document.getElementById('popover-title')!;
  private popoverPlain = document.getElementById('popover-plain')!;
  private popoverAnalogy = document.getElementById('popover-analogy')!;
  private btnPopoverClose = document.getElementById('btn-popover-close') as HTMLButtonElement;

  private glossaryModal = document.getElementById('glossary-modal')!;
  private glossaryList = document.getElementById('glossary-list')!;
  private btnGlossaryClose = document.getElementById('btn-glossary-close') as HTMLButtonElement;

  private certModal = document.getElementById('cert-modal')!;
  private certStatSeats = document.getElementById('cert-stat-seats')!;
  private certStatMeasures = document.getElementById('cert-stat-measures')!;
  private btnEnterSandbox = document.getElementById('btn-enter-sandbox') as HTMLButtonElement;
  private btnReplayMission = document.getElementById('btn-replay-mission') as HTMLButtonElement;

  private mascotDismissed = false;
  private activeCardIndex = 0;
  private lastSnapshot: GameSnapshot | null = null;
  private isDraggingScale = false;

  constructor(scene: CosmicScene, audio: CosmicAudio, bus: EventEmitter) {
    this.scene = scene;
    this.audio = audio;
    this.bus = bus;
    this.chart = new HubbleChart(document.getElementById('hubble-chart-wrap')!);

    this.populateGlossary();
    this.bindEvents();
    this.updateMuteButton();
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = Object.values(GLOSSARY_TERMS)
      .map(
        (t) => `
        <article class="glossary-item">
          <h4>${t.term}</h4>
          <p>${t.plain}</p>
          <p class="glossary-ex">${t.analogy}</p>
        </article>
      `
      )
      .join('');
  }

  private bindEvents(): void {
    // Start Mission
    this.btnStart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playCardChime();
      this.scene.startMission(false);
      this.showTutorialCard(0);
    });

    this.btnStartSandbox.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playCardChime();
      this.scene.startMission(true);
      this.mascotDismissed = true;
      this.mascotCard.classList.add('hidden');
      this.btnMascotReopen.classList.remove('hidden');
    });

    // Top tools
    this.btnToolSeat.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playUiClick();
      this.scene.setToolMode('seat');
    });

    this.btnToolRuler.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playUiClick();
      this.scene.setToolMode(this.lastSnapshot?.toolMode === 'ruler' ? 'seat' : 'ruler');
    });

    this.btnRulerCancel.addEventListener('click', () => {
      this.audio.playUiClick();
      this.scene.setToolMode('seat');
    });

    this.btnToggleArrows.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playUiClick();
      this.scene.toggleArrows();
    });

    this.btnGlossary.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playUiClick();
      this.glossaryModal.classList.remove('hidden');
    });

    this.btnGlossaryClose.addEventListener('click', () => {
      this.audio.playUiClick();
      this.glossaryModal.classList.add('hidden');
    });

    this.btnChartToggle.addEventListener('click', () => {
      this.audio.playUiClick();
      this.hubblePanel.classList.toggle('mobile-open');
    });

    this.btnChartClose.addEventListener('click', () => {
      this.audio.playUiClick();
      this.hubblePanel.classList.remove('mobile-open');
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.toggleMute();
      this.updateMuteButton();
    });

    // Bottom expansion controls
    this.btnPlayPause.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playUiClick();
      this.scene.setExpanding(!(this.lastSnapshot?.isExpanding ?? false));
    });

    this.btnStepExpand.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.scene.stepExpansion();
    });

    this.btnResetScale.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playUiClick();
      this.scene.setExpanding(false);
      this.scene.setScaleFactor(1.0, false);
    });

    this.sliderScale.addEventListener('pointerdown', () => {
      this.isDraggingScale = true;
      this.audio.unlockAndStartBgm();
    });
    this.sliderScale.addEventListener('pointerup', () => {
      this.isDraggingScale = false;
    });
    this.sliderScale.addEventListener('input', () => {
      this.scene.setExpanding(false);
      this.scene.setScaleFactor(parseFloat(this.sliderScale.value), true);
    });

    // Sandbox controls
    this.sliderHubble.addEventListener('input', () => {
      this.scene.setHubbleRate(parseFloat(this.sliderHubble.value));
    });

    this.btnToolAdd.addEventListener('click', () => {
      this.audio.playUiClick();
      this.scene.setToolMode(this.lastSnapshot?.toolMode === 'add_galaxy' ? 'seat' : 'add_galaxy');
    });

    this.btnSandboxReset.addEventListener('click', () => {
      this.audio.playUiClick();
      this.scene.resetSandboxGrid();
    });

    this.btnViewCert.addEventListener('click', () => {
      this.audio.playCardChime();
      this.openCertificate();
    });

    // Mascot comic card
    this.btnMascotClose.addEventListener('click', () => {
      this.audio.playUiClick();
      this.mascotDismissed = true;
      this.mascotCard.classList.add('hidden');
      this.btnMascotReopen.classList.remove('hidden');
    });

    this.btnMascotAction.addEventListener('click', () => {
      this.audio.playUiClick();
      if (this.activeCardIndex === 2) {
        // Helpful shortcut: activates Laser Ruler right away!
        this.scene.setToolMode('ruler');
      }
      this.mascotDismissed = true;
      this.mascotCard.classList.add('hidden');
      this.btnMascotReopen.classList.remove('hidden');
    });

    this.btnMascotReopen.addEventListener('click', () => {
      this.audio.playCardChime();
      this.mascotDismissed = false;
      this.showTutorialCard(this.activeCardIndex);
    });

    // Certificate modal
    this.btnEnterSandbox.addEventListener('click', () => {
      this.audio.playUiClick();
      this.certModal.classList.add('hidden');
      this.scene.enterSandboxMode();
    });

    this.btnReplayMission.addEventListener('click', () => {
      this.audio.playUiClick();
      this.certModal.classList.add('hidden');
      this.scene.resetMission();
      this.showTutorialCard(0);
    });

    // Glossary term tooltip chips (event delegation)
    document.addEventListener('click', (ev) => {
      const target = ev.target as HTMLElement | null;
      const chip = target?.closest<HTMLElement>('[data-term]');
      if (chip) {
        const termId = chip.dataset.term;
        if (termId && GLOSSARY_TERMS[termId]) {
          this.audio.playUiClick();
          this.openTermPopover(termId);
        }
      }
    });

    this.btnPopoverClose.addEventListener('click', () => {
      this.audio.playUiClick();
      this.termPopover.classList.add('hidden');
    });

    this.termPopover.addEventListener('click', (ev) => {
      if (ev.target === this.termPopover) {
        this.audio.playUiClick();
        this.termPopover.classList.add('hidden');
      }
    });

    // Bus subscriptions
    this.bus.on('state:update', (snap: GameSnapshot) => this.renderState(snap));
    this.bus.on('tutorial:advance', (stepIdx: number) => {
      this.audio.playCardChime();
      this.showTutorialCard(stepIdx);
    });
    this.bus.on('master:unlocked', () => {
      this.audio.playBadgeFanfare();
      this.openCertificate();
    });
    this.bus.on('sfx:seatShift', () => this.audio.playSeatShift());
    this.bus.on('sfx:laserPing', () => this.audio.playLaserPing());
    this.bus.on('sfx:expandTick', () => this.audio.playExpandTick());
    this.bus.on('sfx:cardChime', () => this.audio.playCardChime());
    this.bus.on('sfx:click', () => this.audio.playUiClick());
  }

  private openTermPopover(termId: string): void {
    const t = GLOSSARY_TERMS[termId];
    if (!t) return;
    this.popoverTitle.textContent = t.term;
    this.popoverPlain.textContent = t.plain;
    this.popoverAnalogy.textContent = t.analogy;
    this.termPopover.classList.remove('hidden');
  }

  private showTutorialCard(index: number): void {
    const clamped = Math.max(0, Math.min(TUTORIAL_CARDS.length - 1, index));
    this.activeCardIndex = clamped;
    const card = TUTORIAL_CARDS[clamped];

    (Object.keys(this.mascotImgs) as MascotExpression[]).forEach((key) => {
      this.mascotImgs[key].classList.toggle('hidden', key !== card.expression);
    });
    this.mascotStepBadge.textContent = card.stepBadge;
    this.mascotTitle.textContent = card.title;
    this.mascotText.textContent = card.text;
    this.mascotGoal.textContent = card.goal;
    this.btnMascotAction.textContent = card.actionLabel;

    this.mascotChips.innerHTML = card.terms
      .map((id) => {
        const t = GLOSSARY_TERMS[id];
        return t ? `<button class="chip-term" data-term="${id}" type="button">💡 ${t.term}</button>` : '';
      })
      .join('');

    this.mascotDismissed = false;
    this.mascotCard.classList.remove('hidden');
    this.btnMascotReopen.classList.add('hidden');
  }

  private openCertificate(): void {
    const snap = this.lastSnapshot;
    if (snap) {
      this.certStatSeats.textContent = `${snap.visitedCoreCount} / ${snap.totalCoreCount}`;
      this.certStatMeasures.textContent = `${snap.measurements.length}`;
    }
    this.certModal.classList.remove('hidden');
  }

  private updateMuteButton(): void {
    const muted = this.audio.isMuted();
    this.btnMute.innerHTML = muted
      ? `<svg class="tool-svg" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 8v4h3.5L11 16V4L6.5 8H3z"/><path d="M14 8l4 4M18 8l-4 4"/></svg>`
      : `<svg class="tool-svg" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 8v4h3.5L11 16V4L6.5 8H3z"/><path d="M14 7.5a4 4 0 0 1 0 5M16.2 5.3a7 7 0 0 1 0 9.4"/></svg>`;
    this.btnMute.setAttribute('aria-label', muted ? 'Unmute Sound' : 'Mute Sound');
  }

  private renderState(snap: GameSnapshot): void {
    this.lastSnapshot = snap;

    // Title vs Gameplay visibility
    if (snap.screen === 'title') {
      this.titleOverlay.classList.remove('hidden');
      this.gameplayHud.classList.add('hidden');
      this.btnStartSandbox.classList.toggle('hidden', !snap.masterUnlocked);
      return;
    }

    this.titleOverlay.classList.add('hidden');
    this.gameplayHud.classList.remove('hidden');

    // Current Observer Seat name
    const seat = snap.galaxies.find((g) => g.id === snap.observerSeatId) ?? snap.galaxies[0];
    this.hudSeatName.textContent = seat.name;
    this.hudSeatName.style.color = seat.colorHex;

    // 5 Core Galaxy Seat Pills (clickable to jump directly too!)
    const coreGalaxies = snap.galaxies.filter((g) => g.isCore);
    this.seatPills.innerHTML = coreGalaxies
      .map((g) => {
        const cls = [
          'seat-pill',
          g.visited ? 'visited' : '',
          g.id === snap.observerSeatId ? 'current' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return `<button class="${cls}" data-seat-id="${g.id}" type="button" title="Jump to ${g.name}">
          <span class="dot" style="background:${g.colorHex}"></span>
          <span class="pill-name">${g.shortName}</span>
        </button>`;
      })
      .join('');

    this.seatPills.querySelectorAll<HTMLButtonElement>('[data-seat-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.seatId;
        if (id) {
          this.audio.unlockAndStartBgm();
          this.scene.selectSeat(id);
        }
      });
    });

    // Measurement counter pill
    const mCount = snap.measurements.length;
    this.hudMeasureCount.textContent = mCount >= 3 ? `${mCount} ✓` : `${mCount}/3`;
    this.hudMeasurePill.classList.toggle('complete', mCount >= 3);

    // Tool buttons
    this.btnToolSeat.classList.toggle('active', snap.toolMode === 'seat');
    this.btnToolRuler.classList.toggle('active', snap.toolMode === 'ruler');
    this.btnToolAdd.classList.toggle('active', snap.toolMode === 'add_galaxy');
    this.btnToggleArrows.classList.toggle('active', snap.showArrows);

    // Ruler / Add Galaxy helper banner
    if (snap.toolMode === 'ruler') {
      this.rulerBanner.classList.remove('hidden');
      if (snap.rulerFirstId) {
        const firstG = snap.galaxies.find((g) => g.id === snap.rulerFirstId);
        this.rulerPromptText.textContent = `Laser Ruler: Locked on ${firstG?.shortName ?? 'Galaxy 1'} — click a 2nd galaxy to measure!`;
      } else {
        this.rulerPromptText.textContent = 'Laser Ruler Active: Click any 2 galaxies to measure distance & recession speed';
      }
    } else if (snap.toolMode === 'add_galaxy') {
      this.rulerBanner.classList.remove('hidden');
      this.rulerPromptText.textContent = `Sandbox: Click empty grid space to place a new galaxy (${snap.galaxies.length}/12)`;
    } else {
      this.rulerBanner.classList.add('hidden');
    }

    // Bottom scale controls
    this.btnPlayPause.textContent = snap.isExpanding ? '⏸ Pause' : '▶ Expand';
    this.hudScaleVal.textContent = `${snap.scaleFactor.toFixed(2)}×`;
    if (!this.isDraggingScale) {
      this.sliderScale.value = snap.scaleFactor.toFixed(2);
    }

    // Sandbox bar
    this.sandboxBar.classList.toggle('hidden', !snap.sandboxActive);
    this.hudHVal.textContent = `${Math.round(snap.hubbleRate)}`;
    this.sliderHubble.value = `${Math.round(snap.hubbleRate)}`;

    // Live Hubble Chart & Latest Measurement Readout
    this.chart.render(snap.measurements, snap.hubbleRate);
    const latest = snap.measurements[snap.measurements.length - 1];
    if (latest) {
      this.latestReadout.innerHTML = `
        <div class="readout-pair">${latest.fromName} ↔ ${latest.toName}</div>
        <div class="readout-metrics mono">
          <span>d = ${latest.distanceMly.toFixed(0)} Mly</span>
          <span>v = ${latest.speedKmS.toFixed(0)} km/s</span>
        </div>
        <div class="readout-plain">
          At scale <strong>${latest.scaleAtMeasure.toFixed(2)}×</strong>, space stretching pushes them apart at <strong>${latest.speedKmS.toFixed(0)} km/s</strong>—same speed from every seat!
        </div>
      `;
    } else {
      this.latestReadout.innerHTML =
        '<div class="readout-empty">Use the <strong>Laser Ruler</strong> on any two galaxies to plot a point on the Hubble line!</div>';
    }

    // Keep mascot reopen visible if card dismissed
    if (this.mascotDismissed) {
      this.mascotCard.classList.add('hidden');
      this.btnMascotReopen.classList.remove('hidden');
    }
  }
}
