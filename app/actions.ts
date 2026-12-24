"use server";

import { resolveMx } from "node:dns/promises";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/constants";
import { getSessionToken } from "@/lib/session";
import type { ActionFailure, ActionResult, LoginState } from "@/lib/action-types";
import type {
  MemberAccess,
  MfaSetup,
  SeoContentInput,
  SeoSettingsInput,
  TenderCompany,
  TenderReferenceInput,
  Agent,
  BriefKind,
  TenderManualInput,
  TenderSettings,
  TenderStatus,
  SiteIntake,
  SuiteAction,
  GoLiveCheck,
  AgentUpdateInput,
  AiSettings,
  AiSettingsInput,
  Asset,
  AssetInput,
  ConnectionTestResult,
  Credential,
  CredentialImportItem,
  CredentialImportResult,
  CredentialInput,
  CrmCustomerMatch,
  EmailConnection,
  EmailConnectionInput,
  EstimateUpdateInput,
  PriceCatalogEntry,
  ReplyPurpose,
  ReplySettingsInput,
  EmployeeSignature,
  EmployeeSignatureInput,
  LeadSearch,
  WebsiteLead,
  InvitationInfo,
  TeamInvite,
  OutreachProduct,
  OutreachState,
  Prospect,
  SignaturePreview,
  SignatureProfile,
  SupportStatus,
  NotificationPreferences,
  PairingCode,
  ProjectInput,
} from "@/lib/types";

function toFailure(error: unknown): ActionFailure {
  if (error instanceof ApiError) {
    return { ok: false, error: error.message, errors: error.errors };
  }

  return { ok: false, error: "Unerwarteter Fehler. Bitte erneut versuchen." };
}

function noSession(): ActionFailure {
  return { ok: false, error: "Deine Sitzung ist abgelaufen. Bitte neu anmelden." };
}

const SECURE_COOKIE = process.env.NODE_ENV === "production";

export async function loginAction(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const code = String(formData.get("code") ?? "").trim() || null;

  if (!email || !password) {
    return { error: "Bitte E-Mail-Adresse und Passwort eingeben." };
  }

  let response;
  try {
    const incoming = await headers();
    response = await api.login(email, password, code, {
      ip: incoming.get("x-real-ip") ?? incoming.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      agent: incoming.get("user-agent"),
    });
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.code === "mfa_required") return { step: "code" };
      if (error.code?.startsWith("mfa_")) return { step: "code", error: error.message };
      if (error.status === 429) {
        return { error: "Zu viele Fehlversuche. Bitte in einigen Minuten erneut versuchen." };
      }
      if (error.status === 401) {
        return { error: "E-Mail-Adresse oder Passwort ist falsch." };
      }
      return { error: error.message };
    }
    return { error: "Anmeldung fehlgeschlagen. Bitte erneut versuchen." };
  }

  const store = await cookies();
  store.set(SESSION_COOKIE, response.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE_COOKIE,
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });

  redirect(response.user.mfaSetupRequired ? "/sicherheit" : "/");
}

export async function logoutAction(): Promise<void> {
  const token = await getSessionToken();
  if (token) {
    try {
      await api.logout(token);
    } catch {
      // The local cookie is cleared even when the API is unreachable.
    }
  }

  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}

// ---------------------------------------------------------------------------
// Second factor, devices and shares
// ---------------------------------------------------------------------------

export async function startMfaSetupAction(password: string, code: string | null): Promise<ActionResult<{ setup: MfaSetup }>> {
  return tenderAction(async (token) => ({ setup: await api.mfaSetup(token, { password, code }) }), []);
}

/** No revalidation here: the page must stay until the recovery codes are saved. */
export async function enableMfaAction(code: string): Promise<ActionResult<{ recoveryCodes: string[] }>> {
  return tenderAction((token) => api.mfaEnable(token, code), []);
}

export async function renewRecoveryCodesAction(password: string, code: string): Promise<ActionResult<{ recoveryCodes: string[] }>> {
  return tenderAction((token) => api.mfaRecoveryCodes(token, { password, code }), []);
}

export async function revokeSessionAction(id: string | null): Promise<ActionResult> {
  return tenderAction(async (token) => {
    if (id) await api.revokeSession(token, id);
    else await api.revokeOtherSessions(token);
    return {};
  }, ["/settings"]);
}

export async function resetMemberMfaAction(id: string): Promise<ActionResult> {
  return tenderAction(async (token) => {
    await api.resetMemberMfa(token, id);
    return {};
  }, ["/settings"]);
}

export async function loadMemberAccessAction(id: string): Promise<ActionResult<{ access: MemberAccess }>> {
  return tenderAction(async (token) => ({ access: await api.memberAccess(token, id) }), []);
}

