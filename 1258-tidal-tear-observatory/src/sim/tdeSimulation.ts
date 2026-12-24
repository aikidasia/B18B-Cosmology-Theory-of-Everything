import {
  computeFallbackMonths,
  computePeakFlux,
  computeSchwarzschildRadius,
  computeTidalRadius,
  evaluateTdeFlux,
  OBSERVATORY_CASES,
  STAR_TYPES,
} from '../data/cases';
import {
  ConceptId,
  DebrisParticle,
  LightCurvePoint,
  ObservatoryCase,
  SimPhase,
  StarTypeId,
  StarTypeSpec,
} from '../types';

export interface SimCallbacks {
  onPhaseChange?: (phase: SimPhase) => void;
  onConceptTrigger?: (concept: ConceptId) => void;
  onToast?: (message: string) => void;
}

const DEBRIS_COUNT = 220;
const MAX_OBSERVE_MONTHS = 16;

export class TdeSimulation {
  public currentCase: ObservatoryCase = OBSERVATORY_CASES[0];
  public starTypeId: StarTypeId = 'sun_like';
  /** Closest approach as a multiple of current star's Tidal Radius (Rp / Rt) */
  public approachRatio = 1.35;
  public timeWarp = 1;
  public phase: SimPhase = 'ready';

  /** Simulation clock in months after disruption (negative while approaching) */
  public simMonths = 0;
  /** Ambient animation clock in real seconds */
  public visualTime = 0;

  /** Star current state on parabolic approach / slingshot */
  public starX = -3.4;
  public starY = -1.6;
  public starNu = -2.25; // true anomaly along parabola (radians, 0 = pericenter)
  public starStretch = 1;
  public starAngle = 0;
  public starVisible = true;
  public starTrail: { x: number; y: number }[] = [];

  /** Disruption debris & accretion state */
  public debris: DebrisParticle[] = [];
  public lightCurve: LightCurvePoint[] = [];
  public currentFlux = 0;
  public peakFluxObserved = 0;
  public peakMonthObserved = 0;
  public flareIntensity = 0; // 0..1 visual glow intensity
  public shockFlash = 0; // 0..1 self-intersection flash pulse
  public bhRevealed = 0; // 0..1 fades in black hole shadow & photon ring when flare ignites

  /** True penetration factor beta = Rt / Rp for current launch */
  public activeBeta = 1.0;

  private lastSampledMonth = -1;
  private triggeredBoundNote = false;
  private triggeredShockNote = false;
  private triggeredDecayNote = false;
  private callbacks: SimCallbacks;

  constructor(callbacks: SimCallbacks = {}) {
    this.callbacks = callbacks;
    this.loadCase(0);
  }

  public get star(): StarTypeSpec {
    return STAR_TYPES[this.starTypeId];
  }

  public get rs(): number {
    return computeSchwarzschildRadius(this.currentCase.trueMassMillionSolar);
  }

  public get rt(): number {
    return computeTidalRadius(this.currentCase.trueMassMillionSolar, this.star);
  }

  /** Pericenter (closest approach) distance Rp in simulation units */
  public get rp(): number {
    return Math.max(0.08, this.approachRatio * this.rt);
  }

  /** Whether the current aim will shred, swallow, or safely slingshot */
  public getPredictedOutcome(): 'swallow' | 'tear' | 'safe' {
    if (this.rp <= this.rs * 1.04) return 'swallow';
    if (this.rp <= this.rt) return 'tear';
    return 'safe';
  }

  public loadCase(caseIndex: number): void {
    const idx = Math.max(0, Math.min(OBSERVATORY_CASES.length - 1, caseIndex));
    this.currentCase = OBSERVATORY_CASES[idx];
    this.starTypeId = this.currentCase.defaultStar;
    this.approachRatio = this.currentCase.defaultApproachRatio;
    this.resetRun();
  }

