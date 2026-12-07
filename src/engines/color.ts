/**
 * Deterministic color math engines ported 1:1 from Lifevor web tools:
 * - rgb-to-cmyk-converter
 * - cmyk-to-pantone-converter (CIEDE2000)
 * - hex-to-pantone-converter (CIELAB D65 Euclidean Delta E)
 */

export interface RgbColor {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

export interface CmykColor {
  readonly c: number;
  readonly m: number;
  readonly y: number;
  readonly k: number;
}

export interface LabColor {
  readonly l: number;
  readonly a: number;
  readonly b: number;
}

export interface PantoneSwatch {
  readonly code: string;
  readonly name: string;
  readonly hex: string;
}

export type PaperStock = 'coated' | 'uncoated';
export type TacStatus = 'safe' | 'caution' | 'over_limit';
export type DeltaEQualityTier = 'exact' | 'close' | 'noticeable' | 'shift';

export const TAC_LIMITS: Readonly<Record<PaperStock, number>> = {
  coated: 300,
  uncoated: 280,
};

export const PANTONE_PALETTE: readonly PantoneSwatch[] = [
  { code: 'Black C', name: 'Pantone Black C', hex: '#2D2926' },
  { code: 'Black 6 C', name: 'Pantone Black 6 C', hex: '#101820' },
  { code: 'White', name: 'Pantone White', hex: '#FFFFFF' },
  { code: 'Cool Gray 1 C', name: 'Pantone Cool Gray 1 C', hex: '#D9D9D6' },
  { code: 'Cool Gray 3 C', name: 'Pantone Cool Gray 3 C', hex: '#C8C9C7' },
  { code: 'Cool Gray 5 C', name: 'Pantone Cool Gray 5 C', hex: '#B1B3B3' },
  { code: 'Cool Gray 7 C', name: 'Pantone Cool Gray 7 C', hex: '#97999B' },
  { code: 'Cool Gray 9 C', name: 'Pantone Cool Gray 9 C', hex: '#75787B' },
  { code: 'Cool Gray 11 C', name: 'Pantone Cool Gray 11 C', hex: '#53565A' },
  { code: 'Warm Gray 2 C', name: 'Pantone Warm Gray 2 C', hex: '#CBC4BC' },
  { code: 'Warm Gray 6 C', name: 'Pantone Warm Gray 6 C', hex: '#A59D95' },
  { code: 'Warm Gray 10 C', name: 'Pantone Warm Gray 10 C', hex: '#796E65' },
  { code: 'Yellow C', name: 'Pantone Yellow C', hex: '#FEDD00' },
  { code: '108 C', name: 'Pantone 108 C', hex: '#FEDB00' },
  { code: '116 C', name: 'Pantone 116 C', hex: '#FFCD00' },
  { code: '123 C', name: 'Pantone 123 C', hex: '#FFC72C' },
  { code: '130 C', name: 'Pantone 130 C', hex: '#F2A900' },
  { code: '1375 C', name: 'Pantone 1375 C', hex: '#FF9E1B' },
  { code: '1505 C', name: 'Pantone 1505 C', hex: '#FF6900' },
  { code: 'Orange 021 C', name: 'Pantone Orange 021 C', hex: '#FE5000' },
  { code: '165 C', name: 'Pantone 165 C', hex: '#FF671F' },
  { code: '172 C', name: 'Pantone 172 C', hex: '#FA4616' },
  { code: 'Warm Red C', name: 'Pantone Warm Red C', hex: '#F9423A' },
  { code: '1788 C', name: 'Pantone 1788 C', hex: '#EE2737' },
  { code: '185 C', name: 'Pantone 185 C', hex: '#E4002B' },
  { code: '186 C', name: 'Pantone 186 C', hex: '#C8102E' },
  { code: '485 C', name: 'Pantone 485 C', hex: '#DA291C' },
  { code: '200 C', name: 'Pantone 200 C', hex: '#BA0C2F' },
  { code: '207 C', name: 'Pantone 207 C', hex: '#A50034' },
  { code: 'Rubine Red C', name: 'Pantone Rubine Red C', hex: '#CE0058' },
  { code: 'Rhodamine Red C', name: 'Pantone Rhodamine Red C', hex: '#E10098' },
  { code: '219 C', name: 'Pantone 219 C', hex: '#DA1884' },
  { code: '1895 C', name: 'Pantone 1895 C', hex: '#F5B6CD' },
  { code: '2395 C', name: 'Pantone 2395 C', hex: '#C6007E' },
  { code: 'Purple C', name: 'Pantone Purple C', hex: '#BB29BB' },
  { code: '2592 C', name: 'Pantone 2592 C', hex: '#9B26B6' },
  { code: '266 C', name: 'Pantone 266 C', hex: '#753BBD' },
  { code: '2685 C', name: 'Pantone 2685 C', hex: '#330072' },
  { code: 'Violet C', name: 'Pantone Violet C', hex: '#440099' },
  { code: '2728 C', name: 'Pantone 2728 C', hex: '#0047BB' },
  { code: 'Reflex Blue C', name: 'Pantone Reflex Blue C', hex: '#001489' },
  { code: '286 C', name: 'Pantone 286 C', hex: '#0032A0' },
  { code: '281 C', name: 'Pantone 281 C', hex: '#00205B' },
  { code: '293 C', name: 'Pantone 293 C', hex: '#003DA5' },
  { code: '300 C', name: 'Pantone 300 C', hex: '#005EB8' },
  { code: 'Process Blue C', name: 'Pantone Process Blue C', hex: '#0085CA' },
  { code: 'Cyan C', name: 'Pantone Cyan C', hex: '#00A3E0' },
  { code: '299 C', name: 'Pantone 299 C', hex: '#00A3E0' },
  { code: '2905 C', name: 'Pantone 2905 C', hex: '#8BB8E8' },
  { code: '3125 C', name: 'Pantone 3125 C', hex: '#00AEC7' },
  { code: '320 C', name: 'Pantone 320 C', hex: '#009CA6' },
  { code: '326 C', name: 'Pantone 326 C', hex: '#00B2A9' },
  { code: '3272 C', name: 'Pantone 3272 C', hex: '#00A88F' },
  { code: '339 C', name: 'Pantone 339 C', hex: '#00B388' },
  { code: '347 C', name: 'Pantone 347 C', hex: '#009A44' },
  { code: '354 C', name: 'Pantone 354 C', hex: '#00B140' },
  { code: '361 C', name: 'Pantone 361 C', hex: '#43B02A' },
  { code: '368 C', name: 'Pantone 368 C', hex: '#78BE20' },
  { code: '375 C', name: 'Pantone 375 C', hex: '#97D700' },
  { code: '382 C', name: 'Pantone 382 C', hex: '#C4D600' },
  { code: '7548 C', name: 'Pantone 7548 C', hex: '#FFC600' },
  { code: '7549 C', name: 'Pantone 7549 C', hex: '#FFB500' },
  { code: '469 C', name: 'Pantone 469 C', hex: '#693F23' },
  { code: '7531 C', name: 'Pantone 7531 C', hex: '#86786F' },
  { code: '871 C', name: 'Pantone 871 C', hex: '#84754E' },
  { code: '877 C', name: 'Pantone 877 C', hex: '#8A8D8F' },
];

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const POW_25_7 = 25 ** 7;

function clampRgbChannel(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(255, Math.max(0, Math.round(value)));
}

function clampCmykChannel(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value * 10) / 10));
}

