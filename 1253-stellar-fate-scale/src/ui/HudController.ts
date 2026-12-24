import { isAudioMuted, playSfx, toggleAudioMute, unlockAndStartBgm } from '../audio';
import {
  clampMass,
  getRemnantForMass,
  getStarVisualProfile,
  MAX_MASS,
  MIN_MASS,
  MISSIONS,
  REMNANT_ORDER,
  REMNANTS,
} from '../data/astrophysics';
import { gameEvents } from '../events';
import type { ObservatoryScene } from '../scenes/ObservatoryScene';
import { bindAutoSave, loadPlayerProgress, savePlayerProgress } from '../storage';
import type { GameMode, GameScreen, GameStateSnapshot, RemnantId, SaveData } from '../types';

interface TutorialStep {
  title: string;
  body: string;
  targetSelector: string;
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'Welcome, Stellar Physicist!',
    body: 'Your mission is to map how massive primordial stars end their lives—from 8 to 300 Solar Masses (M☉). Use the Mass Dial below to choose a star’s starting weight.',
    targetSelector: '#console-panel',
  },
  {
    title: 'Watch the Balance Scale & Budget',
    body: 'Inside every star, outward thermal pressure fights inward gravity. In Mission Mode, each test spends Solar Mass from your budget—so dial smartly to hit every quota!',
    targetSelector: '#mission-strip',
  },
  {
    title: 'Ignite & Chart the Destiny Spectrum',
    body: 'Press IGNITE STAR to trigger the star’s fate! Each new remnant you discover unlocks on the top Destiny Chart with plain-language astrophysics notes. Can you find the 140–250 M☉ Pair-Instability window that leaves ZERO remnant?',
    targetSelector: '#btn-ignite',
  },
];

export class HudController {
  private scene: ObservatoryScene;
  private save: SaveData;
  private screen: GameScreen = 'title';
  private mode: GameMode = 'mission';
  private mass = 12;
  private score = 0;
  private missionIndex = 0;
  private budgetRemaining = MISSIONS[0].budget;
  private missionProgress: Record<RemnantId, number> = {
    white_dwarf: 0,
    neutron_star: 0,
    black_hole: 0,
    pair_instability: 0,
    direct_collapse: 0,
  };
  private lastRemnant: RemnantId | null = null;
  private tutorialStep = -1;
  private pendingMissionResult: 'complete' | 'failed' | null = null;
  private lastTickMass = 12;

  // DOM references
  private titleOverlay!: HTMLElement;
  private hudRoot!: HTMLElement;
  private chartStrip!: HTMLElement;
  private missionStrip!: HTMLElement;
  private missionTitleEl!: HTMLElement;
  private missionQuotasEl!: HTMLElement;
  private budgetTextEl!: HTMLElement;
  private budgetBarFillEl!: HTMLElement;
  private btnModeMission!: HTMLButtonElement;
  private btnModeSandbox!: HTMLButtonElement;
  private btnMute!: HTMLButtonElement;
  private btnGuide!: HTMLButtonElement;
  private btnRetryMission!: HTMLButtonElement;

  private massSlider!: HTMLInputElement;
  private massValueEl!: HTMLElement;
  private tempReadoutEl!: HTMLElement;
  private regimeReadoutEl!: HTMLElement;
  private btnIgnite!: HTMLButtonElement;

  // Modals
  private modalBackdrop!: HTMLElement;
  private discoveryModal!: HTMLElement;
  private missionModal!: HTMLElement;
  private tutorialCard!: HTMLElement;

  constructor(scene: ObservatoryScene, initialSave: SaveData) {
    this.scene = scene;
    this.save = initialSave;
    this.missionIndex = Math.min(MISSIONS.length - 1, initialSave.currentMissionIndex || 0);
    this.score = initialSave.highScore || 0;

    this.cacheDom();
    this.bindEvents();
    this.renderDestinyChart();
    this.loadMission(this.missionIndex, false);
    this.updateMuteButton();
    this.setMassInternal(12, false);

    bindAutoSave(() => ({
      ...this.save,
      highScore: Math.max(this.save.highScore, this.score),
      currentMissionIndex: this.missionIndex,
    }));
  }

