import { cache } from "react";
import { api, ApiError } from "@/lib/api";
import { requireAuth as requireSession } from "@/lib/session";
import { setAgentNames } from "@/lib/agent-personas";
import { buildOffice } from "@/lib/office";
import type {
  DeviceSession,
  MfaStatus,
  AgentDetail,
  AiOverview,
  ApprovalDetail,
  CostReport,
  CredentialList,
  CrmLink,
  CrmStatus,
  EmailDetail,
  EmailWork,
  EstimateSettings,
  Health,
  JobStatus,
  MessengerStatus,
  Overview,
  ProjectDetail,
  ProjectKind,
  ReplyDraft,
  ReplySettings,
  EmployeeSignatureList,
  LeadFinderOverview,
  WebsiteLeads,
  OutreachProduct,
  TeamMember,
  ProspectFilter,
  ProspectList,
  MonitorOverview,
  SupportTicket,
  SearchResults,
} from "@/lib/types";

/** Custom agent names, loaded once per request; failures fall back to the default names. */
export const getAgentNames = cache(async (token: string): Promise<Record<string, string>> => {
  try {
    const result = await api.agentNames(token);
    setAgentNames(result.names);
    return result.names;
  } catch {
    return {};
  }
});

/** Session check plus agent names, so every page shows the names the user chose. */
const requireAuth = cache(async () => {
  const session = await requireSession();
  await getAgentNames(session.token);
  return session;
});

export const getOverviewData = cache(async (): Promise<Overview> => {
  const { token } = await requireAuth();
  return api.overview(token);
});

export const getProjectsData = cache(async (kind?: ProjectKind) => {
  const { token } = await requireAuth();
  const response = await api.projects(token, kind);
  return response.items;
});

export const getProjectData = cache(async (key: string): Promise<ProjectDetail> => {
  const { token } = await requireAuth();
  return api.project(token, key);
});

export const getSearchData = cache(async (query: string): Promise<SearchResults> => {
  const { token } = await requireAuth();
  return api.search(token, query);
});

export const getCredentialsData = cache(async (category?: string, query?: string, tag?: string): Promise<CredentialList> => {
  const { token } = await requireAuth();
  return api.credentials(token, category, query, tag);
});

export const getHealth = cache(async (): Promise<Health | null> => {
  try {
    return await api.health();
  } catch {
    return null;
  }
});

export const getAiOverviewData = cache(async (): Promise<AiOverview> => {
  const { token } = await requireAuth();
  return api.aiOverview(token);
});

export const getAiAgentsData = cache(async () => {
  const { token } = await requireAuth();
  const response = await api.aiAgents(token);
  return response.items;
});

export const getAiAgentData = cache(async (id: string): Promise<AgentDetail> => {
  const { token } = await requireAuth();
  return api.aiAgent(token, id);
});

export const getAiRunsData = cache(async (agentId?: string, status?: string) => {
  const { token } = await requireAuth();
  const response = await api.aiRuns(token, { agentId, status, take: 100 });
  return response.items;
});

export const getAiJobsData = cache(async (status?: JobStatus) => {
  const { token } = await requireAuth();
  const response = await api.aiJobs(token, status, 100);
  return response.items;
});

export const getAiCostsData = cache(async (month?: string): Promise<CostReport> => {
  const { token } = await requireAuth();
  return api.aiCosts(token, month);
});

export const getEmailConnectionsData = cache(async () => {
  const { token } = await requireAuth();
  return api.emailConnections(token);
});

export const getEmailConnectionEventsData = cache(async (id: string) => {
  const { token } = await requireAuth();
  const response = await api.emailConnectionEvents(token, id);
  return response.items;
});

export const EMAILS_PER_PAGE = 50;

/** One page of the shared inbox; one extra row tells whether there is a next page. */
export const getInboxPageData = cache(
  async (connectionId: string | undefined, customerOnly: boolean, importance: string | undefined, unread: boolean, page: number) => {
    const { token } = await requireAuth();
    const { items } = await api.emails(token, {
      connectionId, customerOnly, importance, unread, skip: (page - 1) * EMAILS_PER_PAGE, take: EMAILS_PER_PAGE + 1,
    });
    return { emails: items.slice(0, EMAILS_PER_PAGE), hasMore: items.length > EMAILS_PER_PAGE };
  },
);

export const getManualReplyTemplateData = cache(async (emailId: string) => {
  const { token } = await requireAuth();
  return api.manualReplyTemplate(token, emailId);
});

