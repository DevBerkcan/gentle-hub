import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApiError } from "@/lib/api";
import { getProjectControlData } from "@/lib/data";
import { cn } from "@/lib/cn";
import { DEV_STATUS } from "@/lib/devteam";
import { PageHeader } from "@/components/ui/page-header";
import { AgentAvatar } from "@/components/ai/agent-avatar";
import { MilestoneList, ProjectPlanStart } from "@/components/ai/projects/milestone-list";
import { CustomerUpdates } from "@/components/ai/projects/customer-updates";
import { IconChevronLeft, IconExternal } from "@/components/ui/icons";
import { agentName } from "@/lib/agent-personas";

export const metadata: Metadata = { title: "Projektsteuerung" };

export default async function ProjectControlPage({ params }: { params: Promise<{ workflowId: string }> }) {
  const { workflowId } = await params;
  let detail;
  try {
    detail = await getProjectControlData(workflowId);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }

  const { vorgang, milestones, dev } = detail;
  const done = milestones.filter((m) => m.status === "done").length;
  const counted = milestones.filter((m) => m.status !== "skipped").length;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/ai/projekte" className="inline-flex w-fit items-center gap-1 text-[11.5px] font-semibold text-muted hover:text-ink">
        <IconChevronLeft className="h-3.5 w-3.5" /> Alle Projekte
      </Link>
      <PageHeader
        eyebrow={vorgang.customerName ?? "Projektsteuerung"}
        title={vorgang.title ?? "Projekt"}
        description={counted > 0 ? `${done} von ${counted} Meilensteinen erledigt.` : "Noch kein Projektplan."}
        action={dev ? <span className={cn("rounded-[6px] px-2 py-1 text-[11px] font-semibold", DEV_STATUS[dev.status].className)}>{DEV_STATUS[dev.status].label}</span> : undefined}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="card flex flex-col gap-3 p-4" aria-labelledby="milestones-heading">
          <div className="flex items-center gap-2">
            <AgentAvatar agentId="project-control" size={28} />
            <h2 id="milestones-heading" className="text-[13px] font-semibold text-ink">
              Meilensteine ({agentName("project-control")})
            </h2>
          </div>
          {milestones.length === 0 ? <ProjectPlanStart workflowId={vorgang.id} /> : <MilestoneList workflowId={vorgang.id} milestones={milestones} />}
        </section>

        <aside className="flex flex-col gap-4">
          <section className="card flex flex-col gap-3 p-4" aria-labelledby="updates-heading">
            <div className="flex items-center gap-2">
              <AgentAvatar agentId="customer-report" size={28} />
              <h2 id="updates-heading" className="text-[13px] font-semibold text-ink">
                Update an den Kunden ({agentName("customer-report")})
              </h2>
            </div>
            <CustomerUpdates workflowId={vorgang.id} detail={detail} />
          </section>
          <section className="card flex flex-col gap-1.5 p-4 text-[11.5px]">
            <Link href={`/ai/vorgaenge/${vorgang.id}`} className="font-semibold text-muted hover:text-ink">
              Zum Vorgang →
            </Link>
            <Link href={`/ai/entwicklung/${vorgang.id}`} className="font-semibold text-muted hover:text-ink">
              Zum Entwicklerteam →
            </Link>
            {dev?.previewUrl && (
              <a href={dev.previewUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-muted hover:text-ink">
                Vorschau öffnen <IconExternal className="h-3 w-3" />
              </a>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