  public static async create(scene: ObservatoryScene): Promise<HudController> {
    const save = await loadPlayerProgress();
    return new HudController(scene, save);
  }

  private cacheDom(): void {
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.hudRoot = document.getElementById('hud-root')!;
    this.chartStrip = document.getElementById('destiny-chart')!;
    this.missionStrip = document.getElementById('mission-strip')!;
    this.missionTitleEl = document.getElementById('mission-title')!;
    this.missionQuotasEl = document.getElementById('mission-quotas')!;
    this.budgetTextEl = document.getElementById('budget-text')!;
    this.budgetBarFillEl = document.getElementById('budget-bar-fill')!;
    this.btnModeMission = document.getElementById('btn-mode-mission') as HTMLButtonElement;
    this.btnModeSandbox = document.getElementById('btn-mode-sandbox') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.btnGuide = document.getElementById('btn-guide') as HTMLButtonElement;
    this.btnRetryMission = document.getElementById('btn-retry-inline') as HTMLButtonElement;

    this.massSlider = document.getElementById('mass-slider') as HTMLInputElement;
    this.massValueEl = document.getElementById('mass-value')!;
    this.tempReadoutEl = document.getElementById('temp-readout')!;
    this.regimeReadoutEl = document.getElementById('regime-readout')!;
    this.btnIgnite = document.getElementById('btn-ignite') as HTMLButtonElement;

    this.modalBackdrop = document.getElementById('modal-backdrop')!;
    this.discoveryModal = document.getElementById('discovery-modal')!;
    this.missionModal = document.getElementById('mission-modal')!;
    this.tutorialCard = document.getElementById('tutorial-card')!;
  }

  private bindEvents(): void {
    const startMissionBtn = document.getElementById('btn-start-mission')!;
    const startSandboxBtn = document.getElementById('btn-start-sandbox')!;

    startMissionBtn.addEventListener('click', () => {
      unlockAndStartBgm();
      playSfx('sfx_ui_click');
      this.startGame('mission');
    });

    startSandboxBtn.addEventListener('click', () => {
      unlockAndStartBgm();
      playSfx('sfx_ui_click');
      this.startGame('sandbox');
    });

    this.btnModeMission.addEventListener('click', () => {
      unlockAndStartBgm();
      playSfx('sfx_ui_click');
      this.setMode('mission');
    });

    this.btnModeSandbox.addEventListener('click', () => {
      unlockAndStartBgm();
      playSfx('sfx_ui_click');
      this.setMode('sandbox');
    });

    this.btnMute.addEventListener('click', () => {
      toggleAudioMute();
      this.updateMuteButton();
    });

    this.btnGuide.addEventListener('click', () => {
      unlockAndStartBgm();
      playSfx('sfx_ui_click');
      this.startTutorial();
    });

    this.btnRetryMission.addEventListener('click', () => {
      unlockAndStartBgm();
      playSfx('sfx_ui_click');
      this.loadMission(this.missionIndex, true);
    });

    // Slider input
    this.massSlider.addEventListener('input', () => {
      unlockAndStartBgm();
      const val = parseFloat(this.massSlider.value);
      this.setMassInternal(val, true);
    });

    // Fine-tune buttons
    document.querySelectorAll<HTMLButtonElement>('[data-mass-delta]').forEach((btn) => {
      btn.addEventListener('click', () => {
        unlockAndStartBgm();
        const delta = parseFloat(btn.dataset.massDelta || '0');
        this.setMassInternal(this.mass + delta, true);
      });
    });

    // Ignite button
    this.btnIgnite.addEventListener('click', () => {
      unlockAndStartBgm();
      this.requestIgnite();
    });

    // Keyboard shortcuts (Space/Enter to ignite, Left/Right arrows to dial)
    window.addEventListener('keydown', (e) => {
      if (this.screen !== 'playing') return;
      if (!this.modalBackdrop.classList.contains('hidden')) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.closeAllModals();
        }
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.setMassInternal(this.mass + (e.shiftKey ? 10 : 1), true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.setMassInternal(this.mass - (e.shiftKey ? 10 : 1), true);
      } else if (e.key === ' ' || e.key === 'Enter') {
        if (document.activeElement?.tagName !== 'BUTTON') {
          e.preventDefault();
          this.requestIgnite();
        }
      }
    });

