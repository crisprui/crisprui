#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import {
  A2UI_CATALOG_ENTRIES,
  COMMERCIAL_URL,
  CRISPR_UX_SKILL_MD,
  CRISPR_VERSION,
  DOCS_URL,
  INDUSTRY_COMPLIANCE_PACKS,
  INDUSTRY_COMPLIANCE_PACK_IDS,
  type IndustryCompliancePack,
  type IndustryCompliancePackId,
  REGISTRY_BASE_URL,
  type RegistryItemPayload,
  isValidSlug,
  loadLocalRegistryItem,
  loadRegistryIndex,
} from "./catalog.js";

const SUPPORTED_PROTOCOL_VERSION = "2024-11-05";
const SKILL_URI = "skill://crispr-ux-rules";
const LICENSE_VERIFY_URL = `${COMMERCIAL_URL}/api/license/verify`;
const CHECKOUT_URL = `${COMMERCIAL_URL}/#pricing`;
const VERIFY_TIMEOUT_MS = 5000;

const FREE_SLUGS = new Set([
  "tokens",
  "cn-utils",
  "button",
  "badge",
  "panel",
  "tabs",
  "empty-state",
  "theme-toggle",
  "banner-alert",
  "command-keycap",
  "autonomy-badge",
  "ai-disclosure-banner",
]);

function resolveMcpLicenseKey(argKey: unknown): string | null {
  if (typeof argKey === "string" && argKey.trim()) {
    return argKey.trim();
  }
  const envKey = process.env.CRISPRUI_LICENSE_KEY?.trim();
  if (envKey) {
    return envKey;
  }
  const licensePath = path.join(os.homedir(), ".crisprui", "license");
  if (fs.existsSync(licensePath)) {
    try {
      const fileKey = fs.readFileSync(licensePath, "utf8").trim();
      if (fileKey) return fileKey;
    } catch {
      return null;
    }
  }
  return null;
}

function isLocalDevMode(): boolean {
  return process.env.CRISPRUI_LOCAL_DEV === "1" || process.argv.includes("--local-dev");
}

