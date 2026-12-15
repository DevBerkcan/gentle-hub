"use client";

import Link from "next/link";
import { bindSeoResourceAction, scanSeoSetupAction, unbindSeoResourceAction } from "@/app/actions";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { GoogleStatus, SeoSetup, SeoSetupIntegration, SeoSetupRun } from "@/lib/types";
import { SeoSetupRunPanel } from "@/components/ai/seo/seo-setup-run";
import { GOOGLE_NOTICE, GoogleConnectionRow, useGoogleActions } from "@/components/ai/google-connections";

const STATE: Record<SeoSetupIntegration["state"], { label: string; className: string }> = {
  connected: { label: "Verbunden", className: "bg-emerald-50 text-emerald-700" },
  found: { label: "Vorhanden", className: "bg-sky-50 text-sky-800" },
  no_access: { label: "Kein Zugriff", className: "bg-amber-50 text-amber-800" },
  reconnect: { label: "Neu verbinden", className: "bg-amber-50 text-amber-800" },
  warning: { label: "Prüfen", className: "bg-amber-50 text-amber-800" },
  error: { label: "Fehler", className: "bg-rose-50 text-rose-700" },
  missing: { label: "Fehlt", className: "bg-rose-50 text-rose-700" },
  not_connected: { label: "Nicht verbunden", className: "bg-surface-2 text-muted" },
  unknown: { label: "Nicht geprüft", className: "bg-surface-2 text-muted" },
};

const KIND_ORDER = ["search_console", "analytics", "tag_manager", "business_profile", "consent", "clarity"];

type Props = { setup: SeoSetup; google: GoogleStatus; run: SeoSetupRun | null; status?: string };

