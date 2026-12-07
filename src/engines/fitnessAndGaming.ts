/**
 * Deterministic fitness & gaming math engines ported 1:1 from Lifevor web tools:
 * - bench-press-calculator
 * - cr-calculator (D&D 5e DMG pp. 274-279)
 * - vorici-calculator (PoE 3.29+ & legacy chromatic odds)
 * - wow-classic-auction-house-cut-calculator
 */

// ---------------------------------------------------------------------------
// 1. Bench Press 1RM Calculator
// ---------------------------------------------------------------------------

export const KG_PER_LB = 0.45359237;
export const BRZYCKI_MAX_REPS = 36;

export function calculateBenchPress1RM(
  weight: number,
  reps: number,
  unit: 'lbs' | 'kg' = 'lbs',
) {
  if (!Number.isFinite(weight) || weight <= 0) {
    return { ok: false as const, error: 'Weight must be a positive finite number.' };
  }
  if (!Number.isFinite(reps) || reps < 1) {
    return { ok: false as const, error: 'Reps must be at least 1.' };
  }

  const accuracyTier = reps <= 10 ? 'optimal' : reps <= 12 ? 'moderate' : 'low';
  if (reps === 1) {
    const rounded = Math.round(weight);
    return {
      ok: true as const,
      unit,
      brzycki: rounded,
      epley: rounded,
      lombardi: rounded,
      average: rounded,
      accuracyTier,
    };
  }

  const brzyckiRaw = reps <= BRZYCKI_MAX_REPS ? weight * (36 / (37 - reps)) : null;
  const epleyRaw = weight * (1 + reps / 30);
  const lombardiRaw = weight * Math.pow(reps, 0.1);
  const averageRaw =
    brzyckiRaw !== null
      ? (brzyckiRaw + epleyRaw + lombardiRaw) / 3
      : (epleyRaw + lombardiRaw) / 2;

  return {
    ok: true as const,
    unit,
    brzycki: brzyckiRaw !== null ? Math.round(brzyckiRaw) : null,
    epley: Math.round(epleyRaw),
    lombardi: Math.round(lombardiRaw),
    average: Math.round(averageRaw),
    accuracyTier,
  };
}

// ---------------------------------------------------------------------------
// 2. D&D 5e Monster Challenge Rating (DMG pp. 274-279)
// ---------------------------------------------------------------------------

export type DamageModifierType = 'none' | 'resistances' | 'immunities' | 'vulnerabilities';
export type ExpectedCrBand = 'auto' | 'cr0to4' | 'cr5to10' | 'cr11to16' | 'cr17plus';
export type SaveProficiencyTier = 'none' | 'mid' | 'high';

export interface DmgCrRow {
  readonly index: number;
  readonly label: string;
  readonly numericCr: number;
  readonly xp: number;
  readonly profBonus: number;
  readonly ac: number;
  readonly hpMin: number;
  readonly hpMax: number;
  readonly attackBonus: number;
  readonly dprMin: number;
  readonly dprMax: number;
  readonly saveDc: number;
}

