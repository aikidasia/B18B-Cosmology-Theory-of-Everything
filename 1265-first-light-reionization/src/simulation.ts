import { SECTORS, SOURCE_SPECS } from './content';
import type {
  FloatingFX,
  LightSource,
  ScanReading,
  SectorConfig,
  SourceType,
  TileData,
  ToolId,
} from './types';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface SimulationCallbacks {
  onConceptTrigger?: (conceptId: string) => void;
  onObservationUnlock?: (obsId: string) => void;
  onBubbleMerge?: (col: number, row: number) => void;
  onSourceUnlock?: (type: SourceType) => void;
  onSectorComplete?: () => void;
  onTutorialAdvance?: (newStep: number) => void;
}

export class ReionizationSimulation {
  public sector: SectorConfig = SECTORS[0];
  public tiles: TileData[] = [];
  public sources: LightSource[] = [];
  public floatingFx: FloatingFX[] = [];

  public energy = 75;
  public score = 0;
  public transparency = 0; // 0..100
  public epochMyr = 150; // 150M -> 1000M yrs
  public redshift = 25; // z ≈ 25 -> 5.5
  public selectedTool: ToolId = 'pop3';
  public unlockedSources: Set<SourceType> = new Set(['pop3']);
  public sectorComplete = false;
  public time = 0;

  // Tutorial state
  public tutorialActive = false;
  public tutorialStep = 0;
  public tutorialTargets: Array<{ col: number; row: number }> = [
    { col: 3, row: 3 },
    { col: 5, row: 3 },
  ];

  // Telemetry & tracking
  public lastScan: ScanReading | null = null;
  public scannedTerrainBonus: Set<string> = new Set();
  public mergeCount = 0;
  private nextSourceId = 1;
  private seenConcepts: Set<string> = new Set();
  private unlockedObservations: Set<string> = new Set();
  private callbacks: SimulationCallbacks;

  // Ambient title-screen simulation sources
  public ambientSources: LightSource[] = [];
  private ambientTimer = 0;

  constructor(callbacks: SimulationCallbacks = {}) {
    this.callbacks = callbacks;
    this.initAmbientDemo();
    this.loadSector(0, false);
  }

  public hydrateProgress(seenConcepts: string[], unlockedObservations: string[]): void {
    this.seenConcepts = new Set(seenConcepts);
    this.unlockedObservations = new Set(unlockedObservations);
  }

  public getSeenConcepts(): string[] {
    return Array.from(this.seenConcepts);
  }

  public getUnlockedObservations(): string[] {
    return Array.from(this.unlockedObservations);
  }

  public initAmbientDemo(): void {
    this.ambientSources = [
      {
        id: 1,
        type: 'pop3',
        col: 1.2,
        row: 1.4,
        age: 3,
        currentRadius: 2.3,
        targetRadius: 2.6,
        energyRate: 0,
        uvPower: 0.4,
        jetAngle: 0.6,
        mergedWith: [2],
      },
      {
        id: 2,
        type: 'dwarf',
        col: 8.4,
        row: 5.2,
        age: 6,
        currentRadius: 3.0,
        targetRadius: 3.4,
        energyRate: 0,
        uvPower: 0.5,
        jetAngle: 1.4,
        mergedWith: [1, 3],
      },
      {
        id: 3,
        type: 'quasar',
        col: 8.6,
        row: 1.5,
        age: 4,
        currentRadius: 2.8,
        targetRadius: 3.6,
        energyRate: 0,
        uvPower: 0.7,
        jetAngle: 0.85,
        mergedWith: [2],
      },
    ];
  }

  public updateAmbient(dt: number): void {
    this.time += dt;
    this.ambientTimer += dt;
    for (let i = 0; i < this.ambientSources.length; i++) {
      const s = this.ambientSources[i];
      s.age += dt;
      s.jetAngle += dt * 0.25;
      const pulse = Math.sin(this.ambientTimer * 0.7 + i * 2.1) * 0.35;
      s.currentRadius = Math.max(1.4, s.targetRadius * 0.82 + pulse);
    }
  }