export function SeoSetupView({ setup, google, run, status }: Props) {
  const actions = useGoogleActions();
  const returnPath = `/ai/seo/${setup.projectId}/einrichtung`;
  const notice = status ? GOOGLE_NOTICE[status] : undefined;
  const tracking = setup.tracking;
  const integrations = [...setup.integrations].sort((a, b) => KIND_ORDER.indexOf(a.key) - KIND_ORDER.indexOf(b.key));
  const customer = setup.connections.filter((c) => c.mode === "customer");
  const agency = setup.connections.filter((c) => c.mode === "agency");

  return (
    <div className="flex flex-col gap-5">
      {notice && <p className={cn("rounded-[8px] px-3 py-2 text-[12px]", notice.ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700")}>{notice.text}</p>}
      {actions.error && <p className="rounded-[8px] bg-rose-50 px-3 py-2 text-[12px] text-rose-700">{actions.error}</p>}

      <section className="card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="text-[12.5px] font-semibold text-ink">{setup.siteUrl ?? "Keine Website hinterlegt"}</p>
          <p className="text-[11px] text-muted">
            {setup.scannedAt ? `Zuletzt analysiert ${formatDateTime(setup.scannedAt)}` : "Noch nicht analysiert"} · erkennt Tracking, Consent-Banner,
            Kontaktwege und vorhandene Google-Ressourcen. Ändert nichts.
          </p>
        </div>
        <button type="button" className="btn btn-primary" disabled={actions.pending || !setup.siteUrl} onClick={() => actions.act(() => scanSeoSetupAction(setup.projectId))}>
          {actions.pending ? "Analysiert …" : setup.scannedAt ? "Erneut analysieren" : "Website analysieren"}
        </button>
      </section>

      <SeoSetupRunPanel
        projectId={setup.projectId}
        run={run}
        connections={setup.connections}
        google={google}
        scanned={Boolean(setup.scannedAt)}
        returnPath={returnPath}
      />

      {setup.tasks.length > 0 && (
        <section className="flex flex-col gap-2" aria-labelledby="setup-tasks">
          <h2 id="setup-tasks" className="text-[11px] font-semibold uppercase tracking-wide text-subtle">
            Offene Schritte ({setup.tasks.length})
          </h2>
          <ul className="card flex flex-col divide-y divide-line px-4">
            {setup.tasks.map((task) => (
              <li key={task.code} className="flex flex-wrap items-start justify-between gap-2 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
                    {task.title}
                    <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-muted">{task.owner}</span>
                  </p>
                  <p className="text-[11.5px] text-muted">{task.detail}</p>
                </div>
                {task.link ? (
                  <a href={task.link} target="_blank" rel="noopener noreferrer" className="btn shrink-0">
                    {task.linkLabel ?? "Öffnen"}
                  </a>
                ) : task.code === "google_connect" && google.configured ? (
                  <button type="button" className="btn shrink-0" disabled={actions.pending} onClick={() => actions.connect({ mode: "customer", projectId: setup.projectId, returnPath })}>
                    Kundenkonto verbinden
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-2" aria-labelledby="setup-integrations">
        <h2 id="setup-integrations" className="text-[11px] font-semibold uppercase tracking-wide text-subtle">
          Integrationen
        </h2>
        <ul className="card flex flex-col divide-y divide-line px-4">
          {integrations.map((integration) => {
            const style = STATE[integration.state] ?? STATE.unknown;
            return (
              <li key={integration.key} className="flex flex-col gap-2 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
                    {integration.label}
                    <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", style.className)}>{style.label}</span>
                  </p>
                  {integration.bound?.id && (
                    <button
                      type="button"
                      className="btn"
                      disabled={actions.pending}
                      onClick={() => actions.act(() => unbindSeoResourceAction(setup.projectId, integration.bound!.id!))}
                    >
                      Zuordnung lösen
                    </button>
                  )}
                </div>
                <p className="text-[11.5px] text-muted">
                  {integration.bound ? (
                    <>
                      <span className="font-medium text-ink">{integration.bound.label ?? integration.bound.externalId}</span>
                      {integration.bound.detail ? ` · ${integration.bound.detail}` : ""} · {integration.detail}
                    </>
                  ) : (
                    integration.detail
                  )}
                </p>
                {integration.candidates.length > 0 && (
                  <ul className="flex flex-col gap-1.5">
                    {integration.candidates.map((candidate) => (
                      <li key={`${candidate.externalId}-${candidate.connectionId}`} className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] bg-surface-2 px-3 py-2">
                        <div className="min-w-0">
                          <p className="text-[12px] font-semibold text-ink">
                            {candidate.label}
                            {candidate.detail ? <span className="font-normal text-muted"> · {candidate.detail}</span> : null}
                          </p>
                          <p className="text-[11px] text-muted">
                            {candidate.reason} · sichtbar für {candidate.connectionEmail ?? "Google-Konto"}
                          </p>
                        </div>
                        <button
                          type="button"
                          className="btn shrink-0"
                          disabled={actions.pending}
                          onClick={() => actions.act(() => bindSeoResourceAction(setup.projectId, candidate.kind, candidate.externalId, candidate.connectionId))}
                        >
                          {integration.bound ? "Stattdessen übernehmen" : "Übernehmen"}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card flex flex-col gap-2 px-4 py-3" aria-labelledby="setup-google">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="setup-google" className="text-[11px] font-semibold uppercase tracking-wide text-subtle">
            Google-Konten für diesen Kunden
          </h2>
          {google.configured && (
            <button type="button" className="btn" disabled={actions.pending} onClick={() => actions.connect({ mode: "customer", projectId: setup.projectId, returnPath })}>
              Kundenkonto verbinden
            </button>
          )}
        </div>
        <p className="text-[11.5px] text-muted">
          Das Agenturkonto gilt für alle Kunden, die Gentle Group Zugriff gegeben haben (
          <Link href="/ai/connections" className="font-semibold text-accent hover:underline">
            Verbindungen
          </Link>
          ). Ein Kundenkonto gilt nur für diesen Kunden.
        </p>
        {customer.length + agency.length === 0 ? (
          <p className="text-[12px] text-muted">Kein Google-Konto verbunden.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {customer.map((connection) => (
              <GoogleConnectionRow key={connection.id} connection={connection} google={google} projectId={setup.projectId} returnPath={returnPath} canManage actions={actions} />
            ))}
            {agency.map((connection) => (
              <GoogleConnectionRow key={connection.id} connection={connection} google={google} returnPath={returnPath} canManage={false} actions={actions} />
            ))}
          </ul>
        )}
        {setup.connectionErrors.map((c) =>
          Object.entries(c.errors).map(([key, message]) => (
            <p key={`${c.connectionId}-${key}`} className="text-[11px] text-rose-700">
              {c.email}: {message}
            </p>
          )),
        )}
      </section>

      {tracking && (
        <section className="flex flex-col gap-2" aria-labelledby="setup-site">
          <h2 id="setup-site" className="text-[11px] font-semibold uppercase tracking-wide text-subtle">
            Auf der Website erkannt
          </h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <Facts
              title="Tracking und Consent"
              rows={[
                ["GA4", tracking.ga4.join(", ")],
                ["Tag Manager", tracking.gtm.join(", ")],
                ["Universal Analytics (alt)", tracking.universalAnalytics.join(", ")],
                ["Google Ads", tracking.googleAds.join(", ")],
                ["Clarity", tracking.clarity.join(", ")],
                ["Meta-Pixel", tracking.metaPixel.join(", ")],
                ["Bing UET", tracking.bingUet.join(", ")],
                ["Weitere", tracking.other.join(", ")],
                ["Consent-Banner", tracking.consentTools.join(", ") || "keins erkannt"],
                ["Consent Mode (Standard im HTML)", tracking.consentModeDefault ? "ja" : "nein"],
              ]}
            />
            <Facts
              title="Kontaktwege und Conversions"
              rows={[
                ["Telefon", tracking.phones.join(", ")],
                ["E-Mail", tracking.emails.join(", ")],
                ["WhatsApp", tracking.whatsApp ? "ja" : ""],
                ["Formulare", tracking.forms > 0 ? String(tracking.forms) : ""],
                ["Terminbuchung", tracking.booking.join(", ")],
                ["Newsletter", tracking.newsletter.join(", ")],
                ["Shop", tracking.shop.join(", ")],
                ["Downloads", tracking.downloads > 0 ? String(tracking.downloads) : ""],
              ]}
            />
          </div>
          <p className="text-[11px] text-subtle">
            Geprüfte Seiten: {tracking.pages.join(", ")}. Erkannt wird, was im HTML steht; ob Tags erst nach der Einwilligung laden, prüft später der
            Browser-Test.
          </p>
          {setup.fetchErrors.map((e) => (
            <p key={e} className="text-[11px] text-rose-700">
              {e}
            </p>
          ))}
        </section>
      )}
    </div>
  );
}

function Facts({ title, rows }: { title: string; rows: [string, string][] }) {
  const shown = rows.filter(([, value]) => value);
  return (
    <div className="card px-4 py-3">
      <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-subtle">{title}</p>
      {shown.length === 0 ? (
        <p className="text-[12px] text-muted">Nichts erkannt.</p>
      ) : (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12px]">
          {shown.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd className="min-w-0 break-words font-medium text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
