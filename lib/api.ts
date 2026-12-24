import { API_URL } from "@/lib/constants";
import type { DeviceSession, MemberAccess, MfaSetup, MfaStatus, SeoOverview, SeoDetail, SeoSettingsInput, SeoKeywords, SeoAiVisibility, SeoGbp, SeoGbpLocation, SeoGbpReviews,
  SeoGbpPost, GoogleStatus, GoogleCallbackResult, GoogleConnection, SeoSetup, SeoContent, SeoContentInput, TenderDossier, TenderCompany, ReferenceCandidate, TenderReference, TenderReferenceInput, TenderDocument,
  Agent,
  AgentDetail,
  AgentRun,
  AgentUpdateInput,
  AiJob,
  AiOverview,
  AiSettings,
  AiSettingsInput,
  ApprovalDetail,
  ApprovalListItem,
  Asset,
  AssetInput,
  ConnectionTestResult,
  CostReport,
  Credential,
  CredentialImportItem,
  CredentialImportResult,
  CredentialInput,
  CredentialList,
  CrmCustomerMatch,
  CrmLink,
  CrmStatus,
  EmailConnection,
  EmailConnectionEvent,
  EmailConnectionInput,
  EmailDetail,
  EmailListItem,
  EmailWork,
  Estimate,
  EstimateSettings,
  EstimateUpdateInput,
  PriceCatalogEntry,
  ManualReplyTemplate,
  ReplyDraft,
  ReplyPurpose,
  ReplySettings,
  ReplySettingsInput,
  EmployeeSignature,
  EmployeeSignatureInput,
  EmployeeSignatureList,
  LeadFinderOverview,
  WebsiteLead,
  WebsiteLeads,
  LeadSearch,
  OutreachProduct,
  OutreachState,
  Prospect,
  ProspectFilter,
  ProspectList,
  SignaturePreview,
  SignatureProfile,
  MonitorOverview,
  SupportStatus,
  SupportTicket,
  LeadCheck,
  ReportProject,
  VoiceNote,
  Briefing,
  Health,
  JobStatus,
  MessengerStatus,
  NotificationPreferences,
  PairingCode,
  LoginResponse,
  Overview,
  Project,
  ProjectDetail,
  ProjectInput,
  ProjectKind,
  SearchResults,
  SecretReveal,
  User,
  InvitationInfo,
  TeamInvite,
  TeamMember,
  BriefKind,
  GoLiveCheck,
  Vorgang,
  VorgangDetail,
  SuiteAction,
  SuiteState,
  SuiteDocument,
  SiteIntake,
  SiteState,
  Tender,
  TenderDetail,
  TenderManualInput,
  TenderSettings,
  TenderSourceStats,
  TenderStatus,
  TenderSearchHit,
  DevConfig,
  DevDetail,
  DevProject,
  ProjectControlDetail,
  ProjectOverview,
  Milestone, SeoSetupRun, SeoSetupAccounts
} from "@/lib/types";

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly errors?: Record<string, string>;

  constructor(status: number, message: string, code?: string, errors?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

type RequestOptions = {
  headers?: Record<string, string>;
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  token?: string | null;
  timeoutMs?: number;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  Object.assign(headers, options.headers);
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(options.timeoutMs ?? 15_000),
    });
  } catch {
    throw new ApiError(0, "Backend nicht erreichbar. Bitte später erneut versuchen.", "network_error");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const problem = data as
      | { message?: string; code?: string; errors?: Record<string, string> }
      | null;
    throw new ApiError(
      response.status,
      problem?.message ?? `Anfrage fehlgeschlagen (${response.status}).`,
      problem?.code,
      problem?.errors,
    );
  }

  return data as T;
}