export const DMG_CR_TABLE: readonly DmgCrRow[] = [
  { index: 0, label: '0', numericCr: 0, xp: 10, profBonus: 2, ac: 13, hpMin: 1, hpMax: 6, attackBonus: 3, dprMin: 0, dprMax: 1, saveDc: 13 },
  { index: 1, label: '1/8', numericCr: 0.125, xp: 25, profBonus: 2, ac: 13, hpMin: 7, hpMax: 35, attackBonus: 3, dprMin: 2, dprMax: 3, saveDc: 13 },
  { index: 2, label: '1/4', numericCr: 0.25, xp: 50, profBonus: 2, ac: 13, hpMin: 36, hpMax: 49, attackBonus: 3, dprMin: 4, dprMax: 5, saveDc: 13 },
  { index: 3, label: '1/2', numericCr: 0.5, xp: 100, profBonus: 2, ac: 13, hpMin: 50, hpMax: 70, attackBonus: 3, dprMin: 6, dprMax: 8, saveDc: 13 },
  { index: 4, label: '1', numericCr: 1, xp: 200, profBonus: 2, ac: 13, hpMin: 71, hpMax: 85, attackBonus: 3, dprMin: 9, dprMax: 14, saveDc: 13 },
  { index: 5, label: '2', numericCr: 2, xp: 450, profBonus: 2, ac: 13, hpMin: 86, hpMax: 100, attackBonus: 3, dprMin: 15, dprMax: 20, saveDc: 13 },
  { index: 6, label: '3', numericCr: 3, xp: 700, profBonus: 2, ac: 13, hpMin: 101, hpMax: 115, attackBonus: 4, dprMin: 21, dprMax: 26, saveDc: 13 },
  { index: 7, label: '4', numericCr: 4, xp: 1100, profBonus: 2, ac: 14, hpMin: 116, hpMax: 130, attackBonus: 5, dprMin: 27, dprMax: 32, saveDc: 14 },
  { index: 8, label: '5', numericCr: 5, xp: 1800, profBonus: 3, ac: 15, hpMin: 131, hpMax: 145, attackBonus: 6, dprMin: 33, dprMax: 38, saveDc: 15 },
  { index: 9, label: '6', numericCr: 6, xp: 2300, profBonus: 3, ac: 15, hpMin: 146, hpMax: 160, attackBonus: 6, dprMin: 39, dprMax: 44, saveDc: 15 },
  { index: 10, label: '7', numericCr: 7, xp: 2900, profBonus: 3, ac: 15, hpMin: 161, hpMax: 175, attackBonus: 6, dprMin: 45, dprMax: 50, saveDc: 15 },
  { index: 11, label: '8', numericCr: 8, xp: 3900, profBonus: 3, ac: 16, hpMin: 176, hpMax: 190, attackBonus: 7, dprMin: 51, dprMax: 56, saveDc: 16 },
  { index: 12, label: '9', numericCr: 9, xp: 5000, profBonus: 4, ac: 16, hpMin: 191, hpMax: 205, attackBonus: 7, dprMin: 57, dprMax: 62, saveDc: 16 },
  { index: 13, label: '10', numericCr: 10, xp: 5900, profBonus: 4, ac: 17, hpMin: 206, hpMax: 220, attackBonus: 7, dprMin: 63, dprMax: 68, saveDc: 16 },
  { index: 14, label: '11', numericCr: 11, xp: 7200, profBonus: 4, ac: 17, hpMin: 221, hpMax: 235, attackBonus: 8, dprMin: 69, dprMax: 74, saveDc: 17 },
  { index: 15, label: '12', numericCr: 12, xp: 8400, profBonus: 4, ac: 17, hpMin: 236, hpMax: 250, attackBonus: 8, dprMin: 75, dprMax: 80, saveDc: 17 },
  { index: 16, label: '13', numericCr: 13, xp: 10000, profBonus: 5, ac: 18, hpMin: 251, hpMax: 265, attackBonus: 8, dprMin: 81, dprMax: 86, saveDc: 18 },
  { index: 17, label: '14', numericCr: 14, xp: 11500, profBonus: 5, ac: 18, hpMin: 266, hpMax: 280, attackBonus: 8, dprMin: 87, dprMax: 92, saveDc: 18 },
  { index: 18, label: '15', numericCr: 15, xp: 13000, profBonus: 5, ac: 18, hpMin: 281, hpMax: 295, attackBonus: 8, dprMin: 93, dprMax: 98, saveDc: 18 },
  { index: 19, label: '16', numericCr: 16, xp: 15000, profBonus: 5, ac: 18, hpMin: 296, hpMax: 310, attackBonus: 9, dprMin: 99, dprMax: 104, saveDc: 18 },
  { index: 20, label: '17', numericCr: 17, xp: 18000, profBonus: 6, ac: 19, hpMin: 311, hpMax: 325, attackBonus: 10, dprMin: 105, dprMax: 110, saveDc: 19 },
  { index: 21, label: '18', numericCr: 18, xp: 20000, profBonus: 6, ac: 19, hpMin: 326, hpMax: 340, attackBonus: 10, dprMin: 111, dprMax: 116, saveDc: 19 },
  { index: 22, label: '19', numericCr: 19, xp: 22000, profBonus: 6, ac: 19, hpMin: 341, hpMax: 355, attackBonus: 10, dprMin: 117, dprMax: 122, saveDc: 19 },
  { index: 23, label: '20', numericCr: 20, xp: 25000, profBonus: 6, ac: 19, hpMin: 356, hpMax: 400, attackBonus: 10, dprMin: 123, dprMax: 140, saveDc: 19 },
  { index: 24, label: '21', numericCr: 21, xp: 33000, profBonus: 7, ac: 19, hpMin: 401, hpMax: 445, attackBonus: 11, dprMin: 141, dprMax: 158, saveDc: 20 },
  { index: 25, label: '22', numericCr: 22, xp: 41000, profBonus: 7, ac: 19, hpMin: 446, hpMax: 490, attackBonus: 11, dprMin: 159, dprMax: 176, saveDc: 20 },
  { index: 26, label: '23', numericCr: 23, xp: 50000, profBonus: 7, ac: 19, hpMin: 491, hpMax: 535, attackBonus: 11, dprMin: 177, dprMax: 194, saveDc: 20 },
  { index: 27, label: '24', numericCr: 24, xp: 62000, profBonus: 7, ac: 19, hpMin: 536, hpMax: 580, attackBonus: 12, dprMin: 195, dprMax: 212, saveDc: 21 },
  { index: 28, label: '25', numericCr: 25, xp: 75000, profBonus: 8, ac: 19, hpMin: 581, hpMax: 625, attackBonus: 12, dprMin: 213, dprMax: 230, saveDc: 21 },
  { index: 29, label: '26', numericCr: 26, xp: 90000, profBonus: 8, ac: 19, hpMin: 626, hpMax: 670, attackBonus: 12, dprMin: 231, dprMax: 248, saveDc: 21 },
  { index: 30, label: '27', numericCr: 27, xp: 105000, profBonus: 8, ac: 19, hpMin: 671, hpMax: 715, attackBonus: 13, dprMin: 249, dprMax: 266, saveDc: 22 },
  { index: 31, label: '28', numericCr: 28, xp: 120000, profBonus: 8, ac: 19, hpMin: 716, hpMax: 760, attackBonus: 13, dprMin: 267, dprMax: 284, saveDc: 22 },
  { index: 32, label: '29', numericCr: 29, xp: 135000, profBonus: 9, ac: 19, hpMin: 761, hpMax: 805, attackBonus: 13, dprMin: 285, dprMax: 302, saveDc: 22 },
  { index: 33, label: '30', numericCr: 30, xp: 155000, profBonus: 9, ac: 19, hpMin: 806, hpMax: 850, attackBonus: 14, dprMin: 303, dprMax: 320, saveDc: 23 },
];

