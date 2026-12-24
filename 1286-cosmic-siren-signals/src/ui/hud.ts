import { ConceptCard, CosmicEvent, EventMeasurement, MissionPhase } from '../types';
import { CONCEPT_CARDS, CONCEPT_ORDER } from '../data/concepts';
import { mpcToMillionLightYears } from '../data/events';

export interface HudCallbacks {
  onStart: () => void;
  onLockAction: () => void;
  onConceptDismiss: () => void;
  onNextEvent: () => void;
  onPlayAgain: () => void;
  onToggleMute: () => void;
}

export class HudManager {
  private hudTop = document.getElementById('hud-top')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private guideBanner = document.getElementById('guide-banner')!;
  private guideBadge = document.getElementById('guide-badge')!;
  private guideText = document.getElementById('guide-text')!;

  private eventNameEl = document.getElementById('hud-event-name')!;
  private scoreEl = document.getElementById('hud-score')!;
  private h0El = document.getElementById('hud-h0')!;
  private muteBtn = document.getElementById('btn-mute')!;

  private tele1Label = document.getElementById('tele-1-label')!;
  private tele1Val = document.getElementById('tele-1-val')!;
  private tele2Label = document.getElementById('tele-2-label')!;
  private tele2Val = document.getElementById('tele-2-val')!;
  private coherenceLabel = document.getElementById('coherence-label')!;
  private coherencePct = document.getElementById('coherence-pct')!;
  private coherenceFill = document.getElementById('coherence-fill')!;
  private lockBtn = document.getElementById('btn-lock')!;

  private titleOverlay = document.getElementById('title-overlay')!;
  private conceptModal = document.getElementById('concept-modal')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptTag = document.getElementById('concept-tag')!;
  private conceptBody = document.getElementById('concept-body')!;
  private conceptAnalogy = document.getElementById('concept-analogy')!;

  private resultModal = document.getElementById('result-modal')!;
  private resultTitle = document.getElementById('result-title')!;
  private resultEventTag = document.getElementById('result-event-tag')!;
  private resultSummary = document.getElementById('result-summary')!;
  private resAccuracy = document.getElementById('res-accuracy')!;
  private resPoints = document.getElementById('res-points')!;
  private resDistance = document.getElementById('res-distance')!;
  private resLy = document.getElementById('res-ly')!;
  private resRedshift = document.getElementById('res-redshift')!;
  private resVelocity = document.getElementById('res-velocity')!;
  private resH0 = document.getElementById('res-h0')!;
  private resH0Avg = document.getElementById('res-h0-avg')!;
  private resScienceNote = document.getElementById('result-science-note')!;
  private nextEventBtn = document.getElementById('btn-next-event')!;

  private glossaryModal = document.getElementById('glossary-modal')!;
  private glossaryList = document.getElementById('glossary-list')!;

  private completeModal = document.getElementById('complete-modal')!;
  private completeSummary = document.getElementById('complete-summary')!;
  private compScore = document.getElementById('comp-score')!;
  private compBest = document.getElementById('comp-best')!;
  private compH0 = document.getElementById('comp-h0')!;

  constructor(callbacks: HudCallbacks) {
    document.getElementById('btn-start')!.addEventListener('click', () => callbacks.onStart());
    this.lockBtn.addEventListener('click', () => callbacks.onLockAction());
    document.getElementById('btn-concept-ok')!.addEventListener('click', () => {
      this.hideConcept();
      callbacks.onConceptDismiss();
    });
    this.nextEventBtn.addEventListener('click', () => {
      this.hideResult();
      callbacks.onNextEvent();
    });
    document.getElementById('btn-play-again')!.addEventListener('click', () => {
      this.hideComplete();
      callbacks.onPlayAgain();
    });
    this.muteBtn.addEventListener('click', () => callbacks.onToggleMute());

    const openGlossary = () => this.showGlossary();
    document.getElementById('btn-guide')!.addEventListener('click', openGlossary);
    document.getElementById('btn-title-guide')!.addEventListener('click', openGlossary);
    document.getElementById('btn-glossary-close')!.addEventListener('click', () => this.hideGlossary());

    this.populateGlossary();
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = '';
    for (const id of CONCEPT_ORDER) {
      const c = CONCEPT_CARDS[id];
      if (!c) continue;
      const item = document.createElement('div');
      item.className = 'glossary-item';
      item.innerHTML = `<h4>${c.title}</h4><p>${c.body}</p><p style="margin-top:6px; color:#8af1ff;"><em>Analogy:</em> ${c.analogy}</p>`;
      this.glossaryList.appendChild(item);
    }
  }

  setMuteLabel(muted: boolean): void {
    this.muteBtn.textContent = muted ? 'Muted' : 'Sound On';
  }

  showTitle(): void {
    this.titleOverlay.classList.remove('hidden');
    this.hudTop.classList.add('hidden');
    this.hudBottom.classList.add('hidden');
    this.guideBanner.classList.add('hidden');
    this.resultModal.classList.add('hidden');
    this.completeModal.classList.add('hidden');
  }

  showGameplay(): void {
    this.titleOverlay.classList.add('hidden');
    this.hudTop.classList.remove('hidden');
    this.hudBottom.classList.remove('hidden');
    this.guideBanner.classList.remove('hidden');
    this.completeModal.classList.add('hidden');
  }

