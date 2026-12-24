import { formatLifespan, formatZ, MAX_H, MAX_Z, MIN_H, MIN_Z } from '../astrophysics';
import { EPOCHS, getGlossaryEntry, GLOSSARY, TUTORIAL_STEPS, WIZARDS } from '../education';
import { CosmosScene } from '../scenes/CosmosScene';
import { CosmosAudio } from '../audio';
import { SimulationSnapshot } from '../types';

export class HudController {
  private scene: CosmosScene;
  private audio: CosmosAudio;
  private root: HTMLElement;

  // Cached DOM nodes
  private titleOverlay!: HTMLElement;
  private btnStart!: HTMLButtonElement;
  private btnContinue!: HTMLButtonElement;
  private hudLayer!: HTMLElement;

  private epochCodeEl!: HTMLElement;
  private epochNameEl!: HTMLElement;
  private scoreValEl!: HTMLElement;
  private starsValEl!: HTMLElement;
  private btnMute!: HTMLButtonElement;
  private btnGlossary!: HTMLButtonElement;
  private btnReplayTut!: HTMLButtonElement;

  private zSlider!: HTMLInputElement;
  private zValueEl!: HTMLElement;
  private zCapHintEl!: HTMLElement;
  private hSlider!: HTMLInputElement;
  private hValueEl!: HTMLElement;

  private statTempEl!: HTMLElement;
  private statCoolingEl!: HTMLElement;
  private statMassEl!: HTMLElement;
  private statLifeEl!: HTMLElement;
  private statClassEl!: HTMLElement;
  private stabilityBarFill!: HTMLElement;
  private stabilityValEl!: HTMLElement;

  private btnIgnite!: HTMLButtonElement;
  private btnStabilize!: HTMLButtonElement;
  private btnScan!: HTMLButtonElement;
  private btnSeed!: HTMLButtonElement;

  private objectiveBodyEl!: HTMLElement;
  private scanCardEl!: HTMLElement;
  private shockwaveBannerEl!: HTMLElement;

  private tutorialCardEl!: HTMLElement;
  private tutorialTitleEl!: HTMLElement;
  private tutorialTextEl!: HTMLElement;
  private btnSkipTutorial!: HTMLButtonElement;

  private wizardBackdropEl!: HTMLElement;
  private wizardBadgeEl!: HTMLElement;
  private wizardTitleEl!: HTMLElement;
  private wizardLeadEl!: HTMLElement;
  private wizardBulletsEl!: HTMLElement;
  private wizardNoteEl!: HTMLElement;
  private btnWizardCta!: HTMLButtonElement;

  private glossaryBackdropEl!: HTMLElement;
  private glossaryListEl!: HTMLElement;
  private btnCloseGlossary!: HTMLButtonElement;

  private vocabPopoverEl!: HTMLElement;
  private vocabTermEl!: HTMLElement;
  private vocabTagEl!: HTMLElement;
  private vocabDefEl!: HTMLElement;
  private vocabAnalogyEl!: HTMLElement;

  private lastWizardId: string | null = null;

  constructor(scene: CosmosScene, audio: CosmosAudio, hasSave: boolean) {
    this.scene = scene;
    this.audio = audio;
    const el = document.getElementById('ui-root');
    if (!el) throw new Error('#ui-root not found');
    this.root = el;

    this.bindDom();
    this.populateGlossaryModal();
    this.wireEvents();

    if (hasSave) {
      this.btnContinue.classList.remove('hidden');
    }

    this.scene.eventsBus.on('state_update', (snap: SimulationSnapshot) => {
      this.render(snap);
    });
  }

  private q<T extends HTMLElement>(selector: string): T {
    const node = this.root.querySelector<T>(selector);
    if (!node) throw new Error(`Missing HUD element: ${selector}`);
    return node;
  }

