"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { checkGoogleConnectionAction, connectGoogleAction, disconnectGoogleAction } from "@/app/actions";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { GoogleConnection, GoogleStatus } from "@/lib/types";

export const GOOGLE_NOTICE: Record<string, { text: string; ok: boolean }> = {
  connected: { text: "Google verbunden.", ok: true },
  partial: { text: "Google verbunden, aber nicht alle Berechtigungen wurden erteilt. Bei Bedarf erneut verbinden und alle Häkchen setzen.", ok: false },
  denied: { text: "Die Freigabe bei Google wurde abgebrochen.", ok: false },
  expired: { text: "Der Anmeldelink ist abgelaufen oder wurde schon benutzt. Bitte erneut verbinden.", ok: false },
  wrong_user: { text: "Die Google-Freigabe wurde von einem anderen GentleHub-Nutzer gestartet und deshalb verworfen.", ok: false },
  no_refresh: { text: "Google hat keinen dauerhaften Zugang geliefert. Bitte unter myaccount.google.com den Zugriff von GentleHub entfernen und neu verbinden.", ok: false },
  failed: { text: "Die Verbindung mit Google ist fehlgeschlagen. Bitte erneut versuchen.", ok: false },
};

const STATUS_STYLE: Record<GoogleConnection["status"], { label: string; className: string }> = {
  active: { label: "Aktiv", className: "bg-emerald-50 text-emerald-700" },
  error: { label: "Fehler", className: "bg-rose-50 text-rose-700" },
  revoked: { label: "Neu verbinden", className: "bg-amber-50 text-amber-800" },
  disconnected: { label: "Getrennt", className: "bg-surface-2 text-muted" },
};

export function useGoogleActions() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function connect(input: Parameters<typeof connectGoogleAction>[0]) {
    setError(null);
    startTransition(async () => {
      const result = await connectGoogleAction(input);
      if (!result.ok) setError(result.error);
      else window.location.href = result.url;
    });
  }

  function act(action: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error ?? "Fehler");
      router.refresh();
    });
  }

  return { pending, error, connect, act };
}

/** One stored Google connection with its granted integrations and actions. */
export function GoogleConnectionRow({
  connection,
  google,
  projectId,
  returnPath,
  canManage,
  actions,
}: {
  connection: GoogleConnection;
  google: GoogleStatus;
  projectId?: string;
  returnPath: string;
  canManage: boolean;
  actions: ReturnType<typeof useGoogleActions>;
}) {
  const style = STATUS_STYLE[connection.status];
  const labels = new Map(google.integrations.map((i) => [i.key, i.label]));
  const write = google.integrations.filter((i) => i.write && !connection.integrations.includes(i.key));
  const [extend, setExtend] = useState<string[]>([]);

  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
            {connection.email ?? "Google-Konto"}
            <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", style.className)}>{style.label}</span>
            <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-muted">{connection.mode === "agency" ? "Agentur" : "Kunde"}</span>
          </p>
          <p className="text-[11px] text-muted">
            Verbunden am {formatDateTime(connection.createdAt)}
            {connection.createdBy ? ` von ${connection.createdBy}` : ""}
            {connection.lastCheckedAt ? ` · geprüft ${formatDateTime(connection.lastCheckedAt)}` : ""}
          </p>
        </div>
        {canManage && (
          <div className="flex flex-wrap gap-2">
            {connection.status === "revoked" ? (
              <button type="button" className="btn btn-primary" disabled={actions.pending} onClick={() => actions.connect({ connectionId: connection.id, returnPath })}>
                Google erneut verbinden
              </button>
            ) : (
              <button type="button" className="btn" disabled={actions.pending} onClick={() => actions.act(() => checkGoogleConnectionAction(connection.id, projectId))}>
                Prüfen
              </button>
            )}
            <button
              type="button"
              className="btn"
              disabled={actions.pending}
              onClick={() => {
                if (window.confirm("Verbindung trennen? Der Zugang wird bei Google widerrufen; zugeordnete Ressourcen sind danach nicht mehr lesbar.")) {
                  actions.act(() => disconnectGoogleAction(connection.id, projectId));
                }
              }}
            >
              Trennen
            </button>
          </div>
        )}
      </div>
      {connection.lastError && <p className="text-[11px] text-rose-700">{connection.lastError}</p>}
      <div className="flex flex-wrap gap-1">
        {connection.integrations.map((key) => (
          <span key={key} className="rounded-full bg-violet-50 px-2 py-0.5 text-[10.5px] font-medium text-violet-800">
            {labels.get(key) ?? key}
          </span>
        ))}
      </div>
      {canManage && connection.status !== "revoked" && write.length > 0 && (
        <details className="text-[11.5px]">
          <summary className="cursor-pointer font-semibold text-accent">Schreibrechte ergänzen (für die automatische Einrichtung)</summary>
          <div className="mt-2 flex flex-col gap-1">
            {write.map((i) => (
              <label key={i.key} className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={extend.includes(i.key)}
                  onChange={(e) => setExtend((list) => (e.target.checked ? [...list, i.key] : list.filter((k) => k !== i.key)))}
                />
                <span>
                  <span className="font-semibold text-ink">{i.label}</span> <span className="text-muted">– {i.purpose}</span>
                </span>
              </label>
            ))}
            <div>
              <button
                type="button"
                className="btn mt-1"
                disabled={actions.pending || extend.length === 0}
                onClick={() => actions.connect({ connectionId: connection.id, integrations: extend, returnPath })}
              >
                Bei Google freigeben
              </button>
            </div>
          </div>
        </details>
      )}
    </li>
  );
}

