import { ORBITAL_PERIOD_YEARS, TARGET_SHELLS } from './education';
import type { DustShell, GameScreen, Particle, SimSnapshot, UnlockedTools, WavelengthFilter } from './types';

export interface SimCallbacks {
  onShellForged?: (shellNumber: number, quality: number, isPerfect: boolean) => void;
  onToolUnlocked?: (tool: 'filter' | 'telemetry' | 'tracker') => void;
  onMilestoneReached?: () => void;
  onPeriastronEntered?: () => void;
  onMissedWindow?: () => void;
}

const MAX_PARTICLES = 280;
const ORBIT_REAL_SECONDS_1X = 11.0; // 1 full 7.93-year orbit takes 11s at 1x speed
const ECCENTRICITY = 0.72;
const SEMI_MAJOR_AXIS = 0.23; // normalized world units (1.0 = half min viewport dim)
const ORBIT_TILT_RAD = -0.36; // subtle astronomical tilt
const PERIASTRON_WINDOW_RAD = 0.95; // generous close-pass true anomaly window

export class BinarySimulation {
  public screen: GameScreen = 'title';
  public shells: DustShell[] = [];
  public particles: Particle[] = [];

  // Orbital state
  public meanAnomaly = -1.2; // radians, 0 = periastron
  public trueAnomaly = -1.2;
  public eccentricAnomaly = -1.2;
  public orbitalYear = 0;
  public orbitCount = 0;
  public speedMultiplier = 1;
  public paused = false;

  // Star positions in normalized world coordinates (origin = system barycenter / WR focus)
  public wrX = 0;
  public wrY = 0;
  public oX = 0.2;
  public oY = 0;
  public shockX = 0.08;
  public shockY = 0;
  public starAngle = 0;

  // Periastron & shock-zone gameplay state
  public periastronProximity = 0;
  public inPeriastronWindow = false;
  public wasInWindow = false;
  public shockCharge = 0;
  public holdingShock = false;
  public forgedThisOrbit = false;
  public periastronFlash = 0;

  // Progression & tools
  public shellsForged = 0;
  public score = 0;
  public qualitySum = 0;
  public filter: WavelengthFilter = 'miri';
  public trackerEnabled = false;
  public telemetryEnabled = false;
  public sandboxMode = false;
  public unlockedTools: UnlockedTools = {
    filter: false,
    telemetry: false,
    tracker: false,
  };

  // Tutorial state
  public tutorialActive = false;
  public tutorialStep = 0;

  // Telemetry readouts
  public separationAU = 14.0;
  public shockTempMK = 35;
  public wrWindKms = 3000;
  public oWindKms = 2200;
  public dustSpeedKms = 2600;

  // Visual timers
  public elapsedSec = 0;
  private windEmitAccum = 0;
  private callbacks: SimCallbacks;

