export type ProjectKind = "internal" | "customer" | "project";

export type ProjectStatus = "live" | "beta" | "development" | "paused" | "archived";

export type AssetType = "link" | "repo" | "hosting" | "database" | "account" | "secret";

export type AssetEnvironment = "production" | "staging" | "development";

export type Customer = {
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  companyWebsite: string | null;
};

export type Project = {
  id: string;
  kind: ProjectKind;
  name: string;
  slug: string;
  description: string;
  status: ProjectStatus;
  primaryUrl: string | null;
  icon: string | null;
  accent: string | null;
  tags: string[];
  notes: string;
  customer: Customer | null;
  isFavorite: boolean;
  assetCount: number;
  secretCount: number;
  createdAt: string;
  updatedAt: string;
  updatedBy: string | null;
};

export type Asset = {
  id: string;
  projectId: string;
  type: AssetType;
  subtype: string | null;
  label: string;
  url: string | null;
  provider: string | null;
  environment: AssetEnvironment | null;
  username: string | null;
  hasSecret: boolean;
  details: string;
  notes: string;
  sortOrder: number;
  updatedAt: string;
  updatedBy: string | null;
};

export type ProjectDetail = {
  project: Project;
  assets: Asset[];
};

export type User = {
  id: string;
  email: string;
  displayName: string;
  lastLoginAt: string | null;
  /** Owners (server allowlist) may invite and deactivate team members. */
  isOwner?: boolean;
  mfaEnabled?: boolean;
  /** Second factor is mandatory but not set up yet: only the setup page works. */
  mfaSetupRequired?: boolean;
};

export type MfaStatus = { enabled: boolean; enabledAt?: string | null; recoveryCodesLeft: number; required: boolean };

export type MfaSetup = { secret: string; qrCode: string; expiresAt: string };

export type DeviceSession = {
  id: string;
  device: string;
  ipAddress?: string | null;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  isCurrent: boolean;
};

export type ShareItem = { id: string; label: string; detail?: string | null; category?: string | null; shared: boolean; own: boolean };

export type MemberAccess = { credentials: ShareItem[]; mailboxes: ShareItem[] };

export type TeamMemberStatus = "owner" | "active" | "invited" | "invite_expired" | "deactivated";

export type TeamMember = {
  id: string;
  email: string;
  displayName: string;
  isOwner: boolean;
  isActive: boolean;
  status: TeamMemberStatus;
  lastLoginAt?: string | null;
  inviteExpiresAt?: string | null;
  invitedBy?: string | null;
  mfaEnabled?: boolean;
};

export type TeamInvite = { member: TeamMember; inviteUrl: string; expiresAt: string };

export type InvitationInfo = { email: string; displayName: string; expiresAt: string };

export type LoginResponse = {
  token: string;
  expiresAt: string;
  user: User;
};

export type OverviewCounts = {
  internal: number;
  customers: number;
  projects: number;
  assets: number;
  secrets: number;
  favorites: number;
  repositories: number;
  hostings: number;
  databases: number;
  accounts: number;
  credentials: number;
};

export type Activity = {
  action: string;
  summary: string | null;
  userEmail: string | null;
  createdAt: string;
};

export type Overview = {
  counts: OverviewCounts;
  recentProjects: Project[];
  favorites: Project[];
  recentActivity: Activity[];
};

export type SearchResults = {
  projects: Project[];
  assets: { asset: Asset; project: Project }[];
  credentials?: Credential[];
};

export type Health = {
  status: "ok" | "degraded";
  database: "connected" | "error";
  schemaVersion?: number | null;
  projects?: number;
  environment?: string;
  message?: string;
  serverTimeUtc: string;
};

export type SecretReveal = {
  secret: string;
  label: string;
};

export type ProjectInput = {
  kind: ProjectKind;
  name: string;
  description: string;
  status: ProjectStatus;
  primaryUrl: string;
  icon: string;
  accent: string;
  tags: string[];
  notes: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  companyWebsite: string;
};

export type AssetInput = {
  type: AssetType;
  subtype: string;
  label: string;
  url: string;
  provider: string;
  environment: string;
  username: string;
  secret: string;
  details: string;
  notes: string;
  clearSecret?: boolean;
  sortOrder?: number;
};

// ---------------------------------------------------------------------------
// Password vault
// ---------------------------------------------------------------------------

export type CredentialCategory = "email" | "hosting" | "domain" | "website" | "software" | "other";

export type Credential = {
  id: string;
  category: CredentialCategory;
  label: string;
  url: string | null;
  username: string | null;
  provider: string | null;
  hasPassword: boolean;
  notes: string;
  isFavorite: boolean;
  sortOrder: number;
  tags?: string[];
  updatedAt: string;
  updatedBy: string | null;
  /** False for entries that are only shared for viewing. */
  canEdit?: boolean;
};

export type CredentialInput = {
  category: CredentialCategory;
  label: string;
  url: string;
  username: string;
  password: string;
  provider: string;
  notes: string;
  clearPassword?: boolean;
  isFavorite?: boolean;
  sortOrder?: number;
  tags?: string[];
};

export type CredentialImportItem = {
  category: CredentialCategory;
  label: string;
  url: string;
  username: string;
  password: string;
  provider: string;
  notes: string;
};

export type CredentialImportResult = {
  created: number;
  skipped: number;
  total: number;
};

export type VaultStats = {
  total: number;
  byCategory: Record<string, number>;
  byTag?: Record<string, number>;
};

export type CredentialList = {
  items: Credential[];
  stats: VaultStats;
};

// ---------------------------------------------------------------------------
// AI Operations
// ---------------------------------------------------------------------------

export type AgentPermissions = {
  readEmails: boolean;
  analyzeAttachments: boolean;
  readCrm: boolean;
  createDrafts: boolean;
  writeCrm: boolean;
  requiresApproval: boolean;
  sendNotifications: boolean;
};

export type AgentMonthStats = {
  runs: number;
  failedRuns: number;
  inputTokens: number;
  outputTokens: number;
  costEur: number;
  lastRunAt?: string | null;
};

export type Agent = {
  id: string;
  name: string;
  description: string;
  model: string;
  isEnabled: boolean;
  triggerType: string;
  allowedTools: string[];
  permissions: AgentPermissions;
  promptVersion: number;
  maxOutputTokens: number;
  timeoutSeconds: number;
  monthlyBudgetEur?: number | null;
  month: AgentMonthStats;
  updatedAt: string;
  updatedBy?: string | null;
};

export type AgentPrompt = {
  version: number;
  systemPrompt: string;
  changeNote?: string | null;
  createdAt: string;
  createdBy?: string | null;
};