export async function saveMemberAccessAction(id: string, input: { credentialIds: string[]; mailboxIds: string[] }): Promise<ActionResult> {
  return tenderAction(async (token) => {
    await api.saveMemberAccess(token, id, input);
    return {};
  }, ["/settings"]);
}

export async function changePasswordAction(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<ActionResult<{ message: string }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const response = await api.changePassword(token, input.currentPassword, input.newPassword);
    return { ok: true, message: response.message };
  } catch (error) {
    return toFailure(error);
  }
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

export async function createProjectAction(
  input: ProjectInput,
): Promise<ActionResult<{ slug: string }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const response = await api.createProject(token, input);
    revalidatePath("/", "layout");
    return { ok: true, slug: response.slug };
  } catch (error) {
    return toFailure(error);
  }
}

export async function updateProjectAction(
  key: string,
  input: ProjectInput,
): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.updateProject(token, key, input);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function deleteProjectAction(key: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.deleteProject(token, key);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function setFavoriteAction(
  key: string,
  favorite: boolean,
): Promise<ActionResult<{ favorite: boolean }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const response = await api.setFavorite(token, key, favorite);
    revalidatePath("/", "layout");
    return { ok: true, favorite: response.favorite };
  } catch (error) {
    return toFailure(error);
  }
}

export async function saveNotesAction(key: string, notes: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.updateNotes(token, key, notes);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

// ---------------------------------------------------------------------------
// Assets
// ---------------------------------------------------------------------------

export async function createAssetAction(
  projectKey: string,
  input: AssetInput,
): Promise<ActionResult<{ asset: Asset }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const asset = await api.createAsset(token, projectKey, input);
    revalidatePath("/", "layout");
    return { ok: true, asset };
  } catch (error) {
    return toFailure(error);
  }
}

export async function updateAssetAction(
  id: string,
  input: AssetInput,
): Promise<ActionResult<{ asset: Asset }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const asset = await api.updateAsset(token, id, input);
    revalidatePath("/", "layout");
    return { ok: true, asset };
  } catch (error) {
    return toFailure(error);
  }
}

export async function deleteAssetAction(id: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.deleteAsset(token, id);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function revealSecretAction(
  id: string,
): Promise<ActionResult<{ secret: string; label: string }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const response = await api.revealAsset(token, id);
    return { ok: true, secret: response.secret, label: response.label };
  } catch (error) {
    return toFailure(error);
  }
}

// ---------------------------------------------------------------------------
// Password vault
// ---------------------------------------------------------------------------

export async function saveCredentialAction(
  id: string | null,
  input: CredentialInput,
): Promise<ActionResult<{ credential: Credential }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const credential = id
      ? await api.updateCredential(token, id, input)
      : await api.createCredential(token, input);
    revalidatePath("/passwords");
    revalidatePath("/", "layout");
    return { ok: true, credential };
  } catch (error) {
    return toFailure(error);
  }
}

export async function deleteCredentialAction(id: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.deleteCredential(token, id);
    revalidatePath("/passwords");
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function revealCredentialAction(
  id: string,
): Promise<ActionResult<{ secret: string; label: string }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const response = await api.revealCredential(token, id);
    return { ok: true, secret: response.secret, label: response.label };
  } catch (error) {
    return toFailure(error);
  }
}

export async function importCredentialsAction(
  items: CredentialImportItem[],
): Promise<ActionResult<{ result: CredentialImportResult }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  if (items.length === 0) {
    return { ok: false, error: "Die Datei enthält keine Passwörter." };
  }

  try {
    const result = await api.importCredentials(token, items);
    revalidatePath("/passwords");
    revalidatePath("/", "layout");
    return { ok: true, result };
  } catch (error) {
    return toFailure(error);
  }
}

// ---------------------------------------------------------------------------
// AI Operations
// ---------------------------------------------------------------------------

export async function updateAiAgentAction(
  id: string,
  input: AgentUpdateInput,
): Promise<ActionResult<{ agent: Agent }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const agent = await api.updateAiAgent(token, id, input);
    revalidatePath("/ai", "layout");
    return { ok: true, agent };
  } catch (error) {
    return toFailure(error);
  }
}

export async function addAiAgentPromptAction(
  id: string,
  systemPrompt: string,
  changeNote: string,
): Promise<ActionResult<{ version: number }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const { version } = await api.addAiAgentPrompt(token, id, systemPrompt, changeNote);
    revalidatePath("/ai", "layout");
    return { ok: true, version };
  } catch (error) {
    return toFailure(error);
  }
}

export async function testRunAiAgentAction(id: string): Promise<ActionResult<{ jobId: string }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const { jobId } = await api.testRunAiAgent(token, id);
    revalidatePath("/ai", "layout");
    return { ok: true, jobId };
  } catch (error) {
    return toFailure(error);
  }
}

