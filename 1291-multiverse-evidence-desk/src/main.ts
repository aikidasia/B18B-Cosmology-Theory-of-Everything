import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { DeskAudio } from './audio';
import { CASES, GRANT_TIERS, TENURE_GOAL_K, WIZARDS } from './data/cosmologyData';
import { CosmosScene } from './scenes/CosmosScene';
import type {
  AnomalyTarget,
  GameScreen,
  GrantAction,
  InstrumentSliderState,
  MultiverseModelId,
  SaveData,
  TestabilityRating,
} from './types';
import { DeskUI } from './ui/DeskUI';

const SAVE_KEY = 'multiverse_desk_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  bestFundingK: 0,
  casesCompletedTotal: 0,
  highestTierUnlocked: 1,
  tutorialDone: false,
  muted: false,
};

function createInitialSliders(): InstrumentSliderState[] {
  return [
    {
      id: 'cmb',
      name: 'CMB Polarization Filter',
      shortLabel: 'CMB Filter',
      tooltipTerm: 'CMB',
      value: 30,
      targetMin: 38,
      targetMax: 62,
      driftPhase: 0.4,
      driftSpeed: 0.72,
      driftAmplitude: 5.5,
      unlockedAtTier: 1,
      inZone: false,
    },
    {
      id: 'vacuum',
      name: 'Vacuum Decay Calibrator',
      shortLabel: 'Vacuum Cal',
      tooltipTerm: 'False Vacuum',
      value: 72,
      targetMin: 38,
      targetMax: 62,
      driftPhase: 2.1,
      driftSpeed: 0.58,
      driftAmplitude: 5.0,
      unlockedAtTier: 1,
      inZone: false,
    },
    {
      id: 'decoherence',
      name: 'Decoherence Dampener',
      shortLabel: 'Decoherence',
      tooltipTerm: 'Decoherence',
      value: 50,
      targetMin: 38,
      targetMax: 62,
      driftPhase: 4.0,
      driftSpeed: 0.86,
      driftAmplitude: 6.2,
      unlockedAtTier: 2,
      inZone: true,
    },
  ];
}

class MultiverseDeskApp {
  private scene: CosmosScene;
  private phaserGame: Phaser.Game;
  private ui: DeskUI;
  private audio: DeskAudio;

  private saveData: SaveData = { ...DEFAULT_SAVE };
  private screen: GameScreen = 'title';
  private paused = false;

  private rigor = 75;
  private fundingK = 0;
  private tier: 1 | 2 | 3 = 1;
  private caseIndex = 0;
  private casesSolved = 0;
  private signalClarity = 0.55;

  private tutorialActive = false;
  private tutorialStep = 0;
  private shownWizards = new Set<string>();

  private sliders: InstrumentSliderState[] = createInitialSliders();
  private taggedAnomalies = new Set<string>();
  private selectedModel: MultiverseModelId | null = null;
  private selectedTestability: TestabilityRating | null = null;
  private peerReviewChecks = new Map<string, boolean>();
  private selectedGrantAction: GrantAction | null = null;

  private simClock = 0;
  private lastRafMs = 0;
  private driftWarnCooldown = 0;
  private keysHeld = new Set<string>();

  constructor() {
    this.audio = new DeskAudio(false);
    this.scene = new CosmosScene();

    this.ui = new DeskUI({
      onStartGame: (skipTut) => this.startGame(skipTut),
      onSliderInput: (id, val) => this.setSliderValue(id, val, true),
      onSelectModel: (m) => {
        this.selectedModel = m;
        this.refreshSubmitState();
      },
      onSelectTestability: (r) => {
        this.selectedTestability = r;
        this.refreshSubmitState();
      },
      onTogglePeerReview: (itemId, checked) => {
        this.peerReviewChecks.set(itemId, checked);
      },
      onSelectGrantAction: (action) => {
        this.selectedGrantAction = action;
        this.refreshSubmitState();
      },
      onSubmitRuling: () => this.submitRuling(),
      onScannerClick: (cx, cy) => {
        this.audio.unlockAndStartBgm();
        this.scene.handleScannerClick(cx, cy);
      },
      onTutorialAdvance: () => {
        if (this.tutorialActive && this.tutorialStep === 1) {
          this.tutorialStep = 2;
          this.ui.updateTutorial(true, 2);
        }
      },
      onTutorialSkip: () => {
        this.tutorialActive = false;
        this.tutorialStep = 0;
        this.saveData.tutorialDone = true;
        void saveState(SAVE_KEY, this.saveData);
        this.ui.updateTutorial(false, 0);
      },
      onToggleMute: () => {
        const muted = this.audio.toggleMute();
        this.saveData.muted = muted;
        this.ui.setMuteLabel(muted);
        void saveState(SAVE_KEY, this.saveData);
      },
      onRestart: () => this.startGame(true),
      onUiClick: () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
      },
    });