const MAX_TABLE_INDEX = DMG_CR_TABLE.length - 1;

function clampIndex(index: number): number {
  return Math.max(0, Math.min(MAX_TABLE_INDEX, index));
}

function lookupCrByHp(effectiveHp: number): { index: number; isAboveMax: boolean } {
  const roundedHp = Math.max(1, Math.round(effectiveHp));
  for (let i = 0; i < DMG_CR_TABLE.length; i += 1) {
    if (roundedHp <= DMG_CR_TABLE[i].hpMax) return { index: i, isAboveMax: false };
  }
  return { index: MAX_TABLE_INDEX, isAboveMax: true };
}

function lookupCrByDpr(dpr: number): { index: number; isAboveMax: boolean } {
  const roundedDpr = Math.max(0, Math.round(dpr));
  for (let i = 0; i < DMG_CR_TABLE.length; i += 1) {
    if (roundedDpr <= DMG_CR_TABLE[i].dprMax) return { index: i, isAboveMax: false };
  }
  return { index: MAX_TABLE_INDEX, isAboveMax: true };
}

function resolveCrTierBand(numericCr: number): Exclude<ExpectedCrBand, 'auto'> {
  if (numericCr <= 4) return 'cr0to4';
  if (numericCr <= 10) return 'cr5to10';
  if (numericCr <= 16) return 'cr11to16';
  return 'cr17plus';
}

function getEffectiveHpMultiplier(
  modifier: DamageModifierType,
  band: Exclude<ExpectedCrBand, 'auto'>,
): number {
  if (modifier === 'none') return 1;
  if (modifier === 'vulnerabilities') return 0.5;
  if (modifier === 'resistances') {
    switch (band) {
      case 'cr0to4':
        return 2;
      case 'cr5to10':
        return 1.5;
      case 'cr11to16':
        return 1.25;
      case 'cr17plus':
        return 1;
    }
  }
  switch (band) {
    case 'cr0to4':
      return 2;
    case 'cr5to10':
      return 2;
    case 'cr11to16':
      return 1.5;
    case 'cr17plus':
      return 1.25;
  }
}

function computeTraitAcBonus(
  saveProficiencies: SaveProficiencyTier,
  hasMagicResistance: boolean,
  hasFlyingRanged: boolean,
  expectedCrForFlying: number,
): number {
  let bonus = 0;
  if (saveProficiencies === 'mid') bonus += 2;
  if (saveProficiencies === 'high') bonus += 4;
  if (hasMagicResistance) bonus += 2;
  if (hasFlyingRanged && expectedCrForFlying <= 10) bonus += 2;
  return bonus;
}

function resolveNearestCrIndex(averageCr: number): number {
  let bestIndex = 0;
  let bestDistance = Math.abs(averageCr - DMG_CR_TABLE[0].numericCr);
  for (let i = 1; i < DMG_CR_TABLE.length; i += 1) {
    const distance = Math.abs(averageCr - DMG_CR_TABLE[i].numericCr);
    if (distance <= bestDistance + 1e-9) {
      bestDistance = distance;
      bestIndex = i;
    }
  }
  return bestIndex;
}

