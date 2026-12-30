import {
  COMMERCIAL_URL,
  CRISPR_VERSION,
  DOCS_URL,
  type IndustryCompliancePackId,
} from "./catalog.js";

export type RegulatoryDomain =
  | "sector"
  | "financial-aml"
  | "privacy"
  | "ai-governance"
  | "consumer-tax";

export interface RegulatoryDeadline {
  title: string;
  date: string;
  reference: string;
  severity: "critical" | "high" | "medium";
  summary: string;
}

export interface RegulatoryBody {
  id: string;
  acronym: string;
  name: string;
  jurisdiction: string;
  domain: RegulatoryDomain;
  professions: string[];
  officialUrl: string;
  updatesUrl: string;
  statutoryActs: string[];
  keyObligations: string[];
  deadlines: RegulatoryDeadline[];
  recommendedCrisprSlugs: string[];
  recommendedIndustryPacks: IndustryCompliancePackId[];
  notes?: string;
}

export interface SearchComplianceBodiesInput {
  profession: string;
  jurisdiction: string;
  includeAiGovernance?: boolean;
  includeFinancial?: boolean;
}

export interface SearchComplianceBodiesResult {
  profession: string;
  jurisdiction: string;
  normalizedJurisdiction: string;
  includeAiGovernance: boolean;
  includeFinancial: boolean;
  bodies: RegulatoryBody[];
  matchedByDomain: Record<RegulatoryDomain, number>;
  recommendedIndustryPacks: IndustryCompliancePackId[];
  recommendedCrisprSlugs: string[];
  upcomingDeadlines: Array<
    RegulatoryDeadline & { bodyId: string; bodyAcronym: string; jurisdiction: string }
  >;
  discoveryProtocol: string[];
  disclaimer: string;
}

const EU_AI_ACT_DEADLINES: RegulatoryDeadline[] = [
  {
    title: "EU AI Act Article 50 Transparency Live",
    date: "2026-08-02",
    reference: "Reg. (EU) 2024/1689 Art. 50 / Reg. (EU) 2026/1744",
    severity: "critical",
    summary:
      "Interactive AI disclosures, synthetic content marking, and provenance labelling enforceable across covered AI systems.",
  },
  {
    title: "EU AI Act Article 111(4) Legacy Grace Expired",
    date: "2026-12-02",
    reference: "Reg. (EU) 2024/1689 Art. 111(4) / Reg. (EU) 2026/1744",
    severity: "critical",
    summary:
      "Grace period for pre-existing generative AI outputs and provenance obligations ended; full marking compliance required.",
  },
  {
    title: "EU AI Act Annex III High-Risk Deadline",
    date: "2027-12-02",
    reference: "Reg. (EU) 2024/1689 Annex III / Digital Omnibus Reg. (EU) 2026/1744",
    severity: "high",
    summary:
      "Conformity assessment, QMS, logging, and human oversight duties for high-risk systems including automated credit, tenant screening, and employment tools.",
  },
];

