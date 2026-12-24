import { CONCEPTS, MESSIER_CATALOG, TYPE_LIST, TYPE_METADATA } from '../data/messierCatalog';
import {
  computeMarathonRank,
  formatClockTime,
  formatDec,
  formatRA,
  formatTimer,
  raDecToAltAz,
} from '../systems/astronomy';
import { ConceptId, MessierObject, MessierType, ObjectStatus, SaveData } from '../types';

export interface HudCallbacks {
  onStart: (withTutorial: boolean) => void;
  onClassify: (type: MessierType) => void;
  onGoToQuery: (query: string) => void;
  onNextSetting: () => void;
  onSlewToId: (id: number) => void;
  onFocusChange: (value: number) => void;
  onAutoFocus: () => void;
  onToggleSlewMode: () => void;
  onToggleMute: () => void;
  onSkipTutorial: () => void;
  onTutorialAction: () => void;
  onTutorialFinish: () => void;
  onModalPauseChange: (paused: boolean) => void;
  onOpenGuide: () => void;
  onReplay: () => void;
}

export class HudController {
  private cb: HudCallbacks;
  private classifyButtons: Map<MessierType, HTMLButtonElement> = new Map();
  private toastTimeout: number | null = null;
  private activeFilter: 'all' | 'logged' | 'visible' | 'missed' = 'all';
  private urgentTargetId: number | null = null;
  private isCoarsePointer = false;

  // Cached DOM references
  private elTitleOverlay: HTMLElement;
  private elTitleRecord: HTMLElement;
  private elChkTutorial: HTMLInputElement;
  private elSkyClock: HTMLElement;
  private elNightFill: HTMLElement;
  private elHudLogged: HTMLElement;
  private elHudScore: HTMLElement;
  private elHudTimer: HTMLElement;
  private elBtnMute: HTMLButtonElement;
  private elHorizonAlert: HTMLButtonElement;
  private elHorizonAlertText: HTMLElement;
  private elToast: HTMLElement;
  private elTargetCode: HTMLElement;
  private elTargetSub: HTMLElement;
  private elCoordReadout: HTMLElement;
  private elEyepieceClue: HTMLElement;
  private elEyepieceMag: HTMLElement;
  private elFocusSlider: HTMLInputElement;
  private elBtnSlewMode: HTMLButtonElement;
  private elClassifyStatus: HTMLElement;
  private elGoToInput: HTMLInputElement;
  private elTutBanner: HTMLElement;
  private elTutStepLabel: HTMLElement;
  private elTutTitle: HTMLElement;
  private elTutBody: HTMLElement;
  private elTutActionBtn: HTMLButtonElement;
  private elTutNextBtn: HTMLButtonElement;
  private elConceptModal: HTMLElement;
  private elConceptBadge: HTMLElement;
  private elConceptTitle: HTMLElement;
  private elConceptBody: HTMLElement;
  private elConceptTip: HTMLElement;
  private elLogbookModal: HTMLElement;
  private elLogbookGrid: HTMLElement;
  private elLogbookSearch: HTMLInputElement;
  private elCertModal: HTMLElement;

  constructor(cb: HudCallbacks) {
    this.cb = cb;
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    this.elTitleOverlay = this.req('title-overlay');
    this.elTitleRecord = this.req('title-record');
    this.elChkTutorial = this.req('chk-tutorial') as HTMLInputElement;
    this.elSkyClock = this.req('sky-clock');
    this.elNightFill = this.req('night-fill');
    this.elHudLogged = this.req('hud-logged');
    this.elHudScore = this.req('hud-score');
    this.elHudTimer = this.req('hud-timer');
    this.elBtnMute = this.req('btn-mute') as HTMLButtonElement;
    this.elHorizonAlert = this.req('horizon-alert') as HTMLButtonElement;
    this.elHorizonAlertText = this.req('horizon-alert-text');
    this.elToast = this.req('toast-banner');
    this.elTargetCode = this.req('target-code');
    this.elTargetSub = this.req('target-sub');
    this.elCoordReadout = this.req('coord-readout');
    this.elEyepieceClue = this.req('eyepiece-clue');
    this.elEyepieceMag = this.req('eyepiece-mag');
    this.elFocusSlider = this.req('focus-slider') as HTMLInputElement;
    this.elBtnSlewMode = this.req('btn-slew-mode') as HTMLButtonElement;
    this.elClassifyStatus = this.req('classify-status');
    this.elGoToInput = this.req('goto-input') as HTMLInputElement;
    this.elTutBanner = this.req('tutorial-banner');
    this.elTutStepLabel = this.req('tut-step-label');
    this.elTutTitle = this.req('tut-title');
    this.elTutBody = this.req('tut-body');
    this.elTutActionBtn = this.req('btn-tut-action') as HTMLButtonElement;
    this.elTutNextBtn = this.req('btn-tut-next') as HTMLButtonElement;
    this.elConceptModal = this.req('concept-modal');
    this.elConceptBadge = this.req('concept-badge');
    this.elConceptTitle = this.req('concept-title');
    this.elConceptBody = this.req('concept-body');
    this.elConceptTip = this.req('concept-tip');
    this.elLogbookModal = this.req('logbook-modal');
    this.elLogbookGrid = this.req('logbook-grid');
    this.elLogbookSearch = this.req('logbook-search') as HTMLInputElement;
    this.elCertModal = this.req('cert-modal');

    this.buildClassifyButtons();
    this.wireEvents();
  }

