"use client";

import { useState, useTransition } from "react";
import { deleteWebsiteLeadAction, updateWebsiteLeadAction } from "@/app/actions";
import { cn } from "@/lib/cn";
import type { WebsiteLead, WebsiteLeadStatus, WebsiteLeads } from "@/lib/types";
import { IconCheck, IconExternal, IconLoader, IconPhone } from "@/components/ui/icons";

const STATUS_LABELS: Record<WebsiteLeadStatus, string> = { new: "Neu", contacted: "Kontaktiert", done: "Erledigt" };
const SEVERITY_LABELS = { critical: "Wichtig", warning: "Verbessern", info: "Hinweis" } as const;
const DATE = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Berlin" });

/** Visitors of gentlegroup.de/tools/website-check who requested the report. */
export function WebsiteCheckLeads({ data }: { data: WebsiteLeads }) {
  const [deleted, setDeleted] = useState<string[]>([]);
  const items = data.items.filter((item) => !deleted.includes(item.id));

  return (
    <section className="flex flex-col gap-3" aria-labelledby="website-check-heading">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="website-check-heading" className="text-[14px] font-semibold text-ink">Anfragen aus dem Website-Check</h2>
        <span className="text-[12px] text-muted">
          {data.checksLast30Days === 1 ? "1 Prüfung" : `${data.checksLast30Days} Prüfungen`} in 30 Tagen
        </span>
        <a href="https://www.gentlegroup.de/tools/website-check" target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-1 text-[11.5px] text-muted hover:text-ink">
          <IconExternal className="h-3 w-3" />
          Seite öffnen
        </a>
      </div>
      {!data.configured && (
        <p className="card border-amber-300 bg-amber-50/70 p-3 text-[12px] text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-100">
          Der Website-Check ist noch nicht eingerichtet: In der Secrets-Datei fehlt <code>WebsiteCheck:ApiKey</code> (mindestens 32 Zeichen). Derselbe
          Wert kommt bei der Website in Vercel in <code>WEBSITE_CHECK_KEY</code>.
        </p>
      )}
      {items.length === 0 ? (
        <p className="card p-3.5 text-[12px] text-muted">Noch keine Anfragen. Wer auf der Website den PDF-Bericht anfordert, erscheint hier.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <LeadItem key={item.id} initial={item} onDeleted={() => setDeleted((ids) => [...ids, item.id])} />
          ))}
        </ul>
      )}
    </section>
  );
}

function LeadItem({ initial, onDeleted }: { initial: WebsiteLead; onDeleted: () => void }) {
  const [lead, setLead] = useState(initial);
  const [notes, setNotes] = useState(initial.notes ?? "");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function save(status: WebsiteLeadStatus, nextNotes: string | null) {
    setError(null);
    startTransition(async () => {
      const result = await updateWebsiteLeadAction(lead.id, { status, notes: nextNotes });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setLead(result.lead);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    });
  }

  function remove() {
    if (!window.confirm(`Anfrage von ${lead.name} endgültig löschen? Kontaktdaten und Prüfergebnis werden entfernt.`)) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteWebsiteLeadAction(lead.id);
      if (result.ok) onDeleted();
      else setError(result.error);
    });
  }

  return (
    <li className={cn("card flex flex-col gap-2 p-3.5", lead.status === "done" && "opacity-70")}>
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-60">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[13px] font-semibold text-ink">{lead.name}</span>
            {lead.company && <span className="text-[12px] text-muted">{lead.company}</span>}
            <span
              className={cn(
                "rounded-[5px] px-1.5 py-0.5 text-[10px] font-semibold",
                lead.wantsCall ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-200" : "bg-surface-2 text-muted",
              )}
            >
              {lead.wantsCall ? "Möchte ein Gespräch" : "Nur Bericht, kein Gespräch gewünscht"}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px]">
            <a href={`https://${lead.host}`} target="_blank" rel="noopener noreferrer" className="break-all text-ink underline-offset-2 hover:underline">{lead.host}</a>
            <span className="text-muted">
              {lead.score} von 100 Punkten
              {typeof lead.result?.coverage === "number" && `, ${lead.result.coverage} % gemessen`}
            </span>
            <a href={`mailto:${lead.email}`} className="break-all text-muted hover:text-ink">{lead.email}</a>
            {lead.phone && (
              <a href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1 text-ink underline-offset-2 hover:underline">
                <IconPhone className="h-3 w-3" />
                {lead.phone}
              </a>
            )}
            <span className="text-subtle">{DATE.format(new Date(lead.leadAt))}</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {pending ? <IconLoader className="h-3.5 w-3.5 text-muted" /> : saved ? <IconCheck className="h-3.5 w-3.5 text-emerald-600" /> : null}
          <select
            className="input h-8 w-auto py-0 text-[11.5px]"
            value={lead.status}
            aria-label={`Status von ${lead.name}`}
            disabled={pending}
            onChange={(event) => save(event.target.value as WebsiteLeadStatus, lead.notes ?? null)}
          >
            {Object.entries(STATUS_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
          <button type="button" className="btn btn-ghost h-8 px-2 text-[11.5px]" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
            Details{lead.notes ? " ✎" : ""}
          </button>
        </div>
      </div>
      {error && <p role="alert" className="text-[11px] text-rose-600">{error}</p>}
      {open && (
        <div className="flex flex-col gap-3 border-t border-line pt-3 text-[12px]">
          {lead.result && (
            <>
              <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                {lead.result.areas.map((area) => (
                  <div key={area.key} className="flex justify-between gap-3">
                    <dt className="text-muted">{area.title}</dt>
                    <dd className="font-semibold text-ink">
                      {area.score ?? "nicht messbar"}
                      {typeof area.score === "number" && typeof area.coverage === "number" && area.coverage < 100 && (
                        <span className="font-normal text-muted"> ({area.coverage} % gemessen)</span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              <ul className="flex flex-col gap-1.5">
                {lead.result.findings.map((finding) => (
                  <li key={finding.title}>
                    <span className="text-muted">{SEVERITY_LABELS[finding.severity]}: </span>
                    <span className="text-ink">{finding.title}</span>
                    {finding.count > 1 && <span className="text-muted"> ({finding.count}-mal)</span>}
                    {finding.effort && <span className="text-muted">, Aufwand {finding.effort}</span>}
                  </li>
                ))}
                {lead.result.accessibilityIssues.map((issue) => (
                  <li key={issue}>
                    <span className="text-muted">Barrierefreiheit: </span>
                    <span className="text-ink">{issue}</span>
                  </li>
                ))}
              </ul>
              {lead.result.unchecked && lead.result.unchecked.length > 0 && (
                <p className="text-muted">Ungeprüft: {lead.result.unchecked.map((item) => item.title).join("; ")}</p>
              )}
            </>
          )}
          <textarea
            className="textarea min-h-16 text-[12px]"
            value={notes}
            maxLength={2000}
            aria-label={`Notiz zu ${lead.name}`}
            placeholder="z. B. Rückruf Dienstag, Interesse an Relaunch"
            onChange={(event) => setNotes(event.target.value)}
          />
          <div className="flex justify-between gap-2">
            <button type="button" className="btn btn-ghost h-8 text-[11.5px]" disabled={pending} onClick={remove}>Anfrage löschen</button>
            <button type="button" className="btn btn-primary h-8 text-[11.5px]" disabled={pending || notes === (lead.notes ?? "")} onClick={() => save(lead.status, notes || null)}>
              Notiz speichern
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
