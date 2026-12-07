/**
 * Deterministic electrical power-current conversion engines ported 1:1 from Lifevor web tools:
 * - mw-to-amps-converter
 * - amp-to-mw-converter
 */

export type CircuitType = 'dc' | 'single' | 'three_ll' | 'three_ln';
export type PowerUnit = 'MW' | 'kW' | 'GW';
export type CurrentUnit = 'A' | 'kA' | 'mA';
export type VoltageUnit = 'V' | 'kV';

const SQRT_3 = Math.sqrt(3);
const CONTINUOUS_LOAD_FACTOR = 1.25;

function toVolts(value: number, unit: VoltageUnit): number {
  return unit === 'kV' ? value * 1000 : value;
}

function toMegawatts(value: number, unit: PowerUnit): number {
  if (unit === 'GW') return value * 1000;
  if (unit === 'kW') return value / 1000;
  return value;
}

function toAmps(value: number, unit: CurrentUnit): number {
  if (unit === 'kA') return value * 1000;
  if (unit === 'mA') return value / 1000;
  return value;
}

function resolveCircuitMultiplier(circuitType: CircuitType, pf: number): number {
  switch (circuitType) {
    case 'dc':
      return 1;
    case 'single':
      return pf;
    case 'three_ll':
      return SQRT_3 * pf;
    case 'three_ln':
      return 3 * pf;
  }
}

export function calculateMwToAmps(params: {
  circuitType: CircuitType;
  powerValue: number;
  powerUnit?: PowerUnit;
  voltageValue: number;
  voltageUnit?: VoltageUnit;
  powerFactor?: number;
}) {
  const powerUnit = params.powerUnit ?? 'MW';
  const voltageUnit = params.voltageUnit ?? 'V';
  const pf = params.circuitType === 'dc' ? 1.0 : (params.powerFactor ?? 0.85);

  if (!Number.isFinite(params.voltageValue) || params.voltageValue <= 0) {
    return { ok: false as const, error: 'Voltage must be a positive finite number.' };
  }
  if (params.circuitType !== 'dc' && (!Number.isFinite(pf) || pf <= 0 || pf > 1)) {
    return { ok: false as const, error: 'Power factor must be in (0, 1].' };
  }
  if (!Number.isFinite(params.powerValue) || params.powerValue < 0) {
    return { ok: false as const, error: 'Power must be non-negative.' };
  }

  const volts = toVolts(params.voltageValue, voltageUnit);
  const mw = toMegawatts(params.powerValue, powerUnit);
  const watts = mw * 1e6;
  const kw = mw * 1000;
  const multiplier = resolveCircuitMultiplier(params.circuitType, pf);
  const amps = watts / (volts * multiplier);
  const mva = params.circuitType === 'dc' ? mw : mw / pf;
  const mvar = params.circuitType === 'dc' ? 0 : mva * Math.sqrt(Math.max(0, 1 - pf * pf));

  return {
    ok: true as const,
    circuitType: params.circuitType,
    volts,
    powerFactor: pf,
    amps: Number(amps.toFixed(4)),
    ka: Number((amps / 1000).toFixed(6)),
    continuousLoadAmps: Number((amps * CONTINUOUS_LOAD_FACTOR).toFixed(4)),
    mw,
    kw,
    watts,
    mva: Number(mva.toFixed(6)),
    mvar: Number(mvar.toFixed(6)),
  };
}

export function calculateAmpToMw(params: {
  circuitType: CircuitType;
  currentValue: number;
  currentUnit?: CurrentUnit;
  voltageValue: number;
  voltageUnit?: VoltageUnit;
  powerFactor?: number;
}) {
  const currentUnit = params.currentUnit ?? 'A';
  const voltageUnit = params.voltageUnit ?? 'V';
  const pf = params.circuitType === 'dc' ? 1.0 : (params.powerFactor ?? 0.85);

  if (!Number.isFinite(params.voltageValue) || params.voltageValue <= 0) {
    return { ok: false as const, error: 'Voltage must be a positive finite number.' };
  }
  if (params.circuitType !== 'dc' && (!Number.isFinite(pf) || pf <= 0 || pf > 1)) {
    return { ok: false as const, error: 'Power factor must be in (0, 1].' };
  }
  if (!Number.isFinite(params.currentValue) || params.currentValue < 0) {
    return { ok: false as const, error: 'Current must be non-negative.' };
  }

  const volts = toVolts(params.voltageValue, voltageUnit);
  const amps = toAmps(params.currentValue, currentUnit);
  const multiplier = resolveCircuitMultiplier(params.circuitType, pf);
  const watts = volts * amps * multiplier;
  const mw = watts / 1e6;
  const kw = watts / 1e3;
  const mva = params.circuitType === 'dc' ? mw : mw / pf;
  const mvar = params.circuitType === 'dc' ? 0 : mva * Math.sqrt(Math.max(0, 1 - pf * pf));

  return {
    ok: true as const,
    circuitType: params.circuitType,
    volts,
    amps,
    powerFactor: pf,
    mw: Number(mw.toFixed(6)),
    kw: Number(kw.toFixed(4)),
    watts: Number(watts.toFixed(2)),
    mva: Number(mva.toFixed(6)),
    mvar: Number(mvar.toFixed(6)),
  };
}
