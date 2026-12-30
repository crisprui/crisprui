#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  COMMERCIAL_URL,
  CRISPR_VERSION,
  DOCS_URL,
  INDUSTRY_COMPLIANCE_PACK_IDS,
  INSTALLER_URL,
  REGISTRY_BASE_URL,
  type RegistryItemPayload,
  isValidSlug,
  loadLocalRegistryItem,
  loadRegistryIndex,
} from "./catalog.js";
import {
  type AuditAgentUxResult,
  auditAgentUxCode,
  resolveIndustryPack,
  startMcpServer,
} from "./mcp-server.js";
import { searchComplianceBodies } from "./regwatch-data.js";
import {
  type WatchCadence,
  generateComplianceMonitorFiles,
  runComplianceSync,
} from "./regwatch-sync.js";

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

const LICENSE_VERIFY_URL = `${COMMERCIAL_URL}/api/license/verify`;
const CHECKOUT_URL = `${COMMERCIAL_URL}/#pricing`;
const VERIFY_TIMEOUT_MS = 5000;

type LicenseSource = "flag" | "env" | "file";

interface ResolvedLicense {
  key: string;
  source: LicenseSource;
}

interface LicenseVerificationResult {
  ok: boolean;
  status: number | null;
  reason?: "invalid" | "server_error" | "network_error";
  plan?: string;
  tier?: string;
  message?: string;
}

function getLicenseFilePath(): string {
  return path.join(os.homedir(), ".crisprui", "license");
}

function extractFlagValue(args: string[], flag: string): string | null {
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === flag && args[i + 1] && !args[i + 1].startsWith("--")) {
      return args[i + 1].trim();
    }
    if (arg.startsWith(`${flag}=`)) {
      return arg.slice(flag.length + 1).trim();
    }
  }
  return null;
}

function resolveLicenseEntry(args: string[] = []): ResolvedLicense | null {
  const flagKey = extractFlagValue(args, "--license-key");
  if (flagKey) {
    return { key: flagKey, source: "flag" };
  }

  const envKey = process.env.CRISPRUI_LICENSE_KEY?.trim();
  if (envKey) {
    return { key: envKey, source: "env" };
  }

  const licensePath = getLicenseFilePath();
  if (fs.existsSync(licensePath)) {
    try {
      const fileKey = fs.readFileSync(licensePath, "utf8").trim();
      if (fileKey) {
        return { key: fileKey, source: "file" };
      }
    } catch {
      return null;
    }
  }

  return null;
}

function resolveLicenseKey(args: string[] = []): string | null {
  return resolveLicenseEntry(args)?.key ?? null;
}

function maskLicenseKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length <= 8) {
    return `••••${trimmed.slice(-4)}`;
  }
  if (trimmed.startsWith("crisp_live_")) {
    return `crisp_live_••••${trimmed.slice(-4)}`;
  }
  if (trimmed.startsWith("crisp_test_")) {
    return `crisp_test_••••${trimmed.slice(-4)}`;
  }
  return `${trimmed.slice(0, 6)}••••${trimmed.slice(-4)}`;
}

function proLicenseError(slug: string): Error {
  return new Error(
    `"${slug}" is a Crispr UI Pro component and requires an active Pro license.\n` +
      `  1. Get a license at ${CHECKOUT_URL}\n` +
      `  2. Authenticate with: npx crisprui auth <your-license-key>\n` +
      `  (Or pass --license-key <key> / set CRISPRUI_LICENSE_KEY.)`,
  );
}