export const REGULATORY_BODIES: readonly RegulatoryBody[] = [
  // ── Ireland (IE) — Property Management, Sales & Lettings (FLAGSHIP) ─────────
  {
    id: "ie-psra",
    acronym: "PSRA",
    name: "Property Services Regulatory Authority",
    jurisdiction: "IE",
    domain: "sector",
    professions: [
      "property management",
      "property sales",
      "lettings",
      "estate agent",
      "letting agent",
      "auctioneer",
      "real estate",
      "owners management company",
    ],
    officialUrl: "https://www.psr.ie",
    updatesUrl: "https://www.psr.ie/news/",
    statutoryActs: [
      "Property Services (Regulation) Act 2011",
      "Property Services (Regulation) Act 2011 (Client Moneys) Regulations 2012",
      "Property Services (Regulation) Act 2011 (Minimum Standards) Regulations 2020",
    ],
    keyObligations: [
      "Maintain valid Category A/B/C/D property services licences and CPD records for all licensees.",
      "Hold client deposits and rent collections in segregated Client Accounts with annual Client Money audits.",
      "Issue signed PSRA Letters of Engagement (Property Services Agreements) before delivering services.",
      "Record bids, offers, and vendor communications on the Property Price Register / statutory audit file.",
    ],
    deadlines: [
      {
        title: "Annual PSRA Licence Renewal & Client Money Accountant Report",
        date: "2027-01-31",
        reference: "Property Services (Regulation) Act 2011 s. 33 & s. 47",
        severity: "high",
        summary:
          "Licensees must renew on their statutory anniversary and submit annual accountant reports covering segregated Client Accounts.",
      },
    ],
    recommendedCrisprSlugs: [
      "approval-diff-gate",
      "audit-ledger-row",
      "evidence-bundle-exporter",
      "compliance-framework-provider",
      "human-oversight-signoff",
    ],
    recommendedIndustryPacks: ["regulated-property"],
    notes: "Primary statutory licensing and client-money regulator for property services in Ireland.",
  },
  {
    id: "ie-rtb",
    acronym: "RTB",
    name: "Residential Tenancies Board",
    jurisdiction: "IE",
    domain: "sector",
    professions: [
      "property management",
      "lettings",
      "letting agent",
      "landlord",
      "residential tenancy",
      "real estate",
      "build to rent",
    ],
    officialUrl: "https://www.rtb.ie",
    updatesUrl: "https://www.rtb.ie/about-rtb/news",
    statutoryActs: [
      "Residential Tenancies Acts 2004–2024",
      "Planning and Development (Housing) and Residential Tenancies Act 2016",
      "Residential Tenancies (Amendment) Act 2021",
    ],
    keyObligations: [
      "Register new tenancies within 1 month of start date and complete annual tenancy registration filings.",
      "Enforce Rent Pressure Zone (RPZ) caps and retain comparable rent calculation evidence.",
      "Generate compliant Notices of Termination with accurate statutory notice periods and RTB copying.",
      "Track dispute adjudication timelines, deposit retention evidence, and tribunal orders.",
    ],
    deadlines: [
      {
        title: "Annual Tenancy Registration Renewal Cycle",
        date: "2027-04-04",
        reference: "Residential Tenancies Acts 2004–2024 s. 134",
        severity: "high",
        summary:
          "Rolling annual registration applies to every ongoing residential tenancy within one month of its anniversary.",
      },
    ],
    recommendedCrisprSlugs: [
      "statutory-notice-timer",
      "jurisdiction-rule-evaluator",
      "audit-ledger-row",
      "approval-diff-gate",
      "compliance-readiness-gauge",
    ],
    recommendedIndustryPacks: ["regulated-property"],
  },
  {
    id: "ie-dpc",
    acronym: "DPC",
    name: "Data Protection Commission",
    jurisdiction: "IE",
    domain: "privacy",
    professions: [
      "property management",
      "lettings",
      "property sales",
      "real estate",
      "fintech",
      "healthcare",
      "legal",
      "saas",
      "general business",
    ],
    officialUrl: "https://www.dataprotection.ie",
    updatesUrl: "https://www.dataprotection.ie/en/news-media/press-releases",
    statutoryActs: [
      "General Data Protection Regulation (EU) 2016/679 (GDPR)",
      "Data Protection Act 2018 (Ireland)",
    ],
    keyObligations: [
      "Apply data minimization and lawful basis limits to tenant, applicant, and ID verification PII.",
      "Fulfil Data Subject Access Requests (DSARs) and erasure requests within 30 calendar days.",
      "Enforce CCTV signage, retention schedules, and access logs across managed buildings.",
      "Notify personal data breaches to the DPC within 72 hours under GDPR Article 33.",
    ],
    deadlines: [
      {
        title: "72-Hour Data Breach Notification & 30-Day DSAR SLA",
        date: "2027-01-15",
        reference: "GDPR Art. 15, Art. 17 & Art. 33",
        severity: "critical",
        summary:
          "Ongoing statutory SLAs: breach reports within 72 hours of awareness; DSAR responses within 1 month.",
      },
    ],
    recommendedCrisprSlugs: [
      "pii-redaction-highlighter",
      "pii-masking-inspector-module",
      "consent-audit-toggle",
      "data-residency-pill",
      "pii-vault-audit-page",
    ],
    recommendedIndustryPacks: ["gdpr-privacy"],
  },
  {
    id: "ie-cbi-aml",
    acronym: "CBI / DoJ AML",
    name: "Central Bank of Ireland & Dept. of Justice AML / FIU",
    jurisdiction: "IE",
    domain: "financial-aml",
    professions: [
      "property management",
      "property sales",
      "lettings",
      "estate agent",
      "letting agent",
      "real estate",
      "fintech",
      "financial services",
      "legal",
    ],
    officialUrl: "https://www.centralbank.ie",
    updatesUrl: "https://www.centralbank.ie/news-media/press-releases",
    statutoryActs: [
      "Criminal Justice (Money Laundering and Terrorist Financing) Acts 2010–2021",
      "EU Anti-Money Laundering Regulation (EU) 2024/1624 (AMLR)",
      "European Union (Anti-Money Laundering: Beneficial Ownership of Corporate Entities) Regulations 2019",
    ],
    keyObligations: [
      "Perform risk-based CDD/KYC and PEP/sanctions screening on property sales clients and lettings >= €10,000/month rent.",
      "Verify beneficial ownership (RBO / corporate registries) before establishing business relationships.",
      "Submit Suspicious Transaction Reports (STRs) to FIU Ireland (goAML) and Revenue Commissioners without tipping off.",
      "Retain AML verification evidence and risk assessments for at least 5 years post-relationship.",
    ],
    deadlines: [
      {
        title: "EU AML Regulation (AMLR) Application Date",
        date: "2027-07-10",
        reference: "Reg. (EU) 2024/1624 Art. 90",
        severity: "critical",
        summary:
          "Directly applicable EU single rulebook harmonizing CDD, beneficial ownership, cash limits, and obliged-entity controls across member states.",
      },
    ],
    recommendedCrisprSlugs: [
      "aml-kyc-case-review-workspace",
      "approval-diff-gate",
      "risk-tier-classifier",
      "audit-ledger-row",
      "evidence-pack-builder-module",
    ],
    recommendedIndustryPacks: ["regulated-property", "finra-sox-dora"],
    notes:
      "Designated non-financial property businesses in Ireland are also subject to Dept. of Justice AML Compliance Unit supervision alongside FIU Ireland.",
  },
  {
    id: "ie-revenue",
    acronym: "Revenue",
    name: "Revenue Commissioners (Ireland)",
    jurisdiction: "IE",
    domain: "consumer-tax",
    professions: [
      "property management",
      "property sales",
      "lettings",
      "landlord",
      "real estate",
      "fintech",
      "financial services",
    ],
    officialUrl: "https://www.revenue.ie",
    updatesUrl: "https://www.revenue.ie/en/corporate/press-office/press-releases/index.aspx",
    statutoryActs: [
      "Taxes Consolidation Act 1997 (NLWT / RCT / Rental Income)",
      "Stamp Duties Consolidation Act 1999",
      "Finance (Local Property Tax) Act 2012",
      "EU DAC7 Directive (EU) 2021/514 (Platform Reporting)",
    ],
    keyObligations: [
      "Operate Non-Resident Landlord Withholding Tax (NLWT) notifications and remittances accurately.",
      "Track Stamp Duty, VAT on property, and Relevant Contracts Tax (RCT) compliance for maintenance contractors.",
      "Maintain Local Property Tax (LPT) status records for managed portfolios.",
      "File DAC7 annual platform seller/immovable-property rental reports where operating a digital platform.",
    ],
    deadlines: [
      {
        title: "Annual DAC7 Immovable Property Platform Report",
        date: "2027-01-31",
        reference: "EU DAC7 (Directive 2021/514)",
        severity: "medium",
        summary:
          "Digital platforms facilitating immovable property rentals must report seller income to Revenue by January 31 each year.",
      },
    ],
    recommendedCrisprSlugs: [
      "ledger-entry-grid",
      "audit-ledger-row",
      "compliance-gap-report-card",
      "evidence-bundle-exporter",
    ],
    recommendedIndustryPacks: ["regulated-property"],
  },
  {
    id: "eu-ie-ai-office",
    acronym: "EU AI Act / NAIO",
    name: "EU AI Act & Ireland National AI Office (DETE)",
    jurisdiction: "IE",
    domain: "ai-governance",
    professions: [
      "property management",
      "property sales",
      "lettings",
      "real estate",
      "fintech",
      "healthcare",
      "legal",
      "saas",
      "ai",
    ],
    officialUrl: "https://enterprise.gov.ie",
    updatesUrl: "https://enterprise.gov.ie/en/news-and-events/",
    statutoryActs: [
      "Regulation (EU) 2024/1689 (EU AI Act)",
      "Digital Omnibus Regulation (EU) 2026/1744",
      "Ireland National AI Office / DETE Market Surveillance Framework",
    ],
    keyObligations: [
      "Display Article 50 AI interaction disclosures and machine-readable provenance markings (live Aug 2, 2026).",
      "Ensure pre-existing generative AI outputs meet Art. 111(4) provenance rules (grace expired Dec 2, 2026).",
      "Prepare Annex III high-risk controls (QMS, logging, bias testing, human oversight) for automated tenant/credit screening and employment tools (Dec 2, 2027).",
      "Maintain AI literacy records and a live global kill switch / human escalation contact for autonomous workflows.",
    ],
    deadlines: EU_AI_ACT_DEADLINES,
    recommendedCrisprSlugs: [
      "ai-disclosure-banner",
      "autonomy-badge",
      "global-circuit-breaker",
      "human-oversight-signoff",
      "eu-ai-act-compliance-page",
      "eu-compliance-command-workspace",
    ],
    recommendedIndustryPacks: ["eu-ai-act"],
  },
  {
    id: "ie-scsi-rics",
    acronym: "SCSI / RICS",
    name: "Society of Chartered Surveyors Ireland / RICS Ireland",
    jurisdiction: "IE",
    domain: "sector",
    professions: [
      "property management",
      "property sales",
      "lettings",
      "surveyor",
      "valuer",
      "estate agent",
      "real estate",
    ],
    officialUrl: "https://scsi.ie",
    updatesUrl: "https://scsi.ie/news/",
    statutoryActs: [
      "RICS Valuation – Global Standards (Red Book)",
      "SCSI/RICS Service Charge Accounting & Residential Management Guidance",
      "SCSI/RICS Rules of Conduct & Client Money Protection Standards",
    ],
    keyObligations: [
      "Ensure automated valuation drafts are reviewed and signed off by qualified Chartered Surveyors under Red Book standards.",
      "Follow transparent, reconciled Service Charge Accounting statements for multi-unit developments (MUDs).",
      "Maintain segregated client money controls, fidelity cover, and transparent fee disclosures.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "human-oversight-signoff",
      "approval-diff-gate",
      "ledger-entry-grid",
      "evidence-bundle-exporter",
    ],
    recommendedIndustryPacks: ["regulated-property"],
  },
  {
    id: "ie-ccpc",
    acronym: "CCPC",
    name: "Competition and Consumer Protection Commission",
    jurisdiction: "IE",
    domain: "consumer-tax",
    professions: [
      "property management",
      "property sales",
      "lettings",
      "estate agent",
      "real estate",
      "retail",
      "ecommerce",
      "saas",
    ],
    officialUrl: "https://www.ccpc.ie",
    updatesUrl: "https://www.ccpc.ie/business/news/",
    statutoryActs: [
      "Consumer Rights Act 2022",
      "Consumer Protection Act 2007 (Unfair Commercial Practices)",
      "European Union (Energy Performance of Buildings) Regulations 2012 (BER display, alongside SEAI)",
    ],
    keyObligations: [
      "Prevent misleading AI-generated property descriptions, floor-area misstatements, or omitted material defects.",
      "Disclose Building Energy Rating (BER) certificates and indicators prominently on sales and rental listings alongside SEAI standards.",
      "Ensure digital contract terms, fee schedules, and cancellation rights comply with the Consumer Rights Act 2022.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "ai-disclosure-banner",
      "approval-diff-gate",
      "compliance-gap-report-card",
      "policy-rule-builder",
    ],
    recommendedIndustryPacks: ["regulated-property"],
  },

  // ── United Kingdom (UK) — Property Management, Sales & Lettings ─────────────
  {
    id: "uk-propertymark-ntselat",
    acronym: "Propertymark / NTSELAT",
    name: "Propertymark & NTSELAT Trading Standards",
    jurisdiction: "UK",
    domain: "sector",
    professions: [
      "property management",
      "property sales",
      "lettings",
      "estate agent",
      "letting agent",
      "real estate",
    ],
    officialUrl: "https://www.propertymark.co.uk",
    updatesUrl: "https://www.propertymark.co.uk/resource.html",
    statutoryActs: [
      "Estate Agents Act 1979",
      "Consumer Protection from Unfair Trading Regulations 2008 / DMCC Act 2024",
      "Tenant Fees Act 2019",
    ],
    keyObligations: [
      "Surface mandatory Material Information (Parts A/B/C) before property marketing goes live.",
      "Prevent prohibited letting fees and enforce holding deposit caps under the Tenant Fees Act 2019.",
      "Retain client money protection membership evidence and transparent agency fee disclosures.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "approval-diff-gate",
      "compliance-gap-report-card",
      "audit-ledger-row",
      "jurisdiction-rule-evaluator",
    ],
    recommendedIndustryPacks: ["regulated-property"],
  },
  {
    id: "uk-tpo-prs",
    acronym: "TPO / PRS",
    name: "The Property Ombudsman & Property Redress Scheme",
    jurisdiction: "UK",
    domain: "sector",
    professions: [
      "property management",
      "property sales",
      "lettings",
      "estate agent",
      "letting agent",
      "real estate",
    ],
    officialUrl: "https://www.tpos.co.uk",
    updatesUrl: "https://www.tpos.co.uk/news",
    statutoryActs: [
      "Consumers, Estate Agents and Redress Act 2007",
      "Enterprise and Regulatory Reform Act 2013",
    ],
    keyObligations: [
      "Maintain active membership in an approved UK property redress scheme.",
      "Run documented internal complaints handling SLAs with human escalation before deadlock letters.",
      "Record audit trails of consumer communications and remediation offers.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "human-escalation-desk-workspace",
      "statutory-notice-timer",
      "audit-ledger-row",
      "approval-slas-widget",
    ],
    recommendedIndustryPacks: ["regulated-property"],
  },
  {
    id: "uk-hmrc-aml",
    acronym: "HMRC AML",
    name: "HM Revenue & Customs AML Supervision",
    jurisdiction: "UK",
    domain: "financial-aml",
    professions: [
      "property management",
      "property sales",
      "lettings",
      "estate agent",
      "letting agent",
      "real estate",
    ],
    officialUrl:
      "https://www.gov.uk/guidance/money-laundering-regulations-estate-agency-and-letting-agency-businesses",
    updatesUrl:
      "https://www.gov.uk/search/news-and-communications?organisations%5B%5D=hm-revenue-customs",
    statutoryActs: [
      "Money Laundering, Terrorist Financing and Transfer of Funds Regulations 2017",
      "Proceeds of Crime Act 2002 (POCA)",
    ],
    keyObligations: [
      "Register with HMRC AML supervision for estate agency and high-value letting agency work (>= €10,000/month equivalent).",
      "Complete customer due diligence, PEP checks, and source-of-funds checks prior to contract exchange.",
      "Submit Suspicious Activity Reports (SARs) to the UK National Crime Agency (NCA).",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "aml-kyc-case-review-workspace",
      "risk-tier-classifier",
      "approval-diff-gate",
      "audit-ledger-row",
    ],
    recommendedIndustryPacks: ["regulated-property", "finra-sox-dora"],
  },
  {
    id: "uk-ico",
    acronym: "ICO",
    name: "Information Commissioner's Office",
    jurisdiction: "UK",
    domain: "privacy",
    professions: [
      "property management",
      "property sales",
      "lettings",
      "real estate",
      "fintech",
      "healthcare",
      "legal",
      "saas",
    ],
    officialUrl: "https://ico.org.uk",
    updatesUrl: "https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/",
    statutoryActs: ["UK GDPR", "Data Protection Act 2018", "Privacy and Electronic Communications Regulations (PECR)"],
    keyObligations: [
      "Apply UK GDPR data minimization, lawful basis, and DPIA duties for automated screening or profiling.",
      "Meet 1-month SAR deadlines and 72-hour personal data breach reporting obligations.",
      "Enforce marketing consent rules and PII redaction across AI workflows.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "pii-redaction-highlighter",
      "consent-audit-toggle",
      "data-residency-pill",
      "pii-vault-audit-page",
    ],
    recommendedIndustryPacks: ["gdpr-privacy"],
  },
  {
    id: "uk-rics",
    acronym: "RICS",
    name: "Royal Institution of Chartered Surveyors",
    jurisdiction: "UK",
    domain: "sector",
    professions: [
      "property management",
      "property sales",
      "lettings",
      "surveyor",
      "valuer",
      "real estate",
    ],
    officialUrl: "https://www.rics.org",
    updatesUrl: "https://www.rics.org/news-insights",
    statutoryActs: [
      "RICS Valuation – Global Standards (Red Book)",
      "RICS Client Money Handling Professional Standard",
      "RICS Service Charges in Commercial Property Professional Standard",
    ],
    keyObligations: [
      "Segregate client funds and reconcile client accounts under RICS Client Money Handling rules.",
      "Require qualified human sign-off for Red Book valuations and service charge budgets.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "human-oversight-signoff",
      "approval-diff-gate",
      "ledger-entry-grid",
    ],
    recommendedIndustryPacks: ["regulated-property"],
  },
  {
    id: "uk-dsit-aisi",
    acronym: "DSIT / AISI",
    name: "UK DSIT & AI Security Institute",
    jurisdiction: "UK",
    domain: "ai-governance",
    professions: [
      "property management",
      "fintech",
      "healthcare",
      "legal",
      "saas",
      "ai",
    ],
    officialUrl:
      "https://www.gov.uk/government/organisations/department-for-science-innovation-and-technology",
    updatesUrl:
      "https://www.gov.uk/search/news-and-communications?organisations%5B%5D=department-for-science-innovation-and-technology",
    statutoryActs: [
      "UK Pro-Innovation Approach to AI Regulation",
      "Sector-Regulator AI Guidance (ICO, FCA, CMA, MHRA)",
    ],
    keyObligations: [
      "Document safety, security, transparency, fairness, accountability, and contestability controls across AI deployments.",
      "Align automated decision workflows with relevant UK sector-regulator guidance and model evaluation logs.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "ai-disclosure-banner",
      "autonomy-badge",
      "global-circuit-breaker",
      "model-card-sheet",
    ],
    recommendedIndustryPacks: ["soc2-iso42001"],
  },

  // ── United States (US) — Real Estate & Property Management ──────────────────
  {
    id: "us-hud",
    acronym: "HUD",
    name: "U.S. Department of Housing and Urban Development",
    jurisdiction: "US",
    domain: "sector",
    professions: [
      "property management",
      "property sales",
      "lettings",
      "leasing",
      "landlord",
      "real estate",
    ],
    officialUrl: "https://www.hud.gov",
    updatesUrl: "https://www.hud.gov/press",
    statutoryActs: [
      "Fair Housing Act (42 U.S.C. §3601 et seq.)",
      "HUD Guidance on Application of the Fair Housing Act to AI Tenant Screening & Advertising",
    ],
    keyObligations: [
      "Prevent discriminatory outcomes in automated tenant screening, rent pricing, and housing ad targeting.",
      "Preserve human review and explainable adverse criteria for housing applications.",
      "Maintain auditable marketing copy and reasonable-accommodation request logs.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "human-oversight-signoff",
      "approval-diff-gate",
      "audit-ledger-row",
      "jurisdiction-rule-evaluator",
    ],
    recommendedIndustryPacks: ["regulated-property"],
  },
  {
    id: "us-cfpb",
    acronym: "CFPB",
    name: "Consumer Financial Protection Bureau",
    jurisdiction: "US",
    domain: "consumer-tax",
    professions: [
      "property management",
      "lettings",
      "leasing",
      "real estate",
      "fintech",
      "lending",
      "financial services",
    ],
    officialUrl: "https://www.consumerfinance.gov",
    updatesUrl: "https://www.consumerfinance.gov/about-us/newsroom/feed/",
    statutoryActs: [
      "Fair Credit Reporting Act (FCRA)",
      "Equal Credit Opportunity Act (ECOA / Reg B)",
      "Real Estate Settlement Procedures Act (RESPA)",
    ],
    keyObligations: [
      "Issue specific, accurate adverse action notices when automated screening or credit models deny applicants.",
      "Ensure background-check/tenant-screening vendors comply with FCRA accuracy and dispute duties.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "ai-disclosure-banner",
      "human-oversight-signoff",
      "audit-ledger-row",
      "consent-audit-toggle",
    ],
    recommendedIndustryPacks: ["regulated-property", "finra-sox-dora"],
  },
  {
    id: "us-fincen",
    acronym: "FinCEN",
    name: "Financial Crimes Enforcement Network",
    jurisdiction: "US",
    domain: "financial-aml",
    professions: [
      "property sales",
      "property management",
      "real estate",
      "fintech",
      "financial services",
    ],
    officialUrl: "https://www.fincen.gov",
    updatesUrl: "https://www.fincen.gov/news/news-releases",
    statutoryActs: [
      "Bank Secrecy Act (BSA)",
      "FinCEN Anti-Money Laundering Regulations for Residential Real Estate Transfers (31 CFR Part 1031)",
    ],
    keyObligations: [
      "Report non-financed residential real estate transfers to legal entities and trusts under FinCEN's Residential Real Estate Rule.",
      "Collect beneficial ownership and source-of-funds disclosures for covered transactions and retain records for 5 years.",
    ],
    deadlines: [
      {
        title: "FinCEN Residential Real Estate Rule Compliance Monitoring",
        date: "2026-12-01",
        reference: "31 CFR §1031.320",
        severity: "critical",
        summary:
          "Ongoing reporting obligation for covered non-financed residential real estate transfers to legal entities and trusts (verify latest FinCEN effective-date notices).",
      },
    ],
    recommendedCrisprSlugs: [
      "aml-kyc-case-review-workspace",
      "risk-tier-classifier",
      "audit-ledger-row",
      "evidence-bundle-exporter",
    ],
    recommendedIndustryPacks: ["regulated-property", "finra-sox-dora"],
  },
  {
    id: "us-state-re",
    acronym: "ARELLO / State RE",
    name: "State Real Estate Commissions (via ARELLO)",
    jurisdiction: "US",
    domain: "sector",
    professions: [
      "property management",
      "property sales",
      "lettings",
      "broker",
      "realtor",
      "real estate",
    ],
    officialUrl: "https://www.arello.org",
    updatesUrl: "https://www.arello.org/news/",
    statutoryActs: [
      "State Real Estate License Laws & Broker Supervision Rules",
      "State Escrow / Trust Account Commingling Prohibitions",
    ],
    keyObligations: [
      "Verify state-by-state broker licensing, continuing education, and escrow/trust account reconciliation.",
      "Attach mandatory brokerage and agency disclosures to AI-assisted listings and offers.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "jurisdiction-rule-evaluator",
      "approval-diff-gate",
      "compliance-framework-provider",
      "audit-ledger-row",
    ],
    recommendedIndustryPacks: ["regulated-property"],
  },
  {
    id: "us-ftc",
    acronym: "FTC",
    name: "Federal Trade Commission",
    jurisdiction: "US",
    domain: "consumer-tax",
    professions: [
      "property management",
      "property sales",
      "real estate",
      "saas",
      "ai",
      "ecommerce",
      "fintech",
    ],
    officialUrl: "https://www.ftc.gov",
    updatesUrl: "https://www.ftc.gov/news-events/news/press-releases",
    statutoryActs: [
      "FTC Act Section 5 (Unfair or Deceptive Acts or Practices)",
      "FTC Guidance on AI Claims, Junk Fees & Automated Pricing",
    ],
    keyObligations: [
      "Disclose total rental fees upfront and avoid unsubstantiated AI performance or savings claims.",
      "Prevent deceptive dark patterns in consumer onboarding, lease add-ons, and subscriptions.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "ai-disclosure-banner",
      "consent-audit-toggle",
      "policy-rule-builder",
    ],
    recommendedIndustryPacks: ["regulated-property"],
  },

  // ── Cross-Sector: FinTech & Financial Services ──────────────────────────────
  {
    id: "ie-cbi-fin",
    acronym: "CBI",
    name: "Central Bank of Ireland (Financial Supervision)",
    jurisdiction: "IE",
    domain: "financial-aml",
    professions: ["fintech", "financial services", "banking", "payments", "asset management", "insurance"],
    officialUrl: "https://www.centralbank.ie",
    updatesUrl: "https://www.centralbank.ie/news-media/press-releases",
    statutoryActs: [
      "Central Bank (Individual Accountability Framework) Act 2023 (SEAR)",
      "Consumer Protection Code (CPC)",
      "EU Digital Operational Resilience Act (DORA)",
    ],
    keyObligations: [
      "Maintain accountability mapping, conduct standards, and ICT third-party incident reporting.",
      "Ensure dual-control oversight over automated credit, pricing, or payments workflows.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "quorum-approvals-center-page",
      "global-circuit-breaker",
      "audit-ledger-row",
      "human-oversight-signoff",
    ],
    recommendedIndustryPacks: ["finra-sox-dora"],
  },
  {
    id: "uk-fca",
    acronym: "FCA",
    name: "Financial Conduct Authority",
    jurisdiction: "UK",
    domain: "financial-aml",
    professions: ["fintech", "financial services", "banking", "payments", "wealth management", "insurance"],
    officialUrl: "https://www.fca.org.uk",
    updatesUrl: "https://www.fca.org.uk/news/rss.xml",
    statutoryActs: [
      "Financial Services and Markets Act 2000 & 2023",
      "FCA Consumer Duty (PRIN 2A)",
      "Senior Managers and Certification Regime (SM&CR)",
    ],
    keyObligations: [
      "Demonstrate good customer outcomes and fair value across AI-assisted financial products under Consumer Duty.",
      "Log model governance, operational resilience testing, and SM&CR senior-manager accountability.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "quorum-approvals-center-page",
      "model-card-sheet",
      "audit-ledger-row",
      "global-circuit-breaker",
    ],
    recommendedIndustryPacks: ["finra-sox-dora"],
  },
  {
    id: "eu-eba-esma-dora",
    acronym: "EBA / ESMA",
    name: "European Banking Authority & ESMA (DORA)",
    jurisdiction: "EU",
    domain: "financial-aml",
    professions: ["fintech", "financial services", "banking", "payments", "investment", "crypto"],
    officialUrl: "https://www.esma.europa.eu",
    updatesUrl: "https://www.esma.europa.eu/press-news/esma-news",
    statutoryActs: [
      "Digital Operational Resilience Act Reg. (EU) 2022/2554 (DORA)",
      "Markets in Financial Instruments Directive II (MiFID II)",
      "Markets in Crypto-Assets Regulation (MiCA)",
    ],
    keyObligations: [
      "Classify and report major ICT incidents under DORA Article 19 timelines.",
      "Govern third-party AI/cloud providers under DORA Article 28 registers of information.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "model-failover-router-module",
      "model-router-failover-page",
      "global-circuit-breaker",
      "cross-framework-control-map",
      "audit-ledger-row",
    ],
    recommendedIndustryPacks: ["finra-sox-dora"],
  },
  {
    id: "us-sec-finra",
    acronym: "SEC / FINRA",
    name: "U.S. Securities and Exchange Commission & FINRA",
    jurisdiction: "US",
    domain: "financial-aml",
    professions: ["fintech", "financial services", "broker-dealer", "investment", "wealth management", "banking"],
    officialUrl: "https://www.sec.gov",
    updatesUrl: "https://www.sec.gov/news/pressreleases.rss",
    statutoryActs: [
      "FINRA Rules 3110 (Supervision) & 4511 (Books and Records)",
      "SEC Rule 17a-4 (WORM Electronic Recordkeeping)",
      "Sarbanes-Oxley Act §302 & §404",
    ],
    keyObligations: [
      "Archive AI prompts, outputs, and supervisory approvals in tamper-evident WORM storage.",
      "Enforce dual-control sign-off on financial reporting, trades, and client communications.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "audit-ledger-row",
      "quorum-approval-queue-module",
      "evidence-bundle-exporter",
      "approval-diff-gate",
      "finance-reconciliation-page",
    ],
    recommendedIndustryPacks: ["finra-sox-dora"],
  },

  // ── Cross-Sector: Healthcare & Clinical ─────────────────────────────────────
  {
    id: "ie-hiqa-hpra",
    acronym: "HIQA / HPRA",
    name: "Health Information and Quality Authority & HPRA",
    jurisdiction: "IE",
    domain: "sector",
    professions: ["healthcare", "clinical", "medical", "hospital", "pharma", "medtech"],
    officialUrl: "https://www.hiqa.ie",
    updatesUrl: "https://www.hiqa.ie/hiqa-news-updates",
    statutoryActs: [
      "Health Act 2007",
      "EU Medical Device Regulation (EU) 2017/745 (MDR)",
      "Health Information Bill / National eHealth Standards",
    ],
    keyObligations: [
      "Maintain clinician-in-the-loop sign-off on diagnostic, triage, or medication recommendations.",
      "Classify and validate Software/AI as a Medical Device (SaMD) before clinical deployment.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "clinical-triage-console-workspace",
      "human-oversight-signoff",
      "pii-redaction-highlighter",
      "audit-ledger-row",
    ],
    recommendedIndustryPacks: ["hipaa-healthcare", "gdpr-privacy"],
  },
  {
    id: "uk-cqc-mhra",
    acronym: "CQC / MHRA",
    name: "Care Quality Commission & MHRA",
    jurisdiction: "UK",
    domain: "sector",
    professions: ["healthcare", "clinical", "medical", "hospital", "pharma", "medtech"],
    officialUrl: "https://www.cqc.org.uk",
    updatesUrl: "https://www.cqc.org.uk/news",
    statutoryActs: [
      "Health and Social Care Act 2008",
      "UK Medical Devices Regulations 2002 (Software & AI as a Medical Device Change Programme)",
    ],
    keyObligations: [
      "Ensure clinical safety cases, post-market surveillance, and human clinician review for AI triage.",
      "Preserve transparent records demonstrating safe, effective, and well-led clinical care.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "clinical-triage-console-workspace",
      "human-oversight-signoff",
      "model-card-sheet",
      "audit-ledger-row",
    ],
    recommendedIndustryPacks: ["hipaa-healthcare"],
  },
  {
    id: "us-hhs-hipaa",
    acronym: "HHS OCR",
    name: "U.S. HHS Office for Civil Rights (HIPAA)",
    jurisdiction: "US",
    domain: "privacy",
    professions: ["healthcare", "clinical", "medical", "hospital", "pharma", "medtech"],
    officialUrl: "https://www.hhs.gov/hipaa",
    updatesUrl: "https://www.hhs.gov/about/news/index.html",
    statutoryActs: [
      "HIPAA Privacy & Security Rules (45 CFR Parts 160 & 164)",
      "HITECH Act Breach Notification Rule",
    ],
    keyObligations: [
      "Execute Business Associate Agreements (BAAs) with AI/cloud vendors touching ePHI.",
      "Enforce minimum-necessary PHI exposure, encryption, access logs, and 60-day breach reporting SLAs.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "clinical-triage-console-workspace",
      "pii-redaction-highlighter",
      "pii-masking-inspector-module",
      "data-residency-pill",
      "human-oversight-signoff",
    ],
    recommendedIndustryPacks: ["hipaa-healthcare"],
  },

  // ── Cross-Sector: Legal Practice ────────────────────────────────────────────
  {
    id: "ie-lsra-lawsociety",
    acronym: "LSRA / Law Society IE",
    name: "Legal Services Regulatory Authority & Law Society of Ireland",
    jurisdiction: "IE",
    domain: "sector",
    professions: ["legal", "law firm", "solicitor", "barrister", "lawyer", "conveyancing"],
    officialUrl: "https://www.lsra.ie",
    updatesUrl: "https://www.lsra.ie/news-and-publications/",
    statutoryActs: [
      "Legal Services Regulation Act 2015",
      "Solicitors Accounts Regulations 2023",
      "Criminal Justice (Money Laundering and Terrorist Financing) Acts 2010–2021",
    ],
    keyObligations: [
      "Enforce legal professional privilege, client confidentiality, and conflict-of-interest walls.",
      "Segregate client account moneys and supervise AI-drafted legal opinions and citations.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "contract-redline-review-workspace",
      "human-oversight-signoff",
      "pii-redaction-highlighter",
      "audit-ledger-row",
    ],
    recommendedIndustryPacks: ["legal-privilege"],
  },
  {
    id: "uk-sra-lawsociety",
    acronym: "SRA / Law Society UK",
    name: "Solicitors Regulation Authority & The Law Society",
    jurisdiction: "UK",
    domain: "sector",
    professions: ["legal", "law firm", "solicitor", "lawyer", "conveyancing"],
    officialUrl: "https://www.sra.org.uk",
    updatesUrl: "https://www.sra.org.uk/sra/news/",
    statutoryActs: ["SRA Standards and Regulations", "SRA Accounts Rules", "Legal Services Act 2007"],
    keyObligations: [
      "Maintain client confidentiality, ethical information barriers, and verification of AI-generated citations.",
      "Account for client funds separately and maintain supervisory oversight over automated legal tools.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "contract-redline-review-workspace",
      "human-oversight-signoff",
      "pii-redaction-highlighter",
      "audit-ledger-row",
    ],
    recommendedIndustryPacks: ["legal-privilege"],
  },
  {
    id: "us-aba-state-bars",
    acronym: "ABA / State Bars",
    name: "American Bar Association & State Bar Associations",
    jurisdiction: "US",
    domain: "sector",
    professions: ["legal", "law firm", "attorney", "lawyer", "counsel", "litigation"],
    officialUrl: "https://www.americanbar.org",
    updatesUrl: "https://www.americanbar.org/news/",
    statutoryActs: [
      "ABA Model Rules of Professional Conduct (Rules 1.1, 1.6, 1.10, 3.3 & 5.3)",
      "ABA Formal Opinion 512 (Generative Artificial Intelligence Tools)",
    ],
    keyObligations: [
      "Verify AI-generated citations, protect client confidences, and enforce matter-level ethical walls.",
      "Disclose material generative AI usage where required by courts, clients, or state bar ethics opinions.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "contract-redline-review-workspace",
      "human-oversight-signoff",
      "ai-disclosure-banner",
      "audit-ledger-row",
    ],
    recommendedIndustryPacks: ["legal-privilege"],
  },

  // ── Cross-Sector: EU & Global AI, Privacy & SaaS Governance ─────────────────
  {
    id: "eu-edpb",
    acronym: "EDPB",
    name: "European Data Protection Board",
    jurisdiction: "EU",
    domain: "privacy",
    professions: ["saas", "ai", "software", "platform", "property management", "fintech", "healthcare", "legal"],
    officialUrl: "https://www.edpb.europa.eu",
    updatesUrl: "https://www.edpb.europa.eu/news/news_en",
    statutoryActs: [
      "General Data Protection Regulation (EU) 2016/679 (GDPR)",
      "EDPB Opinions on AI Models, Automated Decision-Making & Data Transfers",
    ],
    keyObligations: [
      "Track harmonized EU guidance on Art. 22 automated decision safeguards, legitimate interest, and AI model training.",
      "Document cross-border transfer mechanisms (SCCs / adequacy) and data residency controls.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "data-residency-controls-page",
      "data-residency-pill",
      "pii-redaction-highlighter",
      "consent-audit-toggle",
    ],
    recommendedIndustryPacks: ["gdpr-privacy"],
  },
  {
    id: "eu-ai-office",
    acronym: "EU AI Office",
    name: "European Commission AI Office",
    jurisdiction: "EU",
    domain: "ai-governance",
    professions: ["saas", "ai", "software", "platform", "fintech", "healthcare", "legal", "property management"],
    officialUrl: "https://digital-strategy.ec.europa.eu/en/policies/ai-office",
    updatesUrl: "https://digital-strategy.ec.europa.eu/en/rss.xml",
    statutoryActs: [
      "Regulation (EU) 2024/1689 (EU AI Act)",
      "Digital Omnibus Regulation (EU) 2026/1744",
      "EU GPAI Code of Practice & Art. 50 Transparency Guidance",
    ],
    keyObligations: [
      "Align general-purpose AI and interactive agent disclosures with EU AI Act Article 50 (live Aug 2, 2026).",
      "Track Art. 111(4) legacy provenance (expired Dec 2, 2026) and Annex III high-risk conformity (Dec 2, 2027).",
    ],
    deadlines: EU_AI_ACT_DEADLINES,
    recommendedCrisprSlugs: [
      "ai-disclosure-banner",
      "autonomy-badge",
      "global-circuit-breaker",
      "model-card-sheet",
      "eu-ai-act-compliance-page",
      "eu-compliance-command-workspace",
    ],
    recommendedIndustryPacks: ["eu-ai-act"],
  },
  {
    id: "global-nist-iso42001",
    acronym: "NIST / ISO 42001",
    name: "NIST AI RMF & ISO/IEC 42001 Framework",
    jurisdiction: "GLOBAL",
    domain: "ai-governance",
    professions: [
      "saas",
      "ai",
      "software",
      "platform",
      "property management",
      "fintech",
      "healthcare",
      "legal",
      "enterprise",
    ],
    officialUrl: "https://www.nist.gov/itl/ai-risk-management-framework",
    updatesUrl: "https://www.nist.gov/news-events/news/rss.xml",
    statutoryActs: [
      "NIST AI Risk Management Framework (AI RMF 1.0) & GenAI Profile (AI 600-1)",
      "ISO/IEC 42001:2023 (AI Management System, Controls A.6 / A.9)",
      "AICPA SOC 2 Trust Services Criteria (CC6.1 / CC7.2)",
    ],
    keyObligations: [
      "Maintain AI system inventory, impact assessments, risk tiering, and continuous anomaly monitoring.",
      "Document human oversight controls, incident halt procedures, and evidence packs for enterprise procurement.",
    ],
    deadlines: [],
    recommendedCrisprSlugs: [
      "risk-tier-classifier",
      "model-card-sheet",
      "cross-framework-control-map",
      "enterprise-procurement-pack-page",
      "industry-compliance-matrix-page",
      "industry-compliance-command-workspace",
    ],
    recommendedIndustryPacks: ["soc2-iso42001"],
  },
];

