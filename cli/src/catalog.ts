import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const CRISPR_VERSION = "0.4.0";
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

export type IndustryCompliancePackId =
  | "eu-ai-act"
  | "gdpr-privacy"
  | "finra-sox-dora"
  | "hipaa-healthcare"
  | "legal-privilege"
  | "soc2-iso42001"
  | "supply-chain-trade"
  | "regulated-property";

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

export interface IndustryAuditRule {
  id: string;
  severity: "critical" | "high" | "medium" | "low";
  regulationRef: string;
  title: string;
  triggerPattern: string;
  passPattern: string;
  recommendation: string;
  recommendedSlugs: string[];
}

export interface IndustryCompliancePack {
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
  auditRules: IndustryAuditRule[];
  recommendedSlugs: string[];
}

export const INDUSTRY_COMPLIANCE_PACK_IDS: readonly IndustryCompliancePackId[] = [
  "eu-ai-act",
  "gdpr-privacy",
  "finra-sox-dora",
  "hipaa-healthcare",
  "legal-privilege",
  "soc2-iso42001",
  "supply-chain-trade",
  "regulated-property",
] as const;

export const INDUSTRY_COMPLIANCE_PACKS: Record<IndustryCompliancePackId, IndustryCompliancePack> = {
  "eu-ai-act": {
    id: "eu-ai-act",
    name: "EU AI Act (Digital Omnibus Aligned)",
    shortName: "EU AI Act",
    industry: "Cross-Sector AI",
    regulationRef: "Reg. (EU) 2024/1689 · (EU) 2026/1744",
    retentionYears: 10,
    defaultResidency: "EU (eu-central-1)",
    jurisdictions: ["EU/EEA", "Global (Extraterritorial)"],
    summary:
      "Article 50 transparency & provenance marking (live Aug 2, 2026), Art. 111(4) legacy grace (Dec 2, 2026), human oversight (Art. 14), event logging (Art. 12), and Annex III readiness (Dec 2, 2027).",
    keyDates: [
      { label: "Article 50 transparency live", date: "2026-08-02", reference: "Art. 50" },
      { label: "Legacy generative labeling grace ends", date: "2026-12-02", reference: "Art. 111(4)" },
      { label: "Annex III high-risk conformity", date: "2027-12-02", reference: "Reg. (EU) 2026/1744 · Annex III" },
    ],
    auditRules: [
      {
        id: "eu-ai-act-watermarking",
        severity: "high",
        regulationRef: "EU AI Act Art. 50",
        title: "Synthetic output provenance & machine-readable marking",
        triggerPattern: "\\b(syntheticMedia|generatedImage|generatedAudio|deepfake|aiMedia|voiceClone|ttsOutput)\\b",
        passPattern: "\\b(WatermarkingBadge|watermarking-badge|c2pa|provenance|AIDisclosureBanner|ai-disclosure-banner)\\b",
        recommendation:
          "Attach WatermarkingBadge and AIDisclosureBanner citing Art. 50 (live Aug 2, 2026; legacy grace ends Dec 2, 2026).",
        recommendedSlugs: ["watermarking-badge", "ai-disclosure-banner"],
      },
      {
        id: "eu-ai-act-decision-logging",
        severity: "medium",
        regulationRef: "EU AI Act Art. 12",
        title: "Automatic event & decision audit logging",
        triggerPattern: "\\b(highRisk|annexIII|creditScore|hiringDecision|eligibilityScore|autonomousDecision)\\b",
        passPattern: "\\b(AuditLedgerRow|audit-ledger-row|auditLog|decisionLog|logDecision)\\b",
        recommendation:
          "Log tamper-evident prompts, confidence, and reviewer outcomes with AuditLedgerRow and pair with ApprovalDiffGate (Art. 14).",
        recommendedSlugs: ["audit-ledger-row", "approval-diff-gate"],
      },
    ],
    recommendedSlugs: ["ai-disclosure-banner","approval-diff-gate","global-circuit-breaker","audit-ledger-row","watermarking-badge","data-residency-pill","eu-ai-act-compliance-page","eu-compliance-command-workspace"],
  },
  "gdpr-privacy": {
    id: "gdpr-privacy",
    name: "GDPR & Data Privacy",
    shortName: "GDPR",
    industry: "Data Privacy",
    regulationRef: "GDPR · Reg. (EU) 2016/679 Art. 5–46",
    retentionYears: 6,
    defaultResidency: "EU/EEA (eu-west-1)",
    jurisdictions: ["EU/EEA", "UK (Adequacy Alignment)"],
    summary:
      "Data minimization and PII prompt redaction, Art. 15/17 30-day erasure SLA, Art. 22 automated decision safeguards, Art. 33 72h breach notice, and EU/EEA residency controls.",
    auditRules: [
      {
        id: "gdpr-pii-redaction",
        severity: "critical",
        regulationRef: "GDPR Art. 5(1)(c)",
        title: "PII minimization & redaction before model prompts",
        triggerPattern: "\\b(email|ssn|nationalId|iban|phoneNumber|passport|dateOfBirth|homeAddress)\\b",
        passPattern: "\\b(PiiRedactionHighlighter|pii-redaction-highlighter|redactPii|maskPii|piiMask)\\b",
        recommendation:
          "Mask personal data before display or model dispatch using PiiRedactionHighlighter or pii-masking-inspector-module.",
        recommendedSlugs: ["pii-redaction-highlighter", "pii-masking-inspector-module"],
      },
      {
        id: "gdpr-erasure-residency",
        severity: "high",
        regulationRef: "GDPR Art. 17 & Art. 44–46",
        title: "Erasure workflow & data residency tagging",
        triggerPattern: "\\b(deleteUser|erasureRequest|dsar|dataSubject|crossBorder|transferData)\\b",
        passPattern: "\\b(PrivacyErasureRequestCard|privacy-erasure-request-card|DataResidencyPill|data-residency-pill)\\b",
        recommendation:
          "Surface 30-day erasure tracking with PrivacyErasureRequestCard and pin region metadata using DataResidencyPill.",
        recommendedSlugs: ["privacy-erasure-request-card", "data-residency-pill"],
      },
    ],
    recommendedSlugs: ["pii-redaction-highlighter","privacy-erasure-request-card","consent-audit-toggle","data-residency-pill","audit-ledger-row","pii-masking-inspector-module","pii-vault-audit-page","data-residency-controls-page"],
  },
  "finra-sox-dora": {
    id: "finra-sox-dora",
    name: "FINRA / SOX / DORA",
    shortName: "FINRA/SOX/DORA",
    industry: "Financial Services",
    regulationRef: "DORA · FINRA 3110/4511 · SOX §302/§404",
    retentionYears: 7,
    defaultResidency: "Pinned Regional Vault",
    jurisdictions: ["EU/EEA", "United States"],
    summary:
      "DORA Art. 19 4h ICT incident notice & Art. 28 third-party register, FINRA 3110 supervisory review, 4511/17a-4 WORM retention (6+ yrs), and SOX §302/§404 segregation of duties.",
    auditRules: [
      {
        id: "finra-dual-control-payout",
        severity: "critical",
        regulationRef: "SOX §404 · FINRA 3110",
        title: "Dual-control approval on disbursements & bank changes",
        triggerPattern: "\\b(payout|disbursement|wireTransfer|bankAccount|routingNumber|iban|ledgerPost|journalEntry|reconcil\\w*)\\b",
        passPattern: "\\b(PreparedPaymentSlide|prepared-payment-slide|BankChangeVerificationCard|QuorumApprovalQueue|dualControl|quorum|ApprovalDiffGate)\\b",
        recommendation:
          "Require dual-control sign-off via PreparedPaymentSlide, BankChangeVerificationCard, or quorum-approval-queue-module.",
        recommendedSlugs: ["prepared-payment-slide", "bank-change-verification-card", "quorum-approval-queue-module"],
      },
      {
        id: "finra-worm-period-lock",
        severity: "high",
        regulationRef: "FINRA 4511 · DORA Art. 19",
        title: "Immutable WORM ledger & fiscal period lock",
        triggerPattern: "\\b(fiscalPeriod|closeBook|financialRecord|clientCommunication|tradeOrder|ictIncident)\\b",
        passPattern: "\\b(AuditLedgerRow|audit-ledger-row|FiscalPeriodLockControl|fiscal-period-lock-control|IncidentReportDrawer)\\b",
        recommendation:
          "Record immutable entries via AuditLedgerRow, lock closed periods with FiscalPeriodLockControl, and escalate ICT incidents cleanly.",
        recommendedSlugs: ["fiscal-period-lock-control", "audit-ledger-row"],
      },
    ],
    recommendedSlugs: ["prepared-payment-slide","bank-change-verification-card","fiscal-period-lock-control","quorum-approval-queue-module","audit-ledger-row","approval-diff-gate","aml-kyc-case-review-workspace","finance-reconciliation-page"],
  },
  "hipaa-healthcare": {
    id: "hipaa-healthcare",
    name: "HIPAA Healthcare",
    shortName: "HIPAA",
    industry: "Healthcare",
    regulationRef: "HIPAA · 45 CFR §164",
    retentionYears: 6,
    defaultResidency: "US HIPAA-Eligible (BAA)",
    jurisdictions: ["United States"],
    summary:
      "§164.502(b) minimum-necessary ePHI exposure, §164.504(e) BAA verification, §164.312(b) access & mutation audit logs, clinician sign-off, and §164.404 60-day breach SLA.",
    auditRules: [
      {
        id: "hipaa-phi-minimization",
        severity: "critical",
        regulationRef: "45 CFR §164.502(b)",
        title: "Minimum-necessary ePHI redaction & access controls",
        triggerPattern: "\\b(ephi|phi|mrn|patientRecord|diagnosis|icd10|prescription|clinicalNote|healthRecord)\\b",
        passPattern: "\\b(PiiRedactionHighlighter|pii-redaction-highlighter|HumanOversightSignoff|minimumNecessary|redactPhi)\\b",
        recommendation:
          "Mask non-essential patient identifiers with PiiRedactionHighlighter and require clinician sign-off via HumanOversightSignoff.",
        recommendedSlugs: ["pii-redaction-highlighter", "human-oversight-signoff"],
      },
      {
        id: "hipaa-breach-audit",
        severity: "high",
        regulationRef: "45 CFR §164.312(b) & §164.404",
        title: "ePHI mutation audit & 60-day breach intake",
        triggerPattern: "\\b(patientExport|phiDisclosure|clinicalTriage|breachNotice|baaVerified)\\b",
        passPattern: "\\b(AuditLedgerRow|audit-ledger-row|IncidentReportDrawer|incident-report-drawer|DataResidencyPill)\\b",
        recommendation:
          "Record ePHI access in AuditLedgerRow, pin BAA-covered regions with DataResidencyPill, and route breaches through IncidentReportDrawer.",
        recommendedSlugs: ["audit-ledger-row", "incident-report-drawer"],
      },
    ],
    recommendedSlugs: ["pii-redaction-highlighter","human-oversight-signoff","audit-ledger-row","data-residency-pill","incident-report-drawer","consent-audit-toggle","clinical-triage-console-workspace","pharmacovigilance-signal-workspace"],
  },
  "legal-privilege": {
    id: "legal-privilege",
    name: "Legal Privilege & Ethical Walls",
    shortName: "LegalOps",
    industry: "Legal Services",
    regulationRef: "Model Rules 1.6 / 1.10 · Op. 512",
    retentionYears: 10,
    defaultResidency: "Client-Pinned Matter Vault",
    jurisdictions: ["United States", "UK", "EU/EEA"],
    summary:
      "Rule 1.10 ethical walls & matter isolation, Rule 1.6 privilege preservation, ABA Op. 512 citation checks & attorney sign-off, and litigation hold preservation logs.",
    auditRules: [
      {
        id: "legal-citation-verification",
        severity: "high",
        regulationRef: "ABA Op. 512",
        title: "Source citation verification & supervising attorney sign-off",
        triggerPattern: "\\b(legalBrief|caseCitation|statute|contractClause|redline|clientOpinion|courtFiling)\\b",
        passPattern: "\\b(CitationChip|citation-chip|HumanOversightSignoff|human-oversight-signoff|ReasoningAccordion)\\b",
        recommendation:
          "Link every legal assertion to source records with CitationChip and gate external sharing behind HumanOversightSignoff.",
        recommendedSlugs: ["citation-chip", "human-oversight-signoff", "reasoning-accordion"],
      },
      {
        id: "legal-ethical-wall-hold",
        severity: "critical",
        regulationRef: "Model Rules 1.6 / 1.10",
        title: "Matter-scope ethical wall & litigation hold lock",
        triggerPattern: "\\b(matterId|litigationHold|privileged|attorneyClient|conflictScreen|discoveryExport)\\b",
        passPattern: "\\b(RecordLockBadge|record-lock-badge|EvidenceBundleExporter|AuditLedgerRow|ethicalWall)\\b",
        recommendation:
          "Indicate preservation locks with RecordLockBadge and export defensible hold bundles via EvidenceBundleExporter.",
        recommendedSlugs: ["record-lock-badge", "evidence-bundle-exporter"],
      },
    ],
    recommendedSlugs: ["citation-chip","reasoning-accordion","record-lock-badge","human-oversight-signoff","audit-ledger-row","evidence-bundle-exporter","contract-redline-review-workspace","e-discovery-triage-workspace"],
  },
  "soc2-iso42001": {
    id: "soc2-iso42001",
    name: "SOC 2 Type II & ISO/IEC 42001",
    shortName: "SOC 2/42001",
    industry: "Cloud & Enterprise AI",
    regulationRef: "ISO/IEC 42001 · SOC 2 TSC (CC6/CC7)",
    retentionYears: 7,
    defaultResidency: "Multi-Region SOC 2",
    jurisdictions: ["Global"],
    summary:
      "ISO 42001 A.6 AI impact assessments & A.9 stakeholder notices, SOC 2 CC6.1 logical access controls, CC7.2 anomaly halt, and evidence pack snapshots.",
    auditRules: [
      {
        id: "soc2-access-matrix",
        severity: "high",
        regulationRef: "SOC 2 CC6.1",
        title: "Role-based access boundaries & tenant isolation",
        triggerPattern: "\\b(rbac|roleChange|adminAccess|tenantScope|permissionGrant|apiScope|ssoConfig)\\b",
        passPattern: "\\b(RolePermissionMatrix|role-permission-matrix|TwoFactorEnrollmentCard|AuditLedgerRow)\\b",
        recommendation:
          "Visualize and verify least-privilege access grants using RolePermissionMatrix paired with AuditLedgerRow.",
        recommendedSlugs: ["role-permission-matrix", "audit-ledger-row"],
      },
      {
        id: "iso42001-model-card-evidence",
        severity: "medium",
        regulationRef: "ISO/IEC 42001 A.6 / A.9",
        title: "Model card transparency & control evidence snapshots",
        triggerPattern: "\\b(modelCard|aimsPolicy|controlEvidence|typeII|auditSnapshot|complianceExport)\\b",
        passPattern: "\\b(ModelCardSheet|model-card-sheet|EvidencePackBuilder|evidence-pack-builder-module|CrossFrameworkControlMap)\\b",
        recommendation:
          "Expose model provenance via ModelCardSheet and freeze auditor-ready snapshots with evidence-pack-builder-module.",
        recommendedSlugs: ["model-card-sheet", "evidence-pack-builder-module"],
      },
    ],
    recommendedSlugs: ["role-permission-matrix","compliance-readiness-gauge","cross-framework-control-map","evidence-pack-builder-module","global-circuit-breaker","audit-ledger-row","model-card-sheet","industry-compliance-matrix-page"],
  },
  "supply-chain-trade": {
    id: "supply-chain-trade",
    name: "Supply Chain & Trade Controls",
    shortName: "Global Trade",
    industry: "Global Trade",
    regulationRef: "OFAC · EU 2021/821 · EAR · CBAM",
    retentionYears: 5,
    defaultResidency: "EU / US Customs Archive",
    jurisdictions: ["EU/EEA", "United States", "UK"],
    summary:
      "OFAC/EU sanctions & denied-party hold gates, EU 2021/821 dual-use license checks, 5-year customs evidence archiving, and CBAM/CSDDD supplier due diligence.",
    auditRules: [
      {
        id: "trade-sanctions-gate",
        severity: "critical",
        regulationRef: "OFAC · EU 2021/821",
        title: "Sanctions screening & dual-use release gate",
        triggerPattern: "\\b(sanction|watchlist|deniedParty|ofac|eccn|dualUse|exportClearance|customsRelease)\\b",
        passPattern: "\\b(ApprovalDiffGate|approval-diff-gate|JurisdictionRuleEvaluator|jurisdiction-rule-evaluator|GlobalCircuitBreaker)\\b",
        recommendation:
          "Hold flagged shipments behind JurisdictionRuleEvaluator and ApprovalDiffGate before customs release.",
        recommendedSlugs: ["jurisdiction-rule-evaluator", "approval-diff-gate"],
      },
      {
        id: "trade-origin-evidence",
        severity: "medium",
        regulationRef: "CBAM · CSDDD · Customs 5Y",
        title: "Origin, tariff & emissions evidence bundle",
        triggerPattern: "\\b(hsCode|tariff|certificateOfOrigin|cbam|csddd|supplierAudit|customsFiling)\\b",
        passPattern: "\\b(EvidenceBundleExporter|evidence-bundle-exporter|ObligationChecklistMatrix|obligation-checklist-matrix)\\b",
        recommendation:
          "Track due-diligence obligations in ObligationChecklistMatrix and archive 5-year filings with EvidenceBundleExporter.",
        recommendedSlugs: ["obligation-checklist-matrix", "evidence-bundle-exporter"],
      },
    ],
    recommendedSlugs: ["jurisdiction-rule-evaluator","obligation-checklist-matrix","approval-diff-gate","evidence-bundle-exporter","audit-ledger-row","data-residency-pill","regulatory-filing-room-workspace","supply-chain-exception-workspace"],
  },
  "regulated-property": {
    id: "regulated-property",
    name: "Regulated Property & Client Money",
    shortName: "Property Ops",
    industry: "Property & Leasing",
    regulationRef: "Client-Money & Statutory Notice Standards",
    retentionYears: 7,
    defaultResidency: "Local Country-Pinned",
    jurisdictions: ["Multi-Jurisdiction (Country-Pinned)"],
    summary:
      "Segregated client-money & three-way reconciliation, custodial deposit protection proof, statutory tenancy notice timers, safety inspection records, and fair-leasing safeguards.",
    auditRules: [
      {
        id: "property-client-money-ledger",
        severity: "critical",
        regulationRef: "CM-01 · DP-02",
        title: "Segregated client-money reconciliation & deposit deductions",
        triggerPattern: "\\b(clientMoney|trustAccount|depositDeduction|rentLedger|ownerPayout|escrowBalance|securityDeposit)\\b",
        passPattern: "\\b(LedgerEntryGrid|ledger-entry-grid|BankChangeVerificationCard|DisputeResolutionCard|AuditLedgerRow)\\b",
        recommendation:
          "Reconcile segregated trust balances in LedgerEntryGrid and require itemized approval before deposit deductions.",
        recommendedSlugs: ["ledger-entry-grid", "bank-change-verification-card", "dispute-resolution-card"],
      },
      {
        id: "property-statutory-notice",
        severity: "high",
        regulationRef: "NT-03 · FL-05",
        title: "Statutory tenancy notice timers & delivery evidence",
        triggerPattern: "\\b(tenancyNotice|evictionNotice|rentIncreaseNotice|leaseTermination|adverseAction|tenantScreening)\\b",
        passPattern: "\\b(StatutoryNoticeTimer|statutory-notice-timer|AuditLedgerRow|ApprovalDiffGate)\\b",
        recommendation:
          "Enforce jurisdictional notice lead times with StatutoryNoticeTimer and log verifiable delivery proof in AuditLedgerRow.",
        recommendedSlugs: ["statutory-notice-timer", "audit-ledger-row"],
      },
    ],
    recommendedSlugs: ["statutory-notice-timer","ledger-entry-grid","bank-change-verification-card","dispute-resolution-card","audit-ledger-row","pii-redaction-highlighter","finance-reconciliation-page","compliance-ledger-page"],
  },
};