  constructor(callbacks: SimCallbacks = {}) {
    this.callbacks = callbacks;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        size: 2,
        hueShift: 0,
        kind: 'dust',
      });
    }
    this.setupTitleAttractMode();
  }

  public setupTitleAttractMode(): void {
    this.screen = 'title';
    this.shells = [];
    this.shellsForged = 0;
    this.score = 0;
    this.qualitySum = 0;
    this.speedMultiplier = 1;
    this.paused = false;
    this.holdingShock = false;
    this.shockCharge = 0;
    this.forgedThisOrbit = false;
    this.meanAnomaly = -1.4;
    this.orbitalYear = 0;
    this.orbitCount = 0;

    // Seed 7 gorgeous nested golden shells for the live title backdrop
    for (let i = 1; i <= 7; i++) {
      this.shells.push({
        id: i,
        radius: 0.14 + i * 0.105,
        expansionRate: 0.011,
        quality: 0.94,
        ageYears: i * ORBITAL_PERIOD_YEARS,
        angleOffset: (i % 2 === 0 ? 1 : -1) * 0.012,
        flash: 0,
      });
    }
    this.updateOrbitGeometry();
  }

  public startNewGame(withTutorial: boolean): void {
    this.screen = 'playing';
    this.shells = [];
    this.shellsForged = 0;
    this.score = 0;
    this.qualitySum = 0;
    this.orbitalYear = 0;
    this.orbitCount = 0;
    this.speedMultiplier = 1;
    this.paused = false;
    this.holdingShock = false;
    this.shockCharge = 0;
    this.forgedThisOrbit = false;
    this.wasInWindow = false;
    this.periastronFlash = 0;
    this.sandboxMode = false;
    this.filter = 'miri';
    this.trackerEnabled = false;
    this.telemetryEnabled = false;
    this.unlockedTools = { filter: false, telemetry: false, tracker: false };
    this.tutorialActive = withTutorial;
    this.tutorialStep = 0;

    // Position companion approaching periastron so the first pass arrives quickly
    this.meanAnomaly = -1.35;
    for (const p of this.particles) p.active = false;
    this.updateOrbitGeometry();
  }

  public setHolding(holding: boolean): void {
    const wasHolding = this.holdingShock;
    this.holdingShock = holding;

    // If player releases inside the window with sufficient charge, ignite!
    if (wasHolding && !holding && this.screen === 'playing' && this.inPeriastronWindow && !this.forgedThisOrbit) {
      if (this.shockCharge >= 0.48) {
        this.igniteCarbonDustShell();
      }
    }
  }

  public setSpeed(mult: number): void {
    if (mult <= 0) {
      this.paused = true;
      this.speedMultiplier = 0;
    } else {
      this.paused = false;
      this.speedMultiplier = mult;
    }
  }

  public step(dt: number): void {
    const clampedDt = Math.min(dt, 0.05);
    this.elapsedSec += clampedDt;

    if (this.periastronFlash > 0) {
      this.periastronFlash = Math.max(0, this.periastronFlash - clampedDt * 1.4);
    }

    // Update particles even when paused? No, only when not paused (or subtle fade)
    const simDt = this.paused ? 0 : clampedDt;

    // During tutorial steps 0 and 1, keep the orbit gently moving slowly so the player sees motion
    // During step 2 (requiresForge), allow full interaction!
    const effectiveSpeed =
      this.screen === 'title'
        ? 0.55
        : this.paused
          ? 0
          : this.tutorialActive && this.tutorialStep < 2
            ? 0.35
            : this.speedMultiplier;

    if (effectiveSpeed > 0) {
      const orbitAdvance = (simDt * effectiveSpeed * Math.PI * 2) / ORBIT_REAL_SECONDS_1X;
      const prevMean = this.meanAnomaly;
      this.meanAnomaly += orbitAdvance;

      if (this.meanAnomaly > Math.PI) {
        this.meanAnomaly -= Math.PI * 2;
        this.orbitCount += 1;
        this.forgedThisOrbit = false;
      }

      // Track continuous orbital years
      const yearsDelta = (orbitAdvance / (Math.PI * 2)) * ORBITAL_PERIOD_YEARS;
      this.orbitalYear += yearsDelta;

      // In title attract mode, auto-forge a subtle decorative shell when crossing periastron
      if (this.screen === 'title' && prevMean < 0 && this.meanAnomaly >= 0) {
        this.spawnTitleShell();
      }
    }

    this.updateOrbitGeometry();

    // Gameplay shock-zone timing logic
    if (this.screen === 'playing' && !this.paused) {
      if (this.inPeriastronWindow && !this.wasInWindow) {
        this.callbacks.onPeriastronEntered?.();
      }

      if (this.inPeriastronWindow && !this.forgedThisOrbit) {
        // Emit golden infrared particles along the orbital arc during close pass
        if (Math.random() < 0.55) {
          this.emitShockArcParticle(false);
        }

        if (this.holdingShock) {
          // Charge faster at higher time-lapse speeds so 2x/4x feels crisp and responsive
          const chargeRate = 1.28 * Math.max(1, this.speedMultiplier * 0.65);
          this.shockCharge = Math.min(1, this.shockCharge + clampedDt * chargeRate);
          // Intense golden sparks while focusing shock
          this.emitShockArcParticle(true);

          if (this.shockCharge >= 1) {
            this.igniteCarbonDustShell();
          }
        } else {
          this.shockCharge = Math.max(0, this.shockCharge - clampedDt * 0.9);
        }
      } else {
        // Exited window without forging
        if (this.wasInWindow && !this.inPeriastronWindow && !this.forgedThisOrbit) {
          if (this.shockCharge >= 0.45) {
            // Forgiving auto-ignite if player charged at least 45% right as they exited
            this.igniteCarbonDustShell();
          } else if (!(this.tutorialActive && this.tutorialStep < 2)) {
            this.callbacks.onMissedWindow?.();
          }
        }
        // Slight pre-charge when player holds just before entering window
        if (this.holdingShock && this.periastronProximity > 0.62 && !this.forgedThisOrbit) {
          this.shockCharge = Math.min(0.32, this.shockCharge + clampedDt * 0.55);
        } else {
          this.shockCharge = Math.max(0, this.shockCharge - clampedDt * 1.4);
        }
      }

      this.wasInWindow = this.inPeriastronWindow;
    }

    // Expand existing dust shells outward smoothly
    const shellDt = effectiveSpeed > 0 ? simDt * effectiveSpeed : 0;
    const yearsStep = (shellDt / ORBIT_REAL_SECONDS_1X) * ORBITAL_PERIOD_YEARS;
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const sh = this.shells[i];
      if (sh.flash > 0) {
        sh.flash = Math.max(0, sh.flash - clampedDt * 1.15);
      }
      if (shellDt > 0) {
        sh.ageYears += yearsStep;
        // Logarithmic-softened expansion so all 17 concentric shells stay richly visible on screen
        const softFactor = 1 / (1 + sh.radius * 0.95);
        sh.radius += sh.expansionRate * shellDt * 4.1 * softFactor;
      }
      // Keep up to 24 shells in sandbox / 10 in title mode
      const maxRadius = this.screen === 'title' ? 1.15 : 1.52;
      if (sh.radius > maxRadius && (this.screen === 'title' || this.shells.length > 22)) {
        this.shells.splice(i, 1);
      }
    }

    // Emit ambient 3,000 km/s Wolf-Rayet stellar wind streaks
    if (!this.paused) {
      this.windEmitAccum += clampedDt;
      while (this.windEmitAccum >= 0.045) {
        this.windEmitAccum -= 0.045;
        this.emitWindParticle();
      }
    }

    // Step particles
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += clampedDt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
    }
  }

  public updateOrbitGeometry(): void {
    // Solve Kepler's equation M = E - e * sin(E) via Newton-Raphson
    let E = this.meanAnomaly;
    for (let i = 0; i < 6; i++) {
      const f = E - ECCENTRICITY * Math.sin(E) - this.meanAnomaly;
      const fp = 1 - ECCENTRICITY * Math.cos(E);
      E -= f / fp;
    }
    this.eccentricAnomaly = E;

    const cosE = Math.cos(E);
    const sinE = Math.sin(E);
    const sqrtOneMinusESq = Math.sqrt(1 - ECCENTRICITY * ECCENTRICITY);

    // True anomaly nu
    this.trueAnomaly = Math.atan2(sqrtOneMinusESq * sinE, cosE - ECCENTRICITY);

    // Position in orbital plane with focus at origin
    const rawX = SEMI_MAJOR_AXIS * (cosE - ECCENTRICITY);
    const rawY = SEMI_MAJOR_AXIS * sqrtOneMinusESq * sinE;

    // Rotate orbit slightly for dramatic framing
    const cosT = Math.cos(ORBIT_TILT_RAD);
    const sinT = Math.sin(ORBIT_TILT_RAD);
    const relX = rawX * cosT - rawY * sinT;
    const relY = rawX * sinT + rawY * cosT;

    // Wolf-Rayet star sits near focus with subtle barycentric wobble; O-star sweeps the wide ellipse
    this.wrX = -relX * 0.14;
    this.wrY = -relY * 0.14;
    this.oX = relX * 0.86;
    this.oY = relY * 0.86;

    // Separation normalized between periastron rMin and apastron rMax
    const r = SEMI_MAJOR_AXIS * (1 - ECCENTRICITY * cosE);
    const rMin = SEMI_MAJOR_AXIS * (1 - ECCENTRICITY);
    const rMax = SEMI_MAJOR_AXIS * (1 + ECCENTRICITY);
    const normDist = (r - rMin) / (rMax - rMin); // 0 at periastron, 1 at apastron

    this.periastronProximity = Math.max(0, Math.min(1, 1 - normDist));
    this.inPeriastronWindow = Math.abs(this.trueAnomaly) <= PERIASTRON_WINDOW_RAD;

    // Colliding-wind shock stagnation point sits between WR (stronger wind) and O-star
    const dx = this.oX - this.wrX;
    const dy = this.oY - this.wrY;
    this.starAngle = Math.atan2(dy, dx);
    // WR wind momentum is stronger, pushing the shock cone closer to the O-star (~62% along line)
    this.shockX = this.wrX + dx * 0.62;
    this.shockY = this.wrY + dy * 0.62;

    // Realistic WR 140 telemetry (1.3 AU at periastron to ~28.5 AU at apastron)
    this.separationAU = 1.3 + normDist * 27.2;
    this.shockTempMK = Math.round(28 + Math.pow(this.periastronProximity, 2.2) * 52 + this.shockCharge * 18);
    this.wrWindKms = 2960 + Math.round(Math.sin(this.elapsedSec * 1.7) * 45 + this.periastronProximity * 60);
    this.oWindKms = 2180 + Math.round(Math.cos(this.elapsedSec * 1.3) * 35);
    this.dustSpeedKms = 2580 + Math.round(this.periastronProximity * 90);
  }

  public igniteCarbonDustShell(): void {
    if (this.forgedThisOrbit && this.screen === 'playing') return;

    // Compute alignment quality (peaks near trueAnomaly === 0 and full shockCharge)
    const angleAccuracy = Math.max(0, 1 - Math.abs(this.trueAnomaly) / (PERIASTRON_WINDOW_RAD * 1.15));
    const quality = Math.max(0.6, Math.min(1.0, 0.55 + angleAccuracy * 0.25 + this.shockCharge * 0.2));
    const isPerfect = quality >= 0.88;

    this.forgedThisOrbit = true;
    this.shockCharge = 0;
    this.periastronFlash = 1.0;
    this.shellsForged += 1;
    this.qualitySum += quality;
    this.score += Math.round(100 * quality);

    // Ensure crisp spacing between newly forged shell and previous shells
    for (const s of this.shells) {
      s.radius = Math.max(s.radius, 0.125);
    }

    this.shells.push({
      id: this.shellsForged,
      radius: 0.082,
      expansionRate: 0.0068,
      quality,
      ageYears: 0,
      angleOffset: (Math.random() - 0.5) * 0.025,
      flash: 1.0,
    });

    // Dramatic burst of bright golden infrared particles along the orbital arc
    for (let i = 0; i < 42; i++) {
      this.emitForgeBurstParticle(i / 42);
    }

    this.callbacks.onShellForged?.(this.shellsForged, quality, isPerfect);

    // Progressive Real-World Astrophysics Tool Unlocks
    if (this.shellsForged === 3 && !this.unlockedTools.filter) {
      this.unlockedTools.filter = true;
      this.callbacks.onToolUnlocked?.('filter');
    } else if (this.shellsForged === 8 && !this.unlockedTools.telemetry) {
      this.unlockedTools.telemetry = true;
      this.telemetryEnabled = true;
      this.callbacks.onToolUnlocked?.('telemetry');
    } else if (this.shellsForged === 13 && !this.unlockedTools.tracker) {
      this.unlockedTools.tracker = true;
      this.trackerEnabled = true;
      this.callbacks.onToolUnlocked?.('tracker');
    }

    // 17-Shell JWST Real-World Comparison Milestone!
    if (this.shellsForged === TARGET_SHELLS && !this.sandboxMode) {
      this.screen = 'milestone';
      this.paused = true;
      this.callbacks.onMilestoneReached?.();
    }
  }

  private spawnTitleShell(): void {
    this.shells.push({
      id: Date.now(),
      radius: 0.09,
      expansionRate: 0.011,
      quality: 0.95,
      ageYears: 0,
      angleOffset: 0,
      flash: 0.7,
    });
    for (let i = 0; i < 18; i++) {
      this.emitForgeBurstParticle(i / 18);
    }
  }

  private allocParticle(): Particle | null {
    for (const p of this.particles) {
      if (!p.active) return p;
    }
    return null;
  }

  private emitWindParticle(): void {
    const p = this.allocParticle();
    if (!p) return;
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.24 + Math.random() * 0.22;
    p.active = true;
    p.x = this.wrX + Math.cos(angle) * 0.015;
    p.y = this.wrY + Math.sin(angle) * 0.015;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed;
    p.life = 0;
    p.maxLife = 0.55 + Math.random() * 0.45;
    p.size = 1.4 + Math.random() * 1.4;
    p.hueShift = 0;
    p.kind = 'wind';
  }

  private emitShockArcParticle(intense: boolean): void {
    const p = this.allocParticle();
    if (!p) return;
    // Radiate outward along the colliding-wind bow shock cone
    const coneSpread = (Math.random() - 0.5) * 1.55;
    const angle = this.starAngle + coneSpread;
    const speed = (intense ? 0.22 : 0.12) + Math.random() * 0.16;
    p.active = true;
    p.x = this.shockX + (Math.random() - 0.5) * 0.018;
    p.y = this.shockY + (Math.random() - 0.5) * 0.018;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed;
    p.life = 0;
    p.maxLife = intense ? 0.95 : 0.7;
    p.size = intense ? 2.4 + Math.random() * 2.4 : 1.8 + Math.random() * 1.5;
    p.hueShift = (Math.random() - 0.5) * 20;
    p.kind = intense ? 'spark' : 'dust';
  }

  private emitForgeBurstParticle(t: number): void {
    const p = this.allocParticle();
    if (!p) return;
    const angle = t * Math.PI * 2 + (Math.random() - 0.5) * 0.15;
    const speed = 0.16 + Math.random() * 0.28;
    p.active = true;
    p.x = this.shockX * 0.4 + Math.cos(angle) * 0.04;
    p.y = this.shockY * 0.4 + Math.sin(angle) * 0.04;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed;
    p.life = 0;
    p.maxLife = 1.0 + Math.random() * 0.85;
    p.size = 2.5 + Math.random() * 3.0;
    p.hueShift = (Math.random() - 0.5) * 26;
    p.kind = 'spark';
  }

  public getPhaseLabel(): string {
    if (this.inPeriastronWindow) {
      return this.forgedThisOrbit ? 'Shell Ignited' : 'PERIASTRON!';
    }
    if (this.meanAnomaly < 0) {
      return this.periastronProximity > 0.55 ? 'Final Approach' : 'Inbound';
    }
    return this.periastronProximity < 0.18 ? 'Apastron (Far)' : 'Outbound';
  }

  public getSnapshot(): SimSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      shellsForged: this.shellsForged,
      targetShells: TARGET_SHELLS,
      orbitalYear: Math.round(this.orbitalYear * 10) / 10,
      orbitCount: this.orbitCount,
      phaseLabel: this.getPhaseLabel(),
      periastronProximity: Math.round(this.periastronProximity * 100) / 100,
      inPeriastronWindow: this.inPeriastronWindow,
      shockCharge: Math.round(this.shockCharge * 100) / 100,
      forgedThisOrbit: this.forgedThisOrbit,
      speedMultiplier: this.paused ? 0 : this.speedMultiplier,
      filter: this.filter,
      trackerEnabled: this.trackerEnabled,
      telemetryEnabled: this.telemetryEnabled,
      sandboxMode: this.sandboxMode,
      tutorialActive: this.tutorialActive,
      tutorialStep: this.tutorialStep,
      unlockedTools: { ...this.unlockedTools },
      avgQuality: this.shellsForged > 0 ? Math.round((this.qualitySum / this.shellsForged) * 100) : 100,
      separationAU: Math.round(this.separationAU * 10) / 10,
      shockTempMK: this.shockTempMK,
      wrWindKms: this.wrWindKms,
      oWindKms: this.oWindKms,
      dustSpeedKms: this.dustSpeedKms,
      player: {
        x: Math.round(this.shockX * 1000) / 1000,
        y: Math.round(this.shockY * 1000) / 1000,
        holding: this.holdingShock,
      },
    };
  }

  public static getOrbitPoint(E: number): { x: number; y: number } {
    const sqrtOneMinusESq = Math.sqrt(1 - ECCENTRICITY * ECCENTRICITY);
    const rawX = SEMI_MAJOR_AXIS * (Math.cos(E) - ECCENTRICITY);
    const rawY = SEMI_MAJOR_AXIS * sqrtOneMinusESq * Math.sin(E);
    const cosT = Math.cos(ORBIT_TILT_RAD);
    const sinT = Math.sin(ORBIT_TILT_RAD);
    return {
      x: (rawX * cosT - rawY * sinT) * 0.86,
      y: (rawX * sinT + rawY * cosT) * 0.86,
    };
  }
}
