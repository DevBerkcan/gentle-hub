import type { Metadata } from "next";
import Link from "next/link";
import { getDevProjectsData } from "@/lib/data";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/cn";
import { CHECKS, DEV_STATUS } from "@/lib/devteam";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { AgentAvatar } from "@/components/ai/agent-avatar";
import { ManualVorgangForm } from "@/components/ai/delivery/manual-vorgang-form";
import { DevSetupGuide } from "@/components/ai/devteam/dev-setup-guide";
import { DevStartButton } from "@/components/ai/devteam/dev-controls";
import { IconChevronRight, IconTerminal } from "@/components/ui/icons";
import { agentName } from "@/lib/agent-personas";

export const metadata: Metadata = { title: "Entwicklung" };

const TEAM = ["project-notes", "frontend-plan", "backend-plan", "deployment", "tech-lead"];

export default async function DevTeamPage() {
  const { config, items, vorgaenge } = await getDevProjectsData();
  const taken = new Set(items.map((item) => item.workflowId));
  const open = vorgaenge.filter((vorgang) => !taken.has(vorgang.id)).slice(0, 15);
  const working = items.some((item) => item.status === "planning" || item.status === "building");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start gap-4">
        <AgentAvatar agentId="tech-lead" size={88} state={working ? "working" : "idle"} title={`${agentName("tech-lead")} · Tech Lead`} className="hidden sm:block" />
        <div className="min-w-0 flex-1">
          <PageHeader
            eyebrow="Entwicklung"
            title="Entwicklerteam"
            description={`Du gibst ein Briefing zum neuen Kunden. ${agentName("project-notes")} schreibt die Anforderungen, ${agentName("frontend-plan")} (Frontend), ${agentName("backend-plan")} (Backend) und ${agentName("deployment")} (Deployment) planen, ${agentName("tech-lead")} stimmt alles zu einem Bauauftrag ab. Claude Code baut dann Frontend und Backend in einem eigenen GitHub-Repo, die Checks laufen, Vercel zeigt eine Vorschau. Live geht es erst auf deinen Klick.`}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {TEAM.map((id) => (
          <span key={id} className="flex items-center gap-1.5 rounded-full border border-line py-0.5 pl-0.5 pr-2.5 text-[11px] text-muted">
            <AgentAvatar agentId={id} size={22} />
            {agentName(id)}
          </span>
        ))}
        <span className="text-[11px] text-subtle">→ Claude Code → Vercel</span>
      </div>

      <DevSetupGuide config={config} open={!config.github || !config.vercel || !config.claude} />

      <details className="card p-4" open={items.length === 0}>
        <summary className="cursor-pointer list-none text-[13px] font-semibold text-ink">
          + Neues Projekt
          <span className="ml-2 text-[11.5px] font-normal text-muted">Briefing für einen neuen Kunden oder einen bestehenden Vorgang nehmen</span>
        </summary>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-[12px] font-semibold text-ink">Neues Briefing</p>
            <ManualVorgangForm targetBase="/ai/entwicklung" submitLabel="Briefing anlegen" />
          </div>
          <div>
            <p className="mb-2 text-[12px] font-semibold text-ink">Bestehender Vorgang</p>
            {open.length === 0 ? (
              <p className="text-[11.5px] text-muted">Keine offenen Vorgänge.</p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {open.map((vorgang) => (
                  <li key={vorgang.id} className="flex items-center gap-2 rounded-[8px] border border-line p-2">
                    <Link href={`/ai/entwicklung/${vorgang.id}`} className="min-w-0 flex-1 hover:underline">
                      <p className="truncate text-[12px] font-semibold text-ink">{vorgang.title ?? "Anfrage"}</p>
                      <p className="truncate text-[11px] text-muted">{vorgang.customerName ?? "Kunde offen"} · {formatRelative(vorgang.createdAt)}</p>
                    </Link>
                    <DevStartButton workflowId={vorgang.id} label="Starten" />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </details>

      {items.length === 0 ? (
        <EmptyState icon={<IconTerminal className="h-4 w-4" />} title="Noch keine Projekte" description="Leg ein Briefing an oder starte das Team für einen Vorgang." />
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((project) => {
            const status = DEV_STATUS[project.status];
            const checks = project.checksStatus ? CHECKS[project.checksStatus] : null;
            return (
              <li key={project.workflowId}>
                <Link href={`/ai/entwicklung/${project.workflowId}`} className="card group flex items-center gap-3 p-3 transition hover:border-line-strong">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-semibold text-ink">{project.title ?? "Projekt"}</p>
                    <p className="flex flex-wrap gap-x-2 text-[11px] text-muted">
                      <span>{project.customer ?? "Kunde offen"}</span>
                      {project.repoFullName && <span>· {project.repoFullName}</span>}
                      {checks && <span className={checks.className}>· {checks.label}</span>}
                      <span>· {formatRelative(project.updatedAt)}</span>
                    </p>
                    {project.lastError && <p className="truncate text-[11px] text-rose-600">{project.lastError}</p>}
                  </div>
                  <span className={cn("shrink-0 rounded-[5px] px-1.5 py-0.5 text-[10px] font-semibold", status.className)}>{status.label}</span>
                  <IconChevronRight className="h-4 w-4 shrink-0 text-subtle transition group-hover:text-ink" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
