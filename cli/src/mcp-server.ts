#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import ts from "typescript";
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
  "approval-diff-gate",
  "global-circuit-breaker",
  "radial-action-menu",
  "reasoning-accordion",
  "tool-call-card",
  "inline-diff",
  "citation-chip",
  "audit-ledger-row",
  "token-cost-pill",
  "confidence-meter",
  "trace-step",
  "human-oversight-signoff",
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
): Promise<{
  ok: boolean;
  reason?: "invalid" | "unavailable";
  detail?: string;
  plan?: string;
  tier?: string;
  allowedSlugs?: string[];
  packIds?: string[];
}> {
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
        const tier = typeof data.tier === "string" ? data.tier : undefined;
        const allowedSlugs = Array.isArray(data.allowedSlugs)
          ? data.allowedSlugs.filter(
              (slug): slug is string => typeof slug === "string" && slug.trim().length > 0,
            )
          : undefined;
        const packIds = Array.isArray(data.packIds)
          ? data.packIds.filter(
              (id): id is string => typeof id === "string" && id.trim().length > 0,
            )
          : undefined;
        return { ok: true, plan, tier, allowedSlugs, packIds };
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
  line?: number;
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
      "Audit TSX/JSX agent UI code using TypeScript AST parsing for missing governance rails (kill switch, HITL approval diffs, EU AI Act Art. 50 disclosure), AI-slop gradients, accessibility gaps, unsafe HTML injection, and optional industry compliance pack rules (8 packs). Never leaks Pro source.",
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

  const isPro = !FREE_SLUGS.has(slug) && meta.tier === "pro";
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

    if (
      Array.isArray(verification.allowedSlugs) &&
      !verification.allowedSlugs.includes(meta.name)
    ) {
      return {
        isError: false,
        payload: {
          locked: true,
          error: "pack_upgrade_required",
          slug: meta.name,
          tier: "pro",
          ...(verification.plan ? { plan: verification.plan } : {}),
          ...(verification.packIds ? { packIds: verification.packIds } : {}),
          allowedSlugs: verification.allowedSlugs,
          checkoutUrl: CHECKOUT_URL,
          hint: `Your active license${verification.plan ? ` (${verification.plan})` : ""} is scoped to ${verification.allowedSlugs.length} allowed slug(s) and does not include "${meta.name}". Upgrade to a full Pro license or add the matching Focused Pack at ${CHECKOUT_URL}.`,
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
        let remoteErr: Record<string, unknown> | null = null;
        try {
          const text = await response.text();
          if (text) {
            const parsed = JSON.parse(text);
            if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
              remoteErr = parsed as Record<string, unknown>;
            }
          }
        } catch {
          remoteErr = null;
        }
        const remoteAllowedSlugs = Array.isArray(remoteErr?.allowedSlugs)
          ? remoteErr.allowedSlugs.filter(
              (s): s is string => typeof s === "string" && s.trim().length > 0,
            )
          : undefined;
        const isPackUpgrade =
          remoteErr?.error === "pack_upgrade_required" || Array.isArray(remoteAllowedSlugs);
        return {
          isError: false,
          payload: {
            locked: true,
            error: isPackUpgrade ? "pack_upgrade_required" : "invalid_license_key",
            slug: meta.name,
            tier: "pro",
            ...(remoteAllowedSlugs ? { allowedSlugs: remoteAllowedSlugs } : {}),
            checkoutUrl: CHECKOUT_URL,
            hint: isPackUpgrade
              ? `Your active pack-scoped license does not include "${meta.name}". Upgrade at ${CHECKOUT_URL}.`
              : "License key is not authorized for this registry item.",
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

  // Free MIT items: fetch full source remotely from registryUrl when running outside the monorepo
  if (!isPro) {
    try {
      const response = await fetch(registryUrl, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
      });
      if (response.ok) {
        const remoteItem = (await response.json()) as RegistryItemPayload;
        return {
          isError: false,
          payload: {
            slug: remoteItem.name,
            title: remoteItem.title,
            tier: "free",
            category: remoteItem.category,
            description: remoteItem.description,
            source: registryUrl,
            cliCommand,
            registryUrl,
            dependencies: remoteItem.dependencies,
            registryDependencies: remoteItem.registryDependencies,
            accessNote: "MIT open-source component fetched from remote registry.",
            files: remoteItem.files,
          },
        };
      }
    } catch {
      // Fall through to metadata fallback if offline
    }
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
  const sourceFile = ts.createSourceFile(
    "snippet.tsx",
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const getLine = (node: ts.Node): number =>
    sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;

  // Print AST with comments stripped so pack regex rules cannot be spoofed via comments.
  const commentFreeCode = ts
    .createPrinter({ removeComments: true })
    .printFile(sourceFile);

  const jsxTags = new Set<string>();
  const callNames = new Set<string>();
  const jsxTextChunks: string[] = [];
  const styleStrings: Array<{ text: string; line: number }> = [];
  let unsafeSinkHit: { evidence: string; line: number } | null = null;
  let riskyActionHit: { evidence: string; line: number } | null = null;
  let agenticRunHit: { evidence: string; line: number } | null = null;
  let aiOutputHit: { evidence: string; line: number } | null = null;
  let resizerHit: { evidence: string; line: number } | null = null;
  let iconButtonHit: { evidence: string; line: number } | null = null;
  let costCounterHit: { evidence: string; line: number } | null = null;
  let hasSeparatorRole = false;
  let hasTabularNums = false;

  const riskyActionNameRe =
    /^(?:delete|dropTable|dropDatabase|truncate|refund|charge|transferFunds|wireTransfer|sendEmail|deployProd|executeTool|terminate)\w*$/i;
  const agenticNameRe =
    /^(?:agent|runAgent|autonomous|orchestrat\w*|toolCall|activeRuns|workflowRun|executeRun|useAgent|useChat|streamText)$/i;
  const aiOutputNameRe =
    /^(?:assistantMessage|aiGenerated|llmResponse|modelOutput|completionText|agentResponse|aiSummary|chatMessage|streamingText)$/i;
  const costNameRe =
    /^(?:costUsd|totalCost|tokenCount|inputTokens|outputTokens|latencyMs|durationMs)$/;
  const resizerNameRe = /^(?:resizer|splitPane|splitter|ResizableSplitter)$/i;
  const slopRe =
    /(?:from|via|to)-(?:purple|violet|fuchsia|pink|indigo)-\d{2,3}|#(?:7c3aed|8b5cf6|a855f7|9333ea|6366f1|c084fc|ec4899)\b|backdrop-blur-(?:2xl|3xl)/i;
  const tabularRe = /\b(?:tabular-nums|cr-tabular|cr-mono|font-variant-numeric)\b/;

  const getAttrName = (attr: ts.JsxAttributeLike): string | null =>
    ts.isJsxAttribute(attr) ? attr.name.getText(sourceFile) : null;

  const getAttrStringLiterals = (attr: ts.JsxAttribute): string[] => {
    const out: string[] = [];
    if (!attr.initializer) return out;
    const collectStrings = (n: ts.Node): void => {
      if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
        out.push(n.text);
      } else if (ts.isTemplateExpression(n)) {
        out.push(n.head.text);
        for (const span of n.templateSpans) {
          out.push(span.literal.text);
        }
      }
      ts.forEachChild(n, collectStrings);
    };
    collectStrings(attr.initializer);
    return out;
  };

  const inspectJsxAttributes = (tag: string, attributes: ts.JsxAttributes, node: ts.Node): void => {
    let hasAriaLabel = false;
    for (const prop of attributes.properties) {
      const name = getAttrName(prop);
      if (!name) continue;
      if (name === "dangerouslySetInnerHTML" && !unsafeSinkHit) {
        unsafeSinkHit = { evidence: "dangerouslySetInnerHTML", line: getLine(prop) };
      }
      if (name === "aria-label" || name === "aria-labelledby") {
        hasAriaLabel = true;
      }
      if (name === "role" && ts.isJsxAttribute(prop)) {
        const vals = getAttrStringLiterals(prop);
        if (vals.includes("separator")) hasSeparatorRole = true;
      }
      if (name === "onPointerDown" && !resizerHit) {
        resizerHit = { evidence: "onPointerDown", line: getLine(prop) };
      }
      if ((name === "className" || name === "style") && ts.isJsxAttribute(prop)) {
        for (const text of getAttrStringLiterals(prop)) {
          styleStrings.push({ text, line: getLine(prop) });
          if (tabularRe.test(text)) hasTabularNums = true;
          if (/(?:col-resize|row-resize)/.test(text) && !resizerHit) {
            resizerHit = { evidence: text.slice(0, 64), line: getLine(prop) };
          }
        }
      }
    }
    if (tag === "button" && !hasAriaLabel && ts.isJsxElement(node.parent)) {
      const meaningfulChildren = node.parent.children.filter((c) => {
        if (ts.isJsxText(c)) return c.text.trim().length > 0;
        return true;
      });
      if (
        meaningfulChildren.length === 1 &&
        ts.isJsxSelfClosingElement(meaningfulChildren[0]!) &&
        /^[A-Z]/.test(meaningfulChildren[0]!.tagName.getText(sourceFile)) &&
        !iconButtonHit
      ) {
        iconButtonHit = {
          evidence: `<button><${meaningfulChildren[0]!.tagName.getText(sourceFile)} /></button>`,
          line: getLine(node),
        };
      }
    }
  };

  const visit = (node: ts.Node): void => {
    if (ts.isJsxOpeningElement(node)) {
      const tag = node.tagName.getText(sourceFile);
      jsxTags.add(tag);
      inspectJsxAttributes(tag, node.attributes, node);
    } else if (ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(sourceFile);
      jsxTags.add(tag);
      inspectJsxAttributes(tag, node.attributes, node);
    } else if (ts.isJsxText(node)) {
      const trimmed = node.text.trim();
      if (trimmed) jsxTextChunks.push(trimmed);
    } else if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
      if (
        ts.isPropertyAccessExpression(node.left) &&
        node.left.name.text === "innerHTML" &&
        !unsafeSinkHit
      ) {
        unsafeSinkHit = { evidence: ".innerHTML =", line: getLine(node) };
      }
    } else if (ts.isCallExpression(node)) {
      const callee = node.expression.getText(sourceFile);
      callNames.add(callee);
      if ((callee === "eval" || callee === "document.write") && !unsafeSinkHit) {
        unsafeSinkHit = { evidence: `${callee}()`, line: getLine(node) };
      }
      if (/^stripe\.(?:charges|refunds)\b/i.test(callee) && !riskyActionHit) {
        riskyActionHit = { evidence: callee, line: getLine(node) };
      }
      const tail = callee.split(".").pop() ?? callee;
      if (riskyActionNameRe.test(tail) && !riskyActionHit) {
        riskyActionHit = { evidence: callee, line: getLine(node) };
      }
      if (agenticNameRe.test(tail) && !agenticRunHit) {
        agenticRunHit = { evidence: callee, line: getLine(node) };
      }
    } else if (ts.isNewExpression(node)) {
      const ctor = node.expression.getText(sourceFile);
      if (ctor === "Function" && !unsafeSinkHit) {
        unsafeSinkHit = { evidence: "new Function()", line: getLine(node) };
      }
    } else if (ts.isIdentifier(node)) {
      const name = node.text;
      // Ignore identifiers used only as JSX closing tags, import specifiers, or type declarations.
      const parent = node.parent;
      const isTypeOnly =
        ts.isTypeReferenceNode(parent) ||
        ts.isImportSpecifier(parent) ||
        ts.isImportClause(parent) ||
        ts.isInterfaceDeclaration(parent) ||
        ts.isTypeAliasDeclaration(parent);
      if (!isTypeOnly) {
        if (riskyActionNameRe.test(name) && !riskyActionHit) {
          riskyActionHit = { evidence: name, line: getLine(node) };
        }
        if (agenticNameRe.test(name) && !agenticRunHit) {
          agenticRunHit = { evidence: name, line: getLine(node) };
        }
        if (aiOutputNameRe.test(name) && !aiOutputHit) {
          aiOutputHit = { evidence: name, line: getLine(node) };
        }
        if (costNameRe.test(name) && !costCounterHit) {
          costCounterHit = { evidence: name, line: getLine(node) };
        }
        if (resizerNameRe.test(name) && !resizerHit) {
          resizerHit = { evidence: name, line: getLine(node) };
        }
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(sourceFile);

  // 1. Unsafe raw HTML / dynamic code execution
  if (unsafeSinkHit !== null) {
    const hit = unsafeSinkHit as { evidence: string; line: number };
    findings.push({
      id: "unsafe-raw-html",
      severity: "critical",
      category: "security",
      line: hit.line,
      message: "Detected unguarded raw HTML injection or dynamic code execution.",
      evidence: hit.evidence,
      recommendation:
        "Remove dangerouslySetInnerHTML/innerHTML/eval and render agent payloads through AgentSurfaceRenderer with an explicit allowlist.",
      recommendedSlugs: ["tool-call-card", "ai-disclosure-banner"],
    });
  }

  // 2. Destructive or spend-bearing action without HITL approval gate
  const hasApprovalGate =
    jsxTags.has("ApprovalDiffGate") ||
    jsxTags.has("ApprovalGate") ||
    jsxTags.has("HumanOversightSignoff") ||
    [...callNames].some((c) => /\b(requestApproval|requireApproval|confirmModal)\b/.test(c));
  if (riskyActionHit !== null && !hasApprovalGate) {
    const hit = riskyActionHit as { evidence: string; line: number };
    findings.push({
      id: "missing-approval-gate",
      severity: "critical",
      category: "approval-gate",
      line: hit.line,
      message:
        "Code references destructive, external-write, or spend-bearing actions without a human-in-the-loop approval gate.",
      evidence: hit.evidence,
      recommendation:
        "Wrap high-risk mutations with ApprovalDiffGate showing before/after diffs, riskTier, and explicit approve/reject controls.",
      recommendedSlugs: ["approval-diff-gate", "autonomy-badge", "audit-ledger-row"],
    });
  }

  // 3. Autonomous/agentic runs without kill switch / circuit breaker
  const hasCircuitBreaker =
    jsxTags.has("GlobalCircuitBreaker") ||
    [...callNames].some((c) => /\b(circuitBreaker|killSwitch|emergencyStop|haltAll)\b/.test(c));
  if (agenticRunHit !== null && !hasCircuitBreaker) {
    const hit = agenticRunHit as { evidence: string; line: number };
    findings.push({
      id: "missing-circuit-breaker",
      severity: "high",
      category: "kill-switch",
      line: hit.line,
      message: "Agentic workflow UI appears to lack an emergency kill switch / global circuit breaker.",
      evidence: hit.evidence,
      recommendation:
        "Mount GlobalCircuitBreaker in persistent chrome wired to your backend orchestrator controller.",
      recommendedSlugs: ["global-circuit-breaker", "agentic-shell"],
    });
  }

  // 4. EU AI Act Article 50 disclosure missing on AI-generated output UI
  const jsxTextCombined = jsxTextChunks.join(" ");
  const hasDisclosure =
    jsxTags.has("AIDisclosureBanner") ||
    /\b(?:Article\s*50|Art\.\s*50|AI-generated|generated by AI)\b/i.test(jsxTextCombined);
  if (aiOutputHit !== null && !hasDisclosure) {
    const hit = aiOutputHit as { evidence: string; line: number };
    findings.push({
      id: "missing-ai-disclosure",
      severity: "high",
      category: "ai-disclosure",
      line: hit.line,
      message:
        "UI renders AI-generated content without an EU AI Act Article 50 transparency disclosure banner.",
      evidence: hit.evidence,
      recommendation:
        "Display AIDisclosureBanner stating model provenance, regulatory reference (EU AI Act Art. 50), and human oversight contact.",
      recommendedSlugs: ["ai-disclosure-banner", "citation-chip"],
    });
  }

  // 5. Hardcoded purple/violet/pink gradients & AI-slop aesthetics (className/style strings only)
  const slopMatch = styleStrings.find((entry) => slopRe.test(entry.text));
  if (slopMatch) {
    findings.push({
      id: "ai-slop-styling",
      severity: "medium",
      category: "visual-slop",
      line: slopMatch.line,
      message:
        "Detected hardcoded purple/indigo/pink gradient or excessive glassmorphism styling instead of Crisp UI tokens.",
      evidence: firstMatchSnippet(slopMatch.text, slopRe),
      recommendation:
        "Replace decorative gradients with canonical --cr-* surface, border, and surgical cyan (--cr-accent) tokens.",
      recommendedSlugs: ["tokens", "agentic-shell"],
    });
  }

  // 6. Resizable split pane missing keyboard separator semantics
  if (resizerHit !== null && !hasSeparatorRole && !jsxTags.has("ResizableSplitter")) {
    const hit = resizerHit as { evidence: string; line: number };
    findings.push({
      id: "missing-separator-semantics",
      severity: "medium",
      category: "accessibility",
      line: hit.line,
      message:
        "Resizable pane logic found without WCAG keyboard role=\"separator\" and orientation metadata.",
      evidence: hit.evidence,
      recommendation:
        "Use ResizableSplitter with role=\"separator\", aria-orientation, aria-valuenow, tabIndex={0}, and Arrow-key handlers.",
      recommendedSlugs: ["resizable-splitter", "agentic-shell"],
    });
  }

  // 7. Icon-only buttons missing aria-label
  if (iconButtonHit !== null) {
    const hit = iconButtonHit as { evidence: string; line: number };
    findings.push({
      id: "missing-icon-button-aria-label",
      severity: "medium",
      category: "accessibility",
      line: hit.line,
      message: "Icon-only <button> detected without an explicit aria-label attribute.",
      evidence: hit.evidence,
      recommendation: "Add a descriptive aria-label to every icon-only interactive button.",
      recommendedSlugs: ["icon-rail"],
    });
  }

  // 8. Token/cost counters without tabular numerals
  if (
    costCounterHit !== null &&
    !hasTabularNums &&
    !jsxTags.has("TokenCostPill") &&
    !jsxTags.has("MetricCard")
  ) {
    const hit = costCounterHit as { evidence: string; line: number };
    findings.push({
      id: "missing-tabular-numerals",
      severity: "low",
      category: "layout-shift",
      line: hit.line,
      message:
        "Streaming token, latency, or cost readouts lack tabular-numeral styling, risking horizontal layout jitter.",
      evidence: hit.evidence,
      recommendation:
        "Apply .cr-tabular / .cr-mono (font-variant-numeric: tabular-nums) or render TokenCostPill.",
      recommendedSlugs: ["token-cost-pill", "metric-card"],
    });
  }

  // 9. Optional industry compliance pack rules (evaluated on comment-free AST printer output)
  let industryPackMeta: AuditAgentUxResult["industryPack"] = null;
  const pack = industryPackId ? INDUSTRY_COMPLIANCE_PACKS[industryPackId] : null;
  if (pack) {
    const checks: IndustryRuleCheck[] = [];
    for (const rule of pack.auditRules) {
      const triggerRegex = new RegExp(rule.triggerPattern, "i");
      const passRegex = new RegExp(rule.passPattern, "i");
      if (!triggerRegex.test(commentFreeCode)) {
        checks.push({
          id: rule.id,
          regulationRef: rule.regulationRef,
          title: rule.title,
          status: "not_applicable",
          recommendedSlugs: rule.recommendedSlugs,
        });
        continue;
      }
      if (passRegex.test(commentFreeCode)) {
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
        evidence: firstMatchSnippet(commentFreeCode, triggerRegex),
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

function writeJsonRpc(payload: unknown): void {
  process.stdout.write(`${JSON.stringify(payload)}\n`);
}

function makeResponse(id: string | number | null, result: unknown) {
  return { jsonrpc: "2.0" as const, id, result };
}

function makeError(id: string | number | null, code: number, message: string, data?: unknown) {
  const error: Record<string, unknown> = { code, message };
  if (data !== undefined) error.data = data;
  return { jsonrpc: "2.0" as const, id, error };
}

async function processSingleRequest(raw: unknown): Promise<Record<string, unknown> | null> {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return makeError(null, -32600, "Invalid Request");
  }

  const msg = raw as JsonRpcRequest;
  if (typeof msg.method !== "string") {
    const id = Object.prototype.hasOwnProperty.call(msg, "id") ? (msg.id ?? null) : null;
    return makeError(id, -32600, "Invalid Request");
  }

  const isNotification = !Object.prototype.hasOwnProperty.call(msg, "id") || msg.id === undefined;
  const id = msg.id ?? null;
  const params = msg.params && typeof msg.params === "object" && !Array.isArray(msg.params) ? msg.params : {};

  switch (msg.method) {
    case "initialize": {
      const requestedVersion =
        typeof params.protocolVersion === "string" ? params.protocolVersion : SUPPORTED_PROTOCOL_VERSION;
      const protocolVersion =
        requestedVersion === "2024-11-05" || requestedVersion === "2025-03-26"
          ? requestedVersion
          : SUPPORTED_PROTOCOL_VERSION;
      if (isNotification) return null;
      return makeResponse(id, {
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

    case "notifications/initialized":
    case "notifications/cancelled":
      return null;

    case "ping": {
      return isNotification ? null : makeResponse(id, {});
    }

    case "tools/list": {
      return isNotification ? null : makeResponse(id, { tools: TOOL_DEFINITIONS });
    }

    case "tools/call": {
      if (isNotification) return null;
      const toolName = typeof params.name === "string" ? params.name : "";
      const args =
        params.arguments && typeof params.arguments === "object" && !Array.isArray(params.arguments)
          ? (params.arguments as Record<string, unknown>)
          : {};

      if (toolName === "search_components") {
        const result = handleSearchComponents(args);
        return makeResponse(id, {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        });
      }

      if (toolName === "install_component") {
        const { isError, payload } = await handleInstallComponent(args);
        return makeResponse(id, {
          ...(isError ? { isError: true } : {}),
          content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
        });
      }

      if (toolName === "get_a2ui_catalog") {
        const result = handleGetA2UICatalog(args);
        return makeResponse(id, {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        });
      }

      if (toolName === "audit_agent_ux") {
        if (typeof args.code !== "string") {
          return makeResponse(id, {
            isError: true,
            content: [
              {
                type: "text",
                text: JSON.stringify({ error: "Missing required string parameter: code" }),
              },
            ],
          });
        }
        const { isError, payload } = handleAuditAgentUx(args);
        return makeResponse(id, {
          ...(isError ? { isError: true } : {}),
          content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
        });
      }

      return makeResponse(id, {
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
    }

    case "resources/list": {
      if (isNotification) return null;
      return makeResponse(id, {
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

    case "resources/read": {
      if (isNotification) return null;
      const uri = typeof params.uri === "string" ? params.uri : "";
      if (uri !== SKILL_URI) {
        return makeError(id, -32002, `Resource not found: ${uri}`);
      }
      return makeResponse(id, {
        contents: [
          {
            uri,
            mimeType: "text/markdown",
            text: CRISPR_UX_SKILL_MD,
          },
        ],
      });
    }

    default: {
      return isNotification ? null : makeError(id, -32601, `Method not found: ${msg.method}`);
    }
  }
}

async function handleMessage(rawLine: string): Promise<void> {
  const line = rawLine.trim();
  if (!line) return;

  let parsed: unknown;
  try {
    parsed = JSON.parse(line);
  } catch {
    writeJsonRpc(makeError(null, -32700, "Parse error: invalid JSON"));
    return;
  }

  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      writeJsonRpc(makeError(null, -32600, "Invalid Request"));
      return;
    }
    const batchResponses: Record<string, unknown>[] = [];
    for (const item of parsed) {
      const response = await processSingleRequest(item);
      if (response) batchResponses.push(response);
    }
    if (batchResponses.length > 0) {
      writeJsonRpc(batchResponses);
    }
    return;
  }

  const single = await processSingleRequest(parsed);
  if (single) {
    writeJsonRpc(single);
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
      // Allow Node.js to drain buffered stdio pipe output (>64KB) before exiting.
      process.exitCode = 0;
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

  process.stdout.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EPIPE") {
      process.exit(0);
    }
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
