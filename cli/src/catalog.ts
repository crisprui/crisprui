import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const CRISPR_VERSION = "0.1.0";
export const DOCS_URL = "https://crisprui.dev";
export const COMMERCIAL_URL = "https://crisprui.com";
export const INSTALLER_URL = "https://crisprui.sh";
export const REGISTRY_BASE_URL = `${DOCS_URL}/r`;

export type RegistryTier = "free" | "pro";
export type RegistryCategory =
  | "tokens"
  | "shell"
  | "oversight"
  | "compliance"
  | "telemetry"
  | "data"
  | "module"
  | "page"
  | "workspace";

export interface RegistryFileMeta {
  path: string;
  type: string;
}

export interface RegistryFileWithContent extends RegistryFileMeta {
  content: string;
}

export interface RegistryIndexItem {
  name: string;
  type: string;
  title: string;
  category: RegistryCategory;
  tier: RegistryTier;
  description: string;
  dependencies: string[];
  registryDependencies: string[];
  files: RegistryFileMeta[];
}

export interface RegistryItemPayload extends Omit<RegistryIndexItem, "files"> {
  $schema?: string;
  files: RegistryFileWithContent[];
}

export interface LoadedRegistryIndex {
  source: "local-registry" | "baseline-catalog";
  items: RegistryIndexItem[];
  registryDir: string | null;
}

export interface A2UICatalogEntry {
  component: string;
  slug: string;
  tier: RegistryTier;
  category: "oversight" | "telemetry" | "compliance" | "data";
  description: string;
  jsonSchema: {
    type: "object";
    description: string;
    properties: Record<string, unknown>;
    required: string[];
    additionalProperties: boolean;
  };
}