  private bindDom(): void {
    this.titleOverlay = this.q('#title-overlay');
    this.btnStart = this.q('#btn-start');
    this.btnContinue = this.q('#btn-continue');
    this.hudLayer = this.q('#hud-layer');

    this.epochCodeEl = this.q('#epoch-code');
    this.epochNameEl = this.q('#epoch-name');
    this.scoreValEl = this.q('#score-val');
    this.starsValEl = this.q('#stars-val');
    this.btnMute = this.q('#btn-mute');
    this.btnGlossary = this.q('#btn-glossary');
    this.btnReplayTut = this.q('#btn-replay-tutorial');

    this.zSlider = this.q('#metallicity-slider');
    this.zValueEl = this.q('#z-value');
    this.zCapHintEl = this.q('#z-cap-hint');
    this.hSlider = this.q('#hydrogen-slider');
    this.hValueEl = this.q('#h-value');

    this.statTempEl = this.q('#stat-temp');
    this.statCoolingEl = this.q('#stat-cooling');
    this.statMassEl = this.q('#stat-mass');
    this.statLifeEl = this.q('#stat-life');
    this.statClassEl = this.q('#stat-class');
    this.stabilityBarFill = this.q('#stability-fill');
    this.stabilityValEl = this.q('#stability-val');

    this.btnIgnite = this.q('#btn-ignite');
    this.btnStabilize = this.q('#btn-stabilize');
    this.btnScan = this.q('#btn-scan');
    this.btnSeed = this.q('#btn-seed');

    this.objectiveBodyEl = this.q('#objective-body');
    this.scanCardEl = this.q('#scan-result-card');
    this.shockwaveBannerEl = this.q('#shockwave-banner');

    this.tutorialCardEl = this.q('#tutorial-card');
    this.tutorialTitleEl = this.q('#tutorial-title');
    this.tutorialTextEl = this.q('#tutorial-text');
    this.btnSkipTutorial = this.q('#btn-skip-tutorial');

    this.wizardBackdropEl = this.q('#wizard-backdrop');
    this.wizardBadgeEl = this.q('#wizard-badge');
    this.wizardTitleEl = this.q('#wizard-title');
    this.wizardLeadEl = this.q('#wizard-lead');
    this.wizardBulletsEl = this.q('#wizard-bullets');
    this.wizardNoteEl = this.q('#wizard-note');
    this.btnWizardCta = this.q('#btn-wizard-cta');

    this.glossaryBackdropEl = this.q('#glossary-backdrop');
    this.glossaryListEl = this.q('#glossary-list');
    this.btnCloseGlossary = this.q('#btn-close-glossary');

    this.vocabPopoverEl = this.q('#vocab-popover');
    this.vocabTermEl = this.q('#vocab-term');
    this.vocabTagEl = this.q('#vocab-tag');
    this.vocabDefEl = this.q('#vocab-def');
    this.vocabAnalogyEl = this.q('#vocab-analogy');

    this.zSlider.min = String(MIN_Z);
    this.zSlider.max = String(MAX_Z);
    this.zSlider.step = '0.0005';

    this.hSlider.min = String(MIN_H);
    this.hSlider.max = String(MAX_H);
    this.hSlider.step = '0.005';
  }

  private populateGlossaryModal(): void {
    this.glossaryListEl.innerHTML = '';
    for (const item of GLOSSARY) {
      const card = document.createElement('div');
      card.className = 'glossary-item';
      card.innerHTML = `
        <div class="glossary-item-head">
          <span class="glossary-term">${item.term}</span>
          <span class="glossary-tag">${item.shortTag}</span>
        </div>
        <p class="glossary-def">${item.definition}</p>
        <p class="glossary-analogy"><strong>Everyday Analogy:</strong> ${item.analogy}</p>
      `;
      this.glossaryListEl.appendChild(card);
    }
  }