async function verifyMcpLicenseKey(
  licenseKey: string,
): Promise<{ ok: boolean; reason?: "invalid" | "unavailable"; detail?: string; plan?: string }> {
  try {
    const response = await fetch(LICENSE_VERIFY_URL, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${licenseKey}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
    });

    const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
    let data: Record<string, unknown> | null = null;
    try {
      const text = await response.text();
      if (text) {
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          data = parsed as Record<string, unknown>;
        }
      }
    } catch {
      data = null;
    }

    if (response.ok) {
      if (!contentType.includes("json") || !data) {
        return {
          ok: false,
          reason: "unavailable",
          detail: "License verification endpoint returned a non-JSON response.",
        };
      }
      if (data.valid === false || data.ok === false) {
        return {
          ok: false,
          reason: "invalid",
          detail:
            typeof data.message === "string"
              ? data.message
              : typeof data.error === "string"
                ? data.error
                : "License key rejected.",
        };
      }
      if (data.valid === true || data.ok === true || data.active === true) {
        const plan =
          typeof data.plan === "string"
            ? data.plan
            : typeof data.tier === "string"
              ? data.tier
              : undefined;
        return { ok: true, plan };
      }
      return {
        ok: false,
        reason: "invalid",
        detail: "License verification response did not confirm an active license.",
      };
    }

    if (response.status === 401 || response.status === 402 || response.status === 403) {
      return {
        ok: false,
        reason: "invalid",
        detail: `HTTP ${response.status}`,
      };
    }

    return {
      ok: false,
      reason: "unavailable",
      detail: `HTTP ${response.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      reason: "unavailable",
      detail: err instanceof Error ? err.message : String(err),
    };
  }
}

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

export interface AuditFinding {
  id: string;
  severity: "critical" | "high" | "medium" | "low";
  category:
    | "kill-switch"
    | "approval-gate"
    | "ai-disclosure"
    | "visual-slop"
    | "accessibility"
    | "security"
    | "layout-shift"
    | "industry-compliance";
  message: string;
  evidence?: string;
  recommendation: string;
  recommendedSlugs: string[];
  regulationRef?: string;
  industryPack?: IndustryCompliancePackId;
}

export interface IndustryRuleCheck {
  id: string;
  regulationRef: string;
  title: string;
  status: "pass" | "finding" | "not_applicable";
  recommendedSlugs: string[];
}

export interface RecommendedControlMeta {
  slug: string;
  title: string;
  tier: "free" | "pro";
  category: string;
}

export interface AuditAgentUxResult {
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  findingCount: number;
  summary: string;
  findings: AuditFinding[];
  recommendedSlugs: string[];
  skillResource: string;
  industryPack: {
    id: IndustryCompliancePackId;
    name: string;
    shortName: string;
    industry: string;
    regulationRef: string;
    retentionYears: number;
    defaultResidency: string;
    jurisdictions: string[];
    summary: string;
    keyDates?: { label: string; date: string; reference: string }[];
    checks: IndustryRuleCheck[];
    recommendedControls: RecommendedControlMeta[];
  } | null;
  availableIndustryPacks: readonly IndustryCompliancePackId[];
}

const TOOL_DEFINITIONS = [
  {
    name: "search_components",
    description:
      "Search the Crispr UI component, token, composable module, single-page template, and workspace registry by keyword, category, or tier (free/pro).",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Search keywords (e.g. 'approval diff', 'auth sso', 'command palette', 'audit table').",
        },
        category: {
          type: "string",
          enum: ["tokens", "shell", "oversight", "compliance", "telemetry", "data", "module", "page", "workspace"],
          description: "Optional category filter.",
        },
        tier: {
          type: "string",
          enum: ["free", "pro"],
          description: "Optional licensing tier filter.",
        },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "install_component",
    description:
      "Retrieve registry file contents and installation instructions for a Crispr UI component or workspace slug.",
    inputSchema: {
      type: "object",
      properties: {
        slug: {
          type: "string",
          description: "Kebab-case registry slug (e.g. 'approval-diff-gate', 'tokens').",
        },
        licenseKey: {
          type: "string",
          description:
            "Optional Crispr UI Pro license key for commercial pro blocks (falls back to CRISPRUI_LICENSE_KEY or ~/.crisprui/license).",
        },
      },
      required: ["slug"],
      additionalProperties: false,
    },
  },
  {
    name: "get_a2ui_catalog",
    description:
      "Return declarative A2UI v1.0 JSON Schema descriptors for whitelisted Crispr UI components.",
    inputSchema: {
      type: "object",
      properties: {
        components: {
          type: "array",
          items: { type: "string" },
          description: "Optional list of A2UI component names. Omit to return all 8 whitelisted components.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "audit_agent_ux",
    description:
      "Audit TSX/JSX agent UI code for missing governance rails (kill switch, HITL approval diffs, EU AI Act Art. 50 disclosure), AI-slop gradients, accessibility gaps, unsafe HTML injection, and optional industry compliance pack rules (8 packs). Never leaks Pro source.",
    inputSchema: {
      type: "object",
      properties: {
        code: {
          type: "string",
          description: "TSX or JSX source code to inspect.",
        },
        industry: {
          type: "string",
          enum: [...INDUSTRY_COMPLIANCE_PACK_IDS],
          description:
            "Optional industry compliance pack ID to append sector-specific rules and recommended Crispr UI controls.",
        },
      },
      required: ["code"],
      additionalProperties: false,
    },
  },
];

function handleSearchComponents(args: Record<string, unknown>) {
  const query = typeof args.query === "string" ? args.query.trim().toLowerCase() : "";
  const category = typeof args.category === "string" ? args.category.trim().toLowerCase() : undefined;
  const tier = typeof args.tier === "string" ? args.tier.trim().toLowerCase() : undefined;

  const { source, items } = loadRegistryIndex();
  const terms = query.split(/\s+/).filter(Boolean);

  const scored = items
    .filter((item) => {
      if (category && item.category !== category) return false;
      if (tier && item.tier !== tier) return false;
      return true;
    })
    .map((item) => {
      if (terms.length === 0) return { item, score: 1 };
      const haystack = `${item.name} ${item.title} ${item.category} ${item.tier} ${item.description}`.toLowerCase();
      let score = 0;
      for (const term of terms) {
        if (item.name === term) score += 10;
        else if (item.name.includes(term)) score += 6;
        if (item.title.toLowerCase().includes(term)) score += 5;
        if (item.category.toLowerCase().includes(term)) score += 3;
        if (haystack.includes(term)) score += 2;
      }
      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name))
    .map((entry) => entry.item);

  return {
    source,
    query,
    totalMatches: scored.length,
    results: scored,
  };
}

async function handleInstallComponent(args: Record<string, unknown>) {
  const slug = typeof args.slug === "string" ? args.slug.trim().toLowerCase() : "";
  const licenseKey = resolveMcpLicenseKey(args.licenseKey);
  const localDev = isLocalDevMode();

  if (!isValidSlug(slug)) {
    return {
      isError: true,
      payload: {
        error: `Invalid slug "${slug}". Use lowercase kebab-case identifiers (e.g. "token-cost-pill").`,
      },
    };
  }

  const localItem = loadLocalRegistryItem(slug);
  const { items, source } = loadRegistryIndex();
  const meta = localItem ?? items.find((item) => item.name === slug);

  if (!meta) {
    return {
      isError: true,
      payload: {
        error: `Component "${slug}" was not found in the Crispr UI registry.`,
        hint: "Call search_components to inspect available slugs.",
      },
    };
  }

  const isPro = meta.tier === "pro" || !FREE_SLUGS.has(slug);
  const cliCommand = `npx crisprui add ${slug}`;
  const registryUrl = `${REGISTRY_BASE_URL}/${slug}.json`;

  if (isPro && !(localDev && localItem)) {
    if (!licenseKey) {
      return {
        isError: false,
        payload: {
          locked: true,
          error: "pro_license_required",
          slug: meta.name,
          tier: "pro",
          checkoutUrl: CHECKOUT_URL,
          hint: "Pass licenseKey or run `npx crisprui auth <your-license-key>`.",
        },
      };
    }

    const verification = await verifyMcpLicenseKey(licenseKey);
    if (!verification.ok) {
      if (verification.reason === "invalid") {
        return {
          isError: false,
          payload: {
            locked: true,
            error: "invalid_license_key",
            slug: meta.name,
            tier: "pro",
            checkoutUrl: CHECKOUT_URL,
            hint: "License key was rejected. Verify it or run `npx crisprui auth <your-license-key>`.",
          },
        };
      }
      return {
        isError: false,
        payload: {
          locked: true,
          error: "license_verification_unavailable",
          slug: meta.name,
          tier: "pro",
          checkoutUrl: CHECKOUT_URL,
          detail: verification.detail,
          hint: "Could not reach https://crisprui.com/api/license/verify. Check network connectivity and retry.",
        },
      };
    }

    if (localItem) {
      return {
        isError: false,
        payload: {
          slug: localItem.name,
          title: localItem.title,
          tier: localItem.tier,
          category: localItem.category,
          description: localItem.description,
          source: "local-registry",
          cliCommand,
          registryUrl,
          dependencies: localItem.dependencies,
          registryDependencies: localItem.registryDependencies,
          accessNote: `Pro license verified${verification.plan ? ` (${verification.plan})` : ""}.`,
          files: localItem.files,
        },
      };
    }

    try {
      const response = await fetch(registryUrl, {
        headers: {
          Authorization: `Bearer ${licenseKey}`,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
      });
      if (response.status === 401 || response.status === 402 || response.status === 403) {
        return {
          isError: false,
          payload: {
            locked: true,
            error: "invalid_license_key",
            slug: meta.name,
            tier: "pro",
            checkoutUrl: CHECKOUT_URL,
            hint: "License key is not authorized for this registry item.",
          },
        };
      }
      if (response.ok) {
        const remoteItem = (await response.json()) as RegistryItemPayload;
        return {
          isError: false,
          payload: {
            slug: remoteItem.name,
            title: remoteItem.title,
            tier: remoteItem.tier,
            category: remoteItem.category,
            description: remoteItem.description,
            source: registryUrl,
            cliCommand,
            registryUrl,
            dependencies: remoteItem.dependencies,
            registryDependencies: remoteItem.registryDependencies,
            accessNote: `Pro license verified${verification.plan ? ` (${verification.plan})` : ""}.`,
            files: remoteItem.files,
          },
        };
      }
    } catch {
      // Fall through to safe metadata-only response without leaking source
    }

    return {
      isError: false,
      payload: {
        slug: meta.name,
        title: meta.title,
        tier: meta.tier,
        category: meta.category,
        description: meta.description,
        source,
        cliCommand,
        registryUrl,
        dependencies: meta.dependencies,
        registryDependencies: meta.registryDependencies,
        accessNote: `Pro license verified, but remote item could not be fetched from ${registryUrl}. Run "${cliCommand}".`,
      },
    };
  }

  if (localItem) {
    return {
      isError: false,
      payload: {
        slug: localItem.name,
        title: localItem.title,
        tier: localItem.tier,
        category: localItem.category,
        description: localItem.description,
        source: "local-registry",
        cliCommand,
        registryUrl,
        dependencies: localItem.dependencies,
        registryDependencies: localItem.registryDependencies,
        accessNote: isPro
          ? "Local maintainer dev mode enabled (CRISPRUI_LOCAL_DEV=1 / --local-dev). Commercial production use requires a Pro license."
          : "MIT open-source component.",
        files: localItem.files,
      },
    };
  }

  return {
    isError: false,
    payload: {
      slug: meta.name,
      title: meta.title,
      tier: meta.tier,
      category: meta.category,
      description: meta.description,
      source,
      cliCommand,
      registryUrl,
      dependencies: meta.dependencies,
      registryDependencies: meta.registryDependencies,
      accessNote: `Registry JSON not yet built locally. Run "${cliCommand}" or fetch ${registryUrl} (docs: ${DOCS_URL}).`,
      files: meta.files,
    },
  };
}

function handleGetA2UICatalog(args: Record<string, unknown>) {
  const requested = Array.isArray(args.components)
    ? args.components.filter((c): c is string => typeof c === "string")
    : null;

  const available = Object.keys(A2UI_CATALOG_ENTRIES);

  if (!requested || requested.length === 0) {
    return {
      spec: "A2UI",
      version: "1.0",
      totalComponents: available.length,
      components: A2UI_CATALOG_ENTRIES,
    };
  }

  const matched: Record<string, unknown> = {};
  const unknown: string[] = [];

  for (const name of requested) {
    if (Object.prototype.hasOwnProperty.call(A2UI_CATALOG_ENTRIES, name)) {
      matched[name] = A2UI_CATALOG_ENTRIES[name];
    } else {
      unknown.push(name);
    }
  }

  return {
    spec: "A2UI",
    version: "1.0",
    totalComponents: Object.keys(matched).length,
    components: matched,
    ...(unknown.length > 0 ? { unknownComponents: unknown, availableComponents: available } : {}),
  };
}

function firstMatchSnippet(code: string, regex: RegExp): string | undefined {
  const match = regex.exec(code);
  if (!match) return undefined;
  return match[0].replace(/\s+/g, " ").trim().slice(0, 96);
}

export function resolveIndustryPack(raw?: string | null): IndustryCompliancePack | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (Object.prototype.hasOwnProperty.call(INDUSTRY_COMPLIANCE_PACKS, normalized)) {
    return INDUSTRY_COMPLIANCE_PACKS[normalized as IndustryCompliancePackId];
  }
  return null;
}

export function auditAgentUxCode(
  code: string,
  industryPackId?: IndustryCompliancePackId | null,
): AuditAgentUxResult {
  const findings: AuditFinding[] = [];

  // 1. Unsafe raw HTML / dynamic code execution
  const unsafeHtmlRegex = /dangerouslySetInnerHTML|\.innerHTML\s*=|\bdocument\.write\s*\(|\beval\s*\(|new\s+Function\s*\(/;
  if (unsafeHtmlRegex.test(code)) {
    findings.push({
      id: "unsafe-raw-html",
      severity: "critical",
      category: "security",
      message: "Detected unguarded raw HTML injection or dynamic code execution.",
      evidence: firstMatchSnippet(code, unsafeHtmlRegex),
      recommendation:
        "Remove dangerouslySetInnerHTML/innerHTML/eval and render agent payloads through AgentSurfaceRenderer with an explicit allowlist.",
      recommendedSlugs: ["tool-call-card", "ai-disclosure-banner"],
    });
  }

  // 2. Destructive or spend-bearing action without HITL approval gate
  const riskyActionRegex =
    /\b(?:delete|dropTable|dropDatabase|truncate|refund|charge|transferFunds|wireTransfer|sendEmail|deployProd|executeTool|terminate)\w*\b|stripe\.(?:charges|refunds)|rm\s+-rf/i;
  const hasApprovalGate =
    /\b(ApprovalDiffGate|approval-diff-gate|requestApproval|requireApproval|confirmModal|ApprovalGate)\b/i.test(code);
  if (riskyActionRegex.test(code) && !hasApprovalGate) {
    findings.push({
      id: "missing-approval-gate",
      severity: "critical",
      category: "approval-gate",
      message:
        "Code references destructive, external-write, or spend-bearing actions without a human-in-the-loop approval gate.",
      evidence: firstMatchSnippet(code, riskyActionRegex),
      recommendation:
        "Wrap high-risk mutations with ApprovalDiffGate showing before/after diffs, risk level, and estimated cost prior to execution.",
      recommendedSlugs: ["approval-diff-gate", "autonomy-badge", "audit-ledger-row"],
    });
  }

  // 3. Autonomous/agentic runs without kill switch / circuit breaker
  const agenticRunRegex =
    /\b(agent|runAgent|autonomous|orchestrat\w*|toolCall|activeRuns|workflowRun|executeRun|useAgent)\b/i;
  const hasCircuitBreaker =
    /\b(GlobalCircuitBreaker|global-circuit-breaker|circuitBreaker|killSwitch|emergencyStop|haltAll)\b/i.test(code);
  if (agenticRunRegex.test(code) && !hasCircuitBreaker) {
    findings.push({
      id: "missing-circuit-breaker",
      severity: "high",
      category: "kill-switch",
      message: "Agentic workflow UI appears to lack an emergency kill switch / global circuit breaker.",
      evidence: firstMatchSnippet(code, agenticRunRegex),
      recommendation:
        "Mount GlobalCircuitBreaker in persistent chrome so operators can halt active runs immediately and confirm resets.",
      recommendedSlugs: ["global-circuit-breaker", "agentic-shell"],
    });
  }

  // 4. EU AI Act Article 50 disclosure missing on AI-generated output UI
  const aiOutputRegex =
    /\b(assistantMessage|aiGenerated|llmResponse|modelOutput|completionText|agentResponse|aiSummary|chatMessage|streamingText)\b/i;
  const hasDisclosure =
    /\b(AIDisclosureBanner|ai-disclosure-banner|Article\s*50|Art\.\s*50|AI-generated|generated by AI)\b/i.test(code);
  if (aiOutputRegex.test(code) && !hasDisclosure) {
    findings.push({
      id: "missing-ai-disclosure",
      severity: "high",
      category: "ai-disclosure",
      message:
        "UI renders AI-generated content without an EU AI Act Article 50 transparency disclosure banner.",
      evidence: firstMatchSnippet(code, aiOutputRegex),
      recommendation:
        "Display AIDisclosureBanner stating model provenance, regulatory reference (EU AI Act Art. 50), and human oversight contact.",
      recommendedSlugs: ["ai-disclosure-banner", "citation-chip"],
    });
  }

  // 5. Hardcoded purple/violet/pink gradients & AI-slop aesthetics
  const slopRegex =
    /(?:from|via|to)-(?:purple|violet|fuchsia|pink|indigo)-\d{2,3}|#(?:7c3aed|8b5cf6|a855f7|9333ea|6366f1|c084fc|ec4899)\b|backdrop-blur-(?:2xl|3xl)/i;
  if (slopRegex.test(code)) {
    findings.push({
      id: "ai-slop-styling",
      severity: "medium",
      category: "visual-slop",
      message:
        "Detected hardcoded purple/indigo/pink gradient or excessive glassmorphism styling instead of Crisp UI tokens.",
      evidence: firstMatchSnippet(code, slopRegex),
      recommendation:
        "Replace decorative gradients with canonical --cr-* surface, border, and surgical cyan (--cr-accent) tokens.",
      recommendedSlugs: ["tokens", "agentic-shell"],
    });
  }

  // 6. Resizable split pane missing keyboard separator semantics
  const resizerRegex = /\b(resize|resizer|splitPane|splitter|onPointerDown|col-resize|row-resize)\b/i;
  const hasSeparatorSemantics = /role\s*=\s*["']separator["']/.test(code);
  if (resizerRegex.test(code) && !hasSeparatorSemantics) {
    findings.push({
      id: "missing-separator-semantics",
      severity: "medium",
      category: "accessibility",
      message:
        "Resizable pane logic found without WCAG keyboard role=\"separator\" and orientation metadata.",
      evidence: firstMatchSnippet(code, resizerRegex),
      recommendation:
        "Use ResizableSplitter with role=\"separator\", aria-orientation, aria-valuenow, tabIndex={0}, and Arrow-key handlers.",
      recommendedSlugs: ["resizable-splitter", "agentic-shell"],
    });
  }

  // 7. Icon-only buttons missing aria-label
  const iconButtonRegex = /<button(?![^>]*\baria-label\s*=)[^>]*>\s*<[A-Z][A-Za-z0-9]*[^>]*\/>\s*<\/button>/;
  if (iconButtonRegex.test(code)) {
    findings.push({
      id: "missing-icon-button-aria-label",
      severity: "medium",
      category: "accessibility",
      message: "Icon-only <button> detected without an explicit aria-label attribute.",
      evidence: firstMatchSnippet(code, iconButtonRegex),
      recommendation: "Add a descriptive aria-label to every icon-only interactive button.",
      recommendedSlugs: ["icon-rail"],
    });
  }

  // 8. Token/cost counters without tabular numerals
  const costCounterRegex = /\b(costUsd|totalCost|tokenCount|inputTokens|outputTokens|latencyMs|durationMs)\b/;
  const hasTabularNums = /\b(tabular-nums|cr-tabular|cr-mono|font-variant-numeric)\b/.test(code);
  if (costCounterRegex.test(code) && !hasTabularNums) {
    findings.push({
      id: "missing-tabular-numerals",
      severity: "low",
      category: "layout-shift",
      message:
        "Streaming token, latency, or cost readouts lack tabular-numeral styling, risking horizontal layout jitter.",
      evidence: firstMatchSnippet(code, costCounterRegex),
      recommendation:
        "Apply .cr-tabular / .cr-mono (font-variant-numeric: tabular-nums) or render TokenCostPill.",
      recommendedSlugs: ["token-cost-pill", "metric-card"],
    });
  }

  // 9. Optional industry compliance pack rules
  let industryPackMeta: AuditAgentUxResult["industryPack"] = null;
  const pack = industryPackId ? INDUSTRY_COMPLIANCE_PACKS[industryPackId] : null;
  if (pack) {
    const checks: IndustryRuleCheck[] = [];
    for (const rule of pack.auditRules) {
      const triggerRegex = new RegExp(rule.triggerPattern, "i");
      const passRegex = new RegExp(rule.passPattern, "i");
      if (!triggerRegex.test(code)) {
        checks.push({
          id: rule.id,
          regulationRef: rule.regulationRef,
          title: rule.title,
          status: "not_applicable",
          recommendedSlugs: rule.recommendedSlugs,
        });
        continue;
      }
      if (passRegex.test(code)) {
        checks.push({
          id: rule.id,
          regulationRef: rule.regulationRef,
          title: rule.title,
          status: "pass",
          recommendedSlugs: rule.recommendedSlugs,
        });
        continue;
      }
      checks.push({
        id: rule.id,
        regulationRef: rule.regulationRef,
        title: rule.title,
        status: "finding",
        recommendedSlugs: rule.recommendedSlugs,
      });
      findings.push({
        id: rule.id,
        severity: rule.severity,
        category: "industry-compliance",
        message: `[${pack.shortName} · ${rule.regulationRef}] ${rule.title}.`,
        evidence: firstMatchSnippet(code, triggerRegex),
        recommendation: rule.recommendation,
        recommendedSlugs: rule.recommendedSlugs,
        regulationRef: rule.regulationRef,
        industryPack: pack.id,
      });
    }

    const { items } = loadRegistryIndex();
    const indexBySlug = new Map(items.map((item) => [item.name, item]));
    const recommendedControls: RecommendedControlMeta[] = pack.recommendedSlugs.map((slug) => {
      const item = indexBySlug.get(slug);
      return {
        slug,
        title: item?.title ?? slug,
        tier: item?.tier ?? "pro",
        category: item?.category ?? "compliance",
      };
    });

    industryPackMeta = {
      id: pack.id,
      name: pack.name,
      shortName: pack.shortName,
      industry: pack.industry,
      regulationRef: pack.regulationRef,
      retentionYears: pack.retentionYears,
      defaultResidency: pack.defaultResidency,
      jurisdictions: pack.jurisdictions,
      summary: pack.summary,
      ...(pack.keyDates ? { keyDates: pack.keyDates } : {}),
      checks,
      recommendedControls,
    };
  }

  const penalties: Record<AuditFinding["severity"], number> = {
    critical: 30,
    high: 20,
    medium: 10,
    low: 5,
  };
  const totalPenalty = findings.reduce((sum, f) => sum + penalties[f.severity], 0);
  const score = Math.max(0, 100 - totalPenalty);
  const grade: AuditAgentUxResult["grade"] =
    score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : score >= 40 ? "D" : "F";

  const recommendedSlugs = [
    ...new Set([
      ...findings.flatMap((f) => f.recommendedSlugs),
      ...(pack ? pack.recommendedSlugs : []),
    ]),
  ];

  return {
    score,
    grade,
    findingCount: findings.length,
    summary:
      findings.length === 0
        ? `No obvious governance, AI-slop, accessibility, or safety issues detected${pack ? ` (pack: ${pack.id})` : ""}.`
        : `Found ${findings.length} UX/governance ${findings.length === 1 ? "issue" : "issues"} (score ${score}/100, grade ${grade}${pack ? `, pack: ${pack.id}` : ""}).`,
    findings,
    recommendedSlugs,
    skillResource: SKILL_URI,
    industryPack: industryPackMeta,
    availableIndustryPacks: INDUSTRY_COMPLIANCE_PACK_IDS,
  };
}

function handleAuditAgentUx(args: Record<string, unknown>):
  | { isError: true; payload: Record<string, unknown> }
  | { isError: false; payload: AuditAgentUxResult } {
  const code = typeof args.code === "string" ? args.code : "";
  if (typeof args.industry === "string" && args.industry.trim()) {
    const pack = resolveIndustryPack(args.industry);
    if (!pack) {
      return {
        isError: true,
        payload: {
          error: `Unknown industry compliance pack "${args.industry}".`,
          availableIndustryPacks: INDUSTRY_COMPLIANCE_PACK_IDS,
        },
      };
    }
    return { isError: false, payload: auditAgentUxCode(code, pack.id) };
  }
  return { isError: false, payload: auditAgentUxCode(code, null) };
}

function sendResponse(id: string | number | null, result: unknown) {
  process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id, result })}\n`);
}

