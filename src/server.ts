import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ZodRawShape } from 'zod';
import { z } from 'zod';
import {
  convertRgbToCmyk,
  matchCmykToPantone,
  matchHexToPantone,
  parseHexOrRgbInput,
} from './engines/color.js';
import { calculateAmpToMw, calculateMwToAmps } from './engines/electrical.js';
import {
  calculateBaristaFire,
  calculateCagr,
  calculateCoastFire,
  calculatePercentageDecrease,
} from './engines/finance.js';
import {
  calculateBenchPress1RM,
  calculateMonsterCr,
  calculateVoriciOdds,
  calculateWowClassicAh,
} from './engines/fitnessAndGaming.js';
import {
  convertDecimalInchesToNearestFraction,
  convertFractionToDecimalInches,
  convertInchesToTenths,
  convertTenthsToInches,
} from './engines/measurement.js';

export const SERVER_NAME = 'lifevor-mcp';
export const SERVER_VERSION = '0.1.0';
const BASE_WEB_URL = 'https://lifevor.com/en/tools';

export interface LifevorToolEntry {
  readonly mcpName: string;
  readonly slug: string;
  readonly webUrl: string;
}

export const LIFEVOR_MCP_TOOL_CATALOG: readonly LifevorToolEntry[] = [
  { mcpName: 'rgb_to_cmyk', slug: 'rgb-to-cmyk-converter', webUrl: `${BASE_WEB_URL}/rgb-to-cmyk-converter/` },
  { mcpName: 'cmyk_to_pantone', slug: 'cmyk-to-pantone-converter', webUrl: `${BASE_WEB_URL}/cmyk-to-pantone-converter/` },
  { mcpName: 'hex_to_pantone', slug: 'hex-to-pantone-converter', webUrl: `${BASE_WEB_URL}/hex-to-pantone-converter/` },
  { mcpName: 'mw_to_amps', slug: 'mw-to-amps-converter', webUrl: `${BASE_WEB_URL}/mw-to-amps-converter/` },
  { mcpName: 'amp_to_mw', slug: 'amp-to-mw-converter', webUrl: `${BASE_WEB_URL}/amp-to-mw-converter/` },
  { mcpName: 'tenths_to_inches', slug: 'convert-tenths-to-inches', webUrl: `${BASE_WEB_URL}/convert-tenths-to-inches/` },
  { mcpName: 'inches_to_decimal', slug: 'convert-inches-to-decimal', webUrl: `${BASE_WEB_URL}/convert-inches-to-decimal/` },
  { mcpName: 'percentage_decrease', slug: 'calculate-percentage-decrease', webUrl: `${BASE_WEB_URL}/calculate-percentage-decrease/` },
  { mcpName: 'cagr_calculator', slug: 'cagr-calculator-excel', webUrl: `${BASE_WEB_URL}/cagr-calculator-excel/` },
  { mcpName: 'barista_fire', slug: 'barista-fire-calculator', webUrl: `${BASE_WEB_URL}/barista-fire-calculator/` },
  { mcpName: 'coast_fire', slug: 'coast-fire-calculator', webUrl: `${BASE_WEB_URL}/coast-fire-calculator/` },
  { mcpName: 'bench_press_1rm', slug: 'bench-press-calculator', webUrl: `${BASE_WEB_URL}/bench-press-calculator/` },
  { mcpName: 'dnd5e_cr_calculator', slug: 'cr-calculator', webUrl: `${BASE_WEB_URL}/cr-calculator/` },
  { mcpName: 'poe_vorici_chromatic', slug: 'vorici-calculator', webUrl: `${BASE_WEB_URL}/vorici-calculator/` },
  { mcpName: 'wow_classic_ah_cut', slug: 'wow-classic-auction-house-cut-calculator', webUrl: `${BASE_WEB_URL}/wow-classic-auction-house-cut-calculator/` },
];

function toolResponse(slug: string, payload: Record<string, unknown>, isError = false) {
  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(
          {
            ...payload,
            webUrl: `${BASE_WEB_URL}/${slug}/`,
          },
          null,
          2,
        ),
      },
    ],
    ...(isError ? { isError: true } : {}),
  };
}

function registerCalculatorTool<TShape extends ZodRawShape>(
  server: McpServer,
  name: string,
  slug: string,
  description: string,
  inputSchema: TShape,
  compute: (args: z.infer<z.ZodObject<TShape>>) => Record<string, unknown>,
) {
  const schema = z.object(inputSchema);
  server.registerTool(
    name,
    {
      description,
      inputSchema: schema,
    },
    async (args) => {
      const result = compute(args as z.infer<z.ZodObject<TShape>>);
      const isError = result.ok === false || result.isValid === false;
      return toolResponse(slug, result, isError);
    },
  );
}