const STOP_WORDS = new Set(["and", "the", "for", "with", "from", "of", "in", "to", "a", "an", "on"]);

const PROFESSION_SYNONYMS: Array<{ triggers: string[]; expands: string[] }> = [
  {
    triggers: ["property", "lettings", "letting", "sales", "estate", "realtor", "broker", "landlord", "tenant", "housing", "leasing", "hoa", "mud", "real"],
    expands: ["property", "management", "sales", "lettings", "estate", "agent", "real", "landlord"],
  },
  {
    triggers: ["fintech", "finance", "financial", "bank", "banking", "payments", "lending", "wealth", "investment", "trading", "crypto", "insurance", "brokerage"],
    expands: ["fintech", "financial", "banking", "payments", "aml"],
  },
  {
    triggers: ["health", "healthcare", "clinical", "medical", "hospital", "pharma", "medtech", "patient", "clinic"],
    expands: ["healthcare", "clinical", "medical", "hospital"],
  },
  {
    triggers: ["legal", "law", "solicitor", "barrister", "attorney", "lawyer", "counsel", "conveyancing", "litigation"],
    expands: ["legal", "law", "solicitor", "attorney", "lawyer"],
  },
  {
    triggers: ["saas", "software", "ai", "agent", "agentic", "platform", "cloud", "tech", "data", "startup"],
    expands: ["saas", "ai", "software", "platform"],
  },
];

