# crisprui

CLI and stdio MCP server (`v0.4.1`) for **Crispr UI** — a governed agentic React 19 + Tailwind CSS v4 design system with HITL oversight rails, A2UI v1.0 schemas, TypeScript AST Agent UX auditing, and **256 registry items** (`24` MIT Free · `232` Pro — `108` core · `39` modules · `35` pages · `71` workspaces · `8` Focused Vertical Packs · `8` industry compliance packs).

## Links

- Docs & Registry: [https://crisprui.dev](https://crisprui.dev)
- Commercial Pro & Focused Packs ($79–$99): [https://crisprui.com/#pricing](https://crisprui.com/#pricing)
- Installer & Agent Skill: [https://crisprui.sh](https://crisprui.sh)
- Open-Source Repository: [https://github.com/crisprui/crisprui](https://github.com/crisprui/crisprui)

## MCP Registry Metadata

- **Official Registry Name:** `io.github.crisprui/crisprui`
- **Transport:** `stdio` (`npx -y crisprui mcp` or `crisprui-mcp`)
- **Optional Environment Variable:** `CRISPRUI_LICENSE_KEY` (leave unset for the 24 MIT Free items, AST Agent UX auditor, and A2UI v1.0 catalog)
- **Tools Exposed (4):** `search_components`, `install_component`, `get_a2ui_catalog`, `audit_agent_ux`

## Quick Start

Requires Node.js 20+.

```bash
# Initialize crispr.json and install Crisp design tokens
npx crisprui init

# Scaffold mcp.json and print framework setup steps
npx crisprui init --template nextjs
npx crisprui init --template vite

# Browse the 256-item registry (24 MIT Free, 232 Pro)
npx crisprui list
npx crisprui list --tier free
npx crisprui list --tier pro --json

# Install free MIT Agentic Governance components (auto-detects src/components/crispr/)
npx crisprui add approval-diff-gate global-circuit-breaker radial-action-menu ai-disclosure-banner

# Audit TSX/JSX files with real TypeScript AST parsing
npx crisprui audit ./src
npx crisprui audit ./src --industry finra-sox-dora
npx crisprui audit ./src/AgentPanel.tsx --industry hipaa-healthcare --json

# Authenticate for Pro or Focused Pack ($79–$99) registry downloads
npx crisprui auth <your-license-key>
npx crisprui auth --status
npx crisprui auth --logout

# Start the stdio MCP server directly
npx crisprui mcp
```

### Industry Compliance Packs (`--industry <pack>`)

`crisprui audit [path] --industry <pack>` runs TypeScript AST-based Agent UX checks (kill switch, HITL approval gate, Art. 50 disclosure, AI-slop gradients, WCAG keyboard semantics, tabular numerals, unsafe HTML sinks) and appends sector-specific rules evaluated on comment-free AST output:

- `eu-ai-act` — EU AI Act (Digital Omnibus aligned: Art. 50 live Aug 2, 2026; Art. 111(4) grace Dec 2, 2026; Annex III Dec 2, 2027)
- `gdpr-privacy` — GDPR Art. 15/17/22/33 data minimization, PII redaction, and residency controls
- `finra-sox-dora` — DORA Art. 19/28, FINRA 3110/4511 WORM recordkeeping, SOX §302/§404 dual control
- `hipaa-healthcare` — 45 CFR §164 minimum-necessary PHI, BAA checks, clinician sign-off, 60-day breach SLA
- `legal-privilege` — Model Rules 1.6/1.10 ethical walls, Op. 512 citation verification, litigation hold logs
- `soc2-iso42001` — ISO/IEC 42001 A.6/A.9 impact & notice, SOC 2 CC6.1/CC7.2 access & anomaly halt
- `supply-chain-trade` — OFAC/EU sanctions holds, EU 2021/821 dual-use checks, CBAM/CSDDD due diligence
- `regulated-property` — Client-money segregation, deposit protection, statutory notice timers, fair leasing

## Licensing: 24 Free MIT Items vs 232 Pro Items

This CLI/MCP package (`crisprui`) and **24 registry items** (22 UI & Agentic Governance components + `tokens` + `cn-utils`) are **MIT-licensed**:

- Foundations: `tokens`, `cn-utils`, `button`, `badge`, `panel`, `tabs`, `empty-state`, `theme-toggle`, `banner-alert`, `command-keycap`
- Agentic UX & Governance: `autonomy-badge`, `ai-disclosure-banner`, `approval-diff-gate`, `global-circuit-breaker`, `radial-action-menu`, `reasoning-accordion`, `tool-call-card`, `inline-diff`, `citation-chip`, `audit-ledger-row`, `token-cost-pill`, `confidence-meter`, `trace-step`, `human-oversight-signoff`

The remaining **232 registry items** require either one of **8 Focused Vertical Packs (`$79–$99`)** or a full commercial **Crispr UI Pro** license from [https://crisprui.com/#pricing](https://crisprui.com/#pricing).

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

### Exposed Tools (4)

| Tool | Purpose |
| --- | --- |
| `search_components` | Search all 256 free & Pro components, modules, pages, and workspaces by keyword, category, or tier. |
| `install_component` | Retrieve source files and install metadata for MIT Free items (fetching remotely when outside the monorepo), or verified Pro items with a valid license key. |
| `get_a2ui_catalog` | Return declarative A2UI v1.0 JSON Schema descriptors aligned 1:1 with real component props. |
| `audit_agent_ux` | Parse TSX/JSX via the TypeScript Compiler API AST to detect missing kill switches, HITL approval gates, EU AI Act Art. 50 disclosure, AI-slop gradients, accessibility gaps, unsafe HTML sinks, and optional industry pack rules. |

### Exposed Resource

- `skill://crispr-ux-rules` — Opinionated anti-AI-slop, HITL governance, token, Digital Omnibus timeline, industry pack, and WCAG 2.2 AA rules for coding agents.

## License

MIT — Copyright (c) 2026 Crispr UI. Commercial Pro components are licensed separately at [https://crisprui.com](https://crisprui.com).