export function calculateMonsterCr(input: {
  hp: number;
  ac: number;
  dpr: number;
  offenseMode?: 'attack' | 'saveDc';
  attackBonus?: number;
  saveDc?: number;
  damageModifier?: DamageModifierType;
  expectedCrBand?: ExpectedCrBand;
  saveProficiencies?: SaveProficiencyTier;
  hasMagicResistance?: boolean;
  hasFlyingRanged?: boolean;
}) {
  if (!Number.isFinite(input.hp) || input.hp < 1) {
    return { ok: false as const, error: 'hp must be >= 1.' };
  }
  if (!Number.isFinite(input.ac) || input.ac < 1) {
    return { ok: false as const, error: 'ac must be >= 1.' };
  }
  if (!Number.isFinite(input.dpr) || input.dpr < 0) {
    return { ok: false as const, error: 'dpr must be >= 0.' };
  }

  const offenseMode = input.offenseMode ?? 'attack';
  const damageModifier = input.damageModifier ?? 'none';
  const expectedCrBand = input.expectedCrBand ?? 'auto';
  const saveProficiencies = input.saveProficiencies ?? 'none';
  const hasMagicResistance = input.hasMagicResistance ?? false;
  const hasFlyingRanged = input.hasFlyingRanged ?? false;

  const preliminaryHpIdx = lookupCrByHp(input.hp).index;
  const preliminaryDprIdx = lookupCrByDpr(input.dpr).index;
  const preliminaryAvgCr =
    (DMG_CR_TABLE[preliminaryHpIdx].numericCr + DMG_CR_TABLE[preliminaryDprIdx].numericCr) / 2;

  const resolvedTierBand: Exclude<ExpectedCrBand, 'auto'> =
    expectedCrBand === 'auto' ? resolveCrTierBand(preliminaryAvgCr) : expectedCrBand;
  const expectedCrForFlying =
    expectedCrBand === 'auto'
      ? preliminaryAvgCr
      : expectedCrBand === 'cr0to4'
        ? 4
        : expectedCrBand === 'cr5to10'
          ? 10
          : 11;

  const effectiveHpMultiplier = getEffectiveHpMultiplier(damageModifier, resolvedTierBand);
  const effectiveHp = Math.max(1, Math.round(input.hp * effectiveHpMultiplier));
  const hpLookup = lookupCrByHp(effectiveHp);
  const baseDcrRow = DMG_CR_TABLE[hpLookup.index];

  const traitAcBonus = computeTraitAcBonus(
    saveProficiencies,
    hasMagicResistance,
    hasFlyingRanged,
    expectedCrForFlying,
  );
  const effectiveAc = input.ac + traitAcBonus;
  const acDiff = effectiveAc - baseDcrRow.ac;
  const acShift = Math.trunc(acDiff / 2) || 0;
  const defensiveRow = DMG_CR_TABLE[clampIndex(baseDcrRow.index + acShift)];

  const dprLookup = lookupCrByDpr(input.dpr);
  const baseOcrRow = DMG_CR_TABLE[dprLookup.index];
  const actualOffenseValue =
    offenseMode === 'attack' ? (input.attackBonus ?? baseOcrRow.attackBonus) : (input.saveDc ?? baseOcrRow.saveDc);
  const expectedOffenseValue = offenseMode === 'attack' ? baseOcrRow.attackBonus : baseOcrRow.saveDc;
  const offenseDiff = actualOffenseValue - expectedOffenseValue;
  const offenseShift = Math.trunc(offenseDiff / 2) || 0;
  const offensiveRow = DMG_CR_TABLE[clampIndex(baseOcrRow.index + offenseShift)];

  const rawAverageCr = (defensiveRow.numericCr + offensiveRow.numericCr) / 2;
  const finalRow = DMG_CR_TABLE[resolveNearestCrIndex(rawAverageCr)];
  const effectiveXp = finalRow.numericCr === 0 && input.dpr === 0 ? 0 : finalRow.xp;

  const diff = defensiveRow.index - offensiveRow.index;
  const archetype =
    Math.abs(diff) <= 1 ? 'balanced' : diff > 0 ? 'tank' : 'glassCannon';

  return {
    ok: true as const,
    finalCr: finalRow.label,
    numericCr: finalRow.numericCr,
    xp: effectiveXp,
    profBonus: finalRow.profBonus,
    defensiveCr: defensiveRow.label,
    offensiveCr: offensiveRow.label,
    effectiveHp,
    effectiveHpMultiplier,
    effectiveAc,
    archetype,
    isAboveMaxTable: hpLookup.isAboveMax || dprLookup.isAboveMax,
  };
}

// ---------------------------------------------------------------------------
// 3. PoE Vorici Chromatic Calculator (3.29+ & Legacy)
// ---------------------------------------------------------------------------

interface ColorVector {
  readonly red: number;
  readonly green: number;
  readonly blue: number;
  readonly white: number;
}

interface CraftingRecipeSpec {
  readonly id: string;
  readonly name: string;
  readonly category: 'drop' | 'chromatic' | 'nonwhite' | 'omen' | 'tainted' | 'vorici';
  readonly forced: { readonly red: number; readonly green: number; readonly blue: number };
  readonly cost: number | null;
  readonly nonwhite: number;
  readonly isLegacy: boolean;
  readonly showCost: boolean;
}

const ON_COLOR_FACTOR = 0.9;
const SMALL_FACTORIALS = [1, 1, 2, 6, 24, 120, 720];
const TAINTED_BASE_CHANCES: ColorVector = { red: 1 / 3, green: 1 / 3, blue: 1 / 3, white: 0 };
const ZERO_VECTOR: ColorVector = { red: 0, green: 0, blue: 0, white: 0 };

const makeVorici = (
  id: string,
  name: string,
  forced: { red: number; green: number; blue: number },
  cost: number,
): CraftingRecipeSpec => ({
  id,
  name,
  category: 'vorici',
  forced,
  cost,
  nonwhite: 0,
  isLegacy: true,
  showCost: true,
});

