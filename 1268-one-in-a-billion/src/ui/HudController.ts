import { EPOCHS, EXPLANATIONS, GLOSSARY_ENTRIES, TUTORIAL_STEPS } from '../content';
import { CosmologySim } from '../simulation';
import { EpochConfig } from '../types';

export interface HudActions {
  onStartGame: () => void;
  onNextEpoch: () => void;
  onRetryEpoch: () => void;
  onStartSandbox: () => void;
  onTriggerCp: () => void;
  onTriggerCoolant: () => void;
  onToggleMute: () => boolean;
  onUiClick: () => void;
  onSkipBriefingsChange: (skip: boolean) => void;
}

export class HudController {
  private sim: CosmologySim;
  private actions: HudActions;
  private skipBriefings = false;
  private isTouch = false;
  private toastTimer: number | null = null;
  private modalOpen = false;
  private currentExplanationId: string | null = null;
  private resultMode: 'epoch' | 'victory' | 'gameover' = 'epoch';

  // DOM references
  private titleOverlay = document.getElementById('title-overlay')!;
  private hudTop = document.getElementById('hud-top')!;
  private hudMid = document.getElementById('hud-mid')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private tutorialBanner = document.getElementById('tutorial-banner')!;
  private explanationModal = document.getElementById('explanation-modal')!;
  private glossaryModal = document.getElementById('glossary-modal')!;
  private resultModal = document.getElementById('result-modal')!;
  private toastBanner = document.getElementById('toast-banner')!;

  private spectroCanvas = document.getElementById('spectrograph-canvas') as HTMLCanvasElement;
  private spectroCtx = this.spectroCanvas.getContext('2d');

  constructor(sim: CosmologySim, actions: HudActions, initialSkipBriefings = false) {
    this.sim = sim;
    this.actions = actions;
    this.skipBriefings = initialSkipBriefings;
    this.isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    this.populateGlossary();
    this.applyDeviceCopy();
    this.bindEvents();
  }

  private applyDeviceCopy(): void {
    const subLeft = document.getElementById('sub-trim-left');
    const subRight = document.getElementById('sub-trim-right');
    const subCool = document.getElementById('sub-coolant');
    const subCp = document.getElementById('sub-cp');

    if (this.isTouch) {
      if (subLeft) subLeft.textContent = 'Hold to Trim';
      if (subRight) subRight.textContent = 'Hold to Trim';
      if (subCool) subCool.textContent = 'Tap or Tap Chamber';
      if (subCp) subCp.textContent = 'Tap · +10⁻⁹ Bias';
    }
  }

  private populateGlossary(): void {
    const list = document.getElementById('glossary-list');
    if (!list) return;
    list.innerHTML = '';
    for (const entry of GLOSSARY_ENTRIES) {
      const card = document.createElement('div');
      card.className = 'glossary-item';
      card.innerHTML = `
        <div class="glossary-term">
          <span>${entry.term}</span>
          <span class="glossary-badge">${entry.badge}</span>
        </div>
        <p class="glossary-def">${entry.definition}</p>
      `;
      list.appendChild(card);
    }
  }

