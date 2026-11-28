"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { importTendersAction, searchTendersAction } from "@/app/actions";
import type { TenderSearchHit } from "@/lib/types";
import { formatEur } from "@/lib/ai-format";
import { formatDate } from "@/lib/format";
import { agentName } from "@/lib/agent-personas";

/** Free search at TED: nothing is stored until you take hits over, then Nora scores them. */
export function TenderSearch() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [text, setText] = useState("");
  const [days, setDays] = useState("30");
  const [hits, setHits] = useState<TenderSearchHit[] | null>(null);
  const [total, setTotal] = useState(0);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function search(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await searchTendersAction(text.trim() || null, Number(days) || 30);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setHits(result.items);
      setTotal(result.total);
      setChosen(new Set());
    });
  }

  function toggle(number: string) {
    setChosen((current) => {
      const next = new Set(current);
      if (next.has(number)) next.delete(number);
      else if (next.size < 20) next.add(number);
      return next;
    });
  }

  function importChosen() {
    setError(null);
    startTransition(async () => {
      const result = await importTendersAction([...chosen]);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setHits((current) => current?.map((hit) => (chosen.has(hit.number) ? { ...hit, imported: true } : hit)) ?? null);
      setChosen(new Set());
      setMessage(`${result.created} übernommen. ${agentName("tender-scout")} bewertet sie jetzt, die Ergebnisse erscheinen unten in der Liste.`);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={search} className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-56 flex-1 flex-col gap-1 text-[11.5px]">
          <span className="font-semibold text-ink">Suchbegriff</span>
          <input
            className="input"
            maxLength={100}
            placeholder="z. B. Onlineshop, Terminbuchung, Barrierefreiheit (leer = deine Einstellungen)"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-[11.5px]">
          <span className="font-semibold text-ink">Zeitraum</span>
          <select className="input" value={days} onChange={(event) => setDays(event.target.value)}>
            <option value="7">Letzte 7 Tage</option>
            <option value="30">Letzte 30 Tage</option>
            <option value="60">Letzte 60 Tage</option>
            <option value="90">Letzte 90 Tage</option>
          </select>
        </label>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending && !hits ? "Sucht…" : "Bei TED suchen"}
        </button>
      </form>
      <p className="text-[10.5px] text-muted">Sucht in ganz Deutschland. Nichts wird gespeichert, bis du Treffer übernimmst. Erst dann bewertet {agentName("tender-scout")} sie (KI-Kosten).</p>
      {error && <p className="text-[11.5px] text-rose-600">{error}</p>}
      {message && <p className="text-[11.5px] text-emerald-700">{message}</p>}

      {hits && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11.5px] text-muted">
              {total === 0 ? "Keine Treffer." : `${total} Treffer${total > hits.length ? `, die neuesten ${hits.length} angezeigt` : ""}.`}
            </p>
            {chosen.size > 0 && (
              <button type="button" className="btn btn-primary" disabled={pending} onClick={importChosen}>
                {chosen.size} übernehmen und bewerten lassen
              </button>
            )}
          </div>
          <ul className="flex flex-col gap-1.5">
            {hits.map((hit) => (
              <li key={hit.number} className="card flex items-start gap-3 p-3">
                <input
                  type="checkbox"
                  className="mt-1"
                  aria-label={`${hit.title} übernehmen`}
                  disabled={hit.imported}
                  checked={hit.imported || chosen.has(hit.number)}
                  onChange={() => toggle(hit.number)}
                />
                <div className="min-w-0 flex-1">
                  <a href={hit.url} target="_blank" rel="noreferrer" className="text-[12.5px] font-semibold text-ink hover:underline">
                    {hit.title}
                  </a>
                  <p className="flex flex-wrap gap-x-2 text-[11px] text-muted">
                    <span>{hit.buyer ?? "Auftraggeber unbekannt"}</span>
                    {hit.region && <span>· {hit.region}</span>}
                    {hit.publishedAt && <span>· veröffentlicht {formatDate(hit.publishedAt)}</span>}
                    {hit.deadlineAt && <span>· Frist {formatDate(hit.deadlineAt)}</span>}
                    {hit.valueEur != null && <span>· {formatEur(hit.valueEur)}</span>}
                    <span>· {hit.number}</span>
                  </p>
                  {hit.description && <p className="mt-1 line-clamp-2 text-[11px] text-muted">{hit.description}</p>}
                </div>
                {hit.imported && <span className="shrink-0 rounded-[5px] bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold text-muted">Schon in der Liste</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