export const BASELINE_CATALOG: RegistryIndexItem[] = [
  {
    name: "tokens",
    type: "registry:style",
    title: "Crispr Design Tokens",
    category: "tokens",
    tier: "free",
    description:
      "Canonical Crisp Day (light) and Precision Night (dark) --cr-* CSS custom properties, geometry, typography, and motion tokens.",
    dependencies: [],
    registryDependencies: [],
    files: [{ path: "styles/crispr-tokens.css", type: "registry:style" }],
  },
  {
    name: "cn-utils",
    type: "registry:lib",
    title: "Class Name Utilities",
    category: "shell",
    tier: "free",
    description: "Tailwind class merging helper built on clsx and tailwind-merge.",
    dependencies: ["clsx", "tailwind-merge"],
    registryDependencies: [],
    files: [{ path: "components/crispr/utils.ts", type: "registry:lib" }],
  },
  {
    name: "autonomy-badge",
    type: "registry:component",
    title: "Autonomy Badge",
    category: "oversight",
    tier: "free",
    description: "Standardized L0-L5 autonomy level indicator for agentic workflows.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/AutonomyBadge.tsx", type: "registry:component" }],
  },
  {
    name: "token-cost-pill",
    type: "registry:component",
    title: "Token Cost Pill",
    category: "telemetry",
    tier: "pro",
    description: "Tabular-numeral token usage, cost, and budget ceiling pill with zero layout shift.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/TokenCostPill.tsx", type: "registry:component" }],
  },
  {
    name: "tool-call-card",
    type: "registry:component",
    title: "Tool Call Card",
    category: "telemetry",
    tier: "pro",
    description: "Compact execution card displaying tool call status, latency, cost, and I/O summary.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/ToolCallCard.tsx", type: "registry:component" }],
  },
  {
    name: "audit-ledger-row",
    type: "registry:component",
    title: "Audit Ledger Row",
    category: "compliance",
    tier: "pro",
    description: "Single immutable audit row with actor, action, policy outcome, timestamp, and hash.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/AuditLedgerRow.tsx", type: "registry:component" }],
  },
  {
    name: "ai-disclosure-banner",
    type: "registry:component",
    title: "AI Disclosure Banner",
    category: "compliance",
    tier: "free",
    description: "EU AI Act Article 50 transparency banner marking AI-generated content and human oversight.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/AIDisclosureBanner.tsx", type: "registry:component" }],
  },
  {
    name: "status-pill",
    type: "registry:component",
    title: "Status Pill",
    category: "telemetry",
    tier: "pro",
    description: "Semantic governance status indicator using Crisp UI contrast-verified surface tokens.",
    dependencies: [],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/StatusPill.tsx", type: "registry:component" }],
  },
  {
    name: "confidence-meter",
    type: "registry:component",
    title: "Confidence Meter",
    category: "telemetry",
    tier: "pro",
    description: "Determinate confidence bar with tabular percentage readout and threshold tones.",
    dependencies: [],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/ConfidenceMeter.tsx", type: "registry:component" }],
  },
  {
    name: "metric-card",
    type: "registry:component",
    title: "Metric Card",
    category: "telemetry",
    tier: "pro",
    description: "KPI tile with tabular numeral formatting, delta badge, and hairline border.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/MetricCard.tsx", type: "registry:component" }],
  },
  {
    name: "empty-state",
    type: "registry:component",
    title: "Empty State",
    category: "shell",
    tier: "free",
    description: "Crisp empty-surface placeholder with icon slot, concise copy, and primary action.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/EmptyState.tsx", type: "registry:component" }],
  },
  {
    name: "icon-rail",
    type: "registry:component",
    title: "Icon Rail",
    category: "shell",
    tier: "pro",
    description: "High-contrast 53px slate primary navigation rail with active cyan indicator.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/IconRail.tsx", type: "registry:component" }],
  },
  {
    name: "resizable-splitter",
    type: "registry:component",
    title: "Resizable Splitter",
    category: "shell",
    tier: "pro",
    description: "Keyboard-accessible pane divider with role=separator and aria-orientation support.",
    dependencies: [],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/ResizableSplitter.tsx", type: "registry:component" }],
  },
  {
    name: "theme-toggle",
    type: "registry:component",
    title: "Theme Toggle",
    category: "shell",
    tier: "free",
    description: "Accessible switcher between Crisp Day light and Precision Night dark themes.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/ThemeToggle.tsx", type: "registry:component" }],
  },
  {
    name: "inline-diff",
    type: "registry:component",
    title: "Inline Diff",
    category: "oversight",
    tier: "pro",
    description: "Compact before/after field diff strip for reviewing proposed mutations.",
    dependencies: [],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/InlineDiff.tsx", type: "registry:component" }],
  },
  {
    name: "citation-chip",
    type: "registry:component",
    title: "Citation Chip",
    category: "compliance",
    tier: "pro",
    description: "Inline provenance chip linking agent assertions to source records.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/CitationChip.tsx", type: "registry:component" }],
  },
  {
    name: "reasoning-disclosure",
    type: "registry:component",
    title: "Reasoning Disclosure",
    category: "compliance",
    tier: "pro",
    description: "Collapsible panel exposing model rationale, constraints, and cited evidence.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/ReasoningDisclosure.tsx", type: "registry:component" }],
  },
  {
    name: "trace-step",
    type: "registry:component",
    title: "Trace Step",
    category: "telemetry",
    tier: "pro",
    description: "Individual timeline node representing a step inside an agent execution trace.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/TraceStep.tsx", type: "registry:component" }],
  },
  {
    name: "prompt-composer",
    type: "registry:component",
    title: "Prompt Composer",
    category: "shell",
    tier: "pro",
    description: "Structured command input with keyboard submission and context attachment slots.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/PromptComposer.tsx", type: "registry:component" }],
  },
  {
    name: "approval-diff-gate",
    type: "registry:component",
    title: "Approval Diff Gate",
    category: "oversight",
    tier: "pro",
    description:
      "Human-in-the-loop approval gate with before/after diffs, risk tier, cost estimate, and rejection rationale.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils", "autonomy-badge"],
    files: [{ path: "components/crispr/ApprovalDiffGate.tsx", type: "registry:component" }],
  },
  {
    name: "global-circuit-breaker",
    type: "registry:component",
    title: "Global Circuit Breaker",
    category: "oversight",
    tier: "pro",
    description:
      "Emergency kill switch halting active agent runs with operator attribution and confirmed reset.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/GlobalCircuitBreaker.tsx", type: "registry:component" }],
  },
  {
    name: "agentic-shell",
    type: "registry:component",
    title: "Agentic Shell",
    category: "shell",
    tier: "pro",
    description:
      "Three-pane governed workspace shell combining 53px Icon Rail, collapsible Workbar, canvas, and Inspector.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils", "icon-rail", "resizable-splitter"],
    files: [{ path: "components/crispr/AgenticShell.tsx", type: "registry:component" }],
  },
  {
    name: "workbar",
    type: "registry:component",
    title: "Workbar",
    category: "shell",
    tier: "pro",
    description:
      "Resizable 240px left navigation drawer with filterable queues, threads, and active run status.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/Workbar.tsx", type: "registry:component" }],
  },
  {
    name: "inspector-panel",
    type: "registry:component",
    title: "Inspector Panel",
    category: "shell",
    tier: "pro",
    description:
      "Resizable 280px right inspector displaying policy context, token spend, and audit details.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils", "token-cost-pill"],
    files: [{ path: "components/crispr/InspectorPanel.tsx", type: "registry:component" }],
  },
  {
    name: "register-table",
    type: "registry:component",
    title: "Register Table",
    category: "data",
    tier: "pro",
    description:
      "High-density governance and operations register table with sorting, filtering, and tabular alignment.",
    dependencies: ["lucide-react"],
    registryDependencies: ["cn-utils"],
    files: [{ path: "components/crispr/RegisterTable.tsx", type: "registry:component" }],
  },
  {
    name: "agentic-command-workspace",
    type: "registry:block",
    title: "Agentic Command Workspace",
    category: "workspace",
    tier: "pro",
    description:
      "Full command center workspace uniting fleet controls, kill switch, live runs, and inspector.",
    dependencies: ["lucide-react"],
    registryDependencies: ["agentic-shell", "global-circuit-breaker", "tool-call-card"],
    files: [{ path: "components/crispr/workspaces/AgenticCommandWorkspace.tsx", type: "registry:block" }],
  },
  {
    name: "approval-queue-workspace",
    type: "registry:block",
    title: "Approval Queue Workspace",
    category: "workspace",
    tier: "pro",
    description:
      "HITL review workspace combining escalation inbox, ApprovalDiffGate, and decision log.",
    dependencies: ["lucide-react"],
    registryDependencies: ["agentic-shell", "approval-diff-gate", "audit-ledger-row"],
    files: [{ path: "components/crispr/workspaces/ApprovalQueueWorkspace.tsx", type: "registry:block" }],
  },
  {
    name: "audit-compliance-workspace",
    type: "registry:block",
    title: "Audit & Compliance Workspace",
    category: "workspace",
    tier: "pro",
    description:
      "Compliance console pairing EU AI Act Art. 50 disclosure, register table, and immutable ledger.",
    dependencies: ["lucide-react"],
    registryDependencies: ["agentic-shell", "ai-disclosure-banner", "register-table"],
    files: [{ path: "components/crispr/workspaces/AuditComplianceWorkspace.tsx", type: "registry:block" }],
  },
  {
    name: "telemetry-observability-workspace",
    type: "registry:block",
    title: "Telemetry & Observability Workspace",
    category: "workspace",
    tier: "pro",
    description:
      "Run observability workspace tracking token burn, tool latency, errors, and trace timelines.",
    dependencies: ["lucide-react"],
    registryDependencies: ["agentic-shell", "token-cost-pill", "tool-call-card"],
    files: [
      {
        path: "components/crispr/workspaces/TelemetryObservabilityWorkspace.tsx",
        type: "registry:block",
      },
    ],
  },
  {
    name: "policy-governance-workspace",
    type: "registry:block",
    title: "Policy & Governance Workspace",
    category: "workspace",
    tier: "pro",
    description:
      "Policy management workspace for autonomy tiers, spend caps, and tool allowlists.",
    dependencies: ["lucide-react"],
    registryDependencies: ["agentic-shell", "autonomy-badge", "register-table"],
    files: [{ path: "components/crispr/workspaces/PolicyGovernanceWorkspace.tsx", type: "registry:block" }],
  },
  {
    name: "operations-register-workspace",
    type: "registry:block",
    title: "Operations Register Workspace",
    category: "workspace",
    tier: "pro",
    description:
      "Enterprise operational register combining high-density tables, detail inspector, and filters.",
    dependencies: ["lucide-react"],
    registryDependencies: ["agentic-shell", "register-table", "inspector-panel"],
    files: [
      {
        path: "components/crispr/workspaces/OperationsRegisterWorkspace.tsx",
        type: "registry:block",
      },
    ],
  },
];

