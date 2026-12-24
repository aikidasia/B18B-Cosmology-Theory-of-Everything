import {
  FACILITIES,
  MYSTERIES,
  POLICIES,
  REAL_WORLD_REFLECTIONS,
  getMysteryById,
} from './data';
import type {
  CycleReportEntry,
  CycleSummary,
  FacilityId,
  GameStateData,
  MysteryId,
  PolicyId,
} from './types';

export const TIER_LABELS = ['Idle', 'Standard', 'Priority', 'Mega-Push'] as const;
const TIER_MULTIPLIERS = [0, 1.0, 1.75, 2.45];

export function createInitialState(): GameStateData {
  return {
    schemaVersion: 1,
    screen: 'title',
    cycle: 1,
    maxCycles: 10,
    startYear: 2025,
    publicTrust: 75,
    budgetTotal: 14,
    allocations: {
      collider: 1,
      xenon: 1,
      lisa: 1,
      telescope: 1,
    },
    unfundedStreak: {
      collider: 0,
      xenon: 0,
      lisa: 0,
      telescope: 0,
    },
    selectedPolicy: 'none',
    progress: {
      dark_matter: 0,
      dark_energy: 0,
      hubble_tension: 0,
      quantum_gravity: 0,
      consciousness: 0,
    },
    seenBriefings: [],
    tutorialActive: true,
    tutorialStep: 0,
    score: 0,
    breakthroughCount: 0,
    shortfallCount: 0,
  };
}

export function hydrateState(raw: unknown): GameStateData {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<GameStateData>;

  const progress = { ...base.progress };
  if (r.progress && typeof r.progress === 'object') {
    for (const m of MYSTERIES) {
      const val = (r.progress as Record<string, unknown>)[m.id];
      if (typeof val === 'number' && Number.isFinite(val)) {
        progress[m.id] = Math.max(0, Math.min(100, val));
      }
    }
  }

  const allocations = { ...base.allocations };
  const unfundedStreak = { ...base.unfundedStreak };
  for (const f of FACILITIES) {
    const aVal = r.allocations ? (r.allocations as Record<string, unknown>)[f.id] : undefined;
    if (typeof aVal === 'number' && Number.isFinite(aVal)) {
      allocations[f.id] = Math.max(0, Math.min(3, Math.round(aVal)));
    }
    const uVal = r.unfundedStreak ? (r.unfundedStreak as Record<string, unknown>)[f.id] : undefined;
    if (typeof uVal === 'number' && Number.isFinite(uVal)) {
      unfundedStreak[f.id] = Math.max(0, Math.round(uVal));
    }
  }

  const validPolicy: PolicyId =
    r.selectedPolicy === 'peer_audit' ||
    r.selectedPolicy === 'public_showcase' ||
    r.selectedPolicy === 'symposium'
      ? r.selectedPolicy
      : 'none';

  return {
    ...base,
    cycle: Number.isFinite(r.cycle) ? Math.max(1, Math.min(10, Math.round(r.cycle!))) : base.cycle,
    publicTrust: Number.isFinite(r.publicTrust)
      ? Math.max(0, Math.min(100, Math.round(r.publicTrust!)))
      : base.publicTrust,
    budgetTotal: Number.isFinite(r.budgetTotal) ? Math.max(8, Math.round(r.budgetTotal!)) : base.budgetTotal,
    allocations,
    unfundedStreak,
    selectedPolicy: validPolicy,
    progress,
    seenBriefings: Array.isArray(r.seenBriefings) ? r.seenBriefings.filter((x) => typeof x === 'string') : [],
    tutorialActive: typeof r.tutorialActive === 'boolean' ? r.tutorialActive : false,
    tutorialStep: Number.isFinite(r.tutorialStep) ? Math.max(0, Math.round(r.tutorialStep!)) : 0,
    score: Number.isFinite(r.score) ? Math.max(0, Math.round(r.score!)) : 0,
    breakthroughCount: Number.isFinite(r.breakthroughCount) ? Math.max(0, Math.round(r.breakthroughCount!)) : 0,
    shortfallCount: Number.isFinite(r.shortfallCount) ? Math.max(0, Math.round(r.shortfallCount!)) : 0,
    screen: 'title', // Always open cleanly on title with Continue option
  };
}

