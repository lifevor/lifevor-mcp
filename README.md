# lifevor-mcp

Official **Model Context Protocol (MCP)** server by [Lifevor](https://lifevor.com) exposing 15 deterministic, zero-network calculation tools for AI coding assistants and agent workflows (Claude Desktop, Cursor, Windsurf, Cline, Antigravity).

Every tool executes 100% locally in Node.js with zero external API calls, exact mathematical invariants, and direct links to the interactive web calculators on [lifevor.com](https://lifevor.com).

## Quick Start

Add `lifevor-mcp` to your MCP client configuration (`claude_desktop_config.json`, `.cursor/mcp.json`, etc.):

```json
{
  "mcpServers": {
    "lifevor": {
      "command": "npx",
      "args": ["-y", "lifevor-mcp"]
    }
  }
}
```

Or run locally from source:

```bash
pnpm install
pnpm build
node dist/cli.js
```

## Available MCP Tools (15)

| MCP Tool Name | Category | Interactive Web Version |
| :--- | :--- | :--- |
| `rgb_to_cmyk` | Print & Color | [RGB to CMYK Converter](https://lifevor.com/en/tools/rgb-to-cmyk-converter/) |
| `cmyk_to_pantone` | Print & Color | [CMYK to Pantone Converter](https://lifevor.com/en/tools/cmyk-to-pantone-converter/) |
| `hex_to_pantone` | Print & Color | [HEX to Pantone Converter](https://lifevor.com/en/tools/hex-to-pantone-converter/) |
| `mw_to_amps` | Electrical Engineering | [MW to Amps Converter](https://lifevor.com/en/tools/mw-to-amps-converter/) |
| `amp_to_mw` | Electrical Engineering | [Amps to MW Converter](https://lifevor.com/en/tools/amp-to-mw-converter/) |
| `tenths_to_inches` | Construction & Survey | [Tenths to Inches Converter](https://lifevor.com/en/tools/convert-tenths-to-inches/) |
| `inches_to_decimal` | Construction & Carpentry | [Inches to Decimal Converter](https://lifevor.com/en/tools/convert-inches-to-decimal/) |
| `percentage_decrease` | Math & Finance | [Percentage Decrease Calculator](https://lifevor.com/en/tools/calculate-percentage-decrease/) |
| `cagr_calculator` | Finance & Excel | [CAGR Calculator Excel](https://lifevor.com/en/tools/cagr-calculator-excel/) |
| `barista_fire` | Retirement / FIRE | [Barista FIRE Calculator](https://lifevor.com/en/tools/barista-fire-calculator/) |
| `coast_fire` | Retirement / FIRE | [Coast FIRE Calculator](https://lifevor.com/en/tools/coast-fire-calculator/) |
| `bench_press_1rm` | Strength & Fitness | [Bench Press 1RM Calculator](https://lifevor.com/en/tools/bench-press-calculator/) |
| `dnd5e_cr_calculator` | Tabletop RPG (D&D 5e) | [D&D 5e Monster CR Calculator](https://lifevor.com/en/tools/cr-calculator/) |
| `poe_vorici_chromatic` | Gaming (Path of Exile) | [PoE Vorici Chromatic Calculator](https://lifevor.com/en/tools/vorici-calculator/) |
| `wow_classic_ah_cut` | Gaming (WoW Classic) | [WoW Classic AH Cut Calculator](https://lifevor.com/en/tools/wow-classic-auction-house-cut-calculator/) |

## Highlights

- **Print Color Science**: CIEDE2000 (Sharma et al. 2005) color distance, Coated (`300%`) vs. Uncoated (`280%`) Total Ink Coverage (TAC) checks, and WCAG 2.1 luminance text contrast.
- **Electrical Precision**: Exact DC, 1-phase, 3-phase line-to-line (`sqrt(3)`), and line-to-neutral (`3`) calculations plus NEC `1.25x` continuous load ampacity.
- **Construction & Survey**: Civil engineering decimal feet (`0.1 ft = 1.2 in`) to architectural tape fractions (`1/8` to `1/64`) with carry-over guards.
- **Gaming Rulebooks**: Official D&D 5e DMG pp. 274-279 CR table & modifiers; PoE 3.29+ white-socket dilution chromatic optimizer; exact WoW Classic copper-truncated AH fees & breakeven solver.

## Development & Testing

```bash
pnpm check-types
pnpm build
pnpm test
```

## Links

- Website: https://lifevor.com
- GitHub: https://github.com/lifevor/lifevor-mcp
- Contact: team@lifevor.com

## License

MIT
