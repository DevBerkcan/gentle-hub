"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { findMailServerAction, saveEmailConnectionAction, testUnsavedEmailConnectionAction } from "@/app/actions";
import type { FieldErrors } from "@/lib/action-types";
import type { ConnectionTestResult, EmailConnection, EmailConnectionInput, MailSecurity } from "@/lib/types";
import { TestResult } from "@/components/ai/mailbox-actions";
import { Modal } from "@/components/ui/modal";
import { Field, FormError } from "@/components/ui/field";
import { IconCheck, IconLoader, IconPencil, IconPlus } from "@/components/ui/icons";

function initialInput(connection?: EmailConnection): EmailConnectionInput {
  return {
    label: connection?.label ?? "",
    emailAddress: connection?.emailAddress ?? "",
    username: connection?.username ?? "",
    password: "",
    imapHost: connection?.imapHost ?? "",
    imapPort: connection?.imapPort ?? 993,
    imapSecurity: connection?.imapSecurity ?? "ssl",
    smtpHost: connection?.smtpHost ?? "",
    smtpPort: connection?.smtpPort ?? 465,
    smtpSecurity: connection?.smtpSecurity ?? "ssl",
    folder: connection?.folder ?? "INBOX",
    isEnabled: connection?.isEnabled ?? true,
    analysisEnabled: connection?.analysisEnabled ?? false,
    senderName: connection?.senderName ?? "",
    ...(connection ? {} : { importDays: 30 }),
  };
}