export function normalizeJurisdiction(raw: string): string {
  const cleaned = raw.trim().toUpperCase();
  if (["IE", "IRL", "IRELAND", "EIRE", "REPUBLIC OF IRELAND"].includes(cleaned)) return "IE";
  if (["UK", "GB", "GBR", "UNITED KINGDOM", "BRITAIN", "GREAT BRITAIN", "ENGLAND", "WALES", "SCOTLAND", "NI"].includes(cleaned)) {
    return "UK";
  }
  if (["US", "USA", "U.S.", "U.S.A.", "UNITED STATES", "UNITED STATES OF AMERICA"].includes(cleaned)) {
    return "US";
  }
  if (["EU", "EEA", "EUROPE", "EUROPEAN UNION"].includes(cleaned)) return "EU";
  if (["GLOBAL", "WORLD", "INTL", "INTERNATIONAL", "MULTI"].includes(cleaned)) return "GLOBAL";
  return cleaned || "GLOBAL";
}

function tokenizeProfession(profession: string): string[] {
  const base = profession
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));

  const expanded = new Set(base);
  for (const group of PROFESSION_SYNONYMS) {
    if (base.some((token) => group.triggers.includes(token))) {
      for (const word of group.expands) {
        expanded.add(word);
      }
    }
  }
  return [...expanded];
}