export type AgentRunStatus = "running" | "succeeded" | "invalid_output" | "failed" | "blocked" | "abandoned";

export type AgentRun = {
  id: string;
  agentId: string;
  promptVersion: number;
  provider: string;
  model: string;
  status: AgentRunStatus;
  isDryRun: boolean;
  jobId?: string | null;
  workflowId?: string | null;
  inputSummary?: string | null;
  outputJson?: string | null;
  inputTokens?: number | null;
  outputTokens?: number | null;
  costEur?: number | null;
  durationMs?: number | null;
  error?: string | null;
  startedAt: string;
  completedAt?: string | null;
};

export type AgentDetail = { agent: Agent; prompts: AgentPrompt[]; recentRuns: AgentRun[] };

export type JobStatus = "queued" | "running" | "succeeded" | "failed" | "dead" | "cancelled";

export type AiJob = {
  id: string;
  type: string;
  status: JobStatus;
  priority: number;
  attempts: number;
  maxAttempts: number;
  runAfter: string;
  workflowId?: string | null;
  lastError?: string | null;
  createdAt: string;
  updatedAt: string;
  startedAt?: string | null;
  completedAt?: string | null;
};

export type AiSettings = {
  globalMonthlyBudgetEur: number;
  processingEnabled: boolean;
  provider: string;
  isDryRun: boolean;
};

export type BudgetStatus = {
  month: string;
  budgetEur: number;
  spentEur: number;
  reservedEur: number;
  remainingEur: number;
  isExhausted: boolean;
};

export type AiOverview = {
  settings: AiSettings;
  budget: BudgetStatus;
  agents: Agent[];
  jobs: Record<JobStatus, number>;
  recentRuns: AgentRun[];
  recentFailures: AgentRun[];
  pendingApprovals: number;
};

export type CostAgent = {
  agentId: string;
  model: string;
  actualEur: number;
  reservedEur: number;
  adjustmentEur: number;
  totalEur: number;
  inputTokens: number;
  outputTokens: number;
  monthlyBudgetEur?: number | null;
};

export type CostReport = {
  budget: BudgetStatus;
  agents: CostAgent[];
  daily: { day: string; amountEur: number }[];
};

export type AgentUpdateInput = {
  isEnabled?: boolean;
  model?: string;
  monthlyBudgetEur?: number | null;
  clearMonthlyBudget?: boolean;
  maxOutputTokens?: number;
  timeoutSeconds?: number;
  permissions?: AgentPermissions;
};

export type AiSettingsInput = { globalMonthlyBudgetEur?: number; processingEnabled?: boolean };

// ---------------------------------------------------------------------------
// Mailboxes & E-Mail Intelligence
// ---------------------------------------------------------------------------

export type MailSecurity = "ssl" | "starttls";

export type EmailConnection = {
  id: string;
  label: string;
  emailAddress: string;
  username: string;
  imapHost: string;
  imapPort: number;
  imapSecurity: MailSecurity;
  smtpHost: string;
  smtpPort: number;
  smtpSecurity: MailSecurity;
  folder: string;
  isEnabled: boolean;
  analysisEnabled: boolean;
  hasPassword: boolean;
  lastSyncAt?: string | null;
  lastSyncStatus?: "ok" | "error" | null;
  lastError?: string | null;
  consecutiveFailures: number;
  lastUid?: number | null;
  messageCount: number;
  unreadCount: number;
  senderName?: string | null;
  updatedAt: string;
  updatedBy?: string | null;
};

export type EmailConnectionEvent = { kind: string; message: string; createdAt: string };

export type EmailConnectionInput = {
  label: string;
  emailAddress: string;
  username: string;
  password: string;
  imapHost: string;
  imapPort: number;
  imapSecurity: MailSecurity;
  smtpHost: string;
  smtpPort: number;
  smtpSecurity: MailSecurity;
  folder: string;
  isEnabled: boolean;
  analysisEnabled: boolean;
  senderName: string;
  /** Only when adding: days of existing mail to take over (0 = only new mail). */
  importDays?: number;
};

/** Sender, recipient and signature for a self-written reply; the sender is always the receiving mailbox. */
export type ManualReplyTemplate = {
  fromAddress: string;
  fromName: string;
  toAddress?: string | null;
  toName?: string | null;
  subject: string;
  signature: string;
  unavailableReason?: string | null;
};

export type ConnectionTestResult = {
  imapOk: boolean;
  smtpOk: boolean;
  imapMessage?: string | null;
  smtpMessage?: string | null;
  messageCount?: number | null;
};

export type EmailImportance = "low" | "normal" | "high" | "urgent";

export type EmailListItem = {
  id: string;
  connectionId: string;
  connectionLabel: string;
  connectionAddress: string;
  isRead: boolean;
  fromAddress?: string | null;
  fromName?: string | null;
  subject?: string | null;
  receivedAt: string;
  status: "new" | "queued" | "analyzed" | "skipped" | "failed";
  attachmentCount: number;
  importance?: EmailImportance | null;
  requestType?: string | null;
  isCustomerRequest?: boolean | null;
  summary?: string | null;
  injectionSuspected: boolean;
};

export type EmailAttachment = {
  fileName: string;
  contentType: string;
  sizeBytes: number;
  verdict: "allowed" | "blocked" | "dangerous";
  reason?: string | null;
};

export type EmailAnalysis = {
  id: string;
  agentRunId?: string | null;
  workflowId?: string | null;
  importance: EmailImportance;
  requestType: string;
  isCustomerRequest: boolean;
  summary: string;
  resultJson: string;
  injectionSuspected: boolean;
  createdAt: string;
};

export type EmailDetail = {
  id: string;
  connectionId: string;
  connectionLabel: string;
  connectionAddress: string;
  connectionAnalysisEnabled: boolean;
  isRead: boolean;
  fromAddress?: string | null;
  fromName?: string | null;
  toAddresses?: string | null;
  ccAddresses?: string | null;
  subject?: string | null;
  receivedAt: string;
  status: EmailListItem["status"];
  bodyText?: string | null;
  bodyTruncated: boolean;
  bodyPurged: boolean;
  hadHtml: boolean;
  attachments: EmailAttachment[];
  threadKey?: string | null;
  analysis?: EmailAnalysis | null;
  thread: EmailListItem[];
};

export type EmailIntelligenceResult = {
  importance?: string;
  requestType?: string;
  isCustomerRequest?: boolean;
  summary?: string;
  requirements?: string[];
  openQuestions?: string[];
  deadlines?: { description?: string | null; date?: string | null }[];
  recommendedActions?: string[];
  projectHint?: string | null;
};

