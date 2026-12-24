import EventEmitter from 'eventemitter3';
import {
  formatEnergySci,
  getEnergyAnalogy,
  getPhysicistRank,
  SHIFTS
} from '../data/physicsData';
import { CONCEPTS, TUTORIAL_SEQUENCE } from '../data/concepts';
import type { ConceptId, EventReport, SaveProfile, ShowerEvent } from '../types';

export interface HudEvents {
  startRequested: (tutorialEnabled: boolean) => void;
  energyChanged: (energyLog: number) => void;
  traceRequested: () => void;
  replayFlashRequested: () => void;
  nextEventRequested: () => void;
  nextShiftRequested: () => void;
  restartRequested: () => void;
  muteToggled: () => void;
  modalStateChanged: (open: boolean) => void;
  uiClick: () => void;
}

export class HudController extends EventEmitter<HudEvents> {
  private titleOverlay: HTMLElement;
  private hudTop: HTMLElement;
  private hudBottom: HTMLElement;
  private eduModal: HTMLElement;
  private resultModal: HTMLElement;
  private summaryModal: HTMLElement;

  private btnStart: HTMLButtonElement;
  private chkTutorial: HTMLInputElement;
  private titleBestScore: HTMLElement;
  private titleBestTraced: HTMLElement;

  private hudShift: HTMLElement;
  private hudEvent: HTMLElement;
  private hudScore: HTMLElement;
  private hudStreak: HTMLElement;
  private objectiveBanner: HTMLElement;
  private btnGuide: HTMLButtonElement;
  private btnMute: HTMLButtonElement;

  private clueHits: HTMLElement;
  private clueSpread: HTMLElement;
  private clueCherenkov: HTMLElement;
  private clueNoiseBox: HTMLElement;
  private clueNoise: HTMLElement;
  private clueDriftBox: HTMLElement;
  private clueDrift: HTMLElement;

  private energySlider: HTMLInputElement;
  private energyReadout: HTMLElement;
  private energyAnalogy: HTMLElement;
  private energyGauge: HTMLElement;
  private gaugeSegs: HTMLElement[] = [];
  private btnEnergyMinus: HTMLButtonElement;
  private btnEnergyPlus: HTMLButtonElement;

  private aimStatus: HTMLElement;
  private btnTrace: HTMLButtonElement;

  private eduTag: HTMLElement;
  private eduTitle: HTMLElement;
  private eduGuideTabs: HTMLElement;
  private eduDiagram: HTMLElement;
  private eduBody: HTMLElement;
  private eduGlossary: HTMLElement;
  private eduStepIndicator: HTMLElement;
  private btnEduSkip: HTMLButtonElement;
  private btnEduNext: HTMLButtonElement;

  private resultTag: HTMLElement;
  private resultTitle: HTMLElement;
  private resDir: HTMLElement;
  private resEnergy: HTMLElement;
  private resPoints: HTMLElement;
  private resultDetail: HTMLElement;
  private resultFact: HTMLElement;
  private btnResultNext: HTMLButtonElement;

  private summaryTag: HTMLElement;
  private summaryTitle: HTMLElement;
  private summarySubtitle: HTMLElement;
  private summaryLog: HTMLElement;
  private summaryRank: HTMLElement;
  private btnSummaryNext: HTMLButtonElement;

  private conceptQueue: ConceptId[] = [];
  private currentConceptIndex = 0;
  private guideMode = false;
  private isCoarsePointer = false;
  private isFinalSummary = false;

