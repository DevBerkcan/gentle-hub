"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { SeoDetail, SeoIssue, SeoPageSpeed, SeoSearchRow } from "@/lib/types";
import { requestSeoFixAction, saveSeoSettingsAction, startSeoAuditAction } from "@/app/actions";
import { formatDateTime, formatRelative } from "@/lib/format";
import { cn } from "@/lib/cn";
import { agentName } from "@/lib/agent-personas";
import { AgentAvatar } from "@/components/ai/agent-avatar";
import { AREA, EFFORT, IMPACT, SEVERITY, delta, number, scoreClass } from "./seo-format";

const orNull = (value: string) => (value.trim() ? value.trim() : null);

export function SeoDetailView({ detail }: { detail: SeoDetail }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const audit = detail.audit;
  const selin = agentName("seo-analyst");

  // Poll while Selin is checking the site.
  useEffect(() => {
    if (!detail.running) return;
    const timer = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(timer);
  }, [detail.running, router]);

  function start() {
    setError(null);
    startTransition(async () => {
      const result = await startSeoAuditAction(detail.site.projectId);
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <AgentAvatar agentId="seo-analyst" size={64} state={detail.running ? "working" : "idle"} title={selin} />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">SEO-Check</p>
            <h1 className="text-[20px] font-semibold text-ink">{detail.site.projectName}</h1>
            <p className="text-[12px] text-muted">
              {detail.site.siteUrl}
              {audit && ` · ${audit.pagesChecked ?? 0} Seiten geprüft ${formatRelative(audit.completedAt ?? audit.createdAt)}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {audit?.score != null && (
            <div className="text-right">
              <p className={cn("inline-block rounded-[8px] px-3 py-1 text-[22px] font-semibold tabular-nums", scoreClass(audit.score))}>{audit.score}</p>
              <p className="text-[10.5px] text-subtle">von 100</p>
            </div>
          )}
          <button type="button" className="btn btn-primary" onClick={start} disabled={pending || detail.running}>
            {detail.running ? `${selin} prüft …` : pending ? "Startet …" : "SEO-Check starten"}
          </button>
        </div>
      </header>

      {error && <p className="rounded-[8px] bg-rose-50 px-3 py-2 text-[12px] text-rose-700">{error}</p>}
      {detail.lastError && !detail.running && (
        <p className="rounded-[8px] bg-rose-50 px-3 py-2 text-[12px] text-rose-700">Der letzte Check ist fehlgeschlagen: {detail.lastError}</p>
      )}
      {detail.running && (
        <p className="rounded-[8px] bg-sky-50 px-3 py-2 text-[12px] text-sky-800">
          {selin} prüft die Website, PageSpeed und die Google-Daten. Das dauert meist ein bis drei Minuten; die Seite aktualisiert sich selbst.
        </p>
      )}

      {!audit && !detail.running && (
        <div className="card px-4 py-6 text-center text-[12.5px] text-muted">
          Noch kein SEO-Check. Unten die Daten prüfen und den ersten Check starten.
        </div>
      )}

      {audit && (
        <>
          <ScoreStrip detail={detail} />
          <Priorities detail={detail} />
          <Issues issues={audit.issues} fixed={audit.fixed ?? []} />
          <div className="grid gap-4 lg:grid-cols-2">
            <PageSpeed mobile={audit.performance?.mobile} desktop={audit.performance?.desktop} />
            <Analytics detail={detail} />
          </div>
          <Search detail={detail} />
          {audit.notes.length > 0 && (
            <section className="card flex flex-col gap-1 px-4 py-3">
              <h2 className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Hinweise zum Check</h2>
              {audit.notes.map((note) => (
                <p key={note} className="text-[11.5px] text-muted">{note}</p>
              ))}
            </section>
          )}
        </>
      )}

      <Settings detail={detail} />
    </div>
  );
}

function ScoreStrip({ detail }: { detail: SeoDetail }) {
  const audit = detail.audit!;
  const history = detail.history;
  const max = 100;
  return (
    <section className="grid gap-3 sm:grid-cols-4">
      <Stat label="Neue Befunde" value={String(audit.newIssues ?? 0)} tone={(audit.newIssues ?? 0) > 0 ? "bad" : undefined} />
      <Stat label="Behoben seit letztem Check" value={String(audit.fixedIssues ?? 0)} tone={(audit.fixedIssues ?? 0) > 0 ? "good" : undefined} />
      <Stat label="Offene Befunde" value={String(audit.issues.length)} />
      <div className="card flex flex-col gap-1 px-3 py-2">
        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-subtle">Verlauf</p>
        {history.length < 2 ? (
          <p className="text-[11.5px] text-muted">ab dem zweiten Check</p>
        ) : (
          <div className="flex h-10 items-end gap-1" role="img" aria-label={`Score-Verlauf: ${history.map((h) => h.score).join(", ")}`}>
            {history.map((point) => (
              <div
                key={point.at}
                title={`${formatDateTime(point.at)}: ${point.score}`}
                className={cn("flex-1 rounded-t-[2px]", point.score >= 90 ? "bg-emerald-400" : point.score >= 70 ? "bg-amber-400" : "bg-rose-400")}
                style={{ height: `${Math.max(8, (point.score / max) * 100)}%` }}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Stat({ label, value, tone, hint }: { label: string; value: string; tone?: "good" | "bad"; hint?: string | null }) {
  return (
    <div className="card flex flex-col gap-0.5 px-3 py-2">
      <p className="text-[10.5px] font-semibold uppercase tracking-wide text-subtle">{label}</p>
      <p className={cn("text-[18px] font-semibold tabular-nums", tone === "good" ? "text-emerald-700" : tone === "bad" ? "text-rose-700" : "text-ink")}>{value}</p>
      {hint && <p className="text-[10.5px] text-muted">{hint}</p>}
    </div>
  );
}

function Priorities({ detail }: { detail: SeoDetail }) {
  const audit = detail.audit!;
  const agent = audit.agent;
  const router = useRouter();
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const selin = agentName("seo-analyst");

  if (!agent) return null;

  function fix(position: number) {
    setBusy(position);
    setError(null);
    startTransition(async () => {
      const result = await requestSeoFixAction(detail.site.projectId, audit.id, position);
      if (!result.ok) setError(result.error);
      setBusy(null);
      router.refresh();
    });
  }

  return (
    <section className="flex flex-col gap-3" aria-labelledby="seo-priorities">
      <div className="card flex gap-3 px-4 py-3">
        <AgentAvatar agentId="seo-analyst" size={36} />
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-subtle">{selin} sagt</p>
          <p className="whitespace-pre-line text-[12.5px] leading-relaxed text-ink">{agent.summary}</p>
        </div>
      </div>

      <h2 id="seo-priorities" className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Was zuerst zu tun ist</h2>
      {error && <p className="rounded-[8px] bg-rose-50 px-3 py-2 text-[12px] text-rose-700">{error}</p>}
      <ol className="flex flex-col gap-2">
        {agent.priorities.map((priority, position) => {
          const existing = detail.fixes.find((f) => f.position === position);
          return (
            <li key={`${position}-${priority.title}`} className="card flex flex-col gap-2 px-4 py-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="text-[13px] font-semibold text-ink">
                  <span className="mr-2 text-subtle tabular-nums">{position + 1}.</span>
                  {priority.title}
                </p>
                <div className="flex flex-wrap gap-1 text-[10.5px]">
                  {priority.area && <span className="rounded-[5px] bg-violet-50 px-1.5 py-0.5 text-violet-700">{AREA[priority.area] ?? priority.area}</span>}
                  <span className="rounded-[5px] bg-surface-2 px-1.5 py-0.5 text-muted">{IMPACT[priority.impact]}</span>
                  <span className="rounded-[5px] bg-surface-2 px-1.5 py-0.5 text-muted">{EFFORT[priority.effort]}</span>
                </div>
              </div>
              <p className="text-[12px] text-muted">{priority.why}</p>
              {priority.fixBrief ? (
                <details className="text-[11.5px]">
                  <summary className="cursor-pointer font-semibold text-muted">Auftrag an Claude Code</summary>
                  <p className="mt-1 whitespace-pre-line rounded-[6px] bg-surface-2 px-3 py-2 text-ink">{priority.fixBrief}</p>
                </details>
              ) : (
                <p className="text-[11px] text-subtle">Braucht Inhalte oder eine Entscheidung von dir; kein Code-Auftrag.</p>
              )}
              {priority.fixBrief && (
                <div className="flex items-center gap-2">
                  {existing ? (
                    <a href={existing.issueUrl} target="_blank" rel="noreferrer" className="text-[11.5px] font-semibold text-violet-700 hover:underline">
                      Auftrag #{existing.issueNumber} in {existing.repo} →
                    </a>
                  ) : (
                    <button type="button" className="btn" onClick={() => fix(position)} disabled={busy !== null || !detail.site.repo}>
                      {busy === position ? "Wird angelegt …" : "Als PR beauftragen"}
                    </button>
                  )}
                  {!existing && !detail.site.repo && <span className="text-[11px] text-subtle">Erst unten das Repository eintragen.</span>}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {(agent.keywordIdeas?.length ?? 0) > 0 && (
        <div className="card flex flex-col gap-1.5 px-4 py-3">
          <h3 className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Keyword-Chancen</h3>
          {agent.keywordIdeas!.map((idea) => (
            <p key={idea.query} className="text-[12px] text-ink">
              <span className="font-semibold">„{idea.query}“</span> <span className="text-muted">– {idea.action}</span>
            </p>
          ))}
        </div>
      )}
      {(agent.conversionNotes?.length ?? 0) > 0 && (
        <div className="card flex flex-col gap-1.5 px-4 py-3">
          <h3 className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Anfragen & Conversions</h3>
          {agent.conversionNotes!.map((note) => (
            <p key={note} className="text-[12px] text-ink">{note}</p>
          ))}
        </div>
      )}
    </section>
  );
}

function Issues({ issues, fixed }: { issues: SeoIssue[]; fixed: { code: string; url?: string | null }[] }) {
  const groups = new Map<string, SeoIssue[]>();
  for (const issue of issues) groups.set(issue.code, [...(groups.get(issue.code) ?? []), issue]);

  return (
    <section className="flex flex-col gap-2" aria-labelledby="seo-issues">
      <h2 id="seo-issues" className="text-[11px] font-semibold uppercase tracking-wide text-subtle">
        Befunde ({issues.length})
      </h2>
      {issues.length === 0 ? (
        <p className="card px-4 py-3 text-[12px] text-emerald-700">Keine Befunde. Sehr gut.</p>
      ) : (
        <ul className="card flex flex-col divide-y divide-line">
          {[...groups.entries()].map(([code, list]) => {
            const first = list[0];
            const fresh = list.filter((i) => i.isNew).length;
            return (
              <li key={code}>
                <details className="group px-4 py-2.5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className={cn("shrink-0 rounded-[5px] px-1.5 py-0.5 text-[10px] font-semibold", SEVERITY[first.severity].className)}>{SEVERITY[first.severity].label}</span>
                      <span className="truncate text-[12.5px] text-ink">{first.title}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-[11px] text-muted">
                      {fresh > 0 && <span className="rounded-[5px] bg-rose-50 px-1.5 py-0.5 font-semibold text-rose-700">{fresh} neu</span>}
                      {list.length}×
                    </span>
                  </summary>
                  {first.why && <p className="mt-1.5 text-[11.5px] text-muted">{first.why}</p>}
                  <ul className="mt-1.5 flex flex-col gap-0.5">
                    {list.slice(0, 25).map((issue) => (
                      <li key={issue.id} className="break-all text-[11px] text-ink">
                        {issue.isNew && <span className="mr-1 font-semibold text-rose-700">neu</span>}
                        {issue.url}
                        {issue.detail && <span className="text-muted"> · {issue.detail}</span>}
                      </li>
                    ))}
                    {list.length > 25 && <li className="text-[11px] text-subtle">… und {list.length - 25} weitere</li>}
                  </ul>
                </details>
              </li>
            );
          })}
        </ul>
      )}
      {fixed.length > 0 && (
        <details className="card px-4 py-2.5">
          <summary className="cursor-pointer text-[12px] font-semibold text-emerald-700">{fixed.length} seit dem letzten Check behoben</summary>
          <ul className="mt-1.5 flex flex-col gap-0.5">
            {fixed.slice(0, 40).map((item, index) => (
              <li key={`${item.code}-${item.url}-${index}`} className="break-all text-[11px] text-muted">
                {item.code} · {item.url}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function PageSpeed({ mobile, desktop }: { mobile?: SeoPageSpeed; desktop?: SeoPageSpeed }) {
  const ms = (value?: number | null) => (value == null ? "–" : `${number(value / 1000, 1)} s`);
  return (
    <section className="card flex flex-col gap-2 px-4 py-3">
      <h2 className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Ladezeit (PageSpeed, Startseite)</h2>
      {!mobile && !desktop ? (
        <p className="text-[12px] text-muted">Keine Messung in diesem Check (siehe Hinweise).</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            {[mobile, desktop].map((result, index) =>
              result ? (
                <div key={result.strategy} className="rounded-[8px] bg-surface-2 px-3 py-2">
                  <p className="text-[10.5px] text-subtle">{index === 0 ? "Mobil" : "Desktop"}</p>
                  <p className={cn("inline-block rounded-[6px] px-2 text-[18px] font-semibold tabular-nums", scoreClass(result.score))}>{result.score ?? "–"}</p>
                  <p className="text-[10.5px] text-muted">
                    LCP {ms(result.lcpMs)} · CLS {result.cls == null ? "–" : number(result.cls, 2)}
                    {result.inpMs != null && ` · INP ${Math.round(result.inpMs)} ms`}
                  </p>
                </div>
              ) : null,
            )}
          </div>
          {mobile?.fieldLcpMs != null && <p className="text-[11px] text-muted">Echte Nutzer (Chrome): LCP {ms(mobile.fieldLcpMs)}</p>}
          {(mobile?.opportunities.length ?? 0) > 0 && (
            <ul className="list-disc pl-4 text-[11.5px] text-ink">
              {mobile!.opportunities.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

function Analytics({ detail }: { detail: SeoDetail }) {
  const analytics = detail.audit?.analytics;
  return (
    <section className="card flex flex-col gap-2 px-4 py-3">
      <h2 className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Google Analytics (28 Tage)</h2>
      {!analytics ? (
        <p className="text-[12px] text-muted">{detail.site.ga4PropertyId ? "Keine Daten in diesem Check (siehe Hinweise)." : "Unten die GA4-Property-ID eintragen."}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Trend label="Sitzungen" current={analytics.sessions} previous={analytics.previousSessions} />
            <Trend label="Nutzer" current={analytics.users} previous={analytics.previousUsers} />
          </div>
          <table className="w-full text-[11.5px]">
            <thead>
              <tr className="text-left text-subtle">
                <th className="py-1 font-semibold">Ereignis</th>
                <th className="py-1 text-right font-semibold">Anzahl</th>
                <th className="py-1 text-right font-semibold">Vorher</th>
              </tr>
            </thead>
            <tbody>
              {analytics.events.slice(0, 12).map((event) => (
                <tr key={event.name} className="border-t border-line">
                  <td className="py-1 text-ink">{event.name}</td>
                  <td className="py-1 text-right tabular-nums">{number(event.count)}</td>
                  <td className="py-1 text-right tabular-nums text-muted">{number(event.previous)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {analytics.channels.length > 0 && (
            <p className="text-[11px] text-muted">Kanäle: {analytics.channels.map((c) => `${c.channel} ${number(c.sessions)}`).join(" · ")}</p>
          )}
        </>
      )}
    </section>
  );
}

function Trend({ label, current, previous, digits = 0, invert = false, suffix = "" }: { label: string; current: number; previous: number; digits?: number; invert?: boolean; suffix?: string }) {
  const change = delta(current, previous);
  const good = change && (invert ? change.change < 0 : change.change > 0);
  return (
    <div className="rounded-[8px] bg-surface-2 px-3 py-2">
      <p className="text-[10.5px] text-subtle">{label}</p>
      <p className="text-[16px] font-semibold tabular-nums text-ink">
        {number(current, digits)}
        {suffix}
      </p>
      {change && <p className={cn("text-[10.5px] tabular-nums", change.change === 0 ? "text-muted" : good ? "text-emerald-700" : "text-rose-700")}>{change.label} zur Vorperiode</p>}
    </div>
  );
}

function QueryTable({ title, rows, hint }: { title: string; rows: SeoSearchRow[]; hint?: string }) {
  if (rows.length === 0) return null;
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-[11.5px] font-semibold text-ink">{title}</h3>
      {hint && <p className="text-[11px] text-muted">{hint}</p>}
      <table className="w-full text-[11.5px]">
        <thead>
          <tr className="text-left text-subtle">
            <th className="py-1 font-semibold">Suchanfrage</th>
            <th className="py-1 text-right font-semibold">Klicks</th>
            <th className="py-1 text-right font-semibold">Impr.</th>
            <th className="py-1 text-right font-semibold">CTR</th>
            <th className="py-1 text-right font-semibold">Pos.</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-t border-line">
              <td className="max-w-[260px] truncate py-1 text-ink" title={row.key}>{row.key}</td>
              <td className="py-1 text-right tabular-nums">{number(row.clicks)}</td>
              <td className="py-1 text-right tabular-nums">{number(row.impressions)}</td>
              <td className="py-1 text-right tabular-nums">{number(row.ctr * 100, 1)} %</td>
              <td className="py-1 text-right tabular-nums">{number(row.position, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Search({ detail }: { detail: SeoDetail }) {
  const data = detail.audit?.search;
  return (
    <section className="card flex flex-col gap-3 px-4 py-3">
      <h2 className="text-[11px] font-semibold uppercase tracking-wide text-subtle">
        Google Search Console {data && `(${data.search.from} bis ${data.search.to})`}
      </h2>
      {!data ? (
        <p className="text-[12px] text-muted">{detail.site.gscProperty ? "Keine Daten in diesem Check (siehe Hinweise)." : "Unten die Search-Console-Property eintragen."}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Trend label="Klicks" current={data.search.current.clicks} previous={data.search.previous.clicks} />
            <Trend label="Impressionen" current={data.search.current.impressions} previous={data.search.previous.impressions} />
            <Trend label="CTR" current={data.search.current.ctr * 100} previous={data.search.previous.ctr * 100} digits={1} suffix=" %" />
            <Trend label="Ø Position" current={data.search.current.position} previous={data.search.previous.position} digits={1} invert />
          </div>
          <QueryTable title="Chancen: Position 4–20" hint="Hier reicht oft ein besserer Abschnitt oder Titel für Seite 1 oder die Top 3." rows={data.opportunities} />
          <QueryTable title="Gute Position, wenige Klicks" hint="Titel und Beschreibung schärfen." rows={data.lowCtr} />
          <details>
            <summary className="cursor-pointer text-[11.5px] font-semibold text-muted">Top-Suchanfragen</summary>
            <div className="mt-2">
              <QueryTable title="" rows={data.search.queries.slice(0, 25)} />
            </div>
          </details>
          {data.search.sitemaps.length > 0 && (
            <p className="text-[11px] text-muted">
              Sitemaps:{" "}
              {data.search.sitemaps
                .map((s) => `${s.path}${s.errors ? ` (${s.errors} Fehler)` : ""}${s.lastDownloaded ? `, gelesen ${s.lastDownloaded.slice(0, 10)}` : ""}`)
                .join(" · ")}
            </p>
          )}
        </>
      )}
    </section>
  );
}

function Settings({ detail }: { detail: SeoDetail }) {
  const router = useRouter();
  const site = detail.site;
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    enabled: site.enabled,
    siteUrl: site.siteUrl ?? "",
    gscProperty: site.gscProperty ?? "",
    ga4PropertyId: site.ga4PropertyId ?? "",
    repo: site.repo ?? "",
    maxPages: String(site.maxPages),
  });
  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setSaved(false);
    setForm((f) => ({ ...f, [key]: event.target.type === "checkbox" ? event.target.checked : event.target.value }));
  };

  function save(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setErrors({});
    startTransition(async () => {
      const result = await saveSeoSettingsAction(site.projectId, {
        enabled: form.enabled,
        siteUrl: form.siteUrl.trim(),
        gscProperty: orNull(form.gscProperty),
        ga4PropertyId: orNull(form.ga4PropertyId),
        repo: orNull(form.repo),
        maxPages: Number(form.maxPages) || 50,
      });
      if (!result.ok) {
        setError(result.error);
        setErrors(result.errors ?? {});
        return;
      }
      setSaved(true);
      router.refresh();
    });
  }

  const field = (key: keyof typeof form, label: string, placeholder: string, hint?: string) => (
    <label className="flex flex-col gap-1">
      <span className="text-[11.5px] font-semibold text-ink">{label}</span>
      <input className="input" value={String(form[key])} onChange={set(key)} placeholder={placeholder} aria-invalid={Boolean(errors[key])} />
      {errors[key] ? <span className="text-[11px] text-rose-700">{errors[key]}</span> : hint && <span className="text-[11px] text-muted">{hint}</span>}
    </label>
  );

  return (
    <section className="card flex flex-col gap-3 px-4 py-4" aria-labelledby="seo-settings">
      <h2 id="seo-settings" className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Einstellungen</h2>
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        {field("siteUrl", "Website", "https://www.example.de")}
        {field("maxPages", "Seiten pro Check", "50", "5 bis 200; die Sitemap bestimmt die Reihenfolge.")}
        {field("gscProperty", "Search-Console-Property", "sc-domain:example.de", detail.googleAccount ? `Dort ${detail.googleAccount} als Nutzer (Eingeschränkt) hinzufügen.` : "Google-Zugang ist noch nicht eingerichtet.")}
        {field("ga4PropertyId", "GA4-Property-ID", "123456789", "Verwaltung → Property-Details; nur Ziffern, nicht G-…")}
        {field("repo", "GitHub-Repository", "GentleGroupStudios/website", "Für „Als PR beauftragen“; braucht die Claude-Action (Label „claude“).")}
        <label className="flex items-center gap-2 self-end pb-2 text-[12px] text-ink">
          <input type="checkbox" checked={form.enabled} onChange={set("enabled")} />
          Jede Woche automatisch prüfen
        </label>
        <div className="flex items-center gap-3 sm:col-span-2">
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? "Speichert …" : "Speichern"}
          </button>
          {saved && <span className="text-[11.5px] text-emerald-700">Gespeichert.</span>}
          {error && <span className="text-[11.5px] text-rose-700">{error}</span>}
        </div>
      </form>
    </section>
  );
}