export function normalizeRgb(rgb: RgbColor): RgbColor {
  return {
    r: clampRgbChannel(rgb.r),
    g: clampRgbChannel(rgb.g),
    b: clampRgbChannel(rgb.b),
  };
}

export function clampCmyk(cmyk: CmykColor): CmykColor {
  return {
    c: clampCmykChannel(cmyk.c),
    m: clampCmykChannel(cmyk.m),
    y: clampCmykChannel(cmyk.y),
    k: clampCmykChannel(cmyk.k),
  };
}

export function rgbToHex(rgb: RgbColor): string {
  const safe = normalizeRgb(rgb);
  const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(safe.r)}${toHex(safe.g)}${toHex(safe.b)}`;
}

/** Parses `#RGB`, `#RRGGBB`, `RRGGBB`, or `rgb(r, g, b)` strings. */
export function parseHexOrRgbInput(raw: string):
  | { readonly ok: true; readonly rgb: RgbColor }
  | { readonly ok: false; readonly reason: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, reason: 'Input is empty' };

  const hexMatch = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(trimmed);
  if (hexMatch) {
    let h = hexMatch[1].toUpperCase();
    if (h.length === 3) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    return {
      ok: true,
      rgb: {
        r: Number.parseInt(h.slice(0, 2), 16),
        g: Number.parseInt(h.slice(2, 4), 16),
        b: Number.parseInt(h.slice(4, 6), 16),
      },
    };
  }

  const rgbWrapper = /^rgba?\(\s*([^)]+)\s*\)$/i.exec(trimmed);
  const inner = rgbWrapper ? rgbWrapper[1] : trimmed;
  const parts = inner.split(/[\s,/]+/).filter(Boolean);
  if (parts.length !== 3) {
    return { ok: false, reason: 'Expected #HEX or rgb(r, g, b)' };
  }

  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => !Number.isFinite(n) || n < 0 || n > 255)) {
    return { ok: false, reason: 'RGB channels must be within 0..255' };
  }

  return {
    ok: true,
    rgb: { r: Math.round(nums[0]), g: Math.round(nums[1]), b: Math.round(nums[2]) },
  };
}