// ---------------------------------------------------------------------------
// Messenger (Telegram, WhatsApp later)
// ---------------------------------------------------------------------------

export type NotificationPreferences = {
  customerRequests: boolean;
  importantEmails: boolean;
  approvals: boolean;
  failures: boolean;
  dailyDigest: boolean;
  tenders?: boolean;
  projects?: boolean;
};

export type MessengerLink = {
  id: string;
  channel: "telegram" | "whatsapp";
  externalName?: string | null;
  preferences: NotificationPreferences;
  quietFrom?: string | null;
  quietTo?: string | null;
  linkedAt: string;
};

export type NotificationItem = {
  kind: string;
  title: string;
  status: "queued" | "sent" | "failed" | "suppressed";
  error?: string | null;
  createdAt: string;
  sentAt?: string | null;
};

export type MessengerStatus = {
  telegramConfigured: boolean;
  telegramBotUsername?: string | null;
  telegramMode: "webhook" | "polling";
  whatsAppConfigured: boolean;
  whatsAppNumber?: string | null;
  links: MessengerLink[];
  recent: NotificationItem[];
};

export type PairingCode = { code: string; deepLink: string; expiresAt: string };

// ---------------------------------------------------------------------------
// GentleSuite CRM references
// ---------------------------------------------------------------------------

export type CrmLinkStatus = "matched" | "proposed" | "ambiguous" | "unknown" | "confirmed";

export type CrmCandidate = { id: string; companyName: string; customerNumber?: string | null; status: string; matchedBy: string };

export type CrmLink = {
  status: CrmLinkStatus;
  matchedBy: string;
  confidence: number;
  customerId?: string | null;
  customerName?: string | null;
  contactName?: string | null;
  customerUrl?: string | null;
  candidates: CrmCandidate[];
  reason?: string | null;
  decidedBy?: string | null;
  createdAt: string;
};

export type CrmCustomerMatch = {
  id: string;
  companyName: string;
  customerNumber?: string | null;
  status: string;
  website?: string | null;
  matchedBy: string;
};

export type CrmStatus = { configured: boolean; reachable: boolean; frontendUrl?: string | null };

// ---------------------------------------------------------------------------
// Notes, estimates and approvals
// ---------------------------------------------------------------------------

export type EstimateRole = "pm" | "design" | "dev" | "qa" | "marketing";

export type EstimateRisk = { description?: string | null; impactHours?: number | null };

export type EstimateContent = {
  currentState: string;
  planning: string;
  plannedMeasures: string[];
  scope: string;
  assumptions: string[];
  dependencies: string[];
  exclusions: string[];
  risks: EstimateRisk[];
};

export type EstimateItem = {
  id: string;
  sortOrder: number;
  title: string;
  description?: string | null;
  role: EstimateRole;
  hours: number;
  rateEur: number;
  /** Flat package price; null only for legacy hourly items. */
  priceEur?: number | null;
  amountEur: number;
  rationale?: string | null;
};

export type EstimateTotals = {
  baseHours: number;
  bufferPercent: number;
  bufferHours: number;
  totalHours: number;
  baseNetEur: number;
  totalNetEur: number;
  isFlat: boolean;
};

export type EstimateStatus = "pending_approval" | "approved" | "rejected" | "superseded";

export type Estimate = {
  id: string;
  title: string;
  status: EstimateStatus;
  emailMessageId?: string | null;
  noteId?: string | null;
  approvalId?: string | null;
  workflowId?: string | null;
  customerId?: string | null;
  customerName?: string | null;
  content: EstimateContent;
  items: EstimateItem[];
  totals: EstimateTotals;
  offerDraftJson?: string | null;
  createdAt: string;
  updatedAt: string;
  updatedBy?: string | null;
};

export type ProjectNote = {
  id: string;
  emailMessageId?: string | null;
  customerId?: string | null;
  customerName?: string | null;
  title: string;
  contentJson: string;
  createdAt: string;
};

export type ProjectNoteContent = {
  projectDescription?: string;
  businessRequirements?: string[];
  technicalRequirements?: string[];
  decisions?: string[];
  tasks?: { title?: string; description?: string }[];
  openQuestions?: string[];
  risks?: string[];
  sources?: string[];
};

export type ApprovalStatus = "pending" | "approved" | "executed" | "rejected" | "expired" | "superseded";

export type ApprovalListItem = {
  id: string;
  kind: string;
  status: ApprovalStatus;
  version: number;
  title: string;
  summary?: string | null;
  agentId?: string | null;
  customerName?: string | null;
  nextAction?: string | null;
  estimateId?: string | null;
  emailMessageId?: string | null;
  totalHours?: number | null;
  totalNetEur?: number | null;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  decidedBy?: string | null;
  decidedAt?: string | null;
};

export type ApprovalDetail = {
  approval: ApprovalListItem;
  contentHash: string;
  decisionNote?: string | null;
  executedAt?: string | null;
  estimate?: Estimate | null;
  note?: ProjectNote | null;
  emailSubject?: string | null;
  emailFrom?: string | null;
  counterOffers: CounterOffer[];
  reply?: ReplyDraft | null;
  review?: DraftReview | null;
};

export type DraftReview = {
  id: string;
  draftVersion: number;
  verdict: "ok" | "check";
  score?: number | null;
  findings: { type?: string | null; text?: string | null }[];
  createdAt: string;
};

export type BriefingItem = { key: string; category: string; title: string; detail: string; link: string; weight: number };

export type Briefing = {
  id: string;
  day: string;
  headline: string;
  summary?: string | null;
  priorities: { title: string; why: string; link?: string | null; category?: string | null }[];
  facts: {
    day: string;
    newRequests: number;
    repliesSent: number;
    openApprovals: number;
    activeTickets: number;
    sitesDown: number;
    unansweredRequests: number;
    spentEur: number;
    budgetEur: number;
    items: BriefingItem[];
  };
  createdAt: string;
};

export type ReplyPurpose = "acknowledge" | "offer" | "followup" | "report" | "manual";

export type ReplyStatus = "pending_approval" | "sent" | "rejected" | "superseded" | "failed";

export type ReplyDraft = {
  id: string;
  emailMessageId?: string | null;
  approvalId?: string | null;
  estimateId?: string | null;
  purpose: ReplyPurpose;
  fromAddress: string;
  toAddress: string;
  toName?: string | null;
  subject: string;
  bodyText: string;
  status: ReplyStatus;
  sentAt?: string | null;
  savedToSent: boolean;
  lastError?: string | null;
  createdAt: string;
  updatedAt: string;
  updatedBy?: string | null;
};

export type SignatureMode = "text" | "brand";

