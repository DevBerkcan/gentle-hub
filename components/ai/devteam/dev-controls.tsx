"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { devAction, devCommentAction, devMergeAction, devRunsAction, devStartAction, devStopAction } from "@/app/actions";
import type { DevProject } from "@/lib/types";

/** Starts the team for a Vorgang: first the type of project (for now only websites). */
export function DevStartButton({ workflowId, label = "Entwicklerteam starten" }: { workflowId: string; label?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);

  function start() {
    startTransition(async () => {
      setError(null);
      const result = await devStartAction(workflowId, "website");
      if (!result.ok) setError(result.error);
      else router.push(`/ai/entwicklung/${workflowId}`);
    });
  }

  return (
    <span className="inline-flex flex-col gap-1">
      {choosing ? (
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-muted">Art des Projekts:</span>
          <button type="button" className="btn btn-primary" disabled={pending} onClick={start}>
            {pending ? "Startet…" : "Website"}
          </button>
          <button type="button" className="btn btn-secondary" disabled title="Kommt später: aktuell baut das Team nur Websites">
            Software (bald)
          </button>
          <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => setChoosing(false)}>
            Abbrechen
          </button>
        </span>
      ) : (
        <button type="button" className="btn btn-primary" onClick={() => setChoosing(true)}>
          {label}
        </button>
      )}
      {error && <span className="text-[11px] text-rose-600">{error}</span>}
    </span>
  );
}

/** Refreshes while the team plans or Claude Code builds; buttons for setup, refresh, follow-up and go-live. */
export function DevControls({ workflowId, project, githubReady }: { workflowId: string; project: DevProject | null; githubReady: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [confirm, setConfirm] = useState(false);
  const status = project?.status;
  const busy = status === "branding" || status === "planning" || status === "building" || (status === "review" && project?.checksStatus === "pending");

  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(() => router.refresh(), status === "planning" || status === "branding" ? 8_000 : 30_000);
    return () => clearInterval(timer);
  }, [busy, status, router]);

  function run(action: "setup" | "refresh") {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await devAction(workflowId, action);
      if (!result.ok) setError(result.error);
      else setMessage(action === "setup" ? "Repo und Bauauftrag werden angelegt." : "Stand von GitHub geholt.");
      router.refresh();
    });
  }

  function send(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await devCommentAction(workflowId, comment.trim());
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setComment("");
      setMessage("An Claude Code geschickt. Die Änderung erscheint in der Vorschau, sobald die Checks durch sind.");
    });
  }

  function merge() {
    setError(null);
    startTransition(async () => {
      const result = await devMergeAction(workflowId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setConfirm(false);
      setMessage("Zusammengeführt. Vercel baut jetzt die Live-Version.");
      router.refresh();
    });
  }

  if (!project) {
    return (
      <div className="flex flex-col gap-2">
        <DevStartButton workflowId={workflowId} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {status === "planned" && (
          <button type="button" className="btn btn-primary" disabled={pending || !githubReady} onClick={() => run("setup")} title={githubReady ? undefined : "Erst GitHub einrichten"}>
            Repo anlegen und Claude Code starten
          </button>
        )}
        {(status === "building" || status === "review" || status === "live") && (
          <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => run("refresh")}>
            Stand von GitHub holen
          </button>
        )}
        {status === "failed" && <DevStartButton workflowId={workflowId} label="Neu planen" />}
      </div>

      {(status === "building" || status === "review" || status === "live") && project.repoFullName && <ClaudeRuns workflowId={workflowId} />}

      {(status === "building" || status === "review") && project.issueNumber && (
        <form onSubmit={send} className="flex flex-col gap-2">
          <label className="flex flex-col gap-1 text-[11.5px]">
            <span className="font-semibold text-ink">Änderungswunsch an Claude Code</span>
            <textarea
              className="input min-h-20"
              minLength={5}
              maxLength={5000}
              placeholder="z. B. Bitte den Preisrechner auch auf der Startseite zeigen und die Farben aus dem Logo nehmen."
              value={comment}
              onChange={(event) => setComment(event.target.value)}
            />
            <span className="text-[10.5px] text-muted">Geht als Kommentar an {project.prNumber ? "den Pull Request" : "den Bauauftrag"}. Keine Passwörter oder Schlüssel hineinschreiben.</span>
          </label>
          <div>
            <button type="submit" className="btn btn-secondary" disabled={pending || comment.trim().length < 5}>
              Schicken
            </button>
          </div>
        </form>
      )}

      {status === "review" && (
        <div className="flex flex-col gap-2 rounded-[8px] border border-line p-3">
          <p className="text-[11.5px] text-muted">
            Live geht es erst auf deinen Klick: der Pull Request wird in <code>main</code> zusammengeführt, Vercel baut dann die Produktion.
            {project.checksStatus !== "success" && " Das geht nur mit grünen Checks."}
          </p>
          <label className="flex items-center gap-2 text-[12px] text-ink">
            <input type="checkbox" checked={confirm} onChange={(event) => setConfirm(event.target.checked)} />
            Ich habe die Vorschau geprüft.
          </label>
          <div>
            <button type="button" className="btn btn-primary" disabled={pending || !confirm || project.checksStatus !== "success"} onClick={merge}>
              Live schalten
            </button>
          </div>
        </div>
      )}

      {message && <p className="text-[11.5px] text-emerald-700">{message}</p>}
      {error && <p className="text-[11.5px] text-rose-600">{error}</p>}
    </div>
  );
}