export const A2UI_CATALOG_ENTRIES: Record<string, A2UICatalogEntry> = {
  ApprovalDiffGate: {
    component: "ApprovalDiffGate",
    slug: "approval-diff-gate",
    tier: "pro",
    category: "oversight",
    description:
      "Human-in-the-loop approval card presenting structured before/after diffs, risk level, and cost estimates before destructive or spend-bearing tool execution.",
    jsonSchema: {
      type: "object",
      description: "Props for ApprovalDiffGate.",
      properties: {
        title: { type: "string", minLength: 1, description: "Headline describing the pending action." },
        summary: { type: "string", description: "Short plain-language explanation of the proposed change." },
        actionLabel: { type: "string", description: "Label for the approve button." },
        rejectLabel: { type: "string", description: "Label for the reject button." },
        riskLevel: {
          type: "string",
          enum: ["low", "medium", "high", "critical"],
          description: "Assessed blast-radius risk tier.",
        },
        estimatedCost: { type: "string", description: "Formatted estimated spend impact, e.g. '$18.40'." },
        agentId: { type: "string", description: "Identifier of the requesting agent." },
        toolName: { type: "string", description: "Name of the gated tool invocation." },
        before: { type: "string", description: "Previous serialized value or state snapshot." },
        after: { type: "string", description: "Proposed serialized value or state snapshot." },
        changes: {
          type: "array",
          description: "Structured field-level diff entries.",
          items: {
            type: "object",
            properties: {
              field: { type: "string", description: "Changed field path or label." },
              before: { type: "string", description: "Original field value." },
              after: { type: "string", description: "Proposed field value." },
              kind: { type: "string", enum: ["add", "remove", "modify"], description: "Change type." },
            },
            required: ["field"],
          },
        },
        requiresReasonOnReject: {
          type: "boolean",
          description: "Require human reviewer rationale when rejecting.",
        },
        status: {
          type: "string",
          enum: ["pending", "approved", "rejected", "expired"],
          description: "Current decision status of the gate.",
        },
        rationale: { type: "string", description: "Recorded reviewer note after a decision." },
      },
      required: ["title"],
      additionalProperties: false,
    },
  },
  ToolCallCard: {
    component: "ToolCallCard",
    slug: "tool-call-card",
    tier: "pro",
    category: "telemetry",
    description:
      "Compact telemetry card displaying a single agent tool invocation, lifecycle status, latency, cost, and summarized input/output.",
    jsonSchema: {
      type: "object",
      description: "Props for ToolCallCard.",
      properties: {
        toolName: { type: "string", minLength: 1, description: "Canonical tool identifier." },
        callId: { type: "string", description: "Unique call correlation ID." },
        status: {
          type: "string",
          enum: ["queued", "running", "succeeded", "failed", "awaiting_approval", "halted"],
          description: "Current execution state of the tool call.",
        },
        durationMs: { type: "number", minimum: 0, description: "Elapsed execution time in milliseconds." },
        costUsd: { type: "number", minimum: 0, description: "Estimated USD cost for the call." },
        inputSummary: { type: "string", description: "Concise summary of call arguments." },
        outputSummary: { type: "string", description: "Concise summary of call output." },
        args: { type: "object", description: "Raw structured input arguments." },
        result: { type: "object", description: "Raw structured tool output." },
        errorMessage: { type: "string", description: "Error text when status is failed or halted." },
        timestamp: { type: "string", description: "ISO timestamp of invocation." },
      },
      required: ["toolName", "status"],
      additionalProperties: false,
    },
  },
  AutonomyBadge: {
    component: "AutonomyBadge",
    slug: "autonomy-badge",
    tier: "free",
    category: "oversight",
    description:
      "Standardized L0-L5 autonomy indicator showing how much authority an agent holds over a workflow.",
    jsonSchema: {
      type: "object",
      description: "Props for AutonomyBadge.",
      properties: {
        level: {
          type: "string",
          enum: ["L0", "L1", "L2", "L3", "L4", "L5"],
          description: "Autonomy tier from L0 (manual) to L5 (full autonomous).",
        },
        label: { type: "string", description: "Optional short label override." },
        description: { type: "string", description: "Optional tooltip or explanatory text." },
        compact: { type: "boolean", description: "Render compact badge density." },
      },
      required: ["level"],
      additionalProperties: false,
    },
  },
  AuditLedgerRow: {
    component: "AuditLedgerRow",
    slug: "audit-ledger-row",
    tier: "pro",
    category: "compliance",
    description:
      "Immutable single-row audit entry capturing actor, action, target, policy outcome, timestamp, and optional cryptographic hash.",
    jsonSchema: {
      type: "object",
      description: "Props for AuditLedgerRow.",
      properties: {
        entryId: { type: "string", minLength: 1, description: "Unique ledger entry ID." },
        timestamp: { type: "string", minLength: 1, description: "ISO 8601 timestamp." },
        actor: { type: "string", minLength: 1, description: "Actor identifier (agent, user, or system)." },
        actorType: {
          type: "string",
          enum: ["agent", "human", "system", "policy"],
          description: "Actor classification.",
        },
        action: { type: "string", minLength: 1, description: "Action verb or event name." },
        target: { type: "string", description: "Resource affected by the action." },
        outcome: {
          type: "string",
          enum: ["allowed", "denied", "approved", "rejected", "halted", "error"],
          description: "Recorded governance outcome.",
        },
        hash: { type: "string", description: "Optional integrity digest for tamper verification." },
        policyRef: { type: "string", description: "Referenced policy rule identifier." },
        costUsd: { type: "number", minimum: 0, description: "Associated cost in USD." },
      },
      required: ["entryId", "timestamp", "actor", "action", "outcome"],
      additionalProperties: false,
    },
  },
  TokenCostPill: {
    component: "TokenCostPill",
    slug: "token-cost-pill",
    tier: "pro",
    category: "telemetry",
    description:
      "Tabular-numeral pill tracking prompt/completion token counts, spend, and optional budget ceiling without layout shift.",
    jsonSchema: {
      type: "object",
      description: "Props for TokenCostPill.",
      properties: {
        inputTokens: { type: "integer", minimum: 0, description: "Prompt token count." },
        outputTokens: { type: "integer", minimum: 0, description: "Completion token count." },
        costUsd: { type: "number", minimum: 0, description: "Calculated run cost in USD." },
        budgetLimitUsd: { type: "number", minimum: 0, description: "Optional USD budget cap." },
        model: { type: "string", description: "Model name used for pricing context." },
        currency: { type: "string", description: "Display currency code (defaults to USD)." },
        compact: { type: "boolean", description: "Render condensed pill layout." },
      },
      required: ["inputTokens", "outputTokens", "costUsd"],
      additionalProperties: false,
    },
  },
  RegisterTable: {
    component: "RegisterTable",
    slug: "register-table",
    tier: "pro",
    category: "data",
    description:
      "High-density governance and operations register table with tabular alignment, explicit column metadata, and accessible markup.",
    jsonSchema: {
      type: "object",
      description: "Props for RegisterTable.",
      properties: {
        title: { type: "string", description: "Optional register heading." },
        columns: {
          type: "array",
          minItems: 1,
          description: "Ordered column definitions.",
          items: {
            type: "object",
            properties: {
              key: { type: "string", description: "Property key inside each row object." },
              label: { type: "string", description: "Visible column header label." },
              align: { type: "string", enum: ["left", "center", "right"], description: "Cell text alignment." },
              mono: { type: "boolean", description: "Use monospace tabular numerals." },
              width: { type: "string", description: "Optional CSS width hint." },
            },
            required: ["key", "label"],
          },
        },
        rows: {
          type: "array",
          description: "Flat scalar rows keyed by column definitions.",
          items: { type: "object", properties: {} },
        },
        emptyMessage: { type: "string", description: "Fallback copy when rows is empty." },
        density: {
          type: "string",
          enum: ["compact", "default", "comfortable"],
          description: "Vertical row density preset.",
        },
        caption: { type: "string", description: "Accessible table caption." },
        searchable: { type: "boolean", description: "Show client-side filter input." },
      },
      required: ["columns", "rows"],
      additionalProperties: false,
    },
  },
  AIDisclosureBanner: {
    component: "AIDisclosureBanner",
    slug: "ai-disclosure-banner",
    tier: "free",
    category: "compliance",
    description:
      "EU AI Act Article 50 transparency banner clearly marking AI-generated content, model provenance, and human oversight contact.",
    jsonSchema: {
      type: "object",
      description: "Props for AIDisclosureBanner.",
      properties: {
        title: { type: "string", description: "Optional banner title." },
        message: { type: "string", minLength: 1, description: "Clear disclosure statement for end users." },
        modelName: { type: "string", description: "Model identifier generating the output." },
        regulationRef: { type: "string", description: "Regulatory citation, e.g. 'EU AI Act Art. 50'." },
        severity: {
          type: "string",
          enum: ["info", "notice", "warning"],
          description: "Visual prominence level.",
        },
        transparencyUrl: { type: "string", format: "uri", description: "Link to system card or policy page." },
        dismissible: { type: "boolean", description: "Allow dismissal within session state." },
        humanOversightContact: { type: "string", description: "Escalation contact for human review." },
      },
      required: ["message"],
      additionalProperties: false,
    },
  },
  GlobalCircuitBreaker: {
    component: "GlobalCircuitBreaker",
    slug: "global-circuit-breaker",
    tier: "pro",
    category: "oversight",
    description:
      "Emergency kill-switch control allowing operators to halt all active agent runs immediately and confirm safe resets.",
    jsonSchema: {
      type: "object",
      description: "Props for GlobalCircuitBreaker.",
      properties: {
        state: {
          type: "string",
          enum: ["armed", "tripped", "resetting", "disabled"],
          description: "Operational state of the circuit breaker.",
        },
        activeRuns: { type: "integer", minimum: 0, description: "Count of active agent runs governed by this switch." },
        label: { type: "string", description: "Custom control label." },
        tripReason: { type: "string", description: "Recorded reason when state is tripped." },
        trippedBy: { type: "string", description: "Operator or policy that tripped the breaker." },
        trippedAt: { type: "string", description: "ISO timestamp of last trip event." },
        requireConfirmReset: { type: "boolean", description: "Require explicit confirmation before re-arming." },
      },
      required: ["state"],
      additionalProperties: false,
    },
  },
};