/** Structured brand signature; the server turns it into plain text and HTML (never stored as HTML). */
export type SignatureProfile = {
  greeting: string;
  company: string;
  tagline: string;
  contactEmail: string;
  website: string;
  phone: string;
  legal: string;
  showAgent: boolean;
  html: boolean;
  animatedLogo: boolean;
};

export type ReplySettings = {
  signature: string;
  fromName: string;
  signatureMode: SignatureMode;
  brand: SignatureProfile;
  logoBaseUrl?: string;
};

export type ReplySettingsInput = {
  signature?: string;
  fromName?: string;
  signatureMode?: SignatureMode;
  brand?: Partial<SignatureProfile>;
};

export type SignaturePreview = { agentId: string; mailbox: string; text: string; html: string; logoUrl: string };

export type EmployeeSignatureInput = {
  name: string;
  role: string;
  email: string;
  phone: string;
  mobile: string;
  includeGreeting: boolean;
  animatedLogo: boolean;
};

/** A team member's signature; html/text are rendered by the server with the central brand. */
export type EmployeeSignature = EmployeeSignatureInput & {
  id: string;
  html: string;
  text: string;
  updatedAt: string;
  updatedBy?: string | null;
};

export type EmployeeSignatureList = { items: EmployeeSignature[]; brand: SignatureProfile; brandActive: boolean };

// ---- Website check on gentlegroup.de ----------------------------------------------------

export type WebsiteLeadStatus = "new" | "contacted" | "done";

export type WebsiteLead = {
  id: string;
  host: string;
  score: number;
  name: string;
  email: string;
  company?: string | null;
  phone?: string | null;
  wantsCall: boolean;
  status: WebsiteLeadStatus;
  notes?: string | null;
  leadAt: string;
  result?: {
    areas: { key: string; title: string; score?: number | null; findings: number; coverage?: number | null }[];
    findings: { area: string; severity: "critical" | "warning" | "info"; title: string; why: string; count: number; effort?: string | null }[];
    accessibilityIssues: string[];
    /** Measured share in percent; missing in checks from before the new scoring. */
    coverage?: number | null;
    unchecked?: { area: string; title: string; reason?: string | null }[];
  } | null;
};

export type WebsiteLeads = { configured: boolean; checksLast30Days: number; items: WebsiteLead[] };

// ---- Lead-Finder (Arda) ----------------------------------------------------------------

export type LeadCategoryOption = { key: string; label: string; group: string };

export type LeadSearchStatus = "queued" | "running" | "done" | "failed";

export type LeadSearch = {
  id: string;
  location: string;
  radiusKm: number;
  categories: string[];
  status: LeadSearchStatus;
  tilesDone: number;
  tilesTotal: number;
  placesFound: number;
  newLeads: number;
  lastError?: string | null;
  createdAt: string;
  finishedAt?: string | null;
};

export type PlacesUsage = { sku: "search-ids" | "search-pro" | "details-pro" | "details-enterprise"; calls: number; cap: number };

export type LeadFinderOverview = {
  configured: boolean;
  usage: PlacesUsage[];
  categories: LeadCategoryOption[];
  searches: LeadSearch[];
  counts: Record<string, number>;
};

export type ProspectStatus =
  | "new"
  | "qualified"
  | "contacted"
  | "interested"
  | "not_interested"
  | "do_not_contact"
  | "outside"
  | "closed";

export type Prospect = {
  id: string;
  searchId: string;
  category: string;
  categoryLabel: string;
  status: ProspectStatus;
  enrichStatus: "pending" | "done" | "no_website" | "failed" | "budget";
  websiteUrl?: string | null;
  impressumUrl?: string | null;
  companyName?: string | null;
  contactName?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  site?: { https: boolean; mobileViewport: boolean; copyrightYear?: number | null; cms?: string | null; responseMs: number; hasCookieConsent: boolean } | null;
  notes?: string | null;
  lastError?: string | null;
  createdAt: string;
  live?: { name?: string | null; address?: string | null; mapsUrl?: string | null; businessStatus?: string | null } | null;
};

export type ProspectList = { items: Prospect[]; total: number; page: number; pageSize: number; liveDetails: boolean };

export type ProspectFilter = { searchId?: string; status?: string; category?: string; withEmail?: boolean; page?: number };

// ---- Outreach (Cem) --------------------------------------------------------------------

export type OutreachKind = "trial" | "funnel" | "service";

export type OutreachProduct = {
  id: string;
  name: string;
  pitch: string;
  kind: OutreachKind;
  url?: string | null;
  trialDays?: number | null;
  categories: string[];
  forNoWebsite: boolean;
  isActive: boolean;
};

export type CallScript = {
  opening?: string | null;
  reason?: string | null;
  questions?: string[] | null;
  pitch?: string | null;
  objections?: { objection?: string | null; answer?: string | null }[] | null;
  close?: string | null;
};

export type OutreachDraft = {
  id: string;
  prospectId: string;
  productName: string;
  status: "pending" | "done" | "failed";
  lastError?: string | null;
  script?: CallScript | null;
  letterSubject?: string | null;
  letterText?: string | null;
  recipient?: string | null;
  createdAt: string;
};

export type OutreachState = { items: OutreachDraft[]; suggestedProductId?: string | null; products: OutreachProduct[] };

export type SupportCategory = "outage" | "bug" | "change" | "question" | "other";
export type SupportSeverity = "critical" | "high" | "normal" | "low";
export type SupportStatus = "open" | "in_progress" | "done";

export type SupportTicket = {
  id: string;
  emailMessageId: string;
  projectId?: string | null;
  projectName?: string | null;
  projectSlug?: string | null;
  category: SupportCategory;
  severity: SupportSeverity;
  title: string;
  summary: string;
  nextStep?: string | null;
  affectedUrl?: string | null;
  siteDown: boolean;
  status: SupportStatus;
  fromAddress?: string | null;
  fromName?: string | null;
  emailSubject?: string | null;
  closedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  updatedBy?: string | null;
};

export type LeadFacts = {
  finalUrl: string;
  https: boolean;
  statusCode: number;
  responseMs: number;
  htmlKb: number;
  title?: string | null;
  metaDescriptionLength: number;
  mobileViewport: boolean;
  h1Count: number;
  cms?: string | null;
  hasImpressum: boolean;
  hasDatenschutz: boolean;
  hasCookieConsent: boolean;
  copyrightYear?: number | null;
  imageCount: number;
  imagesWithoutAlt: number;
  scriptCount: number;
  structuredData: boolean;
  openGraph: boolean;
  language?: string | null;
  certDaysLeft?: number | null;
};

export type LeadInsights = {
  summary?: string | null;
  strengths?: string[] | null;
  weaknesses?: string[] | null;
  salesArguments?: string[] | null;
  quickWins?: string[] | null;
  estimateHints?: string[] | null;
};