export function MailboxFormButton({ connection, disabled }: { connection?: EmailConnection; disabled?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState<EmailConnectionInput>(() => initialInput(connection));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const isEdit = Boolean(connection);
  const [test, setTest] = useState<ConnectionTestResult | null>(null);
  const [testing, setTesting] = useState(false);
  const [serverHint, setServerHint] = useState<string | null>(null);
  const foundHost = useRef("");
  const feedback = useRef<HTMLDivElement>(null);

  // The result sits at the top of a scrolling form, the buttons at the bottom.
  useEffect(() => {
    if (test || error) feedback.current?.scrollIntoView({ block: "nearest" });
  }, [test, error]);

  function set<K extends keyof EmailConnectionInput>(key: K, value: EmailConnectionInput[K]) {
    setInput((current) => ({ ...current, [key]: value }));
  }

  function show() {
    setInput(initialInput(connection));
    setErrors({});
    setError(null);
    setTest(null);
    setServerHint(null);
    foundHost.current = "";
    setOpen(true);
  }

  /** Fills in the netcup server for the domain, but never overwrites what was typed. */
  async function findServer() {
    const own = (host: string) => host.trim() !== "" && host !== foundHost.current;
    if (isEdit || own(input.imapHost) || own(input.smtpHost) || !input.emailAddress.includes("@")) return;
    const result = await findMailServerAction(input.emailAddress);
    if (!result.ok) return;
    const previous = foundHost.current;
    const host = result.host ?? "";
    foundHost.current = host;
    setInput((current) => ({
      ...current,
      imapHost: current.imapHost === previous ? host : current.imapHost,
      smtpHost: current.smtpHost === previous ? host : current.smtpHost,
    }));
    if (!host) {
      setServerHint("Für diese Domain wurde kein netcup-Mailserver gefunden. Bitte den Servernamen selbst eintragen.");
      return;
    }
    setServerHint(`netcup-Server ${host} über die Domain gefunden.`);
  }

  function validate() {
    setError(null);
    setTest(null);
    const nextErrors: FieldErrors = {};
    if (!input.emailAddress.includes("@")) nextErrors.emailAddress = "Gültige E-Mail-Adresse angeben.";
    if (!isEdit && !input.password) nextErrors.password = "Passwort angeben.";
    if (!input.imapHost.trim()) nextErrors.imapHost = "IMAP-Server angeben.";
    if (!input.smtpHost.trim()) nextErrors.smtpHost = "SMTP-Server angeben.";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function values(): EmailConnectionInput {
    return { ...input, username: input.username.trim() || input.emailAddress.trim() };
  }

  async function runTest() {
    if (!validate()) return;
    setTesting(true);
    const result = await testUnsavedEmailConnectionAction(connection?.id ?? null, values());
    setTesting(false);
    if (!result.ok) {
      setError(result.error);
      setErrors(result.errors ?? {});
      return;
    }
    setTest(result.result);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!validate()) return;

    startTransition(async () => {
      const result = await saveEmailConnectionAction(connection?.id ?? null, values());
      if (!result.ok) {
        setError(result.error);
        setErrors(result.errors ?? {});
        return;
      }
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={show}
        disabled={disabled}
        className={isEdit ? "btn btn-ghost h-8 px-2 text-[11.5px]" : "btn btn-primary"}
      >
        {isEdit ? <IconPencil className="h-3.5 w-3.5" /> : <IconPlus className="h-3.5 w-3.5" />}
        {isEdit ? "Bearbeiten" : "Postfach hinzufügen"}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={isEdit ? "Postfach bearbeiten" : "Postfach hinzufügen"}
        description="Adresse und Passwort reichen meist: Den netcup-Server findet GentleHub über die Domain. Er steht auch im Webhosting Control Panel bei der E-Mail-Adresse unter „Mail-Clients konfigurieren“."
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost">
              Abbrechen
            </button>
            <button type="button" onClick={runTest} disabled={pending || testing} className="btn btn-secondary">
              {testing && <IconLoader className="h-3.5 w-3.5" />}
              {testing ? "Testet …" : "Verbindung testen"}
            </button>
            <button type="submit" form="mailbox-form" disabled={pending || testing} className="btn btn-primary">
              {pending ? <IconLoader className="h-3.5 w-3.5" /> : <IconCheck className="h-3.5 w-3.5" />}
              {pending ? "Speichert …" : "Speichern"}
            </button>
          </>
        }
      >
        <form id="mailbox-form" onSubmit={submit} className="flex flex-col gap-4">
          <div ref={feedback} className="empty:hidden">
            <FormError message={error} />
            {test && (
              <div className="rounded-[10px] border border-line px-3 py-2.5">
                <TestResult test={test} />
              </div>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="E-Mail-Adresse" htmlFor="mb-address" error={errors.emailAddress} required>
              <input
                id="mb-address"
                type="email"
                className="input"
                value={input.emailAddress}
                onChange={(event) => set("emailAddress", event.target.value)}
                onBlur={findServer}
                autoComplete="off"
              />
            </Field>
            <Field label="Anzeigename" htmlFor="mb-label" hint="So heißt das Postfach im Posteingang, z. B. „Shop Info“">
              <input id="mb-label" className="input" value={input.label} onChange={(event) => set("label", event.target.value)} maxLength={120} />
            </Field>
            <Field label="Benutzername" htmlFor="mb-user" hint="Leer = E-Mail-Adresse">
              <input
                id="mb-user"
                className="input"
                value={input.username}
                onChange={(event) => set("username", event.target.value)}
                autoComplete="off"
              />
            </Field>
            <Field
              label="Passwort"
              htmlFor="mb-password"
              error={errors.password}
              required={!isEdit}
              hint={isEdit ? "Leer lassen, um das gespeicherte Passwort zu behalten." : "Wird nur serverseitig verschlüsselt gespeichert."}
            >
              <input
                id="mb-password"
                type="password"
                className="input"
                value={input.password}
                onChange={(event) => set("password", event.target.value)}
                autoComplete="new-password"
              />
            </Field>
          </div>

          {serverHint && (
            <p className="text-[11.5px] text-muted" role="status">
              {serverHint}
            </p>
          )}
          <ServerFields
            prefix="imap"
            label="IMAP (Empfang)"
            host={input.imapHost}
            port={input.imapPort}
            security={input.imapSecurity}
            errors={errors}
            onHost={(value) => set("imapHost", value)}
            onPort={(value) => set("imapPort", value)}
            onSecurity={(value) => set("imapSecurity", value)}
          />
          <ServerFields
            prefix="smtp"
            label="SMTP (Versand, nur nach Freigabe)"
            host={input.smtpHost}
            port={input.smtpPort}
            security={input.smtpSecurity}
            errors={errors}
            onHost={(value) => set("smtpHost", value)}
            onPort={(value) => set("smtpPort", value)}
            onSecurity={(value) => set("smtpSecurity", value)}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Ordner" htmlFor="mb-folder" error={errors.folder}>
              <input id="mb-folder" className="input" value={input.folder} onChange={(event) => set("folder", event.target.value)} />
            </Field>
            <Field label="Absendername" htmlFor="mb-sender" error={errors.senderName} hint="Sehen Empfänger. Leer = Name aus den Antwort-Einstellungen.">
              <input id="mb-sender" className="input" value={input.senderName} onChange={(event) => set("senderName", event.target.value)} maxLength={100} />
            </Field>
            {!isEdit && (
              <Field label="Vorhandene Mails übernehmen" htmlFor="mb-import" hint="Nur zum Lesen, ohne KI.">
                <select id="mb-import" className="select" value={input.importDays ?? 0} onChange={(event) => set("importDays", Number(event.target.value))}>
                  <option value={0}>Nein, nur neue Mails</option>
                  <option value={7}>Letzte 7 Tage</option>
                  <option value={30}>Letzte 30 Tage</option>
                  <option value={90}>Letzte 90 Tage</option>
                </select>
              </Field>
            )}
            <div className="flex flex-col gap-2 pt-5">
              <Toggle label="Postfach regelmäßig abrufen" checked={input.isEnabled} onChange={(value) => set("isEnabled", value)} />
              <Toggle label="KI für dieses Postfach" checked={input.analysisEnabled} onChange={(value) => set("analysisEnabled", value)} />
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-muted">
            Mit KI lesen die Agenten neue Mails, schreiben Antwortentwürfe und melden Wichtiges per Telegram. Das kostet KI-Budget und
            schickt Mailinhalte an den KI-Anbieter. GentleHub ändert auf dem Mailserver nichts: Mails werden dort weder als gelesen
            markiert noch gelöscht.
          </p>
        </form>
      </Modal>
    </>
  );
}

function ServerFields({
  prefix,
  label,
  host,
  port,
  security,
  errors,
  onHost,
  onPort,
  onSecurity,
}: {
  prefix: "imap" | "smtp";
  label: string;
  host: string;
  port: number;
  security: MailSecurity;
  errors: FieldErrors;
  onHost: (value: string) => void;
  onPort: (value: number) => void;
  onSecurity: (value: MailSecurity) => void;
}) {
  return (
    <fieldset className="grid gap-3 rounded-[10px] border border-line p-3 sm:grid-cols-[minmax(0,1fr)_96px_150px]">
      <legend className="px-1 text-[11px] font-semibold text-ink">{label}</legend>
      <Field label="Server" htmlFor={`${prefix}-host`} error={errors[`${prefix}Host`]}>
        <input id={`${prefix}-host`} className="input" value={host} onChange={(event) => onHost(event.target.value)} placeholder="mxe….netcup.net" />
      </Field>
      <Field label="Port" htmlFor={`${prefix}-port`} error={errors[`${prefix}Port`]}>
        <input
          id={`${prefix}-port`}
          type="number"
          min={1}
          max={65535}
          className="input"
          value={port}
          onChange={(event) => onPort(Number(event.target.value))}
        />
      </Field>
      <Field label="Verschlüsselung" htmlFor={`${prefix}-security`} error={errors[`${prefix}Security`]}>
        <select
          id={`${prefix}-security`}
          className="select"
          value={security}
          onChange={(event) => onSecurity(event.target.value as MailSecurity)}
        >
          <option value="ssl">SSL/TLS</option>
          <option value="starttls">STARTTLS</option>
        </select>
      </Field>
    </fieldset>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] font-medium text-ink">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
      {label}
    </label>
  );
}
