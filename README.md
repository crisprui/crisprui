# Crispr UI (Open-Source Core)

MIT-licensed foundational tokens, UI primitives, governance badges, CLI, **Crispr RegWatch**, and stdio MCP server (`v0.4.0`) for **Crispr UI** — the governed agentic React + Tailwind design system.

- Docs & Registry: [https://crisprui.dev](https://crisprui.dev)
- Commercial Pro & 8 Focused Vertical Packs ($79–$99; 244 additional blocks & vertical platform workspaces, 256 total, 8 industry compliance packs): [https://crisprui.com/#pricing](https://crisprui.com/#pricing)
- Installer & Agent Skill: [https://crisprui.sh](https://crisprui.sh)
- Repository: [https://github.com/crisprui/crisprui](https://github.com/crisprui/crisprui)

## What Is Included (12 Free MIT Registry Items)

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

The `cli/` directory contains the MIT-licensed `crisprui` npm package (`v0.4.0` — CLI + stdio MCP server + A2UI schema catalog + Agent UX auditor + **Crispr RegWatch** discovery & weekly sync).

## Quick Start

```bash
npx crisprui init --template nextjs
npx crisprui list --tier free
npx crisprui add button badge panel tabs ai-disclosure-banner
npx crisprui audit ./src --industry eu-ai-act
npx crisprui regwatch search --profession "property management sales lettings" --jurisdiction IE
npx crisprui regwatch init --profession "property management sales lettings" --jurisdiction IE
npx crisprui regwatch sync --offline
npx crisprui mcp
```

For Focused Packs ($79–$99) or full Pro components, authenticate with a license from [https://crisprui.com/#pricing](https://crisprui.com/#pricing):

```bash
npx crisprui auth <your-license-key>
```

## License

MIT — Copyright (c) 2026 Crispr UI. Commercial Pro components and full workspaces are NOT included in this repository and are licensed separately at [https://crisprui.com](https://crisprui.com).