export type LeadCheck = {
  id: string;
  emailMessageId: string;
  status: "done" | "skipped" | "unreachable";
  reason?: string | null;
  url?: string | null;
  finalUrl?: string | null;
  facts?: LeadFacts | null;
  insights?: LeadInsights | null;
  createdAt: string;
};

export type ReportProject = {
  projectId: string;
  name: string;
  slug: string;
  website?: string | null;
  contactName?: string | null;
  contactEmail?: string | null;
  isMaintenance: boolean;
  canReport: boolean;
  lastMonth?: string | null;
  lastStatus?: ReplyStatus | null;
  lastApprovalId?: string | null;
};

export type VoiceNote = {
  id: string;
  source: "voice" | "text";
  durationSeconds?: number | null;
  transcript?: string | null;
  projectId?: string | null;
  projectName?: string | null;
  projectSlug?: string | null;
  kind?: "meeting" | "task" | "idea" | "lead" | "other" | null;
  title?: string | null;
  content?: {
    summary?: string | null;
    tasks?: { title?: string | null; due?: string | null }[] | null;
    decisions?: string[] | null;
    openQuestions?: string[] | null;
  } | null;
  status: "processing" | "done" | "failed";
  error?: string | null;
  isDone: boolean;
  from?: string | null;
  createdAt: string;
};

export type MonitorStatus = "up" | "degraded" | "down" | "unknown";

export type MonitorTarget = {
  projectId: string;
  projectName: string;
  projectSlug: string;
  projectKind: string;
  url: string;
  isEnabled: boolean;
  status: MonitorStatus;
  lastCheckAt?: string | null;
  lastHttpStatus?: number | null;
  lastResponseMs?: number | null;
  lastError?: string | null;
  certExpiresAt?: string | null;
  certDaysLeft?: number | null;
  downSince?: string | null;
  recent: MonitorStatus[];
};

export type MonitorOverview = {
  summary: { total: number; up: number; degraded: number; down: number; unknown: number; certExpiringSoon: number; lastRunAt?: string | null };
  targets: MonitorTarget[];
};

export type CounterOffer = {
  id: string;
  estimateId: string;
  agentTotalEur: number;
  targetTotalEur?: number | null;
  note?: string | null;
  resultEstimateId?: string | null;
  createdBy: string;
  createdAt: string;
};

export type PriceCatalogEntry = { title: string; description?: string | null; priceEur: number };

export type EmailWork = { note?: ProjectNote | null; estimate?: Estimate | null };

export type EstimateSettings = {
  rates: Record<EstimateRole, number>;
  bufferPercent: number;
  catalog: PriceCatalogEntry[];
  pricingMode?: "flat" | "hourly";
};

export type EstimateItemInput = {
  title: string;
  description?: string | null;
  role?: EstimateRole;
  hours?: number;
  rateEur?: number;
  priceEur?: number;
  rationale?: string | null;
};

export type EstimateUpdateInput = {
  expectedApprovalVersion: number;
  title: string;
  bufferPercent: number;
  content: EstimateContent;
  items: EstimateItemInput[];
};

export type UserStory = { role?: string; goal?: string; benefit?: string; acceptanceCriteria?: string[] };

/** Defne's requirements: the classic note fields plus user stories and scope. */
export type RequirementsContent = ProjectNoteContent & {
  userStories?: UserStory[];
  inScope?: string[];
  outOfScope?: string[];
  pages?: string[];
  integrations?: string[];
};

export type VorgangStage = "requirements" | "estimate" | "offer" | "offer_sent" | "build" | "live" | "invoiced";

export type Vorgang = {
  id: string;
  title?: string | null;
  createdAt: string;
  customerName?: string | null;
  stage: VorgangStage;
  estimateStatus?: string | null;
  estimateTotal?: number | null;
  offerStatus?: string | null;
  briefsDone: number;
  briefsPending: number;
  goLivePassed?: boolean | null;
  emailMessageId?: string | null;
  source?: "email" | "manual";
};

export type BriefKind = "frontend" | "backend" | "deployment";

export type FrontendPlan = {
  summary?: string;
  stack?: string[] | string;
  pages?: { route?: string; title?: string; purpose?: string; sections?: string[] }[];
  components?: string[];
  contentNeeded?: string[];
  designNotes?: string[];
  accessibility?: string[];
  acceptanceChecks?: string[];
  openQuestions?: string[];
  claudeCodePrompt?: string;
};

export type BackendPlan = {
  summary?: string;
  needed?: boolean;
  stack?: string[] | string;
  dataModel?: { entity?: string; fields?: string[] }[];
  endpoints?: { method?: string; path?: string; purpose?: string; auth?: string }[];
  integrations?: string[];
  security?: string[];
  privacy?: string[];
  acceptanceChecks?: string[];
  openQuestions?: string[];
  claudeCodePrompt?: string;
};

export type DeploymentPlan = {
  summary?: string;
  targets?: { part?: string; platform?: string; steps?: string[] }[];
  envVars?: { name?: string; purpose?: string; secret?: boolean }[];
  domain?: string[] | string;
  goLiveChecklist?: string[];
  monitoring?: string[];
  openQuestions?: string[];
};

export type BuildBrief = {
  id: string;
  kind: BriefKind;
  status: "pending" | "done" | "failed";
  agentRunId?: string | null;
  content?: FrontendPlan & BackendPlan & DeploymentPlan;
  lastError?: string | null;
  createdAt: string;
  createdBy?: string | null;
};

export type GoLiveItem = { key: string; label: string; result: "ok" | "warning" | "error"; detail?: string | null };

export type GoLiveCheck = {
  id: string;
  workflowId?: string | null;
  url: string;
  passed: boolean;
  items: GoLiveItem[];
  createdAt: string;
  createdBy?: string | null;
};

export type VorgangDetail = {
  vorgang: Vorgang;
  requirements?: RequirementsContent | null;
  estimate?: {
    id: string;
    status: string;
    approvalId?: string | null;
    totals: EstimateTotals;
    items: { title: string; amountEur: number }[];
  } | null;
  briefs: BuildBrief[];
  goLiveChecks: GoLiveCheck[];
  suite: SuiteState;
  site: SiteState;
};

export type SiteIntake = {
  businessName?: string | null;
  niche?: string | null;
  city?: string | null;
  contactName?: string | null;
  instagram?: string | null;
  website?: string | null;
  email?: string | null;
  phone?: string | null;
  notes?: string | null;
};