export function rgbToExactCmyk(rgb: RgbColor): CmykColor {
  const safe = normalizeRgb(rgb);
  const rPrime = safe.r / 255;
  const gPrime = safe.g / 255;
  const bPrime = safe.b / 255;
  const maxChannel = Math.max(rPrime, gPrime, bPrime);
  const k = 1 - maxChannel;

  if (maxChannel === 0) {
    return { c: 0, m: 0, y: 0, k: 100 };
  }

  return {
    c: Math.min(100, Math.max(0, ((1 - rPrime - k) / maxChannel) * 100)),
    m: Math.min(100, Math.max(0, ((1 - gPrime - k) / maxChannel) * 100)),
    y: Math.min(100, Math.max(0, ((1 - bPrime - k) / maxChannel) * 100)),
    k: Math.min(100, Math.max(0, k * 100)),
  };
}

export function getRelativeLuminance(rgb: RgbColor): number {
  const safe = normalizeRgb(rgb);
  const linearize = (ch: number) => {
    const s = ch / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linearize(safe.r) + 0.7152 * linearize(safe.g) + 0.0722 * linearize(safe.b);
}

export function isLikelyOutOfCmykGamut(rgb: RgbColor): boolean {
  const safe = normalizeRgb(rgb);
  const max = Math.max(safe.r, safe.g, safe.b);
  const min = Math.min(safe.r, safe.g, safe.b);
  if (max === 0) return false;
  const saturation = (max - min) / max;
  const brightness = max / 255;
  if (saturation >= 0.85 && brightness >= 0.82) {
    const isNearProcessYellow = safe.r >= 220 && safe.g >= 210 && safe.b <= 40;
    return !isNearProcessYellow;
  }
  return false;
}

export function evaluateTacStatus(tac: number, stock: PaperStock): TacStatus {
  const limit = TAC_LIMITS[stock];
  if (tac > limit) return 'over_limit';
  if (tac >= limit - 20) return 'caution';
  return 'safe';
}

export function convertRgbToCmyk(rgbInput: RgbColor, stock: PaperStock = 'coated') {
  const rgb = normalizeRgb(rgbInput);
  const exactCmyk = rgbToExactCmyk(rgb);
  const cmyk: CmykColor = {
    c: Math.round(exactCmyk.c),
    m: Math.round(exactCmyk.m),
    y: Math.round(exactCmyk.y),
    k: Math.round(exactCmyk.k),
  };
  const totalInkCoverage = cmyk.c + cmyk.m + cmyk.y + cmyk.k;
  const tacLimit = TAC_LIMITS[stock];
  const relativeLuminance = getRelativeLuminance(rgb);

  return {
    rgb,
    hex: rgbToHex(rgb),
    cmyk,
    exactCmyk: {
      c: Number(exactCmyk.c.toFixed(2)),
      m: Number(exactCmyk.m.toFixed(2)),
      y: Number(exactCmyk.y.toFixed(2)),
      k: Number(exactCmyk.k.toFixed(2)),
    },
    cmykCss: `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`,
    stock,
    totalInkCoverage,
    tacLimit,
    tacStatus: evaluateTacStatus(totalInkCoverage, stock),
    relativeLuminance: Number(relativeLuminance.toFixed(4)),
    preferDarkText: relativeLuminance > 0.179,
    isOutOfPrintGamut: isLikelyOutOfCmykGamut(rgb),
  };
}

export function cmykToRgb(cmyk: CmykColor): RgbColor {
  const safe = clampCmyk(cmyk);
  const kFactor = 1 - safe.k / 100;
  return {
    r: Math.round(255 * (1 - safe.c / 100) * kFactor),
    g: Math.round(255 * (1 - safe.m / 100) * kFactor),
    b: Math.round(255 * (1 - safe.y / 100) * kFactor),
  };
}

export function rgbToLab({ r, g, b }: RgbColor): LabColor {
  const linearize = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const rl = linearize(r);
  const gl = linearize(g);
  const bl = linearize(b);

  const x = (rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375) / 0.95047;
  const y = (rl * 0.2126729 + gl * 0.7151522 + bl * 0.072175) / 1.0;
  const z = (rl * 0.0193339 + gl * 0.119192 + bl * 0.9503041) / 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return {
    l: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

/** Exact CIEDE2000 color difference per Sharma, Wu, Dalal (2005). */
export function ciede2000(lab1: LabColor, lab2: LabColor): number {
  const c1 = Math.hypot(lab1.a, lab1.b);
  const c2 = Math.hypot(lab2.a, lab2.b);
  const cBar = (c1 + c2) / 2;
  const cBar7 = cBar ** 7;
  const g = 0.5 * (1 - Math.sqrt(cBar7 / (cBar7 + POW_25_7)));

  const a1Prime = (1 + g) * lab1.a;
  const a2Prime = (1 + g) * lab2.a;
  const c1Prime = Math.hypot(a1Prime, lab1.b);
  const c2Prime = Math.hypot(a2Prime, lab2.b);

  const h1Prime = c1Prime === 0 ? 0 : (Math.atan2(lab1.b, a1Prime) * RAD_TO_DEG + 360) % 360;
  const h2Prime = c2Prime === 0 ? 0 : (Math.atan2(lab2.b, a2Prime) * RAD_TO_DEG + 360) % 360;

  const deltaLPrime = lab2.l - lab1.l;
  const deltaCPrime = c2Prime - c1Prime;

  let deltahPrime = 0;
  if (c1Prime * c2Prime !== 0) {
    const diff = h2Prime - h1Prime;
    if (Math.abs(diff) <= 180) deltahPrime = diff;
    else if (diff > 180) deltahPrime = diff - 360;
    else deltahPrime = diff + 360;
  }

  const deltaHPrime = 2 * Math.sqrt(c1Prime * c2Prime) * Math.sin((deltahPrime / 2) * DEG_TO_RAD);
  const lBarPrime = (lab1.l + lab2.l) / 2;
  const cBarPrime = (c1Prime + c2Prime) / 2;

  let hBarPrime = h1Prime + h2Prime;
  if (c1Prime * c2Prime !== 0) {
    if (Math.abs(h1Prime - h2Prime) <= 180) hBarPrime = (h1Prime + h2Prime) / 2;
    else if (h1Prime + h2Prime < 360) hBarPrime = (h1Prime + h2Prime + 360) / 2;
    else hBarPrime = (h1Prime + h2Prime - 360) / 2;
  }

  const t =
    1 -
    0.17 * Math.cos((hBarPrime - 30) * DEG_TO_RAD) +
    0.24 * Math.cos(2 * hBarPrime * DEG_TO_RAD) +
    0.32 * Math.cos((3 * hBarPrime + 6) * DEG_TO_RAD) -
    0.2 * Math.cos((4 * hBarPrime - 63) * DEG_TO_RAD);

  const deltaTheta = 30 * Math.exp(-(((hBarPrime - 275) / 25) ** 2));
  const cBarPrime7 = cBarPrime ** 7;
  const rC = 2 * Math.sqrt(cBarPrime7 / (cBarPrime7 + POW_25_7));
  const lTerm = (lBarPrime - 50) ** 2;
  const sL = 1 + (0.015 * lTerm) / Math.sqrt(20 + lTerm);
  const sC = 1 + 0.045 * cBarPrime;
  const sH = 1 + 0.015 * cBarPrime * t;
  const rT = -Math.sin(2 * deltaTheta * DEG_TO_RAD) * rC;

  const dL = deltaLPrime / sL;
  const dC = deltaCPrime / sC;
  const dH = deltaHPrime / sH;
  return Math.sqrt(dL * dL + dC * dC + dH * dH + rT * dC * dH);
}

export function simulateUncoatedLab(coatedLab: LabColor): LabColor {
  return {
    l: coatedLab.l + (100 - coatedLab.l) * 0.08,
    a: coatedLab.a * 0.86,
    b: coatedLab.b * 0.86,
  };
}

export function classifyDeltaE(deltaE00: number): DeltaEQualityTier {
  if (deltaE00 <= 1.0) return 'exact';
  if (deltaE00 <= 2.5) return 'close';
  if (deltaE00 <= 5.0) return 'noticeable';
  return 'shift';
}

const INDEXED_PALETTE = PANTONE_PALETTE.map((swatch) => {
  const parsed = parseHexOrRgbInput(swatch.hex);
  const rgb: RgbColor = parsed.ok ? parsed.rgb : { r: 0, g: 0, b: 0 };
  const coatedLab = rgbToLab(rgb);
  return {
    swatch,
    rgb,
    coatedLab,
    uncoatedLab: simulateUncoatedLab(coatedLab),
  };
});

export function matchCmykToPantone(
  cmykInput: CmykColor,
  stock: PaperStock = 'coated',
  limit = 5,
) {
  const safeLimit = Math.max(1, Math.min(INDEXED_PALETTE.length, Math.round(limit)));
  const cmyk = clampCmyk(cmykInput);
  const rgb = cmykToRgb(cmyk);
  const lab = rgbToLab(rgb);
  const totalInkCoverage = Math.round((cmyk.c + cmyk.m + cmyk.y + cmyk.k) * 10) / 10;

  const matches = INDEXED_PALETTE.map((entry) => {
    const targetLab = stock === 'coated' ? entry.coatedLab : entry.uncoatedLab;
    const rawDe = ciede2000(lab, targetLab);
    const deltaE00 = Math.round(rawDe * 100) / 100;
    const similarityPct = Math.max(0, Math.min(100, Math.round((100 - rawDe) * 10) / 10));
    const displayCode =
      stock === 'uncoated' && entry.swatch.code.endsWith(' C')
        ? `${entry.swatch.code.slice(0, -2)} U`
        : entry.swatch.code;
    const displayName =
      stock === 'uncoated' && entry.swatch.name.endsWith(' C')
        ? `${entry.swatch.name.slice(0, -2)} U`
        : entry.swatch.name;
    return {
      code: displayCode,
      name: displayName,
      hex: entry.swatch.hex,
      rgb: entry.rgb,
      deltaE00,
      similarityPct,
      qualityTier: classifyDeltaE(deltaE00),
    };
  })
    .sort((a, b) => a.deltaE00 - b.deltaE00)
    .slice(0, safeLimit);

  return {
    cmyk,
    rgb,
    hex: rgbToHex(rgb),
    stock,
    totalInkCoverage,
    matches,
  };
}

export function deltaELab(c1: LabColor, c2: LabColor): number {
  const dl = c1.l - c2.l;
  const da = c1.a - c2.a;
  const db = c1.b - c2.b;
  return Math.sqrt(dl * dl + da * da + db * db);
}

export function matchHexToPantone(colorString: string, limit = 5) {
  const parsed = parseHexOrRgbInput(colorString);
  if (!parsed.ok) {
    return { ok: false as const, error: parsed.reason };
  }
  const safeLimit = Math.max(1, Math.min(INDEXED_PALETTE.length, Math.round(limit)));
  const rgb = parsed.rgb;
  const targetLab = rgbToLab(rgb);

  const matches = INDEXED_PALETTE.map((entry) => {
    const de = deltaELab(targetLab, entry.coatedLab);
    const similarityPct = Math.max(0, Math.min(100, Math.round((100 - de) * 10) / 10));
    return {
      code: entry.swatch.code,
      name: entry.swatch.name,
      hex: entry.swatch.hex,
      deltaE: Math.round(de * 100) / 100,
      similarityPct,
    };
  })
    .sort((a, b) => a.deltaE - b.deltaE)
    .slice(0, safeLimit);

  return {
    ok: true as const,
    inputHex: rgbToHex(rgb),
    rgb,
    cmyk: convertRgbToCmyk(rgb, 'coated').cmyk,
    matches,
  };
}