  public loadSector(sectorIndex: number, startTutorial: boolean): void {
    const safeIdx = Math.max(0, Math.min(SECTORS.length - 1, sectorIndex));
    this.sector = SECTORS[safeIdx];
    this.tiles = [];
    this.sources = [];
    this.floatingFx = [];
    this.energy = this.sector.startingEnergy;
    this.transparency = 0;
    this.epochMyr = 150;
    this.redshift = 25;
    this.sectorComplete = false;
    this.lastScan = null;
    this.scannedTerrainBonus.clear();
    this.mergeCount = 0;
    this.nextSourceId = 1;
    this.selectedTool = 'pop3';

    this.unlockedSources = this.sector.unlockAllAtStart
      ? new Set(['pop3', 'dwarf', 'quasar'])
      : new Set(['pop3']);

    this.tutorialActive = startTutorial && safeIdx === 0;
    this.tutorialStep = 0;
    this.tutorialTargets = [
      { col: Math.floor(this.sector.cols * 0.32), row: Math.floor(this.sector.rows * 0.5) },
      { col: Math.floor(this.sector.cols * 0.52), row: Math.floor(this.sector.rows * 0.5) },
    ];

    const rng = mulberry32(this.sector.seed);
    const total = this.sector.cols * this.sector.rows;

    for (let row = 0; row < this.sector.rows; row++) {
      for (let col = 0; col < this.sector.cols; col++) {
        const baseFog = 0.8 + rng() * 0.22;
        this.tiles.push({
          col,
          row,
          terrain: 'normal',
          initialNeutralH: baseFog,
          neutralH: baseFog,
          uvFlux: 0,
          overlapCount: 0,
          scanned: false,
          sourceId: null,
        });
      }
    }

    // Reserve tutorial tiles as normal so onboarding is crisp and predictable
    const isReserved = (c: number, r: number): boolean =>
      this.tutorialTargets.some((t) => t.col === c && t.row === r);

    // Place dense neutral hydrogen clouds
    let placedDense = 0;
    let guard = 0;
    while (placedDense < this.sector.denseCount && guard < 200) {
      guard++;
      const idx = Math.floor(rng() * total);
      const tile = this.tiles[idx];
      if (tile.terrain !== 'normal' || isReserved(tile.col, tile.row)) continue;
      tile.terrain = 'dense';
      tile.initialNeutralH = 1.35 + rng() * 0.25;
      tile.neutralH = tile.initialNeutralH;
      placedDense++;
    }

    // Place primordial gas filaments (bonus energy when illuminated)
    let placedFil = 0;
    guard = 0;
    while (placedFil < this.sector.filamentCount && guard < 200) {
      guard++;
      const idx = Math.floor(rng() * total);
      const tile = this.tiles[idx];
      if (tile.terrain !== 'normal' || isReserved(tile.col, tile.row)) continue;
      tile.terrain = 'filament';
      tile.initialNeutralH = 0.85 + rng() * 0.15;
      tile.neutralH = tile.initialNeutralH;
      placedFil++;
    }
  }

  public getTile(col: number, row: number): TileData | null {
    if (col < 0 || row < 0 || col >= this.sector.cols || row >= this.sector.rows) {
      return null;
    }
    return this.tiles[row * this.sector.cols + col] ?? null;
  }

  public canPlace(type: SourceType, col: number, row: number): { ok: boolean; reason?: string } {
    if (this.sectorComplete) return { ok: false, reason: 'Sector already transparent' };
    if (!this.unlockedSources.has(type)) {
      return { ok: false, reason: SOURCE_SPECS[type].unlockHint };
    }
    const tile = this.getTile(col, row);
    if (!tile) return { ok: false, reason: 'Out of bounds' };
    if (tile.sourceId !== null) return { ok: false, reason: 'Tile already occupied' };

    const spec = SOURCE_SPECS[type];
    if (this.energy < spec.cost) {
      return { ok: false, reason: `Need ${spec.cost} Cosmic Energy` };
    }
    return { ok: true };
  }

  public placeSource(type: SourceType, col: number, row: number): boolean {
    const check = this.canPlace(type, col, row);
    if (!check.ok) return false;

    const tile = this.getTile(col, row)!;
    const spec = SOURCE_SPECS[type];
    this.energy -= spec.cost;

    // Filament bonus: +25% energy generation if placed directly on a primordial gas filament
    const filamentMult = tile.terrain === 'filament' ? 1.35 : 1.0;

    const source: LightSource = {
      id: this.nextSourceId++,
      type,
      col,
      row,
      age: 0,
      currentRadius: 0.45,
      targetRadius: spec.targetRadius,
      energyRate: spec.energyRate * filamentMult,
      uvPower: spec.uvPower,
      jetAngle: (col * 1.1 + row * 0.7) % Math.PI,
      mergedWith: [],
    };

    tile.sourceId = source.id;
    this.sources.push(source);
    this.score += spec.cost * 2;

    if (tile.terrain === 'filament') {
      this.spawnFX(col + 0.5, row + 0.3, '+35% Filament Yield!', '#7af5ff');
    } else {
      this.spawnFX(col + 0.5, row + 0.35, `${spec.shortName} Ignited`, spec.accentColor);
    }

    // Unlock observation logs
    if (type === 'pop3') this.triggerObservation('obs_first_star');
    if (type === 'dwarf') this.triggerObservation('obs_dwarf_galaxy');
    if (type === 'quasar') this.triggerObservation('obs_quasar');

    // First star concept pop-up (after placing first star)
    if (this.sources.length === 1) {
      this.triggerConcept('neutral_hydrogen');
    }

    // Advance tutorial steps cleanly
    if (this.tutorialActive) {
      if (this.tutorialStep === 0) {
        this.tutorialStep = 1;
        this.callbacks.onTutorialAdvance?.(1);
      } else if (this.tutorialStep === 1 && this.sources.length >= 2) {
        this.tutorialStep = 2;
        this.callbacks.onTutorialAdvance?.(2);
      }
    }

    // Unlock Early Dwarf Galaxy after placing 2 Pop III stars
    if (!this.unlockedSources.has('dwarf') && this.sources.length >= 2) {
      this.unlockSource('dwarf');
    }

    return true;
  }