export type SiteState = {
  status: "none" | "building" | "ready" | "failed";
  intake?: SiteIntake | null;
  brandCheck?: import("@/lib/site").BrandCheck | null;
  content?: import("@/lib/site").SiteContent | null;
  lastError?: string | null;
  previewToken?: string | null;
  isPublished: boolean;
  publishedAt?: string | null;
  updatedAt?: string | null;
};

export type SuiteKind = "quote" | "contract";

export type SuiteAction = "quote" | "send" | "order" | "contract";

export type SuiteDocument = {
  kind: SuiteKind;
  state: "creating" | "created" | "failed";
  suiteId?: string | null;
  number?: string | null;
  suiteStatus?: string | null;
  amountNet?: number | null;
  sentAt?: string | null;
  sentTo?: string | null;
  signatureStatus?: string | null;
  paymentOption?: string | null;
  hasPaymentPlan?: boolean;
  transferredAt?: string | null;
  lastError?: string | null;
  createdAt: string;
  createdBy?: string | null;
  url?: string | null;
};

export type SuiteState = {
  configured: boolean;
  customerId?: string | null;
  customerName?: string | null;
  requesterEmail?: string | null;
  documents: SuiteDocument[];
};

export type TenderStatus = "new" | "scoring" | "scored" | "failed" | "bid" | "submitted" | "won" | "lost" | "skipped";

export type Tender = {
  id: string;
  source: "ted" | "mail" | "manual";
  title: string;
  buyer?: string | null;
  region?: string | null;
  url?: string | null;
  publishedAt?: string | null;
  deadlineAt?: string | null;
  valueEur?: number | null;
  cpv?: string | null;
  status: TenderStatus;
  fit?: number | null;
  recommendation?: "bid" | "skip" | null;
  lastError?: string | null;
  outcomeReason?: string | null;
  workflowId?: string | null;
  emailMessageId?: string | null;
  createdAt: string;
  updatedAt: string;
  updatedBy?: string | null;
};

export type TenderSourceStats = { source: string; found: number; recommended: number; submitted: number; won: number; lost: number };

export type TenderAnalysis = {
  fit?: number;
  recommendation?: "bid" | "skip";
  summary?: string;
  reasons?: string[];
  risks?: string[];
  requirements?: string[];
  questions?: string[];
  draft?: { subject?: string; coverLetter?: string; approach?: string[] };
  pitch?: string;
};

export type TenderProposalContent = {
  coverLetter?: string;
  solution?: string;
  workPackages?: { title?: string; description?: string; role?: string; hours?: number }[];
  timeline?: { phase?: string; weeks?: number }[];
  evidence?: { item?: string; status?: "available" | "missing" | "check"; note?: string; documentId?: string | null }[];
  references?: { id?: string; why?: string; text?: string }[];
  declarations?: { title?: string; text?: string }[];
  bidderQuestions?: string[];
  assumptions?: string[];
  priceSheet?: {
    rows: { title: string; role: string; roleLabel: string; hours: number; rateEur: number; totalEur: number }[];
    hours: number;
    netEur: number;
    vatEur: number;
    grossEur: number;
  };
};

export type TenderProposal = {
  status?: "working" | "ready" | "failed" | null;
  error?: string | null;
  at?: string | null;
  content?: TenderProposalContent | null;
};

export type SeoSeverity = "critical" | "warning" | "info";

export type SeoSiteSummary = {
  projectId: string;
  projectName: string;
  projectStatus: string;
  url?: string | null;
  configured: boolean;
  enabled: boolean;
  lastAudit?: { id: string; status: string; at: string; score?: number | null; newIssues?: number | null } | null;
};

export type SeoOverview = {
  google: { configured: boolean; accountEmail?: string | null };
  pageSpeedKey: boolean;
  github: boolean;
  githubOwner?: string | null;
  sites: SeoSiteSummary[];
};

export type SeoIssue = {
  id: string;
  code: string;
  title: string;
  why?: string | null;
  area?: string | null;
  severity: SeoSeverity;
  url?: string | null;
  detail?: string | null;
  isNew: boolean;
};

export type SeoPageSpeed = {
  strategy: string;
  score?: number | null;
  lcpMs?: number | null;
  cls?: number | null;
  inpMs?: number | null;
  fieldLcpMs?: number | null;
  tbtMs?: number | null;
  fcpMs?: number | null;
  opportunities: string[];
};

export type SeoSearchRow = { key: string; clicks: number; impressions: number; ctr: number; position: number };
export type SeoSearchTotals = { clicks: number; impressions: number; ctr: number; position: number };

export type SeoSearch = {
  search: {
    property: string;
    from: string;
    to: string;
    current: SeoSearchTotals;
    previous: SeoSearchTotals;
    queries: SeoSearchRow[];
    pages: SeoSearchRow[];
    sitemaps: { path: string; lastSubmitted?: string | null; lastDownloaded?: string | null; isPending: boolean; errors: number; warnings: number }[];
  };
  opportunities: SeoSearchRow[];
  lowCtr: SeoSearchRow[];
};

export type SeoAnalytics = {
  propertyId: string;
  sessions: number;
  previousSessions: number;
  users: number;
  previousUsers: number;
  events: { name: string; count: number; previous: number }[];
  channels: { channel: string; sessions: number }[];
};

export type SeoPriority = {
  title: string;
  why: string;
  impact: "high" | "medium" | "low";
  effort: "small" | "medium" | "large";
  area?: string;
  issueCodes?: string[];
  urls?: string[];
  fixBrief?: string | null;
};

export type SeoAgentOutput = {
  summary: string;
  priorities: SeoPriority[];
  keywordIdeas?: { query: string; action: string }[];
  conversionNotes?: string[];
};

export type SeoAudit = {
  id: string;
  status: string;
  createdAt: string;
  completedAt?: string | null;
  triggeredBy?: string | null;
  siteUrl: string;
  pagesChecked?: number | null;
  score?: number | null;
  newIssues?: number | null;
  fixedIssues?: number | null;
  fixed?: { code: string; url?: string | null; detail?: string | null }[] | null;
  performance?: { mobile?: SeoPageSpeed; desktop?: SeoPageSpeed } | null;
  search?: SeoSearch | null;
  analytics?: SeoAnalytics | null;
  agent?: SeoAgentOutput | null;
  notes: string[];
  issues: SeoIssue[];
};

export type SeoSiteSettings = {
  projectId: string;
  projectName: string;
  projectStatus: string;
  primaryUrl?: string | null;
  configured: boolean;
  enabled: boolean;
  siteUrl?: string | null;
  gscProperty?: string | null;
  ga4PropertyId?: string | null;
  repo?: string | null;
  maxPages: number;
};