function jurisdictionMatches(bodyJurisdiction: string, target: string): { match: boolean; rank: number } {
  if (bodyJurisdiction === target) return { match: true, rank: 3 };
  if (target === "GLOBAL") return { match: true, rank: 2 };
  if (target === "IE" && (bodyJurisdiction === "EU" || bodyJurisdiction === "GLOBAL")) {
    return { match: true, rank: bodyJurisdiction === "EU" ? 2 : 1 };
  }
  if (target === "EU" && bodyJurisdiction === "GLOBAL") {
    return { match: true, rank: 1 };
  }
  if ((target === "UK" || target === "US") && bodyJurisdiction === "GLOBAL") {
    return { match: true, rank: 1 };
  }
  if (bodyJurisdiction === "GLOBAL") {
    return { match: true, rank: 1 };
  }
  return { match: false, rank: 0 };
}

function scoreProfessionMatch(body: RegulatoryBody, tokens: string[]): number {
  if (tokens.length === 0) return 1;
  const haystack = [
    ...body.professions,
    body.name,
    body.acronym,
    ...body.statutoryActs,
    ...body.keyObligations,
  ]
    .join(" ")
    .toLowerCase();

  let score = 0;
  for (const token of tokens) {
    if (body.professions.some((p) => p.toLowerCase() === token || p.toLowerCase().includes(token))) {
      score += 5;
    } else if (body.acronym.toLowerCase().includes(token) || body.name.toLowerCase().includes(token)) {
      score += 3;
    } else if (haystack.includes(token)) {
      score += 1;
    }
  }
  return score;
}