const CRAFTING_RECIPES: readonly CraftingRecipeSpec[] = [
  { id: 'drop-rate', name: 'Natural Drop Odds', category: 'drop', forced: { red: 0, green: 0, blue: 0 }, cost: null, nonwhite: 0, isLegacy: true, showCost: false },
  { id: 'chromatic', name: 'Chromatic Orb', category: 'chromatic', forced: { red: 0, green: 0, blue: 0 }, cost: 1, nonwhite: 1, isLegacy: false, showCost: true },
  makeVorici('vorici-1r', 'Bench 1R', { red: 1, green: 0, blue: 0 }, 4),
  makeVorici('vorici-1g', 'Bench 1G', { red: 0, green: 1, blue: 0 }, 4),
  makeVorici('vorici-1b', 'Bench 1B', { red: 0, green: 0, blue: 1 }, 4),
  makeVorici('vorici-2r', 'Bench 2R', { red: 2, green: 0, blue: 0 }, 25),
  makeVorici('vorici-2g', 'Bench 2G', { red: 0, green: 2, blue: 0 }, 25),
  makeVorici('vorici-2b', 'Bench 2B', { red: 0, green: 0, blue: 2 }, 25),
  makeVorici('vorici-1g1b', 'Bench 1G 1B', { red: 0, green: 1, blue: 1 }, 15),
  makeVorici('vorici-1r1b', 'Bench 1R 1B', { red: 1, green: 0, blue: 1 }, 15),
  makeVorici('vorici-1r1g', 'Bench 1R 1G', { red: 1, green: 1, blue: 0 }, 15),
  makeVorici('vorici-3r', 'Bench 3R', { red: 3, green: 0, blue: 0 }, 120),
  makeVorici('vorici-3g', 'Bench 3G', { red: 0, green: 3, blue: 0 }, 120),
  makeVorici('vorici-3b', 'Bench 3B', { red: 0, green: 0, blue: 3 }, 120),
  makeVorici('vorici-2r1g', 'Bench 2R 1G', { red: 2, green: 1, blue: 0 }, 100),
  makeVorici('vorici-2r1b', 'Bench 2R 1B', { red: 2, green: 0, blue: 1 }, 100),
  makeVorici('vorici-1r2g', 'Bench 1R 2G', { red: 1, green: 2, blue: 0 }, 100),
  makeVorici('vorici-2g1b', 'Bench 2G 1B', { red: 0, green: 2, blue: 1 }, 100),
  makeVorici('vorici-1r2b', 'Bench 1R 2B', { red: 1, green: 0, blue: 2 }, 100),
  makeVorici('vorici-1g2b', 'Bench 1G 2B', { red: 0, green: 1, blue: 2 }, 100),
  { id: '2-non-white', name: 'At Least 2 Non-White', category: 'nonwhite', forced: { red: 0, green: 0, blue: 0 }, cost: 5, nonwhite: 2, isLegacy: false, showCost: true },
  { id: '3-non-white', name: 'At Least 3 Non-White', category: 'nonwhite', forced: { red: 0, green: 0, blue: 0 }, cost: 20, nonwhite: 3, isLegacy: false, showCost: true },
  { id: '4-non-white', name: 'At Least 4 Non-White', category: 'nonwhite', forced: { red: 0, green: 0, blue: 0 }, cost: 75, nonwhite: 4, isLegacy: false, showCost: true },
  { id: 'trichromatism', name: 'Omen of Blanching / Trichromatism', category: 'omen', forced: { red: 1, green: 1, blue: 1 }, cost: 20, nonwhite: 0, isLegacy: false, showCost: false },
  { id: 'tainted-chromatic', name: 'Tainted Chromatic Orb', category: 'tainted', forced: { red: 0, green: 0, blue: 0 }, cost: 4, nonwhite: 1, isLegacy: false, showCost: false },
];

const factorial = (n: number): number => {
  if (SMALL_FACTORIALS[n] !== undefined) return SMALL_FACTORIALS[n];
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
};

const vectorTotal = (v: ColorVector) => v.red + v.green + v.blue + v.white;

function calculateWhiteChance(ilvl: number, quality: number): number {
  const effectiveLevel = Math.max(ilvl - 14, 1);
  const effectiveQuality = Math.min(Math.max(quality, 0), 30);
  const whiteChance = 1 - 0.00375 * effectiveLevel * (1 + effectiveQuality / 100);
  return !Number.isFinite(whiteChance) || whiteChance < 0 || whiteChance >= 1 ? 0 : whiteChance;
}

function calculateBaseColorChances(req: { str: number; dex: number; int: number }): ColorVector {
  const totalReq = req.str + req.dex + req.int;
  if (totalReq <= 0) return TAINTED_BASE_CHANCES;
  const nonZero = (req.str > 0 ? 1 : 0) + (req.dex > 0 ? 1 : 0) + (req.int > 0 ? 1 : 0);
  if (nonZero === 1) {
    const mono = (v: number) =>
      v > 0 ? ON_COLOR_FACTOR * ((10 + v) / (totalReq + 20)) : 0.05 + ON_COLOR_FACTOR * (5 / (totalReq + 20));
    return { red: mono(req.str), green: mono(req.dex), blue: mono(req.int), white: 0 };
  }
  if (nonZero === 2) {
    const hyb = (v: number) => (v > 0 ? ON_COLOR_FACTOR * (v / totalReq) : 1 - ON_COLOR_FACTOR);
    return { red: hyb(req.str), green: hyb(req.dex), blue: hyb(req.int), white: 0 };
  }
  return { red: req.str / totalReq, green: req.dex / totalReq, blue: req.int / totalReq, white: 0 };
}

