import type { Metadata } from "next";
import Link from "next/link";
import { getProjectsOverviewData } from "@/lib/data";
import { formatDate, formatRelative } from "@/lib/format";
import { cn } from "@/lib/cn";
import { DEV_STATUS } from "@/lib/devteam";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { AgentAvatar } from "@/components/ai/agent-avatar";
import { IconCalendar, IconChevronRight } from "@/components/ui/icons";
import { agentName } from "@/lib/agent-personas";

export const metadata: Metadata = { title: "Projektsteuerung" };

export default async function ProjectsPage() {
  const { items, vorgaenge } = await getProjectsOverviewData();
  const planned = new Set(items.map((item) => item.workflowId));
  const candidates = vorgaenge.filter((v) => !planned.has(v.id) && ["offer_sent", "build", "live"].includes(v.stage)).slice(0, 10);
  const overdue = items.reduce((sum, item) => sum + item.overdue, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start gap-4">
        <AgentAvatar agentId="project-control" size={88} state={overdue > 0 ? "working" : "idle"} title={`${agentName("project-control")} · Projektsteuerung`} className="hidden sm:block" />
        <div className="min-w-0 flex-1">
          <PageHeader
            eyebrow="Projektleitung"
            title="Projektsteuerung"
            description={`${agentName("project-control")} führt die Meilensteine jedes Projekts: Vorschau und Go-Live hakt sie selbst ab, sobald das Entwicklerteam so weit ist, und meldet Verzug per Telegram/WhatsApp. ${agentName("customer-report")} schreibt daraus Updates an den Kunden, die erst nach deiner Freigabe rausgehen.`}
          />
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={<IconCalendar className="h-4 w-4" />} title="Noch keine Projektpläne" description="Ein Plan entsteht, wenn du das Entwicklerteam startest, oder unten per Klick für einen Vorgang." />
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <li key={item.workflowId}>
              <Link href={`/ai/projekte/${item.workflowId}`} className="card group flex items-center gap-3 p-3 transition hover:border-line-strong">
                <div className="w-20 shrink-0">
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${item.total ? Math.round((100 * item.done) / item.total) : 0}%` }} />
                  </div>
                  <p className="mt-1 text-[10.5px] tabular-nums text-muted">
                    {item.done} / {item.total}
                  </p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-ink">{item.title ?? "Projekt"}</p>
                  <p className="flex flex-wrap gap-x-2 text-[11px] text-muted">
                    <span>{item.customerName ?? "Kunde offen"}</span>
                    {item.nextTitle && (
                      <span>
                        · Als Nächstes: {item.nextTitle}
                        {item.nextDue && ` (${formatDate(item.nextDue)})`}
                      </span>
                    )}
                    {item.endDate && <span>· Go-Live geplant {formatDate(item.endDate)}</span>}
                  </p>
                </div>
                {item.overdue > 0 && <span className="shrink-0 rounded-[5px] bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">{item.overdue} überfällig</span>}
                {item.devStatus && (
                  <span className={cn("shrink-0 rounded-[5px] px-1.5 py-0.5 text-[10px] font-semibold", DEV_STATUS[item.devStatus].className)}>{DEV_STATUS[item.devStatus].label}</span>
                )}
                {item.done === item.total && <span className="shrink-0 rounded-[5px] bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">fertig</span>}
                <IconChevronRight className="h-4 w-4 shrink-0 text-subtle transition group-hover:text-ink" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {candidates.length > 0 && (
        <section className="card p-4">
          <h2 className="mb-2 text-[12.5px] font-semibold text-ink">Vorgänge ohne Projektplan</h2>
          <ul className="flex flex-col gap-1.5">
            {candidates.map((v) => (
              <li key={v.id}>
                <Link href={`/ai/projekte/${v.id}`} className="flex items-center gap-2 rounded-[8px] border border-line p-2 hover:border-line-strong">
                  <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-ink">{v.title ?? "Anfrage"}</span>
                  <span className="text-[11px] text-muted">{v.customerName ?? "Kunde offen"} · {formatRelative(v.createdAt)}</span>
                  <IconChevronRight className="h-3.5 w-3.5 text-subtle" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