  private bindEvents(): void {
    const btnStart = document.getElementById('btn-start-game');
    btnStart?.addEventListener('click', () => {
      this.actions.onUiClick();
      this.actions.onStartGame();
    });

    document.getElementById('btn-title-glossary')?.addEventListener('click', () => {
      this.actions.onUiClick();
      this.openGlossary();
    });

    document.getElementById('btn-glossary')?.addEventListener('click', () => {
      this.actions.onUiClick();
      this.openGlossary();
    });

    document.getElementById('btn-glossary-close')?.addEventListener('click', () => {
      this.actions.onUiClick();
      this.closeGlossary();
    });

    document.getElementById('btn-guide')?.addEventListener('click', () => {
      this.actions.onUiClick();
      this.showExplanation(this.sim.epoch.explanationId, true);
    });

    const btnMute = document.getElementById('btn-mute');
    btnMute?.addEventListener('click', () => {
      const muted = this.actions.onToggleMute();
      if (btnMute) btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
    });

    document.getElementById('btn-exp-continue')?.addEventListener('click', () => {
      this.actions.onUiClick();
      this.closeExplanation();
    });

    document.getElementById('btn-exp-skip')?.addEventListener('click', () => {
      this.actions.onUiClick();
      this.skipBriefings = true;
      this.actions.onSkipBriefingsChange(true);
      this.closeExplanation();
    });

    document.getElementById('btn-res-primary')?.addEventListener('click', () => {
      this.actions.onUiClick();
      this.resultModal.classList.add('hidden');
      this.modalOpen = false;
      if (this.resultMode === 'gameover') {
        this.actions.onRetryEpoch();
      } else if (this.resultMode === 'victory') {
        this.actions.onStartGame();
      } else {
        this.actions.onNextEpoch();
      }
    });

    document.getElementById('btn-res-secondary')?.addEventListener('click', () => {
      this.actions.onUiClick();
      this.resultModal.classList.add('hidden');
      this.modalOpen = false;
      this.actions.onStartSandbox();
    });

    // Tactile console buttons (pointerdown/up for holdable trims)
    const bindHold = (el: HTMLElement | null, onDown: () => void, onUp: () => void) => {
      if (!el) return;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        el.classList.add('active');
        onDown();
      });
      const release = () => {
        el.classList.remove('active');
        onUp();
      };
      el.addEventListener('pointerup', release);
      el.addEventListener('pointerleave', release);
      el.addEventListener('pointercancel', release);
    };

    bindHold(
      document.getElementById('btn-trim-left'),
      () => {
        this.sim.trimLeft = true;
      },
      () => {
        this.sim.trimLeft = false;
      }
    );

    bindHold(
      document.getElementById('btn-trim-right'),
      () => {
        this.sim.trimRight = true;
      },
      () => {
        this.sim.trimRight = false;
      }
    );

    document.getElementById('btn-coolant')?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.actions.onTriggerCoolant();
    });

    document.getElementById('btn-cp-inject')?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.actions.onTriggerCp();
    });

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.code === 'Escape') {
        if (!this.glossaryModal.classList.contains('hidden')) {
          this.closeGlossary();
          return;
        }
        if (!this.explanationModal.classList.contains('hidden')) {
          this.closeExplanation();
          return;
        }
      }

      if (this.sim.screen === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        this.actions.onStartGame();
        return;
      }

      if (!this.explanationModal.classList.contains('hidden') && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        this.closeExplanation();
        return;
      }

      if (this.sim.screen !== 'playing' || this.modalOpen) return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.sim.trimLeft = true;
        document.getElementById('btn-trim-left')?.classList.add('active');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.sim.trimRight = true;
        document.getElementById('btn-trim-right')?.classList.add('active');
      } else if (e.code === 'KeyC' || e.code === 'KeyW' || e.code === 'ArrowUp') {
        e.preventDefault();
        this.actions.onTriggerCoolant();
      } else if (e.code === 'Space') {
        e.preventDefault();
        this.actions.onTriggerCp();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.sim.trimLeft = false;
        document.getElementById('btn-trim-left')?.classList.remove('active');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.sim.trimRight = false;
        document.getElementById('btn-trim-right')?.classList.remove('active');
      }
    });
  }

  public syncScreenVisibility(): void {
    const isTitle = this.sim.screen === 'title';
    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.hudTop.classList.toggle('hidden', isTitle);
    this.hudMid.classList.toggle('hidden', isTitle);
    this.hudBottom.classList.toggle('hidden', isTitle);
  }

  public showExplanation(id: string, force = false): void {
    if (!force && this.skipBriefings) return;
    const card = EXPLANATIONS[id];
    if (!card) return;

    this.currentExplanationId = id;
    this.sim.paused = true;
    this.modalOpen = true;

    const tag = document.getElementById('exp-tag');
    const title = document.getElementById('exp-title');
    const body = document.getElementById('exp-body');
    const callout = document.getElementById('exp-callout');
    if (tag) tag.textContent = card.tag;
    if (title) title.textContent = card.title;
    if (body) body.textContent = card.body;
    if (callout) callout.textContent = card.callout;

    this.explanationModal.classList.remove('hidden');
  }

  public closeExplanation(): void {
    this.explanationModal.classList.add('hidden');
    this.modalOpen = false;
    this.currentExplanationId = null;
    if (this.sim.screen === 'playing') {
      this.sim.paused = false;
    }
  }

  public openGlossary(): void {
    this.modalOpen = true;
    if (this.sim.screen === 'playing') {
      this.sim.paused = true;
    }
    this.glossaryModal.classList.remove('hidden');
  }

  public closeGlossary(): void {
    this.glossaryModal.classList.add('hidden');
    if (!this.currentExplanationId && this.resultModal.classList.contains('hidden')) {
      this.modalOpen = false;
      if (this.sim.screen === 'playing') {
        this.sim.paused = false;
      }
    }
  }

  public showEpochResult(epoch: EpochConfig): void {
    const isFinal = epoch.index >= EPOCHS.length - 1;
    this.resultMode = isFinal ? 'victory' : 'epoch';
    this.modalOpen = true;

    const tag = document.getElementById('res-tag');
    const title = document.getElementById('res-title');
    const body = document.getElementById('res-body');
    const ratio = document.getElementById('res-ratio');
    const baryons = document.getElementById('res-baryons');
    const score = document.getElementById('res-score');
    const btnPrimary = document.getElementById('btn-res-primary');
    const btnSecondary = document.getElementById('btn-res-secondary');

    if (tag) tag.textContent = isFinal ? 'COSMIC DAWN · UNIVERSE FORGED!' : `${epoch.code} COMPLETE`;
    if (title) title.textContent = isFinal ? 'Matter Survived Annihilation!' : `${epoch.name} Complete`;
    if (body) body.textContent = epoch.victorySummary;
    if (ratio) ratio.textContent = this.sim.getFormattedRatio();
    if (baryons) baryons.textContent = `${this.sim.totalBaryonsAllEpochs}`;
    if (score) score.textContent = `${this.sim.score}`;
    if (btnPrimary) btnPrimary.textContent = isFinal ? 'PLAY AGAIN' : 'NEXT EPOCH';
    if (btnSecondary) btnSecondary.textContent = 'SANDBOX LAB';

    this.resultModal.classList.remove('hidden');
  }

  public showGameOver(reason: string): void {
    this.resultMode = 'gameover';
    this.modalOpen = true;

    const tag = document.getElementById('res-tag');
    const title = document.getElementById('res-title');
    const body = document.getElementById('res-body');
    const ratio = document.getElementById('res-ratio');
    const baryons = document.getElementById('res-baryons');
    const score = document.getElementById('res-score');
    const btnPrimary = document.getElementById('btn-res-primary');
    const btnSecondary = document.getElementById('btn-res-secondary');

    if (tag) tag.textContent = 'CONTAINMENT QUENCH';
    if (title) title.textContent = 'Chamber Stability Lost';
    if (body) body.textContent = reason;
    if (ratio) ratio.textContent = this.sim.getFormattedRatio();
    if (baryons) baryons.textContent = `${this.sim.totalBaryonsAllEpochs}`;
    if (score) score.textContent = `${this.sim.score}`;
    if (btnPrimary) btnPrimary.textContent = 'RETRY EPOCH';
    if (btnSecondary) btnSecondary.textContent = 'SANDBOX LAB';

    this.resultModal.classList.remove('hidden');
  }

  public showToast(msg: string): void {
    this.toastBanner.textContent = msg;
    this.toastBanner.classList.remove('hidden');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastBanner.classList.add('hidden');
    }, 2400);
  }

  public setMutedLabel(muted: boolean): void {
    const btnMute = document.getElementById('btn-mute');
    if (btnMute) btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
  }

  public updateHud(): void {
    this.syncScreenVisibility();
    if (this.sim.screen === 'title') return;

    const epochTag = document.getElementById('hud-epoch-tag');
    const epochName = document.getElementById('hud-epoch-name');
    const scoreEl = document.getElementById('hud-score');
    const baryonsEl = document.getElementById('hud-baryons');
    const ratioText = document.getElementById('hud-ratio-text');
    const ratioFill = document.getElementById('meter-ratio-fill');
    const progPct = document.getElementById('hud-progress-pct');
    const stabPct = document.getElementById('hud-stability-pct');
    const stabFill = document.getElementById('meter-stability-fill');
    const etaVal = document.getElementById('hud-eta-val');
    const tempStatus = document.getElementById('hud-temp-status');
    const tempM = document.getElementById('hud-temp-matter');
    const tempA = document.getElementById('hud-temp-anti');
    const barCoolant = document.getElementById('bar-coolant');
    const barCp = document.getElementById('bar-cp');
    const btnCp = document.getElementById('btn-cp-inject');

    if (epochTag) epochTag.textContent = `${this.sim.epoch.code} · ${this.sim.epoch.timeStamp}`;
    if (epochName) epochName.textContent = this.sim.epoch.name;
    if (scoreEl) scoreEl.textContent = `${this.sim.score}`;
    if (baryonsEl) baryonsEl.textContent = `${this.sim.totalBaryonsAllEpochs}`;
    if (ratioText) ratioText.textContent = this.sim.getFormattedRatio();
    if (ratioFill) {
      const pct = this.sim.epoch.isSandbox
        ? Math.round(this.sim.ratioProgress * 100)
        : Math.round(this.sim.epochProgress);
      ratioFill.style.width = `${Math.max(4, pct)}%`;
    }
    if (progPct) {
      progPct.textContent = this.sim.epoch.isSandbox
        ? 'OPEN'
        : `${Math.round(this.sim.epochProgress)}%`;
    }
    if (stabPct) stabPct.textContent = `${Math.round(this.sim.stability)}%`;
    if (stabFill) stabFill.style.width = `${Math.round(this.sim.stability)}%`;
    if (etaVal) etaVal.textContent = `${this.sim.cpEta.toFixed(1)} × 10⁻¹⁰`;

    // Chamber GeV thermal display
    const mGeV = Math.round(200 + this.sim.matterTemp * 10);
    const aGeV = Math.round(200 + this.sim.antimatterTemp * 10);
    if (tempM) tempM.textContent = `${mGeV} GeV`;
    if (tempA) tempA.textContent = `${aGeV} GeV`;

    const maxT = Math.max(this.sim.matterTemp, this.sim.antimatterTemp);
    if (tempStatus) {
      if (maxT >= 85) {
        tempStatus.textContent = 'OVERHEAT!';
        tempStatus.style.color = '#ef4444';
      } else if (maxT >= 70) {
        tempStatus.textContent = 'WARM';
        tempStatus.style.color = '#f59e0b';
      } else {
        tempStatus.textContent = 'STABLE';
        tempStatus.style.color = '#10b981';
      }
    }

    if (barCoolant) barCoolant.style.width = `${Math.round(this.sim.coolantCharge * 100)}%`;
    if (barCp) barCp.style.width = `${Math.round(this.sim.cpCharge * 100)}%`;
    if (btnCp) btnCp.classList.toggle('locked', !this.sim.epoch.cpUnlocked);

    // Interactive Tutorial Banner (Epoch 1)
    if (this.sim.epochIndex === 0 && this.sim.tutorialStep < TUTORIAL_STEPS.length) {
      const step = TUTORIAL_STEPS[this.sim.tutorialStep];
      this.tutorialBanner.classList.remove('hidden');
      const lbl = document.getElementById('tut-step-label');
      const txt = document.getElementById('tut-step-text');
      if (lbl) lbl.textContent = step.label;
      if (txt) txt.textContent = this.isTouch ? step.touchText : step.desktopText;
    } else {
      this.tutorialBanner.classList.add('hidden');
    }

    this.drawSpectrograph();
  }

  private drawSpectrograph(): void {
    const ctx = this.spectroCtx;
    if (!ctx) return;
    const w = this.spectroCanvas.width;
    const h = this.spectroCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Overheat red threshold band (top 15%)
    const hotY = h * (1 - 0.85);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
    ctx.fillRect(0, 0, w, hotY);

    // Stable emerald band (30%..70%)
    const stableTop = h * (1 - 0.7);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
    ctx.fillRect(0, stableTop, w, h - stableTop);

    // Threshold dashed line at 85%
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, hotY);
    ctx.lineTo(w, hotY);
    ctx.stroke();

    const hist = this.sim.thermalHistory;
    if (hist.length < 2) return;

    const plotLine = (selector: (p: { m: number; a: number }) => number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < hist.length; i++) {
        const x = (i / (hist.length - 1)) * w;
        const y = h * (1 - selector(hist[i]) / 100);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    plotLine((p) => p.m, '#00f0ff');
    plotLine((p) => p.a, '#ff2a85');
  }
}
