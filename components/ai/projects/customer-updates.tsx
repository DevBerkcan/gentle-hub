"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { draftCustomerUpdateAction, editCustomerUpdateAction, rejectCustomerUpdateAction, sendCustomerUpdateAction } from "@/app/actions";
import type { CustomerUpdate, ProjectControlDetail } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import { agentName } from "@/lib/agent-personas";

const STATUS: Record<CustomerUpdate["status"], { label: string; className: string }> = {
  drafting: { label: "wird geschrieben", className: "bg-sky-100 text-sky-800" },
  pending: { label: "wartet auf Freigabe", className: "bg-amber-100 text-amber-800" },
  sent: { label: "gesendet", className: "bg-emerald-100 text-emerald-800" },
  rejected: { label: "verworfen", className: "bg-surface-2 text-muted" },
  failed: { label: "fehlgeschlagen", className: "bg-rose-100 text-rose-700" },
};

/** Aylin writes the update from the milestones; e-mail goes through the approval, WhatsApp out on your click. */
export function CustomerUpdates({ workflowId, detail }: { workflowId: string; detail: ProjectControlDetail }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [channel, setChannel] = useState<"email" | "whatsapp">(detail.contact.phone && detail.whatsApp.ready ? "whatsapp" : "email");
  const [recipient, setRecipient] = useState(channel === "whatsapp" ? (detail.contact.phone ?? "") : (detail.contact.email ?? ""));
  const [name, setName] = useState(detail.contact.name ?? "");
  const open = detail.updates.find((u) => u.status === "drafting" || u.status === "pending");

  useEffect(() => {
    if (open?.status !== "drafting") return;
    const timer = setInterval(() => router.refresh(), 5_000);
    return () => clearInterval(timer);
  }, [open?.status, router]);

  function switchChannel(next: "email" | "whatsapp") {
    setChannel(next);
    setRecipient(next === "whatsapp" ? (detail.contact.phone ?? "") : (detail.contact.email ?? ""));
  }

  function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error ?? "Fehlgeschlagen.");
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {!open && (
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            run(() => draftCustomerUpdateAction(workflowId, { channel, recipient: recipient.trim(), recipientName: name.trim() || null }));
          }}
        >
          <div className="flex gap-1" role="radiogroup" aria-label="Kanal">
            {(["email", "whatsapp"] as const).map((item) => (
              <button
                key={item}
                type="button"
                role="radio"
                aria-checked={channel === item}
                onClick={() => switchChannel(item)}
                className={cn("rounded-[8px] px-3 py-1.5 text-[11.5px] font-semibold", channel === item ? "bg-ink text-surface" : "text-muted hover:bg-surface-2")}
              >
                {item === "email" ? "E-Mail" : "WhatsApp"}
              </button>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-[11.5px]">
              <span className="font-semibold text-ink">{channel === "email" ? "E-Mail-Adresse" : "Handynummer"}</span>
              <input className="input" value={recipient} onChange={(event) => setRecipient(event.target.value)} inputMode={channel === "whatsapp" ? "tel" : "email"} />
            </label>
            <label className="flex flex-col gap-1 text-[11.5px]">
              <span className="font-semibold text-ink">Name</span>
              <input className="input" maxLength={200} value={name} onChange={(event) => setName(event.target.value)} placeholder="z. B. Frau Muster" />
            </label>
          </div>
          {channel === "whatsapp" && !detail.whatsApp.ready && (
            <p className="text-[11px] text-amber-700">WhatsApp ist noch nicht eingerichtet. {agentName("customer-report")} kann den Text schon schreiben, senden geht erst danach.</p>
          )}
          {channel === "whatsapp" && (
            <p className="text-[10.5px] text-muted">
              Geht als WhatsApp-Vorlage <code>{detail.whatsApp.template}</code> raus. Die Vorlage muss einmal in Meta angelegt und freigegeben sein (Kategorie „Utility“, Text mit {"{{1}}"} Name, {"{{2}}"} Nachricht, {"{{3}}"} Link).
            </p>
          )}
          <div>
            <button type="submit" className="btn btn-primary" disabled={pending || recipient.trim().length < 5}>
              {agentName("customer-report")} schreibt das Update
            </button>
          </div>
        </form>
      )}

      {open?.status === "drafting" && <p className="text-[12px] text-muted">{agentName("customer-report")} schreibt gerade das Update …</p>}

      {open?.status === "pending" && open.channel === "email" && (
        <div className="flex flex-col gap-2">
          <p className="whitespace-pre-line rounded-lg border border-line bg-surface-2/40 p-3 text-[12px] leading-relaxed text-ink">{open.body}</p>
          <p className="text-[11.5px] text-muted">
            Die E-Mail an {open.recipientName ?? open.recipient} liegt in den{" "}
            <Link href="/ai/approvals" className="font-semibold text-ink underline">
              Freigaben
            </Link>
            . Dort prüfen, anpassen und senden.
          </p>
        </div>
      )}

      {open?.status === "pending" && open.channel === "whatsapp" && (
        <PendingWhatsApp key={`${open.id}:${open.body}`} workflowId={workflowId} update={open} ready={detail.whatsApp.ready} pending={pending} run={run} />
      )}

      {error && <p className="text-[11.5px] text-rose-600">{error}</p>}

      {detail.updates.filter((u) => u.id !== open?.id).length > 0 && (
        <ul className="flex flex-col gap-1.5 border-t border-line pt-3">
          {detail.updates
            .filter((u) => u.id !== open?.id)
            .map((u) => (
              <li key={u.id} className="flex flex-col gap-1 text-[11.5px]">
                <p className="flex flex-wrap items-center gap-2">
                  <span className={cn("rounded-[5px] px-1.5 py-0.5 text-[10px] font-semibold", STATUS[u.status].className)}>{STATUS[u.status].label}</span>
                  <span className="text-muted">
                    {u.channel === "email" ? "E-Mail" : "WhatsApp"} an {u.recipientName ?? u.recipient} · {formatDateTime(u.sentAt ?? u.createdAt)}
                  </span>
                </p>
                {u.error && <p className="text-rose-600">{u.error}</p>}
                {u.body && (
                  <details>
                    <summary className="cursor-pointer text-muted">Text</summary>
                    <p className="mt-1 whitespace-pre-line text-ink">{u.body}</p>
                  </details>
                )}
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}

function PendingWhatsApp({
  workflowId,
  update,
  ready,
  pending,
  run,
}: {
  workflowId: string;
  update: CustomerUpdate;
  ready: boolean;
  pending: boolean;
  run: (action: () => Promise<{ ok: boolean; error?: string }>) => void;
}) {
  const [text, setText] = useState(update.body ?? "");
  const [confirm, setConfirm] = useState(false);
  const changed = text !== (update.body ?? "");

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[11.5px] text-muted">WhatsApp an {update.recipientName ?? "den Kunden"} (+{update.recipient})</p>
      <textarea className="input min-h-32" maxLength={900} value={text} onChange={(event) => setText(event.target.value)} />
      <p className="text-[10.5px] text-subtle">{text.length} / 900 Zeichen</p>
      <div className="flex flex-wrap items-center gap-2">
        {changed && (
          <button type="button" className="btn btn-secondary" disabled={pending || text.trim().length < 20} onClick={() => run(() => editCustomerUpdateAction(workflowId, update.id, text.trim()))}>
            Änderung speichern
          </button>
        )}
        <label className="flex items-center gap-2 text-[12px] text-ink">
          <input type="checkbox" checked={confirm} onChange={(event) => setConfirm(event.target.checked)} />
          Text geprüft, an den Kunden senden
        </label>
        <button type="button" className="btn btn-primary" disabled={pending || !confirm || !ready || changed} onClick={() => run(() => sendCustomerUpdateAction(workflowId, update.id))}>
          Per WhatsApp senden
        </button>
        <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => run(() => rejectCustomerUpdateAction(workflowId, update.id))}>
          Verwerfen
        </button>
      </div>
    </div>
  );
}