async function verifyLicenseKeyRemote(licenseKey: string): Promise<LicenseVerificationResult> {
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

    const plan = data && typeof data.plan === "string" ? data.plan : undefined;
    const tier = data && typeof data.tier === "string" ? data.tier : undefined;
    const msg =
      data && typeof data.message === "string"
        ? data.message
        : data && typeof data.error === "string"
          ? data.error
          : undefined;

    if (response.ok) {
      if (!contentType.includes("json") || !data) {
        return {
          ok: false,
          status: response.status,
          reason: "server_error",
          message: "License verification endpoint returned a non-JSON response.",
        };
      }
      if (data.valid === false || data.ok === false) {
        return {
          ok: false,
          status: response.status,
          reason: "invalid",
          message: msg ?? "License key was rejected by server.",
        };
      }
      if (data.valid === true || data.ok === true || data.active === true) {
        return { ok: true, status: response.status, plan, tier };
      }
      return {
        ok: false,
        status: response.status,
        reason: "invalid",
        message: msg ?? "License verification response did not confirm an active license.",
      };
    }

    if (response.status === 401 || response.status === 402 || response.status === 403) {
      return {
        ok: false,
        status: response.status,
        reason: "invalid",
        message: msg ?? `License verification failed (HTTP ${response.status}).`,
      };
    }

    return {
      ok: false,
      status: response.status,
      reason: "server_error",
      message: msg ?? `Unexpected verification response (HTTP ${response.status}).`,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      status: null,
      reason: "network_error",
      message: detail,
    };
  }
}

function printHelp(): void {
  console.log(`Crispr UI CLI v${CRISPR_VERSION}

Usage:
  crisprui init [--template nextjs|vite] [--mcp] [--force]
                                            Write crispr.json, tokens.css, and optional mcp.json
  crisprui list [--json] [--tier free|pro] [--category <name>]
                                            List available components and workspaces
  crisprui auth <key>                       Verify and save a Pro license key to ~/.crisprui/license
  crisprui auth --status                    Show masked active license key and verification status
  crisprui auth --logout                    Remove saved license key from ~/.crisprui/license
  crisprui add <slug...> [--dir <path>] [--license-key <key>] [--local-dev]
                                            Install component(s) into components/crispr/
  crisprui audit [path] [--industry <pack>] [--json]
                                            Audit TSX/JSX files for governance, UX & compliance pack rules
                                            Packs: ${INDUSTRY_COMPLIANCE_PACK_IDS.join(", ")}
                                            (defaults to eu-ai-act when omitted)
  crisprui regwatch search --profession <p> --jurisdiction <j> [--no-ai] [--no-financial] [--json]
                                            Discover statutory, AML, privacy & AI regulators for a profession
  crisprui regwatch init --profession <p> --jurisdiction <j> [--cadence weekly] [--dir .] [--no-ai] [--no-financial] [--json]
                                            Scaffold RegWatch config, rules JSON, GitHub PR workflow, log & agent instructions
  crisprui regwatch sync [--config .crisprui/regwatch.config.json] [--offline] [--json]
                                            Check regulator feeds, diff fingerprints, update rules & audit log
  crisprui mcp                              Start the stdio MCP server
  crisprui --help                           Show this help message
  crisprui --version                        Show CLI version

Resources:
  Docs & Registry: ${DOCS_URL}
  Commercial Pro:  ${COMMERCIAL_URL}
  Pricing:         ${CHECKOUT_URL}
  MCP / Skill:     ${INSTALLER_URL}
`);
}

function assertSafeTargetPath(baseDir: string, relativePath: string): string {
  const normalizedBase = path.resolve(baseDir);
  const resolved = path.resolve(normalizedBase, relativePath);
  if (resolved !== normalizedBase && !resolved.startsWith(`${normalizedBase}${path.sep}`)) {
    throw new Error(`Refusing to write outside target directory: ${relativePath}`);
  }
  return resolved;
}

async function fetchRegistryItem(
  slug: string,
  licenseKey?: string | null,
  options?: { localDev?: boolean },
): Promise<{ item: RegistryItemPayload; source: string }> {
  const local = loadLocalRegistryItem(slug);
  if (local) {
    const isPro = local.tier === "pro" || !FREE_SLUGS.has(slug);
    if (isPro && !options?.localDev && !licenseKey) {
      throw proLicenseError(slug);
    }
    return { item: local, source: "local-registry" };
  }

  const url = `${REGISTRY_BASE_URL}/${slug}.json`;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (licenseKey) {
    headers.Authorization = `Bearer ${licenseKey}`;
  }

  const response = await fetch(url, { headers });
  if (response.status === 402) {
    throw proLicenseError(slug);
  }
  if (response.status === 401) {
    throw new Error(
      `License key was rejected when fetching "${slug}" (HTTP 401).\n` +
        `  Re-authenticate with: npx crisprui auth <your-license-key>\n` +
        `  Manage or purchase a license at ${CHECKOUT_URL}`,
    );
  }
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url} (HTTP ${response.status})`);
  }
  const item = (await response.json()) as RegistryItemPayload;
  return { item, source: url };
}

function printFrameworkInstructions(template: "nextjs" | "vite" | null, wroteMcp: boolean): void {
  if (template === "nextjs") {
    console.log(`
