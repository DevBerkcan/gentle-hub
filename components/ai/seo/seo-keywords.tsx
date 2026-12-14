"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { SeoKeywords } from "@/lib/types";
import { addSeoKeywordsAction, deleteSeoKeywordAction } from "@/app/actions";
import { cn } from "@/lib/cn";
import { number } from "./seo-format";

function Movement({ current, previous }: { current?: number | null; previous?: number | null }) {
  if (current == null || previous == null) return null;
  const diff = Math.round((previous - current) * 10) / 10; // lower position = better
  if (diff === 0) return <span className="text-[10.5px] text-muted">±0</span>;
  return <span className={cn("text-[10.5px] font-semibold tabular-nums", diff > 0 ? "text-emerald-700" : "text-rose-700")}>{diff > 0 ? `▲ ${number(diff, 1)}` : `▼ ${number(-diff, 1)}`}</span>;
}

function Sparkline({ values }: { values: (number | null | undefined)[] }) {
  const points = values.map((v, i) => ({ v, i })).filter((p): p is { v: number; i: number } => p.v != null);
  if (points.length < 2) return null;
  const max = Math.max(...points.map((p) => p.v), 10);
  const width = 80;
  const step = width / Math.max(1, values.length - 1);
  const path = points.map((p, index) => `${index === 0 ? "M" : "L"}${(p.i * step).toFixed(1)},${((p.v / max) * 22 + 1).toFixed(1)}`).join(" ");
  return (
    <svg width={width} height={24} viewBox={`0 0 ${width} 24`} aria-hidden className="text-violet-600">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function SeoKeywordsView({ projectId, data }: { projectId: string; data: SeoKeywords }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  function add(queries: string[]) {
    setError(null);
    startTransition(async () => {
      const result = await addSeoKeywordsAction(projectId, queries);
      if (!result.ok) setError(result.error);
      else setText("");
      router.refresh();
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      await deleteSeoKeywordAction(projectId, id);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-5">
      {!data.searchConsole && (
        <p className="rounded-[8px] bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
          Positionen kommen aus der Google Search Console. {data.gscProperty ? "Das Google-Service-Konto ist noch nicht hinterlegt." : "Bitte im Website-Check die Search-Console-Property eintragen."}
        </p>
      )}

      <section className="card flex flex-col gap-2 px-4 py-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Suchbegriffe beobachten</h2>
        <p className="text-[11.5px] text-muted">
          Ein Begriff pro Zeile, genau so, wie Kunden suchen. Die Position wird jede Woche mit dem Website-Check gemessen (Ø der letzten 7 Tage, echte Google-Daten).
        </p>
        <textarea className="input min-h-[80px]" value={text} onChange={(e) => setText(e.target.value)} placeholder={"volvo xc60 gebraucht wuppertal\nvolvo jahreswagen nrw"} />
        <div className="flex items-center gap-3">
          <button type="button" className="btn btn-primary" disabled={pending || !text.trim()} onClick={() => add(text.split("\n"))}>
            Hinzufügen
          </button>
          <span className="text-[11px] text-subtle">
            {data.keywords.length} von {data.max}
          </span>
          {error && <span className="text-[11.5px] text-rose-700">{error}</span>}
        </div>
        {data.suggestions.length > 0 && (
          <div className="flex flex-col gap-1 pt-1">
            <p className="text-[11px] font-semibold text-muted">Vorschläge aus der Search Console (Position 4–20):</p>
            <div className="flex flex-wrap gap-1.5">
              {data.suggestions.map((s) => (
                <button key={s.query} type="button" className="rounded-[6px] bg-surface-2 px-2 py-1 text-[11px] text-ink hover:bg-violet-50" onClick={() => add([s.query])} disabled={pending}>
                  + {s.query} <span className="text-muted">· Pos. {number(s.position, 1)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {data.keywords.length > 0 && (
        <section className="card overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="text-left text-[11px] text-subtle">
                <th className="px-4 py-2 font-semibold">Suchbegriff</th>
                <th className="px-2 py-2 text-right font-semibold">Position</th>
                <th className="px-2 py-2 font-semibold">Trend</th>
                <th className="px-2 py-2 text-right font-semibold">Klicks</th>
                <th className="px-2 py-2 text-right font-semibold">Impr.</th>
                <th className="px-2 py-2 font-semibold">Seite</th>
                <th className="px-2 py-2" />
              </tr>
            </thead>
            <tbody>
              {data.keywords.map((k) => {
                const [last, previous] = k.history;
                return (
                  <tr key={k.id} className="border-t border-line">
                    <td className="px-4 py-2 text-ink">{k.query}</td>
                    <td className="px-2 py-2 text-right font-semibold tabular-nums">
                      {last ? (last.position != null ? number(last.position, 1) : <span className="font-normal text-subtle">nicht gefunden</span>) : <span className="font-normal text-subtle">ab nächstem Check</span>}{" "}
                      <Movement current={last?.position} previous={previous?.position} />
                    </td>
                    <td className="px-2 py-2">
                      <Sparkline values={[...k.history].reverse().map((h) => h.position)} />
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">{last ? number(last.clicks) : "–"}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{last ? number(last.impressions) : "–"}</td>
                    <td className="max-w-[220px] truncate px-2 py-2 text-[11px] text-muted" title={last?.topPage ?? ""}>
                      {last?.topPage?.replace(/^https?:\/\/[^/]+/, "") || "–"}
                    </td>
                    <td className="px-2 py-2 text-right">
                      <button type="button" className="text-[11px] text-muted hover:text-rose-700" onClick={() => remove(k.id)} disabled={pending} aria-label={`${k.query} entfernen`}>
                        Entfernen
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