type Run = { id: number; status: string; startedAt?: string | null; url: string };

/** Shows whether Claude Code is working (and costing money) right now; one click stops it. */
function ClaudeRuns({ workflowId }: { workflowId: string }) {
  const [runs, setRuns] = useState<Run[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [pending, startTransition] = useTransition();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let alive = true;
    async function load() {
      const result = await devRunsAction(workflowId);
      if (!alive) return;
      if (result.ok) {
        setRuns(result.items);
        setError(null);
      } else setError(result.error);
      setNow(Date.now());
    }
    load();
    const timer = setInterval(load, 15_000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [workflowId]);

  function stop() {
    setMessage(null);
    startTransition(async () => {
      const result = await devStopAction(workflowId);
      setConfirm(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setRuns([]);
      setMessage(result.stopped > 0 ? "Gestoppt. Claude Code beendet sich in wenigen Sekunden, danach fallen keine Kosten mehr an." : "Es lief gerade nichts.");
    });
  }

  if (error) return <p className="text-[11px] text-rose-600">{error}</p>;
  if (!runs || runs.length === 0) return message ? <p className="text-[11.5px] text-emerald-700">{message}</p> : null;

  const started = runs.map((r) => (r.startedAt ? new Date(r.startedAt).getTime() : now)).reduce((a, b) => Math.min(a, b), now);
  const minutes = Math.max(0, Math.round((now - started) / 60_000));

  return (
    <div className="flex flex-col gap-2 rounded-[8px] border border-violet-200 bg-violet-50/60 p-3">
      <p className="flex items-center gap-2 text-[12px] font-semibold text-violet-900">
        <span className="h-2 w-2 animate-pulse rounded-full bg-violet-600" />
        Claude Code arbeitet{minutes > 0 ? ` seit ${minutes} Min.` : ""}
        <a href={runs[0].url} target="_blank" rel="noreferrer" className="ml-auto text-[11px] font-normal underline">
          Lauf ansehen
        </a>
      </p>
      <p className="text-[11px] text-violet-900/80">Solange der Lauf aktiv ist, entstehen Kosten bei Anthropic (Limit: 30 Minuten pro Lauf).</p>
      {confirm ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-danger" disabled={pending} onClick={stop}>
            Ja, jetzt stoppen
          </button>
          <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => setConfirm(false)}>
            Weiterlaufen lassen
          </button>
        </div>
      ) : (
        <div>
          <button type="button" className="btn btn-secondary" onClick={() => setConfirm(true)}>
            Claude Code stoppen
          </button>
        </div>
      )}
    </div>
  );
}
