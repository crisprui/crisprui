import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { CRISPR_VERSION, type IndustryCompliancePackId } from "./catalog.js";
import {
  type RegulatoryBody,
  type RegulatoryDeadline,
  type RegulatoryDomain,
  searchComplianceBodies,
} from "./regwatch-data.js";

export type WatchCadence = "weekly" | "daily" | "monthly";

export interface ComplianceWatchConfigBody {
  id: string;
  acronym: string;
  name: string;
  jurisdiction: string;
  domain: RegulatoryDomain;
  officialUrl: string;
  updatesUrl: string;
  statutoryActs: string[];
  keyObligations: string[];
  deadlines: RegulatoryDeadline[];
  recommendedCrisprSlugs: string[];
  recommendedIndustryPacks: IndustryCompliancePackId[];
}

export interface ComplianceWatchConfig {
  schemaVersion: "1.0";
  profession: string;
  jurisdiction: string;
  cadence: WatchCadence;
  cron: string;
  includeAiGovernance: boolean;
  includeFinancial: boolean;
  packIds: IndustryCompliancePackId[];
  recommendedCrisprSlugs: string[];
  bodies: ComplianceWatchConfigBody[];
  lastConfiguredAt: string;
}

export interface GeneratedMonitorFile {
  path: string;
  absolutePath: string;
  content: string;
}

export interface GenerateComplianceMonitorOptions {
  profession: string;
  jurisdiction: string;
  cadence?: WatchCadence;
  bodies?: readonly RegulatoryBody[];
  targetDir?: string;
  includeAiGovernance?: boolean;
  includeFinancial?: boolean;
  writeFiles?: boolean;
}

export interface GenerateComplianceMonitorResult {
  config: ComplianceWatchConfig;
  targetDir: string;
  filesWritten: boolean;
  files: GeneratedMonitorFile[];
}

export interface RegWatchBodySnapshot {
  id: string;
  acronym: string;
  updatesUrl: string;
  status: "baseline" | "updated" | "unchanged" | "error" | "offline";
  httpStatus: number | null;
  etag: string | null;
  lastModified: string | null;
  latestTitle: string | null;
  fingerprint: string | null;
  checkedAt: string;
  error?: string;
}

export interface RegWatchState {
  schemaVersion: "1.0";
  lastSyncAt: string;
  bodies: Record<string, RegWatchBodySnapshot>;
}

export interface RegWatchBodyDiff {
  id: string;
  acronym: string;
  updatesUrl: string;
  changeType: "baseline" | "updated" | "unchanged" | "error" | "offline";
  previousTitle: string | null;
  latestTitle: string | null;
  previousFingerprint: string | null;
  fingerprint: string | null;
  httpStatus: number | null;
  error?: string;
}

export interface RegWatchUpcomingDeadline {
  bodyId: string;
  bodyAcronym: string;
  jurisdiction: string;
  title: string;
  date: string;
  reference: string;
  severity: "critical" | "high" | "medium";
  daysUntil: number;
  status: "upcoming" | "recently-passed";
  summary: string;
}

export interface RegWatchSyncResult {
  syncedAt: string;
  offline: boolean;
  configPath: string;
  statePath: string;
  rulesPath: string;
  logPath: string;
  bodiesChecked: number;
  baselineCount: number;
  changedCount: number;
  unchangedCount: number;
  errorCount: number;
  offlineCount: number;
  diffs: RegWatchBodyDiff[];
  upcomingDeadlines: RegWatchUpcomingDeadline[];
  logAppended: boolean;
  disclaimer: string;
}

export interface RunComplianceSyncOptions {
  configPath?: string;
  config?: ComplianceWatchConfig;
  offline?: boolean;
  timeoutMs?: number;
  now?: Date;
}

const DEFAULT_TIMEOUT_MS = 5000;
const MAX_FEED_BYTES = 256 * 1024;
const DEADLINE_WINDOW_FUTURE_DAYS = 400;
const DEADLINE_WINDOW_PAST_DAYS = 30;
const DISCLAIMER =
  "Automated regulatory watch metadata only — not legal advice. Qualified human legal/compliance sign-off is required before deploying rule or product changes.";

