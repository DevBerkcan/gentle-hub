"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { revokeSessionAction } from "@/app/actions";
import { formatDateTime, formatRelative } from "@/lib/format";
import type { DeviceSession } from "@/lib/types";
import { FormError } from "@/components/ui/field";

/** Where this account is signed in. */
export function DeviceList({ sessions }: { sessions: DeviceSession[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const others = sessions.filter((session) => !session.isCurrent);

  function revoke(id: string | null) {
    setError(null);
    startTransition(async () => {
      const result = await revokeSessionAction(id);
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  }

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="devices-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="devices-heading" className="text-[14px] font-semibold text-ink">
            Angemeldete Geräte
          </h2>
          <p className="mt-1 text-[11.5px] text-muted">
            Kennst du ein Gerät nicht, melde es ab und ändere dein Passwort. Neue Anmeldungen kommen auch per Telegram, wenn es verbunden ist.
          </p>
        </div>
        {others.length > 0 && (
          <button type="button" className="btn btn-secondary h-8 text-[11.5px]" disabled={pending} onClick={() => revoke(null)}>
            Alle anderen abmelden
          </button>
        )}
      </div>
      <FormError message={error} />
      <ul className="mt-3 flex flex-col divide-y divide-line">
        {sessions.map((session) => (
          <li key={session.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-semibold text-ink">{session.device}</p>
              {/* The relative time may tick over between server and browser. */}
              <p className="text-[11px] text-muted" suppressHydrationWarning>
                {session.ipAddress && `${session.ipAddress} · `}angemeldet {formatDateTime(session.createdAt)} · aktiv {formatRelative(session.lastUsedAt)}
              </p>
            </div>
            {session.isCurrent ? (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                Dieses Gerät
              </span>
            ) : (
              <button type="button" className="btn btn-ghost h-8 px-2 text-[11.5px] text-rose-600" disabled={pending} onClick={() => revoke(session.id)}>
                Abmelden
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
