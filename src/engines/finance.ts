/**
 * Deterministic financial & percentage engines ported 1:1 from Lifevor web tools:
 * - calculate-percentage-decrease
 * - cagr-calculator-excel
 * - barista-fire-calculator
 * - coast-fire-calculator
 */

export type PercentageDecreaseMode = 'findDecrease' | 'findFinal' | 'findOriginal';

export function sanitizePrecision(precision: number | undefined): number {
  if (precision === undefined || !Number.isFinite(precision)) return 2;
  const intPrecision = Math.trunc(precision);
  if (intPrecision < 0) return 2;
  return Math.min(10, intPrecision);
}

export function roundToPrecision(num: number, precision = 2): number {
  if (!Number.isFinite(num)) return 0;
  const safePrecision = sanitizePrecision(precision);
  const factor = Math.pow(10, safePrecision);
  const sign = num < 0 ? -1 : 1;
  const rounded = (sign * Math.round((Math.abs(num) + Number.EPSILON) * factor)) / factor;
  return rounded === 0 ? 0 : rounded;
}

export function calculatePercentageDecrease(params: {
  mode: PercentageDecreaseMode;
  originalValue?: number;
  finalValue?: number;
  decreasePercentage?: number;
  precision?: number;
}) {
  const precision = sanitizePrecision(params.precision);

  if (params.mode === 'findDecrease') {
    const v1 = params.originalValue;
    const v2 = params.finalValue;
    if (v1 === undefined || v2 === undefined || !Number.isFinite(v1) || !Number.isFinite(v2)) {
      return { ok: false as const, error: 'originalValue and finalValue are required for findDecrease.' };
    }
    if (v1 === 0) {
      return { ok: false as const, error: 'originalValue cannot be zero (division by zero).' };
    }
    const diff = v1 - v2;
    const rawPercent = (diff / Math.abs(v1)) * 100;
    return {
      ok: true as const,
      mode: params.mode,
      originalValue: v1,
      finalValue: v2,
      decreasePercentage: roundToPrecision(rawPercent, precision),
      absoluteDifference: roundToPrecision(diff, precision),
      isIncreaseWarning: v2 > v1,
    };
  }

  if (params.mode === 'findFinal') {
    const v1 = params.originalValue;
    const p = params.decreasePercentage;
    if (v1 === undefined || p === undefined || !Number.isFinite(v1) || !Number.isFinite(p)) {
      return { ok: false as const, error: 'originalValue and decreasePercentage are required for findFinal.' };
    }
    const finalVal = v1 * (1 - p / 100);
    const diff = v1 - finalVal;
    return {
      ok: true as const,
      mode: params.mode,
      originalValue: v1,
      finalValue: roundToPrecision(finalVal, precision),
      decreasePercentage: p,
      absoluteDifference: roundToPrecision(diff, precision),
      isIncreaseWarning: false,
    };
  }

  const v2 = params.finalValue;
  const p = params.decreasePercentage;
  if (v2 === undefined || p === undefined || !Number.isFinite(v2) || !Number.isFinite(p)) {
    return { ok: false as const, error: 'finalValue and decreasePercentage are required for findOriginal.' };
  }
  if (p >= 100) {
    return { ok: false as const, error: 'decreasePercentage must be < 100% when solving for originalValue.' };
  }
  const origVal = v2 / (1 - p / 100);
  const diff = origVal - v2;
  return {
    ok: true as const,
    mode: params.mode,
    originalValue: roundToPrecision(origVal, precision),
    finalValue: v2,
    decreasePercentage: p,
    absoluteDifference: roundToPrecision(diff, precision),
    isIncreaseWarning: false,
  };
}

export function calculateCagr(params: {
  beginningValue: number;
  endingValue: number;
  years: number;
}) {
  const { beginningValue: bv, endingValue: ev, years } = params;
  if (!Number.isFinite(bv) || bv <= 0) {
    return { ok: false as const, error: 'beginningValue must be > 0.' };
  }
  if (!Number.isFinite(ev) || ev < 0) {
    return { ok: false as const, error: 'endingValue must be >= 0.' };
  }
  if (!Number.isFinite(years) || years <= 0) {
    return { ok: false as const, error: 'years must be > 0.' };
  }

  const cagrRatio = Math.pow(ev / bv, 1 / years) - 1;
  const cagrPercent = cagrRatio * 100;
  const totalReturnPercent = ((ev - bv) / bv) * 100;
  const netProfit = ev - bv;
  const multiplier = ev / bv;

  const schedule: { year: number; value: number; annualGain: number }[] = [];
  let prevVal = bv;
  const numSteps = Math.min(Math.ceil(years), 100);
  for (let i = 0; i <= numSteps; i++) {
    const yearFraction = i > years ? years : i;
    const currentVal = bv * Math.pow(1 + cagrRatio, yearFraction);
    const annualGain = i === 0 ? 0 : currentVal - prevVal;
    schedule.push({
      year: i,
      value: Math.round(currentVal * 100) / 100,
      annualGain: Math.round(annualGain * 100) / 100,
    });
    prevVal = currentVal;
  }

  return {
    ok: true as const,
    cagrRatio: Number(cagrRatio.toFixed(6)),
    cagrPercent: Number(cagrPercent.toFixed(4)),
    totalReturnPercent: Number(totalReturnPercent.toFixed(4)),
    netProfit: Number(netProfit.toFixed(2)),
    multiplier: Number(multiplier.toFixed(4)),
    excelFormulas: {
      rri: `=RRI(${years}, ${bv}, ${ev})`,
      algebraic: `=(${ev}/${bv})^(1/${years})-1`,
      power: `=POWER(${ev}/${bv}, 1/${years})-1`,
    },
    schedule,
  };
}