    // Discovery modal close
    document.getElementById('btn-close-discovery')!.addEventListener('click', () => {
      playSfx('sfx_ui_click');
      this.closeAllModals();
      if (this.pendingMissionResult) {
        const res = this.pendingMissionResult;
        this.pendingMissionResult = null;
        this.showMissionModal(res);
      }
    });

    // Mission modal buttons
    document.getElementById('btn-mission-next')!.addEventListener('click', () => {
      playSfx('sfx_ui_click');
      this.closeAllModals();
      if (this.missionIndex + 1 < MISSIONS.length) {
        this.loadMission(this.missionIndex + 1, true);
      } else {
        this.setMode('sandbox');
      }
    });

    document.getElementById('btn-mission-retry')!.addEventListener('click', () => {
      playSfx('sfx_ui_click');
      this.closeAllModals();
      this.loadMission(this.missionIndex, true);
    });

    document.getElementById('btn-mission-sandbox')!.addEventListener('click', () => {
      playSfx('sfx_ui_click');
      this.closeAllModals();
      this.setMode('sandbox');
    });

    // Tutorial buttons
    document.getElementById('btn-tut-next')!.addEventListener('click', () => {
      playSfx('sfx_ui_click');
      this.advanceTutorial();
    });

    document.getElementById('btn-tut-skip')!.addEventListener('click', () => {
      playSfx('sfx_ui_click');
      this.finishTutorial();
    });

