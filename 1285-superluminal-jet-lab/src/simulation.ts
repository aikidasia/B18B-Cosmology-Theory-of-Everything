import { clampAngle, clampBeta, computeMetrics } from './physics';
import type { PlasmaBlob, RelativisticMetrics, SkyBlip, Wavefront } from './types';

export const WORLD_EARTH_X = 4.6;
export const EMIT_INTERVAL = 0.44;
export const MAX_EMISSIONS_PER_BLOB = 6;
export const MAX_ACTIVE_BLOBS = 4;

export interface Star {
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  r: number;
  alpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
}

export interface SimulationCallbacks {
  onWavefrontArrive?: (blob: PlasmaBlob, wf: Wavefront) => void;
  onBlobEvaluated?: (blob: PlasmaBlob, metrics: RelativisticMetrics) => void;
}

export class JetSimulation {
  public simTime = 0;
  public beta = 0.98;
  public thetaDeg = 60;
  public timeScale = 0.72; // Comfortable visual speed for observing wavefronts
  public paused = false;

  public blobs: PlasmaBlob[] = [];
  public wavefronts: Wavefront[] = [];
  public skyBlips: SkyBlip[] = [];
  public stars: Star[] = [];

  public telescopeFlash = 0; // 0..1 pulse on wavefront arrival
  public quasarPulse = 0;    // 0..1 pulse on blob launch
  public lastDemoLaunch = -2.0;

  // Reference 1.0c marker on the sky plane for the latest blob
  public refPhotonStart: number | null = null;
  public refPhotonBaseY = 0;
  public latestApparentY = 0;
  public latestArrivalCount = 0;

  private nextBlobId = 1;
  private nextWavefrontId = 1;
  private callbacks: SimulationCallbacks;

  constructor(callbacks: SimulationCallbacks = {}) {
    this.callbacks = callbacks;
    this.initStars();
  }

  private initStars(): void {
    // Deterministic seeded PRNG for crisp starfield
    let seed = 128542;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    this.stars = [];
    for (let i = 0; i < 95; i++) {
      this.stars.push({
        x: rand(),
        y: rand(),
        r: 0.6 + rand() * 1.4,
        alpha: 0.18 + rand() * 0.55,
        twinklePhase: rand() * Math.PI * 2,
        twinkleSpeed: 0.7 + rand() * 1.6,
      });
    }
  }

  public getMetrics(): RelativisticMetrics {
    return computeMetrics(this.beta, this.thetaDeg);
  }

  public setAngle(deg: number): void {
    this.thetaDeg = clampAngle(deg);
  }

  public setBeta(beta: number): void {
    this.beta = clampBeta(beta);
  }

  public clearActiveRun(): void {
    this.blobs = [];
    this.wavefronts = [];
    this.skyBlips = [];
    this.refPhotonStart = null;
    this.latestApparentY = 0;
    this.latestArrivalCount = 0;
  }

  public launchBlob(isDemo = false): PlasmaBlob {
    const metrics = this.getMetrics();
    // Keep at most MAX_ACTIVE_BLOBS for clean readability
    if (this.blobs.length >= MAX_ACTIVE_BLOBS) {
      const oldest = this.blobs.shift();
      if (oldest) {
        this.wavefronts = this.wavefronts.filter((w) => w.blobId !== oldest.id);
      }
    }

    const blob: PlasmaBlob = {
      id: this.nextBlobId++,
      x: 0,
      y: 0,
      vx: metrics.betaLineOfSight,
      vy: metrics.betaTransverse,
      beta: metrics.beta,
      thetaDeg: metrics.thetaDeg,
      launchedAt: this.simTime,
      age: 0,
      maxAge: 3.1,
      emitTimer: 0,
      emitCount: 0,
      active: true,
      trail: [{ x: 0, y: 0 }],
      arrivedWavefronts: [],
      measuredBetaApp: null,
      evaluatedForMission: isDemo,
    };

    this.blobs.push(blob);
    this.quasarPulse = 1.0;
    this.refPhotonStart = null;
    this.latestArrivalCount = 0;
    this.emitWavefront(blob);
    return blob;
  }

  private emitWavefront(blob: PlasmaBlob): void {
    if (blob.emitCount >= MAX_EMISSIONS_PER_BLOB) return;
    const isEven = blob.emitCount % 2 === 0;
    const wf: Wavefront = {
      id: this.nextWavefrontId++,
      blobId: blob.id,
      indexInBlob: blob.emitCount,
      originX: blob.x,
      originY: blob.y,
      emittedAt: this.simTime,
      radius: 0.001,
      arrivedAtEarth: false,
      arrivalTime: null,
      color: isEven ? '#22d3ee' : '#f472b6',
    };
    blob.emitCount++;
    this.wavefronts.push(wf);
  }