const CADENCE_CRON: Record<WatchCadence, string> = {
  weekly: "0 7 * * 1",
  daily: "0 7 * * *",
  monthly: "0 7 1 * *",
};

function slugifySegment(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "custom";
}

function assertSafeTargetPath(baseDir: string, relativePath: string): string {
  const resolvedBase = path.resolve(baseDir);
  const resolved = path.resolve(resolvedBase, relativePath);
  if (resolved !== resolvedBase && !resolved.startsWith(`${resolvedBase}${path.sep}`)) {
    throw new Error(`Refusing to write outside target directory: ${relativePath}`);
  }
  return resolved;
}

function toConfigBody(body: RegulatoryBody): ComplianceWatchConfigBody {
  return {
    id: body.id,
    acronym: body.acronym,
    name: body.name,
    jurisdiction: body.jurisdiction,
    domain: body.domain,
    officialUrl: body.officialUrl,
    updatesUrl: body.updatesUrl,
    statutoryActs: [...body.statutoryActs],
    keyObligations: [...body.keyObligations],
    deadlines: body.deadlines.map((d) => ({ ...d })),
    recommendedCrisprSlugs: [...body.recommendedCrisprSlugs],
    recommendedIndustryPacks: [...body.recommendedIndustryPacks],
  };
}

function buildComplianceRulesPayload(
  config: ComplianceWatchConfig,
  updatedAt: string,
  upcomingDeadlines?: RegWatchUpcomingDeadline[],
  syncSummary?: { bodiesChecked: number; changedCount: number; errorCount: number; offline: boolean },
) {
  const packId = `custom-${slugifySegment(config.jurisdiction)}-${slugifySegment(config.profession)}`;
  const obligations = config.bodies.flatMap((body) =>
    body.keyObligations.map((obligation, index) => ({
      id: `${body.id}-obl-${index + 1}`,
      bodyId: body.id,
      bodyAcronym: body.acronym,
      domain: body.domain,
      jurisdiction: body.jurisdiction,
      description: obligation,
      statutoryRef: body.statutoryActs[0] ?? body.name,
      officialUrl: body.officialUrl,
      recommendedSlugs: body.recommendedCrisprSlugs,
    })),
  );

  const deadlines =
    upcomingDeadlines ??
    config.bodies
      .flatMap((body) =>
        body.deadlines.map((d) => ({
          bodyId: body.id,
          bodyAcronym: body.acronym,
          jurisdiction: body.jurisdiction,
          ...d,
        })),
      )
      .sort((a, b) => a.date.localeCompare(b.date));

  const sources = config.bodies.map((body) => ({
    id: body.id,
    acronym: body.acronym,
    name: body.name,
    jurisdiction: body.jurisdiction,
    domain: body.domain,
    officialUrl: body.officialUrl,
    updatesUrl: body.updatesUrl,
    statutoryActs: body.statutoryActs,
  }));

  return {
    $schema: "https://crisprui.dev/schema/compliance-rules.json",
    id: packId,
    name: `${config.jurisdiction} — ${config.profession} Compliance Pack`,
    jurisdiction: config.jurisdiction,
    profession: config.profession,
    version: CRISPR_VERSION,
    updatedAt,
    packIds: config.packIds,
    recommendedControls: config.recommendedCrisprSlugs,
    obligations,
    deadlines,
    sources,
    ...(syncSummary ? { lastSync: { syncedAt: updatedAt, ...syncSummary } } : {}),
    disclaimer: DISCLAIMER,
  };
}