  public setStarType(id: StarTypeId): void {
    if (this.phase !== 'ready') {
      this.resetRun();
    }
    this.starTypeId = id;
    this.positionStarAtStart();
  }

  public setApproachRatio(ratio: number): void {
    this.approachRatio = Math.max(0.12, Math.min(2.4, ratio));
    if (this.phase === 'ready') {
      this.positionStarAtStart();
    }
  }

  public resetRun(): void {
    this.phase = 'ready';
    this.simMonths = 0;
    this.starNu = -2.28;
    this.starStretch = 1;
    this.starVisible = true;
    this.starTrail = [];
    this.debris = [];
    this.lightCurve = [];
    this.currentFlux = 0;
    this.peakFluxObserved = 0;
    this.peakMonthObserved = 0;
    this.flareIntensity = 0;
    this.shockFlash = 0;
    this.bhRevealed = 0;
    this.lastSampledMonth = -1;
    this.triggeredBoundNote = false;
    this.triggeredShockNote = false;
    this.triggeredDecayNote = false;
    this.positionStarAtStart();
    this.callbacks.onPhaseChange?.('ready');
  }

  /** Sets up an eye-catching live background TDE demo for the Title Screen */
  public startTitleDemo(): void {
    this.loadCase(0);
    this.starTypeId = 'sun_like';
    this.approachRatio = 0.62;
    this.timeWarp = 1.6;
    this.launch();
    // Advance smoothly to peak flare (~1.4 months) so the golden ribbon & cyan X-ray flare shine vividly
    for (let i = 0; i < 145; i++) {
      this.step(1 / 60, true);
    }
    // Slow gentle motion on the title screen
    this.timeWarp = 0.25;
  }

  /**
   * Parabolic orbit equation rotated so the star enters from the upper-left,
   * swings counterclockwise around the black hole on the right (+X = pericenter),
   * and exits toward the lower-left.
   */
  public getParabolaPoint(nu: number, rpVal: number = this.rp): { x: number; y: number } {
    const denom = Math.max(0.12, 1 + Math.cos(nu));
    const r = (2 * rpVal) / denom;
    // Rotate by -22 degrees for dramatic composition
    const rot = -0.38;
    const theta = nu + rot;
    return {
      x: r * Math.cos(theta),
      y: r * Math.sin(theta),
    };
  }

  private positionStarAtStart(): void {
    this.starNu = -2.25;
    const p = this.getParabolaPoint(this.starNu);
    this.starX = p.x;
    this.starY = p.y;
    this.starAngle = Math.atan2(-p.y, -p.x);
    this.starStretch = 1;
  }

  public launch(): void {
    if (this.phase !== 'ready') {
      this.resetRun();
    }
    this.phase = 'approaching';
    this.simMonths = 0;
    this.starNu = -2.25;
    this.starTrail = [];
    this.activeBeta = Math.max(1.0, this.rt / Math.max(0.08, this.rp));
    this.callbacks.onPhaseChange?.('approaching');
  }

  public step(realDt: number, silent = false): void {
    const dt = Math.min(0.05, Math.max(0, realDt));
    this.visualTime += dt;

    if (this.phase === 'ready') {
      this.positionStarAtStart();
      return;
    }

    if (this.timeWarp <= 0) return;

    const effDt = dt * this.timeWarp;

    if (this.phase === 'approaching') {
      this.stepApproaching(effDt, silent);
    } else if (this.phase === 'slingshot') {
      this.stepSlingshot(effDt);
    } else if (this.phase === 'swallowed') {
      this.stepSwallowed(effDt);
    } else if (this.phase === 'shredding' || this.phase === 'flaring') {
      this.stepDisruption(effDt, silent);
    }
  }