export async function retryAiJobAction(id: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.retryAiJob(token, id);
    revalidatePath("/ai", "layout");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function cancelAiJobAction(id: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.cancelAiJob(token, id);
    revalidatePath("/ai", "layout");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function updateAiSettingsAction(
  input: AiSettingsInput,
): Promise<ActionResult<{ settings: AiSettings }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const settings = await api.updateAiSettings(token, input);
    revalidatePath("/ai", "layout");
    return { ok: true, settings };
  } catch (error) {
    return toFailure(error);
  }
}

// ---------------------------------------------------------------------------
// Mailboxes & E-Mail Intelligence
// ---------------------------------------------------------------------------

export async function saveEmailConnectionAction(
  id: string | null,
  input: EmailConnectionInput,
): Promise<ActionResult<{ connection: EmailConnection }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const connection = id
      ? await api.updateEmailConnection(token, id, input)
      : await api.createEmailConnection(token, input);
    revalidatePath("/ai", "layout");
    return { ok: true, connection };
  } catch (error) {
    return toFailure(error);
  }
}

export async function testEmailConnectionAction(id: string): Promise<ActionResult<{ result: ConnectionTestResult }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const result = await api.testEmailConnection(token, id);
    revalidatePath("/ai/connections");
    return { ok: true, result };
  } catch (error) {
    return toFailure(error);
  }
}

/** Tests what is in the form right now. Nothing is stored; the password only passes through to the API. */
export async function testUnsavedEmailConnectionAction(
  id: string | null,
  input: EmailConnectionInput,
): Promise<ActionResult<{ result: ConnectionTestResult }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    return { ok: true, result: await api.testUnsavedEmailConnection(token, id, input) };
  } catch (error) {
    return toFailure(error);
  }
}

/**
 * Finds the netcup mail server of a domain via its MX records. mail.<domain> also reaches the
 * server, but its certificate is only valid for *.netcup.net, so TLS needs this name.
 */
export async function findMailServerAction(emailAddress: string): Promise<ActionResult<{ host: string | null }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  const domain = emailAddress.trim().toLowerCase().split("@")[1] ?? "";
  if (!/^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) return { ok: true, host: null };

  try {
    const records = await resolveMx(domain);
    const match = records.find((record) => /^mx[a-z0-9-]*\.netcup\.net$/i.test(record.exchange));
    return { ok: true, host: match?.exchange.toLowerCase() ?? null };
  } catch {
    return { ok: true, host: null };
  }
}

export async function setMailboxStateAction(id: string, state: { isEnabled?: boolean; analysisEnabled?: boolean }): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.setEmailConnectionState(token, id, state);
    revalidatePath("/ai", "layout");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function removeMailboxAction(id: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.removeEmailConnection(token, id);
    revalidatePath("/ai", "layout");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function syncAllMailboxesAction(): Promise<ActionResult<{ requestedAt: string; connectionIds: string[] }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    return { ok: true, ...(await api.syncAllEmailConnections(token)) };
  } catch (error) {
    return toFailure(error);
  }
}

/** Polled by "Jetzt aktualisieren" until every mailbox has reported back. */
export async function mailboxStatusAction(): Promise<ActionResult<{ items: Pick<EmailConnection, "id" | "lastSyncAt" | "lastSyncStatus">[] }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const { items } = await api.emailConnections(token);
    return { ok: true, items: items.map(({ id, lastSyncAt, lastSyncStatus }) => ({ id, lastSyncAt, lastSyncStatus })) };
  } catch (error) {
    return toFailure(error);
  }
}

export async function setEmailReadAction(id: string, read: boolean): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.setEmailRead(token, id, read);
    revalidatePath("/ai/emails");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function markAllEmailsReadAction(connectionId: string | null): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.markAllEmailsRead(token, connectionId);
    revalidatePath("/ai/emails");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function createManualReplyAction(
  emailId: string,
  input: { subject: string; body: string },
): Promise<ActionResult<{ approvalId: string | null }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const { reply } = await api.createManualReply(token, emailId, input);
    revalidatePath("/ai", "layout");
    return { ok: true, approvalId: reply.approvalId ?? null };
  } catch (error) {
    return toFailure(error);
  }
}

export async function syncEmailConnectionAction(id: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.syncEmailConnection(token, id);
    revalidatePath("/ai", "layout");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function reanalyzeEmailAction(id: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.reanalyzeEmail(token, id);
    revalidatePath("/ai", "layout");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

// ---------------------------------------------------------------------------
// Messenger
// ---------------------------------------------------------------------------

export async function pairTelegramAction(): Promise<ActionResult<{ pairing: PairingCode }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const pairing = await api.pairTelegram(token);
    return { ok: true, pairing };
  } catch (error) {
    return toFailure(error);
  }
}