function buildGithubWorkflowYaml(config: ComplianceWatchConfig): string {
  const cron = config.cron || CADENCE_CRON.weekly;
  return `name: Crispr RegWatch Weekly Sync

on:
  schedule:
    - cron: "${cron}"
  workflow_dispatch:

permissions:
  contents: write
  pull-requests: write

jobs:
  regwatch-sync:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js 20
        uses: actions/setup-node@v4
        with:
          node-version: "20"

      - name: Run Crispr RegWatch sync
        run: npx --yes crisprui@latest regwatch sync --config .crisprui/regwatch.config.json --json

      - name: Open or update review PR if compliance files changed
        uses: peter-evans/create-pull-request@v7
        with:
          branch: chore/crispr-regwatch-sync
          commit-message: "chore(compliance): weekly Crispr RegWatch sync (${config.jurisdiction})"
          title: "chore(compliance): Crispr RegWatch update — ${config.jurisdiction} (${config.profession})"
          body: |
            Automated Crispr RegWatch sync detected changes under \`.crisprui/\` or \`docs/compliance/\`.

            **Human Sign-Off Required:** Do NOT auto-merge. Have a designated compliance owner or legal counsel verify all linked official regulator notices before merging and updating production controls.

            - Config: \`.crisprui/regwatch.config.json\`
            - Rules: \`.crisprui/compliance-rules.json\`
            - Audit log: \`docs/compliance/REGWATCH-LOG.md\`
          labels: |
            compliance
            automated
          add-paths: |
            .crisprui/
            docs/compliance/
          delete-branch: true
`;
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

function buildInitialAuditLog(config: ComplianceWatchConfig): string {
  const bodyRows = config.bodies
    .map(
      (b) =>
        `| ${escapeCell(b.acronym)} | ${escapeCell(b.name)} | ${escapeCell(b.jurisdiction)} | \`${b.domain}\` | ${escapeCell(b.statutoryActs.join("; "))} | [Official](${b.officialUrl}) · [Updates](${b.updatesUrl}) |`,
    )
    .join("\n");

  const deadlineItems = config.bodies
    .flatMap((b) => b.deadlines.map((d) => ({ body: b.acronym, jurisdiction: b.jurisdiction, ...d })))
    .sort((a, b) => a.date.localeCompare(b.date));

  const deadlineSection =
    deadlineItems.length > 0
      ? deadlineItems
          .map(
            (d) =>
              `- **${d.date}** · \`${d.severity.toUpperCase()}\` · **${d.body} (${d.jurisdiction})** — ${d.title} (*${d.reference}*): ${d.summary}`,
          )
          .join("\n")
      : "- No fixed upcoming statutory deadlines recorded in the initial baseline. Verify rolling registration and filing dates with each regulator.";

  return `# Crispr RegWatch Audit Log

- **Profession:** ${config.profession}
- **Jurisdiction:** ${config.jurisdiction}
- **Cadence:** \`${config.cadence}\` (\`${config.cron}\`)
- **Configured At:** ${config.lastConfiguredAt}
- **Industry Packs:** ${config.packIds.length > 0 ? config.packIds.map((p) => `\`${p}\``).join(", ") : "none"}
- **Generated By:** \`crisprui regwatch init\` (v${CRISPR_VERSION})

> ${DISCLAIMER}

## Baseline Regulatory Bodies (${config.bodies.length})

| Acronym | Body | Jurisdiction | Domain | Statutory Acts | Links |
| --- | --- | --- | --- | --- | --- |
${bodyRows}

## Tracked Deadlines & Milestones

${deadlineSection}

## Sync History
`;
}