const DOMAIN_PRIORITY: Record<RegulatoryDomain, number> = {
  sector: 0,
  "financial-aml": 1,
  privacy: 2,
  "ai-governance": 3,
  "consumer-tax": 4,
};

export function buildDiscoveryProtocol(profession: string, jurisdiction: string): string[] {
  return [
    `1. Start from the curated baseline for "${profession}" in ${jurisdiction} returned by search_compliance_bodies.`,
    `2. Run targeted web searches for sub-national/municipal licensing bodies (e.g. "${profession} statutory regulator licensing ${jurisdiction} site:.gov OR site:.ie OR site:.gov.uk OR site:.europa.eu").`,
    `3. Check financial-crime, tax, and consumer authorities for sector thresholds (e.g. "${profession} AML KYC threshold STR reporting ${jurisdiction}").`,
    `4. Check data-protection and AI-governance bulletins (e.g. GDPR/DPC/ICO/EDPB, EU AI Act Reg. (EU) 2024/1689 & Digital Omnibus Reg. (EU) 2026/1744, NIST AI RMF / ISO 42001).`,
    `5. Verify every candidate body URL resolves to an authentic official statutory/regulator domain (never third-party blog summaries) and capture its official news/RSS/press bulletin URL as updatesUrl.`,
    `6. Record statutory acts, effective dates, filing cadences, and audit obligations in .crisprui/regwatch.config.json and .crisprui/compliance-rules.json via configure_compliance_monitor or "crisprui regwatch init".`,
    `7. Map each obligation to Crispr UI governance controls (AIDisclosureBanner, ApprovalDiffGate, GlobalCircuitBreaker, StatutoryNoticeTimer, AuditLedgerRow) and run "crisprui audit ./src --industry <pack>".`,
    `8. Require qualified human legal/compliance sign-off before merging updated compliance rules or deploying changes to production.`,
  ];
}

