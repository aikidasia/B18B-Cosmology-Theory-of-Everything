import type { SoundController } from '../audio';
import { OBSERVATORIES, OBSERVATORY_MAP } from '../data/scienceData';
import type { GameEngine } from '../gameEngine';
import type { GameStateSnapshot, ScienceConceptCard } from '../types';

export class HudController {
  private engine: GameEngine;
  private sound: SoundController;
  private isCoarsePointer = false;

  // DOM elements
  private topHud = document.getElementById('top-hud')!;
  private middleHud = document.getElementById('middle-hud')!;
  private titleModal = document.getElementById('title-modal')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private titleBest = document.getElementById('title-best')!;

  private hudHours = document.getElementById('hud-hours')!;
  private hudHoursFill = document.getElementById('hud-hours-fill')!;
  private hudRank = document.getElementById('hud-rank')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudSolved = document.getElementById('hud-solved')!;
  private sympDots = [
    document.getElementById('symp-dot-0')!,
    document.getElementById('symp-dot-1')!,
    document.getElementById('symp-dot-2')!,
  ];
  private sympBadge = document.getElementById('symp-badge')!;
  private btnGuide = document.getElementById('btn-guide') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private alertCount = document.getElementById('alert-count')!;
  private alertList = document.getElementById('alert-list')!;
  private flareBanner = document.getElementById('flare-banner')!;
  private maintPanel = document.getElementById('maint-panel')!;
  private maintList = document.getElementById('maint-list')!;

  private tutorialBanner = document.getElementById('tutorial-banner')!;
  private tutStepLabel = document.getElementById('tut-step-label')!;
  private tutStepText = document.getElementById('tut-step-text')!;
  private btnSkipTut = document.getElementById('btn-skip-tut') as HTMLButtonElement;

  private conceptModal = document.getElementById('concept-modal')!;
  private conceptEyebrow = document.getElementById('concept-eyebrow')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptBody = document.getElementById('concept-body')!;
  private conceptRealworld = document.getElementById('concept-realworld')!;
  private btnConceptOk = document.getElementById('btn-concept-ok') as HTMLButtonElement;

  private guideModal = document.getElementById('guide-modal')!;
  private guideGrid = document.getElementById('guide-grid')!;
  private btnGuideClose = document.getElementById('btn-guide-close') as HTMLButtonElement;

  private gameoverModal = document.getElementById('gameover-modal')!;
  private goSummary = document.getElementById('go-summary')!;
  private goScore = document.getElementById('go-score')!;
  private goSolved = document.getElementById('go-solved')!;
  private goChains = document.getElementById('go-chains')!;
  private goRank = document.getElementById('go-rank')!;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  private lastAlertSignature = '';
  private lastMaintSignature = '';

  constructor(engine: GameEngine, sound: SoundController) {
    this.engine = engine;
    this.sound = sound;
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    this.populateFieldGuide();
    this.bindControls();
    this.bindEngineEvents();
    this.syncMuteLabel();
  }

  private populateFieldGuide(): void {
    this.guideGrid.innerHTML = '';
    for (const obs of OBSERVATORIES) {
      const card = document.createElement('div');
      card.className = 'guide-item';
      card.style.borderColor = `${obs.colorHex}55`;
      card.innerHTML = `
        <div class="guide-item-head">
          <span class="guide-item-name" style="color:${obs.colorHex}">${obs.name}</span>
          <span class="wave-tag" style="background:${obs.colorHex}">${obs.wavelengthLabel}</span>
        </div>
        <p>${obs.plainDescription}</p>
      `;
      this.guideGrid.appendChild(card);
    }
  }