function buildAgentComplianceInstructions(config: ComplianceWatchConfig): string {
  const bodyBullets = config.bodies
    .map((b) => `- **${b.acronym}** (${b.name}, \`${b.domain}\`) — ${b.statutoryActs.slice(0, 2).join("; ")} ([official](${b.officialUrl}))`)
    .join("\n");

  const packCommands =
    config.packIds.length > 0
      ? config.packIds.map((p) => `npx crisprui audit ./src --industry ${p}`).join("\n")
      : "npx crisprui audit ./src --industry eu-ai-act";

  const controlList = config.recommendedCrisprSlugs.map((slug) => `\`${slug}\``).join(", ");

  return `# Agent Compliance Instructions (${config.jurisdiction} — ${config.profession})

Paste the rules below into \`CLAUDE.md\`, \`AGENTS.md\`, or \`.cursor/rules/compliance.mdc\` so AI coding agents enforce jurisdiction-specific safeguards automatically.

## Jurisdiction & Profession Scope
- **Jurisdiction:** \`${config.jurisdiction}\`
- **Profession:** ${config.profession}
- **Rules Source:** \`.crisprui/compliance-rules.json\` (synced \`${config.cadence}\` via \`${config.cron}\`)
- **Audit Log:** \`docs/compliance/REGWATCH-LOG.md\`

## Statutory Regulators to Honor
${bodyBullets}

## Mandatory UI & Agent Guardrails
1. **Transparency:** Mount \`AIDisclosureBanner\` citing applicable AI disclosure law (e.g., EU AI Act Art. 50) on any view rendering AI-generated summaries, valuations, screening results, or draft communications.
2. **Human-in-the-Loop Approvals:** Gate destructive, regulated, external-send, client-money, or adverse-decision actions behind \`ApprovalDiffGate\` / \`HumanOversightSignoff\`.
3. **Kill Switch & Autonomy:** Pair autonomous runs with \`AutonomyBadge\` (\`L0\`–\`L5\`) and a persistent \`GlobalCircuitBreaker\`.
4. **Privacy & PII:** Redact or mask personal identifiers (\`PIIRedactionHighlighter\`), track consent (\`ConsentAuditToggle\`), and enforce regional residency (\`DataResidencyPill\`).
5. **Audit Evidence:** Record material state transitions with \`AuditLedgerRow\` and exportable evidence bundles (\`EvidenceBundleExporter\`).
6. **Recommended Crispr UI Controls:** ${controlList || "`ai-disclosure-banner`, `autonomy-badge`, `approval-diff-gate`, `global-circuit-breaker`"}.

## Required Verification Before Completing PRs
\`\`\`bash
${packCommands}
npx crisprui regwatch sync --config .crisprui/regwatch.config.json --offline
\`\`\`

> ${DISCLAIMER}
`;
}