  private req(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing DOM element #${id}`);
    return el;
  }

  private buildClassifyButtons(): void {
    const grid = this.req('classify-grid');
    grid.innerHTML = '';
    for (const meta of TYPE_LIST) {
      const btn = document.createElement('button');
      btn.className = 'classify-btn';
      btn.dataset.type = meta.id;
      btn.innerHTML = `
        <div class="classify-top">
          <span style="color:${meta.color}">${meta.label}</span>
          <span class="classify-key">${meta.keyHint}</span>
        </div>
        <div class="classify-tip">${meta.summary}</div>
      `;
      btn.addEventListener('click', () => this.cb.onClassify(meta.id));
      grid.appendChild(btn);
      this.classifyButtons.set(meta.id, btn);
    }
  }

  private wireEvents(): void {
    this.req('btn-start').addEventListener('click', () => {
      this.cb.onStart(this.elChkTutorial.checked);
    });
    this.req('btn-autofocus').addEventListener('click', () => this.cb.onAutoFocus());
    this.elFocusSlider.addEventListener('input', () => {
      this.cb.onFocusChange(Number(this.elFocusSlider.value));
    });
    this.elBtnSlewMode.addEventListener('click', () => this.cb.onToggleSlewMode());
    this.elBtnMute.addEventListener('click', () => this.cb.onToggleMute());
    this.req('btn-next-target').addEventListener('click', () => this.cb.onNextSetting());
    this.req('btn-goto-slew').addEventListener('click', () => this.submitGoTo());
    this.elGoToInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.submitGoTo();
      }
    });
    this.elHorizonAlert.addEventListener('click', () => {
      if (this.urgentTargetId !== null) {
        this.cb.onSlewToId(this.urgentTargetId);
      } else {
        this.cb.onNextSetting();
      }
    });

    this.req('btn-tut-skip').addEventListener('click', () => this.cb.onSkipTutorial());
    this.elTutActionBtn.addEventListener('click', () => this.cb.onTutorialAction());
    this.elTutNextBtn.addEventListener('click', () => this.cb.onTutorialFinish());

    this.req('btn-concept-ok').addEventListener('click', () => {
      this.elConceptModal.classList.remove('open');
      this.syncModalPause();
    });

    this.req('btn-guide').addEventListener('click', () => this.cb.onOpenGuide());
    this.req('btn-logbook-close').addEventListener('click', () => {
      this.elLogbookModal.classList.remove('open');
      this.syncModalPause();
    });

    this.elLogbookSearch.addEventListener('input', () => {
      this.elLogbookModal.dispatchEvent(new CustomEvent('refresh-logbook'));
    });

    const filterBtns = this.elLogbookModal.querySelectorAll<HTMLButtonElement>('[data-filter]');
    filterBtns.forEach((b) => {
      b.addEventListener('click', () => {
        filterBtns.forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        this.activeFilter = (b.dataset.filter as 'all' | 'logged' | 'visible' | 'missed') ?? 'all';
        this.elLogbookModal.dispatchEvent(new CustomEvent('refresh-logbook'));
      });
    });

    this.req('btn-cert-print').addEventListener('click', () => window.print());
    this.req('btn-cert-replay').addEventListener('click', () => {
      this.elCertModal.classList.remove('open');
      this.cb.onReplay();
    });
  }

  private submitGoTo(): void {
    const val = this.elGoToInput.value.trim();
    if (!val) return;
    this.cb.onGoToQuery(val);
    this.elGoToInput.blur();
  }

  public bindLogbookOpener(getSnapshot: () => { statuses: Map<number, ObjectStatus>; lstHours: number }): void {
    const open = () => {
      this.renderLogbook(getSnapshot().statuses, getSnapshot().lstHours);
      this.elLogbookModal.classList.add('open');
      this.syncModalPause();
    };
    this.req('btn-logbook').addEventListener('click', open);
    this.req('btn-cert-logbook').addEventListener('click', () => {
      this.elCertModal.classList.remove('open');
      open();
    });
    this.elLogbookModal.addEventListener('refresh-logbook', () => {
      const snap = getSnapshot();
      this.renderLogbook(snap.statuses, snap.lstHours);
    });
  }

  public isAnyModalOpen(): boolean {
    return (
      this.elConceptModal.classList.contains('open') ||
      this.elLogbookModal.classList.contains('open') ||
      this.elCertModal.classList.contains('open')
    );
  }

  private syncModalPause(): void {
    this.cb.onModalPauseChange(this.isAnyModalOpen());
  }

  public updateTitleRecord(save: SaveData): void {
    const badge = save.grandAstronomerUnlocked ? ' · ★ Grand Astronomer' : '';
    this.elTitleRecord.textContent = `Best Marathon: ${save.bestLogged} / 110 Logged · High Score: ${save.highScore}${badge}`;
    this.elChkTutorial.checked = !save.tutorialCompleted;
  }

  public setTitleVisible(visible: boolean): void {
    this.elTitleOverlay.classList.toggle('hidden', !visible);
    document.body.classList.toggle('title-active', visible);
  }

  public setMutedLabel(muted: boolean): void {
    this.elBtnMute.textContent = muted ? 'Audio: Off' : 'Audio: On';
  }

  public setSlewModeLabel(mode: 'fast' | 'fine'): void {
    this.elBtnSlewMode.textContent = mode === 'fast' ? 'Fast' : 'Fine';
    this.elBtnSlewMode.classList.toggle('active', mode === 'fine');
  }

  public setFocusValue(val: number): void {
    this.elFocusSlider.value = String(Math.round(val));
  }

  public updateTopBar(
    nightProgress: number,
    loggedCount: number,
    score: number,
    remainingSeconds: number
  ): void {
    this.elSkyClock.textContent = formatClockTime(nightProgress);
    this.elNightFill.style.width = `${Math.min(100, Math.max(0, nightProgress * 100)).toFixed(1)}%`;
    this.elHudLogged.textContent = `${loggedCount} / 110`;
    this.elHudScore.textContent = String(score);
    this.elHudTimer.textContent = formatTimer(remainingSeconds);
    this.elHudTimer.classList.toggle('warn', remainingSeconds <= 45);
  }

  public updateHorizonAlert(urgentObj: MessierObject | null, altDeg: number, urgentCount: number): void {
    if (!urgentObj || urgentCount <= 0) {
      this.urgentTargetId = null;
      this.elHorizonAlert.classList.remove('visible');
      return;
    }
    this.urgentTargetId = urgentObj.id;
    const more = urgentCount > 1 ? ` (+${urgentCount - 1})` : '';
    this.elHorizonAlertText.textContent = `Horizon Warning: ${urgentObj.code} setting (${Math.max(1, Math.round(altDeg))}°)${more} · Tap to Slew`;
    this.elHorizonAlert.classList.add('visible');
  }

  public updateEyepiecePanel(
    target: MessierObject | null,
    status: ObjectStatus | null,
    ra: number,
    dec: number,
    alt: number,
    az: number,
    focusError: number
  ): void {
    this.elCoordReadout.innerHTML = `RA ${formatRA(ra)} · Dec ${formatDec(dec)}<br />Alt ${Math.round(alt)}° · Az ${String(Math.round(az)).padStart(3, '0')}°`;

    if (!target) {
      this.elTargetCode.textContent = 'Open Sky';
      this.elTargetSub.textContent = this.isCoarsePointer
        ? 'Tap or drag star chart to aim reticle'
        : 'Click, drag, or use WASD/Arrows to slew';
      this.elEyepieceClue.textContent =
        'Scan the star atlas or use the GoTo computer to center any Messier deep-sky marker.';
      this.elEyepieceMag.textContent = '40×';
      this.elClassifyStatus.textContent = 'No Target Locked';
      this.classifyButtons.forEach((btn) => (btn.disabled = true));
      return;
    }

    const mag = target.sizeArcmin > 40 ? '40×' : target.sizeArcmin > 12 ? '65×' : '120×';
    this.elEyepieceMag.textContent = mag;

    if (status === 'logged') {
      this.elTargetCode.textContent = `${target.code} · ${target.name}`;
      this.elTargetSub.textContent = `${TYPE_METADATA[target.type].label} · ${target.constellation} · Mag ${target.mag.toFixed(1)}`;
      this.elEyepieceClue.textContent = `Logged! ${target.fact}`;
      this.elClassifyStatus.textContent = 'Already Logged';
      this.classifyButtons.forEach((btn) => (btn.disabled = true));
    } else {
      // Do not reveal the common name if it spoils the astrophysical type (e.g. "Crab Nebula" / "Whirlpool Galaxy")!
      this.elTargetCode.textContent = `${target.code} · Unclassified`;
      this.elTargetSub.textContent = `Constellation: ${target.constellation} · Mag ${target.mag.toFixed(1)}`;
      this.elEyepieceClue.textContent =
        focusError > 0.28
          ? 'View is slightly soft — adjust the Focus slider (or tap Sharp) to clarify the sketch!'
          : `Eyepiece Clue: ${target.eyepieceHint}`;
      this.elClassifyStatus.textContent = 'Select Type (1–5)';
      this.classifyButtons.forEach((btn) => (btn.disabled = false));
    }
  }

  public showToast(message: string, tone: 'neutral' | 'good' | 'bad' | 'warn' = 'neutral'): void {
    this.elToast.textContent = message;
    this.elToast.className = `show ${tone}`;
    if (this.toastTimeout !== null) window.clearTimeout(this.toastTimeout);
    this.toastTimeout = window.setTimeout(() => {
      this.elToast.classList.remove('show');
    }, 3200);
  }

  public showConceptModal(id: ConceptId): void {
    const info = CONCEPTS[id];
    if (!info) return;
    this.elConceptBadge.textContent = info.badge;
    this.elConceptTitle.textContent = info.title;
    this.elConceptBody.textContent = info.body;
    this.elConceptTip.textContent = `Real-World Astronomy: ${info.realWorldTip}`;
    this.elConceptModal.classList.add('open');
    this.syncModalPause();
  }

  public updateTutorialStep(step: number): void {
    if (step < 0) {
      this.elTutBanner.classList.remove('visible');
      return;
    }
    this.elTutBanner.classList.add('visible');
    this.elTutStepLabel.textContent = `TUTORIAL · STEP ${step + 1} OF 4`;

    if (step === 0) {
      this.elTutTitle.textContent = '1. Slew to the Orion Nebula (M42)';
      this.elTutBody.textContent = this.isCoarsePointer
        ? 'Tap the pulsing cyan M42 marker on the star chart (or tap "Slew to M42" below) to aim your computerized telescope.'
        : 'Click the pulsing cyan M42 marker on the star chart, drag the reticle, or use WASD/Arrows to aim at M42.';
      this.elTutActionBtn.style.display = 'inline-block';
      this.elTutActionBtn.textContent = 'Slew to M42';
      this.elTutNextBtn.style.display = 'none';
    } else if (step === 1) {
      this.elTutTitle.textContent = '2. Focus the Eyepiece Sketch';
      this.elTutBody.textContent =
        'Look at the circular eyepiece! M42 is slightly out of focus. Slide the Focus knob toward center (or tap "Sharp") to bring the glowing gas wisps into crisp focus.';
      this.elTutActionBtn.style.display = 'inline-block';
      this.elTutActionBtn.textContent = 'Auto-Focus Now';
      this.elTutNextBtn.style.display = 'none';
    } else if (step === 2) {
      this.elTutTitle.textContent = '3. Classify What You See';
      this.elTutBody.textContent =
        'Notice the billowing misty clouds around young stars! Under "Classify Target", choose "Diffuse Nebula" (or press key 2) to log M42 and earn bonus time.';
      this.elTutActionBtn.style.display = 'none';
      this.elTutNextBtn.style.display = 'none';
    } else {
      this.elTutTitle.textContent = '4. Beat the Western Horizon!';
      this.elTutBody.textContent =
        'Awesome discovery! As Earth rotates from Dusk to Dawn, western targets sink toward the right edge (W · SETTING) and pulse amber. Use "Next Setting" or GoTo to catch them before they set!';
      this.elTutActionBtn.style.display = 'none';
      this.elTutNextBtn.style.display = 'inline-block';
      this.elTutNextBtn.textContent = 'Start Hunting!';
    }
  }

  public renderLogbook(statuses: Map<number, ObjectStatus>, lstHours: number): void {
    const q = this.elLogbookSearch.value.trim().toLowerCase();
    this.elLogbookGrid.innerHTML = '';

    const frag = document.createDocumentFragment();
    let shown = 0;

    for (const obj of MESSIER_CATALOG) {
      const st = statuses.get(obj.id) ?? 'unlogged';
      const sky = raDecToAltAz(obj.ra, obj.dec, lstHours);
      const visible = sky.alt >= 0.5;

      if (this.activeFilter === 'logged' && st !== 'logged') continue;
      if (this.activeFilter === 'missed' && st !== 'missed') continue;
      if (this.activeFilter === 'visible' && (!visible || st === 'logged')) continue;

      if (q) {
        const hay = `${obj.code} ${obj.name} ${obj.constellation} ${TYPE_METADATA[obj.type].label}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }

      const item = document.createElement('button');
      item.className = `log-item ${st}`;
      const statusBadge =
        st === 'logged'
          ? `<span style="color:#7ef0b5">✓ ${TYPE_METADATA[obj.type].shortLabel}</span>`
          : st === 'missed'
          ? `<span style="color:#ff7b8a">Set Below Horizon</span>`
          : visible
          ? `<span style="color:#8fd3ff">Alt ${Math.round(sky.alt)}° · GoTo</span>`
          : `<span style="color:#7389ab">Below Horizon</span>`;

      item.innerHTML = `
        <div class="log-item-head">
          <span>${obj.code} · ${obj.constellationCode}</span>
          ${statusBadge}
        </div>
        <div class="log-item-name">${st === 'logged' ? obj.name : 'Unclassified Deep-Sky Object'}</div>
        <div class="log-item-fact">${st === 'logged' ? obj.fact : `RA ${formatRA(obj.ra)} · Dec ${formatDec(obj.dec)} · Mag ${obj.mag.toFixed(1)}`}</div>
      `;

      item.addEventListener('click', () => {
        if (visible) {
          this.elLogbookModal.classList.remove('open');
          this.syncModalPause();
          this.cb.onSlewToId(obj.id);
        } else {
          this.showToast(`${obj.code} is currently below the horizon.`, 'warn');
        }
      });

      frag.appendChild(item);
      shown++;
    }

    if (shown === 0) {
      const empty = document.createElement('div');
      empty.style.gridColumn = '1 / -1';
      empty.style.color = '#9ab2d4';
      empty.style.padding = '16px';
      empty.textContent = 'No Messier objects match that filter yet.';
      frag.appendChild(empty);
    }

    this.elLogbookGrid.appendChild(frag);
  }

  public showCertificate(
    loggedCount: number,
    missedCount: number,
    score: number,
    correctAttempts: number,
    totalAttempts: number
  ): void {
    const rank = computeMarathonRank(loggedCount);
    const accuracy = totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 100;

    this.req('cert-seal').textContent = rank.tier === 'grand' ? '★' : rank.tier === 'master' ? '✦' : '◎';
    this.req('cert-badge').textContent = rank.badgeText;
    this.req('cert-rank').textContent = rank.title;
    this.req('cert-subtitle').textContent = rank.subtitle;
    this.req('cert-logged').textContent = `${loggedCount} / 110`;
    this.req('cert-score').textContent = String(score);
    this.req('cert-accuracy').textContent = `${accuracy}%`;
    this.req('cert-missed').textContent = String(missedCount);

    this.elCertModal.classList.add('open');
    this.syncModalPause();
  }
}