  public scanTile(col: number, row: number): ScanReading | null {
    const tile = this.getTile(col, row);
    if (!tile) return null;

    const neutralRatio = Math.max(0, Math.min(1, tile.neutralH / tile.initialNeutralH));
    const neutralPercent = Math.round(neutralRatio * 100);
    const ionizedPercent = 100 - neutralPercent;
    const fluxVal = (tile.uvFlux * 4.2).toFixed(1);
    const source = tile.sourceId !== null
      ? this.sources.find((s) => s.id === tile.sourceId)?.type ?? null
      : null;

    const reading: ScanReading = {
      col,
      row,
      terrain: tile.terrain,
      neutralPercent,
      ionizedPercent,
      uvFluxDisplay: tile.uvFlux > 0.02 ? `${fluxVal}e50 /s` : '0.0 (Dark)',
      redshift: Number(this.redshift.toFixed(1)),
      epochMyr: Math.round(this.epochMyr),
      lymanTransmission: Math.max(0.04, 1 - neutralRatio * 0.94),
      hasSource: source,
      inOverlap: tile.overlapCount >= 2,
    };

    this.lastScan = reading;
    tile.scanned = true;

    // Reward first scan of each terrain type with a research grant
    const bonusKey = tile.overlapCount >= 2 ? 'overlap' : tile.terrain;
    if (!this.scannedTerrainBonus.has(bonusKey)) {
      this.scannedTerrainBonus.add(bonusKey);
      this.energy += 12;
      this.score += 30;
      this.spawnFX(col + 0.5, row + 0.25, '+12 Energy (Scan Data)', '#70f5c8');
    }

    this.triggerObservation('obs_spectrometer');
    this.triggerConcept('spectrometer_redshift');

    if (this.tutorialActive && this.tutorialStep === 2) {
      this.tutorialStep = 3;
      this.callbacks.onTutorialAdvance?.(3);
    }

    return reading;
  }

  public skipTutorial(): void {
    this.tutorialActive = false;
  }