export const getEmailsData = cache(async (connectionId?: string, customerOnly?: boolean, importance?: string) => {
  const { token } = await requireAuth();
  const response = await api.emails(token, { connectionId, customerOnly, importance });
  return response.items;
});

export const getEmailData = cache(async (id: string): Promise<EmailDetail> => {
  const { token } = await requireAuth();
  return api.email(token, id);
});

export const getMessengerData = cache(async (): Promise<MessengerStatus> => {
  const { token } = await requireAuth();
  return api.messenger(token);
});

export const getCrmStatusData = cache(async (): Promise<CrmStatus | null> => {
  const { token } = await requireAuth();
  try {
    return await api.crmStatus(token);
  } catch {
    return null;
  }
});

export const getEmailCrmLinkData = cache(async (emailId: string): Promise<CrmLink | null> => {
  const { token } = await requireAuth();
  const response = await api.emailCrmLink(token, emailId);
  return response.link ?? null;
});

export const getApprovalsData = cache(async (status?: "open" | "done") => {
  const { token } = await requireAuth();
  const response = await api.approvals(token, status);
  return response.items;
});

export const getApprovalData = cache(async (id: string): Promise<ApprovalDetail> => {
  const { token } = await requireAuth();
  return api.approval(token, id);
});

export const getEmailWorkData = cache(async (emailId: string): Promise<EmailWork> => {
  const { token } = await requireAuth();
  return api.emailWork(token, emailId);
});

export const getEmailRepliesData = cache(async (emailId: string): Promise<ReplyDraft[]> => {
  const { token } = await requireAuth();
  const response = await api.emailReplies(token, emailId);
  return response.items;
});

export const getBriefingData = cache(async () => {
  const { token } = await requireAuth();
  const response = await api.briefing(token);
  return response.briefing ?? null;
});

export const getVoiceNotesData = cache(async () => {
  const { token } = await requireAuth();
  const response = await api.voiceNotes(token);
  return response.items;
});

export const getReportsData = cache(async () => {
  const { token } = await requireAuth();
  return api.reports(token);
});

export const getLeadCheckData = cache(async (emailId: string) => {
  const { token } = await requireAuth();
  const response = await api.leadCheck(token, emailId);
  return response.check ?? null;
});

export const getSupportData = cache(async (status?: string) => {
  const { token } = await requireAuth();
  return api.supportTickets(token, status);
});

export const getSupportForEmailData = cache(async (emailId: string): Promise<SupportTicket | null> => {
  const { token } = await requireAuth();
  const response = await api.supportForEmail(token, emailId);
  return response.ticket ?? null;
});

export const getOfficeData = cache(async () => {
  const [overview, approvals, support, monitoring] = await Promise.all([
    getAiOverviewData(),
    getApprovalsData("open"),
    getSupportData("active"),
    getMonitoringData(),
  ]);
  return buildOffice(overview, approvals, support, monitoring);
});

export const getMonitoringData = cache(async (): Promise<MonitorOverview> => {
  const { token } = await requireAuth();
  return api.monitoring(token);
});