function diluteColorChances(base: ColorVector, whiteChance: number): ColorVector {
  const scale = 1 - whiteChance;
  return {
    red: base.red * scale,
    green: base.green * scale,
    blue: base.blue * scale,
    white: whiteChance,
  };
}

function getTargetChance(
  diluted: ColorVector,
  base: ColorVector,
  normalCounts: ColorVector,
  nonWhiteCounts: ColorVector,
): number {
  const nwTotal = vectorTotal(nonWhiteCounts);
  const normTotal = vectorTotal(normalCounts);
  const nwCoeff =
    factorial(nwTotal) /
    (factorial(nonWhiteCounts.red) * factorial(nonWhiteCounts.green) * factorial(nonWhiteCounts.blue));
  const normCoeff =
    factorial(normTotal) /
    (factorial(normalCounts.red) *
      factorial(normalCounts.green) *
      factorial(normalCounts.blue) *
      factorial(normalCounts.white));
  const dilProb =
    Math.pow(diluted.red, normalCounts.red) *
    Math.pow(diluted.green, normalCounts.green) *
    Math.pow(diluted.blue, normalCounts.blue) *
    Math.pow(diluted.white, normalCounts.white);
  const baseProb =
    Math.pow(base.red, nonWhiteCounts.red) *
    Math.pow(base.green, nonWhiteCounts.green) *
    Math.pow(base.blue, nonWhiteCounts.blue);
  return nwCoeff * normCoeff * dilProb * baseProb;
}

function sumSocketColorCombinations(
  currentCounts: ColorVector,
  freeRemaining: number,
  freeStartColor: number,
  nonWhiteRemaining: number,
  nonWhiteStartColor: number,
  chosenNonWhite: ColorVector,
  evaluateLeaf: (normalCounts: ColorVector, nonWhiteCounts: ColorVector) => number,
): number {
  if (freeRemaining > 0) {
    let total = 0;
    if (freeStartColor <= 1) {
      total += sumSocketColorCombinations(
        { ...currentCounts, red: currentCounts.red + 1 },
        freeRemaining - 1,
        1,
        nonWhiteRemaining,
        1,
        chosenNonWhite,
        evaluateLeaf,
      );
    }
    if (freeStartColor <= 2) {
      total += sumSocketColorCombinations(
        { ...currentCounts, green: currentCounts.green + 1 },
        freeRemaining - 1,
        2,
        nonWhiteRemaining,
        1,
        chosenNonWhite,
        evaluateLeaf,
      );
    }
    if (freeStartColor <= 3) {
      total += sumSocketColorCombinations(
        { ...currentCounts, blue: currentCounts.blue + 1 },
        freeRemaining - 1,
        3,
        nonWhiteRemaining,
        1,
        chosenNonWhite,
        evaluateLeaf,
      );
    }
    total += sumSocketColorCombinations(
      { ...currentCounts, white: currentCounts.white + 1 },
      freeRemaining - 1,
      4,
      nonWhiteRemaining,
      1,
      chosenNonWhite,
      evaluateLeaf,
    );
    return total;
  }

  if (nonWhiteRemaining > 0) {
    let total = 0;
    if (nonWhiteStartColor <= 1 && currentCounts.red > 0) {
      total += sumSocketColorCombinations(
        { ...currentCounts, red: currentCounts.red - 1 },
        0,
        0,
        nonWhiteRemaining - 1,
        1,
        { ...chosenNonWhite, red: chosenNonWhite.red + 1 },
        evaluateLeaf,
      );
    }
    if (nonWhiteStartColor <= 2 && currentCounts.green > 0) {
      total += sumSocketColorCombinations(
        { ...currentCounts, green: currentCounts.green - 1 },
        0,
        0,
        nonWhiteRemaining - 1,
        2,
        { ...chosenNonWhite, green: chosenNonWhite.green + 1 },
        evaluateLeaf,
      );
    }
    if (nonWhiteStartColor <= 3 && currentCounts.blue > 0) {
      total += sumSocketColorCombinations(
        { ...currentCounts, blue: currentCounts.blue - 1 },
        0,
        0,
        nonWhiteRemaining - 1,
        3,
        { ...chosenNonWhite, blue: chosenNonWhite.blue + 1 },
        evaluateLeaf,
      );
    }
    return total;
  }

  return evaluateLeaf(currentCounts, chosenNonWhite);
}

function calculateChromaticBonus(
  diluted: ColorVector,
  base: ColorVector,
  totalSockets: number,
  nonwhite: number,
): number {
  return sumSocketColorCombinations(
    ZERO_VECTOR,
    totalSockets,
    1,
    nonwhite,
    1,
    ZERO_VECTOR,
    (normalCounts, nonWhiteCounts) => {
      const combined: ColorVector = {
        red: normalCounts.red + nonWhiteCounts.red,
        green: normalCounts.green + nonWhiteCounts.green,
        blue: normalCounts.blue + nonWhiteCounts.blue,
        white: normalCounts.white + nonWhiteCounts.white,
      };
      const prob = getTargetChance(diluted, base, normalCounts, nonWhiteCounts);
      const invMult =
        (factorial(combined.red) *
          factorial(combined.green) *
          factorial(combined.blue) *
          factorial(combined.white)) /
        factorial(vectorTotal(combined));
      return prob * prob * invMult;
    },
  );
}

