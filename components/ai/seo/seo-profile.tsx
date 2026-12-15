"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { SeoGbp, SeoGbpLocation, SeoGbpPost, SeoGbpReviews } from "@/lib/types";
import {
  connectSeoGbpAction,
  disconnectSeoGbpAction,
  draftSeoGbpPostAction,
  draftSeoReviewReplyAction,
  publishSeoGbpPostAction,
  replySeoReviewAction,
  saveSeoGbpLocationAction,
} from "@/app/actions";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import { delta, number } from "./seo-format";

type Props = {
  projectId: string;
  gbp: SeoGbp;
  locations: SeoGbpLocation[] | null;
  reviews: SeoGbpReviews | null;
  posts: SeoGbpPost[] | null;
  liveError: string | null;
  status?: string;
};

const STATUS: Record<string, { text: string; ok: boolean }> = {
  connected: { text: "Unternehmensprofil verbunden.", ok: true },
  denied: { text: "Die Freigabe bei Google wurde abgebrochen.", ok: false },
  failed: { text: "Die Verbindung mit Google ist fehlgeschlagen. Bitte erneut versuchen.", ok: false },
};

export function SeoProfileView({ projectId, gbp, locations, reviews, posts, liveError, status }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function connect() {
    setError(null);
    startTransition(async () => {
      const result = await connectSeoGbpAction(projectId);
      if (!result.ok) setError(result.error);
      else window.location.href = result.url;
    });
  }

  function act(action: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error ?? "Fehler");
      router.refresh();
    });
  }

  const snapshot = gbp.snapshot;
  const notice = status ? STATUS[status] : undefined;

  return (
    <div className="flex flex-col gap-5">
      {notice && <p className={cn("rounded-[8px] px-3 py-2 text-[12px]", notice.ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700")}>{notice.text}</p>}
      {error && <p className="rounded-[8px] bg-rose-50 px-3 py-2 text-[12px] text-rose-700">{error}</p>}

      {!gbp.configured ? (
        <section className="card flex flex-col gap-2 px-4 py-3 text-[12px] text-ink">
          <h2 className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Einrichtung (einmalig)</h2>
          <ol className="list-decimal space-y-1 pl-4">
            <li>Im Google-Cloud-Projekt die Business Profile APIs beantragen (Formular „Business Profile API access“), danach „My Business Account Management“, „Business Information“ und „Business Profile Performance“ aktivieren.</li>
            <li>OAuth-Client (Webanwendung) anlegen, Weiterleitungs-URI: <code className="break-all rounded bg-surface-2 px-1">{gbp.redirectUri}</code></li>
            <li>Client-ID und Secret als <code>Seo:Google:OAuthClientId</code> und <code>Seo:Google:OAuthClientSecret</code> in den Secrets hinterlegen und die API deployen.</li>
          </ol>
        </section>
      ) : !gbp.connected ? (
        <section className="card flex flex-col gap-2 px-4 py-3">
          <h2 className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Verbinden</h2>
          <p className="text-[12px] text-muted">
            Mit dem Google-Konto anmelden, das das Profil verwaltet (Inhaber oder Manager). GentleHub liest Kennzahlen und Bewertungen; Antworten werden nur veröffentlicht, wenn du sie abschickst.
          </p>
          <div>
            <button type="button" className="btn btn-primary" disabled={pending} onClick={connect}>
              Mit Google verbinden
            </button>
          </div>
        </section>
      ) : (
        <section className="card flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div>
            <p className="text-[12.5px] font-semibold text-ink">{gbp.title ?? "Standort noch nicht gewählt"}</p>
            <p className="text-[11px] text-muted">Verbunden {gbp.connectedAt ? `am ${formatDate(gbp.connectedAt)}` : ""}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn" disabled={pending} onClick={connect}>
              Neu verbinden
            </button>
            <button type="button" className="btn" disabled={pending} onClick={() => act(() => disconnectSeoGbpAction(projectId))}>
              Trennen
            </button>
          </div>
        </section>
      )}

      {liveError && <p className="rounded-[8px] bg-amber-50 px-3 py-2 text-[12px] text-amber-900">{liveError}</p>}

      {locations && locations.length > 0 && (
        <section className="card flex flex-col gap-2 px-4 py-3">
          <h2 className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Standort wählen</h2>
          <ul className="flex flex-col divide-y divide-line">
            {locations.map((l) => (
              <li key={l.location} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold text-ink">{l.title}</p>
                  <p className="truncate text-[11px] text-muted">{[l.address, l.phone, l.website].filter(Boolean).join(" · ")}</p>
                </div>
                <button type="button" className="btn" disabled={pending} onClick={() => act(() => saveSeoGbpLocationAction(projectId, l.account, l.location))}>
                  Diesen Standort
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {snapshot && (
        <section className="flex flex-col gap-2" aria-labelledby="gbp-numbers">
          <h2 id="gbp-numbers" className="text-[11px] font-semibold uppercase tracking-wide text-subtle">
            Letzte 28 Tage {gbp.snapshotAt && <span className="normal-case">(Stand {formatDateTime(gbp.snapshotAt)})</span>}
          </h2>
          <div className="grid gap-2 sm:grid-cols-4">
            <div className="card px-3 py-2">
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-subtle">Bewertung</p>
              <p className="text-[18px] font-semibold text-ink">{snapshot.rating != null ? `${number(snapshot.rating, 1)} ★` : "–"}</p>
              <p className="text-[10.5px] text-muted">
                {snapshot.reviewCount} Bewertungen · {snapshot.newReviews} neu
              </p>
            </div>
            <div className={cn("card px-3 py-2", snapshot.unanswered > 0 && "ring-1 ring-amber-300")}>
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-subtle">Unbeantwortet</p>
              <p className={cn("text-[18px] font-semibold", snapshot.unanswered > 0 ? "text-amber-700" : "text-emerald-700")}>{snapshot.unanswered}</p>
            </div>
            {snapshot.metrics.slice(0, 2).map((m) => (
              <Metric key={m.name} label={m.label} current={m.current} previous={m.previous} />
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-5">
            {snapshot.metrics.slice(2).map((m) => (
              <Metric key={m.name} label={m.label} current={m.current} previous={m.previous} />
            ))}
          </div>
          {snapshot.nap && <Nap nap={snapshot.nap} />}
        </section>
      )}

      {reviews && <Reviews projectId={projectId} reviews={reviews} />}
      {posts && <Posts projectId={projectId} posts={posts} />}
    </div>
  );
}

function Metric({ label, current, previous }: { label: string; current: number; previous: number }) {
  const change = delta(current, previous);
  return (
    <div className="card px-3 py-2">
      <p className="text-[10.5px] font-semibold uppercase tracking-wide text-subtle">{label}</p>
      <p className="text-[18px] font-semibold tabular-nums text-ink">{number(current)}</p>
      {change && <p className={cn("text-[10.5px] tabular-nums", change.change >= 0 ? "text-emerald-700" : "text-rose-700")}>{change.label}</p>}
    </div>
  );
}

function Nap({ nap }: { nap: NonNullable<NonNullable<SeoGbp["snapshot"]>["nap"]> }) {
  const rows = [
    { label: "Telefon", value: nap.phone, checked: nap.phoneChecked, ok: nap.phoneOk, missing: "Keine Telefonnummer als Link oder im JSON-LD der Startseite gefunden." },
    { label: "Adresse", value: nap.address, checked: nap.addressChecked, ok: nap.addressOk, missing: "Im Profil ist keine Adresse hinterlegt." },
  ];
  return (
    <div className="card flex flex-col gap-1 px-4 py-3 text-[12px]">
      <p className="text-[10.5px] font-semibold uppercase tracking-wide text-subtle">Abgleich mit der Website</p>
      {rows.map((row) => (
        <p key={row.label} className="flex flex-wrap gap-x-2">
          <span className={cn("font-semibold", !row.checked ? "text-subtle" : row.ok ? "text-emerald-700" : "text-rose-700")}>
            {!row.checked ? "–" : row.ok ? "✓" : "✗"} {row.label}
          </span>
          <span className="text-muted">
            {!row.checked ? row.missing : row.ok ? `${row.value} steht so auch auf der Startseite.` : `${row.value} steht so nicht auf der Startseite. Website oder Profil angleichen.`}
          </span>
        </p>
      ))}
    </div>
  );
}

function Posts({ projectId, posts }: { projectId: string; posts: SeoGbpPost[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [topic, setTopic] = useState("");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const openFacts = /\[\[FAKT/i.test(text);

  function draft() {
    setError(null);
    setDone(false);
    startTransition(async () => {
      const result = await draftSeoGbpPostAction(projectId, topic.trim());
      if (!result.ok) setError(result.error);
      else setText(result.post);
    });
  }

  function publish() {
    setError(null);
    startTransition(async () => {
      const result = await publishSeoGbpPostAction(projectId, text.trim(), url.trim() || null);
      if (!result.ok) setError(result.error);
      else {
        setText("");
        setTopic("");
        setUrl("");
        setDone(true);
        router.refresh();
      }
    });
  }

  return (
    <section className="flex flex-col gap-2" aria-labelledby="gbp-posts">
      <h2 id="gbp-posts" className="text-[11px] font-semibold uppercase tracking-wide text-subtle">
        Beiträge
      </h2>
      <div className="card flex flex-col gap-2 px-4 py-3">
        <p className="text-[11.5px] text-muted">Regelmäßige Beiträge (z. B. alle ein bis zwei Wochen) zeigen Google ein aktives Unternehmen. Mara entwirft, veröffentlicht wird erst auf Klick.</p>
        <div className="flex flex-wrap gap-2">
          <input className="input min-w-[240px] flex-1" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Thema, z. B. „Neue XC40 Jahreswagen eingetroffen“" aria-label="Thema des Beitrags" />
          <button type="button" className="btn" onClick={draft} disabled={pending || topic.trim().length < 5}>
            {pending && !text ? "Mara schreibt …" : "Entwurf schreiben"}
          </button>
        </div>
        {text && (
          <>
            <textarea className="input min-h-[110px]" value={text} onChange={(e) => setText(e.target.value)} aria-label="Text des Beitrags" maxLength={1500} />
            <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Link für den Button „Mehr erfahren“ (optional, eigene Website)" aria-label="Link" />
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className="btn btn-primary" onClick={publish} disabled={pending || openFacts || text.trim().length < 20}>
                Bei Google veröffentlichen
              </button>
              <span className="text-[10.5px] text-subtle">{text.length} / 1500</span>
              {openFacts && <span className="text-[11.5px] text-amber-800">Erst alle [[FAKT: …]] ersetzen.</span>}
            </div>
          </>
        )}
        {done && <p className="text-[11.5px] text-emerald-700">Beitrag veröffentlicht.</p>}
        {error && <p className="text-[11.5px] text-rose-700">{error}</p>}
      </div>
      {posts.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {posts.map((post) => (
            <li key={post.name} className="card px-4 py-2 text-[12px]">
              <p className="text-[10.5px] text-subtle">
                {post.createdAt ? formatDate(post.createdAt) : ""} {post.state && post.state !== "LIVE" ? `· ${post.state}` : ""}
              </p>
              <p className="whitespace-pre-line text-ink">{post.summary}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Reviews({ projectId, reviews }: { projectId: string; reviews: SeoGbpReviews }) {
  return (
    <section className="flex flex-col gap-2" aria-labelledby="gbp-reviews">
      <h2 id="gbp-reviews" className="text-[11px] font-semibold uppercase tracking-wide text-subtle">
        Bewertungen ({reviews.total}{reviews.average != null ? `, Ø ${number(reviews.average, 1)} ★` : ""})
      </h2>
      <ul className="flex flex-col gap-2">
        {reviews.reviews.map((review) => (
          <ReviewItem key={review.name} projectId={projectId} review={review} />
        ))}
      </ul>
    </section>
  );
}

function ReviewItem({ projectId, review }: { projectId: string; review: SeoGbpReviews["reviews"][number] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [reply, setReply] = useState("");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function draft() {
    setError(null);
    setOpen(true);
    startTransition(async () => {
      const result = await draftSeoReviewReplyAction(projectId, { reviewName: review.name, reviewer: review.reviewer, stars: review.stars, comment: review.comment });
      if (!result.ok) setError(result.error);
      else setReply(result.reply);
    });
  }

  function send() {
    setError(null);
    startTransition(async () => {
      const result = await replySeoReviewAction(projectId, review.name, reply);
      if (!result.ok) setError(result.error);
      else {
        setOpen(false);
        router.refresh();
      }
    });
  }

  return (
    <li className={cn("card flex flex-col gap-1.5 px-4 py-3", !review.reply && "ring-1 ring-amber-200")}>
      <p className="flex flex-wrap items-center gap-2 text-[12px]">
        <span className="font-semibold text-ink">{review.reviewer}</span>
        <span className="text-amber-500" aria-label={`${review.stars} Sterne`}>
          {"★".repeat(review.stars)}
          <span className="text-slate-300">{"★".repeat(5 - review.stars)}</span>
        </span>
        {review.createdAt && <span className="text-[11px] text-subtle">{formatDate(review.createdAt)}</span>}
      </p>
      {review.comment && <p className="whitespace-pre-line text-[12px] text-ink">{review.comment}</p>}
      {review.reply ? (
        <p className="rounded-[6px] bg-surface-2 px-3 py-2 text-[11.5px] text-muted">
          <span className="font-semibold">Antwort:</span> {review.reply}
        </p>
      ) : !open ? (
        <div>
          <button type="button" className="btn" onClick={draft} disabled={pending}>
            Antwort entwerfen
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <textarea className="input min-h-[90px]" value={reply} onChange={(e) => setReply(e.target.value)} placeholder={pending ? "Mara schreibt …" : "Antwort"} disabled={pending && !reply} />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-primary" onClick={send} disabled={pending || reply.trim().length < 2}>
              Bei Google veröffentlichen
            </button>
            <button type="button" className="btn" onClick={draft} disabled={pending}>
              Neu entwerfen
            </button>
            <button type="button" className="text-[11.5px] text-muted hover:text-ink" onClick={() => setOpen(false)}>
              Abbrechen
            </button>
          </div>
          <p className="text-[10.5px] text-subtle">Die Antwort ist öffentlich sichtbar. Bitte vor dem Veröffentlichen lesen und anpassen.</p>
        </div>
      )}
      {error && <p className="text-[11.5px] text-rose-700">{error}</p>}
    </li>
  );
}