Next.js 15 App Router setup:
  1. Import tokens in app/layout.tsx (after globals.css):
       import "@/styles/crispr-tokens.css";
  2. Ensure Tailwind v4 is loaded in app/globals.css:
       @import "tailwindcss";
  3. Set the theme attribute on <html>:
       <html lang="en" data-theme="light">
  4. Verify tsconfig.json maps "@/*" to "./src/*" (or "./*").
  5. Install shared utilities when adding components:
       npm install clsx tailwind-merge lucide-react
  6. Optional fonts via next/font/google: Instrument_Sans & IBM_Plex_Mono.`);
  } else if (template === "vite") {
    console.log(`
Vite 6 + React 19 + Tailwind v4 setup:
  1. Ensure @tailwindcss/vite is enabled in vite.config.ts and index.css has:
       @import "tailwindcss";
  2. Import tokens in src/main.tsx (after ./index.css):
       import "./styles/crispr-tokens.css";   // adjust path if styles/ is at repo root
  3. Configure the "@" path alias in vite.config.ts and tsconfig.json.
  4. Set data-theme="light" (or "dark") on <html> in index.html.
  5. Install shared utilities when adding components:
       npm install clsx tailwind-merge lucide-react
  6. Load Instrument Sans & IBM Plex Mono fonts in index.html if desired.`);
  }

  if (wroteMcp) {
    console.log(`