  private stepApproaching(effDt: number, silent: boolean): void {
    // Angular velocity increases strongly near pericenter (Kepler's 2nd Law: dnu/dt ~ 1/r^2)
    const p0 = this.getParabolaPoint(this.starNu);
    const r = Math.hypot(p0.x, p0.y);
    const omega = Math.min(3.4, 1.05 / Math.max(0.32, r * r * 0.42));
    this.starNu += omega * effDt * 0.72;

    const p = this.getParabolaPoint(this.starNu);
    this.starX = p.x;
    this.starY = p.y;
    this.starAngle = Math.atan2(-p.y, -p.x);

    this.starTrail.push({ x: p.x, y: p.y });
    if (this.starTrail.length > 70) this.starTrail.shift();

    // Tidal elongation builds as star nears Tidal Radius
    const dist = Math.hypot(p.x, p.y);
    const tidalRatio = this.rt / Math.max(0.15, dist);
    this.starStretch = 1 + Math.pow(Math.max(0, tidalRatio - 0.35), 2.1) * 1.45;

    const outcome = this.getPredictedOutcome();

    // Check Event Horizon swallow
    if (outcome === 'swallow' && dist <= this.rs * 1.12) {
      this.phase = 'swallowed';
      this.starVisible = false;
      this.bhRevealed = 0.75;
      if (!silent) {
        this.callbacks.onPhaseChange?.('swallowed');
        this.callbacks.onConceptTrigger?.('hills_limit');
        this.callbacks.onToast?.('Swallowed Whole! Crossed inside the Event Horizon — no flare escaped.');
      }
      return;
    }

    // Trigger disruption right as star dives into pericenter inside Rt
    if (outcome === 'tear' && this.starNu >= -0.22) {
      this.spawnDebrisRibbon();
      this.phase = 'shredding';
      this.starVisible = false;
      this.simMonths = 0.02;
      if (!silent) {
        this.callbacks.onPhaseChange?.('shredding');
        this.callbacks.onToast?.('Tidal Disruption! Gravity is tearing the star into a golden ribbon.');
      }
      return;
    }

    // Safe slingshot past pericenter
    if (outcome === 'safe' && this.starNu >= 0.05) {
      this.phase = 'slingshot';
      if (!silent) {
        this.callbacks.onPhaseChange?.('slingshot');
        this.callbacks.onToast?.('Safe Slingshot! Passed outside the Tidal Radius — aim closer to trigger a flare.');
      }
    }
  }

  private stepSlingshot(effDt: number): void {
    const p0 = this.getParabolaPoint(this.starNu);
    const r = Math.hypot(p0.x, p0.y);
    const omega = Math.min(3.0, 1.05 / Math.max(0.32, r * r * 0.42));
    this.starNu += omega * effDt * 0.72;

    if (this.starNu > 2.38) {
      this.starVisible = false;
      return;
    }

    const p = this.getParabolaPoint(this.starNu);
    this.starX = p.x;
    this.starY = p.y;
    this.starAngle = Math.atan2(-p.y, -p.x);
    const dist = Math.hypot(p.x, p.y);
    this.starStretch = 1 + Math.pow(Math.max(0, this.rt / Math.max(0.2, dist) - 0.4), 1.8) * 0.8;

    this.starTrail.push({ x: p.x, y: p.y });
    if (this.starTrail.length > 85) this.starTrail.shift();
  }

  private stepSwallowed(effDt: number): void {
    this.bhRevealed = Math.max(0.3, this.bhRevealed - effDt * 0.08);
  }