export async function updateMessengerPreferencesAction(
  id: string,
  preferences: NotificationPreferences,
  quietFrom: string,
  quietTo: string,
): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.updateMessengerPreferences(token, id, preferences, quietFrom, quietTo);
    revalidatePath("/ai/connections");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function revokeMessengerAction(id: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.revokeMessenger(token, id);
    revalidatePath("/ai/connections");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function sendTelegramTestAction(): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.sendTelegramTest(token);
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

// ---------------------------------------------------------------------------
// GentleSuite CRM
// ---------------------------------------------------------------------------

export async function searchCrmCustomersAction(query: string): Promise<ActionResult<{ items: CrmCustomerMatch[] }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const { items } = await api.searchCrmCustomers(token, query);
    return { ok: true, items };
  } catch (error) {
    return toFailure(error);
  }
}

export async function setEmailCrmLinkAction(emailId: string, customerId: string | null): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.setEmailCrmLink(token, emailId, customerId);
    revalidatePath(`/ai/emails/${emailId}`);
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

// ---------------------------------------------------------------------------
// Approvals & estimates
// ---------------------------------------------------------------------------

export async function decideApprovalAction(
  id: string,
  approve: boolean,
  version: number,
  contentHash: string,
  note: string,
): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.decideApproval(token, id, { approve, version, contentHash, note });
    revalidatePath("/ai", "layout");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function updateEstimateAction(
  id: string,
  input: EstimateUpdateInput,
): Promise<ActionResult<{ approvalVersion: number }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const { approvalVersion } = await api.updateEstimate(token, id, input);
    revalidatePath("/ai", "layout");
    return { ok: true, approvalVersion };
  } catch (error) {
    return toFailure(error);
  }
}

export async function regenerateEstimateAction(id: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.regenerateEstimate(token, id);
    revalidatePath("/ai", "layout");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function startReplyAction(emailId: string, purpose: ReplyPurpose): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.startReply(token, emailId, purpose);
    revalidatePath(`/ai/emails/${emailId}`);
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function updateReplyAction(
  id: string,
  input: { expectedApprovalVersion: number; subject: string; body: string },
): Promise<ActionResult<{ approvalVersion: number }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const { approvalVersion } = await api.updateReply(token, id, input);
    revalidatePath("/ai", "layout");
    return { ok: true, approvalVersion };
  } catch (error) {
    return toFailure(error);
  }
}

export async function briefingNowAction(): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.briefingNow(token);
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function setVoiceNoteDoneAction(id: string, isDone: boolean): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.setVoiceNoteDone(token, id, isDone);
    revalidatePath("/ai/notes");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function startReportAction(projectId: string, month?: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.startReport(token, projectId, month);
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function runLeadCheckAction(emailId: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.runLeadCheck(token, emailId);
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function setSupportStatusAction(id: string, status: SupportStatus): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.setSupportStatus(token, id, status);
    revalidatePath("/ai/support");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function checkMonitoringAction(): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.monitoringCheck(token);
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function toggleMonitoringAction(projectId: string, isEnabled: boolean): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.monitoringToggle(token, projectId, isEnabled);
    revalidatePath("/ai/monitoring");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function updateWebsiteLeadAction(id: string, input: { status: string; notes: string | null }): Promise<ActionResult<{ lead: WebsiteLead }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    return { ok: true, lead: await api.updateWebsiteLead(token, id, input) };
  } catch (error) {
    return toFailure(error);
  }
}

export async function deleteWebsiteLeadAction(id: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.deleteWebsiteLead(token, id);
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function startLeadSearchAction(input: {
  location: string;
  radiusKm: number;
  categories: string[];
  customCategory?: string | null;
}): Promise<ActionResult<{ search: LeadSearch }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const search = await api.startLeadSearch(token, input);
    revalidatePath("/ai/leads");
    return { ok: true, search };
  } catch (error) {
    return toFailure(error);
  }
}

export async function updateProspectAction(id: string, input: { status?: string; notes?: string | null }): Promise<ActionResult<{ prospect: Prospect }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const prospect = await api.updateProspect(token, id, input);
    return { ok: true, prospect };
  } catch (error) {
    return toFailure(error);
  }
}

export async function inviteMemberAction(input: { email: string; displayName: string }): Promise<ActionResult<{ invite: TeamInvite }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const invite = await api.inviteMember(token, input);
    revalidatePath("/settings");
    return { ok: true, invite };
  } catch (error) {
    return toFailure(error);
  }
}

export async function reinviteMemberAction(id: string): Promise<ActionResult<{ invite: TeamInvite }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const invite = await api.reinviteMember(token, id);
    revalidatePath("/settings");
    return { ok: true, invite };
  } catch (error) {
    return toFailure(error);
  }
}

export async function updateMemberAction(id: string, input: { displayName?: string; isActive?: boolean }): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.updateMember(token, id, input);
    revalidatePath("/settings");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