export function generateComplianceMonitorFiles(
  options: GenerateComplianceMonitorOptions,
): GenerateComplianceMonitorResult {
  const cadence: WatchCadence = options.cadence ?? "weekly";
  const includeAiGovernance = options.includeAiGovernance !== false;
  const includeFinancial = options.includeFinancial !== false;
  const targetDir = path.resolve(options.targetDir ?? process.cwd());
  const writeFiles = options.writeFiles !== false;
  const nowIso = new Date().toISOString();

  const discovery = searchComplianceBodies({
    profession: options.profession,
    jurisdiction: options.jurisdiction,
    includeAiGovernance,
    includeFinancial,
  });

  const selectedBodies = options.bodies ? [...options.bodies] : discovery.bodies;
  const packIds = [
    ...new Set(selectedBodies.flatMap((body) => body.recommendedIndustryPacks)),
  ];
  const recommendedCrisprSlugs = [
    ...new Set(selectedBodies.flatMap((body) => body.recommendedCrisprSlugs)),
  ];

  const config: ComplianceWatchConfig = {
    schemaVersion: "1.0",
    profession: options.profession.trim(),
    jurisdiction: discovery.normalizedJurisdiction,
    cadence,
    cron: CADENCE_CRON[cadence],
    includeAiGovernance,
    includeFinancial,
    packIds,
    recommendedCrisprSlugs,
    bodies: selectedBodies.map(toConfigBody),
    lastConfiguredAt: nowIso,
  };

  const rawFiles: Array<{ path: string; content: string }> = [
    {
      path: ".crisprui/regwatch.config.json",
      content: `${JSON.stringify(config, null, 2)}\n`,
    },
    {
      path: ".crisprui/compliance-rules.json",
      content: `${JSON.stringify(buildComplianceRulesPayload(config, nowIso), null, 2)}\n`,
    },
    {
      path: ".github/workflows/crispr-regwatch-weekly.yml",
      content: buildGithubWorkflowYaml(config),
    },
    {
      path: "docs/compliance/REGWATCH-LOG.md",
      content: buildInitialAuditLog(config),
    },
    {
      path: ".crisprui/AGENT-COMPLIANCE-INSTRUCTIONS.md",
      content: buildAgentComplianceInstructions(config),
    },
  ];

  const files: GeneratedMonitorFile[] = rawFiles.map((entry) => {
    const absolutePath = assertSafeTargetPath(targetDir, entry.path);
    if (writeFiles) {
      fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
      fs.writeFileSync(absolutePath, entry.content, "utf8");
    }
    return {
      path: entry.path,
      absolutePath,
      content: entry.content,
    };
  });

  return {
    config,
    targetDir,
    filesWritten: writeFiles,
    files,
  };
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractLatestTitle(bodyText: string): string | null {
  const sample = bodyText.slice(0, MAX_FEED_BYTES);
  const rssItemMatch = /<item\b[^>]*>[\s\S]*?<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(sample);
  if (rssItemMatch?.[1]) {
    const cleaned = decodeXmlEntities(rssItemMatch[1]);
    if (cleaned) return cleaned.slice(0, 180);
  }
  const atomEntryMatch = /<entry\b[^>]*>[\s\S]*?<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(sample);
  if (atomEntryMatch?.[1]) {
    const cleaned = decodeXmlEntities(atomEntryMatch[1]);
    if (cleaned) return cleaned.slice(0, 180);
  }
  const htmlTitleMatch = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(sample);
  if (htmlTitleMatch?.[1]) {
    const cleaned = decodeXmlEntities(htmlTitleMatch[1]);
    if (cleaned) return cleaned.slice(0, 180);
  }
  return null;
}

function computeFingerprint(parts: {
  etag: string | null;
  lastModified: string | null;
  latestTitle: string | null;
  status: number;
  bodyText: string;
}): string {
  const basis =
    parts.etag || parts.lastModified || parts.latestTitle
      ? `${parts.etag ?? ""}|${parts.lastModified ?? ""}|${parts.latestTitle ?? ""}`
      : `${parts.status}|${parts.bodyText.slice(0, 4096)}`;
  return crypto.createHash("sha256").update(basis, "utf8").digest("hex").slice(0, 16);
}

function computeUpcomingDeadlines(
  config: ComplianceWatchConfig,
  now: Date,
): RegWatchUpcomingDeadline[] {
  const nowUtcMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const results: RegWatchUpcomingDeadline[] = [];

  for (const body of config.bodies) {
    for (const deadline of body.deadlines) {
      const parsed = Date.parse(`${deadline.date}T00:00:00Z`);
      if (Number.isNaN(parsed)) continue;
      const daysUntil = Math.round((parsed - nowUtcMs) / 86_400_000);
      if (daysUntil >= -DEADLINE_WINDOW_PAST_DAYS && daysUntil <= DEADLINE_WINDOW_FUTURE_DAYS) {
        results.push({
          bodyId: body.id,
          bodyAcronym: body.acronym,
          jurisdiction: body.jurisdiction,
          title: deadline.title,
          date: deadline.date,
          reference: deadline.reference,
          severity: deadline.severity,
          daysUntil,
          status: daysUntil < 0 ? "recently-passed" : "upcoming",
          summary: deadline.summary,
        });
      }
    }
  }

  return results.sort((a, b) => a.daysUntil - b.daysUntil);
}

function deriveProjectRoot(configPath: string): string {
  const parent = path.dirname(configPath);
  if (path.basename(parent) === ".crisprui") {
    return path.dirname(parent);
  }
  return parent;
}

export async function runComplianceSync(
  options: RunComplianceSyncOptions = {},
): Promise<RegWatchSyncResult> {
  const resolvedConfigPath = path.resolve(
    options.configPath ?? path.join(process.cwd(), ".crisprui", "regwatch.config.json"),
  );
  const offline = Boolean(options.offline);
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const now = options.now ?? new Date();
  const syncedAt = now.toISOString();

  let config: ComplianceWatchConfig;
  if (options.config) {
    config = options.config;
  } else {
    if (!fs.existsSync(resolvedConfigPath)) {
      throw new Error(
        `RegWatch config not found at ${resolvedConfigPath}. Run "crisprui regwatch init" first.`,
      );
    }
    const raw = fs.readFileSync(resolvedConfigPath, "utf8");
    config = JSON.parse(raw) as ComplianceWatchConfig;
  }

  const projectRoot = deriveProjectRoot(resolvedConfigPath);
  const statePath = path.join(projectRoot, ".crisprui", "regwatch-state.json");
  const rulesPath = path.join(projectRoot, ".crisprui", "compliance-rules.json");
  const logPath = path.join(projectRoot, "docs", "compliance", "REGWATCH-LOG.md");

  let previousState: RegWatchState = {
    schemaVersion: "1.0",
    lastSyncAt: "",
    bodies: {},
  };
  if (fs.existsSync(statePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(statePath, "utf8")) as RegWatchState;
      if (parsed && typeof parsed === "object" && parsed.bodies && typeof parsed.bodies === "object") {
        previousState = parsed;
      }
    } catch {
      // Rebuild cleanly if state file is malformed
    }
  }

  const nextBodies: Record<string, RegWatchBodySnapshot> = {};
  const diffs: RegWatchBodyDiff[] = [];

  let baselineCount = 0;
  let changedCount = 0;
  let unchangedCount = 0;
  let errorCount = 0;
  let offlineCount = 0;

  for (const body of config.bodies) {
    const prev = previousState.bodies[body.id];

    if (offline) {
      offlineCount += 1;
      nextBodies[body.id] = {
        id: body.id,
        acronym: body.acronym,
        updatesUrl: body.updatesUrl,
        status: "offline",
        httpStatus: prev?.httpStatus ?? null,
        etag: prev?.etag ?? null,
        lastModified: prev?.lastModified ?? null,
        latestTitle: prev?.latestTitle ?? null,
        fingerprint: prev?.fingerprint ?? null,
        checkedAt: syncedAt,
      };
      diffs.push({
        id: body.id,
        acronym: body.acronym,
        updatesUrl: body.updatesUrl,
        changeType: "offline",
        previousTitle: prev?.latestTitle ?? null,
        latestTitle: prev?.latestTitle ?? null,
        previousFingerprint: prev?.fingerprint ?? null,
        fingerprint: prev?.fingerprint ?? null,
        httpStatus: prev?.httpStatus ?? null,
      });
      continue;
    }

    try {
      const response = await fetch(body.updatesUrl, {
        method: "GET",
        headers: {
          "User-Agent": `CrisprRegWatch/${CRISPR_VERSION}`,
          Accept:
            "application/rss+xml, application/atom+xml, application/xml, text/xml, text/html;q=0.8, */*;q=0.5",
        },
        signal: AbortSignal.timeout(timeoutMs),
      });

      const etag = response.headers.get("etag");
      const lastModified = response.headers.get("last-modified");
      const rawText = await response.text();
      const latestTitle = extractLatestTitle(rawText);
      const fingerprint = computeFingerprint({
        etag,
        lastModified,
        latestTitle,
        status: response.status,
        bodyText: rawText,
      });

      if (!response.ok) {
        errorCount += 1;
        const errMsg = `HTTP ${response.status}`;
        nextBodies[body.id] = {
          id: body.id,
          acronym: body.acronym,
          updatesUrl: body.updatesUrl,
          status: "error",
          httpStatus: response.status,
          etag: prev?.etag ?? etag,
          lastModified: prev?.lastModified ?? lastModified,
          latestTitle: prev?.latestTitle ?? latestTitle,
          fingerprint: prev?.fingerprint ?? null,
          checkedAt: syncedAt,
          error: errMsg,
        };
        diffs.push({
          id: body.id,
          acronym: body.acronym,
          updatesUrl: body.updatesUrl,
          changeType: "error",
          previousTitle: prev?.latestTitle ?? null,
          latestTitle: latestTitle ?? prev?.latestTitle ?? null,
          previousFingerprint: prev?.fingerprint ?? null,
          fingerprint: prev?.fingerprint ?? null,
          httpStatus: response.status,
          error: errMsg,
        });
        continue;
      }

      let changeType: "baseline" | "updated" | "unchanged";
      if (!prev?.fingerprint) {
        changeType = "baseline";
        baselineCount += 1;
      } else if (prev.fingerprint !== fingerprint) {
        changeType = "updated";
        changedCount += 1;
      } else {
        changeType = "unchanged";
        unchangedCount += 1;
      }

      nextBodies[body.id] = {
        id: body.id,
        acronym: body.acronym,
        updatesUrl: body.updatesUrl,
        status: changeType,
        httpStatus: response.status,
        etag,
        lastModified,
        latestTitle,
        fingerprint,
        checkedAt: syncedAt,
      };
      diffs.push({
        id: body.id,
        acronym: body.acronym,
        updatesUrl: body.updatesUrl,
        changeType,
        previousTitle: prev?.latestTitle ?? null,
        latestTitle,
        previousFingerprint: prev?.fingerprint ?? null,
        fingerprint,
        httpStatus: response.status,
      });
    } catch (err) {
      errorCount += 1;
      const errMsg = err instanceof Error ? err.message : String(err);
      nextBodies[body.id] = {
        id: body.id,
        acronym: body.acronym,
        updatesUrl: body.updatesUrl,
        status: "error",
        httpStatus: null,
        etag: prev?.etag ?? null,
        lastModified: prev?.lastModified ?? null,
        latestTitle: prev?.latestTitle ?? null,
        fingerprint: prev?.fingerprint ?? null,
        checkedAt: syncedAt,
        error: errMsg,
      };
      diffs.push({
        id: body.id,
        acronym: body.acronym,
        updatesUrl: body.updatesUrl,
        changeType: "error",
        previousTitle: prev?.latestTitle ?? null,
        latestTitle: prev?.latestTitle ?? null,
        previousFingerprint: prev?.fingerprint ?? null,
        fingerprint: prev?.fingerprint ?? null,
        httpStatus: null,
        error: errMsg,
      });
    }
  }

  const upcomingDeadlines = computeUpcomingDeadlines(config, now);

  const nextState: RegWatchState = {
    schemaVersion: "1.0",
    lastSyncAt: syncedAt,
    bodies: nextBodies,
  };
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, `${JSON.stringify(nextState, null, 2)}\n`, "utf8");

  const nextRules = buildComplianceRulesPayload(config, syncedAt, upcomingDeadlines, {
    bodiesChecked: config.bodies.length,
    changedCount,
    errorCount,
    offline,
  });
  fs.mkdirSync(path.dirname(rulesPath), { recursive: true });
  fs.writeFileSync(rulesPath, `${JSON.stringify(nextRules, null, 2)}\n`, "utf8");

  fs.mkdirSync(path.dirname(logPath), { recursive: true });
  if (!fs.existsSync(logPath)) {
    fs.writeFileSync(logPath, buildInitialAuditLog(config), "utf8");
  }

  const summaryLine =
    `Checked ${config.bodies.length} bodies (${offline ? "offline" : "live"}): ` +
    `${baselineCount} baseline, ${changedCount} updated, ${unchangedCount} unchanged, ${errorCount} error(s), ${offlineCount} offline.`;

  const changeBullets = diffs
    .filter((d) => d.changeType === "updated" || d.changeType === "baseline" || d.changeType === "error")
    .map((d) => {
      if (d.changeType === "error") {
        return `- \`ERROR\` **${d.acronym}** (${d.updatesUrl}) — ${d.error ?? "fetch failed"}`;
      }
      if (d.changeType === "baseline") {
        return `- \`BASELINE\` **${d.acronym}** — ${d.latestTitle ?? d.fingerprint ?? "captured"} ([source](${d.updatesUrl}))`;
      }
      return `- \`UPDATED\` **${d.acronym}** — \`${d.previousFingerprint ?? "none"}\` → \`${d.fingerprint ?? "none"}\` · "${d.latestTitle ?? "title unavailable"}" ([review official](${d.updatesUrl}))`;
    });

  const deadlineBullets = upcomingDeadlines.map(
    (d) =>
      `- \`${d.date}\` (${d.daysUntil >= 0 ? `in ${d.daysUntil}d` : `${Math.abs(d.daysUntil)}d ago`}) · **${d.bodyAcronym}** — ${d.title} (*${d.reference}*)`,
  );

  const entry = [
    "",
    `### Sync ${syncedAt}${offline ? " (offline)" : ""}`,
    "",
    summaryLine,
    ...(changeBullets.length > 0 ? ["", "**Changes / Checks:**", ...changeBullets] : []),
    ...(deadlineBullets.length > 0
      ? ["", "**Deadlines (<= 400 days):**", ...deadlineBullets]
      : []),
    "",
  ].join("\n");

  fs.appendFileSync(logPath, entry, "utf8");

  return {
    syncedAt,
    offline,
    configPath: resolvedConfigPath,
    statePath,
    rulesPath,
    logPath,
    bodiesChecked: config.bodies.length,
    baselineCount,
    changedCount,
    unchangedCount,
    errorCount,
    offlineCount,
    diffs,
    upcomingDeadlines,
    logAppended: true,
    disclaimer: DISCLAIMER,
  };
}
