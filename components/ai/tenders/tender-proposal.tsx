"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { tenderProposalAction } from "@/app/actions";
import type { TenderProposal } from "@/lib/types";
import { formatEur } from "@/lib/ai-format";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import { CopyButton } from "@/components/ui/copy-button";
import { RequirementList } from "@/components/ai/requirements-view";
import { agentName } from "@/lib/agent-personas";

const EVIDENCE: Record<string, { label: string; className: string }> = {
  available: { label: "vorhanden", className: "bg-emerald-100 text-emerald-800" },
  missing: { label: "fehlt", className: "bg-rose-100 text-rose-700" },
  check: { label: "prüfen", className: "bg-amber-100 text-amber-800" },
};

/** Nora's bid package: everything to copy into the portal. Submitting stays with you. */
export function TenderProposalPanel({ tenderId, proposal, canStart }: { tenderId: string; proposal?: TenderProposal | null; canStart: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const working = proposal?.status === "working";
  const content = proposal?.status === "ready" ? proposal.content : null;

  useEffect(() => {
    if (!working) return;
    const timer = setInterval(() => router.refresh(), 6_000);
    return () => clearInterval(timer);
  }, [working, router]);

  function start() {
    setError(null);
    startTransition(async () => {
      const result = await tenderProposalAction(tenderId);
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  }

  const sheet = content?.priceSheet;
  const priceText = sheet
    ? [
        ...sheet.rows.map((r) => `${r.title}\t${r.roleLabel}\t${r.hours} h\t${formatEur(r.rateEur)}/h\t${formatEur(r.totalEur)}`),
        `Summe netto\t\t${sheet.hours} h\t\t${formatEur(sheet.netEur)}`,
        `zzgl. 19 % USt.\t\t\t\t${formatEur(sheet.vatEur)}`,
        `Gesamt brutto\t\t\t\t${formatEur(sheet.grossEur)}`,
      ].join("\n")
    : "";

  return (
    <section className="card flex flex-col gap-4 p-4" aria-labelledby="proposal-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="proposal-heading" className="text-[13px] font-semibold text-ink">
            Antragspaket
          </h2>
          <p className="text-[11px] text-muted">
            {working
              ? `${agentName("tender-scout")} schreibt das Antragspaket gerade (ein bis zwei Minuten).`
              : content
                ? `Fertig ${proposal?.at ? formatDateTime(proposal.at) : ""}. Prüfen, ergänzen und selbst über das Portal einreichen.`
                : `Anschreiben, Leistungsbeschreibung, Preisblatt aus deinen Stundensätzen und Nachweis-Checkliste.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {content && (
            <a href={`/ai/ausschreibungen/${tenderId}/paket`} className="btn btn-primary" download>
              Bewerbungspaket herunterladen (ZIP)
            </a>
          )}
          {(canStart || content || proposal?.status === "failed") && (
            <button type="button" className={cn("btn", content ? "btn-secondary" : "btn-primary")} disabled={pending || working} onClick={start}>
              {content ? "Neu schreiben" : "Antragspaket schreiben"}
            </button>
          )}
        </div>
      </div>
      {proposal?.status === "failed" && <p className="text-[11.5px] text-rose-600">{proposal.error ?? "Fehlgeschlagen."}</p>}
      {error && <p className="text-[11.5px] text-rose-600">{error}</p>}

      {content && (
        <>
          <p className="rounded-lg bg-surface-2/60 p-2 text-[11px] text-muted">
            Das ZIP enthält Anschreiben, Leistungsbeschreibung, Preisblatt, Referenzblatt und Eigenerklärungen als Word-Dateien plus die passenden
            Nachweise aus der{" "}
            <Link href="/ai/ausschreibungen/unterlagen" className="font-semibold text-ink underline-offset-2 hover:underline">
              Bewerbungsmappe
            </Link>
            . Vor dem Hochladen prüfen, unterschreiben und Platzhalter in [Klammern] ergänzen.
          </p>
          {content.coverLetter && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Anschreiben</p>
                <CopyButton value={content.coverLetter} label="Kopieren" showLabel />
              </div>
              <p className="whitespace-pre-line rounded-lg border border-line bg-surface-2/40 p-3 text-[12px] leading-relaxed text-ink">{content.coverLetter}</p>
            </div>
          )}

          {content.solution && (
            <details className="rounded-lg border border-line p-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[12px] font-semibold text-ink">
                Leistungsbeschreibung und Lösungskonzept
                <CopyButton value={content.solution} label="Kopieren" showLabel />
              </summary>
              <p className="mt-3 whitespace-pre-line text-[12px] leading-relaxed text-ink">{content.solution}</p>
            </details>
          )}

          {sheet && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Preisblatt</p>
                <CopyButton value={priceText} label="Als Tabelle kopieren" showLabel />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[11.5px]">
                  <thead className="text-subtle">
                    <tr>
                      <th className="py-1 pr-3 font-semibold">Arbeitspaket</th>
                      <th className="py-1 pr-3 font-semibold">Rolle</th>
                      <th className="py-1 pr-3 text-right font-semibold">Stunden</th>
                      <th className="py-1 pr-3 text-right font-semibold">Satz</th>
                      <th className="py-1 text-right font-semibold">Summe</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sheet.rows.map((row, index) => (
                      <tr key={index} className="border-t border-line">
                        <td className="py-1.5 pr-3 text-ink">{row.title}</td>
                        <td className="py-1.5 pr-3 text-muted">{row.roleLabel}</td>
                        <td className="py-1.5 pr-3 text-right tabular-nums">{row.hours}</td>
                        <td className="py-1.5 pr-3 text-right tabular-nums text-muted">{formatEur(row.rateEur)}</td>
                        <td className="py-1.5 text-right tabular-nums text-ink">{formatEur(row.totalEur)}</td>
                      </tr>
                    ))}
                    <tr className="border-t border-line-strong font-semibold">
                      <td className="py-1.5 pr-3" colSpan={2}>Summe netto</td>
                      <td className="py-1.5 pr-3 text-right tabular-nums">{sheet.hours}</td>
                      <td />
                      <td className="py-1.5 text-right tabular-nums">{formatEur(sheet.netEur)}</td>
                    </tr>
                    <tr className="text-muted">
                      <td className="py-1 pr-3" colSpan={4}>zzgl. 19 % USt.</td>
                      <td className="py-1 text-right tabular-nums">{formatEur(sheet.vatEur)}</td>
                    </tr>
                    <tr className="font-semibold">
                      <td className="py-1 pr-3" colSpan={4}>Gesamt brutto</td>
                      <td className="py-1 text-right tabular-nums">{formatEur(sheet.grossEur)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-[10.5px] text-subtle">Stunden von {agentName("tender-scout")}, Preise aus deinen Stundensätzen (Schätz-Einstellungen). Vor dem Einreichen prüfen.</p>
            </div>
          )}

          {content.evidence && content.evidence.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Nachweis-Checkliste</p>
              <ul className="flex flex-col gap-1.5">
                {content.evidence.map((item, index) => {
                  const state = EVIDENCE[item.status ?? "check"] ?? EVIDENCE.check;
                  return (
                    <li key={index} className="flex items-start gap-2 text-[12px]">
                      <span className={cn("mt-0.5 shrink-0 rounded-[5px] px-1.5 py-0.5 text-[10px] font-semibold", state.className)}>{state.label}</span>
                      <span className="text-ink">
                        {item.item}
                        {item.note && <span className="text-muted"> · {item.note}</span>}
                        {item.documentId && (
                          <a href={`/ai/ausschreibungen/unterlagen/dokumente/${item.documentId}`} className="ml-1 text-[11px] font-semibold text-emerald-700 underline-offset-2 hover:underline">
                            Dokument aus der Mappe
                          </a>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {content.references && content.references.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Referenzen für diese Ausschreibung</p>
              {content.references.map((reference, index) => (
                <div key={reference.id ?? index} className="rounded-lg border border-line p-3">
                  {reference.why && <p className="text-[11px] text-muted">Warum: {reference.why}</p>}
                  <p className="mt-1 whitespace-pre-line text-[12px] leading-relaxed text-ink">{reference.text}</p>
                </div>
              ))}
            </div>
          )}

          {content.declarations && content.declarations.length > 0 && (
            <details className="rounded-lg border border-line p-3">
              <summary className="cursor-pointer list-none text-[12px] font-semibold text-ink">Eigenerklärungen (Entwurf, {content.declarations.length})</summary>
              <div className="mt-3 flex flex-col gap-3">
                {content.declarations.map((declaration, index) => (
                  <div key={index}>
                    <p className="text-[12px] font-semibold text-ink">{declaration.title}</p>
                    <p className="whitespace-pre-line text-[12px] leading-relaxed text-ink">{declaration.text}</p>
                  </div>
                ))}
              </div>
            </details>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <RequirementList title="Zeitplan" items={content.timeline?.map((t) => `${t.phase}: ${t.weeks} Wochen`)} />
            <RequirementList title="Bieterfragen" items={content.bidderQuestions} />
            <RequirementList title="Annahmen" items={content.assumptions} />
          </div>
        </>
      )}
    </section>
  );
}