export function calculateBaristaFire(input: {
  currentAge: number;
  currentPortfolio: number;
  monthlySavings: number;
  annualSpending: number;
  partTimeIncome: number;
  annualReturnPct: number;
  swrPct: number;
}) {
  const age = Math.max(18, Math.min(80, input.currentAge));
  const startPortfolio = Math.max(0, input.currentPortfolio);
  const monthlySavings = Math.max(0, input.monthlySavings);
  const spending = Math.max(1000, input.annualSpending);
  const partTime = Math.max(0, input.partTimeIncome);
  const swr = Math.max(0.5, Math.min(12, input.swrPct)) / 100;
  const rAnnual = Math.max(0, Math.min(20, input.annualReturnPct)) / 100;
  const rMonthly = Math.pow(1 + rAnnual, 1 / 12) - 1;

  const fullFireNumber = spending / swr;
  const annualGap = Math.max(0, spending - partTime);
  const baristaFireNumber = annualGap / swr;
  const monthlyGapWithdrawal = annualGap / 12;

  const maxYears = 50;
  const series: { age: number; portfolio: number }[] = [{ age, portfolio: startPortfolio }];

  let p = startPortfolio;
  let monthsToBarista: number | null = p >= baristaFireNumber ? 0 : null;
  let monthsToFull: number | null = p >= fullFireNumber ? 0 : null;

  for (let m = 1; m <= maxYears * 12; m++) {
    p = p * (1 + rMonthly) + monthlySavings;
    if (monthsToBarista === null && p >= baristaFireNumber) {
      monthsToBarista = m;
    }
    if (monthsToFull === null && p >= fullFireNumber) {
      monthsToFull = m;
    }
    if (m % 12 === 0) {
      series.push({ age: age + m / 12, portfolio: Math.round(p * 100) / 100 });
    }
    if (monthsToFull !== null && m >= Math.max(10 * 12, monthsToFull + 36) && m % 12 === 0) {
      break;
    }
  }

  const yearsToBarista = monthsToBarista !== null ? monthsToBarista / 12 : null;
  const yearsToFull = monthsToFull !== null ? monthsToFull / 12 : null;
  const yearsSaved =
    yearsToBarista !== null && yearsToFull !== null
      ? Math.max(0, yearsToFull - yearsToBarista)
      : null;

  return {
    fullFireNumber: Math.round(fullFireNumber * 100) / 100,
    baristaFireNumber: Math.round(baristaFireNumber * 100) / 100,
    annualGap: Math.round(annualGap * 100) / 100,
    monthlyGapWithdrawal: Math.round(monthlyGapWithdrawal * 100) / 100,
    yearsToBarista: yearsToBarista !== null ? Number(yearsToBarista.toFixed(2)) : null,
    ageAtBarista: yearsToBarista !== null ? Number((age + yearsToBarista).toFixed(2)) : null,
    yearsToFull: yearsToFull !== null ? Number(yearsToFull.toFixed(2)) : null,
    ageAtFull: yearsToFull !== null ? Number((age + yearsToFull).toFixed(2)) : null,
    yearsSaved: yearsSaved !== null ? Number(yearsSaved.toFixed(2)) : null,
    series,
  };
}

export function calculateCoastFire(input: {
  currentAge: number;
  retirementAge: number;
  currentPortfolio: number;
  annualSpend: number;
  returnRate?: number;
  withdrawalRate?: number;
}) {
  const currentAge = Number.isFinite(input.currentAge) ? input.currentAge : 30;
  const retirementAge = Number.isFinite(input.retirementAge) ? input.retirementAge : 65;
  const currentPortfolio = Math.max(0, input.currentPortfolio || 0);
  const annualSpend = Math.max(0, input.annualSpend || 0);
  const returnRate = input.returnRate ?? 7;
  const withdrawalRate = input.withdrawalRate ?? 4;

  const swr = withdrawalRate / 100;
  const fireTarget = swr <= 0 ? 0 : annualSpend / swr;

  const yearsToGrow = Math.max(0, retirementAge - currentAge);
  const growthBase = Math.max(0.0001, 1 + returnRate / 100);
  const coastNumber = yearsToGrow > 0 ? fireTarget / Math.pow(growthBase, yearsToGrow) : fireTarget;

  const isCoastFire = currentPortfolio >= coastNumber;
  const gap = Math.max(0, coastNumber - currentPortfolio);

  const schedule: { age: number; balance: number; milestone: number; onTrack: boolean }[] = [];
  if (currentAge < retirementAge) {
    for (let age = currentAge; age <= retirementAge; age++) {
      const yearsFromNow = age - currentAge;
      const yearsLeft = retirementAge - age;
      const balance = currentPortfolio * Math.pow(growthBase, yearsFromNow);
      const milestone = fireTarget / Math.pow(growthBase, yearsLeft);
      schedule.push({
        age,
        balance: Math.round(balance * 100) / 100,
        milestone: Math.round(milestone * 100) / 100,
        onTrack: balance >= milestone,
      });
    }
  }

  return {
    fireTarget: Math.round(fireTarget * 100) / 100,
    coastNumber: Math.round(coastNumber * 100) / 100,
    isCoastFire,
    gap: Math.round(gap * 100) / 100,
    schedule,
  };
}