export const api = {
  health: () => request<Health>("/api/health", { timeoutMs: 8_000 }),

  /** `device` is the visitor's browser and address: this call comes from the Next server, not from the browser. */
  login: (email: string, password: string, code: string | null, device: { ip: string | null; agent: string | null }) =>
    request<LoginResponse>("/api/auth/login", {
      method: "POST",
      body: { email, password, code },
      headers: {
        ...(device.ip ? { "X-Hub-Client-Ip": device.ip } : {}),
        ...(device.agent ? { "X-Hub-Client-Agent": device.agent } : {}),
      },
      timeoutMs: 20_000,
    }),

  me: (token: string) => request<User>("/api/auth/me", { token }),

  logout: (token: string) => request<void>("/api/auth/logout", { method: "POST", token }),

  mfaStatus: (token: string) => request<MfaStatus>("/api/auth/mfa", { token }),

  mfaSetup: (token: string, input: { password: string; code: string | null }) =>
    request<MfaSetup>("/api/auth/mfa/setup", { method: "POST", token, body: input }),

  mfaEnable: (token: string, code: string) =>
    request<{ recoveryCodes: string[] }>("/api/auth/mfa/enable", { method: "POST", token, body: { code } }),

  mfaRecoveryCodes: (token: string, input: { password: string; code: string }) =>
    request<{ recoveryCodes: string[] }>("/api/auth/mfa/recovery-codes", { method: "POST", token, body: input }),

  deviceSessions: (token: string) => request<{ items: DeviceSession[] }>("/api/auth/sessions", { token }),

  revokeSession: (token: string, id: string) =>
    request<void>(`/api/auth/sessions/${encodeURIComponent(id)}`, { method: "DELETE", token }),

  revokeOtherSessions: (token: string) => request<void>("/api/auth/sessions/revoke-others", { method: "POST", token }),

  resetMemberMfa: (token: string, id: string) =>
    request<TeamMember>(`/api/team/${encodeURIComponent(id)}/reset-mfa`, { method: "POST", token }),

  memberAccess: (token: string, id: string) => request<MemberAccess>(`/api/team/${encodeURIComponent(id)}/access`, { token }),

  saveMemberAccess: (token: string, id: string, input: { credentialIds: string[]; mailboxIds: string[] }) =>
    request<MemberAccess>(`/api/team/${encodeURIComponent(id)}/access`, { method: "PUT", token, body: input }),

  team: (token: string) => request<{ items: TeamMember[] }>("/api/team", { token }),

  inviteMember: (token: string, input: { email: string; displayName: string }) =>
    request<TeamInvite>("/api/team/invite", { method: "POST", token, body: input }),

  reinviteMember: (token: string, id: string) =>
    request<TeamInvite>(`/api/team/${encodeURIComponent(id)}/invite`, { method: "POST", token }),

  updateMember: (token: string, id: string, input: { displayName?: string; isActive?: boolean }) =>
    request<TeamMember>(`/api/team/${encodeURIComponent(id)}`, { method: "PUT", token, body: input }),

  /** Public: whoever holds the link may see whose invitation it is. */
  invitation: (inviteToken: string) =>
    request<InvitationInfo>(`/api/auth/invitation?token=${encodeURIComponent(inviteToken)}`),

  acceptInvitation: (inviteToken: string, password: string) =>
    request<{ email: string }>("/api/auth/accept-invitation", { method: "POST", body: { token: inviteToken, password } }),

  changePassword: (token: string, currentPassword: string, newPassword: string) =>
    request<{ ok: boolean; message: string }>("/api/auth/change-password", {
      method: "POST",
      token,
      body: { currentPassword, newPassword },
      timeoutMs: 20_000,
    }),

  overview: (token: string) => request<Overview>("/api/overview", { token }),

  projects: (token: string, kind?: ProjectKind) =>
    request<{ items: Project[] }>(
      `/api/projects${kind ? `?kind=${encodeURIComponent(kind)}` : ""}`,
      { token },
    ),

  project: (token: string, key: string) =>
    request<ProjectDetail>(`/api/projects/${encodeURIComponent(key)}`, { token }),

  search: (token: string, query: string) =>
    request<SearchResults>(`/api/search?q=${encodeURIComponent(query)}`, { token }),

  createProject: (token: string, input: ProjectInput) =>
    request<{ id: string; slug: string }>("/api/projects", { method: "POST", token, body: input }),

  updateProject: (token: string, key: string, input: ProjectInput) =>
    request<{ ok: boolean }>(`/api/projects/${encodeURIComponent(key)}`, {
      method: "PUT",
      token,
      body: input,
    }),

  deleteProject: (token: string, key: string) =>
    request<void>(`/api/projects/${encodeURIComponent(key)}`, { method: "DELETE", token }),

  setFavorite: (token: string, key: string, favorite: boolean) =>
    request<{ favorite: boolean }>(`/api/projects/${encodeURIComponent(key)}/favorite`, {
      method: "POST",
      token,
      body: { favorite },
    }),

  updateNotes: (token: string, key: string, notes: string) =>
    request<{ ok: boolean }>(`/api/projects/${encodeURIComponent(key)}/notes`, {
      method: "PUT",
      token,
      body: { notes },
    }),

  createAsset: (token: string, projectKey: string, input: AssetInput) =>
    request<Asset>(`/api/projects/${encodeURIComponent(projectKey)}/assets`, {
      method: "POST",
      token,
      body: input,
    }),

  updateAsset: (token: string, id: string, input: AssetInput) =>
    request<Asset>(`/api/assets/${encodeURIComponent(id)}`, { method: "PUT", token, body: input }),

  deleteAsset: (token: string, id: string) =>
    request<void>(`/api/assets/${encodeURIComponent(id)}`, { method: "DELETE", token }),

  revealAsset: (token: string, id: string) =>
    request<SecretReveal>(`/api/assets/${encodeURIComponent(id)}/reveal`, {
      method: "POST",
      token,
      body: {},
      timeoutMs: 20_000,
    }),

  // Password vault
  credentials: (token: string, category?: string, query?: string, tag?: string) => {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (query) params.set("q", query);
    if (tag) params.set("tag", tag);
    return request<CredentialList>(`/api/credentials${params.size > 0 ? `?${params.toString()}` : ""}`, { token });
  },

  createCredential: (token: string, input: CredentialInput) =>
    request<Credential>("/api/credentials", { method: "POST", token, body: input }),

  updateCredential: (token: string, id: string, input: CredentialInput) =>
    request<Credential>(`/api/credentials/${encodeURIComponent(id)}`, {
      method: "PUT",
      token,
      body: input,
    }),

  deleteCredential: (token: string, id: string) =>
    request<void>(`/api/credentials/${encodeURIComponent(id)}`, { method: "DELETE", token }),

  revealCredential: (token: string, id: string) =>
    request<SecretReveal>(`/api/credentials/${encodeURIComponent(id)}/reveal`, {
      method: "POST",
      token,
      body: {},
      timeoutMs: 20_000,
    }),

  importCredentials: (token: string, items: CredentialImportItem[]) =>
    request<CredentialImportResult>("/api/credentials/import", {
      method: "POST",
      token,
      body: { items },
      timeoutMs: 90_000,
    }),

  // AI Operations
  aiOverview: (token: string) => request<AiOverview>("/api/ai/overview", { token }),

  aiAgents: (token: string) => request<{ items: Agent[] }>("/api/ai/agents", { token }),

  aiAgent: (token: string, id: string) =>
    request<AgentDetail>(`/api/ai/agents/${encodeURIComponent(id)}`, { token }),

  updateAiAgent: (token: string, id: string, input: AgentUpdateInput) =>
    request<Agent>(`/api/ai/agents/${encodeURIComponent(id)}`, { method: "PUT", token, body: input }),

  addAiAgentPrompt: (token: string, id: string, systemPrompt: string, changeNote: string) =>
    request<{ version: number }>(`/api/ai/agents/${encodeURIComponent(id)}/prompts`, {
      method: "POST",
      token,
      body: { systemPrompt, changeNote },
    }),

  testRunAiAgent: (token: string, id: string) =>
    request<{ jobId: string }>(`/api/ai/agents/${encodeURIComponent(id)}/test-run`, {
      method: "POST",
      token,
      body: {},
    }),

  aiRuns: (token: string, filter: { agentId?: string; status?: string; take?: number } = {}) => {
    const params = new URLSearchParams();
    if (filter.agentId) params.set("agentId", filter.agentId);
    if (filter.status) params.set("status", filter.status);
    if (filter.take) params.set("take", String(filter.take));
    const query = params.toString();
    return request<{ items: AgentRun[] }>(`/api/ai/runs${query ? `?${query}` : ""}`, { token });
  },

  aiJobs: (token: string, status?: JobStatus, take = 50) => {
    const params = new URLSearchParams({ take: String(take) });
    if (status) params.set("status", status);
    return request<{ items: AiJob[] }>(`/api/ai/jobs?${params.toString()}`, { token });
  },

  retryAiJob: (token: string, id: string) =>
    request<{ ok: boolean }>(`/api/ai/jobs/${encodeURIComponent(id)}/retry`, {
      method: "POST",
      token,
      body: {},
    }),

  cancelAiJob: (token: string, id: string) =>
    request<{ ok: boolean }>(`/api/ai/jobs/${encodeURIComponent(id)}/cancel`, {
      method: "POST",
      token,
      body: {},
    }),

  aiCosts: (token: string, month?: string) =>
    request<CostReport>(`/api/ai/costs${month ? `?month=${encodeURIComponent(month)}` : ""}`, { token }),

  updateAiSettings: (token: string, input: AiSettingsInput) =>
    request<AiSettings>("/api/ai/settings", { method: "PUT", token, body: input }),

  // Mailboxes & E-Mail Intelligence
  emailConnections: (token: string) =>
    request<{ items: EmailConnection[]; encryptionConfigured: boolean; canManage?: boolean }>("/api/ai/connections/email", { token }),

  createEmailConnection: (token: string, input: EmailConnectionInput) =>
    request<EmailConnection>("/api/ai/connections/email", { method: "POST", token, body: input }),

  updateEmailConnection: (token: string, id: string, input: EmailConnectionInput) =>
    request<EmailConnection>(`/api/ai/connections/email/${encodeURIComponent(id)}`, { method: "PUT", token, body: input }),

  testEmailConnection: (token: string, id: string) =>
    request<ConnectionTestResult>(`/api/ai/connections/email/${encodeURIComponent(id)}/test`, {
      method: "POST",
      token,
      body: {},
      timeoutMs: 75_000,
    }),

  /** Tests form values before saving; without a typed password the stored one of `connectionId` is used. */
  testUnsavedEmailConnection: (token: string, connectionId: string | null, connection: EmailConnectionInput) =>
    request<ConnectionTestResult>("/api/ai/connections/email/test", {
      method: "POST",
      token,
      body: { connectionId, connection },
      timeoutMs: 75_000,
    }),

  setEmailConnectionState: (token: string, id: string, state: { isEnabled?: boolean; analysisEnabled?: boolean }) =>
    request<EmailConnection>(`/api/ai/connections/email/${encodeURIComponent(id)}/state`, { method: "PUT", token, body: state }),

  removeEmailConnection: (token: string, id: string) =>
    request<void>(`/api/ai/connections/email/${encodeURIComponent(id)}`, { method: "DELETE", token }),

  syncAllEmailConnections: (token: string) =>
    request<{ requestedAt: string; connectionIds: string[] }>("/api/ai/connections/email/sync-all", { method: "POST", token, body: {} }),

  syncEmailConnection: (token: string, id: string) =>
    request<{ jobId: string }>(`/api/ai/connections/email/${encodeURIComponent(id)}/sync`, { method: "POST", token, body: {} }),

  emailConnectionEvents: (token: string, id: string) =>
    request<{ items: EmailConnectionEvent[] }>(`/api/ai/connections/email/${encodeURIComponent(id)}/events?take=20`, { token }),

  emails: (token: string, filter: { connectionId?: string; customerOnly?: boolean; importance?: string; unread?: boolean; skip?: number; take?: number } = {}) => {
    const params = new URLSearchParams({ take: String(filter.take ?? 100) });
    if (filter.unread) params.set("unread", "true");
    if (filter.skip) params.set("skip", String(filter.skip));
    if (filter.connectionId) params.set("connectionId", filter.connectionId);
    if (filter.customerOnly) params.set("customerOnly", "true");
    if (filter.importance) params.set("importance", filter.importance);
    return request<{ items: EmailListItem[] }>(`/api/ai/emails?${params.toString()}`, { token });
  },

  email: (token: string, id: string) => request<EmailDetail>(`/api/ai/emails/${encodeURIComponent(id)}`, { token }),

  setEmailRead: (token: string, id: string, read: boolean) =>
    request<void>(`/api/ai/emails/${encodeURIComponent(id)}/read`, { method: "PUT", token, body: { read } }),

  markAllEmailsRead: (token: string, connectionId: string | null) =>
    request<{ marked: number }>("/api/ai/emails/read-all", { method: "POST", token, body: { connectionId } }),

  manualReplyTemplate: (token: string, id: string) =>
    request<ManualReplyTemplate>(`/api/ai/emails/${encodeURIComponent(id)}/reply/manual`, { token }),

  createManualReply: (token: string, id: string, input: { subject: string; body: string }) =>
    request<{ reply: ReplyDraft }>(`/api/ai/emails/${encodeURIComponent(id)}/reply/manual`, { method: "POST", token, body: input }),

  reanalyzeEmail: (token: string, id: string) =>
    request<{ jobId: string }>(`/api/ai/emails/${encodeURIComponent(id)}/reanalyze`, { method: "POST", token, body: {} }),

  // Messenger
  messenger: (token: string) => request<MessengerStatus>("/api/ai/messenger", { token }),

  pairTelegram: (token: string) =>
    request<PairingCode>("/api/ai/messenger/telegram/pair", { method: "POST", token, body: {} }),

  updateMessengerPreferences: (token: string, id: string, preferences: NotificationPreferences, quietFrom: string, quietTo: string) =>
    request<{ ok: boolean }>(`/api/ai/messenger/${encodeURIComponent(id)}`, {
      method: "PUT",
      token,
      body: { preferences, quietFrom, quietTo },
    }),

  revokeMessenger: (token: string, id: string) =>
    request<{ ok: boolean }>(`/api/ai/messenger/${encodeURIComponent(id)}`, { method: "DELETE", token }),

  sendTelegramTest: (token: string) =>
    request<{ ok: boolean }>("/api/ai/messenger/telegram/test", { method: "POST", token, body: {} }),

  // GentleSuite CRM
  crmStatus: (token: string) => request<CrmStatus>("/api/ai/crm/status", { token }),

  searchCrmCustomers: (token: string, query: string) =>
    request<{ items: CrmCustomerMatch[] }>(`/api/ai/crm/search?q=${encodeURIComponent(query)}`, { token }),

  emailCrmLink: (token: string, emailId: string) =>
    request<{ link?: CrmLink | null }>(`/api/ai/emails/${encodeURIComponent(emailId)}/crm-link`, { token }),

  setEmailCrmLink: (token: string, emailId: string, customerId: string | null) =>
    request<{ link: CrmLink }>(`/api/ai/emails/${encodeURIComponent(emailId)}/crm-link`, {
      method: "PUT",
      token,
      body: { customerId },
    }),

  // Approvals & estimates
  approvals: (token: string, status?: "open" | "done") =>
    request<{ items: ApprovalListItem[] }>(`/api/ai/approvals${status ? `?status=${status}` : ""}`, { token }),

  approval: (token: string, id: string) => request<ApprovalDetail>(`/api/ai/approvals/${encodeURIComponent(id)}`, { token }),

  decideApproval: (token: string, id: string, body: { approve: boolean; version: number; contentHash: string; note: string }) =>
    request<ApprovalDetail>(`/api/ai/approvals/${encodeURIComponent(id)}/decision`, { method: "POST", token, body }),

  updateEstimate: (token: string, id: string, input: EstimateUpdateInput) =>
    request<{ estimate: Estimate; approvalVersion: number }>(`/api/ai/estimates/${encodeURIComponent(id)}`, {
      method: "PUT",
      token,
      body: input,
    }),

  regenerateEstimate: (token: string, id: string) =>
    request<{ jobId: string }>(`/api/ai/estimates/${encodeURIComponent(id)}/regenerate`, { method: "POST", token, body: {} }),

  emailReplies: (token: string, emailId: string) =>
    request<{ items: ReplyDraft[] }>(`/api/ai/emails/${encodeURIComponent(emailId)}/replies`, { token }),

  startReply: (token: string, emailId: string, purpose: ReplyPurpose) =>
    request<{ jobId: string }>(`/api/ai/emails/${encodeURIComponent(emailId)}/reply`, { method: "POST", token, body: { purpose } }),

  updateReply: (token: string, id: string, input: { expectedApprovalVersion: number; subject: string; body: string }) =>
    request<{ reply: ReplyDraft; approvalVersion: number }>(`/api/ai/replies/${encodeURIComponent(id)}`, { method: "PUT", token, body: input }),

  briefing: (token: string) => request<{ briefing?: Briefing | null }>("/api/ai/briefing", { token }),

  briefingNow: (token: string) => request<{ jobId: string }>("/api/ai/briefing", { method: "POST", token, body: {} }),

  voiceNotes: (token: string) => request<{ items: VoiceNote[] }>("/api/ai/notes", { token }),

  setVoiceNoteDone: (token: string, id: string, isDone: boolean) =>
    request<void>(`/api/ai/notes/${encodeURIComponent(id)}`, { method: "PUT", token, body: { isDone } }),

  reports: (token: string) => request<{ items: ReportProject[]; defaultMonth: string }>("/api/ai/reports", { token }),

  startReport: (token: string, projectId: string, month?: string) =>
    request<{ jobId: string; month: string }>(`/api/ai/reports/${encodeURIComponent(projectId)}`, { method: "POST", token, body: { month } }),

  leadCheck: (token: string, emailId: string) =>
    request<{ check?: LeadCheck | null }>(`/api/ai/emails/${encodeURIComponent(emailId)}/lead-check`, { token }),

  runLeadCheck: (token: string, emailId: string) =>
    request<void>(`/api/ai/emails/${encodeURIComponent(emailId)}/lead-check`, { method: "POST", token, body: {} }),

  supportTickets: (token: string, status?: string) =>
    request<{ items: SupportTicket[]; active: number }>(`/api/ai/support${status ? `?status=${encodeURIComponent(status)}` : ""}`, { token }),

  supportForEmail: (token: string, emailId: string) =>
    request<{ ticket?: SupportTicket | null }>(`/api/ai/support/email/${encodeURIComponent(emailId)}`, { token }),

  setSupportStatus: (token: string, id: string, status: SupportStatus) =>
    request<SupportTicket>(`/api/ai/support/${encodeURIComponent(id)}`, { method: "PUT", token, body: { status } }),

  monitoring: (token: string) => request<MonitorOverview>("/api/ai/monitoring", { token }),

  monitoringCheck: (token: string) => request<{ jobId: string }>("/api/ai/monitoring/check", { method: "POST", token, body: {} }),

  monitoringToggle: (token: string, projectId: string, isEnabled: boolean) =>
    request<void>(`/api/ai/monitoring/${encodeURIComponent(projectId)}`, { method: "PUT", token, body: { isEnabled } }),

  replySettings: (token: string) => request<ReplySettings>("/api/ai/settings/reply", { token }),

  updateReplySettings: (token: string, input: ReplySettingsInput) =>
    request<ReplySettings>("/api/ai/settings/reply", { method: "PUT", token, body: input }),

  websiteLeads: (token: string) => request<WebsiteLeads>("/api/ai/website-checks", { token }),

  updateWebsiteLead: (token: string, id: string, input: { status: string; notes: string | null }) =>
    request<WebsiteLead>(`/api/ai/website-checks/${encodeURIComponent(id)}`, { method: "PUT", token, body: input }),

  deleteWebsiteLead: (token: string, id: string) =>
    request<void>(`/api/ai/website-checks/${encodeURIComponent(id)}`, { method: "DELETE", token }),

  leadFinder: (token: string) => request<LeadFinderOverview>("/api/leadfinder", { token }),

  startLeadSearch: (token: string, input: { location: string; radiusKm: number; categories: string[]; customCategory?: string | null }) =>
    request<LeadSearch>("/api/leadfinder/searches", { method: "POST", token, body: input }),

  prospects: (token: string, filter: ProspectFilter) => {
    const params = new URLSearchParams();
    if (filter.searchId) params.set("searchId", filter.searchId);
    if (filter.status) params.set("status", filter.status);
    if (filter.category) params.set("category", filter.category);
    if (filter.withEmail) params.set("withEmail", "true");
    if (filter.page && filter.page > 1) params.set("page", String(filter.page));
    const query = params.toString();
    return request<ProspectList>(`/api/leadfinder/prospects${query ? `?${query}` : ""}`, { token });
  },

  updateProspect: (token: string, id: string, input: { status?: string; notes?: string | null }) =>
    request<Prospect>(`/api/leadfinder/prospects/${encodeURIComponent(id)}`, { method: "PUT", token, body: input }),

  outreachProducts: (token: string) => request<{ items: OutreachProduct[] }>("/api/leadfinder/products", { token }),

  saveOutreachProducts: (token: string, products: (Omit<OutreachProduct, "id"> & { id?: string })[]) =>
    request<{ items: OutreachProduct[] }>("/api/leadfinder/products", { method: "PUT", token, body: { products } }),

  outreach: (token: string, prospectId: string) =>
    request<OutreachState>(`/api/leadfinder/prospects/${encodeURIComponent(prospectId)}/outreach`, { token }),

  startOutreach: (token: string, prospectId: string, productId?: string | null) =>
    request<{ id: string; productName: string; status: string }>(`/api/leadfinder/prospects/${encodeURIComponent(prospectId)}/outreach`, {
      method: "POST",
      token,
      body: { productId: productId ?? null },
    }),

  restartLeadEnrichment: (token: string) => request<{ reset: number }>("/api/leadfinder/enrich", { method: "POST", token }),

  employeeSignatures: (token: string) => request<EmployeeSignatureList>("/api/signatures", { token }),

  createEmployeeSignature: (token: string, input: EmployeeSignatureInput) =>
    request<EmployeeSignature>("/api/signatures", { method: "POST", token, body: input }),

  updateEmployeeSignature: (token: string, id: string, input: EmployeeSignatureInput) =>
    request<EmployeeSignature>(`/api/signatures/${encodeURIComponent(id)}`, { method: "PUT", token, body: input }),

  deleteEmployeeSignature: (token: string, id: string) =>
    request<void>(`/api/signatures/${encodeURIComponent(id)}`, { method: "DELETE", token }),

  previewEmployeeSignature: (token: string, input: EmployeeSignatureInput) =>
    request<EmployeeSignature>("/api/signatures/preview", { method: "POST", token, body: input }),

  signaturePreview: (token: string, input: { agentId: string; brand: Partial<SignatureProfile> }) =>
    request<SignaturePreview>("/api/ai/settings/reply/preview", { method: "POST", token, body: input }),

  counterOffer: (token: string, id: string, input: { targetTotalEur?: number | null; note?: string | null }) =>
    request<{ jobId: string }>(`/api/ai/estimates/${encodeURIComponent(id)}/counter-offer`, { method: "POST", token, body: input }),

  emailWork: (token: string, emailId: string) => request<EmailWork>(`/api/ai/emails/${encodeURIComponent(emailId)}/work`, { token }),

  startEstimateForEmail: (token: string, emailId: string) =>
    request<{ jobId: string }>(`/api/ai/emails/${encodeURIComponent(emailId)}/estimate`, { method: "POST", token, body: {} }),

  estimateSettings: (token: string) => request<EstimateSettings>("/api/ai/settings/estimate", { token }),

  updateEstimateSettings: (token: string, bufferPercent: number, catalog: PriceCatalogEntry[]) =>
    request<EstimateSettings>("/api/ai/settings/estimate", { method: "PUT", token, body: { bufferPercent, catalog } }),

  vorgaenge: (token: string) => request<{ items: Vorgang[] }>("/api/ai/vorgaenge", { token }),

  vorgang: (token: string, id: string) => request<VorgangDetail>(`/api/ai/vorgaenge/${encodeURIComponent(id)}`, { token }),

  requestBriefs: (token: string, id: string, kinds: BriefKind[]) =>
    request<{ briefIds: string[] }>(`/api/ai/vorgaenge/${encodeURIComponent(id)}/briefs`, { method: "POST", token, body: { kinds } }),

  goLiveChecks: (token: string) => request<{ items: GoLiveCheck[] }>("/api/ai/golive", { token }),

  goLiveCheck: (token: string, url: string, workflowId?: string | null) =>
    request<GoLiveCheck>("/api/ai/golive", { method: "POST", token, body: { url, workflowId: workflowId ?? null } }),

  suiteAction: (token: string, id: string, action: SuiteAction, recipientEmail?: string | null) =>
    request<{ document: SuiteDocument; suite: SuiteState }>(
      `/api/ai/vorgaenge/${encodeURIComponent(id)}/suite/${action}`,
      { method: "POST", token, body: { confirm: true, recipientEmail: recipientEmail ?? null } },
    ),

  createManualVorgang: (token: string, intake: SiteIntake) =>
    request<{ id: string; title: string }>("/api/ai/vorgaenge/manual", { method: "POST", token, body: intake }),

  buildSite: (token: string, id: string) =>
    request<void>(`/api/ai/vorgaenge/${encodeURIComponent(id)}/site/build`, { method: "POST", token, body: {} }),

  publishSite: (token: string, id: string, published: boolean) =>
    request<SiteState>(`/api/ai/vorgaenge/${encodeURIComponent(id)}/site/publish`, { method: "POST", token, body: { published } }),

  updateEstimateRates: (token: string, pricingMode: "flat" | "hourly", rates: Record<string, number>) =>
    request<EstimateSettings>("/api/ai/settings/estimate", { method: "PUT", token, body: { pricingMode, rates } }),

  tenders: (token: string, view: string) =>
    request<{ items: Tender[]; stats: TenderSourceStats[] }>(`/api/ai/tenders?view=${encodeURIComponent(view)}`, { token }),

  tender: (token: string, id: string) => request<TenderDetail>(`/api/ai/tenders/${encodeURIComponent(id)}`, { token }),

  addTender: (token: string, input: TenderManualInput) =>
    request<{ id: string }>("/api/ai/tenders/manual", { method: "POST", token, body: input }),

  fetchTenders: (token: string, days?: number) =>
    request<{ jobId: string }>(`/api/ai/tenders/fetch${days ? `?days=${days}` : ""}`, { method: "POST", token, body: {} }),

  rescoreTender: (token: string, id: string) =>
    request<void>(`/api/ai/tenders/${encodeURIComponent(id)}/score`, { method: "POST", token, body: {} }),

  setTenderStatus: (token: string, id: string, status: TenderStatus, reason?: string | null) =>
    request<{ tender: Tender }>(`/api/ai/tenders/${encodeURIComponent(id)}/status`, { method: "PUT", token, body: { status, reason: reason ?? null } }),

  tenderToVorgang: (token: string, id: string) =>
    request<{ id: string }>(`/api/ai/tenders/${encodeURIComponent(id)}/vorgang`, { method: "POST", token, body: {} }),

  tenderSettings: (token: string) =>
    request<{ settings: TenderSettings; mailboxes: { id: string; label: string; emailAddress: string }[] }>("/api/ai/tenders/settings", { token }),

  saveTenderSettings: (token: string, settings: TenderSettings) =>
    request<{ settings: TenderSettings }>("/api/ai/tenders/settings", { method: "PUT", token, body: settings }),

  agentNames: (token: string) =>
    request<{ names: Record<string, string>; defaults: Record<string, string> }>("/api/ai/agent-names", { token }),

  saveAgentNames: (token: string, names: Record<string, string>) =>
    request<{ names: Record<string, string>; defaults: Record<string, string> }>("/api/ai/agent-names", { method: "PUT", token, body: { names } }),

  pairWhatsApp: (token: string) =>
    request<PairingCode>("/api/ai/messenger/whatsapp/pair", { method: "POST", token, body: {} }),

  sendWhatsAppTest: (token: string) =>
    request<{ ok: boolean }>("/api/ai/messenger/whatsapp/test", { method: "POST", token, body: {} }),

  searchTenders: (token: string, text: string | null, days: number) =>
    request<{ total: number; items: TenderSearchHit[] }>("/api/ai/tenders/search", { method: "POST", token, body: { text, days }, timeoutMs: 30_000 }),

  importTenders: (token: string, numbers: string[]) =>
    request<{ created: number; ids: string[] }>("/api/ai/tenders/import", { method: "POST", token, body: { numbers }, timeoutMs: 30_000 }),

  devProjects: (token: string) => request<{ config: DevConfig; items: DevProject[] }>("/api/ai/devteam", { token }),

  devProject: (token: string, workflowId: string) => request<DevDetail>(`/api/ai/devteam/${encodeURIComponent(workflowId)}`, { token }),

  devAction: (token: string, workflowId: string, action: "start" | "setup" | "refresh") =>
    request<unknown>(`/api/ai/devteam/${encodeURIComponent(workflowId)}/${action}`, { method: "POST", token, body: {}, timeoutMs: 30_000 }),

  devComment: (token: string, workflowId: string, text: string) =>
    request<{ ok: boolean }>(`/api/ai/devteam/${encodeURIComponent(workflowId)}/comment`, { method: "POST", token, body: { text } }),

  devRuns: (token: string, workflowId: string) =>
    request<{ items: { id: number; status: string; startedAt?: string | null; url: string }[] }>(`/api/ai/devteam/${encodeURIComponent(workflowId)}/runs`, { token }),

  devStop: (token: string, workflowId: string) =>
    request<{ stopped: number }>(`/api/ai/devteam/${encodeURIComponent(workflowId)}/stop`, { method: "POST", token, body: {}, timeoutMs: 30_000 }),

  devStart: (token: string, workflowId: string, kind: "website" | "software") =>
    request<unknown>(`/api/ai/devteam/${encodeURIComponent(workflowId)}/start`, { method: "POST", token, body: { kind } }),

  devBranding: (token: string, workflowId: string, action: "approve" | "redo") =>
    request<unknown>(`/api/ai/devteam/${encodeURIComponent(workflowId)}/branding/${action}`, { method: "POST", token, body: {} }),

  devMerge: (token: string, workflowId: string) =>
    request<{ ok: boolean }>(`/api/ai/devteam/${encodeURIComponent(workflowId)}/merge`, { method: "POST", token, body: { confirm: true }, timeoutMs: 30_000 }),

  seoOverview: (token: string) => request<SeoOverview>("/api/ai/seo", { token }),

  seoDetail: (token: string, projectId: string) => request<SeoDetail>(`/api/ai/seo/${encodeURIComponent(projectId)}`, { token }),

  saveSeoSettings: (token: string, projectId: string, input: SeoSettingsInput) =>
    request<{ ok: boolean }>(`/api/ai/seo/${encodeURIComponent(projectId)}/settings`, { method: "PUT", token, body: input }),

  startSeoAudit: (token: string, projectId: string) =>
    request<{ auditId: string }>(`/api/ai/seo/${encodeURIComponent(projectId)}/audit`, { method: "POST", token, body: {} }),

  requestSeoFix: (token: string, projectId: string, auditId: string, position: number) =>
    request<{ issueUrl: string; issueNumber: number }>(`/api/ai/seo/${encodeURIComponent(projectId)}/fix`, { method: "POST", token, body: { auditId, position } }),

  seoKeywords: (token: string, projectId: string) => request<SeoKeywords>(`/api/ai/seo/${encodeURIComponent(projectId)}/keywords`, { token }),

  addSeoKeywords: (token: string, projectId: string, queries: string[]) =>
    request<{ added: number }>(`/api/ai/seo/${encodeURIComponent(projectId)}/keywords`, { method: "POST", token, body: { queries } }),

  deleteSeoKeyword: (token: string, projectId: string, keywordId: string) =>
    request<void>(`/api/ai/seo/${encodeURIComponent(projectId)}/keywords/${encodeURIComponent(keywordId)}`, { method: "DELETE", token }),

  seoAi: (token: string, projectId: string) => request<SeoAiVisibility>(`/api/ai/seo/${encodeURIComponent(projectId)}/ai`, { token }),

  addSeoPrompt: (token: string, projectId: string, prompt: string) =>
    request<{ ok: boolean }>(`/api/ai/seo/${encodeURIComponent(projectId)}/ai/prompts`, { method: "POST", token, body: { prompt } }),

  deleteSeoPrompt: (token: string, projectId: string, promptId: string) =>
    request<void>(`/api/ai/seo/${encodeURIComponent(projectId)}/ai/prompts/${encodeURIComponent(promptId)}`, { method: "DELETE", token }),

  saveSeoBrand: (token: string, projectId: string, brandTerms: string) =>
    request<{ ok: boolean }>(`/api/ai/seo/${encodeURIComponent(projectId)}/ai/brand`, { method: "PUT", token, body: { brandTerms } }),

  runSeoAi: (token: string, projectId: string) =>
    request<{ runId: string }>(`/api/ai/seo/${encodeURIComponent(projectId)}/ai/run`, { method: "POST", token, body: {} }),

  googleStatus: (token: string) => request<GoogleStatus>("/api/ai/google/status", { token }),

  connectGoogle: (token: string, input: { mode?: "agency" | "customer"; projectId?: string; integrations?: string[]; connectionId?: string; returnPath?: string }) =>
    request<{ url: string }>("/api/ai/google/connect", { method: "POST", token, body: input }),

  googleCallback: (token: string, input: { code: string | null; state: string | null; error: string | null }) =>
    request<GoogleCallbackResult>("/api/ai/google/callback", { method: "POST", token, body: input, timeoutMs: 30_000 }),

  checkGoogleConnection: (token: string, id: string) =>
    request<GoogleConnection>(`/api/ai/google/connections/${encodeURIComponent(id)}/check`, { method: "POST", token, body: {}, timeoutMs: 30_000 }),

  disconnectGoogle: (token: string, id: string) =>
    request<void>(`/api/ai/google/connections/${encodeURIComponent(id)}`, { method: "DELETE", token }),

  seoSetup: (token: string, projectId: string) => request<SeoSetup>(`/api/ai/seo/${encodeURIComponent(projectId)}/setup`, { token }),

  scanSeoSetup: (token: string, projectId: string) =>
    request<SeoSetup>(`/api/ai/seo/${encodeURIComponent(projectId)}/setup/scan`, { method: "POST", token, body: {}, timeoutMs: 120_000 }),

  bindSeoResource: (token: string, projectId: string, input: { kind: string; externalId: string; connectionId: string }) =>
    request<SeoSetup>(`/api/ai/seo/${encodeURIComponent(projectId)}/setup/bindings`, { method: "POST", token, body: input, timeoutMs: 60_000 }),

  unbindSeoResource: (token: string, projectId: string, bindingId: string) =>
    request<SeoSetup>(`/api/ai/seo/${encodeURIComponent(projectId)}/setup/bindings/${encodeURIComponent(bindingId)}`, { method: "DELETE", token }),

  seoSetupRun: (token: string, projectId: string) =>
    request<{ run: SeoSetupRun | null }>(`/api/ai/seo/${encodeURIComponent(projectId)}/setup/run`, { token }),

  seoSetupAccounts: (token: string, projectId: string, connectionId: string) =>
    request<SeoSetupAccounts>(`/api/ai/seo/${encodeURIComponent(projectId)}/setup/accounts?connectionId=${encodeURIComponent(connectionId)}`, { token, timeoutMs: 30_000 }),

  planSeoSetup: (token: string, projectId: string, input: { connectionId: string; ga4Account?: string; gtmAccount?: string }) =>
    request<{ run: SeoSetupRun | null }>(`/api/ai/seo/${encodeURIComponent(projectId)}/setup/runs`, { method: "POST", token, body: input }),

  approveSeoSetup: (token: string, projectId: string, runId: string, planHash: string) =>
    request<{ run: SeoSetupRun | null }>(`/api/ai/seo/${encodeURIComponent(projectId)}/setup/runs/${encodeURIComponent(runId)}/approve`, { method: "POST", token, body: { planHash } }),

  executeSeoSetup: (token: string, projectId: string, runId: string) =>
    request<{ run: SeoSetupRun | null }>(`/api/ai/seo/${encodeURIComponent(projectId)}/setup/runs/${encodeURIComponent(runId)}/execute`, {
      method: "POST", token, body: {}, timeoutMs: 180_000,
    }),

  confirmSeoSetupStep: (token: string, projectId: string, runId: string, code: string) =>
    request<{ run: SeoSetupRun | null }>(
      `/api/ai/seo/${encodeURIComponent(projectId)}/setup/runs/${encodeURIComponent(runId)}/steps/${encodeURIComponent(code)}/confirm`,
      { method: "POST", token, body: {} },
    ),

  cancelSeoSetup: (token: string, projectId: string, runId: string) =>
    request<{ run: null }>(`/api/ai/seo/${encodeURIComponent(projectId)}/setup/runs/${encodeURIComponent(runId)}`, { method: "DELETE", token }),

  seoGbp: (token: string, projectId: string) => request<SeoGbp>(`/api/ai/seo/${encodeURIComponent(projectId)}/gbp`, { token }),

  connectSeoGbp: (token: string, projectId: string) =>
    request<{ url: string }>(`/api/ai/seo/${encodeURIComponent(projectId)}/gbp/connect`, { method: "POST", token, body: {} }),

  seoGbpLocations: (token: string, projectId: string) => request<SeoGbpLocation[]>(`/api/ai/seo/${encodeURIComponent(projectId)}/gbp/locations`, { token }),

  saveSeoGbpLocation: (token: string, projectId: string, account: string, location: string) =>
    request<{ ok: boolean }>(`/api/ai/seo/${encodeURIComponent(projectId)}/gbp/location`, { method: "PUT", token, body: { account, location } }),

  disconnectSeoGbp: (token: string, projectId: string) =>
    request<void>(`/api/ai/seo/${encodeURIComponent(projectId)}/gbp`, { method: "DELETE", token }),

  seoGbpReviews: (token: string, projectId: string) => request<SeoGbpReviews>(`/api/ai/seo/${encodeURIComponent(projectId)}/gbp/reviews`, { token }),

  draftSeoReviewReply: (token: string, projectId: string, review: { reviewName: string; reviewer: string; stars: number; comment?: string | null }) =>
    request<{ reply: string }>(`/api/ai/seo/${encodeURIComponent(projectId)}/gbp/reviews/draft`, { method: "POST", token, body: review, timeoutMs: 120000 }),

  replySeoReview: (token: string, projectId: string, reviewName: string, comment: string) =>
    request<{ ok: boolean }>(`/api/ai/seo/${encodeURIComponent(projectId)}/gbp/reviews/reply`, { method: "POST", token, body: { reviewName, comment } }),

  seoGbpPosts: (token: string, projectId: string) => request<SeoGbpPost[]>(`/api/ai/seo/${encodeURIComponent(projectId)}/gbp/posts`, { token }),

  draftSeoGbpPost: (token: string, projectId: string, topic: string) =>
    request<{ post: string }>(`/api/ai/seo/${encodeURIComponent(projectId)}/gbp/posts/draft`, { method: "POST", token, body: { topic }, timeoutMs: 120000 }),

  publishSeoGbpPost: (token: string, projectId: string, summary: string, url: string | null) =>
    request<{ ok: boolean }>(`/api/ai/seo/${encodeURIComponent(projectId)}/gbp/posts`, { method: "POST", token, body: { summary, url } }),

  seoContent: (token: string, projectId: string) => request<SeoContent>(`/api/ai/seo/${encodeURIComponent(projectId)}/content`, { token }),

  createSeoContent: (token: string, projectId: string, input: SeoContentInput) =>
    request<{ draftId: string }>(`/api/ai/seo/${encodeURIComponent(projectId)}/content`, { method: "POST", token, body: input }),

  saveSeoContent: (token: string, projectId: string, draftId: string, markdown: string) =>
    request<{ ok: boolean; openFacts: boolean }>(`/api/ai/seo/${encodeURIComponent(projectId)}/content/${encodeURIComponent(draftId)}`, { method: "PUT", token, body: { markdown } }),

  orderSeoContent: (token: string, projectId: string, draftId: string) =>
    request<{ issueUrl: string; issueNumber: number }>(`/api/ai/seo/${encodeURIComponent(projectId)}/content/${encodeURIComponent(draftId)}/order`, { method: "POST", token, body: {} }),

  deleteSeoContent: (token: string, projectId: string, draftId: string) =>
    request<void>(`/api/ai/seo/${encodeURIComponent(projectId)}/content/${encodeURIComponent(draftId)}`, { method: "DELETE", token }),

  tenderDossier: (token: string) => request<TenderDossier>("/api/ai/tenders/dossier", { token }),

  saveTenderCompany: (token: string, company: TenderCompany) =>
    request<{ company: TenderCompany }>("/api/ai/tenders/dossier/company", { method: "PUT", token, body: company }),

  referenceCandidates: (token: string) =>
    request<{ items: ReferenceCandidate[] }>("/api/ai/tenders/dossier/references/candidates", { token, timeoutMs: 30_000 }),

  importReference: (token: string, sourceType: string, sourceRef: string) =>
    request<TenderReference>("/api/ai/tenders/dossier/references/import", { method: "POST", token, body: { sourceType, sourceRef }, timeoutMs: 120_000 }),

  createReference: (token: string, input: TenderReferenceInput) =>
    request<TenderReference>("/api/ai/tenders/dossier/references", { method: "POST", token, body: input }),

  updateReference: (token: string, id: string, input: TenderReferenceInput) =>
    request<TenderReference>(`/api/ai/tenders/dossier/references/${encodeURIComponent(id)}`, { method: "PUT", token, body: input }),

  updateTenderDocument: (token: string, id: string, input: { title: string; validUntil?: string | null; archived: boolean }) =>
    request<TenderDocument>(`/api/ai/tenders/dossier/documents/${encodeURIComponent(id)}`, { method: "PUT", token, body: input }),

  tenderProposal: (token: string, id: string) =>
    request<unknown>(`/api/ai/tenders/${encodeURIComponent(id)}/proposal`, { method: "POST", token, body: {} }),

  projectsOverview: (token: string) => request<{ items: ProjectOverview[] }>("/api/ai/projects", { token }),

  projectControl: (token: string, workflowId: string) => request<ProjectControlDetail>(`/api/ai/projects/${encodeURIComponent(workflowId)}`, { token }),

  createProjectPlan: (token: string, workflowId: string, startDate: string | null) =>
    request<unknown>(`/api/ai/projects/${encodeURIComponent(workflowId)}/plan`, { method: "POST", token, body: { startDate } }),

  addMilestone: (token: string, workflowId: string, title: string, dueDate: string | null) =>
    request<Milestone>(`/api/ai/projects/${encodeURIComponent(workflowId)}/milestones`, { method: "POST", token, body: { title, dueDate } }),

  updateMilestone: (token: string, workflowId: string, id: string, input: { title?: string; dueDate?: string | null; status?: string }) =>
    request<Milestone>(`/api/ai/projects/${encodeURIComponent(workflowId)}/milestones/${encodeURIComponent(id)}`, { method: "PUT", token, body: input }),

  draftCustomerUpdate: (token: string, workflowId: string, input: { channel: string; recipient: string; recipientName: string | null }) =>
    request<{ id: string }>(`/api/ai/projects/${encodeURIComponent(workflowId)}/updates`, { method: "POST", token, body: input }),

  editCustomerUpdate: (token: string, workflowId: string, id: string, body: string) =>
    request<unknown>(`/api/ai/projects/${encodeURIComponent(workflowId)}/updates/${encodeURIComponent(id)}`, { method: "PUT", token, body: { body } }),

  sendCustomerUpdate: (token: string, workflowId: string, id: string) =>
    request<unknown>(`/api/ai/projects/${encodeURIComponent(workflowId)}/updates/${encodeURIComponent(id)}/send`, { method: "POST", token, body: { confirm: true }, timeoutMs: 30_000 }),

  rejectCustomerUpdate: (token: string, workflowId: string, id: string) =>
    request<unknown>(`/api/ai/projects/${encodeURIComponent(workflowId)}/updates/${encodeURIComponent(id)}/reject`, { method: "POST", token, body: {} }),
};