  private bindControls(): void {
    const launchShift = () => {
      this.sound.unlockAndStartBgm();
      this.sound.playClick();
      this.engine.startShift(false);
    };

    this.btnStart.addEventListener('click', launchShift);

    this.btnRestart.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.playClick();
      this.gameoverModal.classList.add('hidden');
      this.engine.startShift(true);
    });

    this.btnSkipTut.addEventListener('click', () => {
      this.sound.playClick();
      this.engine.skipTutorial();
    });

    this.btnConceptOk.addEventListener('click', () => {
      this.sound.playClick();
      this.engine.dismissConcept();
    });

    this.btnGuide.addEventListener('click', () => {
      this.sound.playClick();
      this.engine.pause();
      this.guideModal.classList.remove('hidden');
    });

    this.btnGuideClose.addEventListener('click', () => {
      this.sound.playClick();
      this.guideModal.classList.add('hidden');
      this.engine.resume();
    });

    this.btnMute.addEventListener('click', () => {
      this.sound.toggleMute();
      this.syncMuteLabel();
    });

    // Keyboard shortcuts: Enter/Space on title or concept modal, 1-4 to select alerts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        if (this.engine.screen === 'title' && !this.titleModal.classList.contains('hidden')) {
          e.preventDefault();
          launchShift();
        } else if (this.engine.activeConcept) {
          e.preventDefault();
          this.sound.playClick();
          this.engine.dismissConcept();
        }
      } else if (e.key === 'Escape' && !this.guideModal.classList.contains('hidden')) {
        this.guideModal.classList.add('hidden');
        this.engine.resume();
      }
    });
  }

  private bindEngineEvents(): void {
    this.engine.on('state', (snap: GameStateSnapshot) => this.render(snap));
    this.engine.on('alertSpawned', () => this.sound.playAlert());
    this.engine.on('routed', () => this.sound.playRoute());
    this.engine.on('chainStep', () => this.sound.playChain());
    this.engine.on('mysterySolved', () => this.sound.playMystery());
    this.engine.on('flareWarning', () => this.sound.playFlare());
    this.engine.on('solarFlare', () => this.sound.playFlare());
    this.engine.on('repairStarted', () => this.sound.playClick());
    this.engine.on('repairComplete', () => this.sound.playRepair());
    this.engine.on('symposiumStart', () => this.sound.playSymposium());
    this.engine.on('errorSfx', () => this.sound.playError());

    this.engine.on('concept', (card: ScienceConceptCard | null) => {
      if (!card) {
        this.conceptModal.classList.add('hidden');
        return;
      }
      this.conceptEyebrow.textContent = card.eyebrow;
      this.conceptTitle.textContent = card.title;
      this.conceptBody.textContent = card.body;
      this.conceptRealworld.textContent = card.realWorld;
      this.conceptModal.classList.remove('hidden');
    });

    this.engine.on('gameOver', (snap: GameStateSnapshot) => {
      this.goScore.textContent = String(snap.score);
      this.goSolved.textContent = String(snap.mysteriesSolved);
      this.goChains.textContent = String(snap.chainsCompleted);
      this.goRank.textContent = snap.rank;
      this.goSummary.textContent =
        snap.mysteriesSolved > 0
          ? `Great coordination! Your fleet cracked ${snap.mysteriesSolved} cosmic ${
              snap.mysteriesSolved === 1 ? 'mystery' : 'mysteries'
            } across multiple wavelengths.`
          : 'Your observation-hour budget ran out. Link multi-messenger alerts in chains to earn hours back!';
      this.gameoverModal.classList.remove('hidden');
    });
  }

  private syncMuteLabel(): void {
    this.btnMute.textContent = this.sound.isMuted() ? 'SFX Off' : 'SFX On';
  }

  public render(snap: GameStateSnapshot): void {
    const isPlaying = snap.screen === 'playing';
    this.titleModal.classList.toggle('hidden', snap.screen !== 'title');
    this.topHud.classList.toggle('hidden', !isPlaying);
    this.middleHud.classList.toggle('hidden', !isPlaying);

    if (snap.screen === 'title') {
      this.titleBest.textContent =
        snap.highScore > 0
          ? `Best Shift: ${snap.highScore} pts · Interactive Tutorial Included`
          : 'Interactive Tutorial Included · K–12 Space Science Strategy';
      return;
    }

    // Top HUD counters
    this.hudHours.textContent = `${snap.hours.toFixed(1)} / ${snap.maxHours}h`;
    const pct = Math.max(0, Math.min(100, (snap.hours / snap.maxHours) * 100));
    this.hudHoursFill.style.width = `${pct}%`;
    this.hudHoursFill.classList.toggle('warn', pct <= 40 && pct > 20);
    this.hudHoursFill.classList.toggle('crit', pct <= 20);

    this.hudRank.textContent = snap.rank;
    this.hudScore.textContent = String(snap.score);
    this.hudSolved.textContent = String(snap.mysteriesSolved);

    // Symposium dots & active badge
    for (let i = 0; i < 3; i++) {
      this.sympDots[i].classList.toggle('filled', i < snap.symposiumProgress || snap.symposiumActive);
    }
    if (snap.symposiumActive) {
      this.sympBadge.classList.remove('hidden');
      this.sympBadge.textContent = `2× SPEED ${snap.symposiumTimeLeft}s`;
    } else {
      this.sympBadge.classList.add('hidden');
    }

    // Flare Warning banner
    if (snap.flareWarningTime > 0) {
      this.flareBanner.classList.remove('hidden');
      this.flareBanner.textContent = `SOLAR FLARE IN ${snap.flareWarningTime}s! Optical & IR at risk (Chandra & LISA immune)`;
    } else {
      this.flareBanner.classList.add('hidden');
    }

    // Tutorial Coach Banner
    const verb = this.isCoarsePointer ? 'Tap' : 'Click';
    if (snap.tutorial.active && isPlaying) {
      this.tutorialBanner.classList.remove('hidden');
      if (snap.tutorial.step === 1) {
        this.tutStepLabel.textContent = 'Interactive Tutorial · Step 1 of 3';
        this.tutStepText.textContent = `${verb} the incoming "Supernova Shockwave" alert in the Cosmic Alerts panel to inspect its wavelength.`;
      } else if (snap.tutorial.step === 2) {
        this.tutStepLabel.textContent = 'Interactive Tutorial · Step 2 of 3';
        this.tutStepText.textContent = `Now ${verb.toLowerCase()} the glowing VERA RUBIN observatory on the star-hub to route this wide-field sky alert (-3h).`;
      } else {
        this.tutStepLabel.textContent = 'Interactive Tutorial · Step 3 of 3';
        this.tutStepText.textContent = `Awesome! When Vera Rubin finishes, ${verb.toLowerCase()} the linked follow-up alert and route it to HUBBLE to complete a Multi-Messenger Chain (+11h)!`;
      }
    } else {
      this.tutorialBanner.classList.add('hidden');
    }

    this.renderAlertFeed(snap);
    this.renderMaintenanceQueue(snap);
  }

  private renderAlertFeed(snap: GameStateSnapshot): void {
    const openAlerts = this.engine.alerts.filter((a) => !a.assigned);
    this.alertCount.textContent = `${openAlerts.length} Active`;

    // Build lightweight signature to avoid unnecessary DOM rebuilds every frame
    const sig =
      openAlerts
        .map(
          (a) =>
            `${a.id}:${a.id === snap.selectedAlertId ? 1 : 0}:${Math.floor(a.timeRemaining)}`,
        )
        .join('|') || 'empty';

    if (sig === this.lastAlertSignature) return;
    this.lastAlertSignature = sig;

    if (openAlerts.length === 0) {
      this.alertList.innerHTML =
        '<div class="empty-feed">Observatories scanning… new cosmic alerts incoming.</div>';
      return;
    }

    const frag = document.createDocumentFragment();
    for (const alert of openAlerts) {
      const obs = OBSERVATORY_MAP[alert.targetObservatory];
      const selected = alert.id === snap.selectedAlertId;
      const timerPct = Math.max(0, Math.min(100, (alert.timeRemaining / alert.maxTime) * 100));
      const urgent = alert.timeRemaining <= 8 && !snap.tutorial.active;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `alert-card${selected ? ' selected' : ''}${alert.isChainFollowUp ? ' chain-link' : ''}`;
      btn.dataset.alertId = alert.id;
      btn.innerHTML = `
        <div class="alert-top">
          <span class="wave-tag" style="background:${obs.colorHex}">${obs.shortName} · ${obs.signalShort}</span>
          <span class="cost-tag">-${alert.hourCost}h</span>
        </div>
        <div class="alert-mystery">${alert.mysteryName}</div>
        <div class="alert-desc">${alert.alertTitle}</div>
        <div class="alert-footer">
          <span class="${alert.isChainFollowUp ? 'chain-badge' : ''}">
            ${alert.isChainFollowUp ? 'CHAIN LINK' : 'NEW ALERT'} · Step ${alert.stepIndex + 1}/${alert.totalSteps}
          </span>
          <span>${snap.tutorial.active && snap.tutorial.step < 3 ? 'TUTORIAL' : `${Math.ceil(alert.timeRemaining)}s`}</span>
        </div>
        <div class="alert-timer-track">
          <div class="alert-timer-fill${urgent ? ' urgent' : ''}" style="width:${timerPct}%"></div>
        </div>
      `;
      btn.addEventListener('click', () => {
        this.sound.playClick();
        this.engine.selectAlert(alert.id);
      });
      frag.appendChild(btn);
    }

    this.alertList.innerHTML = '';
    this.alertList.appendChild(frag);
  }

  private renderMaintenanceQueue(snap: GameStateSnapshot): void {
    const affected = OBSERVATORIES.map((cfg) => ({
      cfg,
      rt: this.engine.observatories[cfg.id],
    })).filter(({ rt }) => rt.status === 'blinded' || rt.status === 'repairing');

    if (affected.length === 0) {
      this.maintPanel.classList.add('hidden');
      this.lastMaintSignature = '';
      return;
    }

    this.maintPanel.classList.remove('hidden');
    const sig = affected
      .map(
        ({ cfg, rt }) =>
          `${cfg.id}:${rt.status}:${Math.floor(rt.repairProgress * 20)}:${snap.hours >= 4 ? 1 : 0}`,
      )
      .join('|');
    if (sig === this.lastMaintSignature) return;
    this.lastMaintSignature = sig;

    const frag = document.createDocumentFragment();
    for (const { cfg, rt } of affected) {
      const row = document.createElement('div');
      row.className = 'maint-row';

      if (rt.status === 'blinded') {
        row.innerHTML = `
          <div>
            <div class="maint-name">${cfg.name}</div>
            <div class="maint-status">Blinded by Solar Flare</div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'repair-btn';
        btn.textContent = 'REPAIR (-4h)';
        btn.disabled = snap.hours < 4;
        btn.addEventListener('click', () => {
          this.engine.repairObservatory(cfg.id);
        });
        row.appendChild(btn);
      } else {
        const pct = Math.round(rt.repairProgress * 100);
        row.innerHTML = `
          <div style="width:100%;">
            <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
              <span class="maint-name">${cfg.name}</span>
              <span class="maint-status">Restoring ${pct}%</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill warn" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      }
      frag.appendChild(row);
    }

    this.maintList.innerHTML = '';
    this.maintList.appendChild(frag);
  }
}