export const CRISPR_UX_SKILL_MD = `# Crispr UI — Agentic UX & Governance Rules

You are building governed, high-density enterprise AI interfaces with **Crispr UI** (\`https://crisprui.dev\`).
Follow these non-negotiable engineering and design rules on every screen you generate or modify.

## 1. Canonical Color & Surface Tokens (\`--cr-*\`)
- Always use Crisp Day (light) / Precision Night (dark) CSS variables from \`tokens.css\`:
  - Surfaces: \`--cr-bg\`, \`--cr-surface\`, \`--cr-surface-2\`, \`--cr-hover\`
  - Borders: \`--cr-border\`, \`--cr-border-strong\` (1px hairlines, never muddy drop shadows)
  - Text hierarchy: \`--cr-text\`, \`--cr-text-2\`, \`--cr-text-3\`
  - Surgical cyan accent: \`--cr-accent\` (\`#0099ad\` light / \`#22d3ee\` dark), \`--cr-accent-hover\`, \`--cr-accent-soft\`, \`--cr-accent-on\`
  - Icon rail: \`--cr-rail-bg\` (\`#0b141c\` / \`#050b10\`), \`--cr-rail-fg\`, \`--cr-rail-active-bg\`, \`--cr-rail-active-fg\`
  - Semantic governance states: \`--cr-success\`, \`--cr-warning\`, \`--cr-danger\`, \`--cr-info\` and matching \`*-bg\` tokens
- Never hardcode raw hex palettes where a \`--cr-*\` token applies.

## 2. Zero AI Slop
- **No purple/indigo/pink gradients** (\`from-purple-*\`, \`via-violet-*\`, \`to-pink-*\`, \`#7c3aed\`, \`#8b5cf6\`).
- **No decorative glowing orbs, floating sparkles, or heavy glassmorphism** (\`backdrop-blur-2xl\`).
- Keep visual hierarchy sharp, calm, and information-dense — like a precision surgical console, not a marketing landing page.
- Pair \`Instrument Sans\` (\`--cr-font-sans\`) with \`IBM Plex Mono\` (\`--cr-font-mono\`) for IDs, hashes, timestamps, latencies, and costs.

## 3. Zero Layout Shift During Streaming
- Lock shell geometry to canonical measurements:
  - \`--cr-rail-w: 53px\`
  - \`--cr-header-h: 53px\`
  - \`--cr-workbar-w: 240px\`
  - \`--cr-inspector-w: 280px\`
- Apply \`font-variant-numeric: tabular-nums\` (\`.cr-tabular\` / \`.cr-mono\`) to **every** token counter, cost figure, duration, and table numeric column.
- Reserve fixed heights or skeleton slots for streaming tool calls, badges, and status chips so rows never jump during live updates.

## 4. Mandatory Human-in-the-Loop (HITL) Governance Rails
- Every destructive, external-write, privilege-escalating, or spend-bearing tool call **must** pass through \`ApprovalDiffGate\` showing:
  - Plain-language intent summary
  - Structured before/after diff (\`changes\`)
  - Blast-radius \`riskLevel\` and \`estimatedCost\`
  - Explicit approve / reject controls (with reviewer rationale on reject for high/critical risk)
- Every workspace hosting autonomous runs **must** expose a persistent \`GlobalCircuitBreaker\` kill switch with active run count and confirmed reset.
- Pair autonomous actions with an explicit \`AutonomyBadge\` (\`L0\`–\`L5\`).

## 5. EU AI Act Article 50 Transparency & Auditability
- Any view displaying AI-generated summaries, classifications, or recommendations must render \`AIDisclosureBanner\` citing \`EU AI Act Art. 50\`, the model provenance, and a human oversight escalation path.
- Log every tool execution, policy decision, approval, rejection, and halt event with \`AuditLedgerRow\` (actor, action, target, outcome, timestamp, policy ref, integrity hash).

## 6. WCAG 2.2 AA Accessibility & Keyboard Ergonomics
- Resizable split panes **must** render \`role="separator"\`, \`aria-orientation="vertical" | "horizontal"\`, \`aria-valuenow\`, \`aria-valuemin\`, \`aria-valuemax\`, and \`tabIndex={0}\` supporting Arrow keys.
- All icon-only buttons require explicit \`aria-label\` text.
- Preserve visible keyboard focus rings using \`--cr-accent\`; never strip outlines without a replacement.
- Alerts, validation errors, and circuit-breaker state transitions must use \`role="alert"\` or \`aria-live\`.

## 7. Crisp Motion & Reduced Motion
- Use canonical easing and timings only:
  - \`--cr-ease: cubic-bezier(0.2, 0, 0, 1)\`
  - \`--cr-duration-fast: 140ms\`
  - \`--cr-duration-base: 220ms\`
- No bouncy springs or looping ambient pulse animations outside genuine active-run indicators. Respect \`prefers-reduced-motion: reduce\`.

## 8. Capability-Locked A2UI Rendering
- Never inject raw LLM output via \`dangerouslySetInnerHTML\`, \`innerHTML\`, \`eval\`, or \`new Function\`.
- Render declarative agent surfaces exclusively through \`AgentSurfaceRenderer\` (\`@crisprui/schemas\`) with an explicit host component allowlist and Zod validation.

## Quick Links
- Docs & Registry: \`https://crisprui.dev\`
- Commercial Pro License: \`https://crisprui.com\`
- CLI / MCP Installer: \`https://crisprui.sh\`
`;

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

