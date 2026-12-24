import { OBSERVATORIES, TARGETS } from './data';
import type {
  BaselineLink,
  ConceptId,
  GameScreen,
  Observatory,
  ProjectedObservatory,
  TargetConfig,
  TargetId,
  TutorialState,
  UVPoint,
} from './types';

export interface SimCallbacks {
  onConceptTrigger: (id: ConceptId) => void;
  onFocusLocked: (target: TargetConfig, scoreAwarded: number) => void;
  onSfx: (name: 'click' | 'link' | 'stitch' | 'filter' | 'noise' | 'focus') => void;
  onStateChange: () => void;
}

const UV_GRID_SIZE = 20; // 20x20 virtual lens grid (circular mask)

export class EventHorizonSim {
  public screen: GameScreen = 'title';
  public targetId: TargetId = 'm87';
  public score = 0;
  public lives = 3; // Compatibility with standard GameHandle contract
  public completedTargets = new Set<TargetId>();
  public seenConcepts = new Set<ConceptId>();

  public earthAngle = 1.35; // Radians — starts showing Americas + Hawaii + Spain + Antarctica
  public spinSpeed = 1; // 0 = paused, 1 = normal, 2 = fast
  public paused = false;
  public elapsedTime = 0;

  public links: BaselineLink[] = [];
  public selectedObsId: string | null = null;
  public hoveredObsId: string | null = null;

  public tunedFreq = 230; // GHz (range 200 to 360)
  public optimalFreq = 230; // GHz
  public stormPulse = 0; // 0..1 temporary atmospheric gust

  public uvCoverage = 0; // 0..100
  public signalClarity = 62; // 0..100
  public phaseNoise = 38; // 0..100
  public stitchedCount = 0;
  public stitchedTriangles: Array<[string, string, string]> = [];

  public uvPoints: UVPoint[] = [];
  private uvBins = new Uint8Array(UV_GRID_SIZE * UV_GRID_SIZE);
  private totalCircularBins = 0;

  public focusLocked = false;
  public focusFlashTimer = 0;
  public focusHoldTimer = 0;
  public showUvOverlay = true;

  public tutorial: TutorialState = { active: true, step: 0 };
  private noiseAlertTimer = 0;
  private dopplerAlertSent = false;
  private earthRotationAccum = 0;

  public callbacks: SimCallbacks;

  constructor(callbacks: SimCallbacks) {
    this.callbacks = callbacks;
    this.computeTotalCircularBins();
    this.resetTarget('m87', false);
  }

  private computeTotalCircularBins(): void {
    let count = 0;
    const half = UV_GRID_SIZE / 2;
    for (let y = 0; y < UV_GRID_SIZE; y++) {
      for (let x = 0; x < UV_GRID_SIZE; x++) {
        const dx = (x + 0.5 - half) / half;
        const dy = (y + 0.5 - half) / half;
        const r2 = dx * dx + dy * dy;
        if (r2 <= 0.96 && r2 >= 0.04) {
          count++;
        }
      }
    }
    this.totalCircularBins = Math.max(1, count);
  }

  public getTarget(): TargetConfig {
    return TARGETS[this.targetId];
  }

  public startGame(): void {
    this.screen = 'playing';
    this.paused = false;
    this.resetTarget(this.targetId, false);
    this.callbacks.onStateChange();
  }

  public selectTarget(id: TargetId, triggerIntro = true): void {
    this.targetId = id;
    this.resetTarget(id, triggerIntro);
    this.callbacks.onStateChange();
  }

  public resetTarget(id: TargetId, triggerIntro: boolean): void {
    this.targetId = id;
    const cfg = TARGETS[id];
    this.links = [];
    this.selectedObsId = null;
    this.uvPoints = [];
    this.uvBins.fill(0);
    this.uvCoverage = 0;
    this.stitchedCount = 0;
    this.stitchedTriangles = [];
    this.focusLocked = false;
    this.focusFlashTimer = 0;
    this.focusHoldTimer = 0;
    this.earthAngle = 1.42; // Americas centered nicely
    this.spinSpeed = 1;
    this.tunedFreq = id === 'm87' ? 215 : 235; // Start slightly off so player tunes Spectral Filter!
    this.optimalFreq = cfg.baseOptimalFreq;
    this.phaseNoise = cfg.baseNoiseLevel;
    this.signalClarity = Math.max(20, 100 - this.phaseNoise);
    this.stormPulse = 0;
    this.noiseAlertTimer = 0;
    this.earthRotationAccum = 0;
    this.dopplerAlertSent = false;

    if (id === 'm87' && !this.completedTargets.has('m87')) {
      this.tutorial = { active: true, step: 0 };
    } else {
      this.tutorial = { active: false, step: 4 };
    }

    if (triggerIntro && this.screen === 'playing' && id === 'sgra') {
      this.triggerConcept('sgra_flicker');
    }
  }