  constructor() {
    super();
    this.isCoarsePointer =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(pointer: coarse)').matches);

    this.titleOverlay = this.el('title-overlay');
    this.hudTop = this.el('hud-top');
    this.hudBottom = this.el('hud-bottom');
    this.eduModal = this.el('edu-modal');
    this.resultModal = this.el('result-modal');
    this.summaryModal = this.el('summary-modal');

    this.btnStart = this.el('btn-start') as HTMLButtonElement;
    this.chkTutorial = this.el('chk-tutorial') as HTMLInputElement;
    this.titleBestScore = this.el('title-best-score');
    this.titleBestTraced = this.el('title-best-traced');

    this.hudShift = this.el('hud-shift');
    this.hudEvent = this.el('hud-event');
    this.hudScore = this.el('hud-score');
    this.hudStreak = this.el('hud-streak');
    this.objectiveBanner = this.el('objective-banner');
    this.btnGuide = this.el('btn-guide') as HTMLButtonElement;
    this.btnMute = this.el('btn-mute') as HTMLButtonElement;

    this.clueHits = this.el('clue-hits');
    this.clueSpread = this.el('clue-spread');
    this.clueCherenkov = this.el('clue-cherenkov');
    this.clueNoiseBox = this.el('clue-noise-box');
    this.clueNoise = this.el('clue-noise');
    this.clueDriftBox = this.el('clue-drift-box');
    this.clueDrift = this.el('clue-drift');

    this.energySlider = this.el('energy-slider') as HTMLInputElement;
    this.energyReadout = this.el('energy-readout');
    this.energyAnalogy = this.el('energy-analogy');
    this.energyGauge = this.el('energy-gauge');
    this.btnEnergyMinus = this.el('btn-energy-minus') as HTMLButtonElement;
    this.btnEnergyPlus = this.el('btn-energy-plus') as HTMLButtonElement;

    this.aimStatus = this.el('aim-status');
    this.btnTrace = this.el('btn-trace') as HTMLButtonElement;

    this.eduTag = this.el('edu-tag');
    this.eduTitle = this.el('edu-title');
    this.eduGuideTabs = this.el('edu-guide-tabs');
    this.eduDiagram = this.el('edu-diagram');
    this.eduBody = this.el('edu-body');
    this.eduGlossary = this.el('edu-glossary');
    this.eduStepIndicator = this.el('edu-step-indicator');
    this.btnEduSkip = this.el('btn-edu-skip') as HTMLButtonElement;
    this.btnEduNext = this.el('btn-edu-next') as HTMLButtonElement;

    this.resultTag = this.el('result-tag');
    this.resultTitle = this.el('result-title');
    this.resDir = this.el('res-dir');
    this.resEnergy = this.el('res-energy');
    this.resPoints = this.el('res-points');
    this.resultDetail = this.el('result-detail');
    this.resultFact = this.el('result-fact');
    this.btnResultNext = this.el('btn-result-next') as HTMLButtonElement;

    this.summaryTag = this.el('summary-tag');
    this.summaryTitle = this.el('summary-title');
    this.summarySubtitle = this.el('summary-subtitle');
    this.summaryLog = this.el('summary-log');
    this.summaryRank = this.el('summary-rank');
    this.btnSummaryNext = this.el('btn-summary-next') as HTMLButtonElement;

    this.buildEnergyGauge();
    this.bindEvents();
    this.updateEnergyDisplay(19.0);
  }

  private el(id: string): HTMLElement {
    const found = document.getElementById(id);
    if (!found) throw new Error(`Missing DOM element #${id}`);
    return found;
  }

