"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { mailboxStatusAction, markAllEmailsReadAction, syncAllMailboxesAction } from "@/app/actions";
import { cn } from "@/lib/cn";
import { formatDateTime, formatRelative } from "@/lib/format";
import type { EmailConnection } from "@/lib/types";
import { IconAlert, IconCheck, IconLoader, IconMail, IconRefresh } from "@/components/ui/icons";

const POLL_MS = 3_000;
const MAX_WAIT_MS = 90_000;

/** "Jetzt aktualisieren": queues a sync for every active mailbox and waits until all have reported back. */
export function RefreshInboxButton({ disabled }: { disabled?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  async function run() {
    setBusy(true);
    setMessage(null);
    const started = await syncAllMailboxesAction();
    if (!started.ok) {
      setBusy(false);
      setMessage({ tone: "error", text: started.error });
      return;
    }

    const requested = new Date(started.requestedAt).getTime();
    const deadline = Date.now() + MAX_WAIT_MS;
    let open = started.connectionIds.length;
    let failed = 0;
    while (alive.current && open > 0 && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, POLL_MS));
      const status = await mailboxStatusAction();
      if (!status.ok) continue;
      const wanted = status.items.filter((item) => started.connectionIds.includes(item.id));
      const done = wanted.filter((item) => item.lastSyncAt && new Date(item.lastSyncAt).getTime() >= requested);
      open = wanted.length - done.length;
      failed = done.filter((item) => item.lastSyncStatus === "error").length;
    }

    if (!alive.current) return;
    setBusy(false);
    if (open > 0) setMessage({ tone: "error", text: `${open} ${open === 1 ? "Postfach antwortet" : "Postfächer antworten"} noch nicht. Der Abruf läuft im Hintergrund weiter.` });
    else if (failed > 0) setMessage({ tone: "error", text: `Aktualisiert. ${failed} ${failed === 1 ? "Postfach meldet" : "Postfächer melden"} einen Fehler.` });
    else setMessage({ tone: "ok", text: "Alle Postfächer sind aktuell." });
    router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" onClick={run} disabled={busy || disabled} className="btn btn-primary">
        {busy ? <IconLoader className="h-3.5 w-3.5" /> : <IconRefresh className="h-3.5 w-3.5" />}
        {busy ? "Wird aktualisiert …" : "Jetzt aktualisieren"}
      </button>
      {message && (
        <p
          role="status"
          className={cn("max-w-64 text-right text-[10.5px] font-medium", message.tone === "ok" ? "text-emerald-700 dark:text-emerald-300" : "text-rose-600")}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}

export function MarkAllReadButton({ mailbox, disabled }: { mailbox?: string; disabled?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    const result = await markAllEmailsReadAction(mailbox ?? null);
    setBusy(false);
    if (!result.ok) setError(result.error);
    else router.refresh();
  }

  return (
    <>
      <button type="button" onClick={run} disabled={busy || disabled} className="btn btn-ghost h-8 text-[11.5px]">
        {busy ? <IconLoader className="h-3.5 w-3.5" /> : <IconCheck className="h-3.5 w-3.5" />}
        Alle als gelesen markieren
      </button>
      {error && <span className="text-[10.5px] font-medium text-rose-600">{error}</span>}
    </>
  );
}

/** One tile per mailbox: filter, unread counter and fetch status in one place. */
export function MailboxOverview({ connections, active, hrefs }: { connections: EmailConnection[]; active?: string; hrefs: Record<string, string> }) {
  const unread = connections.reduce((sum, item) => sum + item.unreadCount, 0);

  return (
    <nav className="grid grid-cols-2 gap-2 lg:grid-cols-3 xl:grid-cols-4" aria-label="Postfächer">
      <Tile href={hrefs.all} active={!active} title="Alle Postfächer" subtitle={`${connections.length} ${connections.length === 1 ? "Postfach" : "Postfächer"}`} unread={unread} />
      {connections.map((item) => (
        <Tile
          key={item.id}
          href={hrefs[item.id]}
          active={active === item.id}
          title={item.label}
          subtitle={item.emailAddress === item.label ? undefined : item.emailAddress}
          unread={item.unreadCount}
          status={
            !item.isEnabled ? (
              <span className="text-subtle">Pausiert</span>
            ) : item.lastSyncStatus === "error" ? (
              <span className="flex items-start gap-1 text-rose-600" title={item.lastError ?? undefined}>
                <IconAlert className="mt-px h-3 w-3 shrink-0" />
                <span className="line-clamp-2">{item.lastError ?? "Fehler beim Abruf"}</span>
              </span>
            ) : item.lastSyncAt ? (
              <span className="text-subtle" title={formatDateTime(item.lastSyncAt)} suppressHydrationWarning>
                Abgerufen {formatRelative(item.lastSyncAt)}
              </span>
            ) : (
              <span className="text-subtle">Erster Abruf steht an</span>
            )
          }
        />
      ))}
    </nav>
  );
}

function Tile({
  href,
  active,
  title,
  subtitle,
  unread,
  status,
}: {
  href: string;
  active: boolean;
  title: string;
  subtitle?: string;
  unread: number;
  status?: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn("card flex items-start gap-2.5 p-3 transition hover:bg-surface-2/60", active && "border-accent ring-1 ring-accent")}
    >
      <IconMail className={cn("mt-0.5 h-4 w-4 shrink-0", active ? "text-accent" : "text-subtle")} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[12.5px] font-semibold text-ink">{title}</span>
        {subtitle && <span className="truncate text-[11px] text-muted">{subtitle}</span>}
        {status && <span className="text-[10.5px]">{status}</span>}
      </span>
      {unread > 0 && (
        <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] font-semibold text-accent" aria-label={`${unread} ungelesen`}>
          {unread}
        </span>
      )}
    </Link>
  );
}
