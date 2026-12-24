import type { CosmicProfile, GameStateSnapshot, MentorMessage, ParticleEvent, ParticleType } from '../types';
import { COSMIC_PROFILES, GLOSSARY_ENTRIES } from '../data/profiles';

export interface HudCallbacks {
  onStart: (skipCalibration: boolean) => void;
  onClassify: (choice: ParticleType) => void;
  onToggleSlowMo: () => void;
  onNextTrack: () => void;
  onResetCamera: () => void;
  onToggleMute: () => boolean;
  onRetry: () => void;
  onPauseChange: (paused: boolean) => void;
  onUiClick: () => void;
}

export class HudController {
  private readonly cb: HudCallbacks;

  private readonly titleOverlay = document.getElementById('title-overlay')!;
  private readonly uiRoot = document.getElementById('ui-root')!;
  private readonly borderPulse = document.getElementById('sapphire-border-pulse')!;
  private readonly btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private readonly btnSkipCal = document.getElementById('btn-skip-cal') as HTMLButtonElement;
  private readonly titleHint = document.getElementById('title-hint')!;

  private readonly hudShift = document.getElementById('hud-shift')!;
  private readonly hudScore = document.getElementById('hud-score')!;
  private readonly hudProgress = document.getElementById('hud-progress')!;
  private readonly hudClarityFill = document.getElementById('hud-clarity-fill')!;
  private readonly hudCatalogCount = document.getElementById('hud-catalog-count')!;
  private readonly statusBanner = document.getElementById('status-banner')!;

  private readonly mentorCard = document.getElementById('mentor-card')!;
  private readonly mentorStepBadge = document.getElementById('mentor-step-badge')!;
  private readonly mentorTitle = document.getElementById('mentor-title')!;
  private readonly mentorBody = document.getElementById('mentor-body')!;
  private readonly mentorActions = document.getElementById('mentor-actions')!;

  private readonly trackCountPill = document.getElementById('track-count-pill')!;
  private readonly inspectorEmpty = document.getElementById('inspector-empty')!;
  private readonly inspectorBody = document.getElementById('inspector-body')!;
  private readonly teleDir = document.getElementById('tele-dir')!;
  private readonly teleZenith = document.getElementById('tele-zenith')!;
  private readonly teleEnergy = document.getElementById('tele-energy')!;
  private readonly teleDoms = document.getElementById('tele-doms')!;
  private readonly trackTimerFill = document.getElementById('track-timer-fill')!;

  private readonly btnFilterMuon = document.getElementById('btn-filter-muon') as HTMLButtonElement;
  private readonly btnTagNeutrino = document.getElementById('btn-tag-neutrino') as HTMLButtonElement;
  private readonly btnSlowMo = document.getElementById('btn-slowmo') as HTMLButtonElement;
  private readonly btnNextTrack = document.getElementById('btn-next-track') as HTMLButtonElement;
  private readonly btnCatalog = document.getElementById('btn-catalog') as HTMLButtonElement;
  private readonly btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private readonly btnCamReset = document.getElementById('btn-cam-reset') as HTMLButtonElement;
  private readonly btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private readonly modalBackdrop = document.getElementById('modal-backdrop')!;
  private readonly modalCard = document.getElementById('modal-card')!;

  private bannerTimeout: number | null = null;
  private modalOpen = false;
  private lastUnlockedSet = new Set<string>();

  constructor(cb: HudCallbacks) {
    this.cb = cb;

    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarse) {
      this.titleHint.textContent = 'Drag to orbit · Pinch to zoom · Tap glowing tracks to inspect';
    }

