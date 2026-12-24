"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createManualReplyAction, startReplyAction } from "@/app/actions";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import type { ManualReplyTemplate, ReplyDraft, ReplyPurpose } from "@/lib/types";
import { IconLoader, IconMail, IconPencil } from "@/components/ui/icons";

const STATUS: Record<ReplyDraft["status"], { label: string; className: string }> = {
  pending_approval: { label: "Wartet auf Freigabe", className: "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-200" },
  sent: { label: "Gesendet", className: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" },
  rejected: { label: "Verworfen", className: "bg-surface-2 text-muted" },
  superseded: { label: "Ersetzt", className: "bg-surface-2 text-subtle" },
  failed: { label: "Fehlgeschlagen", className: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" },
};

/** Reply drafts for one e-mail: written by hand (always possible) or by the agent (only with AI on). */
export function ReplyPanel({
  emailId,
  replies,
  template,
  canDraft,
  canOffer,
}: {
  emailId: string;
  replies: ReplyDraft[];
  template: ManualReplyTemplate;
  canDraft: boolean;
  canOffer: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [writing, setWriting] = useState(false);
  const [subject, setSubject] = useState(template.subject);
  const [body, setBody] = useState(template.signature ? `\n\n${template.signature}` : "");

  function start(purpose: ReplyPurpose) {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await startReplyAction(emailId, purpose);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage("Der Antwort-Agent schreibt den Entwurf (ca. 30 Sekunden). Du bekommst ihn unter Freigaben.");
      router.refresh();
    });
  }

  function submitManual(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (!body.replace(template.signature, "").trim()) {
      setError("Bitte einen Text schreiben.");
      return;
    }
    startTransition(async () => {
      const result = await createManualReplyAction(emailId, { subject, body });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (result.approvalId) router.push(`/ai/approvals/${result.approvalId}`);
      else router.refresh();
    });
  }

  const visible = replies.filter((reply) => reply.status !== "superseded");

  return (
    <section className="card flex flex-col gap-3 p-5" aria-labelledby="replies-heading">
      <h2 id="replies-heading" className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
        <IconMail className="h-4 w-4 text-accent" />
        Antworten
      </h2>

      {visible.length === 0 ? (
        <p className="text-[12px] text-muted">Noch keine Antwort.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {visible.map((reply) => (
            <li key={reply.id} className="flex flex-wrap items-center gap-2 py-2 text-[12px]">
              <span className={cn("rounded-[5px] px-1.5 py-0.5 text-[10px] font-semibold", STATUS[reply.status].className)}>
                {STATUS[reply.status].label}
              </span>
              <span className="font-medium text-ink">{reply.purpose === "offer" ? "Angebotsmail" : reply.purpose === "followup" ? "Nachfass-Mail" : reply.purpose === "manual" ? "Eigene Antwort" : "Erste Antwort"}</span>
              <span className="text-muted">
                {reply.sentAt ? `gesendet ${formatDateTime(reply.sentAt)}` : `erstellt ${formatDateTime(reply.createdAt)}`}
              </span>
              {reply.approvalId && (
                <Link href={`/ai/approvals/${reply.approvalId}`} className="ml-auto text-[11.5px] font-semibold text-accent hover:underline">
                  {reply.status === "pending_approval" ? "Prüfen & senden →" : "Ansehen →"}
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}

      {writing && (
        <form onSubmit={submitManual} className="flex flex-col gap-3 border-t border-line pt-3">
          <dl className="grid grid-cols-[40px_minmax(0,1fr)] gap-y-1 text-[12px]">
            <dt className="text-subtle">Von</dt>
            <dd className="truncate text-ink">
              {template.fromName} &lt;{template.fromAddress}&gt;
            </dd>
            <dt className="text-subtle">An</dt>
            <dd className="truncate text-ink">{template.toName ? `${template.toName} <${template.toAddress}>` : template.toAddress}</dd>
          </dl>
          <label className="flex flex-col gap-1">
            <span className="label">Betreff</span>
            <input className="input" value={subject} maxLength={300} onChange={(event) => setSubject(event.target.value)} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="label">Text</span>
            <textarea
              className="textarea min-h-[220px] font-[inherit] text-[13px] leading-relaxed"
              value={body}
              maxLength={20000}
              onChange={(event) => setBody(event.target.value)}
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" disabled={pending} className="btn btn-primary h-8 text-[11.5px]">
              {pending && <IconLoader className="h-3.5 w-3.5" />}
              Weiter zur Freigabe
            </button>
            <button type="button" onClick={() => setWriting(false)} disabled={pending} className="btn btn-ghost h-8 text-[11.5px]">
              Abbrechen
            </button>
            <span className="text-[11px] text-muted">Gesendet wird erst nach deiner Freigabe.</span>
          </div>
        </form>
      )}

      {template.unavailableReason && <p className="text-[11.5px] text-muted">{template.unavailableReason}</p>}

      <div className="flex flex-wrap gap-2">
        {!writing && !template.unavailableReason && (
          <button type="button" onClick={() => setWriting(true)} disabled={pending} className="btn btn-secondary h-8 text-[11.5px]">
            <IconPencil className="h-3.5 w-3.5" />
            Antwort schreiben
          </button>
        )}
        {canDraft && (
          <button type="button" onClick={() => start("acknowledge")} disabled={pending} className="btn btn-secondary h-8 text-[11.5px]">
            {pending && !writing && <IconLoader className="h-3.5 w-3.5" />}
            Mit KI entwerfen
          </button>
        )}
        {canDraft && canOffer && (
          <button type="button" onClick={() => start("offer")} disabled={pending} className="btn btn-secondary h-8 text-[11.5px]">
            Angebotsmail entwerfen
          </button>
        )}
      </div>
      {message && <p className="text-[11px] text-emerald-700 dark:text-emerald-300">{message}</p>}
      {error && <p className="text-[11px] text-rose-600">{error}</p>}
    </section>
  );
}