  public triggerConcept(id: ConceptId): void {
    if (this.seenConcepts.has(id)) return;
    this.seenConcepts.add(id);
    this.callbacks.onConceptTrigger(id);
  }

  public setSpinSpeed(speed: number): void {
    this.spinSpeed = Math.max(0, Math.min(2, speed));
    this.callbacks.onSfx('click');
    this.callbacks.onStateChange();
  }

  public nudgeEarth(deltaRad: number): void {
    this.earthAngle = (this.earthAngle + deltaRad + Math.PI * 2) % (Math.PI * 2);
    this.earthRotationAccum += Math.abs(deltaRad);
    if (this.links.length > 0) {
      this.sampleUVCoverage();
      if (this.tutorial.active && this.tutorial.step === 1 && this.earthRotationAccum > 0.35) {
        this.tutorial.step = 2;
        this.triggerConcept('phase_noise');
      }
    }
    this.callbacks.onStateChange();
  }

  public setTunedFreq(freqGHz: number): void {
    const clamped = Math.max(200, Math.min(360, Math.round(freqGHz)));
    if (clamped !== this.tunedFreq) {
      this.tunedFreq = clamped;
      const dist = Math.abs(this.tunedFreq - this.optimalFreq);
      if (dist <= 10) {
        this.callbacks.onSfx('filter');
        if (this.tutorial.active && this.tutorial.step === 2) {
          this.tutorial.step = 3;
          this.triggerConcept('spectral_filter');
        }
      }
      this.callbacks.onStateChange();
    }
  }

  public clearLinks(): void {
    this.links = [];
    this.selectedObsId = null;
    this.recomputeStitches();
    this.callbacks.onSfx('click');
    this.callbacks.onStateChange();
  }

  public toggleBaseline(obsAId: string, obsBId: string): boolean {
    if (obsAId === obsBId) return false;
    const [a, b] = obsAId < obsBId ? [obsAId, obsBId] : [obsBId, obsAId];
    const id = `${a}__${b}`;
    const existingIdx = this.links.findIndex((l) => l.id === id);
    if (existingIdx >= 0) {
      this.links.splice(existingIdx, 1);
      this.recomputeStitches();
      this.callbacks.onSfx('click');
      this.callbacks.onStateChange();
      return false;
    }

    const obsA = OBSERVATORIES.find((o) => o.id === a);
    const obsB = OBSERVATORIES.find((o) => o.id === b);
    if (!obsA || !obsB) return false;

    const isShortPair = obsA.shortPairId === obsB.id || obsB.shortPairId === obsA.id;
    const lengthKm = this.computeGreatCircleKm(obsA, obsB);

    const prevStitched = this.stitchedCount;
    this.links.push({
      id,
      a,
      b,
      isShortPair,
      stitched: isShortPair,
      lengthKm,
    });

    this.recomputeStitches();
    this.sampleUVCoverage();

    if (this.stitchedCount > prevStitched) {
      this.callbacks.onSfx('stitch');
      this.triggerConcept('baseline_stitching');
      if (this.tutorial.active && this.tutorial.step <= 3) {
        this.tutorial.step = 4;
        this.tutorial.active = false;
      }
    } else {
      this.callbacks.onSfx('link');
    }

    if (this.links.length === 1) {
      this.triggerConcept('vlbi');
      if (this.tutorial.active && this.tutorial.step === 0) {
        this.tutorial.step = 1;
      }
    }

    this.callbacks.onStateChange();
    return true;
  }

  private recomputeStitches(): void {
    const adj = new Map<string, Set<string>>();
    for (const link of this.links) {
      link.stitched = link.isShortPair;
      if (!adj.has(link.a)) adj.set(link.a, new Set());
      if (!adj.has(link.b)) adj.set(link.b, new Set());
      adj.get(link.a)!.add(link.b);
      adj.get(link.b)!.add(link.a);
    }

    const triangles: Array<[string, string, string]> = [];
    const seenTri = new Set<string>();
    for (const link of this.links) {
      const neighborsA = adj.get(link.a);
      const neighborsB = adj.get(link.b);
      if (!neighborsA || !neighborsB) continue;
      for (const c of neighborsA) {
        if (neighborsB.has(c)) {
          const sorted = [link.a, link.b, c].sort() as [string, string, string];
          const key = sorted.join('|');
          if (!seenTri.has(key)) {
            seenTri.add(key);
            triangles.push(sorted);
          }
          link.stitched = true;
        }
      }
    }

    this.stitchedTriangles = triangles;
    const shortPairsCount = this.links.filter((l) => l.isShortPair).length;
    this.stitchedCount = triangles.length + shortPairsCount;
  }