export function resolveLocalRegistryDir(): string | null {
  const currentFile = fileURLToPath(import.meta.url);
  const currentDir = path.dirname(currentFile);
  const candidates = [
    path.resolve(currentDir, "../../registry/dist/r"),
    path.resolve(process.cwd(), "packages/registry/dist/r"),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "index.json"))) {
      return dir;
    }
  }
  return null;
}

export function loadRegistryIndex(): LoadedRegistryIndex {
  const registryDir = resolveLocalRegistryDir();
  if (registryDir) {
    try {
      const raw = fs.readFileSync(path.join(registryDir, "index.json"), "utf8");
      const parsed = JSON.parse(raw) as { items?: RegistryIndexItem[] };
      if (Array.isArray(parsed.items) && parsed.items.length > 0) {
        return {
          source: "local-registry",
          items: parsed.items,
          registryDir,
        };
      }
    } catch {
      // Fall back cleanly to static baseline catalog
    }
  }

  return {
    source: "baseline-catalog",
    items: BASELINE_CATALOG,
    registryDir,
  };
}

export function loadLocalRegistryItem(slug: string): RegistryItemPayload | null {
  if (!isValidSlug(slug)) return null;
  const registryDir = resolveLocalRegistryDir();
  if (!registryDir) return null;
  const target = path.join(registryDir, `${slug}.json`);
  if (!fs.existsSync(target)) return null;
  try {
    const raw = fs.readFileSync(target, "utf8");
    return JSON.parse(raw) as RegistryItemPayload;
  } catch {
    return null;
  }
}