/** Null while the backend does not know the website check yet (the frontend is deployed separately). */
export const getWebsiteLeadsData = cache(async (): Promise<WebsiteLeads | null> => {
  const { token } = await requireAuth();
  try {
    return await api.websiteLeads(token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
});

export const getLeadFinderData = cache(async (): Promise<LeadFinderOverview> => {
  const { token } = await requireAuth();
  return api.leadFinder(token);
});

/** Null while the API does not have these endpoints yet or cannot answer. */
export const getAccountSecurityData = cache(async (): Promise<{ mfa: MfaStatus; sessions: DeviceSession[] } | null> => {
  const { token } = await requireAuth();
  try {
    const [mfa, sessions] = await Promise.all([api.mfaStatus(token), api.deviceSessions(token)]);
    return { mfa, sessions: sessions.items };
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
});

export const getTeamData = cache(async (): Promise<TeamMember[]> => {
  const { token } = await requireAuth();
  return (await api.team(token)).items;
});

export const getOutreachProductsData = cache(async (): Promise<OutreachProduct[]> => {
  const { token } = await requireAuth();
  return (await api.outreachProducts(token)).items;
});

export const getProspectsData = cache(async (filter: ProspectFilter): Promise<ProspectList> => {
  const { token } = await requireAuth();
  return api.prospects(token, filter);
});

export const getEmployeeSignaturesData = cache(async (): Promise<EmployeeSignatureList> => {
  const { token } = await requireAuth();
  return api.employeeSignatures(token);
});

export const getReplySettingsData = cache(async (): Promise<ReplySettings> => {
  const { token } = await requireAuth();
  return api.replySettings(token);
});

export const getEstimateSettingsData = cache(async (): Promise<EstimateSettings> => {
  const { token } = await requireAuth();
  return api.estimateSettings(token);
});

export const getVorgaengeData = cache(async () => {
  const { token } = await requireAuth();
  const [vorgaenge, checks] = await Promise.all([api.vorgaenge(token), api.goLiveChecks(token)]);
  return { items: vorgaenge.items, checks: checks.items };
});

export const getVorgangData = cache(async (id: string) => {
  const { token } = await requireAuth();
  return api.vorgang(token, id);
});

export const getTendersData = cache(async (view: string) => {
  const { token } = await requireAuth();
  const [list, settings] = await Promise.all([api.tenders(token, view), api.tenderSettings(token)]);
  return { ...list, ...settings };
});

export const getSeoOverviewData = cache(async () => {
  const { token } = await requireAuth();
  return api.seoOverview(token);
});

export const getSeoDetailData = cache(async (projectId: string) => {
  const { token } = await requireAuth();
  return api.seoDetail(token, projectId);
});

export const getSeoKeywordsData = cache(async (projectId: string) => {
  const { token } = await requireAuth();
  return api.seoKeywords(token, projectId);
});

export const getSeoAiData = cache(async (projectId: string) => {
  const { token } = await requireAuth();
  return api.seoAi(token, projectId);
});

export const getSeoGbpData = cache(async (projectId: string) => {
  const { token } = await requireAuth();
  const gbp = await api.seoGbp(token, projectId);
  // Live Google data: failures (API not approved yet, revoked access) are shown, not thrown.
  let locations: Awaited<ReturnType<typeof api.seoGbpLocations>> | null = null;
  let reviews: Awaited<ReturnType<typeof api.seoGbpReviews>> | null = null;
  let posts: Awaited<ReturnType<typeof api.seoGbpPosts>> | null = null;
  let liveError: string | null = null;
  if (gbp.connected && gbp.configured) {
    try {
      if (gbp.location) [reviews, posts] = await Promise.all([api.seoGbpReviews(token, projectId), api.seoGbpPosts(token, projectId)]);
      else locations = await api.seoGbpLocations(token, projectId);
    } catch (error) {
      liveError = error instanceof Error ? error.message : "Google ist gerade nicht erreichbar.";
    }
  }
  return { gbp, locations, reviews, posts, liveError };
});

export const getGoogleStatusData = cache(async () => {
  const { token, user } = await requireAuth();
  return { google: await api.googleStatus(token), user };
});

export const getSeoSetupData = cache(async (projectId: string) => {
  const { token } = await requireAuth();
  const [setup, google, run] = await Promise.all([api.seoSetup(token, projectId), api.googleStatus(token), api.seoSetupRun(token, projectId)]);
  return { setup, google, run: run.run };
});

export const getSeoContentData = cache(async (projectId: string) => {
  const { token } = await requireAuth();
  return api.seoContent(token, projectId);
});

export const getTenderDossierData = cache(async () => {
  const { token } = await requireAuth();
  return api.tenderDossier(token);
});

export const getTenderData = cache(async (id: string) => {
  const { token } = await requireAuth();
  return api.tender(token, id);
});

export const getAgentNamesData = cache(async () => {
  const { token } = await requireAuth();
  const result = await api.agentNames(token);
  setAgentNames(result.names);
  return result;
});

export const getDevProjectsData = cache(async () => {
  const { token } = await requireAuth();
  const [projects, vorgaenge] = await Promise.all([api.devProjects(token), api.vorgaenge(token)]);
  return { ...projects, vorgaenge: vorgaenge.items };
});

export const getDevProjectData = cache(async (workflowId: string) => {
  const { token } = await requireAuth();
  return api.devProject(token, workflowId);
});

export const getProjectsOverviewData = cache(async () => {
  const { token } = await requireAuth();
  const [overview, vorgaenge] = await Promise.all([api.projectsOverview(token), api.vorgaenge(token)]);
  return { ...overview, vorgaenge: vorgaenge.items };
});

export const getProjectControlData = cache(async (workflowId: string) => {
  const { token } = await requireAuth();
  return api.projectControl(token, workflowId);
});
