/**
 * Deterministic construction & imperial measurement engines ported 1:1 from Lifevor web tools:
 * - convert-tenths-to-inches
 * - convert-inches-to-decimal
 */

export type PrecisionDenominator = 8 | 16 | 32 | 64;
export type InchesPrecisionBase = 16 | 32 | 64;

const INCHES_PER_FOOT = 12;
const TENTHS_PER_FOOT = 10;

function normalizeZero(val: number): number {
  return val === 0 ? 0 : val;
}

export function roundDecimals(val: number, decimals = 4): number {
  if (!Number.isFinite(val)) return 0;
  const safeDecimals = Number.isInteger(decimals) && decimals >= 0 && decimals <= 12 ? decimals : 4;
  const factor = 10 ** safeDecimals;
  const rounded = Math.round((val + Number.EPSILON * Math.sign(val)) * factor) / factor;
  return normalizeZero(rounded);
}

export function gcd(a: number, b: number): number {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 1;
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function convertTenthsToInches(
  decimalFeet: number,
  precision: PrecisionDenominator = 16,
) {
  const safeFeet = Number.isFinite(decimalFeet) ? decimalFeet : 0;
  const absFt = Math.abs(safeFeet);

  const exactTotalInches = roundDecimals(absFt * INCHES_PER_FOOT, 10);
  const totalDecimalInches = roundDecimals(exactTotalInches, 4);
  const wholeTotalInches = Math.floor(exactTotalInches);
  const fractionRemainder = exactTotalInches - wholeTotalInches;

  const rawNumerator = Math.round(fractionRemainder * precision);
  let carryInches = 0;
  let fractionNumerator = 0;
  let fractionDenominator: number = precision;

  if (rawNumerator >= precision) {
    carryInches = 1;
  } else if (rawNumerator > 0) {
    const divisor = gcd(rawNumerator, precision);
    fractionNumerator = rawNumerator / divisor;
    fractionDenominator = precision / divisor;
  }

  const totalNominalInches = wholeTotalInches + carryInches;
  const feet = Math.floor(totalNominalInches / INCHES_PER_FOOT);
  const inches = totalNominalInches % INCHES_PER_FOOT;
  const hasFraction = fractionNumerator > 0;
  const formattedFraction = hasFraction ? `${fractionNumerator}/${fractionDenominator}` : '';

  const isEffectiveZero = totalDecimalInches === 0 && totalNominalInches === 0 && !hasFraction;
  const isNegative = safeFeet < 0 && !isEffectiveZero;
  const prefix = isNegative ? '-' : '';

  const standardInchesPart = hasFraction
    ? inches > 0
      ? `${inches}-${formattedFraction}"`
      : `${formattedFraction}"`
    : `${inches}"`;
  const formattedStandard = `${prefix}${feet}' ${standardInchesPart}`;

  let displayInches = inches;
  if (absFt <= 1.0 && totalNominalInches === INCHES_PER_FOOT && absFt > 0) {
    displayInches = INCHES_PER_FOOT;
  }
  const formattedInchesOnly = hasFraction
    ? displayInches > 0
      ? `${prefix}${displayInches} ${formattedFraction}"`
      : `${prefix}${formattedFraction}"`
    : `${prefix}${displayInches}"`;

  const approxFractionValue = hasFraction ? fractionNumerator / fractionDenominator : 0;
  const nominalInchesValue = totalNominalInches + approxFractionValue;
  const exactDiff = exactTotalInches - nominalInchesValue;
  const rawDiff = roundDecimals(exactDiff, 4);

  let deviationType: 'exact' | 'heavy' | 'light' = 'exact';
  if (exactDiff > 0.0002) deviationType = 'heavy';
  else if (exactDiff < -0.0002) deviationType = 'light';

  return {
    decimalFeet: isEffectiveZero ? 0 : roundDecimals(safeFeet, 4),
    totalDecimalInches: isNegative ? -totalDecimalInches : totalDecimalInches,
    feet,
    inches,
    fractionNumerator,
    fractionDenominator,
    formattedStandard,
    formattedInchesOnly,
    deviationInches: deviationType === 'exact' ? 0 : Math.abs(rawDiff),
    deviationType,
  };
}

export function convertInchesToTenths(inputInches: number) {
  const safeInches = Number.isFinite(inputInches) ? inputInches : 0;
  const decimalFeet = roundDecimals(safeInches / INCHES_PER_FOOT, 4);
  const tenthsOfFoot = roundDecimals((safeInches / INCHES_PER_FOOT) * TENTHS_PER_FOOT, 3);
  return {
    totalInches: roundDecimals(safeInches, 4),
    decimalFeet,
    tenthsOfFoot,
    formattedFeet: `${decimalFeet} ft`,
    formattedTenths: `${tenthsOfFoot} tenths`,
  };
}

export function convertFractionToDecimalInches(
  whole: number,
  numerator: number,
  denominator: number,
) {
  if (
    !Number.isFinite(denominator) ||
    denominator <= 0 ||
    !Number.isFinite(numerator) ||
    numerator < 0 ||
    !Number.isFinite(whole) ||
    whole < 0
  ) {
    return { isValid: false as const, error: 'Whole >= 0, numerator >= 0, and denominator > 0 required.' };
  }
  const decimal = whole + numerator / denominator;
  const mm = decimal * 25.4;
  const decimalFeet = decimal / 12;
  return {
    isValid: true as const,
    decimal: Math.round(decimal * 100000) / 100000,
    mm: Math.round(mm * 10000) / 10000,
    decimalFeet: Math.round(decimalFeet * 100000) / 100000,
  };
}

export function convertDecimalInchesToNearestFraction(
  decimal: number,
  precisionBase: InchesPrecisionBase = 16,
) {
  if (!Number.isFinite(decimal) || decimal < 0) {
    return { isValid: false as const, error: 'Decimal inches must be non-negative.' };
  }

  let whole = Math.floor(decimal);
  const remainder = decimal - whole;
  let rawNumerator = Math.round(remainder * precisionBase);

  if (rawNumerator === precisionBase) {
    whole += 1;
    rawNumerator = 0;
  }

  let numerator = 0;
  let denominator = 1;
  if (rawNumerator > 0) {
    const common = gcd(rawNumerator, precisionBase);
    numerator = rawNumerator / common;
    denominator = precisionBase / common;
  }

  const exactDecimal = whole + numerator / denominator;
  const toleranceError = decimal - exactDecimal;
  const fractionString =
    whole > 0 && numerator > 0
      ? `${whole} ${numerator}/${denominator}"`
      : whole > 0
        ? `${whole}"`
        : numerator > 0
          ? `${numerator}/${denominator}"`
          : '0"';

  return {
    isValid: true as const,
    whole,
    numerator,
    denominator,
    fractionString,
    exactDecimal: Math.round(exactDecimal * 100000) / 100000,
    toleranceError: Math.round(toleranceError * 100000) / 100000,
    isExact: Math.abs(toleranceError) < 0.00001,
    mm: Math.round(decimal * 25.4 * 1000) / 1000,
  };
}
