import { PARTICLES, formatChargeThirds } from '../data/particles';
import {
  ColorCharge,
  ConservationCheck,
  ConservationViolation,
  ParticleId,
  VertexRecipe,
  VertexSlotState,
} from '../types';

/**
 * Evaluates a Feynman vertex's current slots against Electric Charge,
 * Color Charge Neutrality, Lepton Number, and Force-Carrier Boson rules.
 */
export function evaluateVertex(
  recipe: VertexRecipe,
  slots: VertexSlotState[],
): ConservationCheck {
  const filledIndices: number[] = [];
  let chargeThirds = 0;
  let leptonNumber = 0;

  let bosonSlotIdx = -1;
  let bosonParticleId: ParticleId | null = null;
  const matterItems: { idx: number; id: ParticleId; color: ColorCharge }[] = [];

  for (let idx = 0; idx < slots.length; idx++) {
    const slot = slots[idx];
    if (slot.def.role === 'boson') {
      bosonSlotIdx = idx;
      if (slot.tile) {
        bosonParticleId = slot.tile.particleId;
      }
    }
    if (!slot.tile) continue;
    filledIndices.push(idx);
    const def = PARTICLES[slot.tile.particleId];
    if (slot.def.role !== 'boson') {
      chargeThirds += def.chargeThirds;
      leptonNumber += def.leptonNumber;
      matterItems.push({ idx, id: slot.tile.particleId, color: slot.tile.colorCharge });
    }
  }

  const allFilled = filledIndices.length === slots.length;

  // 1. Boson check
  const bosonOk = bosonParticleId === recipe.requiredBoson;

  // 2. Electric charge check
  const chargeOk = chargeThirds === recipe.targetChargeThirds;

  // 3. Lepton number check
  const leptonOk = leptonNumber === recipe.targetLeptonNumber;

  // 4. Color neutrality check
  let colorOk = true;
  if (recipe.requireColorNeutral === 'rgb') {
    const colors = matterItems.map((m) => m.color);
    const hasR = colors.includes('red');
    const hasG = colors.includes('green');
    const hasB = colors.includes('blue');
    colorOk = matterItems.length === 3 && hasR && hasG && hasB;
  } else if (recipe.requireColorNeutral === 'pair') {
    // Top + Antitop pair: red + antired (or both present with opposite color)
    const hasQuark = matterItems.some((m) => m.id === 't');
    const hasAnti = matterItems.some((m) => m.id === 't_bar');
    colorOk = hasQuark && hasAnti;
  }

  // 5. Exact matter composition check (sorted multiset comparison)
  const sortedActual = matterItems.map((m) => m.id).sort();
  const sortedExpected = [...recipe.requiredMatterIds].sort();
  const compositionOk =
    sortedActual.length === sortedExpected.length &&
    sortedActual.every((id, i) => id === sortedExpected[i]);

  if (!allFilled) {
    return {
      valid: false,
      chargeThirds,
      chargeOk,
      colorOk,
      leptonNumber,
      leptonOk,
      bosonOk,
      violation: null,
    };
  }

  if (bosonOk && chargeOk && colorOk && leptonOk && compositionOk) {
    return {
      valid: true,
      chargeThirds,
      chargeOk: true,
      colorOk: true,
      leptonNumber,
      leptonOk: true,
      bosonOk: true,
      violation: null,
    };
  }

  // Build gentle, specific, K-12 plain-language violation message!
  let violation: ConservationViolation;

  if (!bosonOk) {
    const expectedBoson = PARTICLES[recipe.requiredBoson];
    const gotBoson = bosonParticleId ? PARTICLES[bosonParticleId] : null;
    violation = {
      law: 'boson',
      headline: 'Wrong Force-Carrier Boson!',
      explanation: gotBoson
        ? `You placed a ${gotBoson.name} (${gotBoson.symbol}) in the Force Carrier slot, but this vertex needs a ${expectedBoson.name} (${expectedBoson.symbol}).`
        : `This Feynman vertex needs a ${expectedBoson.name} (${expectedBoson.symbol}) to mediate the interaction.`,
      fixHint: `Tap the Force Carrier slot to clear it, then route a ${expectedBoson.symbol} tile.`,
      badSlotIndices: bosonSlotIdx >= 0 ? [bosonSlotIdx] : [],
    };
  } else if (!leptonOk) {
    violation = {
      law: 'lepton',
      headline: 'Lepton Number Not Conserved!',
      explanation: `Your particles add up to Lepton Number ${leptonNumber > 0 ? '+' + leptonNumber : leptonNumber}, but this vertex must equal ${recipe.targetLeptonNumber > 0 ? '+' + recipe.targetLeptonNumber : recipe.targetLeptonNumber}. Every Electron (L:+1) created in beta decay needs an Antineutrino (ν̄ₑ, L:-1) to balance it!`,
      fixHint: 'Check the cyan Lepton tiles: pair e⁻ (L:+1) with ν̄ₑ (L:-1) so L sums to 0.',
      badSlotIndices: matterItems
        .filter((m) => PARTICLES[m.id].family === 'lepton')
        .map((m) => m.idx),
    };
  } else if (!chargeOk) {
    const gotLabel = formatChargeThirds(chargeThirds);
    violation = {
      law: 'charge',
      headline: 'Electric Charge Mismatch!',
      explanation: `Your particles add up to electric charge ${gotLabel}, but "${recipe.resultName}" requires exactly ${recipe.targetChargeLabel}. Electric charge is always strictly conserved!`,
      fixHint: `Tap a mismatched slot to eject it and adjust your tiles so the charges sum to ${recipe.targetChargeLabel}.`,
      badSlotIndices: matterItems.map((m) => m.idx),
    };
  } else if (!colorOk) {
    const colorCounts: Record<string, number[]> = {};
    for (const m of matterItems) {
      colorCounts[m.color] = colorCounts[m.color] ?? [];
      colorCounts[m.color].push(m.idx);
    }
    const dupSlots = Object.values(colorCounts)
      .filter((arr) => arr.length > 1)
      .flat();
    violation = {
      law: 'color',
      headline: 'Color Charge Not Neutral!',
      explanation:
        'Quarks carry Red, Green, or Blue color charge. Nature only allows "colorless" (white) combinations: you need one Red, one Green, and one Blue quark!',
      fixHint:
        'You have duplicate color dots! Tap one duplicate quark slot to clear it and pick the missing color.',
      badSlotIndices: dupSlots.length > 0 ? dupSlots : matterItems.map((m) => m.idx),
    };
  } else {
    violation = {
      law: 'composition',
      headline: 'Particle Combination Mismatch!',
      explanation: `The conservation totals are close, but "${recipe.resultName}" specifically requires: ${recipe.requiredMatterIds.map((id) => PARTICLES[id].symbol).join(' + ')}.`,
      fixHint: 'Tap a slot that does not match the blueprint to swap it out safely.',
      badSlotIndices: matterItems.map((m) => m.idx),
    };
  }

  return {
    valid: false,
    chargeThirds,
    chargeOk,
    colorOk,
    leptonNumber,
    leptonOk,
    bosonOk,
    violation,
  };
}
