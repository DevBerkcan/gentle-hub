"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { reanalyzeEmailAction, removeMailboxAction, setMailboxStateAction, syncEmailConnectionAction, testEmailConnectionAction } from "@/app/actions";
import type { ConnectionTestResult } from "@/lib/types";
import { IconCheck, IconLoader, IconRefresh, IconSparkles, IconTrash, IconX } from "@/components/ui/icons";

export function MailboxActions({ id, address, enabled, analysis }: { id: string; address: string; enabled: boolean; analysis: boolean }) {
  const router = useRouter();
  const [test, setTest] = useState<ConnectionTestResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"test" | "sync" | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  function run(kind: "test" | "sync") {
    setError(null);
    setMessage(null);
    setTest(null);
    setBusy(kind);
    startTransition(async () => {
      if (kind === "test") {
        const result = await testEmailConnectionAction(id);
        if (!result.ok) setError(result.error);
        else setTest(result.result);
      } else {
        const result = await syncEmailConnectionAction(id);
        if (!result.ok) setError(result.error);
        else setMessage("Abruf eingeplant. Er läuft beim nächsten Job-Durchlauf (spätestens in einer Minute).");
      }
      setBusy(null);
      router.refresh();
    });
  }

  function change(action: () => ReturnType<typeof setMailboxStateAction>, done: string) {
    setError(null);
    setMessage(null);
    setTest(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error);
      else setMessage(done);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="flex cursor-pointer items-start gap-2 rounded-[8px] border border-line px-3 py-2 text-[11.5px]">
        <input
          type="checkbox"
          checked={analysis}
          disabled={pending}
          onChange={(event) => {
            const on = event.target.checked;
            change(
              () => setMailboxStateAction(id, { analysisEnabled: on }),
              on ? "KI eingeschaltet. Sie gilt für neue Mails ab jetzt." : "KI ausgeschaltet.",
            );
          }}
          className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
        />
        <span>
          <span className="font-semibold text-ink">KI für dieses Postfach</span>
          <span className="block text-[11px] leading-relaxed text-muted">
            Agenten lesen neue Mails, schreiben Antwortentwürfe und melden Wichtiges per Telegram. Das kostet KI-Budget und schickt
            Mailinhalte an den KI-Anbieter.
          </span>
        </span>
      </label>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => run("test")} disabled={pending} className="btn btn-secondary h-8 text-[11.5px]">
          {busy === "test" ? <IconLoader className="h-3.5 w-3.5" /> : <IconCheck className="h-3.5 w-3.5" />}
          Verbindung testen
        </button>
        <button type="button" onClick={() => run("sync")} disabled={pending || !enabled} className="btn btn-secondary h-8 text-[11.5px]">
          {busy === "sync" ? <IconLoader className="h-3.5 w-3.5" /> : <IconRefresh className="h-3.5 w-3.5" />}
          Jetzt abrufen
        </button>
        <button
          type="button"
          onClick={() => change(() => setMailboxStateAction(id, { isEnabled: !enabled }), enabled ? "Abruf pausiert." : "Abruf läuft wieder.")}
          disabled={pending}
          className="btn btn-secondary h-8 text-[11.5px]"
        >
          {enabled ? "Pausieren" : "Fortsetzen"}
        </button>
        <button type="button" onClick={() => setConfirmRemove(true)} disabled={pending} className="btn btn-ghost h-8 text-[11.5px] text-rose-600">
          <IconTrash className="h-3.5 w-3.5" />
          Entfernen
        </button>
      </div>
      {confirmRemove && (
        <div className="flex flex-col gap-2 rounded-[8px] border border-rose-200 bg-rose-50 px-3 py-2.5 text-[11.5px] text-rose-900" role="alertdialog" aria-label="Postfach entfernen">
          <p>
            <strong>{address}</strong> aus GentleHub entfernen? Das gespeicherte Passwort wird gelöscht und die Mails verschwinden aus dem
            Posteingang. Bei netcup bleibt alles, wie es ist.
          </p>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={pending}
              onClick={() => change(() => removeMailboxAction(id), "Postfach entfernt.")}
              className="btn btn-danger h-8 text-[11.5px]"
            >
              {pending && <IconLoader className="h-3.5 w-3.5" />}
              Endgültig entfernen
            </button>
            <button type="button" onClick={() => setConfirmRemove(false)} className="btn btn-ghost h-8 text-[11.5px]">
              Abbrechen
            </button>
          </div>
        </div>
      )}
      {test && <TestResult test={test} />}
      {message && (
        <p className="text-[11px] font-medium text-emerald-700" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="text-[11px] font-medium text-rose-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function TestResult({ test }: { test: ConnectionTestResult }) {
  return (
    <ul className="flex flex-col gap-1 text-[11px]" role="status">
      <TestLine ok={test.imapOk} label="Empfang (IMAP)" text={test.imapMessage} />
      <TestLine ok={test.smtpOk} label="Versand (SMTP)" text={test.smtpMessage} />
    </ul>
  );
}

function TestLine({ ok, label, text }: { ok: boolean; label: string; text?: string | null }) {
  return (
    <li className={ok ? "flex items-start gap-1.5 text-emerald-700" : "flex items-start gap-1.5 text-rose-600"}>
      {ok ? <IconCheck className="mt-0.5 h-3 w-3 shrink-0" /> : <IconX className="mt-0.5 h-3 w-3 shrink-0" />}
      <span>
        <strong>{label}:</strong> {text}
      </span>
    </li>
  );
}

export function ReanalyzeButton({ id, analyzed = true }: { id: string; analyzed?: boolean }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run() {
    setMessage(null);
    setError(null);
    startTransition(async () => {
      const result = await reanalyzeEmailAction(id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage("Neue Analyse eingeplant.");
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" onClick={run} disabled={pending} className="btn btn-secondary">
        {pending ? <IconLoader className="h-3.5 w-3.5" /> : <IconSparkles className="h-3.5 w-3.5" />}
        {analyzed ? "Erneut analysieren" : "Mit KI analysieren"}
      </button>
      {message && <p className="text-[10.5px] font-medium text-emerald-700">{message}</p>}
      {error && <p className="text-[10.5px] font-medium text-rose-600">{error}</p>}
    </div>
  );
}