    this.btnStart.addEventListener('click', () => {
      this.cb.onUiClick();
      this.cb.onStart(false);
    });
    this.btnSkipCal.addEventListener('click', () => {
      this.cb.onUiClick();
      this.cb.onStart(true);
    });
    this.btnFilterMuon.addEventListener('click', () => this.cb.onClassify('muon'));
    this.btnTagNeutrino.addEventListener('click', () => this.cb.onClassify('neutrino'));
    this.btnSlowMo.addEventListener('click', () => this.cb.onToggleSlowMo());
    this.btnNextTrack.addEventListener('click', () => this.cb.onNextTrack());
    this.btnCamReset.addEventListener('click', () => {
      this.cb.onUiClick();
      this.cb.onResetCamera();
    });
    this.btnMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.btnMute.textContent = muted ? 'Audio: Off' : 'Audio: On';
    });
    this.btnCatalog.addEventListener('click', () => {
      this.cb.onUiClick();
      this.openCatalogModal(this.lastUnlockedSet);
    });
    this.btnGlossary.addEventListener('click', () => {
      this.cb.onUiClick();
      this.openGlossaryModal();
    });

    this.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.modalBackdrop) {
        this.closeModal();
      }
    });
  }

  public setReady(calibrationDone: boolean, isMuted: boolean): void {
    this.btnStart.disabled = false;
    this.btnStart.setAttribute('data-gate', 'ready');
    this.btnStart.textContent = calibrationDone ? 'Replay Calibration' : 'Start Calibration';
    if (calibrationDone) {
      this.btnSkipCal.classList.remove('hidden');
    }
    this.btnMute.textContent = isMuted ? 'Audio: Off' : 'Audio: On';
  }

  public syncState(snap: GameStateSnapshot, selectedTrack: ParticleEvent | null): void {
    this.lastUnlockedSet = new Set(snap.unlockedProfiles);

    if (snap.screen === 'title') {
      this.titleOverlay.classList.remove('hidden');
      this.uiRoot.classList.add('hidden');
      this.borderPulse.classList.remove('active', 'storm');
      return;
    }

    this.titleOverlay.classList.add('hidden');
    this.uiRoot.classList.remove('hidden');

    this.hudShift.textContent = snap.shiftName;
    this.hudScore.textContent =
      snap.combo > 1 ? `${snap.score} (×${snap.combo})` : `${snap.score}`;
    this.hudProgress.textContent = `${snap.neutrinosTaggedInShift} / ${snap.neutrinosNeededInShift}`;
    this.hudCatalogCount.textContent = `${snap.unlockedProfiles.length}`;

    this.hudClarityFill.style.width = `${snap.clarity}%`;
    this.hudClarityFill.classList.toggle('low', snap.clarity <= 40);

    // Soft sapphire border pulse when active sensor regions or storms are live
    if (snap.stormActive) {
      this.borderPulse.classList.add('storm');
      this.borderPulse.classList.remove('active');
    } else if (snap.activeTrackCount > 0) {
      this.borderPulse.classList.add('active');
      this.borderPulse.classList.remove('storm');
    } else {
      this.borderPulse.classList.remove('active', 'storm');
    }

    this.trackCountPill.textContent =
      snap.activeTrackCount === 1 ? '1 active' : `${snap.activeTrackCount} active`;
    this.btnSlowMo.textContent = snap.slowMo ? 'Slow-Mo: 0.3×' : 'Slow-Mo: Off';

    if (selectedTrack) {
      this.inspectorEmpty.classList.add('hidden');
      this.inspectorBody.classList.remove('hidden');

      const isUp = selectedTrack.type === 'neutrino';
      this.teleDir.textContent = isUp
        ? '↑ UPWARD · THROUGH EARTH'
        : '↓ DOWNWARD · FROM SKY';
      this.teleDir.className = `dir-badge ${isUp ? 'up' : 'down'}`;

      this.teleZenith.textContent = `${selectedTrack.zenithDeg}°`;
      this.teleZenith.className = `tele-v ${isUp ? 'up' : 'down'}`;
      this.teleEnergy.textContent = `${selectedTrack.energyTeV} TeV`;
      this.teleDoms.textContent = `${selectedTrack.domIndices.length} DOMs`;

      const pct = selectedTrack.isCalibration
        ? 100
        : Math.max(0, 100 * (1 - selectedTrack.age / selectedTrack.maxLifetime));
      this.trackTimerFill.style.width = `${pct}%`;
    } else {
      this.inspectorEmpty.classList.remove('hidden');
      this.inspectorBody.classList.add('hidden');
    }

    if (snap.screen === 'gameover' && !this.modalOpen) {
      this.openGameOverModal(snap);
    }
  }

  public showMentor(msg: MentorMessage | null): void {
    if (!msg) {
      this.mentorCard.classList.add('hidden');
      return;
    }
    this.mentorCard.classList.remove('hidden');
    this.mentorCard.classList.toggle('highlight-gold', Boolean(msg.highlightGold));
    this.mentorStepBadge.textContent = msg.stepBadge;
    this.mentorTitle.textContent = msg.title;
    this.mentorBody.innerHTML = msg.bodyHtml;
    this.mentorActions.innerHTML = '';

    if (msg.actionLabel && msg.onAction) {
      const btn = document.createElement('button');
      btn.className = 'btn btn-primary btn-compact';
      btn.textContent = msg.actionLabel;
      btn.addEventListener('click', () => {
        this.cb.onUiClick();
        msg.onAction?.();
      });
      this.mentorActions.appendChild(btn);
    }
  }

  public showBanner(text: string, tone: 'info' | 'warn' | 'success', durationSec = 2.6): void {
    this.statusBanner.textContent = text;
    this.statusBanner.className = tone === 'info' ? '' : tone;
    this.statusBanner.classList.remove('hidden');

    if (this.bannerTimeout !== null) {
      window.clearTimeout(this.bannerTimeout);
    }
    this.bannerTimeout = window.setTimeout(() => {
      this.statusBanner.classList.add('hidden');
    }, durationSec * 1000);
  }

  public openProfileUnlockModal(
    profile: CosmicProfile,
    isNew: boolean,
    nextShiftName: string
  ): void {
    this.modalOpen = true;
    this.cb.onPauseChange(true);
    this.modalCard.innerHTML = `
      <div class="modal-head">
        <div>
          <div class="modal-kicker">${isNew ? '★ New Astrophysical Profile Unlocked' : '★ Cosmic Signal Confirmed'}</div>
          <h2 class="modal-title">${profile.title}</h2>
        </div>
      </div>
      <div class="profile-stats">
        <div class="profile-stat">
          <div class="profile-stat-k">Source Class</div>
          <div class="profile-stat-v">${profile.classification}</div>
        </div>
        <div class="profile-stat">
          <div class="profile-stat-k">Distance</div>
          <div class="profile-stat-v">${profile.distance}</div>
        </div>
        <div class="profile-stat">
          <div class="profile-stat-k">Energy Band</div>
          <div class="profile-stat-v">${profile.energyRange}</div>
        </div>
      </div>
      <p class="profile-body">${profile.summary}</p>
      <div class="profile-takeaway">
        <strong>Why Neutrinos Matter:</strong> ${profile.whyItMatters}
      </div>
      <div style="display:flex; justify-content:flex-end; gap:10px; flex-wrap:wrap;">
        <button id="modal-continue-btn" class="btn btn-primary">Continue to ${nextShiftName}</button>
      </div>
    `;
    this.modalBackdrop.classList.remove('hidden');
    document.getElementById('modal-continue-btn')?.addEventListener('click', () => {
      this.cb.onUiClick();
      this.closeModal();
    });
  }

  public openCatalogModal(unlockedIds: Set<string>): void {
    this.modalOpen = true;
    this.cb.onPauseChange(true);

    const cardsHtml = COSMIC_PROFILES.map((p) => {
      const unlocked = unlockedIds.has(p.id);
      return `
        <div class="catalog-item ${unlocked ? '' : 'locked'}" data-profile-id="${p.id}">
          <div class="catalog-item-title">${unlocked ? p.title : 'Locked Cosmic Source'}</div>
          <div class="catalog-item-meta">${unlocked ? `${p.distance} · ${p.energyRange}` : 'Tag upward neutrinos to unlock'}</div>
          <div class="catalog-item-desc">${unlocked ? p.summary : 'Complete more observation shifts to map this astrophysical source.'}</div>
        </div>
      `;
    }).join('');

    this.modalCard.innerHTML = `
      <div class="modal-head">
        <div>
          <div class="modal-kicker">South Pole Observatory Archive</div>
          <h2 class="modal-title">Astrophysical Profiles (${unlockedIds.size}/${COSMIC_PROFILES.length})</h2>
        </div>
        <button id="modal-close-btn" class="btn btn-compact">Close</button>
      </div>
      <div class="catalog-list">${cardsHtml}</div>
    `;
    this.modalBackdrop.classList.remove('hidden');

    document.getElementById('modal-close-btn')?.addEventListener('click', () => {
      this.cb.onUiClick();
      this.closeModal();
    });

    this.modalCard.querySelectorAll('.catalog-item:not(.locked)').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-profile-id');
        const prof = COSMIC_PROFILES.find((p) => p.id === id);
        if (prof) {
          this.cb.onUiClick();
          this.openSingleProfileDetail(prof, unlockedIds);
        }
      });
    });
  }

  private openSingleProfileDetail(profile: CosmicProfile, unlockedIds: Set<string>): void {
    this.modalCard.innerHTML = `
      <div class="modal-head">
        <div>
          <div class="modal-kicker">Astrophysical Profile</div>
          <h2 class="modal-title">${profile.title}</h2>
        </div>
        <button id="modal-back-btn" class="btn btn-compact">Back</button>
      </div>
      <div class="profile-stats">
        <div class="profile-stat">
          <div class="profile-stat-k">Source Class</div>
          <div class="profile-stat-v">${profile.classification}</div>
        </div>
        <div class="profile-stat">
          <div class="profile-stat-k">Distance</div>
          <div class="profile-stat-v">${profile.distance}</div>
        </div>
        <div class="profile-stat">
          <div class="profile-stat-k">Typical Zenith</div>
          <div class="profile-stat-v">${profile.typicalZenith}</div>
        </div>
      </div>
      <p class="profile-body">${profile.summary}</p>
      <div class="profile-takeaway">
        <strong>Why Neutrinos Matter:</strong> ${profile.whyItMatters}
      </div>
    `;
    document.getElementById('modal-back-btn')?.addEventListener('click', () => {
      this.cb.onUiClick();
      this.openCatalogModal(unlockedIds);
    });
  }

  public openGlossaryModal(): void {
    this.modalOpen = true;
    this.cb.onPauseChange(true);
    const itemsHtml = GLOSSARY_ENTRIES.map(
      (g) => `
        <div class="glossary-item">
          <div class="glossary-term">${g.term}</div>
          <div class="glossary-def">${g.plainDefinition}</div>
        </div>
      `
    ).join('');

    this.modalCard.innerHTML = `
      <div class="modal-head">
        <div>
          <div class="modal-kicker">Plain-Language Physics Guide</div>
          <h2 class="modal-title">Observatory Glossary</h2>
        </div>
        <button id="modal-close-btn" class="btn btn-compact">Close</button>
      </div>
      ${itemsHtml}
    `;
    this.modalBackdrop.classList.remove('hidden');
    document.getElementById('modal-close-btn')?.addEventListener('click', () => {
      this.cb.onUiClick();
      this.closeModal();
    });
  }

  private openGameOverModal(snap: GameStateSnapshot): void {
    this.modalOpen = true;
    this.modalCard.innerHTML = `
      <div class="modal-head">
        <div>
          <div class="modal-kicker">Signal Clarity Depleted</div>
          <h2 class="modal-title">Observation Shift Interrupted</h2>
        </div>
      </div>
      <p class="profile-body">
        Too much atmospheric muon interference or missed cosmic tracks degraded the array’s signal-to-noise ratio. Remember: <strong>Downward (↓, Zenith &lt; 90°) = Filter Muon</strong>, and <strong>Upward (↑, Zenith &gt; 90°) = Tag Neutrino</strong>!
      </p>
      <div class="profile-stats">
        <div class="profile-stat">
          <div class="profile-stat-k">Final Score</div>
          <div class="profile-stat-v">${snap.score}</div>
        </div>
        <div class="profile-stat">
          <div class="profile-stat-k">Neutrinos Logged</div>
          <div class="profile-stat-v">${snap.totalNeutrinosTagged}</div>
        </div>
        <div class="profile-stat">
          <div class="profile-stat-k">Muons Filtered</div>
          <div class="profile-stat-v">${snap.totalMuonsFiltered}</div>
        </div>
      </div>
      <div style="display:flex; justify-content:flex-end; gap:10px; flex-wrap:wrap;">
        <button id="modal-retry-btn" class="btn btn-primary">Retry Shift</button>
      </div>
    `;
    this.modalBackdrop.classList.remove('hidden');
    document.getElementById('modal-retry-btn')?.addEventListener('click', () => {
      this.cb.onUiClick();
      this.closeModal();
      this.cb.onRetry();
    });
  }

  public closeModal(): void {
    if (!this.modalOpen) return;
    this.modalOpen = false;
    this.modalBackdrop.classList.add('hidden');
    this.cb.onPauseChange(false);
  }
}