  public step(realDt: number, autoDemo = false): void {
    const clampedRealDt = Math.min(Math.max(realDt, 0), 0.1);
    if (this.paused && !autoDemo) return;

    const dt = clampedRealDt * (autoDemo ? 0.65 : this.timeScale);
    this.simTime += dt;

    // Decay visual pulses
    this.telescopeFlash = Math.max(0, this.telescopeFlash - clampedRealDt * 2.8);
    this.quasarPulse = Math.max(0, this.quasarPulse - clampedRealDt * 2.4);

    // Background attract-mode demo on title screen
    if (autoDemo) {
      // Gently sweep angle between 16 deg and 45 deg
      this.thetaDeg = 28 + Math.sin(this.simTime * 0.25) * 14;
      if (this.simTime - this.lastDemoLaunch > 3.6) {
        this.lastDemoLaunch = this.simTime;
        this.launchBlob(true);
      }
    }

    // Update plasma blobs
    for (const blob of this.blobs) {
      if (!blob.active) continue;
      blob.age += dt;
      blob.x += blob.vx * dt;
      blob.y += blob.vy * dt;

      // Record trail
      const lastPt = blob.trail[blob.trail.length - 1];
      if (!lastPt || Math.hypot(blob.x - lastPt.x, blob.y - lastPt.y) > 0.04) {
        blob.trail.push({ x: blob.x, y: blob.y });
        if (blob.trail.length > 60) blob.trail.shift();
      }

      // Emit periodic light wavefronts
      blob.emitTimer += dt;
      while (blob.emitTimer >= EMIT_INTERVAL && blob.emitCount < MAX_EMISSIONS_PER_BLOB) {
        blob.emitTimer -= EMIT_INTERVAL;
        if (blob.x < WORLD_EARTH_X - 0.5 && blob.y < 3.0) {
          this.emitWavefront(blob);
        }
      }

      if (blob.age >= blob.maxAge || blob.x >= WORLD_EARTH_X - 0.35 || blob.y >= 3.2) {
        blob.active = false;
      }
    }

    // Update wavefronts (expanding at exact c = 1.0 world units / sim-sec)
    for (const wf of this.wavefronts) {
      wf.radius += 1.0 * dt;

      // Plane-wave distant observer arrival: right-most tangent reaches WORLD_EARTH_X
      if (!wf.arrivedAtEarth && wf.originX + wf.radius >= WORLD_EARTH_X) {
        wf.arrivedAtEarth = true;
        wf.arrivalTime = this.simTime;
        this.telescopeFlash = 1.0;

        const blob = this.blobs.find((b) => b.id === wf.blobId);
        if (blob) {
          blob.arrivedWavefronts.push({
            emitIndex: wf.indexInBlob,
            arrivalTime: this.simTime,
            skyY: wf.originY,
          });

          this.skyBlips.push({
            y: wf.originY,
            time: this.simTime,
            alpha: 1.0,
            blobId: blob.id,
          });
          if (this.skyBlips.length > 20) this.skyBlips.shift();

          if (wf.indexInBlob === 0) {
            this.refPhotonStart = this.simTime;
            this.refPhotonBaseY = wf.originY;
          }
          this.latestApparentY = wf.originY;
          this.latestArrivalCount = blob.arrivedWavefronts.length;

          // Compute live measured apparent speed from arrived wavefronts
          if (blob.arrivedWavefronts.length >= 2) {
            const first = blob.arrivedWavefronts[0];
            const latest = blob.arrivedWavefronts[blob.arrivedWavefronts.length - 1];
            const dtObs = Math.max(1e-4, latest.arrivalTime - first.arrivalTime);
            const dySky = latest.skyY - first.skyY;
            blob.measuredBetaApp = dySky / dtObs;

            if (!blob.evaluatedForMission && blob.arrivedWavefronts.length >= 2) {
              blob.evaluatedForMission = true;
              const blobMetrics = computeMetrics(blob.beta, blob.thetaDeg);
              this.callbacks.onBlobEvaluated?.(blob, blobMetrics);
            }
          }

          if (!autoDemo) {
            this.callbacks.onWavefrontArrive?.(blob, wf);
          }
        }
      }
    }

    // Fade sky blips
    for (const blip of this.skyBlips) {
      const age = this.simTime - blip.time;
      blip.alpha = Math.max(0, 1 - age / 4.2);
    }
    this.skyBlips = this.skyBlips.filter((b) => b.alpha > 0.02);

    // Prune old wavefronts that have expanded far past Earth
    this.wavefronts = this.wavefronts.filter((wf) => wf.radius < WORLD_EARTH_X + 2.8);

    // Prune finished blobs with no remaining wavefronts
    this.blobs = this.blobs.filter(
      (b) => b.active || this.wavefronts.some((w) => w.blobId === b.id)
    );
  }
}