  private spawnDebrisRibbon(): void {
    this.debris = [];
    const baseAngle = Math.atan2(this.starY, this.starX);
    const rpVal = this.rp;
    const tFb = computeFallbackMonths(this.currentCase.trueMassMillionSolar, this.star);

    for (let i = 0; i < DEBRIS_COUNT; i++) {
      const u = i / (DEBRIS_COUNT - 1); // 0..1
      const streamFrac = u * 2 - 1; // -1 (most bound) to +1 (most unbound)
      const bound = streamFrac < 0;

      // Smooth monotonic parameters along streamFrac so the golden ribbon spline is silky-smooth
      const hash = Math.sin(i * 12.9898) * 43758.5453;
      const jitter = (hash - Math.floor(hash)) - 0.5;

      const spread = streamFrac * 0.14;
      const startR = Math.max(this.rs * 1.15, rpVal + spread);
      const startAng = baseAngle;

      // Bound particles return on staggered fallback times starting at tFb
      const boundRank = bound ? Math.abs(streamFrac) : 0; // 1 = most tightly bound (returns fastest!)
      const particleFallback = bound
        ? tFb * (0.42 + (1 - boundRank) * 2.4)
        : 999;

      // Bound elliptical loop apocenter scales smoothly with how loosely bound it is
      const loopApocenter = bound
        ? Math.max(rpVal * 2.1, this.rt * (1.7 + (1 - boundRank) * 2.1))
        : 10;

      const diskRadius =
        this.rs * 1.55 +
        (0.22 + (1 - boundRank) * 0.88 + jitter * 0.08) * Math.max(0.32, this.rt * 0.58);

      this.debris.push({
        id: i,
        streamFrac,
        bound,
        x: startR * Math.cos(startAng),
        y: startR * Math.sin(startAng),
        angle: startAng,
        radius: startR,
        angularSpeed: 1.55 + (1 - Math.abs(streamFrac)) * 0.7,
        eccentricity: 0.72 + (1 - boundRank) * 0.2,
        semiMajor: loopApocenter * 0.55,
        escapeAngle: baseAngle + 0.52 + streamFrac * 0.62,
        escapeSpeed: 0.24 + Math.max(0, streamFrac) * 0.52,
        fallbackMonths: particleFallback,
        inDisk: false,
        diskRadius,
        diskAngle: startAng + jitter * 0.4,
        diskSpeed: 2.3 / Math.pow(Math.max(0.28, diskRadius), 1.15),
        heat: 0,
        size: 1.6 + (1 - Math.abs(streamFrac)) * 2.2,
        alpha: 0.95,
      });
    }
  }

