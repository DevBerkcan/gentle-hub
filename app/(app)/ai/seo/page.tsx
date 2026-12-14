import type { Metadata } from "next";
import Link from "next/link";
import { getSeoOverviewData } from "@/lib/data";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/cn";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { AgentAvatar } from "@/components/ai/agent-avatar";
import { IconActivity, IconChevronRight } from "@/components/ui/icons";
import { agentName } from "@/lib/agent-personas";
import { scoreClass } from "@/components/ai/seo/seo-format";

export const metadata: Metadata = { title: "SEO & Sichtbarkeit" };

export default async function SeoPage() {
  const overview = await getSeoOverviewData();
  const configured = overview.sites.filter((site) => site.configured);
  const candidates = overview.sites.filter((site) => !site.configured);
  const running = overview.sites.some((site) => site.lastAudit?.status === "queued" || site.lastAudit?.status === "running");
  const selin = agentName("seo-analyst");

  const connections = [
    {
      label: "Google (Search Console & GA4)",
      ok: overview.google.configured,
      text: overview.google.configured
        ? `Service-Konto ${overview.google.accountEmail} in Search Console und GA4 als Nutzer (Lesen) hinzufügen.`
        : "Noch nicht verbunden: Service-Konto in den Secrets hinterlegen (Seo:Google:ClientEmail, Seo:Google:PrivateKey).",
    },
    {
      label: "PageSpeed",
      ok: overview.pageSpeedKey,
      text: overview.pageSpeedKey ? "API-Key hinterlegt." : "Läuft ohne Key mit kleinem Kontingent; Key in Seo:PageSpeedApiKey hinterlegen.",
    },
    {
      label: "GitHub (Aufträge an Claude Code)",
      ok: overview.github,
      text: overview.github ? `Token für ${overview.githubOwner ?? "GitHub"}: Repositories außerhalb brauchen eigenen Zugriff.` : "GitHub ist nicht verbunden.",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start gap-4">
        <AgentAvatar agentId="seo-analyst" size={88} state={running ? "working" : "idle"} title={`${selin} · SEO, GEO & AEO`} className="hidden sm:block" />
        <div className="min-w-0 flex-1">
          <PageHeader
            eyebrow="Vertrieb"
            title="SEO & Sichtbarkeit"
            description={`${selin} prüft jede Woche die Websites: Technik, Inhalte, strukturierte Daten, KI-Crawler, Ladezeit, dazu Search Console und GA4. Sie vergleicht mit der Vorwoche, sagt, was zuerst zu tun ist, und schreibt Code-Aufträge, die Claude Code als Pull Request umsetzt. Live geht nichts ohne dich.`}
          />
        </div>
      </div>

      <section className="grid gap-2 sm:grid-cols-3" aria-label="Verbindungen">
        {connections.map((connection) => (
          <div key={connection.label} className="card flex flex-col gap-1 px-3 py-2">
            <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink">
              <span className={cn("h-2 w-2 rounded-full", connection.ok ? "bg-emerald-500" : "bg-amber-400")} aria-hidden />
              {connection.label}
            </p>
            <p className="break-words text-[11px] text-muted">{connection.text}</p>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-2" aria-labelledby="seo-sites">
        <h2 id="seo-sites" className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Betreute Websites</h2>
        {configured.length === 0 ? (
          <EmptyState icon={<IconActivity className="h-4 w-4" />} title="Noch keine Website im SEO-Check" description="Unten ein Projekt wählen und den ersten SEO-Check starten." />
        ) : (
          <ul className="card flex flex-col divide-y divide-line">
            {configured.map((site) => (
              <li key={site.projectId}>
                <Link href={`/ai/seo/${site.projectId}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-surface-2/60">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-ink">
                      {site.projectName}
                      {!site.enabled && <span className="ml-2 text-[10.5px] font-normal text-subtle">pausiert</span>}
                    </p>
                    <p className="truncate text-[11px] text-muted">
                      {site.url}
                      {site.lastAudit && ` · zuletzt ${formatRelative(site.lastAudit.at)}`}
                      {site.lastAudit?.newIssues ? ` · ${site.lastAudit.newIssues} neue Befunde` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {site.lastAudit?.status === "queued" || site.lastAudit?.status === "running" ? (
                      <span className="text-[11px] text-sky-700">prüft …</span>
                    ) : site.lastAudit?.score != null ? (
                      <span className={cn("rounded-[6px] px-2 py-0.5 text-[12px] font-semibold tabular-nums", scoreClass(site.lastAudit.score))}>{site.lastAudit.score}</span>
                    ) : (
                      <span className="text-[11px] text-subtle">noch kein Check</span>
                    )}
                    <IconChevronRight className="h-4 w-4 text-subtle" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {candidates.length > 0 && (
        <section className="flex flex-col gap-2" aria-labelledby="seo-candidates">
          <h2 id="seo-candidates" className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Weitere Live-Projekte</h2>
          <ul className="card flex flex-col divide-y divide-line">
            {candidates.map((site) => (
              <li key={site.projectId}>
                <Link href={`/ai/seo/${site.projectId}`} className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-surface-2/60">
                  <span className="min-w-0 truncate text-[12px] text-ink">
                    {site.projectName} <span className="text-muted">· {site.url}</span>
                  </span>
                  <span className="shrink-0 text-[11px] font-semibold text-muted">Einrichten →</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