export function searchComplianceBodies(
  input: SearchComplianceBodiesInput,
): SearchComplianceBodiesResult {
  const profession = input.profession.trim();
  const jurisdiction = input.jurisdiction.trim();
  const normalizedJurisdiction = normalizeJurisdiction(jurisdiction);
  const includeAiGovernance = input.includeAiGovernance !== false;
  const includeFinancial = input.includeFinancial !== false;
  const tokens = tokenizeProfession(profession);

  const scored: Array<{ body: RegulatoryBody; jurRank: number; profScore: number }> = [];

  for (const body of REGULATORY_BODIES) {
    if (!includeAiGovernance && body.domain === "ai-governance") continue;
    if (!includeFinancial && body.domain === "financial-aml") continue;

    const jur = jurisdictionMatches(body.jurisdiction, normalizedJurisdiction);
    if (!jur.match) continue;

    const profScore = scoreProfessionMatch(body, tokens);
    const isCrossCutting =
      body.domain === "privacy" ||
      (includeAiGovernance && body.domain === "ai-governance") ||
      (includeFinancial && body.domain === "financial-aml");

    // Avoid duplicating generic EU AI Office when IE-specific NAIO + EU AI Act entry already matched
    if (
      normalizedJurisdiction === "IE" &&
      body.id === "eu-ai-office"
    ) {
      continue;
    }

    // For EU/GLOBAL privacy & AI cross-cutting, include when jurisdiction matches strongly;
    // avoid pulling IE-only financial body twice for non-finance professions? Actually include exact-jurisdiction cross-cutting bodies.
    const shouldInclude =
      profScore > 0 ||
      (isCrossCutting && (jur.rank >= 2 || body.jurisdiction === "GLOBAL"));

    if (!shouldInclude) continue;

    // Keep sector-specific financial supervision bodies (CBI Fin / DORA / FCA / SEC-FINRA) scoped to financial searches
    // so non-finance professions (e.g. property) keep property AML bodies without duplicate capital-markets rules.
    const isFinanceSearch = tokens.some((t) =>
      ["fintech", "financial", "banking", "bank", "payments", "lending", "insurance", "investment", "crypto", "broker-dealer", "wealth", "securities"].includes(t),
    );
    if (
      (body.id === "ie-cbi-fin" || body.id === "eu-eba-esma-dora" || body.id === "uk-fca" || body.id === "us-sec-finra") &&
      !isFinanceSearch
    ) {
      continue;
    }

    // Keep HIPAA scoped to healthcare/clinical/medical searches rather than unrelated verticals.
    const isHealthSearch = tokens.some((t) =>
      ["healthcare", "health", "clinical", "medical", "hospital", "pharma", "medtech", "patient", "clinic", "hipaa"].includes(t),
    );
    if (body.id === "us-hhs-hipaa" && !isHealthSearch) {
      continue;
    }

    scored.push({ body, jurRank: jur.rank, profScore });
  }

  scored.sort((a, b) => {
    if (b.jurRank !== a.jurRank) return b.jurRank - a.jurRank;
    const domainDiff = DOMAIN_PRIORITY[a.body.domain] - DOMAIN_PRIORITY[b.body.domain];
    if (domainDiff !== 0) return domainDiff;
    if (b.profScore !== a.profScore) return b.profScore - a.profScore;
    return a.body.acronym.localeCompare(b.body.acronym);
  });

  const bodies = scored.map((entry) => entry.body);

  const matchedByDomain: Record<RegulatoryDomain, number> = {
    sector: 0,
    "financial-aml": 0,
    privacy: 0,
    "ai-governance": 0,
    "consumer-tax": 0,
  };
  for (const body of bodies) {
    matchedByDomain[body.domain] += 1;
  }

  const recommendedIndustryPacks = [
    ...new Set(bodies.flatMap((body) => body.recommendedIndustryPacks)),
  ];
  const recommendedCrisprSlugs = [
    ...new Set(bodies.flatMap((body) => body.recommendedCrisprSlugs)),
  ];

  const upcomingDeadlines = bodies
    .flatMap((body) =>
      body.deadlines.map((deadline) => ({
        ...deadline,
        bodyId: body.id,
        bodyAcronym: body.acronym,
        jurisdiction: body.jurisdiction,
      })),
    )
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    profession,
    jurisdiction,
    normalizedJurisdiction,
    includeAiGovernance,
    includeFinancial,
    bodies,
    matchedByDomain,
    recommendedIndustryPacks,
    recommendedCrisprSlugs,
    upcomingDeadlines,
    discoveryProtocol: buildDiscoveryProtocol(profession || "your profession", normalizedJurisdiction),
    disclaimer:
      "Informational compliance directory only — not legal advice. Always verify current statutory obligations and effective dates with official regulator publications and qualified legal counsel.",
  };
}

