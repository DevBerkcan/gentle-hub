"use client";

import { useState, useTransition } from "react";
import { renewRecoveryCodesAction } from "@/app/actions";
import type { FieldErrors } from "@/lib/action-types";
import { formatDateTime } from "@/lib/format";
import type { MfaStatus } from "@/lib/types";
import { MfaSetupWizard } from "@/components/auth/mfa-setup-wizard";
import { RecoveryCodes } from "@/components/auth/recovery-codes";
import { Field, FormError } from "@/components/ui/field";
import { IconLoader, IconLockCheck } from "@/components/ui/icons";

/** Own second factor: state, change the phone, new recovery codes. */
export function MfaPanel({ status }: { status: MfaStatus }) {
  const [mode, setMode] = useState<"setup" | "codes" | null>(null);

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="mfa-heading">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-surface-2 text-muted">
          <IconLockCheck className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="mfa-heading" className="text-[13.5px] font-semibold text-ink">
            Zwei-Faktor-Anmeldung
          </h2>
          <p className="text-[11px] text-muted">
            {status.enabled
              ? `Aktiv seit ${formatDateTime(status.enabledAt ?? null)} · ${status.recoveryCodesLeft} Notfallcodes übrig`
              : "Noch nicht eingerichtet"}
          </p>
        </div>
        {!mode && (
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className="btn btn-secondary h-8 text-[11.5px]" onClick={() => setMode("setup")}>
              {status.enabled ? "Neues Handy" : "Einrichten"}
            </button>
            {status.enabled && (
              <button type="button" className="btn btn-secondary h-8 text-[11.5px]" onClick={() => setMode("codes")}>
                Neue Notfallcodes
              </button>
            )}
          </div>
        )}
      </div>
      {status.enabled && status.recoveryCodesLeft <= 3 && !mode && (
        <p className="mt-3 rounded-[10px] border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] text-amber-800">
          Du hast nur noch wenige Notfallcodes. Erstelle neue, bevor sie ausgehen.
        </p>
      )}
      {mode && (
        <div className="mt-4 max-w-[440px] border-t border-line pt-4">
          {mode === "setup" ? <MfaSetupWizard doneHref="/settings" replacing={status.enabled} /> : <RenewCodes />}
          <button type="button" className="btn btn-ghost mt-2 h-8 text-[11.5px]" onClick={() => setMode(null)}>
            Abbrechen
          </button>
        </div>
      )}
    </section>
  );
}

function RenewCodes() {
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [codes, setCodes] = useState<string[] | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setErrors({});
    startTransition(async () => {
      const result = await renewRecoveryCodesAction(password, code);
      if (!result.ok) {
        setErrors(result.errors ?? {});
        if (!result.errors) setError(result.error);
        return;
      }
      setCodes(result.recoveryCodes);
    });
  }

  if (codes) return <RecoveryCodes codes={codes} doneHref="/settings" />;

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p className="text-[11.5px] text-muted">Die alten Notfallcodes gelten danach nicht mehr.</p>
      <FormError message={error} />
      <Field label="Passwort" htmlFor="renew-password" error={errors.password} required>
        <input id="renew-password" type="password" className="input" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <Field label="Code aus der App" htmlFor="renew-code" error={errors.code} required>
        <input id="renew-code" className="input font-mono" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} />
      </Field>
      <button type="submit" className="btn btn-primary" disabled={pending || !password || !code}>
        {pending && <IconLoader className="h-4 w-4" />}
        Neue Codes erstellen
      </button>
    </form>
  );
}
