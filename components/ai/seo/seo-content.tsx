"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { SeoContent, SeoContentDraft } from "@/lib/types";
import { createSeoContentAction, deleteSeoContentAction, orderSeoContentAction, saveSeoContentAction } from "@/app/actions";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/cn";
import { agentName } from "@/lib/agent-personas";

const LANGUAGES = [
  { value: "de", label: "Deutsch" },
  { value: "en", label: "Englisch" },
  { value: "ar", label: "Arabisch" },
  { value: "tr", label: "Türkisch" },
];

const STATUS: Record<SeoContentDraft["status"], { label: string; className: string }> = {
  queued: { label: "wartet", className: "bg-sky-50 text-sky-700" },
  running: { label: "schreibt …", className: "bg-sky-50 text-sky-700" },
  draft: { label: "Entwurf", className: "bg-amber-50 text-amber-800" },
  failed: { label: "fehlgeschlagen", className: "bg-rose-50 text-rose-700" },
  ordered: { label: "beauftragt", className: "bg-emerald-50 text-emerald-700" },
};

export function SeoContentView({ projectId, data }: { projectId: string; data: SeoContent }) {
  const router = useRouter();
  const mara = agentName("seo-content");

  useEffect(() => {
    if (!data.running) return;
    const timer = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(timer);
  }, [data.running, router]);

  return (
    <div className="flex flex-col gap-5">
      <p className="text-[12px] text-muted">
        {mara} schreibt Seiten und Artikel nur aus den Fakten der Website (llms.txt, Startseite, bestehende Seite) und den echten Suchanfragen. Was sie nicht weiß, markiert sie als{" "}
        <code className="rounded bg-surface-2 px-1">[[FAKT: …]]</code>. Erst wenn alles ergänzt ist, geht der Text als Auftrag an Claude Code, der ihn als Pull Request einbaut.
      </p>
      <NewDraft projectId={projectId} data={data} />
      {!data.repo && <p className="rounded-[8px] bg-amber-50 px-3 py-2 text-[12px] text-amber-900">Für Aufträge an Claude Code im Website-Check das GitHub-Repository eintragen.</p>}
      <ul className="flex flex-col gap-3">
        {data.drafts.map((draft) => (
          <DraftItem key={draft.id} projectId={projectId} draft={draft} canOrder={Boolean(data.repo)} />
        ))}
      </ul>
    </div>
  );
}

function NewDraft({ projectId, data }: { projectId: string; data: SeoContent }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ kind: "model", topic: "", keyword: "", language: "de", pageUrl: "", instructions: "" });
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setErrors({});
    startTransition(async () => {
      const result = await createSeoContentAction(projectId, {
        kind: form.kind,
        topic: form.topic.trim(),
        keyword: form.keyword.trim() || null,
        language: form.language,
        pageUrl: form.pageUrl.trim() || null,
        instructions: form.instructions.trim() || null,
      });
      if (!result.ok) {
        setError(result.error);
        setErrors(result.errors ?? {});
        return;
      }
      setForm((f) => ({ ...f, topic: "", keyword: "", pageUrl: "", instructions: "" }));
      router.refresh();
    });
  }

  const hint = (key: string) => errors[key] && <span className="text-[11px] text-rose-700">{errors[key]}</span>;

  return (
    <section className="card flex flex-col gap-3 px-4 py-3">
      <h2 className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Neuer Entwurf</h2>
      {data.ideas.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {data.ideas.map((idea) => (
            <button
              key={idea.query}
              type="button"
              title={idea.action}
              className="rounded-[6px] bg-surface-2 px-2 py-1 text-[11px] text-ink hover:bg-violet-50"
              onClick={() => setForm((f) => ({ ...f, topic: idea.action.slice(0, 300), keyword: idea.query }))}
            >
              Idee: {idea.query}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] font-semibold text-ink">Art</span>
          <select className="input" value={form.kind} onChange={set("kind")}>
            {data.kinds.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </select>
          {hint("kind")}
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] font-semibold text-ink">Sprache</span>
          <select className="input" value={form.language} onChange={set("language")}>
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-[11.5px] font-semibold text-ink">Thema</span>
          <input className="input" value={form.topic} onChange={set("topic")} placeholder="Volvo XC40 gebraucht – Modellseite mit aktuellem Bestand" />
          {hint("topic")}
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] font-semibold text-ink">Haupt-Suchbegriff (optional)</span>
          <input className="input" value={form.keyword} onChange={set("keyword")} placeholder="volvo xc40 gebraucht wuppertal" />
          {hint("keyword")}
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] font-semibold text-ink">Bestehende Seite (bei „verbessern“)</span>
          <input className="input" value={form.pageUrl} onChange={set("pageUrl")} placeholder="https://www.example.de/leistungen" />
          {hint("pageUrl")}
        </label>
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-[11.5px] font-semibold text-ink">Hinweise für {agentName("seo-content")} (optional)</span>
          <textarea className="input min-h-[60px]" value={form.instructions} onChange={set("instructions")} placeholder="Zielgruppe Familien, Inzahlungnahme betonen, keine Preise nennen …" />
          {hint("instructions")}
        </label>
        <div className="flex items-center gap-3 sm:col-span-2">
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? "Wird beauftragt …" : "Entwurf schreiben lassen"}
          </button>
          {error && <span className="text-[11.5px] text-rose-700">{error}</span>}
        </div>
      </form>
    </section>
  );
}

