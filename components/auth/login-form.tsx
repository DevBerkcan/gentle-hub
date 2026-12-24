"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { loginAction } from "@/app/actions";
import { cn } from "@/lib/cn";
import {
  IconEye,
  IconEyeOff,
  IconLoader,
  IconLockCheck,
  IconMail,
  IconWifiOff,
} from "@/components/ui/icons";
import { FormError } from "@/components/ui/field";

export function LoginForm({ backendOnline = true }: { backendOnline?: boolean }) {
  const [state, formAction, pending] = useActionState(loginAction, null);
  const [showPassword, setShowPassword] = useState(false);
  // Controlled: React clears uncontrolled fields after an action, but the code step sends e-mail and password again.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [seen, setSeen] = useState(state);
  const [step, setStep] = useState<"password" | "code">("password");
  const passwordRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  // Password managers can fill the fields before React listens, so the submitted values count, not the state.
  function submitPassword(formData: FormData) {
    setEmail(String(formData.get("email") ?? ""));
    setPassword(String(formData.get("password") ?? ""));
    formAction(formData);
  }

  if (state !== seen) {
    setSeen(state);
    setCode("");
    setStep(state?.step === "code" ? "code" : "password");
    if (state?.error && state.step !== "code") setPassword("");
  }

  useEffect(() => {
    if (!state) return;
    if (state.step === "code") codeRef.current?.focus();
    else if (state.error) passwordRef.current?.focus();
  }, [state]);

  if (step === "code") {
    return (
      <form action={formAction} className="mt-6 flex flex-col gap-4">
        <FormError message={state?.error} />
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="password" value={password} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="code" className="label">
            Code aus deiner Authenticator-App
          </label>
          <input
            ref={codeRef}
            id="code"
            name="code"
            required
            autoComplete="one-time-code"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={30}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            className="input text-center font-mono text-[18px] tracking-[0.2em]"
          />
          <p className="text-[11px] leading-relaxed text-muted">Handy nicht da? Gib hier einen deiner Notfallcodes ein.</p>
        </div>
        <button type="submit" disabled={pending || !code.trim()} className="btn btn-primary btn-lg w-full">
          {pending ? <IconLoader className="h-4 w-4" /> : <IconLockCheck className="h-4 w-4" />}
          {pending ? "Prüft …" : "Bestätigen"}
        </button>
        <button
          type="button"
          className="btn btn-ghost h-8 text-[11.5px]"
          onClick={() => {
            setPassword("");
            setStep("password");
          }}
        >
          Zurück
        </button>
      </form>
    );
  }

  return (
    <form action={submitPassword} className="mt-6 flex flex-col gap-4">
      <FormError message={state?.step === "code" ? undefined : state?.error} />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="label">
          E-Mail-Adresse
        </label>
        <div className="relative">
          <IconMail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="username"
            autoFocus
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@gentlegroup.de"
            className="input pl-10"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="label">
          Passwort
        </label>
        <div className="relative">
          <input
            ref={passwordRef}
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••••••"
            className="input pr-11"
          />
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={showPassword ? "Passwort verbergen" : "Passwort anzeigen"}
            className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[8px] text-subtle transition hover:bg-surface-2 hover:text-ink"
          >
            {showPassword ? <IconEyeOff className="h-4 w-4" /> : <IconEye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <button type="submit" disabled={pending} className="btn btn-primary btn-lg mt-1 w-full">
        {pending ? <IconLoader className="h-4 w-4" /> : <IconLockCheck className="h-4 w-4" />}
        {pending ? "Anmelden …" : "Anmelden"}
      </button>

      <div
        className={cn(
          "flex items-center justify-center gap-1.5 rounded-[9px] px-2 py-1.5 text-[10.5px] font-medium",
          backendOnline ? "bg-emerald-50/70 text-emerald-700" : "bg-amber-50 text-amber-800",
        )}
        role="status"
      >
        {backendOnline ? (
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse-dot" />
            Backend verbunden
          </>
        ) : (
          <>
            <IconWifiOff className="h-3 w-3" />
            Backend nicht erreichbar – Anmeldung eventuell nicht möglich
          </>
        )}
      </div>
    </form>
  );
}