  private computeGreatCircleKm(a: Observatory, b: Observatory): number {
    const toRad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * toRad;
    const dLon = (b.lon - a.lon) * toRad;
    const lat1 = a.lat * toRad;
    const lat2 = b.lat * toRad;
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return Math.round(2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h))));
  }

  public projectObservatories(cx: number, cy: number, radius: number): ProjectedObservatory[] {
    const toRad = Math.PI / 180;
    return OBSERVATORIES.map((obs) => {
      const latR = obs.lat * toRad;
      const lonR = obs.lon * toRad + this.earthAngle;
      const x3 = Math.cos(latR) * Math.sin(lonR);
      const y3 = -Math.sin(latR);
      const z3 = Math.cos(latR) * Math.cos(lonR);
      return {
        obs,
        x: cx + x3 * radius,
        y: cy + y3 * radius,
        z: z3,
        visible: z3 > -0.18, // Slight limb tolerance so mountain-top dishes stay clickable smoothly
      };
    });
  }

  private sampleUVCoverage(): void {
    const toRad = Math.PI / 180;
    const half = UV_GRID_SIZE / 2;

    for (const link of this.links) {
      const obsA = OBSERVATORIES.find((o) => o.id === link.a);
      const obsB = OBSERVATORIES.find((o) => o.id === link.b);
      if (!obsA || !obsB) continue;

      const latA = obsA.lat * toRad;
      const lonA = obsA.lon * toRad + this.earthAngle;
      const latB = obsB.lat * toRad;
      const lonB = obsB.lon * toRad + this.earthAngle;

      // 3D baseline vector projected onto celestial UV plane
      const ax = Math.cos(latA) * Math.sin(lonA);
      const ay = Math.sin(latA);
      const bx = Math.cos(latB) * Math.sin(lonB);
      const by = Math.sin(latB);

      const u = Math.max(-0.96, Math.min(0.96, (bx - ax) * 0.56));
      const v = Math.max(-0.96, Math.min(0.96, (by - ay) * 0.56));

      // Record both conjugate points (u, v) and (-u, -v) — real radio interferometry Hermitian symmetry!
      const brushRadius = link.stitched ? 2 : 1;
      this.stampUvBin(u, v, brushRadius, half);
      this.stampUvBin(-u, -v, brushRadius, half);

      if (this.uvPoints.length > 900) {
        this.uvPoints.splice(0, 2);
      }
      this.uvPoints.push({ u, v, stitched: link.stitched });
      this.uvPoints.push({ u: -u, v: -v, stitched: link.stitched });
    }

    // Recalculate coverage percentage
    let filled = 0;
    for (let y = 0; y < UV_GRID_SIZE; y++) {
      for (let x = 0; x < UV_GRID_SIZE; x++) {
        const dx = (x + 0.5 - half) / half;
        const dy = (y + 0.5 - half) / half;
        const r2 = dx * dx + dy * dy;
        if (r2 <= 0.96 && r2 >= 0.04 && this.uvBins[y * UV_GRID_SIZE + x] > 0) {
          filled++;
        }
      }
    }

    // Stitched baselines help bridge remaining diffraction gaps cleanly
    const stitchBridgeBonus = Math.min(14, this.stitchedCount * 5.5);
    const rawPct = (filled / this.totalCircularBins) * 100;
    this.uvCoverage = Math.min(100, Math.round(rawPct * 1.18 + (this.links.length > 0 ? stitchBridgeBonus : 0)));
  }

  private stampUvBin(u: number, v: number, radius: number, half: number): void {
    const gx = Math.floor((u + 1) * half);
    const gy = Math.floor((v + 1) * half);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > radius * radius) continue;
        const nx = gx + dx;
        const ny = gy + dy;
        if (nx >= 0 && nx < UV_GRID_SIZE && ny >= 0 && ny < UV_GRID_SIZE) {
          this.uvBins[ny * UV_GRID_SIZE + nx] = 1;
        }
      }
    }
  }

  public step(dt: number): void {
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    this.elapsedTime += clampedDt;

    if (this.screen === 'title') {
      // Gentle showcase rotation on title screen
      this.earthAngle = (this.earthAngle + clampedDt * 0.16) % (Math.PI * 2);
      return;
    }

    if (this.paused) return;

    const cfg = this.getTarget();

    // Rotate Earth smoothly based on spinSpeed
    const angularVel = this.spinSpeed === 0 ? 0 : this.spinSpeed === 1 ? 0.24 : 0.55;
    if (angularVel > 0) {
      const dTheta = angularVel * clampedDt;
      this.earthAngle = (this.earthAngle + dTheta) % (Math.PI * 2);
      if (this.links.length > 0) {
        this.earthRotationAccum += dTheta;
        this.sampleUVCoverage();
      }
    }

    // Advance tutorial step 1 -> 2 once Earth has rotated with active links
    if (this.tutorial.active && this.tutorial.step === 1 && this.earthRotationAccum > 0.55) {
      this.tutorial.step = 2;
      this.triggerConcept('earth_rotation');
    }

    // Drift optimal atmospheric frequency window smoothly
    this.optimalFreq =
      cfg.baseOptimalFreq +
      Math.sin(this.elapsedTime * cfg.freqDriftSpeed) * cfg.freqDriftRange +
      Math.cos(this.elapsedTime * cfg.freqDriftSpeed * 0.53) * (cfg.freqDriftRange * 0.35);

    // Periodic gentle atmospheric weather gusts
    const gustWave = Math.max(0, Math.sin(this.elapsedTime * (this.targetId === 'sgra' ? 0.65 : 0.35) - 1.1));
    this.stormPulse = gustWave * gustWave;

    // Calculate Atmospheric Phase Noise & Signal Clarity
    const freqError = Math.abs(this.tunedFreq - this.optimalFreq);
    const spectralNoise = Math.min(68, freqError * (this.targetId === 'sgra' ? 1.15 : 0.95));
    const gustNoise = this.stormPulse * (this.targetId === 'sgra' ? 22 : 14);
    const stitchReduction = Math.min(34, this.stitchedCount * 12);
    const linkPenalty = this.links.length === 0 ? 25 : 0;

    const targetNoise = Math.max(
      4,
      Math.min(96, cfg.baseNoiseLevel * 0.35 + spectralNoise + gustNoise + linkPenalty - stitchReduction)
    );
    this.phaseNoise += (targetNoise - this.phaseNoise) * Math.min(1, clampedDt * 3.5);
    this.signalClarity = Math.max(0, Math.min(100, Math.round(100 - this.phaseNoise)));

    // Trigger Phase Noise explanation if noise is high after first link
    if (this.links.length >= 1 && this.phaseNoise > 42) {
      this.noiseAlertTimer += clampedDt;
      if (this.noiseAlertTimer > 2.2 && !this.seenConcepts.has('phase_noise')) {
        this.callbacks.onSfx('noise');
        this.triggerConcept('phase_noise');
      }
    }

    // Trigger Doppler Beaming fact once coverage crosses 45% on M87*
    if (this.targetId === 'm87' && this.uvCoverage >= 45 && !this.dopplerAlertSent) {
      this.dopplerAlertSent = true;
      this.triggerConcept('doppler_beaming');
    }

    // Check Focus Lock condition
    if (this.focusFlashTimer > 0) {
      this.focusFlashTimer = Math.max(0, this.focusFlashTimer - clampedDt);
    }

    if (!this.focusLocked) {
      const meetsCoverage = this.uvCoverage >= cfg.targetCoverage;
      const meetsClarity = this.signalClarity >= cfg.targetClarity;
      const meetsStitches = this.stitchedCount >= cfg.requiredStitches;
      if (meetsCoverage && meetsClarity && meetsStitches) {
        this.focusHoldTimer += clampedDt;
        if (this.focusHoldTimer >= 0.45) {
          this.focusLocked = true;
          this.focusFlashTimer = 1.4;
          const award = Math.round(500 + this.uvCoverage * 3 + this.signalClarity * 4 + this.stitchedCount * 120);
          this.score += award;
          this.completedTargets.add(this.targetId);
          this.callbacks.onSfx('focus');
          this.callbacks.onFocusLocked(cfg, award);
          this.callbacks.onStateChange();
        }
      } else {
        this.focusHoldTimer = Math.max(0, this.focusHoldTimer - clampedDt * 2);
      }
    }
  }
}