  updateTopHud(event: CosmicEvent, levelIndex: number, totalLevels: number, score: number, avgH0: number | null): void {
    this.eventNameEl.textContent = `${event.code} (${levelIndex + 1}/${totalLevels})`;
    this.scoreEl.textContent = score.toLocaleString();
    this.h0El.textContent = avgH0 !== null ? `${avgH0.toFixed(1)}` : '--';
  }

  setGuideBanner(badge: string, text: string, isRewind = false): void {
    this.guideBanner.classList.remove('hidden');
    this.guideBanner.classList.toggle('rewind-mode', isRewind);
    this.guideBadge.textContent = badge;
    this.guideText.textContent = text;
  }

  updateBottomTelemetry(
    phase: MissionPhase,
    event: CosmicEvent,
    coherence: number,
    timeOffsetSec: number,
    currentZ: number,
    currentVelKmS: number
  ): void {
    const pct = Math.round(coherence * 100);
    this.coherencePct.textContent = `${pct}%`;
    this.coherenceFill.style.width = `${pct}%`;

    if (phase === 'align_wave') {
      this.tele1Label.textContent = 'LIGO Distance';
      this.tele1Val.textContent = `${event.distanceMpc.toFixed(0)} Mpc`;
      this.tele2Label.textContent = 'Fermi Delay';
      const sign = timeOffsetSec >= 0 ? '+' : '';
      this.tele2Val.textContent = `${sign}${timeOffsetSec.toFixed(1)}s`;
      this.coherenceLabel.textContent = 'Wave Alignment';
      this.lockBtn.textContent = 'Lock Signal';
      this.lockBtn.classList.toggle('ready-pulse', coherence >= 0.78);
    } else if (phase === 'calibrate_redshift') {
      this.tele1Label.textContent = 'Redshift (z)';
      this.tele1Val.textContent = currentZ.toFixed(4);
      this.tele2Label.textContent = 'Galaxy Speed';
      this.tele2Val.textContent = `${Math.round(currentVelKmS).toLocaleString()} km/s`;
      this.coherenceLabel.textContent = 'Spectrum Match';
      this.lockBtn.textContent = 'Measure Expansion';
      this.lockBtn.classList.toggle('ready-pulse', coherence >= 0.78);
    } else {
      this.lockBtn.classList.remove('ready-pulse');
    }
  }

  showConcept(card: ConceptCard): void {
    this.conceptTitle.textContent = card.title;
    this.conceptTag.textContent = card.tag;
    this.conceptBody.textContent = card.body;
    this.conceptAnalogy.innerHTML = `<strong>Everyday Analogy:</strong> ${card.analogy}`;
    this.conceptModal.classList.remove('hidden');
  }

  hideConcept(): void {
    this.conceptModal.classList.add('hidden');
  }

  isModalOpen(): boolean {
    return (
      !this.conceptModal.classList.contains('hidden') ||
      !this.resultModal.classList.contains('hidden') ||
      !this.glossaryModal.classList.contains('hidden') ||
      !this.completeModal.classList.contains('hidden') ||
      !this.titleOverlay.classList.contains('hidden')
    );
  }

  showResult(
    event: CosmicEvent,
    measurement: EventMeasurement,
    avgH0: number,
    isFinalEvent: boolean
  ): void {
    this.resultTitle.textContent = 'Golden Kilonova Confirmed!';
    this.resultEventTag.textContent = `${event.code} • ${event.hostGalaxy}`;
    this.resultSummary.textContent = `You united LIGO’s gravitational-wave chirp with Fermi’s gamma-ray burst and 70 optical telescopes to measure cosmic expansion directly!`;

    this.resAccuracy.textContent = `${Math.round(measurement.combinedAccuracy * 100)}%`;
    this.resPoints.textContent = `+${measurement.pointsEarned.toLocaleString()} pts`;

    this.resDistance.textContent = `${measurement.distanceMpc.toFixed(0)} Mpc`;
    this.resLy.textContent = `~${Math.round(mpcToMillionLightYears(measurement.distanceMpc))}M light-years`;

    this.resRedshift.textContent = `z = ${measurement.redshiftZ.toFixed(4)}`;
    this.resVelocity.textContent = `${Math.round(measurement.velocityKmS).toLocaleString()} km/s`;

    this.resH0.textContent = `${measurement.h0Measured.toFixed(1)} km/s/Mpc`;
    this.resH0Avg.textContent = `Observatory Avg: ${avgH0.toFixed(1)} km/s/Mpc`;

    this.resScienceNote.innerHTML = `<strong>Discovery Log:</strong> ${event.scienceNote}`;
    this.nextEventBtn.textContent = isFinalEvent ? 'View Hubble Report' : 'Next Cosmic Event';
    this.resultModal.classList.remove('hidden');
  }

  hideResult(): void {
    this.resultModal.classList.add('hidden');
  }

  showGlossary(): void {
    this.glossaryModal.classList.remove('hidden');
  }

  hideGlossary(): void {
    this.glossaryModal.classList.add('hidden');
  }

  showComplete(totalScore: number, highScore: number, avgH0: number, eventsCount: number): void {
    this.completeSummary.textContent = `Outstanding work, Coordinator! You correlated all ${eventsCount} neutron star Standard Sirens across 470 million light-years to build an independent Cosmic Expansion measurement.`;
    this.compScore.textContent = totalScore.toLocaleString();
    this.compBest.textContent = `Best: ${highScore.toLocaleString()}`;
    this.compH0.textContent = `${avgH0.toFixed(1)} km/s/Mpc`;
    this.completeModal.classList.remove('hidden');
  }

  hideComplete(): void {
    this.completeModal.classList.add('hidden');
  }
}
