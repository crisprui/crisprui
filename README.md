# Crispr UI (Open-Source Core)

MIT-licensed foundational tokens, UI primitives, Agentic Governance components, CLI, TypeScript AST Agent UX auditor, and stdio MCP server (`v0.4.1`) for **Crispr UI** — the governed agentic React + Tailwind design system.

- Docs & Registry: [https://crisprui.dev](https://crisprui.dev)
- Commercial Pro & 8 Focused Vertical Packs ($79–$99; 233 Pro items across 257 total items including 72 workspaces & 8 industry compliance packs): [https://crisprui.com/#pricing](https://crisprui.com/#pricing)
- Installer & Agent Skill: [https://crisprui.sh](https://crisprui.sh)
- Repository: [https://github.com/crisprui/crisprui](https://github.com/crisprui/crisprui)

## What Is Included (24 Free MIT Registry Items)

| Slug | Path |
| --- | --- |
| `tokens` | `styles/crispr-tokens.css` |
| `cn-utils` | `components/crispr/utils.ts` |
| `button` | `components/crispr/Button.tsx` |
| `badge` | `components/crispr/Badge.tsx` |
| `panel` | `components/crispr/Panel.tsx` |
| `tabs` | `components/crispr/Tabs.tsx` |
| `empty-state` | `components/crispr/EmptyState.tsx` |
| `theme-toggle` | `components/crispr/ThemeToggle.tsx` |
| `banner-alert` | `components/crispr/BannerAlert.tsx` |
| `command-keycap` | `components/crispr/CommandKeycap.tsx` |
| `autonomy-badge` | `components/crispr/AutonomyBadge.tsx` |
| `ai-disclosure-banner` | `components/crispr/AIDisclosureBanner.tsx` |
| `approval-diff-gate` | `components/crispr/ApprovalDiffGate.tsx` |
| `global-circuit-breaker` | `components/crispr/GlobalCircuitBreaker.tsx` |
| `radial-action-menu` | `components/crispr/RadialActionMenu.tsx` |
| `reasoning-accordion` | `components/crispr/ReasoningAccordion.tsx` |
| `tool-call-card` | `components/crispr/ToolCallCard.tsx` |
| `inline-diff` | `components/crispr/InlineDiff.tsx` |
| `citation-chip` | `components/crispr/CitationChip.tsx` |
| `audit-ledger-row` | `components/crispr/AuditLedgerRow.tsx` |
| `token-cost-pill` | `components/crispr/TokenCostPill.tsx` |
| `confidence-meter` | `components/crispr/ConfidenceMeter.tsx` |
| `trace-step` | `components/crispr/TraceStep.tsx` |
| `human-oversight-signoff` | `components/crispr/HumanOversightSignoff.tsx` |

The `cli/` directory contains the MIT-licensed `crisprui` npm package (`v0.4.1` — CLI + stdio MCP server exposing 4 tools: `search_components`, `install_component`, `get_a2ui_catalog`, `audit_agent_ux` + TypeScript AST Agent UX auditor).

## Quick Start

```bash
npx crisprui init --template nextjs
npx crisprui list --tier free
npx crisprui add approval-diff-gate global-circuit-breaker radial-action-menu ai-disclosure-banner
npx crisprui audit ./src --industry eu-ai-act
npx crisprui mcp
```

For Focused Packs ($79–$99) or full Pro components, authenticate with a license from [https://crisprui.com/#pricing](https://crisprui.com/#pricing):

```bash
npx crisprui auth <your-license-key>
```

## License

MIT — Copyright (c) 2026 Crispr UI. Commercial Pro components and full workspaces are NOT included in this repository and are licensed separately at [https://crisprui.com](https://crisprui.com).
