import EventEmitter from 'eventemitter3';
import {
  BitKind,
  EnergyBeam,
  FallingBit,
  FloatingCallout,
  GridTile,
  HawkingPhoton,
  PageCurveSample,
  PulseRipple,
  ScreenMode,
  SimPhase,
  SimSnapshot,
} from '../types';
import { BIT_KINDS, BIT_METADATA } from '../data/education';

export const GRID_DIM = 6;
export const TOTAL_BITS = 16;
export const WIN_MIN_BITS = 12;
export const TOTAL_SIM_DURATION_S = 84; // Full evaporation lifecycle in active seconds
export const PAGE_TIME_T = 0.36;
export const LATE_PHASE_T = 0.56;

export interface SimEvents {
  stateChange: (snap: SimSnapshot) => void;
  phaseReached: (phase: Exclude<SimPhase, 'early'>) => void;
  bitImprinted: (tileId: number, kind: BitKind) => void;
  photonLogged: (photonId: number) => void;
  bitLinked: (tileId: number, kind: BitKind, streak: number) => void;
  mismatch: () => void;
  horizonShrink: (tier: number) => void;
  simFinished: (snap: SimSnapshot) => void;
}

export class HorizonSimulation extends EventEmitter<SimEvents> {
  public screen: ScreenMode = 'title';
  public phase: SimPhase = 'early';
  public paused = false;
  public evaporationT = 0;
  public elapsedActiveS = 0;

  public tiles: GridTile[] = [];
  public fallingBits: FallingBit[] = [];
  public photons: HawkingPhoton[] = [];
  public ripples: PulseRipple[] = [];
  public beams: EnergyBeam[] = [];
  public callouts: FloatingCallout[] = [];
  public curveSamples: PageCurveSample[] = [];

  public bitsScheduled = 0;
  public bitsImprinted = 0;
  public bitsRecovered = 0;
  public earlyPhotonsLogged = 0;
  public score = 0;
  public streak = 0;
  public attempts = 0;
  public hits = 0;
  public victory = false;

  public selectedPhotonId: number | null = null;
  public selectedTileId: number | null = null;
  public tutorialHighlight: 'grid' | 'curve' | 'photons' | null = null;

  private nextBitId = 1;
  private nextPhotonId = 1;
  private bitSpawnTimer = 0.5;
  private photonSpawnTimer = 1.1;
  private curveSampleTimer = 0;
  private shrinkTier = 0;
  private pageTimeAnnounced = false;
  private latePhaseAnnounced = false;
  private rngSeed = 1337;

  constructor() {
    super();
    this.initGrid();
    this.seedTitleAmbient();
  }

