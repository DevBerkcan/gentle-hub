"use client";

import { useState, useTransition } from "react";
import {
  approveSeoSetupAction,
  cancelSeoSetupAction,
  confirmSeoSetupStepAction,
  executeSeoSetupAction,
  planSeoSetupAction,
  seoSetupAccountsAction,
} from "@/app/actions";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import type { GoogleConnection, GoogleStatus, SeoSetupAccounts, SeoSetupRun, SeoSetupStep } from "@/lib/types";
import { useGoogleActions } from "@/components/ai/google-connections";

const RUN_STATUS: Record<SeoSetupRun["status"], { label: string; className: string }> = {
  planned: { label: "Wartet auf Freigabe", className: "bg-amber-50 text-amber-800" },
  approved: { label: "Freigegeben", className: "bg-sky-50 text-sky-800" },
  running: { label: "Läuft", className: "bg-sky-50 text-sky-800" },
  waiting: { label: "Wartet auf Schritt", className: "bg-amber-50 text-amber-800" },
  done: { label: "Abgeschlossen", className: "bg-emerald-50 text-emerald-700" },
  failed: { label: "Fehler", className: "bg-rose-50 text-rose-700" },
  cancelled: { label: "Verworfen", className: "bg-surface-2 text-muted" },
};

const STEP_STATUS: Record<SeoSetupStep["status"], { label: string; className: string }> = {
  pending: { label: "Offen", className: "bg-surface-2 text-muted" },
  done: { label: "Erledigt", className: "bg-emerald-50 text-emerald-700" },
  skipped: { label: "Übersprungen", className: "bg-surface-2 text-muted" },
  waiting: { label: "Wartet", className: "bg-amber-50 text-amber-800" },
  failed: { label: "Fehler", className: "bg-rose-50 text-rose-700" },
};

const STEP_KIND: Record<SeoSetupStep["kind"], string> = {
  auto: "Zuordnung",
  google: "Google",
  github: "GitHub-Ticket",
  manual: "Manuell",
};

const INTEGRATION_LABEL: Record<string, string> = {
  site_verification: "Website-Bestätigung",
  search_console_write: "Search Console verwalten",
  analytics_edit: "Analytics verwalten",
  tag_manager_edit: "Tag Manager verwalten",
};

function issueUrl(step: SeoSetupStep): string | null {
  if (!step.resultJson) return null;
  try {
    const value = JSON.parse(step.resultJson) as { issueUrl?: string };
    return typeof value.issueUrl === "string" && value.issueUrl.startsWith("https://github.com/") ? value.issueUrl : null;
  } catch {
    return null;
  }
}

type Props = {
  projectId: string;
  run: SeoSetupRun | null;
  connections: GoogleConnection[];
  google: GoogleStatus;
  scanned: boolean;
  returnPath: string;
};