MCP setup:
  Point your AI editor (Cursor, Claude Code, Windsurf) at mcp.json, which runs:
    npx -y crisprui mcp`);
  }
}

async function handleInit(args: string[]): Promise<void> {
  const force = args.includes("--force") || args.includes("-f");
  const includeMcp = args.includes("--mcp");
  const rawTemplate = extractFlagValue(args, "--template")?.toLowerCase() ?? null;

  if (rawTemplate !== null && rawTemplate !== "nextjs" && rawTemplate !== "vite") {
    console.error(`Unsupported --template value "${rawTemplate}". Expected "nextjs" or "vite".`);
    process.exitCode = 1;
    return;
  }
  const template = rawTemplate as "nextjs" | "vite" | null;

  const cwd = process.cwd();
  const configPath = path.join(cwd, "crispr.json");

  if (fs.existsSync(configPath) && !force) {
    console.log(`crispr.json already exists at ${configPath} (use --force to overwrite).`);
  } else {
    const config = {
      $schema: `${DOCS_URL}/schema/crispr.json`,
      registry: REGISTRY_BASE_URL,
      ...(template ? { template } : {}),
      tailwind: {
        css: "styles/crispr-tokens.css",
        baseColor: "crisp-slate",
      },
      aliases: {
        components: "@/components/crispr",
        utils: "@/components/crispr/utils",
        styles: "@/styles",
      },
      mcp: `${INSTALLER_URL}/mcp.json`,
      skill: `${INSTALLER_URL}/skill.md`,
    };
    fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, "utf8");
    console.log(`Wrote ${configPath}`);
  }

  const tokensDest = path.join(cwd, "styles", "crispr-tokens.css");
  try {
    const { item, source } = await fetchRegistryItem("tokens", resolveLicenseKey(args));
    const tokenFile = item.files?.[0];
    if (!tokenFile?.content) {
      throw new Error("tokens registry payload did not contain CSS content.");
    }
    fs.mkdirSync(path.dirname(tokensDest), { recursive: true });
    fs.writeFileSync(tokensDest, tokenFile.content, "utf8");
    console.log(`Installed styles/crispr-tokens.css (from ${source})`);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.warn(
      `Warning: could not install tokens.css automatically (${detail}).\n` +
        `Fetch manually from ${REGISTRY_BASE_URL}/tokens.json when online.`,
    );
  }

  let wroteMcp = false;
  if (template === "nextjs" || template === "vite" || includeMcp) {
    const mcpPath = path.join(cwd, "mcp.json");
    if (fs.existsSync(mcpPath) && !force) {
      console.log(`mcp.json already exists at ${mcpPath} (use --force to overwrite).`);
    } else {
      const mcpConfig = {
        mcpServers: {
          crisprui: {
            command: "npx",
            args: ["-y", "crisprui", "mcp"],
          },
        },
      };
      fs.writeFileSync(mcpPath, `${JSON.stringify(mcpConfig, null, 2)}\n`, "utf8");
      console.log(`Wrote ${mcpPath}`);
      wroteMcp = true;
    }
  }

  if (template || wroteMcp) {
    printFrameworkInstructions(template, wroteMcp || includeMcp || template !== null);
  }
}

async function handleAuth(args: string[]): Promise<void> {
  const licensePath = getLicenseFilePath();

  if (args.includes("--logout")) {
    if (fs.existsSync(licensePath)) {
      fs.unlinkSync(licensePath);
      console.log(`Removed saved license key from ${licensePath}`);
    } else {
      console.log(`No saved license key found at ${licensePath}`);
    }
    return;
  }

  if (args.includes("--status")) {
    const resolved = resolveLicenseEntry(args);
    if (!resolved) {
      console.log("No license key configured.");
      console.log(`Get a Pro license at ${CHECKOUT_URL} or run: npx crisprui auth <your-license-key>`);
      return;
    }

    const sourceLabel =
      resolved.source === "flag"
        ? "--license-key flag"
        : resolved.source === "env"
          ? "CRISPRUI_LICENSE_KEY"
          : licensePath;
    console.log(`Active key: ${maskLicenseKey(resolved.key)} (from ${sourceLabel})`);

    const verification = await verifyLicenseKeyRemote(resolved.key);
    if (verification.ok) {
      const tierLabel = verification.plan ?? verification.tier ?? "pro";
      console.log(`Status: verified (plan/tier: ${tierLabel})`);
      return;
    }

    if (verification.reason === "invalid") {
      console.error(`Status: invalid (${verification.message ?? "rejected"})`);
      console.error(`Renew or purchase at ${CHECKOUT_URL}`);
      process.exitCode = 1;
      return;
    }

    console.warn(`Status: could not verify remotely (${verification.message ?? "network error"})`);
    return;
  }

  const key = args.find((arg) => !arg.startsWith("-"))?.trim();
  if (!key) {
    console.error("Usage:\n  crisprui auth <key>\n  crisprui auth --status\n  crisprui auth --logout");
    process.exitCode = 1;
    return;
  }

  console.log(`Verifying license key ${maskLicenseKey(key)} against ${LICENSE_VERIFY_URL}...`);
  const verification = await verifyLicenseKeyRemote(key);
  if (!verification.ok) {
    console.error(
      `License verification failed: ${verification.message ?? verification.reason ?? "unknown error"}`,
    );
    if (verification.reason === "invalid") {
      console.error(`Purchase or manage your Pro license at ${CHECKOUT_URL}`);
    }
    process.exitCode = 1;
    return;
  }

  fs.mkdirSync(path.dirname(licensePath), { recursive: true, mode: 0o700 });
  fs.writeFileSync(licensePath, `${key}\n`, { encoding: "utf8", mode: 0o600 });
  try {
    fs.chmodSync(licensePath, 0o600);
  } catch {
    // Non-POSIX filesystems may ignore chmod
  }

  const tierLabel = verification.plan ?? verification.tier ?? "pro";
  console.log(`Saved verified license key ${maskLicenseKey(key)} to ${licensePath} (mode 0600).`);
  console.log(`Plan/tier: ${tierLabel}`);
}

function handleList(args: string[]): void {
  const asJson = args.includes("--json");
  const tierFilter = extractFlagValue(args, "--tier")?.toLowerCase();
  const catFilter = extractFlagValue(args, "--category")?.toLowerCase();

  const { source, items } = loadRegistryIndex();
  const filtered = items.filter((item) => {
    if (tierFilter && item.tier !== tierFilter) return false;
    if (catFilter && item.category !== catFilter) return false;
    return true;
  });

  if (asJson) {
    console.log(JSON.stringify({ source, count: filtered.length, items: filtered }, null, 2));
    return;
  }

  console.log(`Crispr UI Registry (${source}) — ${filtered.length} items\n`);
  const nameWidth = Math.max(24, ...filtered.map((i) => i.name.length + 2));
  const tierWidth = 6;
  const catWidth = 12;

  console.log(
    `${"SLUG".padEnd(nameWidth)}${"TIER".padEnd(tierWidth)}${"CATEGORY".padEnd(catWidth)}DESCRIPTION`,
  );
  console.log(`${"-".repeat(nameWidth + tierWidth + catWidth + 24)}`);

  for (const item of filtered) {
    console.log(
      `${item.name.padEnd(nameWidth)}${item.tier.padEnd(tierWidth)}${item.category.padEnd(catWidth)}${item.description}`,
    );
  }
}

async function handleAdd(args: string[]): Promise<void> {
  const slugs: string[] = [];
  let targetRoot = process.cwd();
  const localDev = args.includes("--local-dev");
  const licenseKey = resolveLicenseKey(args);

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if ((arg === "--dir" || arg === "--license-key") && args[i + 1]) {
      if (arg === "--dir") {
        targetRoot = path.resolve(args[i + 1]);
      }
      i += 1;
      continue;
    }
    if (arg.startsWith("-")) continue;
    slugs.push(arg.trim().toLowerCase());
  }

  if (slugs.length === 0) {
    console.error("Usage: crisprui add <slug...> [--dir <path>] [--license-key <key>] [--local-dev]");
    process.exitCode = 1;
    return;
  }

  const installed = new Set<string>();
  const npmDeps = new Set<string>();

  const installSlug = async (slug: string): Promise<void> => {
    if (installed.has(slug)) return;
    if (!isValidSlug(slug)) {
      throw new Error(`Invalid component slug: "${slug}"`);
    }

    const { item, source } = await fetchRegistryItem(slug, licenseKey, { localDev });
    installed.add(slug);

    for (const dep of item.dependencies ?? []) {
      npmDeps.add(dep);
    }

    for (const file of item.files ?? []) {
      const normalized =
        file.path.startsWith("components/crispr/") || file.path.startsWith("styles/")
          ? file.path
          : path.posix.join("components/crispr", path.posix.basename(file.path));
      const destPath = assertSafeTargetPath(targetRoot, normalized);
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.writeFileSync(destPath, file.content, "utf8");
      console.log(`  wrote ${path.relative(process.cwd(), destPath)} (${source})`);
    }

    for (const regDep of item.registryDependencies ?? []) {
      if (!installed.has(regDep)) {
        await installSlug(regDep);
      }
    }
  };

  for (const slug of slugs) {
    try {
      console.log(`Installing ${slug}...`);
      await installSlug(slug);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      console.error(`Error installing "${slug}": ${detail}`);
      process.exitCode = 1;
    }
  }

  if (npmDeps.size > 0) {
    console.log(`\nRequired npm packages:\n  npm install ${[...npmDeps].sort().join(" ")}`);
  }
}

const AUDIT_SKIP_DIRS = new Set([
  "node_modules",
  "dist",
  ".git",
  ".next",
  "build",
  "coverage",
  "out",
  ".turbo",
]);

function collectAuditFiles(targetPath: string): string[] {
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) {
    return [targetPath];
  }
  const results: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!AUDIT_SKIP_DIRS.has(entry.name)) {
          walk(path.join(dir, entry.name));
        }
        continue;
      }
      if (entry.isFile() && /\.(?:tsx|jsx)$/i.test(entry.name)) {
        results.push(path.join(dir, entry.name));
      }
    }
  };
  walk(targetPath);
  return results.sort();
}

function handleAudit(args: string[]): void {
  const asJson = args.includes("--json");
  const rawIndustry = extractFlagValue(args, "--industry");
  const pack = rawIndustry ? resolveIndustryPack(rawIndustry) : resolveIndustryPack("eu-ai-act");

  if (!pack) {
    console.error(`Unknown --industry pack "${rawIndustry}".`);
    console.error(`Supported packs: ${INDUSTRY_COMPLIANCE_PACK_IDS.join(", ")}`);
    process.exitCode = 1;
    return;
  }

  let targetArg = ".";
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--industry") {
      i += 1;
      continue;
    }
    if (arg.startsWith("-")) continue;
    targetArg = arg;
    break;
  }

  const targetPath = path.resolve(process.cwd(), targetArg);
  if (!fs.existsSync(targetPath)) {
    console.error(`Audit target not found: ${targetArg}`);
    process.exitCode = 1;
    return;
  }

  const files = collectAuditFiles(targetPath);
  const fileResults: { file: string; result: AuditAgentUxResult }[] = files.map((filePath) => {
    const rel = path.relative(process.cwd(), filePath) || path.basename(filePath);
    const code = fs.readFileSync(filePath, "utf8");
    return { file: rel, result: auditAgentUxCode(code, pack.id) };
  });

  const baselineMeta = auditAgentUxCode("", pack.id).industryPack!;
  const allFindings = fileResults.flatMap((entry) =>
    entry.result.findings.map((finding) => ({ file: entry.file, ...finding })),
  );
  const aggregateScore =
    fileResults.length > 0
      ? Math.round(fileResults.reduce((sum, entry) => sum + entry.result.score, 0) / fileResults.length)
      : 100;
  const aggregateGrade =
    aggregateScore >= 90
      ? "A"
      : aggregateScore >= 75
        ? "B"
        : aggregateScore >= 60
          ? "C"
          : aggregateScore >= 40
            ? "D"
            : "F";

  const checkStatusRank = { finding: 3, pass: 2, not_applicable: 1 } as const;
  const aggregatedChecks = baselineMeta.checks.map((check) => {
    let best: "pass" | "finding" | "not_applicable" = "not_applicable";
    for (const entry of fileResults) {
      const match = entry.result.industryPack?.checks.find((c) => c.id === check.id);
      if (match && checkStatusRank[match.status] > checkStatusRank[best]) {
        best = match.status;
      }
    }
    return { ...check, status: best };
  });

  if (asJson) {
    console.log(
      JSON.stringify(
        {
          version: CRISPR_VERSION,
          target: targetArg,
          filesScanned: files.length,
          score: aggregateScore,
          grade: aggregateGrade,
          findingCount: allFindings.length,
          industryPack: {
            ...baselineMeta,
            checks: aggregatedChecks,
          },
          findings: allFindings,
          files: fileResults,
        },
        null,
        2,
      ),
    );
    return;
  }

  console.log(`Crispr UI Agent UX Audit v${CRISPR_VERSION}`);
  console.log(`Target:   ${targetArg} (${files.length} ${files.length === 1 ? "file" : "files"} scanned)`);
  console.log(`Industry: ${pack.id} — ${pack.name} (${pack.regulationRef})`);
  console.log(`Defaults: Retention ${pack.retentionYears}y · Residency: ${pack.defaultResidency}`);
  if (pack.keyDates && pack.keyDates.length > 0) {
    console.log(
      `Dates:    ${pack.keyDates.map((d) => `${d.reference} (${d.date})`).join(" · ")}`,
    );
  }
  console.log(`Score:    ${aggregateScore}/100 (Grade ${aggregateGrade}) · ${allFindings.length} finding(s)`);

  if (files.length === 0) {
    console.log(`\nNo .tsx or .jsx files found under ${targetArg}.`);
  } else if (allFindings.length === 0) {
    console.log("\nNo governance, AI-slop, accessibility, safety, or pack issues detected.");
  } else {
    console.log("\nFindings:");
    for (const finding of allFindings) {
      const refTag = finding.regulationRef ? ` [${finding.regulationRef}]` : "";
      console.log(`  [${finding.severity.toUpperCase()}] ${finding.file} — ${finding.id}${refTag}`);
      console.log(`    ${finding.message}`);
      if (finding.evidence) {
        console.log(`    evidence: ${finding.evidence}`);
      }
      console.log(`    fix: ${finding.recommendation}`);
    }
  }

  console.log(`\nIndustry Pack Checks (${pack.id}):`);
  for (const check of aggregatedChecks) {
    const label =
      check.status === "pass" ? "PASS   " : check.status === "finding" ? "FINDING" : "N/A    ";
    console.log(`  [${label}] ${check.regulationRef} — ${check.title}`);
  }

  console.log(`\nRecommended Crispr UI Controls (${pack.id}):`);
  for (const control of baselineMeta.recommendedControls) {
    const tierLabel = control.tier === "free" ? "MIT" : "PRO";
    console.log(`  - ${control.slug.padEnd(36)} [${tierLabel}]  ${control.category}`);
  }
  console.log(`\nInstall free controls: npx crisprui add autonomy-badge ai-disclosure-banner`);
  console.log(`Pro licensing:         ${CHECKOUT_URL}`);
}

async function handleRegwatch(args: string[]): Promise<void> {
  const subcommand = args[0];
  const rest = args.slice(1);
  const asJson = rest.includes("--json");

  if (!subcommand || subcommand === "--help" || subcommand === "-h") {
    console.log(`Crispr RegWatch CLI v${CRISPR_VERSION}