export const FALLBACK_REGISTRY_ITEMS: RegistryIndexItem[] = [
  {
    "name": "tokens",
    "type": "registry:style",
    "title": "Crispr Design Tokens",
    "category": "tokens",
    "tier": "free",
    "description": "Canonical Crisp Day (light) and Precision Night (dark) --cr-* CSS custom properties, geometry, typography, and motion tokens.",
    "dependencies": [],
    "registryDependencies": [],
    "files": [
      {
        "path": "styles/crispr-tokens.css",
        "type": "registry:style"
      }
    ]
  },
  {
    "name": "cn-utils",
    "type": "registry:lib",
    "title": "Class Name Utilities",
    "category": "shell",
    "tier": "free",
    "description": "Tailwind class merging helper built on clsx and tailwind-merge.",
    "dependencies": [
      "clsx",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/utils.ts",
        "type": "registry:lib"
      }
    ]
  },
  {
    "name": "ai-disclosure-banner",
    "type": "registry:component",
    "title": "AI Disclosure Banner",
    "category": "compliance",
    "tier": "free",
    "description": "EU AI Act Article 50 transparency banner marking AI-generated content and human oversight.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "badge",
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/AIDisclosureBanner.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "agent-composer",
    "type": "registry:component",
    "title": "Agent Composer",
    "category": "shell",
    "tier": "pro",
    "description": "Agent Composer component from Crispr UI.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/AgentComposer.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "agent-handoff-timeline",
    "type": "registry:component",
    "title": "Agent Handoff Timeline",
    "category": "telemetry",
    "tier": "pro",
    "description": "Chronological multi-agent delegation timeline showing role transitions, context diffs, handoff status, and approval decisions.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/AgentHandoffTimeline.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "agent-run-waterfall",
    "type": "registry:component",
    "title": "Agent Run Waterfall",
    "category": "telemetry",
    "tier": "pro",
    "description": "Nested millisecond span waterfall for agent turns, LLM calls, tool executions, retrieval hops, and guardrail checks.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/AgentRunWaterfall.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "agentic-shell",
    "type": "registry:component",
    "title": "Agentic Shell",
    "category": "shell",
    "tier": "pro",
    "description": "Three-pane governed workspace shell combining 53px Icon Rail, collapsible Workbar, canvas, and Inspector.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils",
      "icon-rail",
      "inspector-panel",
      "resizable-splitter",
      "workbar"
    ],
    "files": [
      {
        "path": "components/crispr/AgenticShell.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "aging-report-matrix",
    "type": "registry:component",
    "title": "Aging Report Matrix",
    "category": "data",
    "tier": "pro",
    "description": "AR/AP invoice aging matrix with minor-unit currency buckets, counterparty drill-downs, and ledger-side switching.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/AgingReportMatrix.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "approval-diff-gate",
    "type": "registry:component",
    "title": "Approval Diff Gate",
    "category": "oversight",
    "tier": "pro",
    "description": "Human-in-the-loop approval gate with before/after diffs, risk tier, cost estimate, and rejection rationale.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "badge",
      "button",
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/ApprovalDiffGate.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "approval-slas-widget",
    "type": "registry:component",
    "title": "Approval SLAs Widget",
    "category": "oversight",
    "tier": "pro",
    "description": "Approval queue SLA countdown tracker with target thresholds, auto-escalation toggle, and one-click escalate actions.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/ApprovalSlasWidget.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "artifact-preview-pane",
    "type": "registry:component",
    "title": "Artifact Preview Pane",
    "category": "shell",
    "tier": "pro",
    "description": "Multi-mode artifact viewer switching between rendered Markdown, raw source, structured JSON, and line-level diff tabs.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/ArtifactPreviewPane.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "attestation-receipt-card",
    "type": "registry:component",
    "title": "Attestation Receipt Card",
    "category": "compliance",
    "tier": "pro",
    "description": "Tamper-evident verification receipt card showing actor, agent, policy hash, signature verification state, and copyable JSON proof.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/AttestationReceiptCard.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "audit-ledger-row",
    "type": "registry:component",
    "title": "Audit Ledger Row",
    "category": "compliance",
    "tier": "pro",
    "description": "Single immutable audit row with actor, action, policy outcome, timestamp, and hash.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "badge",
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/AuditLedgerRow.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "audit-terminal",
    "type": "registry:component",
    "title": "Audit Terminal",
    "category": "compliance",
    "tier": "pro",
    "description": "Filterable streaming execution and audit terminal with severity pills, pause buffering, copyable traces, and payload drawer.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "badge",
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/AuditTerminal.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "autonomy-badge",
    "type": "registry:component",
    "title": "Autonomy Badge",
    "category": "oversight",
    "tier": "free",
    "description": "Standardized L0-L5 autonomy level indicator for agentic workflows.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/AutonomyBadge.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "badge",
    "type": "registry:component",
    "title": "Badge",
    "category": "shell",
    "tier": "free",
    "description": "Compact status and metadata badge supporting semantic Crisp UI tones and optional dot.",
    "dependencies": [],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/Badge.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "bank-change-verification-card",
    "type": "registry:component",
    "title": "Bank Change Verification Card",
    "category": "oversight",
    "tier": "pro",
    "description": "Payee bank-detail change review card with side-by-side account snapshots, fraud risk signal, callback outcome, and hold/approve gates.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/BankChangeVerificationCard.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "bank-rule-condition-builder",
    "type": "registry:component",
    "title": "Bank Rule Condition Builder",
    "category": "data",
    "tier": "pro",
    "description": "Interactive reconciliation rule builder combining match modes, typed conditions, GL account mapping, and live sample-transaction preview.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/BankRuleConditionBuilder.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "banner-alert",
    "type": "registry:component",
    "title": "Banner Alert",
    "category": "shell",
    "tier": "free",
    "description": "Hairline contextual alert banner with semantic tones, ARIA alert/status role, inline action, and optional dismiss.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/BannerAlert.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "blast-radius-preview",
    "type": "registry:component",
    "title": "Blast Radius Preview",
    "category": "oversight",
    "tier": "pro",
    "description": "Pre-execution impact panel enumerating affected systems, downstream agents, reversibility score, and recovery method before approval.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/BlastRadiusPreview.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "button",
    "type": "registry:component",
    "title": "Button",
    "category": "shell",
    "tier": "free",
    "description": "Accessible action button with primary, secondary, ghost, and danger variants plus loading state.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/Button.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "chat-dock",
    "type": "registry:component",
    "title": "Chat Dock",
    "category": "shell",
    "tier": "pro",
    "description": "Corner record-chat dock launcher with unread badges, arrival toasts, thread switcher, and mobile sheet.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils",
      "record-chat-panel"
    ],
    "files": [
      {
        "path": "components/crispr/ChatDock.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "citation-chip",
    "type": "registry:component",
    "title": "Citation Chip",
    "category": "compliance",
    "tier": "pro",
    "description": "Inline provenance chip linking agent assertions to source records.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/CitationChip.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "command-keycap",
    "type": "registry:component",
    "title": "Command Keycap",
    "category": "shell",
    "tier": "free",
    "description": "Monospace keyboard shortcut chord pill with crisp hairline raised keycap styling.",
    "dependencies": [],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/CommandKeycap.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "comparison-diff-table",
    "type": "registry:component",
    "title": "Comparison Diff Table",
    "category": "data",
    "tier": "pro",
    "description": "Column-pinnable structured comparison matrix with diffs-only filtering for evaluating plans, models, versions, or policy packs.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/ComparisonDiffTable.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "compliance-framework-provider",
    "type": "registry:component",
    "title": "Compliance Framework Provider",
    "category": "compliance",
    "tier": "pro",
    "description": "Composable React context provider, regulation-pack registry, industry presets, and summary strip driving multi-jurisdiction compliance UIs.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/ComplianceFrameworkProvider.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "compliance-gap-report-card",
    "type": "registry:component",
    "title": "Compliance Gap Report Card",
    "category": "compliance",
    "tier": "pro",
    "description": "Control-coverage gap assessment card comparing implemented Crispr controls against active frameworks with selectable report export.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils",
      "compliance-framework-provider"
    ],
    "files": [
      {
        "path": "components/crispr/ComplianceGapReportCard.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "compliance-readiness-gauge",
    "type": "registry:component",
    "title": "Compliance Readiness Gauge",
    "category": "compliance",
    "tier": "pro",
    "description": "Multi-pillar compliance readiness gauge with interactive pillar selection, control-level status breakdowns, and completion percentages.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/ComplianceReadinessGauge.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "confidence-meter",
    "type": "registry:component",
    "title": "Confidence Meter",
    "category": "telemetry",
    "tier": "pro",
    "description": "Determinate confidence bar with tabular percentage readout and threshold tones.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/ConfidenceMeter.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "consent-audit-toggle",
    "type": "registry:component",
    "title": "Consent Audit Toggle",
    "category": "compliance",
    "tier": "pro",
    "description": "Lawful-basis consent toggle capturing GDPR purpose code, active basis selection, and an append-only audit change log.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/ConsentAuditToggle.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "context-window-meter",
    "type": "registry:component",
    "title": "Context Window Meter",
    "category": "telemetry",
    "tier": "pro",
    "description": "Segmented prompt-capacity meter breaking down system instructions, tool schemas, RAG chunks, and chat history against model limits.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/ContextWindowMeter.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "cost-breakdown-bar",
    "type": "registry:component",
    "title": "Cost Breakdown Bar",
    "category": "telemetry",
    "tier": "pro",
    "description": "Interactive stacked spend-allocation bar with clickable category filters, period label, currency formatting, and share percentages.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/CostBreakdownBar.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "cron-schedule-matrix",
    "type": "registry:component",
    "title": "Cron Schedule Matrix",
    "category": "shell",
    "tier": "pro",
    "description": "Visual cron expression editor and schedule matrix with timezone labeling, natural-language preview, and upcoming run timestamps.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/CronScheduleMatrix.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "cross-framework-control-map",
    "type": "registry:component",
    "title": "Cross-Framework Control Map",
    "category": "compliance",
    "tier": "pro",
    "description": "Control harmonization matrix mapping shared Crispr controls across active regulatory packs with shared-only and scope filters.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils",
      "compliance-framework-provider"
    ],
    "files": [
      {
        "path": "components/crispr/CrossFrameworkControlMap.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "custodian-tag",
    "type": "registry:component",
    "title": "Custodian Tag",
    "category": "shell",
    "tier": "pro",
    "description": "Custodian Tag component from Crispr UI.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/CustodianTag.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "data-residency-pill",
    "type": "registry:component",
    "title": "Data Residency Pill",
    "category": "compliance",
    "tier": "pro",
    "description": "Interactive sovereign-region pill with expandable transfer-hop chain, residency details, and optional controlled region switcher.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/DataResidencyPill.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "delegation-mandate-card",
    "type": "registry:component",
    "title": "Delegation Mandate Card",
    "category": "oversight",
    "tier": "pro",
    "description": "Human-to-agent delegation card displaying custodian owner, allowed/denied scopes, spending cap ceiling, and live TTL countdown.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/DelegationMandateCard.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "dispute-resolution-card",
    "type": "registry:component",
    "title": "Dispute Resolution Card",
    "category": "oversight",
    "tier": "pro",
    "description": "Invoice dispute case card tracking disputed hold amounts, reason codes, counterparty details, and chronological resolution events.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/DisputeResolutionCard.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "dry-run-simulator-panel",
    "type": "registry:component",
    "title": "Dry-Run Simulator Panel",
    "category": "oversight",
    "tier": "pro",
    "description": "Sandbox simulation runner comparing shadow vs live execution modes with scenario picker and structured field-level diff previews.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/DryRunSimulatorPanel.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "empty-state",
    "type": "registry:component",
    "title": "Empty State",
    "category": "shell",
    "tier": "free",
    "description": "Crisp empty-surface placeholder with icon slot, concise copy, and primary action.",
    "dependencies": [],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/EmptyState.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "escalation-chain-card",
    "type": "registry:component",
    "title": "Escalation Chain Card",
    "category": "oversight",
    "tier": "pro",
    "description": "Tiered incident escalation ladder with active step progression, target-tier override selector, escalate, and resolve controls.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/EscalationChainCard.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "eval-scorecard-table",
    "type": "registry:component",
    "title": "Eval Scorecard Table",
    "category": "telemetry",
    "tier": "pro",
    "description": "Baseline-versus-candidate evaluation suite table presenting paired metric scores, regressions, deltas, and pass thresholds.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/EvalScorecardTable.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "evidence-bundle-exporter",
    "type": "registry:component",
    "title": "Evidence Bundle Exporter",
    "category": "compliance",
    "tier": "pro",
    "description": "Audit artifact packager selecting logs, diffs, model cards, and sign-offs for timestamped compliance evidence bundle export.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/EvidenceBundleExporter.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "fiscal-period-lock-control",
    "type": "registry:component",
    "title": "Fiscal Period Lock Control",
    "category": "oversight",
    "tier": "pro",
    "description": "Accounting period-close controller with pre-close checklist gating, dual-control requirement toggle, and lock/unlock transitions.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/FiscalPeriodLockControl.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "focus-dim",
    "type": "registry:component",
    "title": "Focus Dim",
    "category": "shell",
    "tier": "pro",
    "description": "Selection-focus context dimming unrelated sibling items while highlighting active and related entity keys.",
    "dependencies": [],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/FocusDim.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "global-circuit-breaker",
    "type": "registry:component",
    "title": "Global Circuit Breaker",
    "category": "oversight",
    "tier": "pro",
    "description": "Emergency kill switch halting active agent runs with operator attribution and confirmed reset.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "button",
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/GlobalCircuitBreaker.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "guardrail-violation-banner",
    "type": "registry:component",
    "title": "Guardrail Violation Banner",
    "category": "compliance",
    "tier": "pro",
    "description": "High-visibility policy breach banner surfacing rule code, severity, source system, policy reference, timestamp, and remediation summary.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/GuardrailViolationBanner.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "hallucination-flag-card",
    "type": "registry:component",
    "title": "Hallucination Flag Card",
    "category": "compliance",
    "tier": "pro",
    "description": "Claim-level groundedness review card categorizing model assertions by support level with interactive human reviewer dispositions.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/HallucinationFlagCard.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "human-oversight-signoff",
    "type": "registry:component",
    "title": "Human Oversight Sign-off",
    "category": "oversight",
    "tier": "pro",
    "description": "Formal human-in-the-loop sign-off panel requiring attestation checkboxes and capturing an auditable approval or rejection receipt.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/HumanOversightSignoff.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "icon-rail",
    "type": "registry:component",
    "title": "Icon Rail",
    "category": "shell",
    "tier": "pro",
    "description": "High-contrast 53px slate primary navigation rail with active cyan indicator.",
    "dependencies": [],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/IconRail.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "incident-report-drawer",
    "type": "registry:component",
    "title": "Incident Report Drawer",
    "category": "compliance",
    "tier": "pro",
    "description": "Inline or fixed-overlay incident reporting drawer with severity, status, system metadata, and timestamped investigation notes.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/IncidentReportDrawer.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "industry-regulation-switcher",
    "type": "registry:component",
    "title": "Industry Regulation Switcher",
    "category": "compliance",
    "tier": "pro",
    "description": "Regulation-pack selector supporting industry presets, multi-pack stacking, and active framework summary bars synced to context.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils",
      "compliance-framework-provider"
    ],
    "files": [
      {
        "path": "components/crispr/IndustryRegulationSwitcher.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "inline-diff",
    "type": "registry:component",
    "title": "Inline Diff",
    "category": "oversight",
    "tier": "pro",
    "description": "Compact before/after field diff strip for reviewing proposed mutations.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/InlineDiff.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "inspector-panel",
    "type": "registry:component",
    "title": "Inspector Panel",
    "category": "shell",
    "tier": "pro",
    "description": "Resizable 280px right inspector displaying policy context, token spend, and audit details.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/InspectorPanel.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "jurisdiction-rule-evaluator",
    "type": "registry:component",
    "title": "Jurisdiction Rule Evaluator",
    "category": "compliance",
    "tier": "pro",
    "description": "Interactive policy evaluator testing region, autonomy tier, and data sensitivity combinations against active regulation packs.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils",
      "compliance-framework-provider"
    ],
    "files": [
      {
        "path": "components/crispr/JurisdictionRuleEvaluator.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "key-value-list",
    "type": "registry:component",
    "title": "Key Value List",
    "category": "shell",
    "tier": "pro",
    "description": "Aligned metadata list with tabular monospace option for IDs, hashes, amounts, and dates.",
    "dependencies": [],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/KeyValueList.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "knowledge-graph",
    "type": "registry:component",
    "title": "Knowledge Graph",
    "category": "data",
    "tier": "pro",
    "description": "Interactive SVG entity-relation graph with zoom/pan, kind filters, Focus-Dim 1-hop edge highlighting, and node inspector.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "badge",
      "button",
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/KnowledgeGraph.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "latency-percentile-strip",
    "type": "registry:component",
    "title": "Latency Percentile Strip",
    "category": "telemetry",
    "tier": "pro",
    "description": "Compact p50/p95/p99 latency strip with timeframe switcher, target SLA threshold indicators, and service breakdown readouts.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/LatencyPercentileStrip.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "ledger-entry-grid",
    "type": "registry:component",
    "title": "Ledger Entry Grid",
    "category": "data",
    "tier": "pro",
    "description": "Double-entry debit/credit operational ledger grid with minor-unit integer totals, validation filters, and balance gate.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "badge",
      "button",
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/LedgerEntryGrid.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "mcp-server-health-card",
    "type": "registry:component",
    "title": "MCP Server Health Card",
    "category": "telemetry",
    "tier": "pro",
    "description": "MCP endpoint health tile displaying transport, protocol version, exposed tools, error rate, and inline ping-latency bar history.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/McpServerHealthCard.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "memory-fact-card",
    "type": "registry:component",
    "title": "Memory Fact Card",
    "category": "shell",
    "tier": "pro",
    "description": "Agent memory entry card supporting org/user/session scopes, inline editing, pin toggling, and forget/delete controls.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/MemoryFactCard.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "metric-card",
    "type": "registry:component",
    "title": "Metric Card",
    "category": "telemetry",
    "tier": "pro",
    "description": "KPI tile with tabular numeral formatting, delta badge, and hairline border.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/MetricCard.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "model-card-sheet",
    "type": "registry:component",
    "title": "Model Card Sheet",
    "category": "compliance",
    "tier": "pro",
    "description": "Structured AI model card viewer organized into tabbed overview, evaluation metrics, limitations, and governance disclosures.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/ModelCardSheet.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "model-router-matrix",
    "type": "registry:component",
    "title": "Model Router Matrix",
    "category": "telemetry",
    "tier": "pro",
    "description": "Task-to-model routing matrix displaying primary providers, latency/cost constraints, residency locks, and live failover toggle.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/ModelRouterMatrix.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "multi-agent-swarm-strip",
    "type": "registry:component",
    "title": "Multi-Agent Swarm Strip",
    "category": "telemetry",
    "tier": "pro",
    "description": "Compact multi-agent fleet status ribbon with status filters, per-agent pause/resume toggles, and quick inspect triggers.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/MultiAgentSwarmStrip.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "multi-select-combobox",
    "type": "registry:component",
    "title": "Multi-Select Combobox",
    "category": "shell",
    "tier": "pro",
    "description": "Accessible searchable multi-select combobox with grouped headings, removable selection chips, select-all toggle, and keyboard nav.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/MultiSelectCombobox.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "obligation-checklist-matrix",
    "type": "registry:component",
    "title": "Obligation Checklist Matrix",
    "category": "compliance",
    "tier": "pro",
    "description": "Filterable regulatory obligation tracker with pack, severity, and status filters, owner assignment, and compliance notes.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils",
      "compliance-framework-provider"
    ],
    "files": [
      {
        "path": "components/crispr/ObligationChecklistMatrix.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "page-header",
    "type": "registry:component",
    "title": "Page Header",
    "category": "shell",
    "tier": "pro",
    "description": "Sticky or inline page header with breadcrumbs, status pill, description, metadata pairs, and trailing action slot.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "badge",
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/PageHeader.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "panel",
    "type": "registry:component",
    "title": "Panel",
    "category": "shell",
    "tier": "free",
    "description": "Structured surface container with hairline borders, header slot, and compact padding.",
    "dependencies": [],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/Panel.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "pii-redaction-highlighter",
    "type": "registry:component",
    "title": "PII Redaction Highlighter",
    "category": "compliance",
    "tier": "pro",
    "description": "Inline PII detector and highlighter categorizing sensitive spans with masked/unmasked toggle and sanitized clipboard copy.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/PiiRedactionHighlighter.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "plan-checklist-card",
    "type": "registry:component",
    "title": "Plan Checklist Card",
    "category": "shell",
    "tier": "pro",
    "description": "Multi-step agent execution plan card displaying completion progress, step statuses, and interactive status transition toggles.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/PlanChecklistCard.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "policy-rule-builder",
    "type": "registry:component",
    "title": "Policy Rule Builder",
    "category": "compliance",
    "tier": "pro",
    "description": "Declarative guardrail rule builder configuring operators, thresholds, and actions with live toggleable JSON policy preview.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/PolicyRuleBuilder.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "prepared-payment-slide",
    "type": "registry:component",
    "title": "Prepared Payment Slide",
    "category": "oversight",
    "tier": "pro",
    "description": "Staged batch disbursement card with payee verification, anomaly gates, dual-control toggle, and slide-to-approve rail.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "badge",
      "button",
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/PreparedPaymentSlide.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "privacy-erasure-request-card",
    "type": "registry:component",
    "title": "Privacy Erasure Request Card",
    "category": "compliance",
    "tier": "pro",
    "description": "GDPR/CCPA data-subject erasure tracker with legal-hold checks, erasure strategy selector, due date, and per-system wipe progress.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/PrivacyErasureRequestCard.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "prompt-injection-alert",
    "type": "registry:component",
    "title": "Prompt Injection Alert",
    "category": "oversight",
    "tier": "pro",
    "description": "Security triage card highlighting suspicious spans, attack vector, and risk score with quarantine, redact, or allow decisions.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/PromptInjectionAlert.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "prompt-version-diff",
    "type": "registry:component",
    "title": "Prompt Version Diff",
    "category": "oversight",
    "tier": "pro",
    "description": "Side-by-side system prompt version comparator with token/eval deltas and explicit Promote to Production confirmation control.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/PromptVersionDiff.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "queue-depth-ticker",
    "type": "registry:component",
    "title": "Queue Depth Ticker",
    "category": "telemetry",
    "tier": "pro",
    "description": "Live background-queue depth and worker saturation ticker with optional simulated auto-ticking and backlog trend indicators.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/QueueDepthTicker.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "quota-throttle-alert",
    "type": "registry:component",
    "title": "Quota Throttle Alert",
    "category": "telemetry",
    "tier": "pro",
    "description": "Rate-limit and concurrency alert displaying token-bucket utilization, HTTP 429 drops, backoff policy, and retry countdown.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/QuotaThrottleAlert.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "radial-action-menu",
    "type": "registry:component",
    "title": "Radial Action Menu",
    "category": "shell",
    "tier": "pro",
    "description": "Viewport-clamped orbital quick-action menu with arrow, shortcut, Enter/Space, and Esc navigation.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/RadialActionMenu.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "reasoning-accordion",
    "type": "registry:component",
    "title": "Reasoning Accordion",
    "category": "compliance",
    "tier": "pro",
    "description": "Collapsible reasoning trace drawer that auto-collapses when agent execution completes.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/ReasoningAccordion.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "record-chat-panel",
    "type": "registry:component",
    "title": "Record Chat Panel",
    "category": "shell",
    "tier": "pro",
    "description": "Record-anchored conversation panel with @mention autocomplete, viewer highlights, pagination, and read-only gating.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/RecordChatPanel.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "record-lock-badge",
    "type": "registry:component",
    "title": "Record Lock Badge",
    "category": "shell",
    "tier": "pro",
    "description": "Record Lock Badge component from Crispr UI.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/RecordLockBadge.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "register-table",
    "type": "registry:component",
    "title": "Register Table",
    "category": "data",
    "tier": "pro",
    "description": "High-density governance and operations register table with sorting, filtering, and tabular alignment.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "badge",
      "cn-utils",
      "empty-state"
    ],
    "files": [
      {
        "path": "components/crispr/RegisterTable.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "regulatory-deadline-tracker",
    "type": "registry:component",
    "title": "Regulatory Deadline Tracker",
    "category": "compliance",
    "tier": "pro",
    "description": "Jurisdiction and phase-filterable regulatory milestone tracker computing days remaining from a reference date with owner assignment.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils",
      "compliance-framework-provider"
    ],
    "files": [
      {
        "path": "components/crispr/RegulatoryDeadlineTracker.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "resizable-splitter",
    "type": "registry:component",
    "title": "Resizable Splitter",
    "category": "shell",
    "tier": "pro",
    "description": "Keyboard-accessible pane divider with role=separator, aria-orientation, and pointer drag.",
    "dependencies": [],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/ResizableSplitter.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "risk-tier-classifier",
    "type": "registry:component",
    "title": "Risk Tier Classifier",
    "category": "compliance",
    "tier": "pro",
    "description": "EU AI Act risk-tier wizard toggling Annex III and prohibited-use flags to compute unacceptable, high, limited, or minimal tiers.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/RiskTierClassifier.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "role-permission-matrix",
    "type": "registry:component",
    "title": "Role Permission Matrix",
    "category": "compliance",
    "tier": "pro",
    "description": "Interactive role x capability RBAC grid (Read/Write/Approve/Agent-Delegate) with inheritance indicators and diff counter.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "badge",
      "button",
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/RolePermissionMatrix.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "rollback-checkpoint-bar",
    "type": "registry:component",
    "title": "Rollback Checkpoint Bar",
    "category": "oversight",
    "tier": "pro",
    "description": "Horizontal state-checkpoint strip supporting pinned snapshots, active-marker inspection, and confirmed rollback restore actions.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/RollbackCheckpointBar.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "schema-form-renderer",
    "type": "registry:component",
    "title": "Schema Form Renderer",
    "category": "shell",
    "tier": "pro",
    "description": "Typed dynamic form renderer generating accessible inputs, validation states, and structured change/submit payloads from field schemas.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/SchemaFormRenderer.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "skeleton-block",
    "type": "registry:component",
    "title": "Skeleton Block",
    "category": "shell",
    "tier": "pro",
    "description": "Zero-layout-shift streaming placeholder sized to match final content slots.",
    "dependencies": [],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/SkeletonBlock.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "sovereign-region-matrix",
    "type": "registry:component",
    "title": "Sovereign Region Matrix",
    "category": "compliance",
    "tier": "pro",
    "description": "Interactive region-by-capability data residency matrix enforcing strict EU lock mode with dirty-state save confirmation.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/SovereignRegionMatrix.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "sparkline-metric",
    "type": "registry:component",
    "title": "Sparkline Metric",
    "category": "telemetry",
    "tier": "pro",
    "description": "Compact KPI readout with inline SVG sparkline, semantic tone, hover point inspection, and controlled or local timeframe tabs.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/SparklineMetric.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "spend-cap-meter",
    "type": "registry:component",
    "title": "Spend Cap Meter",
    "category": "telemetry",
    "tier": "pro",
    "description": "Multi-tier AI spend-ceiling gauge with adjustable soft/hard thresholds, utilization markers, and simulated spend increment testing.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/SpendCapMeter.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "statutory-notice-timer",
    "type": "registry:component",
    "title": "Statutory Notice Timer",
    "category": "compliance",
    "tier": "pro",
    "description": "Regulatory breach-notification countdown clock tracking GDPR 72h, DORA, and NIS2 reporting windows with draft-notice triggers.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils",
      "compliance-framework-provider"
    ],
    "files": [
      {
        "path": "components/crispr/StatutoryNoticeTimer.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "streaming-token-gauge",
    "type": "registry:component",
    "title": "Streaming Token Gauge",
    "category": "telemetry",
    "tier": "pro",
    "description": "Live token-throughput gauge measuring TTFT, tokens/sec, output-limit progress, and session cost versus baseline with simulator play/pause.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/StreamingTokenGauge.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "structured-json-viewer",
    "type": "registry:component",
    "title": "Structured JSON Viewer",
    "category": "data",
    "tier": "pro",
    "description": "Collapsible monospace JSON tree explorer with path/value search, configurable expansion depth, and one-click node value copy.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/StructuredJsonViewer.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "tabs",
    "type": "registry:component",
    "title": "Tabs",
    "category": "shell",
    "tier": "free",
    "description": "Keyboard-navigable tabbed container styled with canonical --cr-* surface and border tokens.",
    "dependencies": [],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/Tabs.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "theme-toggle",
    "type": "registry:component",
    "title": "Theme Toggle",
    "category": "shell",
    "tier": "free",
    "description": "Accessible switcher between Crisp Day light and Precision Night dark themes.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/ThemeToggle.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "token-burn-chart",
    "type": "registry:component",
    "title": "Token Burn Chart",
    "category": "telemetry",
    "tier": "pro",
    "description": "Responsive inline SVG token-cost burn chart with range selector, daily budget ceiling reference line, and tooltip callouts.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/TokenBurnChart.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "token-cost-pill",
    "type": "registry:component",
    "title": "Token Cost Pill",
    "category": "telemetry",
    "tier": "pro",
    "description": "Tabular-numeral token usage, cost, and budget ceiling pill with zero layout shift.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/TokenCostPill.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "tool-call-card",
    "type": "registry:component",
    "title": "Tool Call Card",
    "category": "telemetry",
    "tier": "pro",
    "description": "Compact execution card displaying tool call status, latency, cost, and I/O summary.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/ToolCallCard.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "tool-latency-breakdown",
    "type": "registry:component",
    "title": "Tool Latency Breakdown",
    "category": "telemetry",
    "tier": "pro",
    "description": "Sortable per-tool execution latency table comparing p50/p95 durations, error rates, and call volumes with proportional bars.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/ToolLatencyBreakdown.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "tool-scope-permission-card",
    "type": "registry:component",
    "title": "Tool Scope Permission Card",
    "category": "compliance",
    "tier": "pro",
    "description": "MCP tool grant card toggling scoped read/write/admin capabilities, resource restrictions, and time-bound credential TTL minutes.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/ToolScopePermissionCard.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "trace-step",
    "type": "registry:component",
    "title": "Trace Step",
    "category": "telemetry",
    "tier": "pro",
    "description": "Individual timeline node representing a step inside an agent execution trace.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/TraceStep.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "trial-balance-panel",
    "type": "registry:component",
    "title": "Trial Balance Panel",
    "category": "data",
    "tier": "pro",
    "description": "Double-entry trial balance register displaying debit/credit totals in minor units, fiscal period switching, and account filtering.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/TrialBalancePanel.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "two-factor-enrollment-card",
    "type": "registry:component",
    "title": "Two-Factor Enrollment Card",
    "category": "shell",
    "tier": "pro",
    "description": "TOTP enrollment card rendering a deterministic geometric QR matrix, setup secret copy, 6-digit verification, and recovery codes.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/TwoFactorEnrollmentCard.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "voice-dictation-bar",
    "type": "registry:component",
    "title": "Voice Dictation Bar",
    "category": "telemetry",
    "tier": "pro",
    "description": "Compact dictation bar with animated waveform levels, live transcript preview, confidence pill, and safe simulated fallback.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "badge",
      "button",
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/VoiceDictationBar.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "watermarking-badge",
    "type": "registry:component",
    "title": "Watermarking Badge",
    "category": "compliance",
    "tier": "pro",
    "description": "Compact AI provenance and C2PA watermarking status badge with popover showing signer, credential ID, timestamp, and assertions.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/WatermarkingBadge.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "work-queue-strip",
    "type": "registry:component",
    "title": "Work Queue Strip",
    "category": "shell",
    "tier": "pro",
    "description": "Horizontal priority work-queue ribbon with SLA countdown badges, quick-claim/defer actions, and overflow counter.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "badge",
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/WorkQueueStrip.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "workbar",
    "type": "registry:component",
    "title": "Workbar",
    "category": "shell",
    "tier": "pro",
    "description": "Resizable 240px left navigation drawer with filterable queues, threads, and active run status.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "cn-utils"
    ],
    "files": [
      {
        "path": "components/crispr/Workbar.tsx",
        "type": "registry:component"
      }
    ]
  },
  {
    "name": "mock-runtime",
    "type": "registry:lib",
    "title": "Workspace Mock Runtime",
    "category": "workspace",
    "tier": "pro",
    "description": "Deterministic scenario runner and sample state backing Crispr UI workspace demos.",
    "dependencies": [],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/mockRuntime.ts",
        "type": "registry:lib"
      }
    ]
  },
  {
    "name": "admin-access-dispatch-workspace",
    "type": "registry:block",
    "title": "Admin Access & Dispatch Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Org admin console uniting RBAC matrix, push/webhook outbox & retry dispatcher, and dual-control batch disbursements.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/AdminAccessDispatchWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "agency-worker-today-workspace",
    "type": "registry:block",
    "title": "Agency Worker Today Portal",
    "category": "workspace",
    "tier": "pro",
    "description": "6-language agency worker portal with route estimates, arrival hint fallback, hours queries, holidays, and incidents.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/AgencyWorkerTodayWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "agent-observability-workspace",
    "type": "registry:block",
    "title": "Agent Observability Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Unified agent telemetry workbench combining Trace Explorer, Span Waterfall, Token Burn charts, and clustered runtime error triage.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/AgentObservabilityWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "agentic-command-workspace",
    "type": "registry:block",
    "title": "Agentic Command Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Full command center workspace uniting fleet controls, kill switch, live runs, and inspector.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "mock-runtime"
    ],
    "files": [
      {
        "path": "components/crispr/workspaces/AgenticCommandWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "aml-kyc-case-review-workspace",
    "type": "registry:block",
    "title": "AML & KYC Case Review Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Anti-money-laundering and KYC investigation desk tracking beneficial ownership graphs, sanctions screening matches, and SAR escalation workflows.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/AmlKycCaseReviewWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "architectural-tour-player-workspace",
    "type": "registry:block",
    "title": "Architectural Tour Player",
    "category": "workspace",
    "tier": "pro",
    "description": "Guided architectural walkthrough with 5 SVG scenes, FOV/exposure/sun grading, callouts, and SHA-256 manifest.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/ArchitecturalTourPlayerWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "audit-sampling-bench-workspace",
    "type": "registry:block",
    "title": "Audit Sampling Bench Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "External and internal audit sampling workbench testing 3-way PO matching, authorization signatures, cutoff accuracy, and GL coding exceptions.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/AuditSamplingBenchWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "bim-layer-analysis-workspace",
    "type": "registry:block",
    "title": "BIM & CAD Layer Analysis Viewer",
    "category": "workspace",
    "tier": "pro",
    "description": "Interactive IFC/DWG layer viewer with Plan/Elevation/Daylight Grid modes, live sun-path shadows, and element inspector.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/BimLayerAnalysisWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "client-money-trust-ledger-workspace",
    "type": "registry:block",
    "title": "Client Money Trust Ledger",
    "category": "workspace",
    "tier": "pro",
    "description": "Segregated client-account cashbook with lodgement batching, landlord disbursements, fee/tax splits, and bank match.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/ClientMoneyTrustLedgerWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "client-portal-showcase-workspace",
    "type": "registry:block",
    "title": "Client Portal Showcase Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "External stakeholder portal shell with Admin/Client toggle, privacy gate, magic links, sharing switches, and signatures.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/ClientPortalShowcaseWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "clinical-triage-console-workspace",
    "type": "registry:block",
    "title": "Clinical Triage Console Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Healthcare acuity triage desk organizing ESI-1 through ESI-4 queues, live vitals review, clinician overrides, and EU/HIPAA AI decision disclosure.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/ClinicalTriageConsoleWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "compliance-ledger-page",
    "type": "registry:block",
    "title": "Compliance Ledger Page",
    "category": "workspace",
    "tier": "pro",
    "description": "Compliance Ledger Page component from Crispr UI.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "mock-runtime"
    ],
    "files": [
      {
        "path": "components/crispr/workspaces/ComplianceLedgerPage.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "contract-redline-review-workspace",
    "type": "registry:block",
    "title": "Contract Redline Review Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Clause-by-clause legal redline desk mapping vendor edits to Playbook \u00a74.2, GDPR Art. 28/33, DORA Art. 19, and EU AI Act obligations with fallback drafts.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/ContractRedlineReviewWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "curated-buyer-portal-workspace",
    "type": "registry:block",
    "title": "Curated Buyer Order Portal",
    "category": "workspace",
    "tier": "pro",
    "description": "Split-mode merchant lookbook editor and token-gated private buyer order portal with SHA-256 price lock and cart.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/CuratedBuyerPortalWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "data-governance-steward-workspace",
    "type": "registry:block",
    "title": "Data Governance & Steward Console",
    "category": "workspace",
    "tier": "pro",
    "description": "Column-level data stewardship console managing PII classification, hashing policies, retention schedules, and cross-workspace access reviews.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/DataGovernanceStewardWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "dev-sec-ops-remediation-workspace",
    "type": "registry:block",
    "title": "DevSecOps Remediation Workbench",
    "category": "workspace",
    "tier": "pro",
    "description": "Application-security vulnerability triage workbench ranking CRIT/HIGH/MED/LOW findings, verifying AI-proposed patches, and gating production fixes.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/DevSecOpsRemediationWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "discovery-canvas-workspace",
    "type": "registry:block",
    "title": "Discovery Canvas Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Process-discovery studio progressing from Intake and Map to Model and Deliver while contrasting observed execution traces against stated SOPs.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/DiscoveryCanvasWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "doc-studio-workspace",
    "type": "registry:block",
    "title": "Doc Studio Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Structured document and memo studio with live merge variables, AI redline diffs, Art. 50 disclosure, and sign-off queue.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/DocStudioWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "driver-today-portal-workspace",
    "type": "registry:block",
    "title": "Driver Today Shift Portal",
    "category": "workspace",
    "tier": "pro",
    "description": "Responsive 6-language driver shift portal with arrival check-ins, POD signature capture, and support composer.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/DriverTodayPortalWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "e-discovery-triage-workspace",
    "type": "registry:block",
    "title": "eDiscovery Triage Bench Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "High-throughput legal document review desk coding collections into Unreviewed, Responsive, Non-Responsive, and Privileged buckets with audit provenance.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/EDiscoveryTriageWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "eu-compliance-command-workspace",
    "type": "registry:block",
    "title": "EU Compliance Command Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Dedicated EU AI Act operations center uniting Annex III inventory, Article 50 live disclosures, Article 73 incident timers, and conformity evidence packs.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/EuComplianceCommandWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "eval-arena-workspace",
    "type": "registry:block",
    "title": "Eval Arena Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Model and prompt benchmarking workbench pairing Blind A/B Arena voting, Elo win-rate leaderboards, and release-blocking regression gates.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/EvalArenaWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "executive-approval-inbox-workspace",
    "type": "registry:block",
    "title": "Executive Decision Room Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "High-signal executive sign-off room separating active Decision Queue items, Delegated Back escalations, and a tamper-evident Sealed Log.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/ExecutiveApprovalInboxWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "field-capture-studio-workspace",
    "type": "registry:block",
    "title": "Field Capture Studio Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Field evidence and visual QA workbench with before/after wipe slider, checklists, finding tags, and simulated voice notes.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/FieldCaptureStudioWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "fin-ops-token-ledger-workspace",
    "type": "registry:block",
    "title": "FinOps Token Ledger Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "AI cost-governance desk combining a granular Spend Ledger, Cost-per-Task unit economics, Budget Alert Caps, and actionable Optimization Diffs.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/FinOpsTokenLedgerWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "finance-central-erp-workspace",
    "type": "registry:block",
    "title": "Finance Central ERP Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Controller ERP command hub uniting Trial Balance, AR/AP Aging, Bank Rules condition builder, Period Lock dual-control, Fixed Assets, and VAT Summary.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/FinanceCentralErpWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "finance-reconciliation-page",
    "type": "registry:block",
    "title": "Finance Reconciliation Page",
    "category": "workspace",
    "tier": "pro",
    "description": "Three-pane reconciliation workspace pairing statement matching, exception review, and live scenario playback.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "mock-runtime"
    ],
    "files": [
      {
        "path": "components/crispr/workspaces/FinanceReconciliationPage.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "fleet-dispatch-telemetry-workspace",
    "type": "registry:block",
    "title": "Fleet Dispatch & Telemetry Desk",
    "category": "workspace",
    "tier": "pro",
    "description": "Logistics and autonomous-fleet operations board tracking vehicle assignments, route exceptions, SLA health telemetry, and operator override dispatch.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/FleetDispatchTelemetryWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "fleet-tachograph-compliance-workspace",
    "type": "registry:block",
    "title": "Fleet & Tachograph Compliance",
    "category": "workspace",
    "tier": "pro",
    "description": "CVRT maintenance schedule and EC 561/2006 driving-hours infringement console with acknowledgement sign-off and exports.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/FleetTachographComplianceWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "front-desk-router-workspace",
    "type": "registry:block",
    "title": "Front Desk Router Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Omnichannel reception and dispatch router with SLA queue strip, account lookup, AI triage verdict, and quick escalation.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/FrontDeskRouterWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "haulage-command-workspace",
    "type": "registry:block",
    "title": "Haulage Command HQ Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "3-pane freight dispatch HQ with manifests, auto-dispatch route optimizer, stop timelines, and exception drawer.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/HaulageCommandWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "hr-people-ops-workspace",
    "type": "registry:block",
    "title": "HR & People Ops Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "People-operations console managing Staff Directory, Onboarding checklists, Leave & Delegation cover, Qualifications expiry, and Privacy & Erasure requests.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/HrPeopleOpsWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "human-escalation-desk-workspace",
    "type": "registry:block",
    "title": "Human Escalation Desk Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Tier-2/3 HITL escalation desk uniting an SLA Escalation Queue, step-by-step Context Replay, policy triggers, and Resolved History audits.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/HumanEscalationDeskWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "industry-compliance-command-workspace",
    "type": "registry:block",
    "title": "Industry Compliance Command",
    "category": "workspace",
    "tier": "pro",
    "description": "Context-driven multi-framework compliance workspace switching seamlessly across Overview, Obligations, Timeline, Shared Controls, and Markdown Export.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/IndustryComplianceCommandWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "intake-triage-workspace",
    "type": "registry:block",
    "title": "Intake Triage Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Unified OCR scan and inbound mail triage desk with split preview, confidence meters, overrides, and entity routing.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/IntakeTriageWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "maintenance-contractor-dispatch-workspace",
    "type": "registry:block",
    "title": "Maintenance & Contractor Dispatch",
    "category": "workspace",
    "tier": "pro",
    "description": "Tenant issue triage inbox with SLA timers, landlord spend-threshold gate, contractor quotes, and dispatch tracker.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/MaintenanceContractorDispatchWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "mcp-control-plane-workspace",
    "type": "registry:block",
    "title": "MCP Control Plane Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Centralized Model Context Protocol fleet console spanning Server Fleet health checks, Tool Scope Permissions, and real-time Invocation Logs.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/McpControlPlaneWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "node-workflow-studio-workspace",
    "type": "registry:block",
    "title": "Node Workflow Studio Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Visual agentic workflow DAG and stage-board builder with policy guardrail inspector and HITL-pausing dry-run simulator.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/NodeWorkflowStudioWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "oversight-control-page",
    "type": "registry:block",
    "title": "Oversight Control Page",
    "category": "workspace",
    "tier": "pro",
    "description": "AI oversight workspace uniting approval queue, autonomy tiers, circuit breaker, and audit ledger.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "mock-runtime"
    ],
    "files": [
      {
        "path": "components/crispr/workspaces/OversightControlPage.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "people-custodian-page",
    "type": "registry:block",
    "title": "People Custodian Page",
    "category": "workspace",
    "tier": "pro",
    "description": "People Custodian Page component from Crispr UI.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "mock-runtime"
    ],
    "files": [
      {
        "path": "components/crispr/workspaces/PeopleCustodianPage.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "pharmacovigilance-signal-workspace",
    "type": "registry:block",
    "title": "Pharmacovigilance Signal Bench",
    "category": "workspace",
    "tier": "pro",
    "description": "Drug-safety signal detection bench evaluating causality tiers (Certain/Probable/Possible/Unlikely), PRR/ROR disproportionality stats, and regulatory reviews.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/PharmacovigilanceSignalWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "prior-auth-review-workspace",
    "type": "registry:block",
    "title": "Prior Authorization Review",
    "category": "workspace",
    "tier": "pro",
    "description": "Clinical prior-authorization review desk pairing payer policy criteria, attached lab and PT progress notes, and physician-approved determination letters.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/PriorAuthReviewWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "procedure-canvas-workspace",
    "type": "registry:block",
    "title": "Procedure Canvas Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Multi-stage procedure canvas with List/Board/Ring views, Focus-Dim dependencies, gate sign-off, and inline trace terminal.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/ProcedureCanvasWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "procurement-vendor-desk-workspace",
    "type": "registry:block",
    "title": "Procurement & Vendor Desk",
    "category": "workspace",
    "tier": "pro",
    "description": "Strategic sourcing and vendor-onboarding desk evaluating RFP bids, security questionnaires, commercial terms, and award approval gates.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/ProcurementVendorDeskWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "prompt-ops-workbench-workspace",
    "type": "registry:block",
    "title": "Prompt Ops Workbench Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "End-to-end prompt engineering workbench integrating Prompt Editor, LCS Version Diff, Model Matrix Runner, and a gated Production Deploy control.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/PromptOpsWorkbenchWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "property-lease-lifecycle-workspace",
    "type": "registry:block",
    "title": "Property Lease Lifecycle Desk",
    "category": "workspace",
    "tier": "pro",
    "description": "Portfolio tenancy register tracking term extensions, rent-review cap checks, statutory notice timers, and lease actions.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/PropertyLeaseLifecycleWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "rag-corpus-studio-workspace",
    "type": "registry:block",
    "title": "RAG Corpus Studio Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Retrieval-engineering workbench spanning Chunk Debugger, Ingestion Pipeline (Parse/OCR, PII Redaction, Semantic Chunker), and Retrieval Tester.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/RagCorpusStudioWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "record-chat-hub-page",
    "type": "registry:block",
    "title": "Record Chat Hub Page",
    "category": "workspace",
    "tier": "pro",
    "description": "Master/detail record-anchored chat hub with entity grouping, @mention filtering, ACL gating, and embedded ChatDock.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/RecordChatHubPage.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "records-import-migration-workspace",
    "type": "registry:block",
    "title": "Records Import Migration Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Five-step CSV/JSON migration workbench with schema mapping, dry-run diff, conflict resolver, commit, and rollback.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/RecordsImportMigrationWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "records-vault-crm-page",
    "type": "registry:block",
    "title": "Records Vault Crm Page",
    "category": "workspace",
    "tier": "pro",
    "description": "Records Vault Crm Page component from Crispr UI.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [
      "mock-runtime"
    ],
    "files": [
      {
        "path": "components/crispr/workspaces/RecordsVaultCrmPage.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "regulatory-filing-room-workspace",
    "type": "registry:block",
    "title": "Regulatory Filing Room Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Submission-readiness filing room managing DORA ICT Registers, SOX 404(b) quarterly certifications, and FINRA 4530 filing dossiers.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/RegulatoryFilingRoomWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "revenue-deal-desk-workspace",
    "type": "registry:block",
    "title": "Revenue Deal Desk Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Commercial deal-approval workspace reviewing non-standard discount tiers, payment terms, billing schedules, and margin guardrails before signature.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/RevenueDealDeskWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "security-red-team-workspace",
    "type": "registry:block",
    "title": "Security Red Team Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "AI adversarial testing workbench uniting an Attack Scenario Library, Live Probe Simulator, and Defense Patch Rules for prompt injection and exfiltration.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/SecurityRedTeamWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "sheet-grid-workspace",
    "type": "registry:block",
    "title": "Sheet Grid Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Live operational spreadsheet workbench with formula evaluation, typed columns, AI formula assistant, and snapshot dispatch.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/SheetGridWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "soc-incident-response-workspace",
    "type": "registry:block",
    "title": "SOC Incident Response Desk",
    "category": "workspace",
    "tier": "pro",
    "description": "Security-operations war room mapping attack-chain stages (Entry/Lateral/Target/Vault), ticket-storm alerts, and one-click token revocation containment.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/SocIncidentResponseWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "sre-runbook-autopilot-workspace",
    "type": "registry:block",
    "title": "SRE Runbook Autopilot Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Guided infrastructure-remediation workbench pairing AI-proposed runbook steps (canary shifts, pool caps, pod recycles) with human blast-radius sign-off.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/SreRunbookAutopilotWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "staffing-shift-command-workspace",
    "type": "registry:block",
    "title": "Staffing Shift Command (8-Desk)",
    "category": "workspace",
    "tier": "pro",
    "description": "8-desk staffing command board with shift urgency queue, eligible worker matcher, and Offer vs Confirmed split.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/StaffingShiftCommandWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "supplier-invoice-matching-workspace",
    "type": "registry:block",
    "title": "Supplier Invoice Matching Workbench",
    "category": "workspace",
    "tier": "pro",
    "description": "3-way PO, GRN, and supplier invoice matching with variance flags, landed-cost allocation, and customer billing sign-off.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/SupplierInvoiceMatchingWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "supply-chain-exception-workspace",
    "type": "registry:block",
    "title": "Supply Chain Exception Control",
    "category": "workspace",
    "tier": "pro",
    "description": "Global logistics exception desk diagnosing transit disruptions, carrier reroute options, cold-chain exposure, and SLA credit recovery actions.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/SupplyChainExceptionWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "support-tier3-escalation-workspace",
    "type": "registry:block",
    "title": "Tier-3 Support Escalation Desk",
    "category": "workspace",
    "tier": "pro",
    "description": "Deep technical escalation desk correlating customer repro bundles, trace logs, engineering bug links, and SLA-bound executive status updates.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/SupportTier3EscalationWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "swarm-orchestrator-workspace",
    "type": "registry:block",
    "title": "Swarm Orchestrator Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Multi-agent execution command board uniting DAG & Worker Lanes, chronological Handoff Timeline, and inspectable Shared Scratchpad state.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/SwarmOrchestratorWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "timesheet-payroll-reconciliation-workspace",
    "type": "registry:block",
    "title": "Timesheet & Payroll Reconciliation",
    "category": "workspace",
    "tier": "pro",
    "description": "Pay/charge rate reconciliation separating Client Approved, Payroll Released, and Paid states with cutoff triage.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/TimesheetPayrollReconciliationWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "tracker-seek-page",
    "type": "registry:block",
    "title": "Tracker Seek Page",
    "category": "workspace",
    "tier": "pro",
    "description": "Search-first operational tracker hub with AskBox autocomplete, Excel-style grid, Focus-Dim, radial menu, and agent analysis.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/TrackerSeekPage.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "trade-sales-credit-desk-workspace",
    "type": "registry:block",
    "title": "Trade Sales & Credit Control Desk",
    "category": "workspace",
    "tier": "pro",
    "description": "Wholesale quotes, orders, reorders, RMA returns, and buyer credit exposure desk with hold/release approvals.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/TradeSalesCreditDeskWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "treasury-payout-desk-workspace",
    "type": "registry:block",
    "title": "Treasury Payout Desk Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Maker-checker treasury disbursement desk managing Pending Checker batches, Bank Change Hold verifications, Released settlements, and cash positions.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/TreasuryPayoutDeskWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "underwriting-risk-desk-workspace",
    "type": "registry:block",
    "title": "Underwriting Risk Desk Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "Insurance and cyber underwriting desk scoring MFA/EDR posture, claims velocity, cat exposure, and sublimit waiver exceptions before binding quotes.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/UnderwritingRiskDeskWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "voice-receptionist-workspace",
    "type": "registry:block",
    "title": "Voice Receptionist Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "AI voice and virtual receptionist console pairing call register, Art. 50 disclosure, transcript/sentiment, and routing actions.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/VoiceReceptionistWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "wall-screen-ops-board-workspace",
    "type": "registry:block",
    "title": "Wall Screen Ops Board Workspace",
    "category": "workspace",
    "tier": "pro",
    "description": "High-contrast wallboard dashboard designed for NOC and ops rooms covering NOC Overview, SLA Alerts, Queue Pulse, and Paired Screens management.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/WallScreenOpsBoardWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "warehouse-pallet-billing-workspace",
    "type": "registry:block",
    "title": "3PL Warehouse & Pallet Billing",
    "category": "workspace",
    "tier": "pro",
    "description": "3PL pallet rack utilization ledger, handling tariffs, storage quote simulator, and self-bill variance reconciliation.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/WarehousePalletBillingWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "watchtower-calendar-page",
    "type": "registry:block",
    "title": "Watchtower Calendar Page",
    "category": "workspace",
    "tier": "pro",
    "description": "Month/Week/Day operational deadline calendar with plain-word statuses, Focus-Dim case drawer, and radial quick-open menu.",
    "dependencies": [
      "lucide-react"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/WatchtowerCalendarPage.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "wholesale-catalogue-studio-workspace",
    "type": "registry:block",
    "title": "Wholesale Catalogue Studio",
    "category": "workspace",
    "tier": "pro",
    "description": "Multi-variant B2B/B2C SKU catalogue studio with colour swatches, MOQ tiers, CSV importer diff, and margin calculator.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/workspaces/WholesaleCatalogueStudioWorkspace.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "agent-schedule-cron-module",
    "type": "registry:block",
    "title": "Agent Schedule & Cron",
    "category": "module",
    "tier": "pro",
    "description": "Cron-based agent job scheduler with quick cadence presets (15m, Hourly, Weekdays, Nightly), pause toggles, and upcoming run previews.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/AgentScheduleCronModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "agent-trace-waterfall-module",
    "type": "registry:block",
    "title": "Agent Trace Waterfall",
    "category": "module",
    "tier": "pro",
    "description": "Embedded span waterfall debugger filtering agent, LLM, tool, retrieval, and guardrail spans with duration bars and selected-span inspection.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/AgentTraceWaterfallModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "assistant-side-panel-module",
    "type": "registry:block",
    "title": "Assistant Side Panel",
    "category": "module",
    "tier": "pro",
    "description": "Docked copilot panel with Context/Preview/Trace tabs, streaming tool-call pills, inline citations, and Art. 50 notice.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/AssistantSidePanelModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "budget-guardrail-console-module",
    "type": "registry:block",
    "title": "Budget Guardrail Console",
    "category": "module",
    "tier": "pro",
    "description": "Scoped org, team, and agent spend-guardrail console configuring soft alert thresholds, hard stop ceilings, and live utilization meters.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/BudgetGuardrailConsoleModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "carrier-intake-rule-builder-module",
    "type": "registry:block",
    "title": "Carrier Intake Rule Builder",
    "category": "module",
    "tier": "pro",
    "description": "Visual transport-order PDF field marker with clickable bounding boxes, regex tester, equivalence matrix, and JSON export.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/CarrierIntakeRuleBuilderModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "command-palette-module",
    "type": "registry:block",
    "title": "Command Palette Module",
    "category": "module",
    "tier": "pro",
    "description": "Embedded and modal fuzzy \u2318K command launcher with scoped groups, recent commands, keyboard navigation, and receipts.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/CommandPaletteModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "context-window-debugger-module",
    "type": "registry:block",
    "title": "Context Window Debugger",
    "category": "module",
    "tier": "pro",
    "description": "Token-budget inspector decomposing System Prompt, Tool Schemas, RAG Chunks, and Chat History with toggleable pruning simulations.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/ContextWindowDebuggerModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "create-record-dialog-module",
    "type": "registry:block",
    "title": "Create Record Dialog",
    "category": "module",
    "tier": "pro",
    "description": "Structured record-creation dialog with 4 schema tabs, one-click AI Autofill, validation hints, and audit receipts.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/CreateRecordDialogModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "document-preview-frame-module",
    "type": "registry:block",
    "title": "Document Preview Frame",
    "category": "module",
    "tier": "pro",
    "description": "Framed enterprise document viewer switching cleanly across Review, Redline, and Evidence modes with section anchors and annotation hooks.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/DocumentPreviewFrameModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "eval-benchmark-runner-module",
    "type": "registry:block",
    "title": "Eval Benchmark Runner",
    "category": "module",
    "tier": "pro",
    "description": "Interactive benchmark runner executing test cases for tool schemas, prompt injection defense, and grounded calculations with pass/fail scoring.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/EvalBenchmarkRunnerModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "evidence-pack-builder-module",
    "type": "registry:block",
    "title": "Evidence Pack Builder",
    "category": "module",
    "tier": "pro",
    "description": "Selectable compliance-pack assembler bundling audit logs, config diffs, model cards, and sign-offs for SOC 2 and release-gate exports.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/EvidencePackBuilderModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "file-upload-dropzone-module",
    "type": "registry:block",
    "title": "File Upload Dropzone",
    "category": "module",
    "tier": "pro",
    "description": "Multi-file intake dropzone with MIME/size validation, progress bars, OCR/PII scan chips, pause/retry, and batch simulator.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/FileUploadDropzoneModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "filter-facet-bar-module",
    "type": "registry:block",
    "title": "Filter Facet Bar",
    "category": "module",
    "tier": "pro",
    "description": "Search, multi-facet dropdowns, saved view chips, and removable pills paired with a live-filtered preview table.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/FilterFacetBarModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "industry-obligation-mapper-module",
    "type": "registry:block",
    "title": "Industry Obligation Mapper",
    "category": "module",
    "tier": "pro",
    "description": "Interactive obligation-status mapper toggling Met, Partial, Gap, and N/A dispositions across active regulatory controls with owner tracking.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/IndustryObligationMapperModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "keyboard-shortcut-overlay-module",
    "type": "registry:block",
    "title": "Keyboard Shortcut Overlay",
    "category": "module",
    "tier": "pro",
    "description": "Categorized keyboard-shortcut cheatsheet overlay displaying crisp CommandKeycap chords for palette, navigation, sidebar, and list triage.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/KeyboardShortcutOverlayModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "mcp-server-directory-module",
    "type": "registry:block",
    "title": "MCP Server Directory",
    "category": "module",
    "tier": "pro",
    "description": "Discoverable MCP server catalog displaying transport health, latency, exposed tool scopes, and one-click Reconnect actions.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/McpServerDirectoryModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "memory-vault-manager-module",
    "type": "registry:block",
    "title": "Memory Vault Manager",
    "category": "module",
    "tier": "pro",
    "description": "Scoped agent-memory console organizing Org, User, and Session memories with inline fact editing, pinning, provenance cues, and deletion.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/MemoryVaultManagerModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "metrics-kpi-strip-module",
    "type": "registry:block",
    "title": "Metrics KPI Strip",
    "category": "module",
    "tier": "pro",
    "description": "Responsive 6-tile KPI ribbon with tabular figures, 24h/7d/30d switcher, inline SVG sparklines, and drilldown detail bar.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/MetricsKpiStripModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "model-failover-router-module",
    "type": "registry:block",
    "title": "Model Failover Router",
    "category": "module",
    "tier": "pro",
    "description": "Multi-provider routing matrix defining primary and fallback model chains per workload class with simulated outage failover controls.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/ModelFailoverRouterModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "navigation-tree-module",
    "type": "registry:block",
    "title": "Navigation Tree Module",
    "category": "module",
    "tier": "pro",
    "description": "Collapsible 3-level workspace/record tree with rolled-up counts, instant search, favorites reorder, and keyboard nav.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/NavigationTreeModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "notification-inbox-module",
    "type": "registry:block",
    "title": "Notification Inbox Module",
    "category": "module",
    "tier": "pro",
    "description": "Categorized alert and @mention inbox with unread counters, snooze/archive/mark-all-read, and inline quick-reply bar.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/NotificationInboxModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "phone-viewport-chrome-module",
    "type": "registry:block",
    "title": "Phone Viewport Chrome",
    "category": "module",
    "tier": "pro",
    "description": "Responsive 375px/768px/100% device-chrome switcher with safe-area overlays, orientation toggle, and live mobile queue.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/PhoneViewportChromeModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "pii-masking-inspector-module",
    "type": "registry:block",
    "title": "PII Masking Inspector",
    "category": "module",
    "tier": "pro",
    "description": "Interactive PII detection sandbox inspecting Support Tickets, Vendor Onboarding, and Incident Logs with toggleable masking per entity type.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/PiiMaskingInspectorModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "pod-document-scanner-module",
    "type": "registry:block",
    "title": "POD Document Scanner Module",
    "category": "module",
    "tier": "pro",
    "description": "POD/CMR capture module with draggable SVG perspective corner-crop, enhance filters, PDF batching, and offline retry.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/PodDocumentScannerModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "policy-rule-editor-module",
    "type": "registry:block",
    "title": "Policy Rule Editor",
    "category": "module",
    "tier": "pro",
    "description": "Structured policy-as-code guardrail editor configuring secret-leak blocks, webhook filters, and JSON policy rules with live test feedback.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/PolicyRuleEditorModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "product-photo-studio-module",
    "type": "registry:block",
    "title": "Product Photo Studio Module",
    "category": "module",
    "tier": "pro",
    "description": "Batch SKU photo editor with crop ratios, upright leveling, background cleanup, AVIF/WebP compression, and publish queue.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/ProductPhotoStudioModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "prompt-playground-diff-module",
    "type": "registry:block",
    "title": "Prompt Playground & Diff",
    "category": "module",
    "tier": "pro",
    "description": "Side-by-side prompt tester loading Invoice Extraction, Incident Router, and Contract Analyst presets with assertion pills and output diffing.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/PromptPlaygroundDiffModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "property-inspection-studio-module",
    "type": "registry:block",
    "title": "Property Inspection Studio Module",
    "category": "module",
    "tier": "pro",
    "description": "Room-by-room condition checklist builder with defects, photo slots, remediation log, and safety cert refresh register.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/PropertyInspectionStudioModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "push-outbox-dispatcher-module",
    "type": "registry:block",
    "title": "Push Outbox Dispatcher",
    "category": "module",
    "tier": "pro",
    "description": "Multi-channel notification outbox spanning Email, SMS, Push, and Slack deliveries with queue state filtering, retry actions, and test pings.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/PushOutboxDispatcherModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "quorum-approval-queue-module",
    "type": "registry:block",
    "title": "Quorum Approval Queue",
    "category": "module",
    "tier": "pro",
    "description": "M-of-N multi-approver queue gating high-risk wires, HMAC rotations, indemnity waivers, and bulk exports until required quorum signatures complete.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/QuorumApprovalQueueModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "rag-chunk-debugger-module",
    "type": "registry:block",
    "title": "RAG Chunk Debugger",
    "category": "module",
    "tier": "pro",
    "description": "Granular retrieval chunk inspector surfacing overlap boundaries, similarity scores, token lengths, and source-document citation anchors.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/RagChunkDebuggerModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "record-history-timeline-module",
    "type": "registry:block",
    "title": "Record History Timeline",
    "category": "module",
    "tier": "pro",
    "description": "Filterable chronological entity activity and diff audit timeline with actor badges, date grouping, and JSON export.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/RecordHistoryTimelineModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "red-team-probe-runner-module",
    "type": "registry:block",
    "title": "Red-Team Probe Runner",
    "category": "module",
    "tier": "pro",
    "description": "Interactive adversarial probe runner testing Injection, Jailbreak, Exfiltration, and Tool Misuse vectors with live guardrail pass/block verdicts.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/RedTeamProbeRunnerModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "saved-layouts-module",
    "type": "registry:block",
    "title": "Saved Layouts Studio",
    "category": "module",
    "tier": "pro",
    "description": "Pane-layout preset switcher and visual split-preview studio with Save Current, pin/rename/delete, and width sliders.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/SavedLayoutsModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "session-branch-navigator-module",
    "type": "registry:block",
    "title": "Session Branch Navigator",
    "category": "module",
    "tier": "pro",
    "description": "Visual conversation-tree navigator exploring forked agent sessions, comparing branch outcomes, and switching active context checkpoints.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/SessionBranchNavigatorModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "stage-board-module",
    "type": "registry:block",
    "title": "Stage Board Module",
    "category": "module",
    "tier": "pro",
    "description": "Standalone 5-stage Kanban board with WIP limits, SLA breach borders, stage totals, Move/Assign, and quick-add drawer.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/StageBoardModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "unified-omnichannel-inbox-module",
    "type": "registry:block",
    "title": "Unified Omnichannel Inbox",
    "category": "module",
    "tier": "pro",
    "description": "Cross-channel conversation inbox aggregating email, portal, voice, and internal mentions grouped by record with triage and reply actions.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/UnifiedOmnichannelInboxModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "webhook-delivery-inspector-module",
    "type": "registry:block",
    "title": "Webhook Delivery Inspector",
    "category": "module",
    "tier": "pro",
    "description": "Webhook attempt inspector filtering Delivered, Failed, Retrying, and Pending events with HMAC signature validity checks and payload replay.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/WebhookDeliveryInspectorModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "worker-credential-compliance-module",
    "type": "registry:block",
    "title": "Worker Credential Compliance Module",
    "category": "module",
    "tier": "pro",
    "description": "Right-to-work verification, restricted-doc lock audit, cert supersession timeline, and expiring shift impact cascade.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/modules/WorkerCredentialComplianceModule.tsx",
        "type": "registry:block"
      }
    ]
  },
  {
    "name": "active-sessions-security-page",
    "type": "registry:page",
    "title": "Active Sessions & Security Page",
    "category": "page",
    "tier": "pro",
    "description": "Full-page session inventory tracking hardware keys, TOTP, service mTLS, and API key sessions with anomaly cues and one-click revocation.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/ActiveSessionsSecurityPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "agent-catalog-marketplace-page",
    "type": "registry:page",
    "title": "Agent Catalog Marketplace Page",
    "category": "page",
    "tier": "pro",
    "description": "Internal enterprise agent directory filtering L1\u2013L4 autonomy levels and risk tiers with capability previews, owners, and deployment request gates.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/AgentCatalogMarketplacePage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "agent-trace-explorer-page",
    "type": "registry:page",
    "title": "Agent Trace Explorer Page",
    "category": "page",
    "tier": "pro",
    "description": "End-to-end agent execution trace explorer linking planner, RAG, MCP vault, PII guardrail, and synthesis spans inside a full-page waterfall.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/AgentTraceExplorerPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "api-keys-connectors-page",
    "type": "registry:page",
    "title": "API Keys & MCP Connectors Page",
    "category": "page",
    "tier": "pro",
    "description": "Developer credentials and MCP hub with scoped key minter, live Test Ping directory, and HMAC signing-secret rotation.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/ApiKeysConnectorsPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "auth-sso-page",
    "type": "registry:page",
    "title": "Auth & Enterprise SSO Page",
    "category": "page",
    "tier": "pro",
    "description": "Enterprise sign-in page with Password, Magic Link, SAML SSO, and Passkey tabs, domain routing, MFA, and security rail.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/AuthSsoPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "b2c-storefront-checkout-page",
    "type": "registry:page",
    "title": "B2C/B2B Storefront & Checkout Page",
    "category": "page",
    "tier": "pro",
    "description": "Quick-order storefront toggling B2C/B2B VAT pricing, colour/size swatches, slide-over cart, and verified SHA-256 checkout.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/B2cStorefrontCheckoutPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "billing-token-usage-page",
    "type": "registry:page",
    "title": "Billing & Token Usage Page",
    "category": "page",
    "tier": "pro",
    "description": "Subscription and AI tokenomics page with plan tiers, budget sliders, SVG model cost bars, burn chart, and receipts.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/BillingTokenUsagePage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "candidate-job-board-portal-page",
    "type": "registry:page",
    "title": "Candidate Job Board & Client Portal",
    "category": "page",
    "tier": "pro",
    "description": "Dual-mode 6-language job board and application drawer paired with a client staff-request intake estimator.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/CandidateJobBoardPortalPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "client-deliverable-pack-page",
    "type": "registry:page",
    "title": "Client Deliverable Pack Page",
    "category": "page",
    "tier": "pro",
    "description": "Shareable architectural deliverable portal with Analysis/Photoreal toggle, SHA-256 revision register, and sign-off.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/ClientDeliverablePackPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "data-residency-controls-page",
    "type": "registry:page",
    "title": "Data Residency Controls Page",
    "category": "page",
    "tier": "pro",
    "description": "Sovereign data-governance page mapping primary regions, cross-border egress flows, and DPA/BAA/APPI supplemental legal addenda.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/DataResidencyControlsPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "enterprise-procurement-pack-page",
    "type": "registry:page",
    "title": "Enterprise Procurement Pack Page",
    "category": "page",
    "tier": "pro",
    "description": "Customer trust and security questionnaire hub packaging SOC 2 Type II, ISO 42001, bundled audit artifacts, and subprocessor registers.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/EnterpriseProcurementPackPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "eu-ai-act-compliance-page",
    "type": "registry:page",
    "title": "EU AI Act Compliance Page",
    "category": "page",
    "tier": "pro",
    "description": "Dedicated EU AI Act readiness center presenting live transparency dates, legacy grace cutoffs, high-risk milestones, and Annex IV documentation.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/EuAiActCompliancePage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "eval-regression-suite-page",
    "type": "registry:page",
    "title": "Eval & Regression Suite Page",
    "category": "page",
    "tier": "pro",
    "description": "Automated release-eval dashboard tracking Citation Groundedness, Policy Adherence, Schema Match, Latency, Cost/100 Tasks, and Gate status.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/EvalRegressionSuitePage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "executive-analytics-page",
    "type": "registry:page",
    "title": "Executive Analytics Page",
    "category": "page",
    "tier": "pro",
    "description": "Executive dashboard with timeframe switcher, multi-series SVG trend chart, category bars, AI ratio, and CSV/JSON export.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/ExecutiveAnalyticsPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "feedback-rlhf-triage-page",
    "type": "registry:page",
    "title": "Feedback & RLHF Triage Page",
    "category": "page",
    "tier": "pro",
    "description": "Human-feedback curation page triaging operator thumbs, edits, and escalations into golden eval sets and preference-tuning queues.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/FeedbackRlhfTriagePage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "global-search-directory-page",
    "type": "registry:page",
    "title": "Global Search Directory Page",
    "category": "page",
    "tier": "pro",
    "description": "Instant omnichannel search page with scoped tabs, safe match highlighting, keyboard nav, filters, and live preview pane.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/GlobalSearchDirectoryPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "incident-status-page",
    "type": "registry:page",
    "title": "Incident & SLA Status Page",
    "category": "page",
    "tier": "pro",
    "description": "Operational status page with health banner, 7 cluster 30-day uptime grids, incident timelines, .ics notice, and alerts.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/IncidentStatusPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "industry-compliance-matrix-page",
    "type": "registry:page",
    "title": "Industry Compliance Matrix Page",
    "category": "page",
    "tier": "pro",
    "description": "Cross-industry compliance matrix comparing Ready, In Progress, and Gap status across Matrix Table, Pack Cards, and Retention & Deadlines views.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/IndustryComplianceMatrixPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "knowledge-base-indexing-page",
    "type": "registry:page",
    "title": "Knowledge Base & Indexing Page",
    "category": "page",
    "tier": "pro",
    "description": "Connector-sync and embedding-index operations page monitoring SharePoint, Confluence, invoice archives, and policy repos with re-index triggers.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/KnowledgeBaseIndexingPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "mcp-gateway-hub-page",
    "type": "registry:page",
    "title": "MCP Gateway Hub Page",
    "category": "page",
    "tier": "pro",
    "description": "Enterprise MCP gateway administration page consolidating registered servers, allowlisted tools, median RTT telemetry, and expiring credentials.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/McpGatewayHubPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "model-router-failover-page",
    "type": "registry:page",
    "title": "Model Router & Failover Page",
    "category": "page",
    "tier": "pro",
    "description": "Production model-routing console configuring fallback chains for Critical Reasoning, EU Residency, and High-Volume Extraction workloads.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/ModelRouterFailoverPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "org-onboarding-wizard-page",
    "type": "registry:page",
    "title": "Org Onboarding Wizard Page",
    "category": "page",
    "tier": "pro",
    "description": "Four-step workspace setup wizard covering Profile, Team Invites, Autonomy Guardrails, and live MCP handshake probe.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/OrgOnboardingWizardPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "pii-vault-audit-page",
    "type": "registry:page",
    "title": "PII Vault & Unmask Audit Page",
    "category": "page",
    "tier": "pro",
    "description": "Sensitive-data vault page monitoring vaulted tokens, active redaction rules, 24h unmask events, and expiring break-glass grants.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/PiiVaultAuditPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "prompt-registry-studio-page",
    "type": "registry:page",
    "title": "Prompt Registry Studio Page",
    "category": "page",
    "tier": "pro",
    "description": "Central prompt catalog managing Contract Clause Verifier, Escalation Router, and Invoice Normalizer revisions with staging and diff workflows.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/PromptRegistryStudioPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "quorum-approvals-center-page",
    "type": "registry:page",
    "title": "Quorum Approvals Center Page",
    "category": "page",
    "tier": "pro",
    "description": "Full-page multi-signature governance center tracking Quorum Met, Escalated, Changes Requested, and Awaiting Quorum high-risk operations.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/QuorumApprovalsCenterPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "record-detail360-page",
    "type": "registry:page",
    "title": "Record Detail 360\u00b0 Page",
    "category": "page",
    "tier": "pro",
    "description": "Master record 360\u00b0 page with sticky header, KPI strip, 5 tabbed views, and collapsible Notes & Custodian sidebar.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/RecordDetail360Page.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "red-team-guardrails-page",
    "type": "registry:page",
    "title": "Red Team & Guardrails Page",
    "category": "page",
    "tier": "pro",
    "description": "OWASP-LLM risk posture page tracking Prompt Injection, Sensitive Info Disclosure, Supply Chain, and Data Poisoning evaluations alongside active guards.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/RedTeamGuardrailsPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "release-canary-rollout-page",
    "type": "registry:page",
    "title": "Release & Canary Rollout Page",
    "category": "page",
    "tier": "pro",
    "description": "Progressive agent-release console monitoring Error Rate, p95 Latency, Online Eval Pass Score, and Avg Cost per Run with instant rollback.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/ReleaseCanaryRolloutPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "sandbox-replay-diff-page",
    "type": "registry:page",
    "title": "Sandbox Replay & Diff Page",
    "category": "page",
    "tier": "pro",
    "description": "Deterministic run-replay page comparing baseline vs candidate execution traces side by side across guardrail checks, cost, tokens, and latency.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/SandboxReplayDiffPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "scheduled-jobs-cron-page",
    "type": "registry:page",
    "title": "Scheduled Jobs & Cron Page",
    "category": "page",
    "tier": "pro",
    "description": "Fleet-wide scheduled-agent console filtering Hourly, 6h, Daily, Weekday, and Weekly jobs with run history, pause switches, and manual triggers.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/ScheduledJobsCronPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "settings-guardrails-page",
    "type": "registry:page",
    "title": "Settings & Guardrails Page",
    "category": "page",
    "tier": "pro",
    "description": "Five-section settings page covering Profile, Theme, AI Autonomy, PII Redaction sandbox, Sessions/2FA, and sticky Save bar.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/SettingsGuardrailsPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "sla-alert-routing-page",
    "type": "registry:page",
    "title": "SLA Alert Routing Page",
    "category": "page",
    "tier": "pro",
    "description": "Operational alerting hub uniting Alert Rules & Test Fire, Severity Routing Matrix, and Escalation Schedules for error spikes, latency, and queue SLAs.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/SlaAlertRoutingPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "team-directory-delegation-page",
    "type": "registry:page",
    "title": "Team Directory & Delegation Page",
    "category": "page",
    "tier": "pro",
    "description": "Searchable people and agent-custodian directory with Grid/Table toggle, delegation-cap drawer, and live Invite modal.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/TeamDirectoryDelegationPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "tenant-quota-limits-page",
    "type": "registry:page",
    "title": "Tenant Quota & Rate Limits Page",
    "category": "page",
    "tier": "pro",
    "description": "Multi-tenant capacity governance page tracking hourly token traffic, RPM/TPM ceilings, concurrency caps, and HTTP 429 throttling overrides.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/TenantQuotaLimitsPage.tsx",
        "type": "registry:page"
      }
    ]
  },
  {
    "name": "webhook-event-logs-page",
    "type": "registry:page",
    "title": "Webhook Event Logs Page",
    "category": "page",
    "tier": "pro",
    "description": "Endpoint-level webhook observability page browsing SIEM Collector, ERP Settlement Bus, and Pager Relay delivery attempts with replay controls.",
    "dependencies": [
      "clsx",
      "lucide-react",
      "tailwind-merge"
    ],
    "registryDependencies": [],
    "files": [
      {
        "path": "components/crispr/pages/WebhookEventLogsPage.tsx",
        "type": "registry:page"
      }
    ]
  }
];


export const BASELINE_CATALOG: RegistryIndexItem[] = FALLBACK_REGISTRY_ITEMS;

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

## 5. EU AI Act Digital Omnibus Dates & Transparency
- Track accurate EU AI Act timelines under Regulation (EU) 2024/1689 as amended by Digital Omnibus Regulation (EU) 2026/1744:
  - **Art. 50 Transparency (live):** August 2, 2026 — disclosure and machine-readable marking enforceable for interactive and synthetic AI outputs.
  - **Art. 111(4) Legacy Grace Ends:** December 2, 2026 — pre-existing generative AI systems must carry provenance marking.
  - **Annex III High-Risk Systems:** December 2, 2027 — deferred conformity, risk-management, and QMS obligations.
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

## 9. Industry Compliance Pack Audits (\`--industry <pack>\`)
- Run \`npx crisprui audit [path] --industry <pack>\` (or pass the optional \`industry\` parameter to the MCP \`audit_agent_ux\` tool) to check baseline governance rules plus sector-specific controls across all 8 packs:
  - \`eu-ai-act\` (default) — Art. 50 (Aug 2026), Art. 111(4) grace (Dec 2026), Annex III (Dec 2027)
  - \`gdpr-privacy\` — Art. 15/17 30-day erasure, Art. 22 safeguards, Art. 33 72h breach notice, PII redaction
  - \`finra-sox-dora\` — DORA Art. 19/28, FINRA 3110/4511 WORM recordkeeping, SOX §302/§404 dual control
  - \`hipaa-healthcare\` — 45 CFR §164 minimum-necessary PHI, BAA checks, clinician sign-off, 60-day breach SLA
  - \`legal-privilege\` — Model Rules 1.6/1.10 ethical walls, Op. 512 citation checks, litigation hold logs
  - \`soc2-iso42001\` — ISO/IEC 42001 A.6/A.9 impact & notice, SOC 2 CC6.1/CC7.2 access & anomaly halt
  - \`supply-chain-trade\` — OFAC/EU sanctions holds, EU 2021/821 dual-use checks, CBAM/CSDDD due diligence
  - \`regulated-property\` — Client-money segregation, deposit protection, statutory notice timers, fair leasing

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