function sendError(id: string | number | null, code: number, message: string, data?: unknown) {
  const error: Record<string, unknown> = { code, message };
  if (data !== undefined) error.data = data;
  process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id, error })}\n`);
}

async function handleMessage(rawLine: string): Promise<void> {
  const line = rawLine.trim();
  if (!line) return;

  let msg: JsonRpcRequest;
  try {
    msg = JSON.parse(line) as JsonRpcRequest;
  } catch {
    sendError(null, -32700, "Parse error: invalid JSON");
    return;
  }

  if (!msg || typeof msg !== "object" || typeof msg.method !== "string") {
    if ("id" in msg && msg.id !== undefined) {
      sendError(msg.id ?? null, -32600, "Invalid Request");
    }
    return;
  }

  const isNotification = !Object.prototype.hasOwnProperty.call(msg, "id") || msg.id === undefined;
  const id = msg.id ?? null;
  const params = msg.params && typeof msg.params === "object" ? msg.params : {};

  switch (msg.method) {
    case "initialize": {
      const requestedVersion =
        typeof params.protocolVersion === "string" ? params.protocolVersion : SUPPORTED_PROTOCOL_VERSION;
      const protocolVersion =
        requestedVersion === "2024-11-05" || requestedVersion === "2025-03-26"
          ? requestedVersion
          : SUPPORTED_PROTOCOL_VERSION;
      if (!isNotification) {
        sendResponse(id, {
          protocolVersion,
          capabilities: {
            tools: {},
            resources: {},
          },
          serverInfo: {
            name: "crisprui-mcp",
            version: CRISPR_VERSION,
          },
        });
      }
      return;
    }

    case "notifications/initialized":
    case "notifications/cancelled":
      return;

    case "ping": {
      if (!isNotification) sendResponse(id, {});
      return;
    }

    case "tools/list": {
      if (!isNotification) {
        sendResponse(id, { tools: TOOL_DEFINITIONS });
      }
      return;
    }

    case "tools/call": {
      if (isNotification) return;
      const toolName = typeof params.name === "string" ? params.name : "";
      const args =
        params.arguments && typeof params.arguments === "object"
          ? (params.arguments as Record<string, unknown>)
          : {};

      if (toolName === "search_components") {
        const result = handleSearchComponents(args);
        sendResponse(id, {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        });
        return;
      }

      if (toolName === "install_component") {
        const { isError, payload } = await handleInstallComponent(args);
        sendResponse(id, {
          ...(isError ? { isError: true } : {}),
          content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
        });
        return;
      }

      if (toolName === "get_a2ui_catalog") {
        const result = handleGetA2UICatalog(args);
        sendResponse(id, {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        });
        return;
      }

      if (toolName === "audit_agent_ux") {
        if (typeof args.code !== "string") {
          sendResponse(id, {
            isError: true,
            content: [
              {
                type: "text",
                text: JSON.stringify({ error: "Missing required string parameter: code" }),
              },
            ],
          });
          return;
        }
        const { isError, payload } = handleAuditAgentUx(args);
        sendResponse(id, {
          ...(isError ? { isError: true } : {}),
          content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
        });
        return;
      }

      sendResponse(id, {
        isError: true,
        content: [
          {
            type: "text",
            text: JSON.stringify({
              error: `Unknown tool: ${toolName}`,
              availableTools: TOOL_DEFINITIONS.map((t) => t.name),
            }),
          },
        ],
      });
      return;
    }

    case "resources/list": {
      if (!isNotification) {
        sendResponse(id, {
          resources: [
            {
              uri: SKILL_URI,
              name: "Crispr UI UX Rules",
              description:
                "Opinionated anti-AI-slop design tokens, HITL approval gates, EU AI Act Art. 50 disclosure, and WCAG keyboard rules for AI coding agents.",
              mimeType: "text/markdown",
            },
          ],
        });
      }
      return;
    }

    case "resources/read": {
      if (isNotification) return;
      const uri = typeof params.uri === "string" ? params.uri : "";
      if (uri !== SKILL_URI) {
        sendError(id, -32002, `Resource not found: ${uri}`);
        return;
      }
      sendResponse(id, {
        contents: [
          {
            uri: SKILL_URI,
            mimeType: "text/markdown",
            text: CRISPR_UX_SKILL_MD,
          },
        ],
      });
      return;
    }

    default: {
      if (!isNotification) {
        sendError(id, -32601, `Method not found: ${msg.method}`);
      }
    }
  }
}

export function startMcpServer(): void {
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
    terminal: false,
  });

  let pending = 0;
  let closed = false;

  const maybeExit = () => {
    if (closed && pending === 0) {
      process.exit(0);
    }
  };

  rl.on("line", (line) => {
    pending += 1;
    void handleMessage(line)
      .catch((err) => {
        const detail = err instanceof Error ? err.message : String(err);
        process.stderr.write(`[crisprui-mcp] Internal error: ${detail}\n`);
      })
      .finally(() => {
        pending -= 1;
        maybeExit();
      });
  });

  rl.on("close", () => {
    closed = true;
    maybeExit();
  });
}

function isExecutedDirectly(): boolean {
  if (!process.argv[1]) return false;
  const selfPath = fileURLToPath(import.meta.url);
  const invokedPath = path.resolve(process.argv[1]);
  if (selfPath === invokedPath) return true;
  try {
    return fs.realpathSync(selfPath) === fs.realpathSync(invokedPath);
  } catch {
    return false;
  }
}

if (isExecutedDirectly()) {
  startMcpServer();
}
