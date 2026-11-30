"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { devBrandingAction } from "@/app/actions";
import type { SiteContent } from "@/lib/site";
import { fontsHref, logoSvg } from "@/lib/site";
import { SiteTemplate } from "@/components/site/site-template";
import { agentName } from "@/lib/agent-personas";

/** Lara's branding and texts, rendered as a page: the user approves before anything is planned or built. */
export function BrandingReview({ workflowId, content, waiting }: { workflowId: string; content: SiteContent; waiting: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const { branding } = content;

  function run(action: "approve" | "redo") {
    setError(null);
    startTransition(async () => {
      const result = await devBrandingAction(workflowId, action);
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  }

  return (
    <section className="card flex flex-col gap-4 p-4" aria-labelledby="branding-heading">
      <link rel="stylesheet" href={fontsHref(branding.fonts)} />
      <div className="flex flex-wrap items-start gap-4">
        <div
          className="flex h-16 min-w-40 items-center justify-center rounded-[10px] border border-line px-4"
          style={{ background: branding.palette.background }}
          dangerouslySetInnerHTML={{ __html: logoSvg(branding, branding.palette.primary) }}
        />
        <div className="min-w-0 flex-1">
          <h2 id="branding-heading" className="text-[13px] font-semibold text-ink">
            Branding von {agentName("site-builder")}: {branding.name}
          </h2>
          {branding.slogan && <p className="text-[12px] text-muted">„{branding.slogan}“</p>}
          <p className="mt-1 text-[11px] text-muted">
            Schriften: {branding.fonts.heading} / {branding.fonts.body}
            {branding.tone?.address && ` · Ansprache: ${branding.tone.address}`}
            {branding.tone?.style && ` · ${branding.tone.style}`}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {Object.entries(branding.palette).map(([name, color]) => (
          <span key={name} className="flex items-center gap-1.5 rounded-full border border-line py-0.5 pl-0.5 pr-2.5 text-[10.5px] text-muted">
            <span className="h-5 w-5 rounded-full border border-line" style={{ background: color }} />
            {name} <code>{color}</code>
          </span>
        ))}
      </div>

      {content.notes && content.notes.length > 0 && (
        <div className="rounded-[8px] border border-amber-200 bg-amber-50/60 p-3 text-[11.5px] text-amber-900">
          <p className="font-semibold">Das fehlt noch vom Kunden</p>
          <ul className="mt-1 list-disc pl-4">
            {content.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      <details className="rounded-[10px] border border-line" open>
        <summary className="cursor-pointer list-none px-3 py-2 text-[12px] font-semibold text-ink">So sieht es aus: Seite mit allen Texten</summary>
        <div className="max-h-[640px] overflow-auto border-t border-line">
          <SiteTemplate content={content} preview />
        </div>
      </details>

      {waiting && (
        <div className="flex flex-col gap-2 rounded-[8px] border border-line p-3">
          <p className="text-[11.5px] text-muted">
            Mit der Freigabe sind Name, Farben, Schriften und Texte verbindlich: Yusuf plant danach den Bau, Claude Code übernimmt alles wörtlich.
            Nicht zufrieden? „Neu entwerfen“ schickt es zurück an {agentName("site-builder")}.
          </p>
          <label className="flex items-center gap-2 text-[12px] text-ink">
            <input type="checkbox" checked={confirm} onChange={(event) => setConfirm(event.target.checked)} />
            Branding und Texte geprüft
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" disabled={pending || !confirm} onClick={() => run("approve")}>
              Branding freigeben und Website bauen
            </button>
            <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => run("redo")}>
              Neu entwerfen
            </button>
          </div>
          {error && <p className="text-[11.5px] text-rose-600">{error}</p>}
        </div>
      )}
    </section>
  );
}
