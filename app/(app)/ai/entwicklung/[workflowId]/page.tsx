import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApiError } from "@/lib/api";
import { getDevProjectData } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import { CHECKS, DEV_STATUS } from "@/lib/devteam";
import { PageHeader } from "@/components/ui/page-header";
import { CopyButton } from "@/components/ui/copy-button";
import { AgentAvatar } from "@/components/ai/agent-avatar";
import { DevControls } from "@/components/ai/devteam/dev-controls";
import { DevSetupGuide } from "@/components/ai/devteam/dev-setup-guide";
import { BrandingReview } from "@/components/ai/devteam/branding-review";
import { IconChevronLeft, IconExternal } from "@/components/ui/icons";
import { agentName } from "@/lib/agent-personas";

export const metadata: Metadata = { title: "Entwicklung" };

type Step = { key: string; agentId?: string; label: string; state: "done" | "active" | "open" | "failed" };

const BRIEF_AGENT: Record<string, string> = { frontend: "frontend-plan", backend: "backend-plan", deployment: "deployment" };

export default async function DevProjectPage({ params }: { params: Promise<{ workflowId: string }> }) {
  const { workflowId } = await params;
  let detail;
  try {
    detail = await getDevProjectData(workflowId);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }

  const { config, vorgang, briefs, project, plan, site } = detail;
  const website = project?.kind === "website";
  const status = project?.status;
  const order = ["branding", "brand_review", "planning", "planned", "building", "review", "live"];
  const reached = (s: string) => status != null && status !== "failed" && order.indexOf(status) >= order.indexOf(s);
  const brief = (kind: string) => briefs.find((b) => b.kind === kind);
  const briefState = (kind: string): Step["state"] => {
    const b = brief(kind);
    if (b?.status === "done") return "done";
    if (b?.status === "failed") return "failed";
    return status === "planning" ? "active" : "open";
  };

  const steps: Step[] = [
    { key: "req", agentId: "project-notes", label: "Anforderungen", state: project ? "done" : "open" },
    ...(website
      ? ([
          { key: "brand", agentId: "site-builder", label: "Branding + Texte", state: status === "branding" ? "active" : reached("brand_review") ? "done" : "open" },
          { key: "approve", label: "Deine Freigabe", state: project?.brandingApprovedAt ? "done" : status === "brand_review" ? "active" : "open" },
        ] as Step[])
      : []),
    ...["frontend", "backend", "deployment"].map((kind) => ({ key: kind, agentId: BRIEF_AGENT[kind], label: kind === "frontend" ? "Frontend" : kind === "backend" ? "Backend" : "Deployment", state: briefState(kind) })),
    { key: "lead", agentId: "tech-lead", label: "Bauauftrag", state: plan ? "done" : status === "planning" ? "active" : status === "failed" ? "failed" : "open" },
    { key: "repo", label: "Repo + Vercel", state: project?.repoFullName ? "done" : "open" },
    { key: "build", label: "Claude Code baut", state: reached("review") ? "done" : status === "building" ? "active" : "open" },
    {
      key: "preview",
      label: "Vorschau + Checks",
      state: status === "live" ? "done" : status === "review" ? (project?.checksStatus === "failure" ? "failed" : project?.checksStatus === "success" && project.previewUrl ? "done" : "active") : "open",
    },
    { key: "live", label: "Live", state: status === "live" ? "done" : "open" },
  ];

  const checks = project?.checksStatus ? CHECKS[project.checksStatus] : null;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/ai/entwicklung" className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-muted hover:text-ink">
        <IconChevronLeft className="h-3.5 w-3.5" /> Alle Projekte
      </Link>
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <PageHeader
            eyebrow={vorgang.customerName ?? "Entwicklung"}
            title={vorgang.title ?? "Projekt"}
            description={project ? `Gestartet ${formatDateTime(project.createdAt)}, zuletzt ${formatDateTime(project.updatedAt)}.` : "Das Team hat noch nicht angefangen."}
          />
        </div>
        {status && <span className={cn("rounded-[6px] px-2 py-1 text-[11px] font-semibold", DEV_STATUS[status].className)}>{DEV_STATUS[status].label}</span>}
      </div>

      <ol className="card flex flex-wrap gap-x-1 gap-y-2 p-3">
        {steps.map((step, index) => (
          <li key={step.key} className="flex items-center gap-1">
            <span
              className={cn(
                "flex items-center gap-1.5 rounded-full border py-0.5 pr-2.5 text-[11px]",
                step.agentId ? "pl-0.5" : "pl-2.5",
                step.state === "done" && "border-emerald-200 bg-emerald-50 text-emerald-800",
                step.state === "active" && "border-sky-200 bg-sky-50 text-sky-800",
                step.state === "failed" && "border-rose-200 bg-rose-50 text-rose-700",
                step.state === "open" && "border-line text-muted",
              )}
            >
              {step.agentId && <AgentAvatar agentId={step.agentId} size={20} state={step.state === "active" ? "working" : "idle"} />}
              {step.agentId ? `${agentName(step.agentId)} · ${step.label}` : step.label}
            </span>
            {index < steps.length - 1 && <span className="text-[11px] text-subtle">→</span>}
          </li>
        ))}
      </ol>

      {!config.github && <DevSetupGuide config={config} open />}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-6">
          {project?.lastError && (
            <p className={cn("card p-3 text-[12px]", status === "planned" ? "border-amber-200 text-amber-800" : "border-rose-200 text-rose-700")}>{project.lastError}</p>
          )}
          {briefs.filter((b) => b.status === "failed" && b.lastError).map((b) => (
            <p key={b.kind} className="card border-rose-200 p-3 text-[12px] text-rose-700">
              {agentName(BRIEF_AGENT[b.kind] ?? b.kind)}: {b.lastError}
            </p>
          ))}

          {website && status === "branding" && (
            <p className="card p-4 text-[12px] text-muted">
              {agentName("site-builder")} prüft die Marke, entwirft das Branding und schreibt alle Texte der Website. Danach kommt es hier zur Freigabe zu dir.
            </p>
          )}

          {website && site?.content && (status === "brand_review" || project?.brandingApprovedAt) && (
            <BrandingReview workflowId={vorgang.id} content={site.content} waiting={status === "brand_review"} />
          )}

          {plan ? (
            <section className="flex flex-col gap-4" aria-labelledby="plan-heading">
              <div>
                <h2 id="plan-heading" className="text-[13px] font-semibold text-ink">
                  Bauauftrag von {agentName("tech-lead")}
                </h2>
                {plan.summary && <p className="mt-1 text-[12px] text-muted">{plan.summary}</p>}
              </div>
              {plan.decisions && plan.decisions.length > 0 && (
                <div className="card p-4">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-subtle">Abgestimmte Entscheidungen</p>
                  <ul className="list-disc space-y-1 pl-4 text-[12px] text-ink">
                    {plan.decisions.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>
              )}
              {plan.tasks && plan.tasks.length > 0 && (
                <div className="card p-4">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-subtle">Aufgaben ({plan.tasks.length})</p>
                  <ul className="flex flex-col gap-2">
                    {plan.tasks.map((task, index) => (
                      <li key={index} className="text-[12px]">
                        <span className="mr-2 rounded-[4px] bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted">{task.area}</span>
                        <span className="font-semibold text-ink">{task.title}</span>
                        {task.acceptance && task.acceptance.length > 0 && (
                          <ul className="mt-1 list-disc pl-5 text-[11.5px] text-muted">
                            {task.acceptance.map((a) => (
                              <li key={a}>{a}</li>
                            ))}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {plan.apiContract && plan.apiContract.length > 0 && (
                <div className="card overflow-x-auto p-4">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-subtle">API</p>
                  <table className="w-full text-left text-[11.5px]">
                    <tbody>
                      {plan.apiContract.map((route, index) => (
                        <tr key={index} className="border-t border-line align-top">
                          <td className="py-1.5 pr-3 font-mono font-semibold text-ink">{route.method}</td>
                          <td className="py-1.5 pr-3 font-mono text-ink">{route.path}</td>
                          <td className="py-1.5 text-muted">{[route.request, route.response].filter(Boolean).join(" → ")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {plan.envVars && plan.envVars.length > 0 && (
                <div className="card p-4">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-subtle">Umgebungsvariablen (in Vercel eintragen)</p>
                  <ul className="flex flex-col gap-1 text-[11.5px]">
                    {plan.envVars.map((env) => (
                      <li key={env.name}>
                        <code className="font-semibold text-ink">{env.name}</code>
                        {env.secret && <span className="ml-1 text-[10px] font-semibold text-amber-700">geheim</span>}
                        <span className="text-muted"> · {env.purpose}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {plan.openQuestions && plan.openQuestions.length > 0 && (
                <div className="card border-amber-200 p-4">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-amber-700">Offene Fragen an dich</p>
                  <ul className="list-disc space-y-1 pl-4 text-[12px] text-ink">
                    {plan.openQuestions.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[10.5px] text-muted">Antworten kannst du rechts als Änderungswunsch an Claude Code schicken.</p>
                </div>
              )}
              {plan.issueBody && (
                <details className="card p-4">
                  <summary className="flex cursor-pointer list-none items-center gap-2 text-[12px] font-semibold text-ink">
                    <span className="flex-1">Vollständiger Bauauftrag für Claude Code</span>
                    <CopyButton value={plan.issueBody} />
                  </summary>
                  <pre className="mt-3 max-h-[480px] overflow-auto whitespace-pre-wrap text-[11px] text-ink">{plan.issueBody}</pre>
                </details>
              )}
            </section>
          ) : (
            <p className="card p-4 text-[12px] text-muted">
              {status === "planning"
                ? `Das Team plant gerade. ${agentName("tech-lead")} wartet auf die Pläne von ${agentName("frontend-plan")}, ${agentName("backend-plan")} und ${agentName("deployment")}. Das dauert ein paar Minuten.`
                : website && !project?.brandingApprovedAt
                  ? "Der Bauauftrag entsteht nach deiner Freigabe des Brandings."
                  : "Noch kein Bauauftrag. Starte das Team rechts."}
            </p>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          <div className="card flex flex-col gap-2 p-4 text-[12px]">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Links</p>
            {[
              ["Repo", project?.repoUrl, project?.repoFullName],
              ["Bauauftrag (Issue)", project?.issueUrl, project?.issueNumber ? `#${project.issueNumber}` : null],
              ["Pull Request", project?.prUrl, project?.prNumber ? `#${project.prNumber}` : null],
              ["Vorschau", project?.previewUrl, project?.previewUrl?.replace(/^https?:\/\//, "")],
            ].map(([label, href, text]) => (
              <p key={label} className="flex items-center justify-between gap-2">
                <span className="text-muted">{label}</span>
                {href ? (
                  <a href={href} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-1 truncate font-semibold text-ink hover:underline">
                    <span className="truncate">{text}</span> <IconExternal className="h-3 w-3 shrink-0" />
                  </a>
                ) : (
                  <span className="text-subtle">–</span>
                )}
              </p>
            ))}
            {checks && <p className={cn("font-semibold", checks.className)}>{checks.label}</p>}
            {project?.shareUrl && (
              <div className="mt-1 flex flex-col gap-1 rounded-[8px] border border-line p-2">
                <p className="text-[11px] font-semibold text-ink">Link für den Kunden</p>
                <p className="text-[10.5px] text-muted">Öffnet die Vorschau ohne Vercel-Login. Nicht öffentlich teilen; in Vercel widerrufbar.</p>
                <div className="flex gap-2">
                  <CopyButton value={project.shareUrl} label="Link kopieren" showLabel />
                  <a href={project.shareUrl} target="_blank" rel="noreferrer" className="btn btn-ghost h-7 px-2 text-[11px]">
                    Öffnen
                  </a>
                </div>
              </div>
            )}
            <Link href={`/ai/vorgaenge/${vorgang.id}`} className="text-[11.5px] font-semibold text-muted hover:text-ink">
              Zum Vorgang →
            </Link>
            <Link href={`/ai/projekte/${vorgang.id}`} className="text-[11.5px] font-semibold text-muted hover:text-ink">
              Projektplan und Kunden-Update →
            </Link>
          </div>
          <div className="card p-4">
            <DevControls workflowId={vorgang.id} project={project ?? null} githubReady={config.github} />
          </div>
        </aside>
      </div>
    </div>
  );
}