export const CRISPR_REGWATCH_DISCOVERY_SKILL_MD = `# Crispr RegWatch — Regulatory Discovery Skill (\`v${CRISPR_VERSION}\`)

Use this skill whenever onboarding a new product, workflow, or AI agent for a specific **profession + country** so you discover **every** applicable statutory body — never just the single headline regulator.

## 1. Call \`search_compliance_bodies\` First
Start with the MCP tool or CLI:

\`\`\`bash
npx crisprui regwatch search \\
  --profession "property management sales lettings" \\
  --jurisdiction IE
\`\`\`

Or via MCP tool \`search_compliance_bodies\`:
\`\`\`json
{
  "profession": "property management sales lettings",
  "jurisdiction": "IE",
  "includeAiGovernance": true,
  "includeFinancial": true
}
\`\`\`

This returns the curated baseline grouped across five domains:
1. **Sector regulators** (licensing, client money, dispute resolution, valuation standards)
2. **Financial / AML** (CDD/KYC, beneficial ownership, STR/SAR filing, threshold triggers)
3. **Privacy / Data protection** (GDPR/UK GDPR/HIPAA, DSAR SLAs, 72h breach reporting, PII redaction)
4. **AI governance** (EU AI Act Reg. (EU) 2024/1689 + Digital Omnibus Reg. (EU) 2026/1744, UK DSIT/AISI, NIST AI RMF, ISO/IEC 42001)
5. **Consumer / Tax** (advertising rules, energy ratings, withholding tax, platform reporting like DAC7)

## 2. Flagship Walkthrough: Ireland Property Management, Sales & Lettings (\`IE\`)
Expect **at least** these 8 statutory/professional anchors before adding county/municipal checks:
- **PSRA** (\`https://www.psr.ie\`) — Property Services (Regulation) Act 2011; licensing, Letters of Engagement, segregated Client Accounts, annual audits.
- **RTB** (\`https://www.rtb.ie\`) — Residential Tenancies Acts 2004–2024; registration, annual registration filings, RPZ caps, Notices of Termination, disputes.
- **DPC** (\`https://www.dataprotection.ie\`) — GDPR & Data Protection Act 2018; tenant/applicant screening PII, DSARs, CCTV, 72h breach notice.
- **Central Bank of Ireland & Dept. of Justice AML / FIU** (\`https://www.centralbank.ie\`) — CJA 2010–2021 & AMLR; CDD/KYC, beneficial ownership, STRs for sales & lettings >= €10k/month rent.
- **Revenue Commissioners** (\`https://www.revenue.ie\`) — Stamp Duty, LPT, RCT/VAT, non-resident landlord withholding tax (NLWT), DAC7.
- **EU AI Act & Ireland National AI Office (DETE)** (\`https://enterprise.gov.ie\`) — Reg. (EU) 2024/1689 amended by Digital Omnibus Reg. (EU) 2026/1744:
  - Art. 50 transparency **live August 2, 2026**
  - Art. 111(4) legacy provenance grace **expired December 2, 2026**
  - Annex III high-risk systems (incl. automated tenant/credit screening & employment tools) **December 2, 2027**
- **SCSI / RICS Ireland** (\`https://scsi.ie\`) — Red Book valuation standards, service charge accounting, Client Money Protection.
- **CCPC** (\`https://www.ccpc.ie\`) — Consumer Rights Act 2022, unfair commercial practices, misleading property advertising, BER display (alongside SEAI).

## 3. Mandatory Web Verification Protocol
Before finalizing \`.crisprui/regwatch.config.json\`:
1. **Expand sub-national & licensing bodies:** Run web searches scoped to official domains (\`site:.gov\`, \`site:.ie\`, \`site:.gov.uk\`, \`site:.europa.eu\`) for state, county, municipal, or trade-specific regulators missing from the baseline.
2. **Verify official URLs & feeds:** Confirm each \`officialUrl\` belongs to the real statutory authority (never a blog or law-firm summary). Record an official press/news/RSS/Atom URL as \`updatesUrl\`.
3. **Check statutory amendments & thresholds:** Confirm monetary thresholds (e.g., AML rent thresholds), filing deadlines, retention years, and recent statutory acts.
4. **Verify AI governance dates:** Re-check EU AI Act Omnibus implementing acts, national AI offices, and sector regulator AI notices (e.g. fair housing, FCRA, Consumer Duty).
5. **Cross-check privacy & residency rules:** Verify breach notification windows (e.g., 72h GDPR, 60d HIPAA) and transfer safeguards.

## 4. Map Obligations to Crispr UI Controls
- **Transparency & provenance:** \`AIDisclosureBanner\`, \`AutonomyBadge\`, \`ModelCardSheet\`
- **High-risk actions & client money:** \`ApprovalDiffGate\`, \`HumanOversightSignoff\`, \`GlobalCircuitBreaker\`
- **Deadlines & registrations:** \`StatutoryNoticeTimer\`, \`ApprovalSlasWidget\`, \`ComplianceReadinessGauge\`
- **Privacy & PII:** \`PIIRedactionHighlighter\`, \`ConsentAuditToggle\`, \`DataResidencyPill\`
- **Audit trail:** \`AuditLedgerRow\`, \`EvidenceBundleExporter\`, \`ComplianceFrameworkProvider\`

## 5. Scaffold Monitoring & Audit Your UI
After confirming the body list with the user:
1. Run \`npx crisprui regwatch init --profession "<p>" --jurisdiction "<j>"\` (or MCP \`configure_compliance_monitor\`).
2. Run \`npx crisprui audit ./src --industry <pack>\` for every pack in \`recommendedIndustryPacks\`.
3. Follow \`skill://crispr-regwatch-weekly-sync\` to enable automated weekly PR reviews.

> **Legal disclaimer:** RegWatch discovery accelerates engineering awareness and UI guardrails; it is **not** legal advice. Qualified legal or compliance counsel must approve the body list and rule mappings before production rollout.

- Docs: ${DOCS_URL}
- Commercial packs & Pro: ${COMMERCIAL_URL}/#pricing
`;

export const CRISPR_REGWATCH_WEEKLY_SYNC_SKILL_MD = `# Crispr RegWatch — Weekly Sync Skill (\`v${CRISPR_VERSION}\`)

Use this skill to configure automated weekly regulatory monitoring, open reviewable GitHub PRs when statutory feeds update, and keep your UI compliance pack and coding-agent instructions current — **always with human legal sign-off**.

## 1. Files Generated by \`crisprui regwatch init\`
Running \`npx crisprui regwatch init --profession "<p>" --jurisdiction "<j>" --cadence weekly\` (or MCP \`configure_compliance_monitor\` with \`writeFiles: true\`) scaffolds 5 version-controlled files:

| File | Purpose |
| --- | --- |
| \`.crisprui/regwatch.config.json\` | Versioned list of bodies, \`officialUrl\`, \`updatesUrl\`, cron cadence (\`0 7 * * 1\`), \`packIds\`, and \`lastConfiguredAt\`. |
| \`.crisprui/compliance-rules.json\` | Custom pack JSON compatible with \`<ComplianceFrameworkProvider>\` (\`id\`, \`name\`, \`jurisdiction\`, \`obligations\`, \`deadlines\`, \`sources\`). |
| \`.github/workflows/crispr-regwatch-weekly.yml\` | GitHub Actions workflow running Mondays at \`07:00 UTC\` (+ \`workflow_dispatch\`) that runs \`npx --yes crisprui@latest regwatch sync\` and opens/updates a PR if files changed. |
| \`docs/compliance/REGWATCH-LOG.md\` | Human-readable chronological audit log starting with the baseline regulator table and appended on every sync run. |
| \`.crisprui/AGENT-COMPLIANCE-INSTRUCTIONS.md\` | Drop-in rule block to paste into \`CLAUDE.md\`, \`AGENTS.md\`, or \`.cursor/rules/\` so AI coding agents enforce jurisdiction rules automatically. |

## 2. How \`crisprui regwatch sync\` Works
Run manually or in CI:

\`\`\`bash
# Live fetch against every configured body's updatesUrl (5s timeout per body)
npx crisprui regwatch sync --config .crisprui/regwatch.config.json

# Offline / deterministic CI smoke check (updates deadlines + log without outbound HTTP)
npx crisprui regwatch sync --config .crisprui/regwatch.config.json --offline --json
\`\`\`

On each run, sync:
1. Fetches each body's \`updatesUrl\` with \`User-Agent: CrisprRegWatch/${CRISPR_VERSION}\` and a 5-second timeout (network/403/timeout errors are recorded without crashing).
2. Captures \`ETag\`, \`Last-Modified\`, and the latest RSS \`<item><title>\`, Atom \`<entry><title>\`, or HTML \`<title>\`.
3. Computes a SHA-256 fingerprint and diffs it against \`.crisprui/regwatch-state.json\`.
4. Flags deadlines within 400 days (including recently elapsed milestones within 30 days).
5. Updates \`.crisprui/regwatch-state.json\` and \`.crisprui/compliance-rules.json\`.
6. Appends a timestamped summary section to \`docs/compliance/REGWATCH-LOG.md\`.

## 3. Automated PR Review Checklist (Do NOT Auto-Merge)
When the weekly GitHub Actions PR opens:
1. **Inspect changed bodies:** Open the diff in \`docs/compliance/REGWATCH-LOG.md\` and \`.crisprui/regwatch-state.json\`. Identify which regulator feeds changed and click through to the official \`officialUrl\` / \`updatesUrl\`.
2. **Distinguish noise vs. material law changes:** A changed HTML \`<title>\` or press release may be routine news — verify whether an act, regulation, guidance note, fee cap, or effective date actually changed.
3. **Update compliance rules & UI gates:** When a material change is confirmed:
   - Edit \`.crisprui/compliance-rules.json\` (obligations, statutory references, deadlines).
   - Update affected Crispr UI oversight controls (e.g., \`StatutoryNoticeTimer\` durations, \`ApprovalDiffGate\` thresholds, \`AIDisclosureBanner\` references).
   - Re-run \`npx crisprui audit ./src --industry <pack>\` and attach output to the PR.
4. **Refresh coding-agent rules:** Sync any new hard constraints into \`.crisprui/AGENT-COMPLIANCE-INSTRUCTIONS.md\` and copy into \`CLAUDE.md\`, \`AGENTS.md\`, or \`.cursor/rules/\`.
5. **Require human sign-off:** Never auto-merge or auto-deploy legal/compliance rule updates. Require explicit approval from the designated Compliance Officer or legal counsel before merging to \`main\`.

## 4. Recommended GitHub Branch Protection
- Add \`CODEOWNERS\` entries for \`.crisprui/**\` and \`docs/compliance/**\` pointing to your legal/compliance reviewers.
- Keep GitHub Actions \`permissions: contents: write\` and \`pull-requests: write\` scoped narrowly to the RegWatch workflow.
- Run \`crisprui audit ./src --industry <pack>\` in your standard CI check alongside unit tests.

- Docs: ${DOCS_URL}
- Commercial packs & Pro: ${COMMERCIAL_URL}/#pricing
`;