/** Public (no session): the invited member checks the link and sets her own password. */
export async function invitationAction(inviteToken: string): Promise<ActionResult<{ info: InvitationInfo }>> {
  try {
    return { ok: true, info: await api.invitation(inviteToken) };
  } catch (error) {
    return toFailure(error);
  }
}

export async function acceptInvitationAction(inviteToken: string, password: string): Promise<ActionResult<{ email: string }>> {
  try {
    const { email } = await api.acceptInvitation(inviteToken, password);
    return { ok: true, email };
  } catch (error) {
    return toFailure(error);
  }
}

export async function outreachAction(prospectId: string): Promise<ActionResult<{ state: OutreachState }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    return { ok: true, state: await api.outreach(token, prospectId) };
  } catch (error) {
    return toFailure(error);
  }
}

export async function startOutreachAction(prospectId: string, productId?: string | null): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.startOutreach(token, prospectId, productId);
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function saveOutreachProductsAction(products: (Omit<OutreachProduct, "id"> & { id?: string })[]): Promise<ActionResult<{ items: OutreachProduct[] }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const { items } = await api.saveOutreachProducts(token, products);
    revalidatePath("/ai/leads");
    return { ok: true, items };
  } catch (error) {
    return toFailure(error);
  }
}

export async function restartLeadEnrichmentAction(): Promise<ActionResult<{ reset: number }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const { reset } = await api.restartLeadEnrichment(token);
    revalidatePath("/ai/leads");
    return { ok: true, reset };
  } catch (error) {
    return toFailure(error);
  }
}

export async function saveEmployeeSignatureAction(
  id: string | null,
  input: EmployeeSignatureInput,
): Promise<ActionResult<{ signature: EmployeeSignature }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const signature = id ? await api.updateEmployeeSignature(token, id, input) : await api.createEmployeeSignature(token, input);
    revalidatePath("/signatures");
    return { ok: true, signature };
  } catch (error) {
    return toFailure(error);
  }
}

export async function deleteEmployeeSignatureAction(id: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.deleteEmployeeSignature(token, id);
    revalidatePath("/signatures");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

/** Renders an unsaved team signature; nothing is stored. */
export async function previewEmployeeSignatureAction(input: EmployeeSignatureInput): Promise<ActionResult<{ signature: EmployeeSignature }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    return { ok: true, signature: await api.previewEmployeeSignature(token, input) };
  } catch (error) {
    return toFailure(error);
  }
}

/** Renders unsaved signature settings; nothing is stored or sent. */
export async function signaturePreviewAction(
  agentId: string,
  brand: Partial<SignatureProfile>,
): Promise<ActionResult<{ preview: SignaturePreview }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    return { ok: true, preview: await api.signaturePreview(token, { agentId, brand }) };
  } catch (error) {
    return toFailure(error);
  }
}

export async function updateReplySettingsAction(input: ReplySettingsInput): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.updateReplySettings(token, input);
    revalidatePath("/ai/settings");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function counterOfferAction(
  id: string,
  targetTotalEur: number | null,
  note: string,
): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.counterOffer(token, id, { targetTotalEur, note: note.trim() || null });
    revalidatePath("/ai", "layout");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function startEstimateForEmailAction(emailId: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.startEstimateForEmail(token, emailId);
    revalidatePath(`/ai/emails/${emailId}`);
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function updateEstimateSettingsAction(
  bufferPercent: number,
  catalog: PriceCatalogEntry[],
): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.updateEstimateSettings(token, bufferPercent, catalog);
    revalidatePath("/ai/settings");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function requestBriefsAction(vorgangId: string, kinds: BriefKind[]): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.requestBriefs(token, vorgangId, kinds);
    revalidatePath(`/ai/vorgaenge/${vorgangId}`);
    revalidatePath("/ai/vorgaenge");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function goLiveCheckAction(url: string, workflowId?: string | null): Promise<ActionResult<{ check: GoLiveCheck }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const check = await api.goLiveCheck(token, url, workflowId);
    revalidatePath("/ai/vorgaenge");
    if (workflowId) revalidatePath(`/ai/vorgaenge/${workflowId}`);
    return { ok: true, check };
  } catch (error) {
    return toFailure(error);
  }
}

export async function suiteAction(vorgangId: string, action: SuiteAction, recipientEmail?: string | null): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.suiteAction(token, vorgangId, action, recipientEmail);
    revalidatePath(`/ai/vorgaenge/${vorgangId}`);
    revalidatePath("/ai/vorgaenge");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function createManualVorgangAction(intake: SiteIntake): Promise<ActionResult<{ id: string }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const created = await api.createManualVorgang(token, intake);
    revalidatePath("/ai/vorgaenge");
    return { ok: true, id: created.id };
  } catch (error) {
    return toFailure(error);
  }
}