function DraftItem({ projectId, draft, canOrder }: { projectId: string; draft: SeoContentDraft; canOrder: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [markdown, setMarkdown] = useState(draft.markdown ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const dirty = markdown !== (draft.markdown ?? "");
  const openFacts = /\[\[FAKT/i.test(markdown);

  function act(action: () => Promise<{ ok: boolean; error?: string }>, onSaved = false) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error ?? "Fehler");
      else if (onSaved) setSaved(true);
      router.refresh();
    });
  }

  const status = STATUS[draft.status];
  return (
    <li className="card flex flex-col gap-2 px-4 py-3">
      <details open={draft.status === "draft"}>
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2">
          <span className="min-w-0">
            <span className="text-[13px] font-semibold text-ink">{draft.topic}</span>
            <span className="ml-2 text-[11px] text-muted">
              {draft.kindLabel} · {draft.language.toUpperCase()} · {formatRelative(draft.createdAt)}
            </span>
          </span>
          <span className={cn("rounded-[5px] px-1.5 py-0.5 text-[10.5px] font-semibold", status.className)}>{status.label}</span>
        </summary>

        {draft.status === "failed" && <p className="mt-2 text-[12px] text-rose-700">{draft.error}</p>}
        {draft.status === "ordered" && draft.issueUrl && (
          <a href={draft.issueUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-[12px] font-semibold text-violet-700 hover:underline">
            Auftrag #{draft.issueNumber} an Claude Code →
          </a>
        )}

        {(draft.status === "draft" || draft.status === "ordered") && (
          <div className="mt-2 flex flex-col gap-2">
            {(draft.output?.factsNeeded?.length ?? 0) > 0 && draft.status === "draft" && (
              <p className="rounded-[6px] bg-amber-50 px-3 py-2 text-[11.5px] text-amber-900">
                <span className="font-semibold">Fehlende Fakten:</span> {draft.output!.factsNeeded!.join(" · ")}
              </p>
            )}
            <textarea
              className="input min-h-[360px] font-mono text-[11.5px]"
              value={markdown}
              onChange={(e) => {
                setMarkdown(e.target.value);
                setSaved(false);
              }}
              readOnly={draft.status !== "draft"}
              aria-label={`Text: ${draft.topic}`}
            />
            {draft.status === "draft" && (
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className="btn" disabled={pending || !dirty} onClick={() => act(() => saveSeoContentAction(projectId, draft.id, markdown), true)}>
                  Speichern
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={pending || dirty || openFacts || !canOrder}
                  onClick={() => act(() => orderSeoContentAction(projectId, draft.id))}
                  title={openFacts ? "Erst alle [[FAKT: …]] ergänzen" : dirty ? "Erst speichern" : undefined}
                >
                  Als PR beauftragen
                </button>
                <button type="button" className="text-[11.5px] text-muted hover:text-rose-700" disabled={pending} onClick={() => act(() => deleteSeoContentAction(projectId, draft.id))}>
                  Löschen
                </button>
                {saved && !dirty && <span className="text-[11.5px] text-emerald-700">Gespeichert.</span>}
                {openFacts && <span className="text-[11.5px] text-amber-800">Noch offene Fakten im Text.</span>}
              </div>
            )}
          </div>
        )}
        {draft.status === "failed" && (
          <button type="button" className="mt-2 text-[11.5px] text-muted hover:text-rose-700" disabled={pending} onClick={() => act(() => deleteSeoContentAction(projectId, draft.id))}>
            Löschen
          </button>
        )}
        {error && <p className="mt-1 text-[11.5px] text-rose-700">{error}</p>}
      </details>
    </li>
  );
}