  public step(dt: number): void {
    if (dt <= 0) return;
    const clampedDt = Math.min(dt, 0.1);
    this.time += clampedDt;

    // Update floating text FX
    for (let i = this.floatingFx.length - 1; i >= 0; i--) {
      this.floatingFx[i].age += clampedDt;
      if (this.floatingFx[i].age >= this.floatingFx[i].duration) {
        this.floatingFx.splice(i, 1);
      }
    }

    if (this.sectorComplete) return;

    // 1. Expand bubbles & accumulate energy
    let totalEnergyRate = this.sector.passiveEnergyRate;
    for (const s of this.sources) {
      s.age += clampedDt;
      s.jetAngle += clampedDt * 0.45;
      const spec = SOURCE_SPECS[s.type];
      if (s.currentRadius < s.targetRadius) {
        s.currentRadius = Math.min(s.targetRadius, s.currentRadius + spec.expandSpeed * clampedDt);
      }
      totalEnergyRate += s.energyRate;
    }
    this.energy = Math.min(999, this.energy + totalEnergyRate * clampedDt);

    // 2. Detect bubble merges (percolation!)
    for (let i = 0; i < this.sources.length; i++) {
      const a = this.sources[i];
      for (let j = i + 1; j < this.sources.length; j++) {
        const b = this.sources[j];
        const dist = Math.hypot(a.col - b.col, a.row - b.row);
        if (dist <= a.currentRadius + b.currentRadius - 0.15) {
          if (!a.mergedWith.includes(b.id)) {
            a.mergedWith.push(b.id);
            b.mergedWith.push(a.id);
            this.mergeCount++;
            this.energy += 8;
            this.score += 50;
            const midCol = (a.col + b.col) * 0.5 + 0.5;
            const midRow = (a.row + b.row) * 0.5 + 0.5;
            this.spawnFX(midCol, midRow, 'Bubbles Merged! +45% UV', '#66f0ff');
            this.callbacks.onBubbleMerge?.(midCol, midRow);
            this.triggerObservation('obs_percolation');
            this.triggerConcept('bubble_merge');
          }
        }
      }
    }

    // 3. Apply UV ionization flux to every tile
    let sumInitial = 0;
    let sumRemaining = 0;

    for (const tile of this.tiles) {
      let flux = 0;
      let coverCount = 0;

      for (const s of this.sources) {
        const dx = tile.col - s.col;
        const dy = tile.row - s.row;
        const dist = Math.hypot(dx, dy);

        if (dist <= s.currentRadius) {
          coverCount++;
          const falloff = Math.max(0.22, 1 - dist / (s.currentRadius * 1.15));
          // Pop III stars get an initial bright burst in their first 5 seconds
          const burst = s.type === 'pop3' && s.age < 5 ? 1.35 : 1.0;
          // Quasars pierce dense clouds much more effectively
          const denseFactor =
            tile.terrain === 'dense' ? (s.type === 'quasar' ? 1.15 : 0.45) : 1.0;
          flux += s.uvPower * falloff * burst * denseFactor;
        }
      }

      // Percolation synergy boost when 2+ bubbles overlap on a tile!
      if (coverCount >= 2) {
        flux *= 1.45;
      }

      tile.uvFlux = flux;
      tile.overlapCount = coverCount;

      if (flux > 0 && tile.neutralH > 0) {
        tile.neutralH = Math.max(0, tile.neutralH - flux * clampedDt);
      }

      sumInitial += tile.initialNeutralH;
      sumRemaining += tile.neutralH;
    }

    // 4. Compute Universe Transparency %, Cosmic Epoch, & Redshift
    const rawTransparency = sumInitial > 0 ? (1 - sumRemaining / sumInitial) * 100 : 0;
    this.transparency = rawTransparency >= 99.4 ? 100 : Math.max(0, Math.min(100, rawTransparency));

    const frac = this.transparency / 100;
    this.epochMyr = 150 + frac * 850; // 150M -> 1000M yrs (1B yrs)
    this.redshift = 25 - frac * 19.5; // z=25 -> z=5.5

    // Refresh live scan reading if one is active
    if (this.lastScan) {
      const t = this.getTile(this.lastScan.col, this.lastScan.row);
      if (t) {
        const neutralRatio = Math.max(0, Math.min(1, t.neutralH / t.initialNeutralH));
        this.lastScan.neutralPercent = Math.round(neutralRatio * 100);
        this.lastScan.ionizedPercent = 100 - this.lastScan.neutralPercent;
        this.lastScan.uvFluxDisplay =
          t.uvFlux > 0.02 ? `${(t.uvFlux * 4.2).toFixed(1)}e50 /s` : '0.0 (Dark)';
        this.lastScan.redshift = Number(this.redshift.toFixed(1));
        this.lastScan.epochMyr = Math.round(this.epochMyr);
        this.lastScan.lymanTransmission = Math.max(0.04, 1 - neutralRatio * 0.94);
        this.lastScan.inOverlap = t.overlapCount >= 2;
      }
    }

    // 5. Progressive unlocks in Sector 1
    if (!this.unlockedSources.has('dwarf') && this.transparency >= 16) {
      this.unlockSource('dwarf');
    }
    if (!this.unlockedSources.has('quasar') && this.transparency >= 45) {
      this.unlockSource('quasar');
    }

    // 6. Victory condition
    if (this.transparency >= 100 && !this.sectorComplete) {
      this.sectorComplete = true;
      this.tutorialActive = false;
      this.score += 500 + Math.round(this.energy * 2);
      this.triggerObservation('obs_transparent');
      this.callbacks.onSectorComplete?.();
    }
  }

  private unlockSource(type: SourceType): void {
    this.unlockedSources.add(type);
    this.callbacks.onSourceUnlock?.(type);
    if (type === 'dwarf') {
      this.triggerConcept('dwarf_galaxy');
    } else if (type === 'quasar') {
      this.triggerConcept('quasar_beacon');
    }
  }

  private triggerConcept(conceptId: string): void {
    if (this.seenConcepts.has(conceptId)) return;
    this.seenConcepts.add(conceptId);
    this.callbacks.onConceptTrigger?.(conceptId);
  }

  private triggerObservation(obsId: string): void {
    if (this.unlockedObservations.has(obsId)) return;
    this.unlockedObservations.add(obsId);
    this.callbacks.onObservationUnlock?.(obsId);
  }

  public spawnFX(col: number, row: number, text: string, color: string): void {
    this.floatingFx.push({
      x: col,
      y: row,
      text,
      color,
      age: 0,
      duration: 1.7,
    });
  }
}
