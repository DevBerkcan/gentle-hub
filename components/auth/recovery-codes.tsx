"use client";

import { useState } from "react";
import { IconCheck, IconCopy } from "@/components/ui/icons";

/** Shown exactly once. The button to go on unlocks only after the person confirms having saved them. */
export function RecoveryCodes({ codes, doneHref }: { codes: string[]; doneHref: string }) {
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const text = `GentleHub Notfallcodes (jeder gilt einmal)\n\n${codes.join("\n")}\n`;

  function download() {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "gentlehub-notfallcodes.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-[10px] border border-emerald-300 bg-emerald-50/70 px-3 py-2.5 text-[12px] leading-relaxed text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-100">
        <strong>Zwei-Faktor-Anmeldung ist aktiv.</strong> Hier sind deine Notfallcodes, falls dein Handy weg ist. Jeder gilt einmal. Sie
        werden nur jetzt angezeigt.
      </div>
      <ul className="grid grid-cols-1 gap-1 rounded-[10px] border border-line bg-surface-2 p-3 text-center font-mono text-[12px] text-ink sm:grid-cols-2">
        {codes.map((code) => (
          <li key={code} className="whitespace-nowrap">
            {code}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-secondary h-9" onClick={download}>
          Als Datei speichern
        </button>
        <button type="button" className="btn btn-secondary h-9" onClick={copy}>
          {copied ? <IconCheck className="h-3.5 w-3.5" /> : <IconCopy className="h-3.5 w-3.5" />}
          {copied ? "Kopiert" : "Kopieren"}
        </button>
      </div>
      <label className="flex cursor-pointer items-start gap-2 text-[12px] text-ink">
        <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--accent)]" checked={saved} onChange={(event) => setSaved(event.target.checked)} />
        Ich habe die Codes sicher aufbewahrt, nicht nur auf diesem Handy.
      </label>
      {/* Full page load on purpose: everything is rendered fresh for the now verified session. */}
      <button type="button" className="btn btn-primary" disabled={!saved} onClick={() => window.location.assign(doneHref)}>
        Fertig
      </button>
    </div>
  );
}