Usage:
  crisprui regwatch search --profession <p> --jurisdiction <j> [--no-ai] [--no-financial] [--json]
  crisprui regwatch init --profession <p> --jurisdiction <j> [--cadence weekly|daily|monthly] [--dir .] [--no-ai] [--no-financial] [--json]
  crisprui regwatch sync [--config .crisprui/regwatch.config.json] [--offline] [--json]
`);
    return;
  }

  if (subcommand === "search") {
    const profession = extractFlagValue(rest, "--profession");
    const jurisdiction = extractFlagValue(rest, "--jurisdiction");
    if (!profession || !jurisdiction) {
      console.error(
        "Usage: crisprui regwatch search --profession <p> --jurisdiction <j> [--no-ai] [--no-financial] [--json]",
      );
      process.exitCode = 1;
      return;
    }

    const result = searchComplianceBodies({
      profession,
      jurisdiction,
      includeAiGovernance: !rest.includes("--no-ai"),
      includeFinancial: !rest.includes("--no-financial"),
    });

    if (asJson) {
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    console.log(`Crispr RegWatch Discovery v${CRISPR_VERSION}`);
    console.log(`Profession:   ${result.profession}`);
    console.log(`Jurisdiction: ${result.normalizedJurisdiction} (input: ${result.jurisdiction})`);
    console.log(
      `Matched:      ${result.bodies.length} bodies (sector ${result.matchedByDomain.sector} · financial-aml ${result.matchedByDomain["financial-aml"]} · privacy ${result.matchedByDomain.privacy} · ai-governance ${result.matchedByDomain["ai-governance"]} · consumer-tax ${result.matchedByDomain["consumer-tax"]})`,
    );
    console.log(
      `Packs:        ${result.recommendedIndustryPacks.join(", ") || "none"}`,
    );
    console.log("\nRegulatory Bodies:");
    for (const body of result.bodies) {
      console.log(
        `  - ${body.acronym} (${body.jurisdiction}, ${body.domain}) — ${body.name}`,
      );
      console.log(`    official: ${body.officialUrl}  |  updates: ${body.updatesUrl}`);
      console.log(`    acts:     ${body.statutoryActs.join("; ")}`);
    }
    if (result.upcomingDeadlines.length > 0) {
      console.log("\nTracked Deadlines & Milestones:");
      for (const d of result.upcomingDeadlines) {
        console.log(`  - ${d.date} [${d.severity.toUpperCase()}] ${d.bodyAcronym}: ${d.title} (${d.reference})`);
      }
    }
    console.log(`\nRecommended Crispr UI Slugs:\n  ${result.recommendedCrisprSlugs.join(", ")}`);
    console.log("\nWeb Verification Protocol:");
    for (const step of result.discoveryProtocol) {
      console.log(`  ${step}`);
    }
    console.log(`\nDisclaimer: ${result.disclaimer}`);
    return;
  }

  if (subcommand === "init") {
    const profession = extractFlagValue(rest, "--profession");
    const jurisdiction = extractFlagValue(rest, "--jurisdiction");
    if (!profession || !jurisdiction) {
      console.error(
        "Usage: crisprui regwatch init --profession <p> --jurisdiction <j> [--cadence weekly|daily|monthly] [--dir .] [--no-ai] [--no-financial] [--json]",
      );
      process.exitCode = 1;
      return;
    }

    const rawCadence = (extractFlagValue(rest, "--cadence") ?? "weekly").toLowerCase();
    if (rawCadence !== "weekly" && rawCadence !== "daily" && rawCadence !== "monthly") {
      console.error(`Invalid --cadence "${rawCadence}". Expected "weekly", "daily", or "monthly".`);
      process.exitCode = 1;
      return;
    }
    const targetDir = path.resolve(extractFlagValue(rest, "--dir") ?? process.cwd());

    const result = generateComplianceMonitorFiles({
      profession,
      jurisdiction,
      cadence: rawCadence as WatchCadence,
      targetDir,
      includeAiGovernance: !rest.includes("--no-ai"),
      includeFinancial: !rest.includes("--no-financial"),
      writeFiles: true,
    });

    if (asJson) {
      console.log(
        JSON.stringify(
          {
            targetDir: result.targetDir,
            filesWritten: result.filesWritten,
            config: result.config,
            files: result.files.map((f) => ({ path: f.path, absolutePath: f.absolutePath })),
          },
          null,
          2,
        ),
      );
      return;
    }

    console.log(`Crispr RegWatch Monitor Initialized v${CRISPR_VERSION}`);
    console.log(`Directory:    ${result.targetDir}`);
    console.log(`Profession:   ${result.config.profession}`);
    console.log(`Jurisdiction: ${result.config.jurisdiction}`);
    console.log(`Cadence:      ${result.config.cadence} (${result.config.cron})`);
    console.log(`Bodies:       ${result.config.bodies.length}`);
    console.log(`Packs:        ${result.config.packIds.join(", ") || "none"}`);
    console.log("\nFiles written:");
    for (const file of result.files) {
      console.log(`  - ${file.path}`);
    }
    console.log(
      `\nNext step: npx crisprui regwatch sync --config ${path.join(result.targetDir, ".crisprui", "regwatch.config.json")} --offline`,
    );
    return;
  }

  if (subcommand === "sync") {
    const configPath =
      extractFlagValue(rest, "--config") ?? path.join(process.cwd(), ".crisprui", "regwatch.config.json");
    const offline = rest.includes("--offline");

    const result = await runComplianceSync({ configPath, offline });
    if (asJson) {
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    console.log(`Crispr RegWatch Sync v${CRISPR_VERSION}${offline ? " (offline)" : ""}`);
    console.log(`Config:   ${result.configPath}`);
    console.log(`State:    ${result.statePath}`);
    console.log(`Rules:    ${result.rulesPath}`);
    console.log(`Log:      ${result.logPath}`);
    console.log(
      `Summary:  ${result.bodiesChecked} checked · ${result.baselineCount} baseline · ${result.changedCount} updated · ${result.unchangedCount} unchanged · ${result.errorCount} error(s) · ${result.offlineCount} offline`,
    );
    if (result.upcomingDeadlines.length > 0) {
      console.log("\nDeadlines (<= 400 days):");
      for (const d of result.upcomingDeadlines) {
        const timing = d.daysUntil >= 0 ? `in ${d.daysUntil}d` : `${Math.abs(d.daysUntil)}d ago`;
        console.log(`  - ${d.date} (${timing}) [${d.severity.toUpperCase()}] ${d.bodyAcronym}: ${d.title}`);
      }
    }
    console.log(`\nDisclaimer: ${result.disclaimer}`);
    return;
  }

  console.error(
    `Unknown regwatch subcommand: "${subcommand}". Expected "search", "init", or "sync".`,
  );
  process.exitCode = 1;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === "--help" || command === "-h" || command === "help") {
    printHelp();
    return;
  }

  if (command === "--version" || command === "-v") {
    console.log(CRISPR_VERSION);
    return;
  }

  switch (command) {
    case "init":
      await handleInit(args.slice(1));
      return;
    case "list":
      handleList(args.slice(1));
      return;
    case "auth":
      await handleAuth(args.slice(1));
      return;
    case "add":
      await handleAdd(args.slice(1));
      return;
    case "audit":
      handleAudit(args.slice(1));
      return;
    case "regwatch":
      await handleRegwatch(args.slice(1));
      return;
    case "mcp":
      startMcpServer();
      return;
    default:
      console.error(`Unknown command: "${command}". Run "crisprui --help" for usage.`);
      process.exitCode = 1;
  }
}

main().catch((err) => {
  const detail = err instanceof Error ? err.message : String(err);
  console.error(`[crisprui] ${detail}`);
  process.exit(1);
});
