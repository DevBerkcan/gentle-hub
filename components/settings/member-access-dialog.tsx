"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { loadMemberAccessAction, saveMemberAccessAction } from "@/app/actions";
import type { MemberAccess, ShareItem, TeamMember } from "@/lib/types";
import { FormError } from "@/components/ui/field";
import { IconLoader } from "@/components/ui/icons";
import { Modal } from "@/components/ui/modal";

/** Which vault entries and mailboxes one member may see. */
export function MemberAccessDialog({ member, onClose }: { member: TeamMember; onClose: () => void }) {
  const [access, setAccess] = useState<MemberAccess | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let active = true;
    void loadMemberAccessAction(member.id).then((result) => {
      if (!active) return;
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setAccess(result.access);
      setSelected(new Set([...result.access.credentials, ...result.access.mailboxes].filter((item) => item.shared).map((item) => item.id)));
    });
    return () => {
      active = false;
    };
  }, [member.id]);

  const credentials = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (access?.credentials ?? []).filter((item) => !needle || `${item.label} ${item.detail ?? ""}`.toLowerCase().includes(needle));
  }, [access, query]);

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  function save() {
    if (!access) return;
    setError(null);
    startTransition(async () => {
      const pick = (items: ShareItem[]) => items.filter((item) => selected.has(item.id)).map((item) => item.id);
      const result = await saveMemberAccessAction(member.id, { credentialIds: pick(access.credentials), mailboxIds: pick(access.mailboxes) });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onClose();
    });
  }

  const count = (items: ShareItem[]) => items.filter((item) => selected.has(item.id)).length;

  return (
    <Modal
      open
      onClose={onClose}
      title={`Freigaben für ${member.displayName}`}
      description="Nur Ausgewähltes ist sichtbar. Passwörter sind zum Ansehen freigegeben, selbst angelegte Einträge bleiben änderbar."
      size="lg"
      dismissible={!pending}
    >
      <div className="flex flex-col gap-5">
        <FormError message={error} />
        {!access && !error && (
          <p className="flex items-center gap-2 text-[12px] text-muted">
            <IconLoader className="h-4 w-4" /> Lädt …
          </p>
        )}
        {access && (
          <>
            <fieldset>
              <legend className="text-[12.5px] font-semibold text-ink">
                Postfächer ({count(access.mailboxes)} von {access.mailboxes.length})
              </legend>
              <p className="mt-0.5 text-[11px] text-muted">Gilt auch für Antworten, Freigaben, Vorgänge und Telegram-Hinweise zu diesen Mails.</p>
              <ShareList items={access.mailboxes} selected={selected} onToggle={toggle} empty="Noch kein Postfach verbunden." />
            </fieldset>
            <fieldset>
              <legend className="text-[12.5px] font-semibold text-ink">
                Passwörter ({count(access.credentials)} von {access.credentials.length})
              </legend>
              <input
                className="input mt-2"
                type="search"
                placeholder="Passwörter filtern"
                aria-label="Passwörter filtern"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <ShareList items={credentials} selected={selected} onToggle={toggle} empty="Keine passenden Einträge." />
            </fieldset>
          </>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={pending}>
            Abbrechen
          </button>
          <button type="button" className="btn btn-primary" onClick={save} disabled={pending || !access}>
            {pending && <IconLoader className="h-4 w-4" />}
            Speichern
          </button>
        </div>
      </div>
    </Modal>
  );
}

function ShareList({ items, selected, onToggle, empty }: { items: ShareItem[]; selected: Set<string>; onToggle: (id: string) => void; empty: string }) {
  if (items.length === 0) return <p className="mt-2 text-[11.5px] text-muted">{empty}</p>;
  return (
    <ul className="mt-2 max-h-60 divide-y divide-line overflow-y-auto rounded-[10px] border border-line">
      {items.map((item) => (
        <li key={item.id}>
          <label className="flex cursor-pointer items-center gap-2.5 px-3 py-2 hover:bg-surface-2">
            <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" checked={selected.has(item.id)} onChange={() => onToggle(item.id)} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] font-medium text-ink">{item.label}</span>
              {item.detail && item.detail !== item.label && <span className="block truncate text-[10.5px] text-muted">{item.detail}</span>}
            </span>
            {item.own && <span className="text-[10px] font-semibold text-muted">selbst angelegt</span>}
          </label>
        </li>
      ))}
    </ul>
  );
}