  private wireEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.scene.startNewGame(false);
    });

    this.btnContinue.addEventListener('click', () => {
      this.scene.startNewGame(true);
    });

    this.zSlider.addEventListener('input', () => {
      this.scene.setMetallicity(parseFloat(this.zSlider.value));
    });

    this.hSlider.addEventListener('input', () => {
      this.scene.setHydrogenRatio(parseFloat(this.hSlider.value));
    });

    this.btnIgnite.addEventListener('click', () => this.scene.igniteStar());
    this.btnStabilize.addEventListener('click', () => this.scene.stabilizeCloud());
    this.btnScan.addEventListener('click', () => this.scene.triggerHabitableScan());
    this.btnSeed.addEventListener('click', () => this.scene.triggerSeedNebula());

    this.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
      this.btnMute.classList.toggle('muted', muted);
    });

    this.btnGlossary.addEventListener('click', () => {
      this.audio.playUiClick();
      this.glossaryBackdropEl.classList.remove('hidden');
      this.hudLayer.classList.add('modal-open');
    });

    this.btnCloseGlossary.addEventListener('click', () => {
      this.audio.playUiClick();
      this.glossaryBackdropEl.classList.add('hidden');
      this.hudLayer.classList.remove('modal-open');
    });

    this.glossaryBackdropEl.addEventListener('click', (e) => {
      if (e.target === this.glossaryBackdropEl) {
        this.glossaryBackdropEl.classList.add('hidden');
        this.hudLayer.classList.remove('modal-open');
      }
    });

    this.btnReplayTut.addEventListener('click', () => {
      this.scene.replayTutorial();
    });

    this.btnSkipTutorial.addEventListener('click', () => {
      this.scene.skipTutorial();
    });

    this.btnWizardCta.addEventListener('click', () => {
      this.scene.dismissWizard();
    });

    // Clickable vocabulary terms anywhere inside #ui-root
    this.root.addEventListener('click', (e) => {
      const target = e.target as HTMLElement | null;
      const vocabBtn = target?.closest<HTMLElement>('[data-term]');
      if (vocabBtn) {
        e.stopPropagation();
        const termId = vocabBtn.getAttribute('data-term') || '';
        this.showVocabPopover(termId);
        return;
      }
      if (!target?.closest('#vocab-popover')) {
        this.vocabPopoverEl.classList.add('hidden');
      }
    });

    const closeVocab = this.q<HTMLButtonElement>('#btn-close-vocab');
    closeVocab.addEventListener('click', () => {
      this.vocabPopoverEl.classList.add('hidden');
    });
  }

  private showVocabPopover(termId: string): void {
    const entry = getGlossaryEntry(termId);
    if (!entry) return;
    this.audio.playUiClick();
    this.vocabTermEl.textContent = entry.term;
    this.vocabTagEl.textContent = entry.shortTag;
    this.vocabDefEl.textContent = entry.definition;
    this.vocabAnalogyEl.textContent = entry.analogy;
    this.vocabPopoverEl.classList.remove('hidden');
  }

  public setSceneReady(): void {
    this.btnStart.disabled = false;
    this.btnContinue.disabled = false;
  }

  private render(snap: SimulationSnapshot): void {
    const onTitle = snap.screen === 'title';
    this.titleOverlay.classList.toggle('hidden', !onTitle);
    this.hudLayer.classList.toggle('hidden', onTitle);

    this.btnMute.textContent = snap.muted ? 'SOUND: OFF' : 'SOUND: ON';
    this.btnMute.classList.toggle('muted', snap.muted);

    if (onTitle) return;

    const epoch = EPOCHS[Math.min(EPOCHS.length - 1, snap.epochIndex)];
    this.epochCodeEl.textContent = snap.sandboxMode ? 'SANDBOX LAB' : epoch.code;
    this.epochNameEl.textContent = snap.sandboxMode ? 'Full Cosmic Range' : epoch.name;
    this.scoreValEl.textContent = String(snap.score);
    this.starsValEl.textContent = String(snap.starsForged);

    // Metallicity slider & cap feedback
    this.zSlider.value = String(snap.metallicity);
    this.zSlider.disabled = snap.phase !== 'nebula' || snap.unlockedMaxZ <= 0;
    this.zValueEl.textContent = `Z = ${formatZ(snap.metallicity)}`;
    if (snap.unlockedMaxZ <= 0) {
      this.zCapHintEl.textContent = 'Pristine Z = 0 (Seed a Titan to unlock C/O dust)';
    } else if (snap.unlockedMaxZ < MAX_Z) {
      this.zCapHintEl.textContent = `Epoch Cap: Z <= ${formatZ(snap.unlockedMaxZ)}`;
    } else {
      this.zCapHintEl.textContent = 'Solar Metallicity Unlocked (up to Z = 0.0200)';
    }

    // H/He slider
    const hPct = Math.round(snap.hydrogenRatio * 100);
    const hePct = Math.max(1, Math.round(snap.metrics.heliumRatio * 100));
    this.hSlider.value = String(snap.hydrogenRatio);
    this.hSlider.disabled = snap.phase !== 'nebula';
    this.hValueEl.textContent = `${hPct}% H / ${hePct}% He`;

    // Real-time astrophysics telemetry
    this.statTempEl.textContent = `${snap.metrics.cloudTempK} K`;
    this.statCoolingEl.textContent = `${snap.metrics.coolingEfficiency}%`;
    this.statMassEl.textContent = `${snap.metrics.starMassSolar.toFixed(1)} M☉`;
    this.statMassEl.style.color = snap.metrics.coreColorCss;
    this.statLifeEl.textContent = formatLifespan(snap.metrics.lifespanMyr);
    this.statClassEl.textContent = snap.metrics.spectralClass;
    this.statClassEl.style.color = snap.metrics.coreColorCss;

    // Cloud stability meter
    this.stabilityBarFill.style.width = `${snap.cloudStability}%`;
    this.stabilityBarFill.classList.toggle('warn', snap.cloudStability < 55);
    this.stabilityValEl.textContent = `${snap.cloudStability}%`;

    // Action button states
    const isNebula = snap.phase === 'nebula';
    const isStar = snap.phase === 'star';
    const scanUnlocked = snap.epochIndex >= 2 || snap.sandboxMode;

    this.btnIgnite.disabled = !isNebula;
    this.btnIgnite.textContent =
      snap.phase === 'collapsing' ? 'COLLAPSING...' : 'IGNITE STAR';

    this.btnStabilize.disabled = !isNebula;
    this.btnStabilize.classList.toggle('alert-pulse', snap.shockwave.active);

    this.btnScan.disabled = !isStar || !scanUnlocked || snap.scanning;
    this.btnScan.classList.toggle('action-ready', isStar && scanUnlocked && !snap.scanResult && !snap.scanning);
    this.btnScan.textContent = !scanUnlocked
      ? 'SCAN (EPOCH III)'
      : snap.scanning
        ? 'SCANNING...'
        : 'SCAN ZONE';

    this.btnSeed.disabled = !isStar;
    this.btnSeed.classList.toggle('action-ready', isStar && (!scanUnlocked || snap.scanResult !== null));
    this.btnSeed.textContent =
      snap.phase === 'supernova'
        ? 'SEEDING...'
        : isStar
          ? `SEED (${Math.round(snap.starAgeFraction * 100)}%)`
          : 'SEED NEBULA';

    // Shockwave alert banner
    this.shockwaveBannerEl.classList.toggle('hidden', !snap.shockwave.active);

    // Objective & Habitable Zone Scan card
    this.objectiveBodyEl.textContent = snap.sandboxMode
      ? 'Free Sandbox Lab: Experiment with Metallicity (Z = 0 to 0.02) and scan any star for rocky planet stability!'
      : epoch.objectiveSummary;

    if (snap.scanResult) {
      this.scanCardEl.classList.remove('hidden');
      this.scanCardEl.classList.toggle('habitable', snap.scanResult.isHabitable);
      this.scanCardEl.innerHTML = `
        <div class="scan-head">
          <span>HABITABLE ZONE SCAN</span>
          <span class="scan-badge ${snap.scanResult.isHabitable ? 'ok' : 'hot'}">${
            snap.scanResult.isHabitable ? 'HABITABLE' : 'UNSTABLE'
          }</span>
        </div>
        <div class="scan-grid">
          <div><small>Zone Range</small><strong>${snap.scanResult.innerAu}–${snap.scanResult.outerAu} AU</strong></div>
          <div><small>Temp Stability</small><strong>${snap.scanResult.tempStabilityPct}%</strong></div>
          <div><small>Rocky Potential</small><strong>${snap.scanResult.rockyPlanetChancePct}%</strong></div>
        </div>
        <p class="scan-verdict">${snap.scanResult.verdict}</p>
      `;
    } else {
      this.scanCardEl.classList.add('hidden');
    }

    // Interactive Tutorial Banner
    const showTut =
      snap.tutorialStepIndex >= 0 &&
      snap.tutorialStepIndex < TUTORIAL_STEPS.length &&
      !snap.activeWizardId;
    this.tutorialCardEl.classList.toggle('hidden', !showTut);
    if (showTut) {
      const step = TUTORIAL_STEPS[snap.tutorialStepIndex];
      this.tutorialTitleEl.textContent = step.title;
      this.tutorialTextEl.textContent = step.instruction;
    }

    // Step-up System Wizard Modal
    if (snap.activeWizardId !== this.lastWizardId) {
      this.lastWizardId = snap.activeWizardId;
      if (snap.activeWizardId && WIZARDS[snap.activeWizardId]) {
        const w = WIZARDS[snap.activeWizardId];
        this.wizardBadgeEl.textContent = w.badge;
        this.wizardTitleEl.textContent = w.title;
        this.wizardLeadEl.textContent = w.lead;
        this.wizardBulletsEl.innerHTML = w.bullets.map((b) => `<li>${b}</li>`).join('');
        this.wizardNoteEl.textContent = w.realWorldNote;
        this.btnWizardCta.textContent = w.ctaLabel;
        this.wizardBackdropEl.classList.remove('hidden');
      } else {
        this.wizardBackdropEl.classList.add('hidden');
      }
    }

    const modalVisible =
      !this.wizardBackdropEl.classList.contains('hidden') ||
      !this.glossaryBackdropEl.classList.contains('hidden');
    this.hudLayer.classList.toggle('modal-open', modalVisible);
  }
}