export async function buildSiteAction(vorgangId: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.buildSite(token, vorgangId);
    revalidatePath(`/ai/vorgaenge/${vorgangId}`);
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function publishSiteAction(vorgangId: string, published: boolean): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.publishSite(token, vorgangId, published);
    revalidatePath(`/ai/vorgaenge/${vorgangId}`);
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function updateEstimateRatesAction(pricingMode: "flat" | "hourly", rates: Record<string, number>): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.updateEstimateRates(token, pricingMode, rates);
    revalidatePath("/ai/settings");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

async function tenderAction<T extends object>(run: (token: string) => Promise<T>, paths: string[]): Promise<ActionResult<T>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const result = await run(token);
    for (const path of paths) revalidatePath(path);
    return { ok: true, ...result };
  } catch (error) {
    return toFailure(error);
  }
}

export async function addTenderAction(input: TenderManualInput) {
  return tenderAction((token) => api.addTender(token, input), ["/ai/ausschreibungen"]);
}

export async function fetchTendersAction(days?: number) {
  return tenderAction(async (token) => {
    await api.fetchTenders(token, days);
    return {};
  }, ["/ai/ausschreibungen"]);
}

export async function searchTendersAction(text: string | null, days: number) {
  return tenderAction(async (token) => api.searchTenders(token, text, days), []);
}

export async function importTendersAction(numbers: string[]) {
  return tenderAction(async (token) => api.importTenders(token, numbers), ["/ai/ausschreibungen"]);
}

export async function rescoreTenderAction(id: string) {
  return tenderAction(async (token) => {
    await api.rescoreTender(token, id);
    return {};
  }, [`/ai/ausschreibungen/${id}`]);
}

export async function setTenderStatusAction(id: string, status: TenderStatus, reason?: string | null) {
  return tenderAction(async (token) => {
    await api.setTenderStatus(token, id, status, reason);
    return {};
  }, [`/ai/ausschreibungen/${id}`, "/ai/ausschreibungen"]);
}

export async function tenderToVorgangAction(id: string) {
  return tenderAction((token) => api.tenderToVorgang(token, id), [`/ai/ausschreibungen/${id}`, "/ai/vorgaenge"]);
}

export async function saveTenderSettingsAction(settings: TenderSettings) {
  return tenderAction(async (token) => {
    await api.saveTenderSettings(token, settings);
    return {};
  }, ["/ai/ausschreibungen"]);
}

export async function saveAgentNamesAction(names: Record<string, string>): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.saveAgentNames(token, names);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function pairWhatsAppAction(): Promise<ActionResult<{ pairing: PairingCode }>> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    const pairing = await api.pairWhatsApp(token);
    return { ok: true, pairing };
  } catch (error) {
    return toFailure(error);
  }
}

