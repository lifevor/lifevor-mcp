import { describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import {
  ciede2000,
  convertRgbToCmyk,
  matchCmykToPantone,
  matchHexToPantone,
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
  convertTenthsToInches,
} from './engines/measurement.js';
import { createLifevorMcpServer, LIFEVOR_MCP_TOOL_CATALOG } from './server.js';

describe('Lifevor deterministic calculation engines', () => {
  it('converts pure black and saturated RGB to CMYK with WCAG luminance & TAC', () => {
    const black = convertRgbToCmyk({ r: 0, g: 0, b: 0 }, 'coated');
    expect(black.cmyk).toEqual({ c: 0, m: 0, y: 0, k: 100 });
    expect(black.preferDarkText).toBe(false);

    const yellow = convertRgbToCmyk({ r: 255, g: 255, b: 0 }, 'coated');
    expect(yellow.cmyk).toEqual({ c: 0, m: 0, y: 100, k: 0 });
    expect(yellow.isOutOfPrintGamut).toBe(false);
    expect(yellow.preferDarkText).toBe(true);
  });

  it('ranks Pantone swatches via CIEDE2000 and CIELAB D65', () => {
    expect(ciede2000({ l: 50, a: 20, b: 30 }, { l: 50, a: 20, b: 30 })).toBe(0);
    const cmykMatch = matchCmykToPantone({ c: 0, m: 100, y: 81, k: 11 }, 'coated', 3);
    expect(cmykMatch.matches).toHaveLength(3);
    expect(cmykMatch.matches[0].code).toBe('185 C');

    const hexMatch = matchHexToPantone('#00A3E0', 3);
    expect(hexMatch.ok).toBe(true);
    if (hexMatch.ok) {
      expect(hexMatch.matches[0].deltaE).toBe(0);
    }
  });

  it('maintains inverse round-trip consistency between MW->Amps and Amps->MW', () => {
    const forward = calculateMwToAmps({
      circuitType: 'three_ll',
      powerValue: 2,
      powerUnit: 'MW',
      voltageValue: 13.8,
      voltageUnit: 'kV',
      powerFactor: 0.9,
    });
    expect(forward.ok).toBe(true);
    if (forward.ok) {
      const reverse = calculateAmpToMw({
        circuitType: 'three_ll',
        currentValue: forward.amps,
        currentUnit: 'A',
        voltageValue: 13.8,
        voltageUnit: 'kV',
        powerFactor: 0.9,
      });
      expect(reverse.ok).toBe(true);
      if (reverse.ok) {
        expect(reverse.mw).toBeCloseTo(2, 3);
      }
    }
  });

  it('converts tenths-of-foot with exact carry-over and fraction reduction', () => {
    const res = convertTenthsToInches(1.5, 16);
    expect(res.formattedStandard).toBe("1' 6\"");
    const frac = convertFractionToDecimalInches(2, 3, 8);
    expect(frac.isValid).toBe(true);
    if (frac.isValid) {
      expect(frac.decimal).toBe(2.375);
      const back = convertDecimalInchesToNearestFraction(frac.decimal, 16);
      expect(back.isValid && back.fractionString).toBe('2 3/8"');
    }
  });

  it('computes financial & percentage calculators accurately', () => {
    const dec = calculatePercentageDecrease({
      mode: 'findDecrease',
      originalValue: 200,
      finalValue: 150,
    });
    expect(dec.ok && dec.decreasePercentage).toBe(25);

    const cagr = calculateCagr({ beginningValue: 10000, endingValue: 20000, years: 5 });
    expect(cagr.ok).toBe(true);
    if (cagr.ok) {
      expect(cagr.cagrPercent).toBeCloseTo(14.8698, 3);
    }

    const barista = calculateBaristaFire({
      currentAge: 30,
      currentPortfolio: 150000,
      monthlySavings: 2000,
      annualSpending: 60000,
      partTimeIncome: 24000,
      annualReturnPct: 7,
      swrPct: 4,
    });
    expect(barista.fullFireNumber).toBe(1500000);
    expect(barista.baristaFireNumber).toBe(900000);
    expect((barista.yearsSaved ?? 0) > 0).toBe(true);

    const coast = calculateCoastFire({
      currentAge: 30,
      retirementAge: 65,
      currentPortfolio: 200000,
      annualSpend: 60000,
      returnRate: 7,
      withdrawalRate: 4,
    });
    expect(coast.fireTarget).toBe(1500000);
    expect(coast.isCoastFire).toBe(true);
  });

  it('handles bench press 1RM, D&D 5e CR, PoE Vorici odds, and WoW Classic AH math', () => {
    const bench = calculateBenchPress1RM(225, 5, 'lbs');
    expect(bench.ok).toBe(true);
    if (bench.ok) {
      expect(bench.epley).toBe(263);
      expect(bench.accuracyTier).toBe('optimal');
    }

    const cr = calculateMonsterCr({
      hp: 135,
      ac: 15,
      dpr: 35,
      offenseMode: 'attack',
      attackBonus: 6,
    });
    expect(cr.ok).toBe(true);
    if (cr.ok) {
      expect(cr.finalCr).toBe('5');
      expect(cr.archetype).toBe('balanced');
    }

    const vorici = calculateVoriciOdds({
      ruleset: 'legacy',
      totalSockets: 4,
      str: 100,
      dex: 0,
      int: 0,
      desiredR: 0,
      desiredG: 2,
      desiredB: 2,
    });
    expect(vorici.ok).toBe(true);
    if (vorici.ok) {
      expect(vorici.bestRecipe).not.toBeNull();
    }

    const wow = calculateWowClassicAh({
      ahType: 'faction',
      durationHours: 24,
      sellCopper: 10000, // 1g
      purchaseCostCopper: 9500, // 95s
      vendorPriceCopper: 1000,
    });
    expect(wow.ahCutFeeCopper).toBe(500);
    expect(wow.netProfitCopper).toBe(0);
    expect(wow.breakevenPriceCopper).toBe(9999);
  });
});

describe('Lifevor MCP Server protocol integration', () => {
  it('registers all 15 tools and serves live callTool requests over InMemoryTransport', async () => {
    const server = createLifevorMcpServer();
    const client = new Client({ name: 'test-client', version: '1.0.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    await Promise.all([
      server.connect(serverTransport),
      client.connect(clientTransport),
    ]);

    const { tools } = await client.listTools();
    expect(tools).toHaveLength(15);
    const toolNames = tools.map((t) => t.name).sort();
    const expectedNames = LIFEVOR_MCP_TOOL_CATALOG.map((t) => t.mcpName).sort();
    expect(toolNames).toEqual(expectedNames);

    const colorCall = await client.callTool({
      name: 'rgb_to_cmyk',
      arguments: { color: '#E31837', stock: 'coated' },
    });
    const colorText = (colorCall.content as Array<{ type: string; text: string }>)[0].text;
    const colorJson = JSON.parse(colorText);
    expect(colorJson.hex).toBe('#E31837');
    expect(colorJson.webUrl).toBe('https://lifevor.com/en/tools/rgb-to-cmyk-converter/');

    const crCall = await client.callTool({
      name: 'dnd5e_cr_calculator',
      arguments: { hp: 135, ac: 15, dpr: 35, offenseMode: 'attack', attackBonus: 6 },
    });
    const crText = (crCall.content as Array<{ type: string; text: string }>)[0].text;
    const crJson = JSON.parse(crText);
    expect(crJson.finalCr).toBe('5');
    expect(crJson.webUrl).toBe('https://lifevor.com/en/tools/cr-calculator/');

    await client.close();
    await server.close();
  });
});
