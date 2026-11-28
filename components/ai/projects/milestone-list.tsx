"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addMilestoneAction, createProjectPlanAction, updateMilestoneAction } from "@/app/actions";
import type { Milestone } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";
import { agentName } from "@/lib/agent-personas";

const today = () => new Date().toISOString().slice(0, 10);

/** Creates Esra's standard plan for a Vorgang. */
export function ProjectPlanStart({ workflowId }: { workflowId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [start, setStart] = useState(today());
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="flex flex-col gap-1 text-[11.5px]">
        <span className="font-semibold text-ink">Projektstart</span>
        <input type="date" className="input" value={start} onChange={(event) => setStart(event.target.value)} />
      </label>
      <button
        type="button"
        className="btn btn-primary"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await createProjectPlanAction(workflowId, start || null);
            if (!result.ok) setError(result.error);
            router.refresh();
          })
        }
      >
        Projektplan anlegen
      </button>
      {error && <p className="basis-full text-[11.5px] text-rose-600">{error}</p>}
      <p className="basis-full text-[10.5px] text-muted">
        {agentName("project-control")} legt Kickoff, Design-Freigabe, Vorschau, Abnahme und Go-Live an. Die Dauer richtet sich nach der Schätzung; Daten kannst du danach ändern.
      </p>
    </div>
  );
}

/** Milestones: tick, move the date, add one. Esra ticks preview and go-live herself. */
export function MilestoneList({ workflowId, milestones }: { workflowId: string; milestones: Milestone[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");

  function update(id: string, input: { dueDate?: string | null; status?: string }) {
    setError(null);
    startTransition(async () => {
      const result = await updateMilestoneAction(workflowId, id, input);
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  }

  function add(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await addMilestoneAction(workflowId, title.trim(), due || null);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setTitle("");
      setDue("");
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-1.5">
        {milestones.map((m) => (
          <li
            key={m.id}
            className={cn(
              "flex flex-wrap items-center gap-3 rounded-[8px] border p-2.5",
              m.overdue ? "border-rose-200 bg-rose-50/60" : "border-line",
              m.status === "skipped" && "opacity-50",
            )}
          >
            <input
              type="checkbox"
              aria-label={`${m.title} erledigt`}
              checked={m.status === "done"}
              disabled={pending || m.status === "skipped"}
              onChange={(event) => update(m.id, { status: event.target.checked ? "done" : "open" })}
            />
            <div className="min-w-0 flex-1">
              <p className={cn("text-[12.5px] font-semibold", m.status === "done" ? "text-muted line-through" : "text-ink")}>{m.title}</p>
              <p className="text-[11px] text-muted">
                {m.status === "done"
                  ? `erledigt ${m.doneAt ? formatDate(m.doneAt) : ""}${m.doneBy === "esra" ? ` · automatisch von ${agentName("project-control")}` : ""}`
                  : m.overdue
                    ? <span className="font-semibold text-rose-600">überfällig seit {formatDate(m.dueDate!)}</span>
                    : m.dueDate
                      ? `fällig ${formatDate(m.dueDate)}`
                      : "ohne Datum"}
              </p>
            </div>
            {m.status !== "done" && (
              <input
                type="date"
                className="input w-36"
                aria-label={`Datum für ${m.title}`}
                defaultValue={m.dueDate ?? ""}
                disabled={pending}
                onBlur={(event) => {
                  if (event.target.value && event.target.value !== m.dueDate) update(m.id, { dueDate: event.target.value });
                }}
              />
            )}
            {m.status !== "done" && (
              <button type="button" className="btn btn-ghost text-[11px]" disabled={pending} onClick={() => update(m.id, { status: m.status === "skipped" ? "open" : "skipped" })}>
                {m.status === "skipped" ? "Wieder aufnehmen" : "Entfällt"}
              </button>
            )}
          </li>
        ))}
      </ol>
      <form onSubmit={add} className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-[11.5px]">
          <span className="font-semibold text-ink">Weiterer Meilenstein</span>
          <input className="input" maxLength={200} placeholder="z. B. Texte vom Kunden" value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <input type="date" className="input w-36" aria-label="Fällig am" value={due} onChange={(event) => setDue(event.target.value)} />
        <button type="submit" className="btn btn-secondary" disabled={pending || title.trim().length < 3}>
          Hinzufügen
        </button>
      </form>
      {error && <p className="text-[11.5px] text-rose-600">{error}</p>}
    </div>
  );
}