function calculateSafeAttempts(p: number, confidence: number): number | null {
  if (!Number.isFinite(p) || p <= 0) return null;
  if (p >= 1) return 1;
  const raw = Math.log(1 - confidence) / Math.log(1 - p);
  return !Number.isFinite(raw) || raw <= 0 ? 1 : Math.max(1, Math.ceil(raw));
}

export function calculateVoriciOdds(input: {
  ruleset?: 'current' | 'legacy';
  totalSockets: number;
  str: number;
  dex: number;
  int: number;
  desiredR: number;
  desiredG: number;
  desiredB: number;
  ilvl?: number;
  quality?: number;
}) {
  const ruleset = input.ruleset ?? 'current';
  const totalSockets = Math.trunc(input.totalSockets);
  if (totalSockets < 1 || totalSockets > 6) {
    return { ok: false as const, error: 'totalSockets must be 1..6.' };
  }
  const desiredTotal = input.desiredR + input.desiredG + input.desiredB;
  if (desiredTotal < 1 || desiredTotal > totalSockets) {
    return { ok: false as const, error: 'Desired colors must be in [1..totalSockets].' };
  }
  if (input.str + input.dex + input.int <= 0) {
    return { ok: false as const, error: 'Sum of str + dex + int must be > 0.' };
  }

  const baseChances = calculateBaseColorChances({ str: input.str, dex: input.dex, int: input.int });
  const whiteChance =
    ruleset === 'current'
      ? calculateWhiteChance(input.ilvl ?? 84, input.quality ?? 20)
      : 0;
  const dilutedChances = diluteColorChances(baseChances, whiteChance);
  const isLegacyMode = ruleset === 'legacy';

  const evaluated = CRAFTING_RECIPES.filter(
    (r) => r.isLegacy === isLegacyMode || r.id === 'chromatic' || r.id === 'drop-rate',
  )
    .map((recipe) => {
      const isTrichromatism = recipe.id === 'trichromatism';
      const fits =
        recipe.nonwhite <= totalSockets &&
        recipe.forced.red <= input.desiredR &&
        recipe.forced.green <= input.desiredG &&
        recipe.forced.blue <= input.desiredB;
      if (!fits && !(isTrichromatism && totalSockets >= 3)) return null;

      const remainingDesired: ColorVector = {
        red: Math.max(0, input.desiredR - recipe.forced.red),
        green: Math.max(0, input.desiredG - recipe.forced.green),
        blue: Math.max(0, input.desiredB - recipe.forced.blue),
        white: 0,
      };
      let freeSlots = totalSockets - desiredTotal;
      if (isTrichromatism) {
        if (input.desiredR === 0) freeSlots--;
        if (input.desiredG === 0) freeSlots--;
        if (input.desiredB === 0) freeSlots--;
        if (freeSlots < 0) return null;
      }

      let effectiveNonWhite = recipe.nonwhite;
      if ((recipe.id === 'chromatic' || recipe.id === 'tainted-chromatic') && desiredTotal > 1) {
        effectiveNonWhite = 0;
      }
      const isTainted = recipe.id === 'tainted-chromatic';
      const activeBase = isTainted ? TAINTED_BASE_CHANCES : baseChances;
      const activeDiluted = isTainted
        ? diluteColorChances(TAINTED_BASE_CHANCES, dilutedChances.white)
        : dilutedChances;

      let successChance = Math.min(
        1,
        Math.max(
          0,
          sumSocketColorCombinations(
            remainingDesired,
            freeSlots,
            1,
            effectiveNonWhite,
            1,
            ZERO_VECTOR,
            (normalCounts, nonWhiteCounts) =>
              getTargetChance(activeDiluted, activeBase, normalCounts, nonWhiteCounts),
          ),
        ),
      );

      if (recipe.id === 'chromatic' && successChance > 0 && successChance < 1) {
        const w0 = calculateChromaticBonus(dilutedChances, baseChances, totalSockets, 0);
        const w1 = calculateChromaticBonus(dilutedChances, baseChances, totalSockets, 1);
        const rejectionRate =
          w0 + (1 - w0) * (Math.pow(dilutedChances.white, totalSockets) * w1);
        const denom = 1 - Math.min(rejectionRate, 1 - successChance);
        if (denom > 0) {
          successChance = Math.min(1, Math.max(0, 1 - Math.pow(1 - successChance, 1 / denom)));
        }
      }

      const avgAttempts = successChance > 0 ? 1 / successChance : null;
      const avgCost =
        successChance > 0 && recipe.showCost && recipe.cost !== null
          ? recipe.cost / successChance
          : null;
      const safeAttempts90 = calculateSafeAttempts(successChance, 0.9);
      const safeAttempts99 = calculateSafeAttempts(successChance, 0.99);

      return {
        id: recipe.id,
        name: recipe.name,
        costPerTry: recipe.showCost ? recipe.cost : null,
        successChancePct: Number((successChance * 100).toFixed(4)),
        avgAttempts: avgAttempts !== null ? Number(avgAttempts.toFixed(1)) : null,
        avgCost: avgCost !== null ? Number(avgCost.toFixed(1)) : null,
        safeAttempts90,
        safeAttempts99,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  evaluated.sort((a, b) => (a.avgCost ?? Number.POSITIVE_INFINITY) - (b.avgCost ?? Number.POSITIVE_INFINITY));
  const best = evaluated.find((r) => r.avgCost !== null) ?? null;

  return {
    ok: true as const,
    ruleset,
    whiteChancePct: Number((whiteChance * 100).toFixed(2)),
    perSocketBaseChances: {
      redPct: Number((baseChances.red * 100).toFixed(2)),
      greenPct: Number((baseChances.green * 100).toFixed(2)),
      bluePct: Number((baseChances.blue * 100).toFixed(2)),
    },
    bestRecipe: best,
    recipes: evaluated,
  };
}

// ---------------------------------------------------------------------------
// 4. WoW Classic Auction House Cut Calculator
// ---------------------------------------------------------------------------

export function toCopper(gold = 0, silver = 0, copper = 0): number {
  const g = Number.isFinite(gold) ? Math.max(0, Math.floor(gold)) : 0;
  const s = Number.isFinite(silver) ? Math.max(0, Math.floor(silver)) : 0;
  const c = Number.isFinite(copper) ? Math.max(0, Math.floor(copper)) : 0;
  return g * 10000 + s * 100 + c;
}

export function fromCopper(totalCopper: number) {
  const rounded = Number.isFinite(totalCopper) ? Math.round(totalCopper) : 0;
  const isNegative = rounded < 0;
  const abs = Math.abs(rounded);
  const gold = Math.floor(abs / 10000);
  const silver = Math.floor((abs % 10000) / 100);
  const copper = abs % 100;
  return {
    gold: gold === 0 ? 0 : isNegative ? -gold : gold,
    silver: silver === 0 ? 0 : isNegative ? -silver : silver,
    copper: copper === 0 ? 0 : isNegative ? -copper : copper,
  };
}

export function calculateBreakevenPriceCopper(requiredTotalCost: number, cutPct: number): number {
  const target = Math.max(0, Math.floor(requiredTotalCost));
  if (target === 0) return 0;
  const keepPct = 100 - cutPct;
  const q = Math.floor(target / keepPct);
  const r = target % keepPct;
  return 100 * q + Math.floor((100 * r - cutPct) / keepPct);
}

export function calculateWowClassicAh(input: {
  ahType?: 'faction' | 'neutral';
  durationHours?: 12 | 24 | 48;
  sellCopper: number;
  purchaseCostCopper?: number;
  vendorPriceCopper?: number;
  failedRelists?: number;
}) {
  const ahType = input.ahType ?? 'faction';
  const durationHours = input.durationHours ?? 24;
  const sellCopper = Math.max(0, Math.floor(input.sellCopper));
  const costCopper = Math.max(0, Math.floor(input.purchaseCostCopper ?? 0));
  const vendorCopper = Math.max(0, Math.floor(input.vendorPriceCopper ?? 0));
  const failedRelists = Math.max(0, Math.floor(input.failedRelists ?? 0));

  const cutPct = ahType === 'neutral' ? 15 : 5;
  const baseDepositPct = durationHours === 12 ? 15 : durationHours === 48 ? 60 : 30;
  const depositPct = ahType === 'neutral' ? baseDepositPct * 5 : baseDepositPct;

  const depositFeeCopper = Math.floor((vendorCopper * depositPct) / 100);
  const ahCutFeeCopper = Math.floor((sellCopper * cutPct) / 100);
  const netPayoutCopper = sellCopper > 0 ? sellCopper - ahCutFeeCopper + depositFeeCopper : 0;
  const totalLostDepositCopper = failedRelists * depositFeeCopper;
  const netProfitCopper =
    sellCopper > 0
      ? sellCopper - ahCutFeeCopper - costCopper - totalLostDepositCopper
      : -costCopper - totalLostDepositCopper;
  const requiredTotalCost = costCopper + totalLostDepositCopper;
  const breakevenPriceCopper = calculateBreakevenPriceCopper(requiredTotalCost, cutPct);
  const roiPct =
    requiredTotalCost > 0
      ? Number(((netProfitCopper / requiredTotalCost) * 100).toFixed(2))
      : 0;

  return {
    ahType,
    durationHours,
    cutPct,
    depositPct,
    depositFeeCopper,
    ahCutFeeCopper,
    netPayoutCopper,
    netProfitCopper,
    netProfitCoins: fromCopper(netProfitCopper),
    breakevenPriceCopper,
    breakevenCoins: fromCopper(breakevenPriceCopper),
    roiPct,
    isProfitable: netProfitCopper > 0,
  };
}
