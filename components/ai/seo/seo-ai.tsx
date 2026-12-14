"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { SeoAiVisibility } from "@/lib/types";
import { addSeoPromptAction, deleteSeoPromptAction, runSeoAiAction, saveSeoBrandAction } from "@/app/actions";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/cn";

const ENGINE: Record<string, string> = { chatgpt: "ChatGPT (Websuche)", perplexity: "Perplexity" };

export function SeoAiView({ projectId, data }: { projectId: string; data: SeoAiVisibility }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [prompt, setPrompt] = useState("");
  const [brand, setBrand] = useState(data.brandTerms ?? "");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!data.running) return;
    const timer = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(timer);
  }, [data.running, router]);

  function run(action: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error ?? "Fehler");
      else after?.();
      router.refresh();
    });
  }

  const latest = data.latest;
  const prompts = latest ? [...new Set(latest.results.map((r) => r.prompt))] : [];

  return (
    <div className="flex flex-col gap-5">
      <p className="text-[12px] text-muted">
        Fragt ChatGPT{data.engines.includes("perplexity") ? " und Perplexity" : ""} über die offiziellen Schnittstellen mit Websuche, was Kunden fragen würden, und prüft, ob die Firma genannt oder als Quelle verlinkt wird.
        Läuft jede Woche mit dem Website-Check. KI-Antworten schwanken; der Trend über mehrere Wochen zählt.
      </p>

      {data.engines.length === 0 && <p className="rounded-[8px] bg-amber-50 px-3 py-2 text-[12px] text-amber-900">Keine KI-Suchmaschine verbunden.</p>}
      {data.lastError && !data.running && <p className="rounded-[8px] bg-rose-50 px-3 py-2 text-[12px] text-rose-700">Letzter Lauf fehlgeschlagen: {data.lastError}</p>}
      {error && <p className="rounded-[8px] bg-rose-50 px-3 py-2 text-[12px] text-rose-700">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card flex flex-col gap-2 px-4 py-3">
          <h2 className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Fragen ({data.prompts.length} von {data.maxPrompts})</h2>
          <ul className="flex flex-col gap-1">
            {data.prompts.map((p) => (
              <li key={p.id} className="flex items-start justify-between gap-2 text-[12px] text-ink">
                <span>{p.prompt}</span>
                <button type="button" className="shrink-0 text-[11px] text-muted hover:text-rose-700" disabled={pending} onClick={() => run(() => deleteSeoPromptAction(projectId, p.id))}>
                  Entfernen
                </button>
              </li>
            ))}
          </ul>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => addSeoPromptAction(projectId, prompt), () => setPrompt(""));
            }}
          >
            <input className="input flex-1" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Wo kaufe ich einen jungen Volvo XC60 in Wuppertal?" />
            <button type="submit" className="btn" disabled={pending || prompt.trim().length < 5}>
              Hinzufügen
            </button>
          </form>
        </section>

        <section className="card flex flex-col gap-2 px-4 py-3">
          <h2 className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Woran die Firma erkannt wird</h2>
          <p className="text-[11.5px] text-muted">Namen und Schreibweisen, durch Komma getrennt. Die Domain zählt immer.</p>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => saveSeoBrandAction(projectId, brand));
            }}
          >
            <input className="input flex-1" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Autocenter Kaddoura, Kaddoura" />
            <button type="submit" className="btn" disabled={pending}>
              Speichern
            </button>
          </form>
          <p className="text-[11px] text-subtle">Aktuell: {data.terms.join(" · ")}</p>
          <div className="pt-2">
            <button type="button" className="btn btn-primary" disabled={pending || data.running || data.prompts.length === 0} onClick={() => run(() => runSeoAiAction(projectId))}>
              {data.running ? "Fragt gerade …" : "Jetzt prüfen"}
            </button>
          </div>
        </section>
      </div>

      {latest && (
        <section className="flex flex-col gap-2" aria-labelledby="ai-results">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="ai-results" className="text-[11px] font-semibold uppercase tracking-wide text-subtle">
              Ergebnis vom {formatDateTime(latest.run.completedAt ?? latest.run.createdAt)}
            </h2>
            <p className="text-[12px] text-ink">
              In <strong>{latest.run.mentioned ?? 0}</strong> von {latest.run.checks ?? 0} Antworten genannt
            </p>
          </div>
          {data.history.length > 1 && (
            <p className="text-[11px] text-muted">
              Verlauf: {[...data.history].reverse().map((h) => `${h.mentioned ?? 0}/${h.checks ?? 0}`).join(" → ")}
            </p>
          )}
          <ul className="flex flex-col gap-2">
            {prompts.map((p) => (
              <li key={p} className="card flex flex-col gap-2 px-4 py-3">
                <p className="text-[12.5px] font-semibold text-ink">„{p}“</p>
                {latest.results
                  .filter((r) => r.prompt === p)
                  .map((r) => (
                    <div key={r.engine} className="flex flex-col gap-1 rounded-[8px] bg-surface-2 px-3 py-2">
                      <p className="flex flex-wrap items-center gap-2 text-[11.5px]">
                        <span className="font-semibold text-ink">{ENGINE[r.engine] ?? r.engine}</span>
                        {r.error ? (
                          <span className="text-rose-700">{r.error}</span>
                        ) : (
                          <>
                            <span className={cn("rounded-[5px] px-1.5 py-0.5 font-semibold", r.mentioned ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600")}>
                              {r.mentioned ? "genannt" : "nicht genannt"}
                            </span>
                            {r.cited && <span className="rounded-[5px] bg-violet-100 px-1.5 py-0.5 font-semibold text-violet-800">als Quelle verlinkt</span>}
                          </>
                        )}
                      </p>
                      {r.excerpt && <p className="whitespace-pre-line text-[11.5px] text-muted">{r.excerpt}</p>}
                      {r.sources.length > 0 && (
                        <p className="break-all text-[10.5px] text-subtle">
                          Quellen: {r.sources.map((s) => { try { return new URL(s).hostname.replace(/^www\./, ""); } catch { return s; } }).filter((v, i, a) => a.indexOf(v) === i).join(" · ")}
                        </p>
                      )}
                    </div>
                  ))}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
