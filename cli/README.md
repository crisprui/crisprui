# crisprui

CLI and stdio MCP server (`v0.2.0`) for **Crispr UI** — a governed agentic React + Tailwind design system with design tokens, HITL oversight rails, A2UI v1.0 schemas, and industry-aware Agent UX auditing across **232 registry items** (`12` MIT free · `220` Pro — `108` core · `34` modules · `32` pages · `55` workspaces · `8` industry compliance packs).

## Links

- Docs & Registry: [https://crisprui.dev](https://crisprui.dev)
- Commercial Pro License: [https://crisprui.com](https://crisprui.com)
- Installer & Agent Skill: [https://crisprui.sh](https://crisprui.sh)
- Open-Source Repository: [https://github.com/crisprui/crisprui](https://github.com/crisprui/crisprui)

## Quick Start

Requires Node.js 20+.

```bash
# Initialize crispr.json and install Crisp design tokens
npx crisprui init

# Scaffold mcp.json and print framework setup steps
npx crisprui init --template nextjs
npx crisprui init --template vite

# Browse the 232-item registry (12 MIT free, 220 Pro)
npx crisprui list
npx crisprui list --tier free
npx crisprui list --tier pro --json

# Install free MIT components
npx crisprui add button badge panel tabs ai-disclosure-banner

# Audit TSX/JSX files with industry compliance pack rules
npx crisprui audit ./src
npx crisprui audit ./src --industry finra-sox-dora
npx crisprui audit ./src/AgentPanel.tsx --industry hipaa-healthcare --json

# Authenticate for Pro registry downloads
npx crisprui auth <your-license-key>
npx crisprui auth --status
npx crisprui auth --logout

# Start the stdio MCP server directly
npx crisprui mcp
```

### Industry Compliance Packs (`--industry <pack>`)

`crisprui audit [path] --industry <pack>` runs baseline Agent UX checks (kill switch, HITL approval gate, Art. 50 disclosure, AI-slop gradients, WCAG keyboard semantics, tabular numerals, unsafe HTML) and appends sector-specific rules plus recommended Crispr UI controls (defaults to `eu-ai-act` when omitted):

- `eu-ai-act` — EU AI Act (Digital Omnibus aligned: Art. 50 live Aug 2, 2026; Art. 111(4) grace Dec 2, 2026; Annex III Dec 2, 2027)
- `gdpr-privacy` — GDPR Art. 15/17/22/33 data minimization, PII redaction, and residency controls
- `finra-sox-dora` — DORA Art. 19/28, FINRA 3110/4511 WORM recordkeeping, SOX §302/§404 dual control
- `hipaa-healthcare` — 45 CFR §164 minimum-necessary PHI, BAA checks, clinician sign-off, 60-day breach SLA
- `legal-privilege` — Model Rules 1.6/1.10 ethical walls, Op. 512 citation verification, litigation hold logs
- `soc2-iso42001` — ISO/IEC 42001 A.6/A.9 impact & notice, SOC 2 CC6.1/CC7.2 access & anomaly halt
- `supply-chain-trade` — OFAC/EU sanctions holds, EU 2021/821 dual-use checks, CBAM/CSDDD due diligence
- `regulated-property` — Client-money segregation, deposit protection, statutory notice timers, fair leasing

## Licensing: 12 Free MIT Items vs 220 Pro Items

This CLI/MCP package (`crisprui`) and the 12 foundational registry items are **MIT-licensed**:

1. `tokens` — Crisp Day & Precision Night `--cr-*` CSS tokens (`styles/crispr-tokens.css`)
2. `cn-utils` — Tailwind class merge helper (`components/crispr/utils.ts`)
3. `button` — Primary/secondary/destructive action button
4. `badge` — Semantic badge primitive
5. `panel` — Hairline surface container
6. `tabs` — Keyboard-accessible tab switcher
7. `empty-state` — Empty-surface placeholder
8. `theme-toggle` — Crisp Day / Precision Night theme switcher
9. `banner-alert` — Dismissible inline governance alert banner
10. `command-keycap` — Keyboard shortcut keycap indicator
11. `autonomy-badge` — Standardized `L0`–`L5` autonomy indicator
12. `ai-disclosure-banner` — EU AI Act Article 50 transparency banner

The remaining **220 registry items** (`98` core oversight/shell/compliance/telemetry/data components, `1` mock runtime library, `34` composable modules, `32` single-page templates, and `55` full workspaces) require a commercial **Crispr UI Pro** license from [https://crisprui.com/#pricing](https://crisprui.com/#pricing).

## License Key Resolution

Both the CLI and MCP server resolve a Pro license key in this order:

1. Explicit flag/argument: `--license-key <key>` (CLI) or `licenseKey` (MCP `install_component`)
2. Environment variable: `CRISPRUI_LICENSE_KEY`
3. Local credential file: `~/.crisprui/license` (saved with mode `0600` by `crisprui auth <key>`)

Keys are verified against `GET https://crisprui.com/api/license/verify` using `Authorization: Bearer <key>`.

## MCP Server

Add to `.cursor/mcp.json`, Claude Desktop, or any stdio MCP host (or generate `mcp.json` via `npx crisprui init --mcp`):

```json
{
  "mcpServers": {
    "crisprui": {
      "command": "npx",
      "args": ["-y", "crisprui", "mcp"]
    }
  }
}
```

Binary alias: `crisprui-mcp`.

### Exposed Tools

| Tool | Purpose |
| --- | --- |
| `search_components` | Search all 232 free & Pro components, modules, pages, and workspaces by keyword, category, or tier. |
| `install_component` | Retrieve source files and install metadata for free items, or verified Pro items with a valid license key. Returns a structured `pro_license_required` / `invalid_license_key` payload without leaking Pro source when unauthorized. |
| `get_a2ui_catalog` | Return declarative A2UI v1.0 JSON Schema descriptors for whitelisted Crispr UI components. |
| `audit_agent_ux` | Audit TSX/JSX code for missing kill switches, HITL approval gates, EU AI Act Art. 50 disclosure, AI-slop gradients, accessibility gaps, unsafe HTML injection, and optional `industry` compliance pack rules (8 packs). Never leaks Pro source. |

### Exposed Resource

- `skill://crispr-ux-rules` — Opinionated anti-AI-slop, HITL governance, token, Digital Omnibus timeline, industry pack, and WCAG 2.2 AA rules for coding agents.

## License

MIT — Copyright (c) 2026 Crispr UI. Commercial Pro components are licensed separately at [https://crisprui.com](https://crisprui.com).
