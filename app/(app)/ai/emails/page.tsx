import type { Metadata } from "next";
import Link from "next/link";
import { getEmailConnectionsData, getInboxPageData } from "@/lib/data";
import { IMPORTANCE } from "@/lib/ai-format";
import { cn } from "@/lib/cn";
import { PageHeader } from "@/components/ui/page-header";
import { EmailList } from "@/components/ai/email-list";
import { MailboxOverview, MarkAllReadButton, RefreshInboxButton } from "@/components/ai/mailbox-overview";
import { IconArrowRight } from "@/components/ui/icons";

export const metadata: Metadata = { title: "Posteingang" };

type Search = { customer?: string | string[]; importance?: string | string[]; mailbox?: string | string[]; unread?: string | string[]; page?: string | string[] };

function first(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AiEmailsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const customerOnly = first(params.customer) === "1";
  const rawImportance = first(params.importance);
  const importance = rawImportance && rawImportance in IMPORTANCE ? rawImportance : undefined;
  const unread = first(params.unread) === "1";
  const page = Math.min(Math.max(Number.parseInt(first(params.page) ?? "1", 10) || 1, 1), 1000);

  const connections = await getEmailConnectionsData();
  // An unknown or removed mailbox in the URL falls back to the shared inbox.
  const requested = first(params.mailbox);
  const mailbox = connections.items.find((connection) => connection.id === requested)?.id;
  const { emails, hasMore } = await getInboxPageData(mailbox, customerOnly, importance, unread, page);
  const unreadCount = connections.items.reduce((sum, item) => sum + (!mailbox || item.id === mailbox ? item.unreadCount : 0), 0);
  const filtered = customerOnly || unread || Boolean(importance);

  function href(next: Partial<{ customer: boolean; importance: string | undefined; mailbox: string | undefined; unread: boolean; page: number }>) {
    const query = new URLSearchParams();
    const c = next.customer ?? customerOnly;
    const i = "importance" in next ? next.importance : importance;
    const m = "mailbox" in next ? next.mailbox : mailbox;
    if (c) query.set("customer", "1");
    if (i) query.set("importance", i);
    if (m) query.set("mailbox", m);
    if (next.unread ?? unread) query.set("unread", "1");
    if (next.page && next.page > 1) query.set("page", String(next.page));
    return query.size > 0 ? `/ai/emails?${query.toString()}` : "/ai/emails";
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="AI Operations"
        title="Posteingang"
        description="Alle Mails deiner Postfächer auf einer Seite. Neue Mails werden alle 5 Minuten abgerufen."
        action={
          <div className="flex flex-wrap items-start justify-end gap-2">
            <Link href="/ai/connections" className="btn btn-ghost">
              Postfächer verwalten
              <IconArrowRight className="h-3.5 w-3.5" />
            </Link>
            <RefreshInboxButton disabled={!connections.items.some((connection) => connection.isEnabled)} />
          </div>
        }
      />

      {connections.items.length > 0 && (
        <MailboxOverview
          connections={connections.items}
          active={mailbox}
          hrefs={Object.fromEntries([
            ["all", href({ mailbox: undefined })],
            ...connections.items.map((connection) => [connection.id, href({ mailbox: connection.id })]),
          ])}
        />
      )}

      <nav className="flex flex-wrap items-center gap-1.5" aria-label="Filter">
        <Link href={href({ unread: !unread })} className={cn("chip", unread && "bg-navy text-white")} aria-pressed={unread}>
          Nur ungelesene
        </Link>
        <Link href={href({ customer: !customerOnly })} className={cn("chip", customerOnly && "bg-navy text-white")} aria-pressed={customerOnly}>
          Nur Kundenanfragen
        </Link>
        <span className="mx-1 h-4 w-px bg-line" />
        <Link href={href({ importance: undefined })} className={cn("chip", !importance && "bg-navy text-white")}>
          Alle
        </Link>
        {(["urgent", "high", "normal", "low"] as const).map((key) => (
          <Link key={key} href={href({ importance: key })} className={cn("chip", importance === key && "bg-navy text-white")}>
            {IMPORTANCE[key].label}
          </Link>
        ))}
        <span className="ml-auto flex items-center gap-2">
          <MarkAllReadButton mailbox={mailbox} disabled={unreadCount === 0} />
        </span>
      </nav>

      <EmailList
        emails={emails}
        emptyTitle={filtered ? "Keine passenden E-Mails" : undefined}
        emptyDescription={
          filtered ? "Mit diesen Filtern gibt es nichts zu sehen." : connections.items.length === 0 ? "Verbinde zuerst unter „Verbindungen“ ein Postfach." : undefined
        }
      />

      {(page > 1 || hasMore) && (
        <nav className="flex items-center justify-between text-[12px]" aria-label="Seiten">
          {page > 1 ? (
            <Link href={href({ page: page - 1 })} className="btn btn-secondary h-8 text-[11.5px]">
              Neuere
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted">Seite {page}</span>
          {hasMore ? (
            <Link href={href({ page: page + 1 })} className="btn btn-secondary h-8 text-[11.5px]">
              Ältere
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