export function computeCycleBudget(publicTrust: number): number {
  let budget = 14;
  if (publicTrust >= 80) budget += 2; // High public enthusiasm bonus
  else if (publicTrust < 40) budget -= 2; // Austerity cut
  return budget;
}

export function getPolicyCost(policyId: PolicyId): number {
  const p = POLICIES.find((x) => x.id === policyId);
  return p ? p.cost : 0;
}

export function getAllocatedCost(state: GameStateData): number {
  let sum = getPolicyCost(state.selectedPolicy);
  for (const f of FACILITIES) {
    const tier = state.allocations[f.id] ?? 0;
    sum += f.tierCosts[tier] ?? 0;
  }
  return sum;
}

export function getRemainingBudget(state: GameStateData): number {
  return state.budgetTotal - getAllocatedCost(state);
}

export function getSolvedCount(state: GameStateData): number {
  return MYSTERIES.filter((m) => state.progress[m.id] >= 100).length;
}

/**
 * Returns total synergy multiplier bonus (e.g. 0.20 = +20%) feeding INTO targetMystery
 * from all other mysteries that have reached 50% (Major Clue: +20%) or 100% (Solved: +35%).
 */
export function getSynergyBonusFor(
  progress: Record<MysteryId, number>,
  targetMystery: MysteryId
): { bonusFraction: number; activeSources: { from: MysteryId; pct: number }[] } {
  let bonusFraction = 0;
  const activeSources: { from: MysteryId; pct: number }[] = [];

  for (const source of MYSTERIES) {
    if (source.id === targetMystery) continue;
    const linksToTarget = source.synergies.some((s) => s.target === targetMystery);
    if (!linksToTarget) continue;

    const p = progress[source.id];
    if (p >= 100) {
      bonusFraction += 0.35;
      activeSources.push({ from: source.id, pct: 35 });
    } else if (p >= 50) {
      bonusFraction += 0.2;
      activeSources.push({ from: source.id, pct: 20 });
    }
  }
  return { bonusFraction, activeSources };
}

/**
 * Execute one 5-year grant cycle, mutating `state` and returning a detailed CycleSummary.
 */