    // Listen to simulation completion from Phaser scene
    gameEvents.on('sim:complete', (simMass: number, remnantId: RemnantId) => {
      this.handleSimulationComplete(simMass, remnantId);
    });
  }

  public startGame(mode: GameMode = 'mission'): void {
    this.screen = 'playing';
    this.titleOverlay.classList.add('hidden');
    this.hudRoot.classList.remove('hidden');
    this.setMode(mode);
    gameEvents.emit('state:changed', this.screen);

    if (!this.save.tutorialSeen && mode === 'mission') {
      this.startTutorial();
    }
  }

  public setMode(mode: GameMode): void {
    this.mode = mode;
    this.btnModeMission.classList.toggle('active', mode === 'mission');
    this.btnModeSandbox.classList.toggle('active', mode === 'sandbox');
    this.missionStrip.classList.toggle('sandbox-mode', mode === 'sandbox');
    this.scene.resetToIdle();
    gameEvents.emit('ui:mode-change', mode);

    if (mode === 'mission') {
      this.loadMission(this.missionIndex, false);
    } else {
      this.renderMissionStrip();
      this.scene.setBudgetContext(999, 999, 'sandbox');
      this.updateIgniteButton();
    }
  }

  private loadMission(index: number, resetScene: boolean): void {
    this.missionIndex = Math.max(0, Math.min(MISSIONS.length - 1, index));
    const m = MISSIONS[this.missionIndex];
    this.budgetRemaining = m.budget;
    this.missionProgress = {
      white_dwarf: 0,
      neutron_star: 0,
      black_hole: 0,
      pair_instability: 0,
      direct_collapse: 0,
    };
    this.pendingMissionResult = null;
    if (resetScene) {
      this.scene.resetToIdle();
    }
    this.scene.setBudgetContext(this.budgetRemaining, m.budget, this.mode);
    this.renderMissionStrip();
    this.updateIgniteButton();
  }

  public setMass(mass: number): void {
    this.setMassInternal(mass, false);
  }

  private setMassInternal(mass: number, playTick: boolean): void {
    const next = clampMass(mass);
    if (playTick && Math.abs(next - this.lastTickMass) >= 0.9) {
      playSfx('sfx_tick', { volume: 0.35, rate: 0.9 + (next / MAX_MASS) * 0.35 });
      this.lastTickMass = next;
    }
    this.mass = next;
    this.massSlider.value = String(next);
    this.massValueEl.textContent = `${next.toFixed(1)} M☉`;

    const profile = getStarVisualProfile(next);
    this.tempReadoutEl.textContent = `${profile.tempMK.toLocaleString()} MK`;

    const rem = getRemnantForMass(next);
    const isDiscovered = this.save.discovered.includes(rem.id);
    if (isDiscovered) {
      this.regimeReadoutEl.textContent = rem.shortName;
      this.regimeReadoutEl.style.color = rem.colorHex;
    } else {
      this.regimeReadoutEl.textContent = 'Uncharted Regime';
      this.regimeReadoutEl.style.color = '#94a3b8';
    }

    this.updateChartPointer();
    this.updateIgniteButton();
    gameEvents.emit('ui:mass-change', next);
  }

  public requestIgnite(): void {
    if (this.scene.isSimulating()) return;
    if (this.mode === 'mission' && this.mass > this.budgetRemaining) {
      playSfx('sfx_ui_click', { rate: 0.6 });
      this.budgetTextEl.classList.remove('pulse-error');
      void this.budgetTextEl.offsetWidth;
      this.budgetTextEl.classList.add('pulse-error');
      return;
    }

    // Dismiss tutorial if user hits Ignite on step 3
    if (this.tutorialStep >= 0) {
      this.finishTutorial();
    }

    if (this.mode === 'mission') {
      this.budgetRemaining = Math.max(0, Math.round((this.budgetRemaining - this.mass) * 10) / 10);
      const m = MISSIONS[this.missionIndex];
      this.scene.setBudgetContext(this.budgetRemaining, m.budget, 'mission');
      this.renderMissionStrip();
    }

    this.btnIgnite.disabled = true;
    this.btnIgnite.textContent = 'SIMULATING...';
    gameEvents.emit('ui:ignite');
  }

  private handleSimulationComplete(simMass: number, remnantId: RemnantId): void {
    this.lastRemnant = remnantId;
    this.updateIgniteButton();

    const isNewDiscovery = !this.save.discovered.includes(remnantId);
    if (isNewDiscovery) {
      this.save.discovered.push(remnantId);
      this.score += remnantId === 'pair_instability' ? 500 : 250;
      this.save.highScore = Math.max(this.save.highScore, this.score);
      void savePlayerProgress(this.save);
      this.renderDestinyChart();
      this.setMassInternal(this.mass, false);
      playSfx('sfx_discovery', { volume: 0.8 });
    } else {
      this.score += 50;
    }

    // Check mission quota progress
    let missionOutcome: 'complete' | 'failed' | null = null;
    if (this.mode === 'mission') {
      this.missionProgress[remnantId] = (this.missionProgress[remnantId] || 0) + 1;
      this.renderMissionStrip();

      const m = MISSIONS[this.missionIndex];
      const allMet = m.quotas.every((q) => (this.missionProgress[q.remnantId] || 0) >= q.count);
      if (allMet) {
        missionOutcome = 'complete';
        const efficiencyBonus = Math.round(this.budgetRemaining * 15);
        this.score += 400 + efficiencyBonus;
        if (!this.save.completedMissions.includes(m.id)) {
          this.save.completedMissions.push(m.id);
        }
        this.save.highScore = Math.max(this.save.highScore, this.score);
        this.save.currentMissionIndex = Math.min(MISSIONS.length - 1, this.missionIndex + 1);
        void savePlayerProgress(this.save);
      } else if (this.budgetRemaining < MIN_MASS) {
        // Cannot afford even the smallest 8 M☉ star
        missionOutcome = 'failed';
      } else {
        // Also check if remaining budget is strictly less than minimum mass needed for any unmet quota
        const minNeeded = m.quotas.reduce((sum, q) => {
          const left = Math.max(0, q.count - (this.missionProgress[q.remnantId] || 0));
          return sum + left * REMNANTS[q.remnantId].minMass;
        }, 0);
        if (this.budgetRemaining < minNeeded) {
          missionOutcome = 'failed';
        }
      }
    }

    if (isNewDiscovery) {
      this.pendingMissionResult = missionOutcome;
      this.showDiscoveryModal(remnantId, simMass, true);
    } else if (missionOutcome) {
      this.showMissionModal(missionOutcome);
    }
  }

  private renderDestinyChart(): void {
    this.chartStrip.innerHTML = '';
    for (const id of REMNANT_ORDER) {
      const rem = REMNANTS[id];
      const unlocked = this.save.discovered.includes(id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chart-node ${unlocked ? 'unlocked' : 'locked'}`;
      btn.dataset.remnant = id;
      btn.style.setProperty('--node-color', rem.colorHex);
      btn.title = unlocked ? `${rem.name} (${rem.massRangeLabel}) — Click for Field Notes` : `${rem.massRangeLabel} — Uncharted`;

      btn.innerHTML = `
        <div class="chart-icon-wrap">
          <img src="${rem.iconPath}" alt="${rem.name}" class="chart-icon" />
        </div>
        <div class="chart-meta">
          <span class="chart-name">${unlocked ? rem.shortName : '???'}</span>
          <span class="chart-range">${rem.massRangeLabel}</span>
        </div>
      `;

      btn.addEventListener('click', () => {
        unlockAndStartBgm();
        playSfx('sfx_ui_click');
        if (unlocked) {
          this.showDiscoveryModal(id, null, false);
        } else {
          // Hint: nudge slider to midpoint of that threshold? Let's keep discovery rewarding: show a subtle hint or let player test!
          this.setMassInternal(Math.min(MAX_MASS, Math.round((rem.minMass + Math.min(rem.maxMass, rem.minMass + 15)) * 0.5)), true);
        }
      });

      this.chartStrip.appendChild(btn);
    }
    this.updateChartPointer();
  }

  private updateChartPointer(): void {
    const activeRem = getRemnantForMass(this.mass).id;
    this.chartStrip.querySelectorAll<HTMLElement>('.chart-node').forEach((node) => {
      node.classList.toggle('current-range', node.dataset.remnant === activeRem);
    });
  }

  private renderMissionStrip(): void {
    if (this.mode === 'sandbox') {
      this.missionTitleEl.textContent = 'FREE LAB SANDBOX';
      this.missionQuotasEl.innerHTML = `<span class="sandbox-note">Unlimited Solar Mass • Chart all 5 Stellar Fates (${this.save.discovered.length}/5 Discovered)</span>`;
      this.budgetTextEl.textContent = '∞ M☉';
      this.budgetBarFillEl.style.width = '100%';
      this.budgetBarFillEl.style.background = 'linear-gradient(90deg, #38bdf8, #818cf8)';
      this.btnRetryMission.classList.add('hidden');
      return;
    }

    this.btnRetryMission.classList.remove('hidden');
    const m = MISSIONS[this.missionIndex];
    this.missionTitleEl.textContent = m.title;

    this.missionQuotasEl.innerHTML = m.quotas
      .map((q) => {
        const rem = REMNANTS[q.remnantId];
        const done = Math.min(q.count, this.missionProgress[q.remnantId] || 0);
        const met = done >= q.count;
        return `
          <span class="quota-pill ${met ? 'met' : ''}" style="--pill-color:${rem.colorHex}">
            <span class="quota-dot"></span>
            ${rem.shortName}: ${done}/${q.count}
          </span>
        `;
      })
      .join('');

    const pct = Math.max(0, Math.min(100, (this.budgetRemaining / m.budget) * 100));
    this.budgetTextEl.textContent = `${this.budgetRemaining.toFixed(1)} / ${m.budget} M☉`;
    this.budgetBarFillEl.style.width = `${pct}%`;
    const low = this.mass > this.budgetRemaining;
    this.budgetBarFillEl.style.background = low
      ? 'linear-gradient(90deg, #f43f5e, #fb7185)'
      : 'linear-gradient(90deg, #38bdf8, #fbbf24)';
  }

  private updateIgniteButton(): void {
    if (this.scene.isSimulating()) {
      this.btnIgnite.disabled = true;
      this.btnIgnite.textContent = 'SIMULATING...';
      return;
    }
    const over = this.mode === 'mission' && this.mass > this.budgetRemaining;
    this.btnIgnite.disabled = over;
    this.btnIgnite.classList.toggle('over-budget', over);
    this.btnIgnite.textContent = over ? 'EXCEEDS BUDGET' : 'IGNITE STAR';
  }

  private showDiscoveryModal(remnantId: RemnantId, testedMass: number | null, isNew: boolean): void {
    const rem = REMNANTS[remnantId];
    const badge = document.getElementById('disc-badge')!;
    badge.textContent = isNew ? 'NEW STELLAR FATE DISCOVERED!' : 'OBSERVATORY FIELD NOTES';
    badge.style.color = rem.colorHex;

    (document.getElementById('disc-icon') as HTMLImageElement).src = rem.iconPath;
    document.getElementById('disc-title')!.textContent = rem.name;
    document.getElementById('disc-range')!.textContent =
      testedMass !== null
        ? `Triggered at ${testedMass.toFixed(1)} M☉ • Threshold: ${rem.massRangeLabel}`
        : `Threshold: ${rem.massRangeLabel}`;
    document.getElementById('disc-tagline')!.textContent = rem.tagline;
    document.getElementById('disc-tagline')!.style.color = rem.colorHex;
    document.getElementById('disc-summary')!.textContent = rem.summary;

    const stepsEl = document.getElementById('disc-steps')!;
    stepsEl.innerHTML = rem.howItWorks.map((s) => `<li>${s}</li>`).join('');

    document.getElementById('disc-realworld')!.textContent = rem.realWorldLink;

    const glossEl = document.getElementById('disc-glossary')!;
    glossEl.innerHTML = rem.glossary
      .map((g) => `<div class="gloss-item"><strong>${g.term}:</strong> ${g.definition}</div>`)
      .join('');

    this.discoveryModal.style.setProperty('--accent-color', rem.colorHex);
    this.modalBackdrop.classList.remove('hidden');
    this.discoveryModal.classList.remove('hidden');
    this.missionModal.classList.add('hidden');
  }

  private showMissionModal(outcome: 'complete' | 'failed'): void {
    const m = MISSIONS[this.missionIndex];
    const titleEl = document.getElementById('mm-title')!;
    const bodyEl = document.getElementById('mm-body')!;
    const statsEl = document.getElementById('mm-stats')!;
    const nextBtn = document.getElementById('btn-mission-next') as HTMLButtonElement;

    if (outcome === 'complete') {
      playSfx('sfx_mission_complete', { volume: 0.85 });
      titleEl.textContent =
        this.missionIndex === MISSIONS.length - 1 ? 'ALL MISSIONS MASTERED!' : 'MISSION COMPLETE!';
      titleEl.style.color = '#fbbf24';
      bodyEl.textContent = `You fulfilled every quota for ${m.title} with ${this.budgetRemaining.toFixed(
        1
      )} M☉ still in reserve!`;
      statsEl.innerHTML = `
        <div class="stat-box"><span>Budget Saved</span><strong>${this.budgetRemaining.toFixed(1)} M☉</strong></div>
        <div class="stat-box"><span>Discovered</span><strong>${this.save.discovered.length} / 5</strong></div>
        <div class="stat-box"><span>Score</span><strong>${this.score}</strong></div>
      `;
      nextBtn.classList.remove('hidden');
      nextBtn.textContent =
        this.missionIndex + 1 < MISSIONS.length ? 'NEXT MISSION' : 'ENTER FREE LAB';
    } else {
      titleEl.textContent = 'SOLAR MASS BUDGET DEPLETED';
      titleEl.style.color = '#fda4af';
      bodyEl.textContent = `Not enough Solar Mass remains to complete the remaining quotas. Hint: ${m.hint}`;
      statsEl.innerHTML = `
        <div class="stat-box"><span>Remaining</span><strong>${this.budgetRemaining.toFixed(1)} M☉</strong></div>
        <div class="stat-box"><span>Budget</span><strong>${m.budget} M☉</strong></div>
      `;
      nextBtn.classList.add('hidden');
    }

    this.modalBackdrop.classList.remove('hidden');
    this.missionModal.classList.remove('hidden');
    this.discoveryModal.classList.add('hidden');
  }

  private closeAllModals(): void {
    this.modalBackdrop.classList.add('hidden');
    this.discoveryModal.classList.add('hidden');
    this.missionModal.classList.add('hidden');
  }

  private startTutorial(): void {
    this.tutorialStep = 0;
    this.renderTutorialStep();
  }

  private advanceTutorial(): void {
    this.tutorialStep++;
    if (this.tutorialStep >= TUTORIAL_STEPS.length) {
      this.finishTutorial();
    } else {
      this.renderTutorialStep();
    }
  }

  private finishTutorial(): void {
    this.tutorialStep = -1;
    this.tutorialCard.classList.add('hidden');
    document.querySelectorAll('.tut-highlight').forEach((el) => el.classList.remove('tut-highlight'));
    if (!this.save.tutorialSeen) {
      this.save.tutorialSeen = true;
      void savePlayerProgress(this.save);
    }
  }

  private renderTutorialStep(): void {
    const step = TUTORIAL_STEPS[this.tutorialStep];
    if (!step) return;
    document.querySelectorAll('.tut-highlight').forEach((el) => el.classList.remove('tut-highlight'));
    const target = document.querySelector(step.targetSelector);
    if (target) target.classList.add('tut-highlight');

    document.getElementById('tut-step-badge')!.textContent = `STEP ${this.tutorialStep + 1} OF ${TUTORIAL_STEPS.length}`;
    document.getElementById('tut-title')!.textContent = step.title;
    document.getElementById('tut-body')!.textContent = step.body;
    document.getElementById('btn-tut-next')!.textContent =
      this.tutorialStep === TUTORIAL_STEPS.length - 1 ? 'GOT IT!' : 'NEXT';
    this.tutorialCard.classList.remove('hidden');
  }

  private updateMuteButton(): void {
    const muted = isAudioMuted();
    this.btnMute.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
    this.btnMute.classList.toggle('muted', muted);
  }

  public getSnapshot(): GameStateSnapshot {
    const rem = getRemnantForMass(this.mass);
    const m = MISSIONS[this.missionIndex];
    return {
      screen: this.screen,
      mode: this.mode,
      score: this.score,
      lives: 1,
      mass: this.mass,
      missionIndex: this.missionIndex,
      budgetRemaining: this.mode === 'mission' ? this.budgetRemaining : 999,
      budgetTotal: this.mode === 'mission' ? m.budget : 999,
      isSimulating: this.scene.isSimulating(),
      discoveredCount: this.save.discovered.length,
      lastRemnant: this.lastRemnant,
      player: {
        mass: this.mass,
        remnant: rem.id,
        tiltAngle: Math.round(this.scene.getTiltAngle() * 1000) / 1000,
      },
    };
  }
}
