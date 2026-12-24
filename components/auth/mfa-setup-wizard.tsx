"use client";

import { useState, useTransition } from "react";
import { enableMfaAction, startMfaSetupAction } from "@/app/actions";
import type { FieldErrors } from "@/lib/action-types";
import type { MfaSetup } from "@/lib/types";
import { RecoveryCodes } from "@/components/auth/recovery-codes";
import { CopyButton } from "@/components/ui/copy-button";
import { Field, FormError } from "@/components/ui/field";
import { IconLoader } from "@/components/ui/icons";

/** Password → QR code and first code → recovery codes. With `replacing`, a current code is needed too. */
export function MfaSetupWizard({ doneHref, replacing = false }: { doneHref: string; replacing?: boolean }) {
  const [password, setPassword] = useState("");
  const [currentCode, setCurrentCode] = useState("");
  const [setup, setSetup] = useState<MfaSetup | null>(null);
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function begin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // The submitted value counts: a password manager can fill the field before React listens.
    const submitted = String(new FormData(event.currentTarget).get("password") ?? "");
    setError(null);
    setErrors({});
    startTransition(async () => {
      const result = await startMfaSetupAction(submitted, currentCode || null);
      if (!result.ok) {
        setErrors(result.errors ?? {});
        if (!result.errors) setError(result.error);
        return;
      }
      setPassword("");
      setCurrentCode("");
      setSetup(result.setup);
    });
  }

  function confirm(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await enableMfaAction(code);
      if (!result.ok) {
        setError(result.error);
        setCode("");
        return;
      }
      setRecoveryCodes(result.recoveryCodes);
    });
  }

  if (recoveryCodes) return <RecoveryCodes codes={recoveryCodes} doneHref={doneHref} />;

  if (!setup) {
    return (
      <form onSubmit={begin} className="flex flex-col gap-4">
        <FormError message={error} />
        <Field label="Dein GentleHub-Passwort" htmlFor="mfa-password" error={errors.password} required>
          <input
            id="mfa-password"
            name="password"
            required
            type="password"
            className="input"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>
        {replacing && (
          <Field label="Aktueller Code oder Notfallcode" htmlFor="mfa-current" error={errors.code} required>
            <input
              id="mfa-current"
              className="input font-mono"
              autoComplete="one-time-code"
              value={currentCode}
              onChange={(event) => setCurrentCode(event.target.value)}
            />
          </Field>
        )}
        <button type="submit" className="btn btn-primary" disabled={pending || (replacing && !currentCode)}>
          {pending && <IconLoader className="h-4 w-4" />}
          Weiter
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={confirm} className="flex flex-col gap-4">
      <ol className="flex list-decimal flex-col gap-1 pl-4 text-[12px] leading-relaxed text-muted">
        <li>Öffne eine Authenticator-App, z. B. Google Authenticator, Microsoft Authenticator oder 1Password.</li>
        <li>Füge ein Konto hinzu und scanne diesen Code.</li>
        <li>Gib unten die sechs Ziffern ein, die die App zeigt.</li>
      </ol>
      {/* eslint-disable-next-line @next/next/no-img-element -- data URI from the API, must not go through the image optimizer */}
      <img src={setup.qrCode} alt="QR-Code für die Authenticator-App" className="mx-auto h-48 w-48 rounded-[10px] border border-line bg-white p-1" />
      <details className="text-[11.5px] text-muted">
        <summary className="cursor-pointer font-semibold text-ink">Scannen geht nicht?</summary>
        <p className="mt-2">Gib diesen Schlüssel von Hand in der App ein (zeitbasiert):</p>
        <p className="mt-1 flex items-center gap-1.5 break-all font-mono text-[11.5px] text-ink">
          {setup.secret.match(/.{1,4}/g)?.join(" ")}
          <CopyButton value={setup.secret} label="Schlüssel kopieren" />
        </p>
      </details>
      <Field label="Code aus der App" htmlFor="mfa-code" required>
        <input
          id="mfa-code"
          className="input text-center font-mono text-[18px] tracking-[0.3em]"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          autoFocus
          value={code}
          onChange={(event) => setCode(event.target.value)}
        />
      </Field>
      <FormError message={error} />
      <button type="submit" className="btn btn-primary" disabled={pending || code.replace(/\D/g, "").length !== 6}>
        {pending && <IconLoader className="h-4 w-4" />}
        Aktivieren
      </button>
    </form>
  );
}
