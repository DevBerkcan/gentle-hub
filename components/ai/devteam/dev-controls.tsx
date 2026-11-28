"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { devAction, devCommentAction, devMergeAction } from "@/app/actions";
import type { DevProject } from "@/lib/types";

/** Starts the team for a Vorgang (used on the list and detail page). */
export function DevStartButton({ workflowId, label = "Entwicklerteam starten" }: { workflowId: string; label?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <span className="inline-flex flex-col gap-1">
      <button
        type="button"
        className="btn btn-primary"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await devAction(workflowId, "start");
            if (!result.ok) setError(result.error);
            else router.push(`/ai/entwicklung/${workflowId}`);
          })
        }
      >
        {pending ? "Startet…" : label}
      </button>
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
  const busy = status === "planning" || status === "building" || (status === "review" && project?.checksStatus === "pending");

  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(() => router.refresh(), status === "planning" ? 8_000 : 30_000);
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