  private stepDisruption(effDt: number, silent: boolean): void {
    // Advance simulation months smoothly (1 real second at 1x = 0.55 months)
    const monthsDelta = effDt * 0.55;
    if (this.simMonths < MAX_OBSERVE_MONTHS) {
      this.simMonths = Math.min(MAX_OBSERVE_MONTHS, this.simMonths + monthsDelta);
    }

    const tFb = computeFallbackMonths(this.currentCase.trueMassMillionSolar, this.star);
    const flux = evaluateTdeFlux(
      this.simMonths,
      this.currentCase.trueMassMillionSolar,
      this.star,
      this.activeBeta
    );
    this.currentFlux = flux;

    if (flux > this.peakFluxObserved) {
      this.peakFluxObserved = flux;
      this.peakMonthObserved = this.simMonths;
    }

    // Perceptual visual flare intensity (gamma-boosted so accretion disk & X-ray glow stay dramatic during decay)
    const maxRef = computePeakFlux(this.currentCase.trueMassMillionSolar, this.star, this.activeBeta);
    const linearRatio = Math.min(1, flux / Math.max(1, maxRef));
    const targetIntensity = Math.min(1, Math.pow(linearRatio, 0.55));
    this.flareIntensity += (targetIntensity - this.flareIntensity) * Math.min(1, effDt * 4.5);

    // Reveal the black hole silhouette & photon ring as flare ignites
    if (this.simMonths > tFb * 0.3) {
      this.bhRevealed = Math.min(1, this.bhRevealed + effDt * 0.45);
    }

    // Trigger educational concepts at the exact right moments!
    if (!silent) {
      if (!this.triggeredBoundNote && this.simMonths >= tFb * 0.25) {
        this.triggeredBoundNote = true;
        this.callbacks.onConceptTrigger?.('unbound_bound');
      }
      if (this.phase === 'shredding' && this.simMonths >= tFb * 0.52) {
        this.phase = 'flaring';
        this.shockFlash = 1.0;
        this.callbacks.onPhaseChange?.('flaring');
        if (!this.triggeredShockNote) {
          this.triggeredShockNote = true;
          this.callbacks.onConceptTrigger?.('self_intersection');
        }
        this.callbacks.onToast?.('UV/X-Ray Flare Ignited! Bound debris collided to form a glowing accretion disk.');
      }
      if (!this.triggeredDecayNote && this.simMonths >= tFb * 1.85) {
        this.triggeredDecayNote = true;
        this.callbacks.onConceptTrigger?.('t53_decay');
      }
    } else if (this.phase === 'shredding' && this.simMonths >= tFb * 0.52) {
      this.phase = 'flaring';
      this.shockFlash = 1.0;
    }

    this.shockFlash = Math.max(0, this.shockFlash - effDt * 0.65);

    // Sample telescope light curve points every ~0.22 months
    if (this.simMonths - this.lastSampledMonth >= 0.22 || this.lightCurve.length === 0) {
      this.lastSampledMonth = this.simMonths;
      // Subtle deterministic telescope scatter (~2.5%)
      const noiseWave = Math.sin(this.simMonths * 19.7 + this.currentCase.index * 3.1) * 0.025;
      const observedFlux = Math.max(0.05, flux * (1 + noiseWave));
      this.lightCurve.push({
        month: this.simMonths,
        flux,
        observedFlux,
      });
    }

    // Update golden debris ribbon & spiral accretion disk particles
    for (let i = 0; i < this.debris.length; i++) {
      const p = this.debris[i];
      if (!p.bound) {
        // Unbound half swings outward along a sweeping hyperbolic golden tail
        const t = this.simMonths;
        const sweep = Math.min(2.2, t * 0.42);
        const ang = p.escapeAngle + sweep * (0.45 - p.streamFrac * 0.16);
        const rad = this.rp + t * p.escapeSpeed * (1.25 + p.streamFrac * 0.45);
        p.x = rad * Math.cos(ang);
        p.y = rad * Math.sin(ang);
        p.heat = Math.max(0, 0.25 - t * 0.04);
        p.alpha = Math.max(0.14, 0.96 - t * 0.055);
      } else if (!p.inDisk) {
        // Bound half whips out into an elliptical loop, then falls back and slams into the disk!
        const frac = Math.min(1, this.simMonths / Math.max(0.25, p.fallbackMonths));
        // Elliptical arc from pericenter -> apocenter -> back to self-intersection shock
        const loopAngle = p.angle + frac * Math.PI * 2.15;
        const loopR =
          this.rp +
          Math.sin(frac * Math.PI) * p.semiMajor * 1.45;
        p.x = loopR * Math.cos(loopAngle);
        p.y = loopR * Math.sin(loopAngle);
        p.heat = frac > 0.78 ? (frac - 0.78) / 0.22 : 0.12;
        p.alpha = 0.95;

        if (frac >= 1) {
          p.inDisk = true;
          p.diskAngle = Math.atan2(p.y, p.x);
          p.heat = 1.0;
        }
      } else {
        // Swirling relativistic spiral accretion disk
        p.diskAngle += p.diskSpeed * effDt * 0.85;
        // Slowly spiral inward as accretion drains over months
        const targetR = Math.max(this.rs * 1.4, p.diskRadius * (1 - 0.012 * Math.min(10, this.simMonths)));
        p.radius += (targetR - p.radius) * Math.min(1, effDt * 2.5);
        p.x = p.radius * Math.cos(p.diskAngle);
        p.y = p.radius * Math.sin(p.diskAngle);
        // Heat glows electric cyan/white near peak flare, cools to warm gold/amber during t^-5/3 decay
        p.heat = Math.max(0.18, this.flareIntensity * 0.95);
        p.alpha = 0.55 + this.flareIntensity * 0.42;
      }
    }
  }
}