/**
 * Creates a configured Lifevor MCP server exposing all 15 deterministic calculation tools.
 */
export function createLifevorMcpServer(): McpServer {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  // 1. rgb_to_cmyk
  registerCalculatorTool(
    server,
    'rgb_to_cmyk',
    'rgb-to-cmyk-converter',
    'Convert sRGB or HEX color to print CMYK percentages, Total Ink Coverage (TAC) safety check for coated/uncoated stock, WCAG luminance contrast preference, and print gamut warning.',
    {
      color: z.string().optional().describe('HEX (#E31837) or RGB string. Optional if r, g, b are provided.'),
      r: z.number().min(0).max(255).optional().describe('Red channel (0-255)'),
      g: z.number().min(0).max(255).optional().describe('Green channel (0-255)'),
      b: z.number().min(0).max(255).optional().describe('Blue channel (0-255)'),
      stock: z.enum(['coated', 'uncoated']).default('coated').describe('Paper stock TAC limit preset (300% coated, 280% uncoated)'),
    },
    (args) => {
      if (args.color) {
        const parsed = parseHexOrRgbInput(args.color);
        if (!parsed.ok) return { ok: false, error: parsed.reason };
        return convertRgbToCmyk(parsed.rgb, args.stock);
      }
      if (args.r !== undefined && args.g !== undefined && args.b !== undefined) {
        return convertRgbToCmyk({ r: args.r, g: args.g, b: args.b }, args.stock);
      }
      return { ok: false, error: 'Provide either color string (#HEX / rgb(...)) or r, g, b channels.' };
    },
  );

  // 2. cmyk_to_pantone
  registerCalculatorTool(
    server,
    'cmyk_to_pantone',
    'cmyk-to-pantone-converter',
    'Find closest Pantone Solid Coated/Uncoated swatches from CMYK ink percentages (0-100) using perceptual CIEDE2000 Delta E ranking.',
    {
      c: z.number().min(0).max(100).describe('Cyan % (0-100)'),
      m: z.number().min(0).max(100).describe('Magenta % (0-100)'),
      y: z.number().min(0).max(100).describe('Yellow % (0-100)'),
      k: z.number().min(0).max(100).describe('Black / Key % (0-100)'),
      stock: z.enum(['coated', 'uncoated']).default('coated').describe('Paper stock simulation mode'),
      limit: z.number().int().min(1).max(20).default(5).describe('Number of closest Pantone swatches to return'),
    },
    (args) => matchCmykToPantone({ c: args.c, m: args.m, y: args.y, k: args.k }, args.stock, args.limit),
  );

  // 3. hex_to_pantone
  registerCalculatorTool(
    server,
    'hex_to_pantone',
    'hex-to-pantone-converter',
    'Match a HEX or RGB color to the closest Pantone Coated swatches using CIE D65 Lab Euclidean Delta E and return equivalent CMYK values.',
    {
      color: z.string().describe('HEX (#FF5733) or rgb(r, g, b) color input'),
      limit: z.number().int().min(1).max(20).default(5).describe('Number of closest swatches to return'),
    },
    (args) => matchHexToPantone(args.color, args.limit),
  );

  // 4. mw_to_amps
  registerCalculatorTool(
    server,
    'mw_to_amps',
    'mw-to-amps-converter',
    'Convert real power (MW/kW/GW) to electrical current (Amps & NEC 1.25x continuous load rating), kVA/MVA, and MVAR across DC, single-phase, and three-phase circuits.',
    {
      circuitType: z.enum(['dc', 'single', 'three_ll', 'three_ln']).default('three_ll').describe('Circuit topology'),
      powerValue: z.number().min(0).describe('Real power value'),
      powerUnit: z.enum(['MW', 'kW', 'GW']).default('MW'),
      voltageValue: z.number().positive().describe('System voltage (> 0)'),
      voltageUnit: z.enum(['V', 'kV']).default('kV'),
      powerFactor: z.number().gt(0).max(1).default(0.85).describe('Power factor (0 < PF <= 1; ignored for DC)'),
    },
    (args) => calculateMwToAmps(args),
  );

  // 5. amp_to_mw
  registerCalculatorTool(
    server,
    'amp_to_mw',
    'amp-to-mw-converter',
    'Convert electrical current (A/kA/mA) and voltage (V/kV) into real power (MW/kW/W), apparent power (MVA), and reactive power (MVAR).',
    {
      circuitType: z.enum(['dc', 'single', 'three_ll', 'three_ln']).default('three_ll').describe('Circuit topology'),
      currentValue: z.number().min(0).describe('Current magnitude'),
      currentUnit: z.enum(['A', 'kA', 'mA']).default('A'),
      voltageValue: z.number().positive().describe('System voltage (> 0)'),
      voltageUnit: z.enum(['V', 'kV']).default('kV'),
      powerFactor: z.number().gt(0).max(1).default(0.85).describe('Power factor (0 < PF <= 1; ignored for DC)'),
    },
    (args) => calculateAmpToMw(args),
  );

  // 6. tenths_to_inches
  registerCalculatorTool(
    server,
    'tenths_to_inches',
    'convert-tenths-to-inches',
    'Convert surveying decimal feet / tenths of a foot (0.1 ft = 1.2 in) to carpenter tape-measure feet, inches, and architectural fractions (1/8 to 1/64), or convert inches back to decimal feet.',
    {
      mode: z.enum(['tenths-to-inches', 'inches-to-tenths']).default('tenths-to-inches'),
      value: z.number().describe('Decimal feet (for tenths-to-inches) or inches (for inches-to-tenths)'),
      precision: z.union([z.literal(8), z.literal(16), z.literal(32), z.literal(64)]).default(16).describe('Tape-measure fraction denominator'),
    },
    (args) =>
      args.mode === 'tenths-to-inches'
        ? convertTenthsToInches(args.value, args.precision)
        : convertInchesToTenths(args.value),
  );

  // 7. inches_to_decimal
  registerCalculatorTool(
    server,
    'inches_to_decimal',
    'convert-inches-to-decimal',
    'Convert fractional inches (whole + numerator/denominator) to decimal inches, millimeters, and decimal feet; or snap decimal inches to the nearest fraction (1/16, 1/32, 1/64).',
    {
      mode: z.enum(['fraction-to-decimal', 'decimal-to-fraction']).default('fraction-to-decimal'),
      whole: z.number().min(0).default(0).describe('Whole inches (for fraction-to-decimal)'),
      numerator: z.number().min(0).default(0).describe('Fraction numerator (for fraction-to-decimal)'),
      denominator: z.number().positive().default(16).describe('Fraction denominator (for fraction-to-decimal)'),
      decimalInches: z.number().min(0).optional().describe('Decimal inches input (required for decimal-to-fraction)'),
      precisionBase: z.union([z.literal(16), z.literal(32), z.literal(64)]).default(16).describe('Rounding base for decimal-to-fraction'),
    },
    (args) =>
      args.mode === 'decimal-to-fraction'
        ? convertDecimalInchesToNearestFraction(args.decimalInches ?? 0, args.precisionBase)
        : convertFractionToDecimalInches(args.whole, args.numerator, args.denominator),
  );

  // 8. percentage_decrease
  registerCalculatorTool(
    server,
    'percentage_decrease',
    'calculate-percentage-decrease',
    'Solve percentage decrease problems in 3 modes: findDecrease (v1, v2 -> % decrease), findFinal (v1, % -> final), or findOriginal (v2, % -> original).',
    {
      mode: z.enum(['findDecrease', 'findFinal', 'findOriginal']).default('findDecrease'),
      originalValue: z.number().optional(),
      finalValue: z.number().optional(),
      decreasePercentage: z.number().optional(),
      precision: z.number().int().min(0).max(10).default(2),
    },
    (args) => calculatePercentageDecrease(args),
  );

  // 9. cagr_calculator
  registerCalculatorTool(
    server,
    'cagr_calculator',
    'cagr-calculator-excel',
    'Calculate Compound Annual Growth Rate (CAGR), total return, net multiplier, Excel formulas (=RRI / =POWER), and year-by-year schedule.',
    {
      beginningValue: z.number().positive().describe('Starting investment/metric value (> 0)'),
      endingValue: z.number().min(0).describe('Ending value (>= 0)'),
      years: z.number().positive().describe('Number of compounding periods in years (> 0)'),
    },
    (args) => calculateCagr(args),
  );

  // 10. barista_fire
  registerCalculatorTool(
    server,
    'barista_fire',
    'barista-fire-calculator',
    'Project Barista FIRE vs. Full FIRE target portfolio numbers, years/age to Barista FIRE, years saved via part-time income, and portfolio trajectory.',
    {
      currentAge: z.number().min(18).max(80),
      currentPortfolio: z.number().min(0),
      monthlySavings: z.number().min(0),
      annualSpending: z.number().min(1000),
      partTimeIncome: z.number().min(0),
      annualReturnPct: z.number().min(0).max(20).default(7),
      swrPct: z.number().min(0.5).max(12).default(4),
    },
    (args) => calculateBaristaFire(args),
  );

  // 11. coast_fire
  registerCalculatorTool(
    server,
    'coast_fire',
    'coast-fire-calculator',
    'Calculate Coast FIRE target balance needed today to grow passively to full retirement by target age, current gap, and annual milestone schedule.',
    {
      currentAge: z.number().min(1).max(100),
      retirementAge: z.number().min(2).max(100),
      currentPortfolio: z.number().min(0),
      annualSpend: z.number().min(0),
      returnRate: z.number().default(7).describe('Expected annual real return (%)'),
      withdrawalRate: z.number().default(4).describe('Safe withdrawal rate (%)'),
    },
    (args) => calculateCoastFire(args),
  );

  // 12. bench_press_1rm
  registerCalculatorTool(
    server,
    'bench_press_1rm',
    'bench-press-calculator',
    'Estimate bench press 1-Rep Max (1RM) using Brzycki (1993), Epley (1985), and Lombardi (1989) formulas with average 1RM and accuracy tier.',
    {
      weight: z.number().positive().describe('Weight lifted (> 0)'),
      reps: z.number().int().min(1).describe('Repetitions completed (>= 1)'),
      unit: z.enum(['lbs', 'kg']).default('lbs'),
    },
    (args) => calculateBenchPress1RM(args.weight, args.reps, args.unit),
  );

  // 13. dnd5e_cr_calculator
  registerCalculatorTool(
    server,
    'dnd5e_cr_calculator',
    'cr-calculator',
    'Calculate D&D 5e monster Challenge Rating (CR), XP, Defensive CR, Offensive CR, Effective HP, Effective AC, and combat archetype strictly per DMG pp. 274-279.',
    {
      hp: z.number().min(1).describe('Raw Hit Points'),
      ac: z.number().min(1).describe('Raw Armor Class'),
      dpr: z.number().min(0).describe('Average 3-round Damage Per Round'),
      offenseMode: z.enum(['attack', 'saveDc']).default('attack'),
      attackBonus: z.number().optional().describe('Attack bonus when offenseMode = attack'),
      saveDc: z.number().optional().describe('Save DC when offenseMode = saveDc'),
      damageModifier: z.enum(['none', 'resistances', 'immunities', 'vulnerabilities']).default('none'),
      expectedCrBand: z.enum(['auto', 'cr0to4', 'cr5to10', 'cr11to16', 'cr17plus']).default('auto'),
      saveProficiencies: z.enum(['none', 'mid', 'high']).default('none'),
      hasMagicResistance: z.boolean().default(false),
      hasFlyingRanged: z.boolean().default(false),
    },
    (args) => calculateMonsterCr(args),
  );

  // 14. poe_vorici_chromatic
  registerCalculatorTool(
    server,
    'poe_vorici_chromatic',
    'vorici-calculator',
    'Compute optimal Path of Exile socket coloring strategy across Chromatic Orbs, Non-White bench crafts (3.29+ white socket dilution included), Omen, Tainted Chromatics, and legacy Vorici bench crafts.',
    {
      ruleset: z.enum(['current', 'legacy']).default('current'),
      totalSockets: z.number().int().min(1).max(6),
      str: z.number().int().min(0),
      dex: z.number().int().min(0),
      int: z.number().int().min(0),
      desiredR: z.number().int().min(0),
      desiredG: z.number().int().min(0),
      desiredB: z.number().int().min(0),
      ilvl: z.number().int().min(1).max(100).default(84),
      quality: z.number().int().min(0).max(100).default(20),
    },
    (args) => calculateVoriciOdds(args),
  );

  // 15. wow_classic_ah_cut
  registerCalculatorTool(
    server,
    'wow_classic_ah_cut',
    'wow-classic-auction-house-cut-calculator',
    'Calculate exact WoW Classic Auction House deposit fee, 5% faction / 15% neutral AH cut (with integer copper truncation), mail payout, net profit, ROI%, and exact breakeven buyout price.',
    {
      ahType: z.enum(['faction', 'neutral']).default('faction'),
      durationHours: z.union([z.literal(12), z.literal(24), z.literal(48)]).default(24),
      sellGold: z.number().min(0).default(0),
      sellSilver: z.number().min(0).default(0),
      sellCopper: z.number().min(0).default(0),
      costGold: z.number().min(0).default(0),
      costSilver: z.number().min(0).default(0),
      costCopper: z.number().min(0).default(0),
      vendorGold: z.number().min(0).default(0),
      vendorSilver: z.number().min(0).default(0),
      vendorCopper: z.number().min(0).default(0),
      failedRelists: z.number().int().min(0).default(0),
    },
    (args) =>
      calculateWowClassicAh({
        ahType: args.ahType,
        durationHours: args.durationHours,
        sellCopper: args.sellGold * 10000 + args.sellSilver * 100 + args.sellCopper,
        purchaseCostCopper: args.costGold * 10000 + args.costSilver * 100 + args.costCopper,
        vendorPriceCopper: args.vendorGold * 10000 + args.vendorSilver * 100 + args.vendorCopper,
        failedRelists: args.failedRelists,
      }),
  );

  return server;
}