/** /ai/connections: the agency's Google account, used for every customer that gave Gentle Group access. */
export function GoogleAgencyPanel({ google, isOwner, status }: { google: GoogleStatus; isOwner: boolean; status?: string }) {
  const actions = useGoogleActions();
  const notice = status ? GOOGLE_NOTICE[status] : undefined;

  return (
    <section className="card flex flex-col gap-3 p-5" aria-labelledby="google-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="google-heading" className="text-[13.5px] font-semibold text-ink">
          Google (Agenturkonto)
        </h2>
        {google.configured && isOwner && (
          <button type="button" className="btn btn-primary" disabled={actions.pending} onClick={() => actions.connect({ mode: "agency", returnPath: "/ai/connections" })}>
            Google-Konto verbinden
          </button>
        )}
      </div>
      <p className="text-[12px] text-muted">
        Kunden geben diesem Konto Zugriff auf Search Console, Analytics, Tag Manager und Unternehmensprofil. GentleHub erkennt damit vorhandene
        Ressourcen und ordnet sie dem richtigen Kunden zu. Beim Verbinden werden nur Leserechte angefragt; Schreibrechte kommen erst, wenn sie
        gebraucht werden. Kunden können alternativ ihr eigenes Konto im Tab „Einrichtung“ des Kunden verbinden.
      </p>
      {notice && <p className={cn("rounded-[8px] px-3 py-2 text-[12px]", notice.ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700")}>{notice.text}</p>}
      {actions.error && <p className="rounded-[8px] bg-rose-50 px-3 py-2 text-[12px] text-rose-700">{actions.error}</p>}
      {!google.configured && (
        <div className="rounded-[8px] border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
          Google-OAuth ist auf dem Server noch nicht eingerichtet. Im Google-Cloud-Projekt einen OAuth-Client (Webanwendung) mit der
          Weiterleitungs-URI <code className="break-all rounded bg-white/60 px-1">{google.redirectUri}</code> anlegen und Client-ID/Secret als{" "}
          <code>Seo:Google:OAuthClientId</code> / <code>Seo:Google:OAuthClientSecret</code> hinterlegen.
        </div>
      )}
      {google.agency.length > 0 ? (
        <ul className="flex flex-col divide-y divide-line">
          {google.agency.map((connection) => (
            <GoogleConnectionRow key={connection.id} connection={connection} google={google} returnPath="/ai/connections" canManage={isOwner} actions={actions} />
          ))}
        </ul>
      ) : (
        google.configured && <p className="text-[12px] text-muted">Noch kein Agenturkonto verbunden{isOwner ? "." : " (nur Inhaber können es verbinden)."}</p>
      )}
      <p className="text-[11px] text-subtle">
        Service-Konto für Hintergrund-Analysen: {google.serviceAccount ?? "nicht hinterlegt (optional, wenn das Agenturkonto verbunden ist)"}
      </p>
    </section>
  );
}