    this.scene.setCallbacks({
      onAnomalyTagged: (anomaly) => this.handleAnomalyTagged(anomaly),
      onReady: () => {
        this.ui.setSceneReady(this.saveData.tutorialDone);
        this.syncScannerRect();
      },
    });

    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#050a18',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [this.scene],
    });

    this.bindKeyboardAndResize();
    this.registerWindowHandle();
    void this.hydrateSave();

    this.lastRafMs = performance.now();
    requestAnimationFrame((now) => this.tickRaf(now));
  }

  private async hydrateSave(): Promise<void> {
    try {
      const loaded = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
      if (loaded && typeof loaded === 'object') {
        this.saveData = {
          ...DEFAULT_SAVE,
          ...loaded,
          bestFundingK: Number.isFinite(loaded.bestFundingK) ? loaded.bestFundingK! : 0,
          casesCompletedTotal: Number.isFinite(loaded.casesCompletedTotal)
            ? loaded.casesCompletedTotal!
            : 0,
          highestTierUnlocked:
            loaded.highestTierUnlocked === 2 || loaded.highestTierUnlocked === 3
              ? loaded.highestTierUnlocked
              : 1,
          tutorialDone: Boolean(loaded.tutorialDone),
          muted: Boolean(loaded.muted),
        };
      }
    } catch {
      this.saveData = { ...DEFAULT_SAVE };
    }

    if (this.saveData.muted) {
      this.audio.toggleMute();
    }
    this.ui.setMuteLabel(this.audio.isMuted());

    registerAutoSave(() => this.saveData, { intervalMs: 12000, key: SAVE_KEY });
  }

  private bindKeyboardAndResize(): void {
    window.addEventListener('resize', () => this.syncScannerRect());
    window.addEventListener('scroll', () => this.syncScannerRect(), true);

    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (this.screen === 'title' && (k === 'enter' || k === ' ')) {
        e.preventDefault();
        this.startGame(false);
        return;
      }
      this.keysHeld.add(k);
    });
    window.addEventListener('keyup', (e) => {
      this.keysHeld.delete(e.key.toLowerCase());
    });

    // Handle WebGL context loss safely
    this.phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  }

  private syncScannerRect(): void {
    const rect = this.ui.getScannerViewportRect();
    this.scene.setScannerRect(rect);
  }

  public startGame(skipTutorial = false): void {
    this.audio.unlockAndStartBgm();
    this.screen = 'playing';
    this.paused = false;
    this.rigor = 75;
    this.fundingK = 0;
    this.tier = 1;
    this.caseIndex = 0;
    this.casesSolved = 0;
    this.shownWizards.clear();
    this.sliders = createInitialSliders();

    this.tutorialActive = !skipTutorial;
    this.tutorialStep = this.tutorialActive ? 1 : 0;

    this.ui.showPlayingUI();
    this.scene.setPlaying(true);
    this.ui.renderSliders(this.sliders, this.tier);
    this.loadCurrentCase();
    this.ui.updateTutorial(this.tutorialActive, this.tutorialStep);
    this.syncHud();

    // Sync scanner rect after DOM layout settles
    requestAnimationFrame(() => this.syncScannerRect());
  }

  private loadCurrentCase(): void {
    const dossier = CASES[this.caseIndex];
    if (!dossier) return;

    this.taggedAnomalies = new Set<string>();
    this.selectedModel = null;
    this.selectedTestability = null;
    this.peerReviewChecks.clear();
    this.selectedGrantAction = null;

    this.ui.renderCase(dossier, this.tier);
    this.scene.setCaseVisuals(dossier.visualizerMode, dossier.anomalies, this.taggedAnomalies);
    this.syncHud();
    requestAnimationFrame(() => this.syncScannerRect());

    // Automatic pop-up explanation wizard for newly introduced models
    if (dossier.wizardTrigger && !this.shownWizards.has(dossier.wizardTrigger)) {
      const topic = WIZARDS[dossier.wizardTrigger];
      if (topic) {
        this.shownWizards.add(dossier.wizardTrigger);
        this.paused = true;
        this.ui.showWizard(topic, () => {
          this.paused = false;
        });
      }
    }
  }

  public setSliderValue(id: InstrumentSliderState['id'], value: number, fromUser = false): void {
    const s = this.sliders.find((item) => item.id === id);
    if (!s) return;
    s.value = Math.max(0, Math.min(100, value));
    s.inZone = s.value >= s.targetMin && s.value <= s.targetMax;
    if (fromUser) {
      this.audio.unlockAndStartBgm();
      this.audio.playSliderTick();
    }
    this.recomputeSignalClarity();
    this.ui.syncSliders(this.sliders, this.signalClarity * 100);

    // Tutorial step 2 check: both Tier-1 sliders in green zone
    if (this.tutorialActive && this.tutorialStep === 2) {
      const activeSliders = this.sliders.filter((item) => item.unlockedAtTier <= this.tier);
      if (activeSliders.every((item) => item.inZone)) {
        this.tutorialStep = 3;
        this.audio.playAnomalyTag();
        this.ui.updateTutorial(true, 3);
      }
    }
  }

  private handleAnomalyTagged(anomaly: AnomalyTarget): void {
    this.audio.playAnomalyTag();
    this.ui.showAnomalyTagged(anomaly.label, anomaly.clueText);

    if (this.tutorialActive && this.tutorialStep === 3) {
      this.tutorialStep = 4;
      this.ui.updateTutorial(true, 4);
    }
    this.refreshSubmitState();
  }

  private refreshSubmitState(): void {
    const dossier = CASES[this.caseIndex];
    if (!dossier) return;

    const needsGrant = this.tier >= 3 && Boolean(dossier.correctGrantAction);
    const ready =
      this.selectedModel !== null &&
      this.selectedTestability !== null &&
      (!needsGrant || this.selectedGrantAction !== null);

    if (!this.selectedModel) {
      this.ui.setSubmitEnabled(false, 'Step 1: Select the matching Multiverse Model.');
    } else if (!this.selectedTestability) {
      this.ui.setSubmitEnabled(false, 'Step 2: Rate its Scientific Testability honestly.');
    } else if (needsGrant && !this.selectedGrantAction) {
      this.ui.setSubmitEnabled(false, 'Step 4: Choose a Grant Chair Funding Decision.');
    } else {
      const scanBonus =
        this.taggedAnomalies.size > 0
          ? 'Anomaly tagged (+bonus rigor) — ready to stamp!'
          : 'Ready to stamp! (Tip: tap the glowing scanner anomaly for bonus rigor)';
      this.ui.setSubmitEnabled(ready, scanBonus);
    }
  }

  private submitRuling(): void {
    const dossier = CASES[this.caseIndex];
    if (!dossier || !this.selectedModel || !this.selectedTestability) return;

    this.audio.unlockAndStartBgm();

    const modelCorrect = this.selectedModel === dossier.correctModel;
    const testabilityCorrect = this.selectedTestability === dossier.correctTestability;

    // Peer review check (Tier 2+)
    let peerReviewScore = 1;
    if (this.tier >= 2 && dossier.peerReviewChecklist && dossier.peerReviewChecklist.length > 0) {
      let matches = 0;
      for (const item of dossier.peerReviewChecklist) {
        const checked = this.peerReviewChecks.get(item.id) ?? false;
        if (checked === item.shouldCheck) matches++;
      }
      peerReviewScore = matches / dossier.peerReviewChecklist.length;
    }

    // Grant evaluation check (Tier 3+)
    let grantCorrect = true;
    if (this.tier >= 3 && dossier.correctGrantAction) {
      grantCorrect = this.selectedGrantAction === dossier.correctGrantAction;
    }

    const coreCorrect = modelCorrect && testabilityCorrect;
    const perfect = coreCorrect && peerReviewScore >= 1 && grantCorrect;
    const scanBonus = this.taggedAnomalies.size > 0 ? 5 : 0;
    const clarityBonus = this.signalClarity >= 0.7 ? 5 : 0;

    let rigorDelta = 0;
    let fundingDeltaK = 0;

    if (perfect) {
      rigorDelta = 12 + scanBonus;
      fundingDeltaK = dossier.grantRewardK + clarityBonus * 4;
      this.audio.playStamp();
    } else if (coreCorrect) {
      rigorDelta = 6 + scanBonus;
      fundingDeltaK = Math.round(dossier.grantRewardK * 0.72);
      this.audio.playStamp();
    } else if (modelCorrect || testabilityCorrect) {
      rigorDelta = -12;
      fundingDeltaK = Math.round(dossier.grantRewardK * 0.25);
      this.audio.playError();
    } else {
      rigorDelta = -24;
      fundingDeltaK = 0;
      this.audio.playError();
    }

    this.rigor = Math.max(0, Math.min(100, this.rigor + rigorDelta));
    this.fundingK += fundingDeltaK;
    this.casesSolved += 1;

    if (this.tutorialActive) {
      this.tutorialActive = false;
      this.tutorialStep = 0;
      this.saveData.tutorialDone = true;
      this.ui.updateTutorial(false, 0);
    }

    this.scene.triggerStampEffect(coreCorrect);
    this.syncHud();

    // Update persistent best stats
    this.saveData.bestFundingK = Math.max(this.saveData.bestFundingK, this.fundingK);
    this.saveData.casesCompletedTotal += 1;

    const prevTier = this.tier;
    if (this.fundingK >= 600) this.tier = 3;
    else if (this.fundingK >= 250) this.tier = 2;

    if (this.tier > this.saveData.highestTierUnlocked) {
      this.saveData.highestTierUnlocked = this.tier;
    }
    void saveState(SAVE_KEY, this.saveData);

    const feedbackTitle = perfect
      ? 'Rigorous Peer-Reviewed Ruling!'
      : coreCorrect
        ? 'Core Ruling Accepted (Minor Workflow Note)'
        : 'Ruling Needs Scientific Revision';

    const takeaway = coreCorrect
      ? `Signal Clarity: ${Math.round(this.signalClarity * 100)}% · Anomalies Tagged: ${this.taggedAnomalies.size}`
      : 'Tip: Check the evidence bullets and tap dotted blue glossary terms to separate proven measurements from speculation.';

    this.paused = true;
    this.ui.showRulingFeedback({
      perfect: coreCorrect,
      title: feedbackTitle,
      body: coreCorrect ? dossier.explanationCorrect : dossier.explanationWrong,
      rigorDelta,
      fundingDeltaK,
      takeaway,
      onClose: () => {
        this.paused = false;
        this.advanceAfterRuling(prevTier);
      },
    });
  }

  private advanceAfterRuling(prevTier: 1 | 2 | 3): void {
    // Check Game Over
    if (this.rigor <= 0) {
      this.screen = 'gameover';
      this.scene.setPlaying(false);
      this.ui.showEndScreen({
        victory: false,
        fundingK: this.fundingK,
        bestFundingK: this.saveData.bestFundingK,
        casesSolved: this.casesSolved,
        rigor: this.rigor,
      });
      return;
    }

    // Check Victory (reached Tenure Goal or completed all 10 cases)
    if (this.fundingK >= TENURE_GOAL_K || this.caseIndex + 1 >= CASES.length) {
      this.screen = 'victory';
      this.audio.playGrant();
      this.scene.triggerGrantCelebration();
      this.scene.setPlaying(false);
      this.ui.showEndScreen({
        victory: true,
        fundingK: this.fundingK,
        bestFundingK: this.saveData.bestFundingK,
        casesSolved: this.casesSolved,
        rigor: this.rigor,
      });
      return;
    }

    // Advance to next case
    this.caseIndex += 1;

    // Check Grant Tier unlock wizard!
    if (this.tier > prevTier) {
      this.audio.playGrant();
      this.scene.triggerGrantCelebration();
      this.ui.renderSliders(this.sliders, this.tier);
      const wizardId = this.tier === 2 ? 'tier2_peer_review' : 'tier3_grant_eval';
      const topic = WIZARDS[wizardId];
      if (topic && !this.shownWizards.has(wizardId)) {
        this.shownWizards.add(wizardId);
        this.paused = true;
        this.ui.showWizard(topic, () => {
          this.paused = false;
          this.loadCurrentCase();
        });
        return;
      }
    }

    this.loadCurrentCase();
  }

  private recomputeSignalClarity(): void {
    const active = this.sliders.filter((s) => s.unlockedAtTier <= this.tier);
    if (active.length === 0) {
      this.signalClarity = 1;
      return;
    }
    let total = 0;
    for (const s of active) {
      const center = (s.targetMin + s.targetMax) * 0.5;
      const halfSpan = (s.targetMax - s.targetMin) * 0.5;
      const dist = Math.abs(s.value - center);
      if (dist <= halfSpan) {
        total += 1;
      } else {
        total += Math.max(0, 1 - (dist - halfSpan) / 36);
      }
    }
    this.signalClarity = total / active.length;
    this.scene.setSignalClarity(this.signalClarity);
  }

  private syncHud(): void {
    this.ui.updateHud({
      rigor: this.rigor,
      fundingK: this.fundingK,
      tier: this.tier,
      caseIndex: this.caseIndex,
      totalCases: CASES.length,
    });
  }

  private stepSimulation(dtSec: number): void {
    if (this.screen !== 'playing' || this.paused) return;

    this.simClock += dtSec;
    this.driftWarnCooldown = Math.max(0, this.driftWarnCooldown - dtSec);

    // Keyboard slider nudges (Q/A, W/S, E/D)
    const keySpeed = 42 * dtSec;
    if (this.keysHeld.has('q') || this.keysHeld.has('arrowright')) {
      this.sliders[0].value = Math.min(100, this.sliders[0].value + keySpeed);
    }
    if (this.keysHeld.has('a') || this.keysHeld.has('arrowleft')) {
      this.sliders[0].value = Math.max(0, this.sliders[0].value - keySpeed);
    }
    if (this.keysHeld.has('w') || this.keysHeld.has('arrowup')) {
      this.sliders[1].value = Math.min(100, this.sliders[1].value + keySpeed);
    }
    if (this.keysHeld.has('s') || this.keysHeld.has('arrowdown')) {
      this.sliders[1].value = Math.max(0, this.sliders[1].value - keySpeed);
    }
    if (this.tier >= 2) {
      if (this.keysHeld.has('e')) {
        this.sliders[2].value = Math.min(100, this.sliders[2].value + keySpeed);
      }
      if (this.keysHeld.has('d')) {
        this.sliders[2].value = Math.max(0, this.sliders[2].value - keySpeed);
      }
    }

    // Active continuous instrument drift (gentle during tutorial, livelier in Tier 2-3)
    const driftScale = this.tutorialActive ? 0.35 : 0.72 + (this.tier - 1) * 0.22;
    let anyOut = false;

    for (const s of this.sliders) {
      if (s.unlockedAtTier > this.tier) continue;
      const wave =
        Math.sin(this.simClock * s.driftSpeed + s.driftPhase) * s.driftAmplitude +
        Math.cos(this.simClock * (s.driftSpeed * 1.63) + s.driftPhase * 0.7) * (s.driftAmplitude * 0.45);
      s.value = Math.max(0, Math.min(100, s.value + wave * driftScale * dtSec));
      s.inZone = s.value >= s.targetMin && s.value <= s.targetMax;
      if (!s.inZone) anyOut = true;
    }

    this.recomputeSignalClarity();
    this.ui.syncSliders(this.sliders, this.signalClarity * 100);

    // Soft drift warning sound if clarity drops low
    if (anyOut && this.signalClarity < 0.42 && this.driftWarnCooldown <= 0 && !this.tutorialActive) {
      this.audio.playDriftWarn();
      this.driftWarnCooldown = 4.5;
    }
  }

  private tickRaf(nowMs: number): void {
    const dtSec = Math.min((nowMs - this.lastRafMs) / 1000, 0.05);
    this.lastRafMs = nowMs;
    this.stepSimulation(dtSec);
    requestAnimationFrame((next) => this.tickRaf(next));
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        const tierInfo = GRANT_TIERS.find((t) => t.tier === self.tier) ?? GRANT_TIERS[0];
        return {
          screen: self.screen,
          score: self.fundingK,
          fundingK: self.fundingK,
          rigor: Math.round(self.rigor),
          tier: self.tier,
          caseIndex: self.caseIndex,
          casesSolved: self.casesSolved,
          signalClarity: Math.round(self.signalClarity * 100),
          tutorialStep: self.tutorialStep,
          tutorialActive: self.tutorialActive,
          taggedAnomalies: self.taggedAnomalies.size,
          lives: Math.max(0, Math.ceil(self.rigor / 25)),
          player: {
            role: 'Frontier-Cosmology Referee',
            tierName: tierInfo.name,
          },
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
          self.scene.stepSimulation(dt);
        }
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      startGame(skipTutorial = false) {
        self.startGame(skipTutorial);
      },
      setSliderValue(id, value) {
        self.setSliderValue(id, value, false);
      },
      openGlossary() {
        self.ui.openGlossary();
      },
    };
  }
}

window.addEventListener('DOMContentLoaded', () => {
  void document.fonts.ready.then(() => {
    new MultiverseDeskApp();
  });
});