export function executeGrantCycle(
  state: GameStateData,
  rng: () => number = Math.random
): CycleSummary {
  const cycleCompleted = state.cycle;
  const yearStart = state.startYear + (cycleCompleted - 1) * 5;
  const yearEnd = yearStart + 5;

  const entries: CycleReportEntry[] = [];
  const prevProgress = { ...state.progress };
  let trustDelta = 0;
  let hadShortfall = false;

  const spent = getAllocatedCost(state);
  const unspent = Math.max(0, state.budgetTotal - spent);
  const unspentRatio = state.budgetTotal > 0 ? unspent / state.budgetTotal : 0;

  // Snapshot active synergies before cycle gains
  const prevSynergyCounts: Record<MysteryId, number> = {
    dark_matter: prevProgress.dark_matter >= 50 ? 1 : 0,
    dark_energy: prevProgress.dark_energy >= 50 ? 1 : 0,
    hubble_tension: prevProgress.hubble_tension >= 50 ? 1 : 0,
    quantum_gravity: prevProgress.quantum_gravity >= 50 ? 1 : 0,
    consciousness: prevProgress.consciousness >= 50 ? 1 : 0,
  };

  // Council Policy effects
  const riskReduction = state.selectedPolicy === 'peer_audit' ? 10 : 0;
  if (state.selectedPolicy === 'peer_audit') {
    entries.push({
      kind: 'good',
      text: 'Peer-Review Audit: Independent panels reviewed blueprints, cutting calibration delay risk by 10%.',
    });
  } else if (state.selectedPolicy === 'public_showcase') {
    trustDelta += 10;
    entries.push({
      kind: 'good',
      text: 'Public Science Showcase: Global observatory livestreams inspired families & schools (+10% Public Trust).',
    });
  } else if (state.selectedPolicy === 'symposium') {
    // Boost Consciousness + lowest unsolved mystery
    state.progress.consciousness = Math.min(100, state.progress.consciousness + 8);
    const unsolved = MYSTERIES.filter((m) => state.progress[m.id] < 100).sort(
      (a, b) => state.progress[a.id] - state.progress[b.id]
    );
    const lowest = unsolved[0];
    if (lowest) {
      state.progress[lowest.id] = Math.min(100, state.progress[lowest.id] + 6);
      entries.push({
        kind: 'synergy',
        text: `Interdisciplinary Symposium: Physicists & neuroscientists shared insights (+8% Consciousness, +6% ${lowest.shortName}).`,
      });
    } else {
      entries.push({
        kind: 'synergy',
        text: 'Interdisciplinary Symposium: Cross-field teams accelerated Consciousness research (+8%).',
      });
    }
  }

  // Evaluate each facility
  for (const facility of FACILITIES) {
    const tier = state.allocations[facility.id] ?? 0;
    if (tier === 0) {
      state.unfundedStreak[facility.id] = (state.unfundedStreak[facility.id] ?? 0) + 1;
      if (state.unfundedStreak[facility.id] >= 2) {
        hadShortfall = true;
        trustDelta -= 7;
        state.shortfallCount += 1;
        entries.push({
          kind: 'warn',
          text: `Funding Shortfall — ${facility.shortName}: Idle for ${state.unfundedStreak[facility.id]} straight cycles. Partner nations questioned the delay (-7% Trust).`,
        });
      } else {
        entries.push({
          kind: 'neutral',
          text: `${facility.shortName}: Standby mode ($0B). Fund it next cycle to avoid a staffing shortfall.`,
        });
      }
      continue;
    }

    // Funded! Reset unfunded streak
    state.unfundedStreak[facility.id] = 0;
    const effectiveRisk = Math.max(4, facility.baseRiskPct - riskReduction + (tier === 3 ? 4 : 0));
    const roll = rng() * 100;

    let outcomeMult = 1.0;
    let outcomeLabel = 'Nominal Run';
    let entryKind: CycleReportEntry['kind'] = 'neutral';

    if (roll < effectiveRisk) {
      // Calibration delay / shortfall
      outcomeMult = 0.55;
      outcomeLabel = 'Calibration Delay';
      entryKind = 'warn';
      hadShortfall = true;
      state.shortfallCount += 1;
      const penalty = tier >= 3 ? 6 : 4;
      trustDelta -= penalty;
    } else if (roll > 100 - facility.breakthroughPct) {
      // Breakthrough surge!
      outcomeMult = 1.45;
      outcomeLabel = 'Breakthrough Surge!';
      entryKind = 'good';
      trustDelta += 4;
    }

    const tierMult = TIER_MULTIPLIERS[tier];
    const gainsText: string[] = [];

    for (const target of facility.targets) {
      if (state.progress[target.mystery] >= 100) continue;
      const { bonusFraction } = getSynergyBonusFor(prevProgress, target.mystery);
      const rawGain = target.baseGain * tierMult * outcomeMult * (1 + bonusFraction);
      const gain = Math.max(2, Math.round(rawGain));
      state.progress[target.mystery] = Math.min(100, state.progress[target.mystery] + gain);
      const mDef = getMysteryById(target.mystery);
      const synTag = bonusFraction > 0 ? ` (+${Math.round(bonusFraction * 100)}% syn)` : '';
      gainsText.push(`${mDef.shortName} +${gain}%${synTag}`);
    }

    if (gainsText.length === 0) {
      entries.push({
        kind: 'good',
        text: `${facility.shortName} (${TIER_LABELS[tier]}): Published open verification data for already-solved mysteries (+2% Trust).`,
      });
      trustDelta += 2;
    } else {
      const trustTag =
        outcomeLabel === 'Calibration Delay'
          ? ` (-${tier >= 3 ? 6 : 4}% Trust)`
          : outcomeLabel === 'Breakthrough Surge!'
            ? ' (+4% Trust)'
            : '';
      entries.push({
        kind: entryKind,
        text: `${facility.shortName} (${outcomeLabel}${trustTag}): ${gainsText.join(', ')}.`,
      });
    }
  }

  // Unspent budget shortfall check
  if (unspentRatio > 0.4 && getSolvedCount(state) < 5) {
    hadShortfall = true;
    state.shortfallCount += 1;
    trustDelta -= 6;
    entries.push({
      kind: 'warn',
      text: `Unspent Grant Shortfall: $${unspent}B went unused this cycle. Lawmakers trimmed enthusiasm (-6% Trust).`,
    });
  }

  // Detect newly unlocked clues (50%) and solved mysteries (100%)
  const newlySolved: MysteryId[] = [];
  const newSynergies: string[] = [];

  for (const m of MYSTERIES) {
    const before = prevProgress[m.id];
    const after = state.progress[m.id];

    if (before < 50 && after >= 50 && after < 100 && prevSynergyCounts[m.id] === 0) {
      const targets = m.synergies.map((s) => getMysteryById(s.target).shortName).join(' & ');
      newSynergies.push(`${m.shortName} hit 50% Major Clue! Synergy beam unlocked (+20% speed to ${targets}).`);
      entries.push({
        kind: 'synergy',
        text: `Synergy Unlocked: ${m.shortName} Major Clue now boosts ${targets} by +20%!`,
      });
    }

    if (before < 100 && after >= 100) {
      newlySolved.push(m.id);
      state.breakthroughCount += 1;
      trustDelta += 12;
      const targets = m.synergies.map((s) => getMysteryById(s.target).shortName).join(' & ');
      newSynergies.push(`${m.shortName} SOLVED (100%)! Full synergy power (+35% to ${targets}).`);
      entries.push({
        kind: 'good',
        text: `HISTORIC BREAKTHROUGH: ${m.name} solved (100%)! Public Trust +12% & +35% synergy to ${targets}!`,
      });
    }
  }

  // Apply Public Trust delta
  state.publicTrust = Math.max(0, Math.min(100, state.publicTrust + trustDelta));

  // Update score
  const totalPct = MYSTERIES.reduce((acc, m) => acc + state.progress[m.id], 0);
  const solvedCount = getSolvedCount(state);
  state.score = Math.round(
    totalPct * 10 + solvedCount * 500 + state.publicTrust * 15 + (state.maxCycles - cycleCompleted) * 120
  );

  // Check end-game conditions
  if (solvedCount >= 5) {
    state.screen = 'victory';
  } else if (state.publicTrust <= 0 || cycleCompleted >= state.maxCycles) {
    state.screen = 'gameover';
  } else {
    // Advance to next 5-year cycle
    state.cycle += 1;
    state.budgetTotal = computeCycleBudget(state.publicTrust);
    state.selectedPolicy = 'none';
    // Clamp allocations if austerity reduced budget
    while (getAllocatedCost(state) > state.budgetTotal) {
      const highestFacility = [...FACILITIES].sort(
        (a, b) => state.allocations[b.id] - state.allocations[a.id]
      )[0];
      if (state.allocations[highestFacility.id] > 0) {
        state.allocations[highestFacility.id] -= 1;
      } else {
        break;
      }
    }
  }

  const reflection =
    REAL_WORLD_REFLECTIONS[(cycleCompleted - 1) % REAL_WORLD_REFLECTIONS.length];

  return {
    cycleCompleted,
    yearStart,
    yearEnd,
    entries,
    trustDelta,
    newlySolved,
    newSynergies,
    hadShortfall,
    realWorldReflection: reflection,
  };
}