/** Onboarding O2: plan → approve → run step by step ("Kunde vollständig einrichten"). */
export function SeoSetupRunPanel({ projectId, run, connections, google, scanned, returnPath }: Props) {
  const actions = useGoogleActions();
  const usable = connections.filter((c) => c.status === "active" || c.status === "error");
  const [connectionId, setConnectionId] = useState(usable[0]?.id ?? "");
  const [accounts, setAccounts] = useState<SeoSetupAccounts | null>(null);
  const [ga4Account, setGa4Account] = useState("");
  const [gtmAccount, setGtmAccount] = useState("");
  const [loading, startLoading] = useTransition();
  const [replanning, setReplanning] = useState(false);
  const open = run && run.status !== "done" && run.status !== "cancelled";
  const busy = actions.pending || loading;

  function loadAccounts(id: string) {
    setAccounts(null);
    if (!id) return;
    startLoading(async () => {
      const result = await seoSetupAccountsAction(projectId, id);
      if (result.ok) {
        setAccounts(result.accounts);
        setGa4Account(result.accounts.analytics[0]?.id ?? "");
        setGtmAccount(result.accounts.tagManager[0]?.id ?? "");
      }
    });
  }

  const planner = (
    <div className="flex flex-col gap-3">
      {!scanned ? (
        <p className="text-[11.5px] text-muted">Zuerst „Website analysieren“: Der Plan beruht auf dem aktuellen Stand von Website und Google-Konten.</p>
      ) : usable.length === 0 ? (
        <p className="text-[11.5px] text-muted">
          {google.configured ? "Zuerst ein Google-Konto verbinden (Agentur oder Kunde)." : "Google-OAuth ist noch nicht eingerichtet."}
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex min-w-[220px] flex-col gap-1 text-[11px] font-semibold text-subtle">
              Google-Konto
              <select
                className="input"
                value={connectionId}
                onChange={(event) => {
                  setConnectionId(event.target.value);
                  setAccounts(null);
                }}
              >
                {usable.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.email ?? "Google-Konto"} ({c.mode === "agency" ? "Agentur" : "Kunde"})
                  </option>
                ))}
              </select>
            </label>
            {!accounts && (
              <button type="button" className="btn" disabled={busy || !connectionId} onClick={() => loadAccounts(connectionId)}>
                {loading ? "Lädt …" : "Konten laden"}
              </button>
            )}
          </div>
          {accounts && (
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex min-w-[220px] flex-col gap-1 text-[11px] font-semibold text-subtle">
                Analytics-Konto (für neue Property)
                <select className="input" value={ga4Account} onChange={(event) => setGa4Account(event.target.value)}>
                  <option value="">Keins – nicht anlegen</option>
                  {accounts.analytics.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex min-w-[220px] flex-col gap-1 text-[11px] font-semibold text-subtle">
                Tag-Manager-Konto (für neuen Container)
                <select className="input" value={gtmAccount} onChange={(event) => setGtmAccount(event.target.value)}>
                  <option value="">Keins – nicht anlegen</option>
                  {accounts.tagManager.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy}
                onClick={() =>
                  actions.act(async () => {
                    const result = await planSeoSetupAction(projectId, {
                      connectionId,
                      ga4Account: ga4Account || undefined,
                      gtmAccount: gtmAccount || undefined,
                    });
                    if (result.ok) setReplanning(false);
                    return result;
                  })
                }
              >
                Plan erstellen
              </button>
            </div>
          )}
          {accounts && Object.values(accounts.errors).length > 0 && (
            <p className="text-[11px] text-rose-700">{Object.values(accounts.errors).join(" · ")}</p>
          )}
          <p className="text-[11px] text-muted">
            Erstellt nur einen Plan. In Google wird erst nach deiner Freigabe etwas angelegt; vorhandene Properties und Container werden übernommen statt doppelt angelegt.
          </p>
        </>
      )}
    </div>
  );

  return (
    <section className="flex flex-col gap-2" aria-labelledby="setup-run">
      <h2 id="setup-run" className="text-[11px] font-semibold uppercase tracking-wide text-subtle">
        Kunde vollständig einrichten
      </h2>
      <div className="card flex flex-col gap-3 px-4 py-3">
        {actions.error && <p className="rounded-[8px] bg-rose-50 px-3 py-2 text-[12px] text-rose-700">{actions.error}</p>}

        {!run || run.status === "cancelled" || replanning ? (
          planner
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
                  Einrichtungsplan
                  <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", RUN_STATUS[run.status].className)}>{RUN_STATUS[run.status].label}</span>
                </p>
                <p className="text-[11px] text-muted">
                  {run.connection?.email ?? "Google-Konto"} · erstellt {formatDateTime(run.createdAt)}
                  {run.approvedBy && run.approvedAt ? ` · freigegeben von ${run.approvedBy} am ${formatDateTime(run.approvedAt)}` : ""}
                  {run.completedAt ? ` · abgeschlossen ${formatDateTime(run.completedAt)}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {run.status === "planned" && run.missingIntegrations.length === 0 && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={busy}
                    onClick={() => actions.act(() => approveSeoSetupAction(projectId, run.id, run.planHash))}
                  >
                    Plan freigeben
                  </button>
                )}
                {run.status === "planned" && run.missingIntegrations.length > 0 && run.connection && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={busy}
                    onClick={() => actions.connect({ connectionId: run.connection!.id, integrations: run.missingIntegrations, returnPath })}
                  >
                    Rechte erweitern
                  </button>
                )}
                {(run.status === "approved" || run.status === "waiting" || run.status === "failed") && (
                  <button type="button" className="btn btn-primary" disabled={busy} onClick={() => actions.act(() => executeSeoSetupAction(projectId, run.id))}>
                    {actions.pending ? "Führt aus …" : run.status === "approved" ? "Ausführen" : "Weiter ausführen"}
                  </button>
                )}
                {open && run.status !== "running" && (
                  <button type="button" className="btn" disabled={busy} onClick={() => actions.act(() => cancelSeoSetupAction(projectId, run.id))}>
                    {run.status === "planned" ? "Verwerfen" : "Abbrechen"}
                  </button>
                )}
                {run.status === "done" && (
                  <button type="button" className="btn" disabled={busy} onClick={() => setReplanning(true)}>
                    Neu planen
                  </button>
                )}
              </div>
            </div>

            {run.status === "planned" && run.missingIntegrations.length > 0 && (
              <p className="rounded-[8px] bg-amber-50 px-3 py-2 text-[11.5px] text-amber-800">
                Dem Google-Konto fehlen Schreibrechte: {run.missingIntegrations.map((i) => INTEGRATION_LABEL[i] ?? i).join(", ")}. Nach „Rechte erweitern“
                kann der Plan freigegeben werden.
              </p>
            )}
            {run.status === "planned" && run.missingIntegrations.length === 0 && (
              <p className="rounded-[8px] bg-sky-50 px-3 py-2 text-[11.5px] text-sky-900">
                Mit der Freigabe darf GentleHub genau diese Schritte im Google-Konto {run.connection?.email ?? ""} ausführen. DNS-Einträge, Nutzungsbedingungen,
                Zugriffsrechte und Consent bleiben bei euch; diese Schritte pausieren den Ablauf.
              </p>
            )}
            {run.lastError && <p className="rounded-[8px] bg-rose-50 px-3 py-2 text-[11.5px] text-rose-700">{run.lastError}</p>}

            <ol className="flex flex-col divide-y divide-line">
              {run.steps.map((step, index) => {
                const status = STEP_STATUS[step.status];
                const link = issueUrl(step);
                const canConfirm = step.kind === "manual" && (step.status === "waiting" || step.status === "pending") && run.status !== "planned" && open;
                return (
                  <li key={step.code} className="flex flex-wrap items-start justify-between gap-2 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-[12.5px] font-semibold text-ink">
                        <span className="text-subtle">{index + 1}.</span>
                        {step.title}
                        <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-muted">{STEP_KIND[step.kind]}</span>
                        <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", status.className)}>{status.label}</span>
                      </p>
                      {step.detail && <p className="break-words text-[11.5px] text-muted">{step.detail}</p>}
                      {step.error && <p className={cn("text-[11.5px]", step.status === "failed" ? "text-rose-700" : "text-muted")}>{step.error}</p>}
                    </div>
                    <div className="flex shrink-0 gap-2">
                      {link && (
                        <a href={link} target="_blank" rel="noopener noreferrer" className="btn">
                          Ticket öffnen
                        </a>
                      )}
                      {canConfirm && (
                        <button type="button" className="btn" disabled={busy} onClick={() => actions.act(() => confirmSeoSetupStepAction(projectId, run.id, step.code))}>
                          Erledigt
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
            {run.steps.length === 0 && <p className="text-[11.5px] text-muted">Nichts zu tun: alles ist eingerichtet und zugeordnet.</p>}
          </>
        )}
      </div>
    </section>
  );
}