  private rand(): number {
    // Mulberry32 deterministic PRNG for reproducible playtests & smooth gameplay
    this.rngSeed |= 0;
    this.rngSeed = (this.rngSeed + 0x6d2b79f5) | 0;
    let t = Math.imul(this.rngSeed ^ (this.rngSeed >>> 15), 1 | this.rngSeed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  private initGrid(): void {
    this.tiles = [];
    const center = (GRID_DIM - 1) / 2;
    let id = 0;
    for (let r = 0; r < GRID_DIM; r++) {
      for (let c = 0; c < GRID_DIM; c++) {
        const dx = c - center;
        const dy = r - center;
        const distFromCenter = Math.hypot(dx, dy);
        this.tiles.push({
          id: id++,
          row: r,
          col: c,
          distFromCenter,
          active: true,
          bitKind: null,
          bitId: null,
          imprintedAt: 0,
          recovered: false,
          recoveredAt: 0,
          pulseEnergy: 0,
          warningPulse: 0,
        });
      }
    }
  }

  private seedTitleAmbient(): void {
    // Populate a few ambient preview bits so the title screen looks alive over the grid
    const previewIndices = [8, 10, 14, 15, 20, 21, 26];
    previewIndices.forEach((idx, i) => {
      const tile = this.tiles[idx];
      if (tile) {
        tile.bitKind = BIT_KINDS[i % BIT_KINDS.length];
        tile.bitId = this.nextBitId++;
        tile.pulseEnergy = 0.6;
      }
    });
    this.curveSamples = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      this.curveSamples.push({
        t,
        classicalS: this.computeClassicalEntropy(t),
        idealS: this.computeIdealPageEntropy(t),
        playerS: this.computeIdealPageEntropy(t),
      });
    }
  }

  public startNewRun(): void {
    this.rngSeed = (Date.now() ^ 0x5f3759df) >>> 0;
    this.screen = 'playing';
    this.phase = 'early';
    this.paused = false;
    this.evaporationT = 0;
    this.elapsedActiveS = 0;
    this.bitsScheduled = 0;
    this.bitsImprinted = 0;
    this.bitsRecovered = 0;
    this.earlyPhotonsLogged = 0;
    this.score = 0;
    this.streak = 0;
    this.attempts = 0;
    this.hits = 0;
    this.victory = false;
    this.selectedPhotonId = null;
    this.selectedTileId = null;
    this.fallingBits = [];
    this.photons = [];
    this.ripples = [];
    this.beams = [];
    this.callouts = [];
    this.curveSamples = [
      { t: 0, classicalS: 0, playerS: 0, idealS: 0 },
    ];
    this.nextBitId = 1;
    this.nextPhotonId = 1;
    this.bitSpawnTimer = 0.45;
    this.photonSpawnTimer = 1.25;
    this.curveSampleTimer = 0;
    this.shrinkTier = 0;
    this.pageTimeAnnounced = false;
    this.latePhaseAnnounced = false;

    this.initGrid();

    // Immediately launch 2 initial infalling bits so gameplay feels dynamic right away
    this.spawnFallingBit();
    this.spawnFallingBit();
    this.emitState();
  }

  public getHorizonRadiusNorm(): number {
    // 1.0 during Early Stage, then shrinks smoothly from 1.0 down to 0.56 during Page Time & Late Stage
    if (this.evaporationT <= PAGE_TIME_T) {
      return 1.0;
    }
    const lateRatio = (this.evaporationT - PAGE_TIME_T) / (1 - PAGE_TIME_T);
    return Math.max(0.56, 1.0 - lateRatio * 0.44);
  }

  public computeClassicalEntropy(t: number): number {
    // Monotonically rising classical Hawking radiation entropy (the Information Paradox!)
    return Math.min(1.0, Math.pow(t, 0.88) * 1.02);
  }

  public computeIdealPageEntropy(t: number): number {
    // Iconic Page Curve: rises linearly-smoothly to Page Time peak (~0.86), then curves down to 0
    const peakT = 0.42;
    const peakS = 0.86;
    if (t <= peakT) {
      return peakS * Math.sin((t / peakT) * (Math.PI / 2));
    }
    const rem = (t - peakT) / (1 - peakT);
    return Math.max(0, peakS * Math.cos(rem * (Math.PI / 2)));
  }

  public computeCurrentPlayerEntropy(): number {
    if (this.screen === 'title') return 0.5;
    const peakS = 0.86;
    if (this.evaporationT < PAGE_TIME_T) {
      // Early stage: rises smoothly with imprinted bits & logged photons
      const timeRise = (this.evaporationT / PAGE_TIME_T) * 0.72;
      const bitRise = (this.bitsImprinted / TOTAL_BITS) * 0.25;
      const logBonus = Math.min(0.08, this.earlyPhotonsLogged * 0.02);
      return Math.min(peakS, timeRise + bitRise * 0.6 + logBonus);
    }
    // After Page Time: directly reflects how many bits remain unrecovered!
    const unrecovered = Math.max(0, TOTAL_BITS - this.bitsRecovered);
    const remainingRatio = unrecovered / TOTAL_BITS;
    // Slight baseline lift if player hasn't started recovering yet, pulling straight down to 0 as bits are recovered
    return Math.max(0, Math.min(0.92, remainingRatio * peakS));
  }

  public step(dt: number): void {
    const clampedDt = Math.min(dt, 0.1);

    // Visual effects always animate smoothly even on title screen
    this.updateVisualEffects(clampedDt);

    if (this.screen !== 'playing' || this.paused) {
      return;
    }

    this.elapsedActiveS += clampedDt;
    this.evaporationT = Math.min(1.0, this.elapsedActiveS / TOTAL_SIM_DURATION_S);

    // Phase transitions
    if (this.evaporationT >= PAGE_TIME_T && !this.pageTimeAnnounced) {
      this.pageTimeAnnounced = true;
      this.phase = 'page_time';
      // Upgrade any remaining unlogged early photons or clear them so correlated photons take focus
      this.photons = this.photons.filter((p) => p.correlated);
      this.spawnCorrelatedPhoton();
      this.spawnCorrelatedPhoton();
      this.emit('phaseReached', 'page_time');
      this.emitState();
    } else if (this.evaporationT >= LATE_PHASE_T && !this.latePhaseAnnounced) {
      this.latePhaseAnnounced = true;
      this.phase = 'late';
      this.emit('phaseReached', 'late');
      this.emitState();
    }

    // Horizon boundary shrinkage check
    this.updateHorizonShrinkage();

    // Spawn infalling bits until all 16 are scheduled
    if (this.bitsScheduled < TOTAL_BITS) {
      this.bitSpawnTimer -= clampedDt;
      if (this.bitSpawnTimer <= 0) {
        this.spawnFallingBit();
        // Faster early imprinting so ~12 bits are on grid by Page Time and all 16 by t=0.55
        this.bitSpawnTimer = this.evaporationT < PAGE_TIME_T ? 2.1 : 1.7;
      }
    }

    // Update falling bits
    for (let i = this.fallingBits.length - 1; i >= 0; i--) {
      const fb = this.fallingBits[i];
      fb.progress += clampedDt / fb.duration;
      if (fb.progress >= 1) {
        const tile = this.tiles[fb.targetTileId];
        if (tile) {
          tile.bitKind = fb.kind;
          tile.bitId = fb.id;
          tile.imprintedAt = this.elapsedActiveS;
          tile.pulseEnergy = 1.0;
          this.bitsImprinted++;
          this.emit('bitImprinted', tile.id, fb.kind);
        }
        this.fallingBits.splice(i, 1);
      }
    }

    // Spawn Hawking radiation photons
    this.photonSpawnTimer -= clampedDt;
    const maxPhotons = this.phase === 'early' ? 4 : this.phase === 'page_time' ? 5 : 6;
    if (this.photonSpawnTimer <= 0 && this.photons.length < maxPhotons) {
      if (this.phase === 'early') {
        this.spawnThermalPhoton();
        this.photonSpawnTimer = 2.6;
      } else {
        const unrecovered = this.getUnrecoveredImprintedTiles();
        if (unrecovered.length > 0) {
          this.spawnCorrelatedPhoton();
          this.photonSpawnTimer = this.phase === 'late' ? 1.55 : 1.95;
        } else {
          this.photonSpawnTimer = 0.8;
        }
      }
    }

    // Ensure at least 2 correlated photons exist after Page Time if unrecovered bits remain
    if (this.phase !== 'early') {
      const unrecovered = this.getUnrecoveredImprintedTiles();
      const correlatedCount = this.photons.filter((p) => p.correlated).length;
      if (unrecovered.length > 0 && correlatedCount < Math.min(2, unrecovered.length)) {
        this.spawnCorrelatedPhoton();
      }
    }

    // Update orbiting Hawking photons
    for (let i = this.photons.length - 1; i >= 0; i--) {
      const p = this.photons[i];
      p.age += clampedDt;
      p.angle += p.angularSpeed * clampedDt;
      p.orbitNorm += p.radialSpeed * clampedDt;

      // Remove expired photons that drifted too far into deep space
      if (p.age >= p.maxAge || p.orbitNorm > 1.72) {
        if (this.selectedPhotonId === p.id) {
          this.selectedPhotonId = null;
        }
        this.photons.splice(i, 1);
      }
    }

    // Sample live Page Curve every 0.35s
    this.curveSampleTimer += clampedDt;
    if (this.curveSampleTimer >= 0.35) {
      this.curveSampleTimer = 0;
      this.pushCurveSample();
      this.emitState();
    }

    // Check early victory (all 16 bits recovered!) or end of evaporation
    if (this.bitsRecovered >= TOTAL_BITS) {
      this.finishSimulation(true);
    } else if (this.evaporationT >= 1.0) {
      this.finishSimulation(this.bitsRecovered >= WIN_MIN_BITS);
    }
  }

  private updateVisualEffects(dt: number): void {
    for (const tile of this.tiles) {
      if (tile.pulseEnergy > 0) {
        tile.pulseEnergy = Math.max(0, tile.pulseEnergy - dt * 1.6);
      }
      if (tile.warningPulse > 0) {
        tile.warningPulse = Math.max(0, tile.warningPulse - dt * 0.9);
      }
    }
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.radius += dt * (r.maxRadius * 1.85);
      r.alpha = Math.max(0, 1 - r.radius / r.maxRadius);
      if (r.radius >= r.maxRadius) {
        this.ripples.splice(i, 1);
      }
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.beams.splice(i, 1);
      }
    }
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life -= dt;
      c.y -= dt * 36;
      if (c.life <= 0) {
        this.callouts.splice(i, 1);
      }
    }
  }

  private updateHorizonShrinkage(): void {
    // 3 visual shrinkage milestones as the event horizon contracts inward
    let targetTier = 0;
    if (this.evaporationT >= 0.80) targetTier = 3;
    else if (this.evaporationT >= 0.62) targetTier = 2;
    else if (this.evaporationT >= 0.44) targetTier = 1;

    if (targetTier > this.shrinkTier) {
      this.shrinkTier = targetTier;
      const maxDist = targetTier === 1 ? 3.2 : targetTier === 2 ? 2.65 : 2.15;

      for (const tile of this.tiles) {
        if (tile.active && tile.distFromCenter > maxDist) {
          // If an unrecovered bit is sitting on an evaporating outer tile, migrate it inward if possible!
          if (tile.bitKind && !tile.recovered) {
            const innerOpen = this.tiles.find(
              (t) => t.active && t.distFromCenter <= maxDist && !t.bitKind && !this.isTileTargeted(t.id),
            );
            if (innerOpen) {
              innerOpen.bitKind = tile.bitKind;
              innerOpen.bitId = tile.bitId;
              innerOpen.imprintedAt = tile.imprintedAt;
              innerOpen.warningPulse = 1.0;
              tile.bitKind = null;
              tile.bitId = null;
            }
          }
          tile.active = false;
        } else if (tile.active && tile.bitKind && !tile.recovered && tile.distFromCenter > maxDist - 0.65) {
          tile.warningPulse = 1.0;
        }
      }
      this.emit('horizonShrink', targetTier);
      this.emitState();
    }
  }

  private isTileTargeted(tileId: number): boolean {
    return this.fallingBits.some((fb) => fb.targetTileId === tileId);
  }

  private spawnFallingBit(): void {
    if (this.bitsScheduled >= TOTAL_BITS) return;

    // Prefer active tiles closer to the center as the horizon shrinks
    const candidates = this.tiles.filter(
      (t) => t.active && !t.bitKind && !this.isTileTargeted(t.id),
    );
    if (candidates.length === 0) return;

    // Weight slightly toward inner tiles so late bits stay inside the shrinking horizon
    candidates.sort((a, b) => a.distFromCenter - b.distFromCenter);
    const poolSize = Math.min(candidates.length, 12);
    const pick = candidates[Math.floor(this.rand() * poolSize)];

    // Balanced distribution across the 4 quantum bit types
    const kind = BIT_KINDS[this.bitsScheduled % BIT_KINDS.length];
    const angle = this.rand() * Math.PI * 2;

    this.bitsScheduled++;
    this.fallingBits.push({
      id: this.nextBitId++,
      kind,
      targetTileId: pick.id,
      startX: Math.cos(angle) * 1.9, // normalized offsets from grid center
      startY: Math.sin(angle) * 1.9,
      progress: 0,
      duration: 1.35,
    });
  }

  private spawnThermalPhoton(): void {
    const angle = this.rand() * Math.PI * 2;
    const dir = this.rand() > 0.5 ? 1 : -1;
    this.photons.push({
      id: this.nextPhotonId++,
      correlated: false,
      bitKind: null,
      angle,
      orbitNorm: 1.08,
      angularSpeed: dir * (0.36 + this.rand() * 0.24),
      radialSpeed: 0.042,
      age: 0,
      maxAge: 11.5,
      logged: false,
      screenX: 0,
      screenY: 0,
    });
  }

  private spawnCorrelatedPhoton(): void {
    const unrecovered = this.getUnrecoveredImprintedTiles();
    if (unrecovered.length === 0) return;

    // Pick a bit kind that exists on the grid and isn't over-represented among active photons
    const activeKindCounts = new Map<BitKind, number>();
    for (const p of this.photons) {
      if (p.correlated && p.bitKind) {
        activeKindCounts.set(p.bitKind, (activeKindCounts.get(p.bitKind) ?? 0) + 1);
      }
    }

    const sorted = [...unrecovered].sort((a, b) => {
      const ca = activeKindCounts.get(a.bitKind!) ?? 0;
      const cb = activeKindCounts.get(b.bitKind!) ?? 0;
      return ca - cb;
    });

    const chosenTile = sorted[Math.floor(this.rand() * Math.min(sorted.length, 3))];
    const angle = this.rand() * Math.PI * 2;
    const dir = this.rand() > 0.5 ? 1 : -1;
    const speedBoost = this.phase === 'late' ? 1.2 : 1.0;

    this.photons.push({
      id: this.nextPhotonId++,
      correlated: true,
      bitKind: chosenTile.bitKind,
      angle,
      orbitNorm: Math.max(0.82, this.getHorizonRadiusNorm() + 0.14),
      angularSpeed: dir * (0.32 + this.rand() * 0.22) * speedBoost,
      radialSpeed: 0.036 * speedBoost,
      age: 0,
      maxAge: this.phase === 'late' ? 11.5 : 13.5,
      logged: false,
      screenX: 0,
      screenY: 0,
    });
  }

  public getUnrecoveredImprintedTiles(): GridTile[] {
    return this.tiles.filter((t) => t.bitKind !== null && !t.recovered);
  }

  public handlePhotonClick(
    photonId: number,
    tileScreenPos?: (tileId: number) => { x: number; y: number },
  ): boolean {
    if (this.screen !== 'playing' || this.paused) return false;
    const idx = this.photons.findIndex((p) => p.id === photonId);
    if (idx === -1) return false;
    const photon = this.photons[idx];

    // Early Stage uncorrelated thermal photon -> Log it immediately!
    if (!photon.correlated) {
      this.photons.splice(idx, 1);
      this.earlyPhotonsLogged++;
      this.score += 50;
      this.attempts++;
      this.hits++;
      this.addRipple(photon.screenX, photon.screenY, 0x00f0ff, 78);
      this.addCallout(photon.screenX, photon.screenY - 12, '+50 THERMAL LOGGED', '#00f0ff');
      this.pushCurveSample();
      this.emit('photonLogged', photonId);
      this.emitState();
      return true;
    }

    // Correlated photon: if a tile is already selected, attempt to link!
    if (this.selectedTileId !== null) {
      return this.attemptLink(photon.id, this.selectedTileId, tileScreenPos);
    }

    // Otherwise select (or toggle off) this correlated photon
    this.selectedPhotonId = this.selectedPhotonId === photon.id ? null : photon.id;
    this.emit('photonLogged', photonId);
    this.emitState();
    return true;
  }

  public handleTileClick(
    tileId: number,
    tileScreenPos?: (tileId: number) => { x: number; y: number },
  ): boolean {
    if (this.screen !== 'playing' || this.paused) return false;
    const tile = this.tiles[tileId];
    if (!tile || !tile.bitKind || tile.recovered) return false;

    // Before Page Time, explain gently that bits can only be decoded after Page Time
    if (this.phase === 'early') {
      const pos = tileScreenPos?.(tileId) ?? { x: 0, y: 0 };
      this.addCallout(pos.x, pos.y - 14, 'LOCKED UNTIL PAGE TIME', '#ffb703');
      this.emit('mismatch');
      return false;
    }

    // If a correlated photon is selected, attempt to link!
    if (this.selectedPhotonId !== null) {
      return this.attemptLink(this.selectedPhotonId, tileId, tileScreenPos);
    }

    // Otherwise select (or toggle) this imprinted bit tile
    this.selectedTileId = this.selectedTileId === tileId ? null : tileId;
    this.emit('photonLogged', tileId);
    this.emitState();
    return true;
  }

  private attemptLink(
    photonId: number,
    tileId: number,
    tileScreenPos?: (tileId: number) => { x: number; y: number },
  ): boolean {
    const pIdx = this.photons.findIndex((p) => p.id === photonId);
    const tile = this.tiles[tileId];
    if (pIdx === -1 || !tile || !tile.bitKind || tile.recovered) {
      this.selectedPhotonId = null;
      this.selectedTileId = null;
      return false;
    }

    const photon = this.photons[pIdx];
    const tPos = tileScreenPos?.(tileId) ?? { x: photon.screenX, y: photon.screenY };
    this.attempts++;

    if (photon.correlated && photon.bitKind === tile.bitKind) {
      // Successful correlation match!
      const kind = tile.bitKind;
      const meta = BIT_METADATA[kind];

      tile.recovered = true;
      tile.recoveredAt = this.elapsedActiveS;
      tile.pulseEnergy = 1.0;
      this.photons.splice(pIdx, 1);
      this.selectedPhotonId = null;
      this.selectedTileId = null;

      this.bitsRecovered++;
      this.hits++;
      this.streak++;
      const gained = 150 + Math.min(150, (this.streak - 1) * 25);
      this.score += gained;

      // Energy beam + sweeping holographic grid pulse ripple!
      this.beams.push({
        x1: photon.screenX,
        y1: photon.screenY,
        x2: tPos.x,
        y2: tPos.y,
        colorNum: meta.colorNum,
        life: 0.48,
        maxLife: 0.48,
      });
      this.addRipple(tPos.x, tPos.y, meta.colorNum, 220);
      this.addRipple(tPos.x, tPos.y, 0x00f0ff, 150);
      this.addCallout(tPos.x, tPos.y - 18, `+${gained} BIT RECOVERED!`, meta.colorHex);

      // Wave pulse across neighboring grid tiles
      for (const other of this.tiles) {
        const d = Math.hypot(other.row - tile.row, other.col - tile.col);
        if (d <= 2.2) {
          other.pulseEnergy = Math.max(other.pulseEnergy, 0.85 - d * 0.25);
        }
      }

      this.pushCurveSample();
      this.emit('bitLinked', tile.id, kind, this.streak);
      this.emitState();

      if (this.bitsRecovered >= TOTAL_BITS) {
        this.finishSimulation(true);
      }
      return true;
    } else {
      // Mismatch
      this.streak = 0;
      this.selectedPhotonId = null;
      this.selectedTileId = null;
      this.addCallout(tPos.x, tPos.y - 16, 'CORRELATION MISMATCH', '#ff4d6d');
      this.emit('mismatch');
      this.emitState();
      return false;
    }
  }

  public addRipple(x: number, y: number, colorNum: number, maxRadius: number): void {
    this.ripples.push({ x, y, colorNum, radius: 10, maxRadius, alpha: 1 });
  }

  public addCallout(x: number, y: number, text: string, colorHex: string): void {
    this.callouts.push({ x, y, text, colorHex, life: 1.15, maxLife: 1.15 });
  }

  private pushCurveSample(): void {
    const t = this.evaporationT;
    this.curveSamples.push({
      t,
      classicalS: this.computeClassicalEntropy(t),
      idealS: this.computeIdealPageEntropy(t),
      playerS: this.computeCurrentPlayerEntropy(),
    });
    if (this.curveSamples.length > 260) {
      this.curveSamples.shift();
    }
  }

  private finishSimulation(victory: boolean): void {
    if (this.screen === 'gameover') return;
    this.screen = 'gameover';
    this.victory = victory;
    this.selectedPhotonId = null;
    this.selectedTileId = null;
    if (victory && this.bitsRecovered >= TOTAL_BITS) {
      // Bonus for full 16/16 recovery
      this.score += 500;
    }
    this.pushCurveSample();
    const snap = this.getSnapshot();
    this.emit('simFinished', snap);
    this.emitState();
  }

  public getSnapshot(): SimSnapshot {
    const accuracy = this.attempts === 0 ? 100 : Math.round((this.hits / this.attempts) * 100);
    return {
      screen: this.screen,
      phase: this.phase,
      evaporationT: this.evaporationT,
      horizonRadiusNorm: this.getHorizonRadiusNorm(),
      totalBits: TOTAL_BITS,
      bitsImprinted: this.bitsImprinted,
      bitsRecovered: this.bitsRecovered,
      earlyPhotonsLogged: this.earlyPhotonsLogged,
      score: this.score,
      streak: this.streak,
      attempts: this.attempts,
      hits: this.hits,
      accuracy,
      currentEntropy: this.computeCurrentPlayerEntropy(),
      classicalEntropy: this.computeClassicalEntropy(this.evaporationT),
      selectedPhotonId: this.selectedPhotonId,
      selectedTileId: this.selectedTileId,
      victory: this.victory,
      paused: this.paused,
    };
  }

  public emitState(): void {
    this.emit('stateChange', this.getSnapshot());
  }
}