export type SeoDetail = {
  site: SeoSiteSettings;
  googleAccount?: string | null;
  running: boolean;
  lastError?: string | null;
  audit?: SeoAudit | null;
  fixes: { position: number; title: string; repo: string; issueNumber: number; issueUrl: string; createdAt: string; createdBy?: string | null }[];
  history: { at: string; score: number }[];
};

export type SeoKeywordPoint = { position?: number | null; clicks: number; impressions: number; topPage?: string | null; periodTo: string; at: string };

export type SeoKeywords = {
  searchConsole: boolean;
  gscProperty?: string | null;
  max: number;
  keywords: { id: string; query: string; createdAt: string; history: SeoKeywordPoint[] }[];
  suggestions: { query: string; position: number; impressions: number }[];
};

export type SeoAiRun = {
  id: string;
  status: string;
  createdAt: string;
  completedAt?: string | null;
  checks?: number | null;
  mentioned?: number | null;
  error?: string | null;
  triggeredBy?: string | null;
};

export type SeoAiVisibility = {
  engines: string[];
  brandTerms?: string | null;
  terms: string[];
  maxPrompts: number;
  prompts: { id: string; prompt: string }[];
  running: boolean;
  lastError?: string | null;
  latest?: {
    run: SeoAiRun;
    results: { prompt: string; engine: string; mentioned: boolean; cited: boolean; excerpt?: string | null; error?: string | null; sources: string[] }[];
  } | null;
  history: SeoAiRun[];
};

export type SeoGbpSnapshot = {
  title?: string | null;
  metrics: { name: string; label: string; current: number; previous: number }[];
  rating?: number | null;
  reviewCount: number;
  unanswered: number;
  newReviews: number;
  nap?: { phone?: string | null; address?: string | null; phoneChecked: boolean; phoneOk: boolean; addressChecked: boolean; addressOk: boolean } | null;
};

export type SeoGbp = {
  configured: boolean;
  redirectUri: string;
  connected: boolean;
  connectedAt?: string | null;
  location?: string | null;
  account?: string | null;
  title?: string | null;
  snapshot?: SeoGbpSnapshot | null;
  snapshotAt?: string | null;
};

export type SeoGbpLocation = { account: string; location: string; title: string; address?: string | null; website?: string | null; phone?: string | null };

export type SeoGbpReviews = {
  average?: number | null;
  total: number;
  reviews: { name: string; reviewer: string; stars: number; comment?: string | null; createdAt?: string | null; reply?: string | null }[];
};

export type SeoGbpPost = { name: string; summary: string; createdAt?: string | null; state?: string | null; url?: string | null };

export type SeoContentDraft = {
  id: string;
  status: "queued" | "running" | "draft" | "failed" | "ordered";
  kind: string;
  kindLabel?: string | null;
  topic: string;
  keyword?: string | null;
  language: string;
  pageUrl?: string | null;
  instructions?: string | null;
  output?: { factsNeeded?: string[]; schemaTypes?: string[]; title?: string; metaDescription?: string } | null;
  markdown?: string | null;
  openFacts: boolean;
  error?: string | null;
  issueNumber?: number | null;
  issueUrl?: string | null;
  createdAt: string;
  createdBy?: string | null;
  updatedAt?: string | null;
};

export type SeoContent = {
  repo?: string | null;
  kinds: { value: string; label: string }[];
  running: boolean;
  drafts: SeoContentDraft[];
  ideas: { query: string; action: string }[];
};

export type SeoContentInput = {
  kind: string;
  topic: string;
  keyword?: string | null;
  language: string;
  pageUrl?: string | null;
  instructions?: string | null;
};

export type SeoSettingsInput = {
  enabled: boolean;
  siteUrl: string;
  gscProperty?: string | null;
  ga4PropertyId?: string | null;
  repo?: string | null;
  maxPages: number;
};

export type TenderRevenue = { year: number; amountEur: number };

export type TenderCompany = {
  name?: string | null;
  legalForm?: string | null;
  street?: string | null;
  postalCode?: string | null;
  city?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  register?: string | null;
  vatId?: string | null;
  founded?: number | null;
  employees?: number | null;
  revenues?: TenderRevenue[] | null;
  insurance?: string | null;
  certifications?: string | null;
  contactPerson?: string | null;
  referenceSites?: string[] | null;
};

export type TenderReference = {
  id: string;
  status: "draft" | "approved" | "archived";
  title: string;
  client?: string | null;
  industry?: string | null;
  year?: number | null;
  summary: string;
  challenge?: string | null;
  solution?: string | null;
  result?: string | null;
  services?: string | null;
  technologies?: string | null;
  url?: string | null;
  contactName?: string | null;
  sourceType: "website" | "vercel" | "github" | "manual";
  sourceRef?: string | null;
  updatedAt: string;
};

export type TenderReferenceInput = Omit<TenderReference, "id" | "sourceType" | "sourceRef" | "updatedAt">;

export type TenderDocument = {
  id: string;
  kind: string;
  kindLabel: string;
  title: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  validUntil?: string | null;
  expired: boolean;
  expiresSoon: boolean;
  archived: boolean;
  uploadedAt: string;
  uploadedBy?: string | null;
};

export type ReferenceCandidate = {
  sourceType: "website" | "vercel" | "github";
  sourceRef: string;
  title: string;
  url?: string | null;
  description?: string | null;
  imported: boolean;
};

export type TenderDossier = {
  company: TenderCompany;
  references: TenderReference[];
  documents: TenderDocument[];
  documentKinds: { key: string; label: string }[];
};

export type TenderDetail = { tender: Tender; description?: string | null; analysis?: TenderAnalysis | null; proposal?: TenderProposal | null };

export type MilestoneStatus = "open" | "done" | "skipped";

export type Milestone = {
  id: string;
  kind: "kickoff" | "design" | "preview" | "acceptance" | "golive" | "custom";
  title: string;
  dueDate?: string | null;
  status: MilestoneStatus;
  overdue: boolean;
  doneAt?: string | null;
  doneBy?: string | null;
};

export type CustomerUpdate = {
  id: string;
  channel: "email" | "whatsapp";
  recipient: string;
  recipientName?: string | null;
  body?: string | null;
  status: "drafting" | "pending" | "sent" | "rejected" | "failed";
  replyDraftId?: string | null;
  error?: string | null;
  createdBy?: string | null;
  createdAt: string;
  sentAt?: string | null;
};

export type ProjectControlDetail = {
  vorgang: { id: string; title?: string | null; customerName?: string | null; stage: string };
  milestones: Milestone[];
  updates: CustomerUpdate[];
  dev?: { status: DevStatus; previewUrl?: string | null } | null;
  contact: { name?: string | null; email?: string | null; phone?: string | null };
  whatsApp: { ready: boolean; template: string };
};