export async function sendWhatsAppTestAction(): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.sendWhatsAppTest(token);
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function devAction(workflowId: string, action: "start" | "setup" | "refresh"): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.devAction(token, workflowId, action);
    revalidatePath("/ai/entwicklung");
    revalidatePath(`/ai/entwicklung/${workflowId}`);
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function devCommentAction(workflowId: string, text: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.devComment(token, workflowId, text);
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function devMergeAction(workflowId: string): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await api.devMerge(token, workflowId);
    revalidatePath(`/ai/entwicklung/${workflowId}`);
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function saveSeoSettingsAction(projectId: string, input: SeoSettingsInput) {
  return tenderAction(async (token) => {
    await api.saveSeoSettings(token, projectId, input);
    return {};
  }, [`/ai/seo/${projectId}`, "/ai/seo"]);
}

export async function startSeoAuditAction(projectId: string) {
  return tenderAction(async (token) => {
    await api.startSeoAudit(token, projectId);
    return {};
  }, [`/ai/seo/${projectId}`, "/ai/seo"]);
}

export async function requestSeoFixAction(projectId: string, auditId: string, position: number) {
  return tenderAction(async (token) => ({ issue: await api.requestSeoFix(token, projectId, auditId, position) }), [`/ai/seo/${projectId}`]);
}

const seoPath = (projectId: string, tab: string) => [`/ai/seo/${projectId}/${tab}`];

export async function addSeoKeywordsAction(projectId: string, queries: string[]) {
  return tenderAction(async (token) => api.addSeoKeywords(token, projectId, queries), seoPath(projectId, "keywords"));
}

export async function deleteSeoKeywordAction(projectId: string, keywordId: string) {
  return tenderAction(async (token) => {
    await api.deleteSeoKeyword(token, projectId, keywordId);
    return {};
  }, seoPath(projectId, "keywords"));
}

export async function addSeoPromptAction(projectId: string, prompt: string) {
  return tenderAction(async (token) => api.addSeoPrompt(token, projectId, prompt), seoPath(projectId, "ki"));
}

export async function deleteSeoPromptAction(projectId: string, promptId: string) {
  return tenderAction(async (token) => {
    await api.deleteSeoPrompt(token, projectId, promptId);
    return {};
  }, seoPath(projectId, "ki"));
}

export async function saveSeoBrandAction(projectId: string, brandTerms: string) {
  return tenderAction(async (token) => api.saveSeoBrand(token, projectId, brandTerms), seoPath(projectId, "ki"));
}

export async function runSeoAiAction(projectId: string) {
  return tenderAction(async (token) => api.runSeoAi(token, projectId), seoPath(projectId, "ki"));
}

export async function connectGoogleAction(input: { mode?: "agency" | "customer"; projectId?: string; integrations?: string[]; connectionId?: string; returnPath?: string }) {
  return tenderAction(async (token) => api.connectGoogle(token, input), []);
}

const googlePaths = (projectId?: string) => (projectId ? ["/ai/connections", `/ai/seo/${projectId}/einrichtung`] : ["/ai/connections"]);

export async function checkGoogleConnectionAction(id: string, projectId?: string) {
  return tenderAction(async (token) => ({ connection: await api.checkGoogleConnection(token, id) }), googlePaths(projectId));
}

export async function disconnectGoogleAction(id: string, projectId?: string) {
  return tenderAction(async (token) => {
    await api.disconnectGoogle(token, id);
    return {};
  }, googlePaths(projectId));
}

export async function scanSeoSetupAction(projectId: string) {
  return tenderAction(async (token) => ({ setup: await api.scanSeoSetup(token, projectId) }), seoPath(projectId, "einrichtung"));
}

export async function bindSeoResourceAction(projectId: string, kind: string, externalId: string, connectionId: string) {
  return tenderAction(async (token) => ({ setup: await api.bindSeoResource(token, projectId, { kind, externalId, connectionId }) }), seoPath(projectId, "einrichtung"));
}

export async function unbindSeoResourceAction(projectId: string, bindingId: string) {
  return tenderAction(async (token) => ({ setup: await api.unbindSeoResource(token, projectId, bindingId) }), seoPath(projectId, "einrichtung"));
}

export async function seoSetupAccountsAction(projectId: string, connectionId: string) {
  return tenderAction(async (token) => ({ accounts: await api.seoSetupAccounts(token, projectId, connectionId) }), []);
}

export async function planSeoSetupAction(projectId: string, input: { connectionId: string; ga4Account?: string; gtmAccount?: string }) {
  return tenderAction(async (token) => await api.planSeoSetup(token, projectId, input), seoPath(projectId, "einrichtung"));
}

export async function approveSeoSetupAction(projectId: string, runId: string, planHash: string) {
  return tenderAction(async (token) => await api.approveSeoSetup(token, projectId, runId, planHash), seoPath(projectId, "einrichtung"));
}

export async function executeSeoSetupAction(projectId: string, runId: string) {
  return tenderAction(async (token) => await api.executeSeoSetup(token, projectId, runId), seoPath(projectId, "einrichtung"));
}

export async function confirmSeoSetupStepAction(projectId: string, runId: string, code: string) {
  return tenderAction(async (token) => await api.confirmSeoSetupStep(token, projectId, runId, code), seoPath(projectId, "einrichtung"));
}

export async function cancelSeoSetupAction(projectId: string, runId: string) {
  return tenderAction(async (token) => await api.cancelSeoSetup(token, projectId, runId), seoPath(projectId, "einrichtung"));
}

export async function connectSeoGbpAction(projectId: string) {
  return tenderAction(async (token) => api.connectSeoGbp(token, projectId), []);
}

export async function saveSeoGbpLocationAction(projectId: string, account: string, location: string) {
  return tenderAction(async (token) => api.saveSeoGbpLocation(token, projectId, account, location), seoPath(projectId, "profil"));
}

export async function disconnectSeoGbpAction(projectId: string) {
  return tenderAction(async (token) => {
    await api.disconnectSeoGbp(token, projectId);
    return {};
  }, seoPath(projectId, "profil"));
}

export async function draftSeoReviewReplyAction(projectId: string, review: { reviewName: string; reviewer: string; stars: number; comment?: string | null }) {
  return tenderAction(async (token) => api.draftSeoReviewReply(token, projectId, review), []);
}

export async function replySeoReviewAction(projectId: string, reviewName: string, comment: string) {
  return tenderAction(async (token) => api.replySeoReview(token, projectId, reviewName, comment), seoPath(projectId, "profil"));
}

export async function draftSeoGbpPostAction(projectId: string, topic: string) {
  return tenderAction(async (token) => api.draftSeoGbpPost(token, projectId, topic), []);
}

export async function publishSeoGbpPostAction(projectId: string, summary: string, url: string | null) {
  return tenderAction(async (token) => api.publishSeoGbpPost(token, projectId, summary, url), seoPath(projectId, "profil"));
}

export async function createSeoContentAction(projectId: string, input: SeoContentInput) {
  return tenderAction(async (token) => api.createSeoContent(token, projectId, input), seoPath(projectId, "inhalte"));
}

export async function saveSeoContentAction(projectId: string, draftId: string, markdown: string) {
  return tenderAction(async (token) => api.saveSeoContent(token, projectId, draftId, markdown), seoPath(projectId, "inhalte"));
}

export async function orderSeoContentAction(projectId: string, draftId: string) {
  return tenderAction(async (token) => api.orderSeoContent(token, projectId, draftId), seoPath(projectId, "inhalte"));
}

export async function deleteSeoContentAction(projectId: string, draftId: string) {
  return tenderAction(async (token) => {
    await api.deleteSeoContent(token, projectId, draftId);
    return {};
  }, seoPath(projectId, "inhalte"));
}

const DOSSIER = "/ai/ausschreibungen/unterlagen";

export async function saveTenderCompanyAction(company: TenderCompany) {
  return tenderAction(async (token) => {
    await api.saveTenderCompany(token, company);
    return {};
  }, [DOSSIER]);
}

export async function referenceCandidatesAction() {
  return tenderAction(async (token) => ({ items: (await api.referenceCandidates(token)).items }), []);
}

export async function importReferenceAction(sourceType: string, sourceRef: string) {
  return tenderAction(async (token) => ({ reference: await api.importReference(token, sourceType, sourceRef) }), [DOSSIER]);
}

export async function saveReferenceAction(id: string | null, input: TenderReferenceInput) {
  return tenderAction(
    async (token) => ({ reference: id ? await api.updateReference(token, id, input) : await api.createReference(token, input) }),
    [DOSSIER],
  );
}

export async function updateTenderDocumentAction(id: string, input: { title: string; validUntil?: string | null; archived: boolean }) {
  return tenderAction(async (token) => ({ document: await api.updateTenderDocument(token, id, input) }), [DOSSIER]);
}

export async function tenderProposalAction(id: string) {
  return tenderAction(async (token) => {
    await api.tenderProposal(token, id);
    return {};
  }, [`/ai/ausschreibungen/${id}`]);
}

type ProjectRun = (token: string) => Promise<unknown>;

async function projectAction(workflowId: string, run: ProjectRun): Promise<ActionResult> {
  const token = await getSessionToken();
  if (!token) return noSession();

  try {
    await run(token);
    revalidatePath(`/ai/projekte/${workflowId}`);
    revalidatePath("/ai/projekte");
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

export async function createProjectPlanAction(workflowId: string, startDate: string | null) {
  return projectAction(workflowId, (token) => api.createProjectPlan(token, workflowId, startDate));
}

export async function addMilestoneAction(workflowId: string, title: string, dueDate: string | null) {
  return projectAction(workflowId, (token) => api.addMilestone(token, workflowId, title, dueDate));
}

export async function updateMilestoneAction(workflowId: string, id: string, input: { title?: string; dueDate?: string | null; status?: string }) {
  return projectAction(workflowId, (token) => api.updateMilestone(token, workflowId, id, input));
}

export async function draftCustomerUpdateAction(workflowId: string, input: { channel: string; recipient: string; recipientName: string | null }) {
  return projectAction(workflowId, (token) => api.draftCustomerUpdate(token, workflowId, input));
}

export async function editCustomerUpdateAction(workflowId: string, id: string, body: string) {
  return projectAction(workflowId, (token) => api.editCustomerUpdate(token, workflowId, id, body));
}

export async function sendCustomerUpdateAction(workflowId: string, id: string) {
  return projectAction(workflowId, (token) => api.sendCustomerUpdate(token, workflowId, id));
}

export async function rejectCustomerUpdateAction(workflowId: string, id: string) {
  return projectAction(workflowId, (token) => api.rejectCustomerUpdate(token, workflowId, id));
}

export async function devRunsAction(workflowId: string) {
  return tenderAction(async (token) => api.devRuns(token, workflowId), []);
}

export async function devStopAction(workflowId: string) {
  return tenderAction(async (token) => api.devStop(token, workflowId), [`/ai/entwicklung/${workflowId}`]);
}

export async function devStartAction(workflowId: string, kind: "website" | "software") {
  return tenderAction(async (token) => {
    await api.devStart(token, workflowId, kind);
    return {};
  }, ["/ai/entwicklung", `/ai/entwicklung/${workflowId}`]);
}

export async function devBrandingAction(workflowId: string, action: "approve" | "redo") {
  return tenderAction(async (token) => {
    await api.devBranding(token, workflowId, action);
    return {};
  }, [`/ai/entwicklung/${workflowId}`]);
}