  private buildEnergyGauge(): void {
    this.energyGauge.innerHTML = '';
    this.gaugeSegs = [];
    for (let i = 0; i < 16; i++) {
      const seg = document.createElement('div');
      seg.className = 'gauge-seg';
      this.energyGauge.appendChild(seg);
      this.gaugeSegs.push(seg);
    }
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.emit('uiClick');
      this.emit('startRequested', this.chkTutorial.checked);
    });

    this.energySlider.addEventListener('input', () => {
      const val = parseFloat(this.energySlider.value);
      this.updateEnergyDisplay(val);
      this.emit('energyChanged', val);
    });

    this.btnEnergyMinus.addEventListener('click', () => {
      const next = Math.max(18.0, Math.round((parseFloat(this.energySlider.value) - 0.1) * 10) / 10);
      this.setEnergyValue(next, true);
    });

    this.btnEnergyPlus.addEventListener('click', () => {
      const next = Math.min(20.5, Math.round((parseFloat(this.energySlider.value) + 0.1) * 10) / 10);
      this.setEnergyValue(next, true);
    });

    this.btnTrace.addEventListener('click', () => {
      this.emit('traceRequested');
    });

    this.btnMute.addEventListener('click', () => {
      this.emit('muteToggled');
    });

    this.btnGuide.addEventListener('click', () => {
      this.emit('uiClick');
      this.openFieldGuide();
    });

    const btnReplayFlash = document.getElementById('btn-replay-flash');
    btnReplayFlash?.addEventListener('click', () => {
      this.emit('replayFlashRequested');
    });

    this.btnEduNext.addEventListener('click', () => {
      this.emit('uiClick');
      if (this.guideMode) {
        this.closeEduModal();
        return;
      }
      if (this.currentConceptIndex < this.conceptQueue.length - 1) {
        this.currentConceptIndex++;
        this.renderCurrentConcept();
      } else {
        this.closeEduModal();
      }
    });

    this.btnEduSkip.addEventListener('click', () => {
      this.emit('uiClick');
      this.closeEduModal();
    });

    this.btnResultNext.addEventListener('click', () => {
      this.emit('uiClick');
      this.resultModal.classList.add('hidden');
      this.emit('modalStateChanged', false);
      this.emit('nextEventRequested');
    });

    this.btnSummaryNext.addEventListener('click', () => {
      this.emit('uiClick');
      this.summaryModal.classList.add('hidden');
      this.emit('modalStateChanged', false);
      if (this.isFinalSummary) {
        this.emit('restartRequested');
      } else {
        this.emit('nextShiftRequested');
      }
    });
  }

  public setProfileStats(profile: SaveProfile): void {
    this.titleBestScore.textContent = `Best Score: ${profile.highScore}`;
    this.titleBestTraced.textContent = `Sources Traced: ${profile.totalSourcesTraced}`;
    this.chkTutorial.checked = !profile.tutorialSeen;
  }

  public setMuteIcon(muted: boolean): void {
    this.btnMute.textContent = muted ? '🔇' : '🔊';
  }

  public showTitle(): void {
    this.titleOverlay.classList.remove('hidden');
    this.hudTop.classList.add('hidden');
    this.hudBottom.classList.add('hidden');
    this.eduModal.classList.add('hidden');
    this.resultModal.classList.add('hidden');
    this.summaryModal.classList.add('hidden');
  }

  public showGameplayHud(): void {
    this.titleOverlay.classList.add('hidden');
    this.hudTop.classList.remove('hidden');
    this.hudBottom.classList.remove('hidden');
  }

  public updateHudMetrics(
    shiftNum: number,
    eventInShift: number,
    eventsInShift: number,
    score: number,
    streak: number
  ): void {
    this.hudShift.textContent = `${shiftNum} / ${SHIFTS.length}`;
    this.hudEvent.textContent = `${eventInShift} / ${eventsInShift}`;
    this.hudScore.textContent = String(score);
    this.hudStreak.textContent = streak > 0 ? `${streak}×` : '0';
  }

  public updateEventClues(
    ev: ShowerEvent,
    remainingNoise: number,
    remainingDrift: number
  ): void {
    this.clueHits.textContent = `${ev.signalStationCount}`;
    this.clueSpread.textContent = `${ev.cascadeSpreadKm.toFixed(1)} km`;
    this.clueCherenkov.textContent = `${ev.cherenkovIntensityPct}%`;

    if (ev.noiseCount > 0) {
      this.clueNoiseBox.classList.remove('hidden');
      this.clueNoise.textContent = remainingNoise > 0 ? `${remainingNoise} left` : 'Clean';
      this.clueNoiseBox.classList.toggle('alert-noise', remainingNoise > 0);
    } else {
      this.clueNoiseBox.classList.add('hidden');
    }

    if (ev.driftCount > 0) {
      this.clueDriftBox.classList.remove('hidden');
      this.clueDrift.textContent = remainingDrift > 0 ? `${remainingDrift} drift` : 'Synced';
      this.clueDriftBox.classList.toggle('alert-drift', remainingDrift > 0);
    } else {
      this.clueDriftBox.classList.add('hidden');
    }

    // Dynamic helpful objective prompt
    const tapVerb = this.isCoarsePointer ? 'Tap' : 'Click';
    if (remainingNoise > 0) {
      this.objectiveBanner.textContent = `Step 1: ${tapVerb} ${remainingNoise} magenta NOISE station${remainingNoise > 1 ? 's' : ''} to purge stray static.`;
    } else if (remainingDrift > 0) {
      this.objectiveBanner.textContent = `Step 1: ${tapVerb} ${remainingDrift} amber DRIFT station${remainingDrift > 1 ? 's' : ''} to re-zero atomic clocks.`;
    } else if (ev.isOmgEvent) {
      this.objectiveBanner.textContent = `EXTREME "OH-MY-GOD" SHOWER! Aim back to the galaxy jet & spike the Energy Gauge!`;
    } else {
      this.objectiveBanner.textContent = `${this.isCoarsePointer ? 'Drag on array or tap' : 'Drag array or click'} a Galaxy Jet to aim from 0 ns, then tune Energy & Trace.`;
    }
  }

  public updateAimStatus(sourceName: string | null, angleDeg: number | null): void {
    if (sourceName && angleDeg !== null) {
      this.aimStatus.textContent = `AIM: ${sourceName.toUpperCase()}`;
      this.btnTrace.disabled = false;
    } else {
      this.aimStatus.textContent = this.isCoarsePointer
        ? 'AIM: DRAG ARRAY OR TAP GALAXY'
        : 'AIM: DRAG ARRAY OR CLICK GALAXY';
      this.btnTrace.disabled = true;
    }
  }

  public setEnergyValue(val: number, emitEvent = false): void {
    const clamped = Math.max(18.0, Math.min(20.5, Math.round(val * 10) / 10));
    this.energySlider.value = clamped.toFixed(1);
    this.updateEnergyDisplay(clamped);
    if (emitEvent) {
      this.emit('energyChanged', clamped);
    }
  }

  private updateEnergyDisplay(logVal: number): void {
    this.energyReadout.textContent = formatEnergySci(logVal);
    this.energyAnalogy.textContent = getEnergyAnalogy(logVal);
    const norm = (logVal - 18.0) / 2.5;
    const litCount = Math.max(1, Math.round(norm * this.gaugeSegs.length));
    this.gaugeSegs.forEach((seg, i) => {
      seg.className = 'gauge-seg';
      if (i < litCount) {
        if (i >= 13) seg.classList.add('lit-omg');
        else if (i >= 9) seg.classList.add('lit-high');
        else if (i >= 5) seg.classList.add('lit-mid');
        else seg.classList.add('lit-low');
      }
    });
  }

  public showTutorial(): void {
    this.guideMode = false;
    this.conceptQueue = [...TUTORIAL_SEQUENCE];
    this.currentConceptIndex = 0;
    this.eduGuideTabs.classList.add('hidden');
    this.btnEduSkip.classList.remove('hidden');
    this.renderCurrentConcept();
    this.eduModal.classList.remove('hidden');
    this.emit('modalStateChanged', true);
  }

  public showConceptPopup(id: ConceptId): void {
    this.guideMode = false;
    this.conceptQueue = [id];
    this.currentConceptIndex = 0;
    this.eduGuideTabs.classList.add('hidden');
    this.btnEduSkip.classList.add('hidden');
    this.renderCurrentConcept();
    this.eduModal.classList.remove('hidden');
    this.emit('modalStateChanged', true);
  }

  public openFieldGuide(): void {
    this.guideMode = true;
    const allIds: ConceptId[] = [
      'air_shower',
      'timing_pips',
      'energy_calc',
      'noise_filter',
      'sensor_drift',
      'omg_particle'
    ];
    this.conceptQueue = allIds;
    this.currentConceptIndex = 0;
    this.eduGuideTabs.classList.remove('hidden');
    this.btnEduSkip.classList.add('hidden');
    this.renderGuideTabs();
    this.renderCurrentConcept();
    this.eduModal.classList.remove('hidden');
    this.emit('modalStateChanged', true);
  }

  private renderGuideTabs(): void {
    this.eduGuideTabs.innerHTML = '';
    this.conceptQueue.forEach((cid, idx) => {
      const btn = document.createElement('button');
      btn.className = `guide-tab${idx === this.currentConceptIndex ? ' active' : ''}`;
      btn.textContent = CONCEPTS[cid].tabLabel;
      btn.addEventListener('click', () => {
        this.emit('uiClick');
        this.currentConceptIndex = idx;
        this.renderGuideTabs();
        this.renderCurrentConcept();
      });
      this.eduGuideTabs.appendChild(btn);
    });
  }

  private renderCurrentConcept(): void {
    const entry = CONCEPTS[this.conceptQueue[this.currentConceptIndex]];
    this.eduTag.textContent = this.guideMode ? 'OBSERVATORY FIELD GUIDE' : entry.tag;
    this.eduTitle.textContent = entry.title;
    this.eduDiagram.innerHTML = entry.svgDiagram;
    this.eduBody.textContent = entry.body;
    this.eduGlossary.innerHTML = `<strong>Key Term — ${entry.glossaryTerm}:</strong> ${entry.glossaryDef}`;

    if (this.guideMode) {
      this.eduStepIndicator.textContent = 'Reference Diagrams';
      this.btnEduNext.textContent = 'CLOSE GUIDE';
    } else if (this.conceptQueue.length > 1) {
      this.eduStepIndicator.textContent = `Step ${this.currentConceptIndex + 1} of ${this.conceptQueue.length}`;
      this.btnEduNext.textContent =
        this.currentConceptIndex === this.conceptQueue.length - 1 ? 'BEGIN SHIFT' : 'NEXT STEP →';
    } else {
      this.eduStepIndicator.textContent = 'Observatory Alert';
      this.btnEduNext.textContent = 'GOT IT — CONTINUE';
    }
  }

  public closeEduModal(): void {
    if (this.eduModal.classList.contains('hidden')) return;
    this.eduModal.classList.add('hidden');
    this.emit('modalStateChanged', false);
  }

  public showEventReport(report: EventReport, isLastEventInShift: boolean): void {
    this.resultTag.textContent = report.isOmgEvent
      ? 'LEGENDARY "OH-MY-GOD" EVENT RECONSTRUCTED'
      : 'SHOWER RECONSTRUCTION REPORT';
    this.resultTitle.textContent = report.sourceMatched
      ? `Traced to ${report.sourceName}!`
      : `Close! True Source: ${report.sourceName}`;

    this.resDir.textContent = `±${report.angleErrorDeg}°`;
    this.resEnergy.textContent = `${report.energyAccuracyPct}%`;
    this.resPoints.textContent = `+${report.pointsEarned}`;

    const bonusParts: string[] = [];
    if (report.noiseTotal > 0) {
      bonusParts.push(`Noise Filtered: ${report.noiseCleared}/${report.noiseTotal}`);
    }
    if (report.driftTotal > 0) {
      bonusParts.push(`Clocks Synced: ${report.driftCalibrated}/${report.driftTotal}`);
    }
    const bonusLine = bonusParts.length > 0 ? ` (${bonusParts.join(' • ')})` : '';

    this.resultDetail.textContent =
      `True Energy: ${formatEnergySci(report.trueEnergyLog)} vs. Your Estimate: ${formatEnergySci(report.guessedEnergyLog)}.${bonusLine}`;
    this.resultFact.textContent = `Astrophysics Note: ${report.fact}`;
    this.btnResultNext.textContent = isLastEventInShift ? 'VIEW SHIFT SUMMARY' : 'NEXT COSMIC RAY';

    this.resultModal.classList.remove('hidden');
    this.emit('modalStateChanged', true);
  }

  public showShiftSummary(
    shiftNum: number,
    reports: EventReport[],
    totalScore: number,
    isCampaignComplete: boolean
  ): void {
    this.isFinalSummary = isCampaignComplete;
    const shiftCfg = SHIFTS[Math.min(shiftNum - 1, SHIFTS.length - 1)];

    this.summaryTag.textContent = isCampaignComplete
      ? 'OBSERVATORY CAMPAIGN COMPLETE'
      : `SHIFT ${shiftNum} LOG COMPLETE`;
    this.summaryTitle.textContent = isCampaignComplete
      ? 'All 5 Observatory Shifts Complete!'
      : `Shift ${shiftNum}: ${shiftCfg.title} Complete`;

    const matched = reports.filter((r) => r.sourceMatched).length;
    this.summarySubtitle.textContent = isCampaignComplete
      ? `You traced ${matched} of ${reports.length} cosmic air-showers—including the "Oh-My-God" particle—back to their distant active galaxy jets!`
      : `Great work! You accurately matched ${matched} of ${reports.length} cosmic-ray sources this shift. Ready for deeper desert observations?`;

    this.summaryLog.innerHTML = '';
    for (const r of reports) {
      const row = document.createElement('div');
      row.className = 'log-row';
      const badge = r.sourceMatched ? '✓' : '△';
      const omgBadge = r.isOmgEvent ? ' ⚡OMG' : '';
      row.innerHTML = `
        <span><strong>${badge} ${r.sourceName}${omgBadge}</strong></span>
        <span style="color: var(--cyan-soft);">${formatEnergySci(r.trueEnergyLog)} • +${r.pointsEarned} pts</span>
      `;
      this.summaryLog.appendChild(row);
    }

    this.summaryRank.textContent = `Rank: ${getPhysicistRank(totalScore)} (${totalScore} pts)`;
    this.btnSummaryNext.textContent = isCampaignComplete ? 'NEW OBSERVATION RUN' : `START SHIFT ${shiftNum + 1}`;

    this.summaryModal.classList.remove('hidden');
    this.emit('modalStateChanged', true);
  }

  public isAnyModalOpen(): boolean {
    return (
      !this.eduModal.classList.contains('hidden') ||
      !this.resultModal.classList.contains('hidden') ||
      !this.summaryModal.classList.contains('hidden')
    );
  }

  public dismissActiveModal(): void {
    if (!this.eduModal.classList.contains('hidden')) {
      this.btnEduNext.click();
    } else if (!this.resultModal.classList.contains('hidden')) {
      this.btnResultNext.click();
    } else if (!this.summaryModal.classList.contains('hidden')) {
      this.btnSummaryNext.click();
    }
  }
}