export type ProjectOverview = {
  workflowId: string;
  title?: string | null;
  customerName?: string | null;
  total: number;
  done: number;
  overdue: number;
  nextTitle?: string | null;
  nextDue?: string | null;
  endDate?: string | null;
  devStatus?: DevStatus | null;
};

export type TenderSettings = {
  enabled: boolean;
  cpv: string[];
  regions: string[];
  keywords: string[];
  excludeKeywords: string[];
  minValueEur?: number | null;
  maxValueEur?: number | null;
  maxScoresPerRun: number;
  profile: string;
  mailboxConnectionId?: string | null;
  searchTerms?: string[];
  lookbackDays?: number;
  notify?: boolean;
  notifyMinFit?: number;
  /** Automatic sources Nora reads; null/undefined = all. */
  sources?: string[] | null;
};

export type TenderSearchHit = {
  number: string;
  title: string;
  buyer?: string | null;
  region?: string | null;
  url: string;
  publishedAt?: string | null;
  deadlineAt?: string | null;
  valueEur?: number | null;
  description?: string | null;
  imported: boolean;
};

export type DevStatus = "branding" | "brand_review" | "planning" | "planned" | "building" | "review" | "live" | "failed";

export type DevKind = "website" | "software";

export type DevProject = {
  workflowId: string;
  title?: string | null;
  customer?: string | null;
  status: DevStatus;
  repoFullName?: string | null;
  repoUrl?: string | null;
  issueNumber?: number | null;
  issueUrl?: string | null;
  branch?: string | null;
  prNumber?: number | null;
  prUrl?: string | null;
  checksStatus?: "pending" | "success" | "failure" | null;
  previewUrl?: string | null;
  vercelProjectId?: string | null;
  lastError?: string | null;
  kind?: DevKind | null;
  shareUrl?: string | null;
  brandingApprovedAt?: string | null;
  brandingApprovedBy?: string | null;
  mergedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type DevConfig = { github: boolean; owner?: string | null; vercel: boolean; claude?: boolean };

export type DevPlan = {
  repoName?: string;
  summary?: string;
  decisions?: string[];
  structure?: string[];
  apiContract?: { method?: string; path?: string; request?: string; response?: string }[];
  envVars?: { name?: string; purpose?: string; secret?: boolean }[];
  tasks?: { area?: string; title?: string; acceptance?: string[] }[];
  acceptanceChecks?: string[];
  openQuestions?: string[];
  issueTitle?: string;
  issueBody?: string;
};

export type DevDetail = {
  config: DevConfig;
  vorgang: { id: string; title?: string | null; customerName?: string | null };
  briefs: { kind: string; status: string; lastError?: string | null }[];
  project?: DevProject | null;
  plan?: DevPlan | null;
  site?: { status: string; lastError?: string | null; content?: import("@/lib/site").SiteContent | null; previewToken?: string | null } | null;
};

export type TenderManualInput = { title: string; url?: string | null; buyer?: string | null; deadline?: string | null; valueEur?: number | null; text: string };

// Google connections and onboarding setup (O0/O1) ----------------------------------------------------------------------

export type GoogleConnection = {
  id: string;
  mode: "agency" | "customer";
  projectId: string | null;
  email: string | null;
  status: "active" | "revoked" | "error" | "disconnected";
  lastError: string | null;
  lastCheckedAt: string | null;
  createdAt: string;
  createdBy: string | null;
  integrations: string[];
};

export type GoogleIntegrationInfo = { key: string; label: string; write: boolean; purpose: string; scopes: string[] };

export type GoogleStatus = {
  configured: boolean;
  redirectUri: string;
  serviceAccount: string | null;
  integrations: GoogleIntegrationInfo[];
  defaults: string[];
  agency: GoogleConnection[];
};

export type GoogleCallbackResult = {
  status: "connected" | "partial" | "denied" | "expired" | "wrong_user" | "no_refresh" | "failed";
  returnPath: string;
  connectionId?: string;
  missing?: string[];
};

export type SeoTrackingFindings = {
  ga4: string[];
  gtm: string[];
  universalAnalytics: string[];
  googleAds: string[];
  clarity: string[];
  metaPixel: string[];
  bingUet: string[];
  other: string[];
  consentTools: string[];
  consentModeDefault: boolean;
  phones: string[];
  emails: string[];
  whatsApp: boolean;
  forms: number;
  booking: string[];
  newsletter: string[];
  shop: string[];
  downloads: number;
  pages: string[];
};

export type SeoSetupCandidate = {
  kind: string;
  externalId: string;
  label: string;
  detail: string | null;
  connectionId: string;
  connectionEmail: string | null;
  reason: string;
};

export type SeoSetupIntegration = {
  key: string;
  label: string;
  state: "connected" | "found" | "no_access" | "not_connected" | "missing" | "error" | "reconnect" | "warning" | "unknown";
  detail: string;
  bound: { id?: string; externalId: string; label: string | null; detail?: string | null; via?: string | null } | null;
  candidates: SeoSetupCandidate[];
};

export type SeoSetupTask = { code: string; title: string; detail: string; link: string | null; linkLabel: string | null; owner: string };

export type SeoSetup = {
  projectId: string;
  projectName: string;
  siteUrl: string | null;
  configured: boolean;
  scannedAt: string | null;
  tracking: SeoTrackingFindings | null;
  fetchErrors: string[];
  connectionErrors: { connectionId: string; email: string | null; errors: Record<string, string> }[];
  connections: GoogleConnection[];
  integrations: SeoSetupIntegration[];
  tasks: SeoSetupTask[];
};

export type SeoSetupStep = {
  code: string;
  title: string;
  detail: string | null;
  kind: "auto" | "google" | "github" | "manual";
  status: "pending" | "done" | "skipped" | "waiting" | "failed";
  error: string | null;
  resultJson: string | null;
  updatedAt: string | null;
};

export type SeoSetupRun = {
  id: string;
  status: "planned" | "approved" | "running" | "waiting" | "done" | "failed" | "cancelled";
  planHash: string;
  approvedBy: string | null;
  approvedAt: string | null;
  lastError: string | null;
  createdAt: string;
  createdBy: string | null;
  completedAt: string | null;
  connection: { id: string; mode: "agency" | "customer"; email: string | null; status: string } | null;
  options: { ga4Account: string | null; gtmAccount: string | null } | null;
  missingIntegrations: string[];
  steps: SeoSetupStep[];
};

export type SeoSetupAccounts = {
  analytics: { id: string; name: string }[];
  tagManager: { id: string; name: string }[];
  errors: Record<string, string>;
};
