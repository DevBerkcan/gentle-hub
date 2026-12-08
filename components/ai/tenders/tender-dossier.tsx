"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  importReferenceAction,
  referenceCandidatesAction,
  saveReferenceAction,
  saveTenderCompanyAction,
  updateTenderDocumentAction,
} from "@/app/actions";
import type { ReferenceCandidate, TenderCompany, TenderDocument, TenderDossier, TenderReference, TenderReferenceInput } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";
import { agentName } from "@/lib/agent-personas";

const TABS = [
  { key: "company", label: "Firmendaten" },
  { key: "references", label: "Referenzen" },
  { key: "documents", label: "Nachweise" },
] as const;

type Tab = (typeof TABS)[number]["key"];

/** Everything Nora needs for a complete bid: company data, approved references and proof documents. */
export function TenderDossierView({ dossier }: { dossier: TenderDossier }) {
  const [tab, setTab] = useState<Tab>("references");
  const drafts = dossier.references.filter((r) => r.status === "draft").length;
  const warnings = dossier.documents.filter((d) => d.expired || d.expiresSoon).length;

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Bereiche" className="flex flex-wrap gap-1">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => setTab(item.key)}
            className={cn(
              "rounded-[8px] px-3 py-1.5 text-[11.5px] font-semibold",
              tab === item.key ? "bg-ink text-surface" : "text-muted hover:bg-surface-2 hover:text-ink",
            )}
          >
            {item.label}
            {item.key === "references" && drafts > 0 && <span className="ml-1.5 rounded bg-amber-100 px-1 text-[10px] text-amber-800">{drafts} zu prüfen</span>}
            {item.key === "documents" && warnings > 0 && <span className="ml-1.5 rounded bg-rose-100 px-1 text-[10px] text-rose-700">{warnings} erneuern</span>}
          </button>
        ))}
      </div>
      {tab === "company" && <CompanyForm company={dossier.company} />}
      {tab === "references" && <References references={dossier.references} />}
      {tab === "documents" && <Documents documents={dossier.documents} kinds={dossier.documentKinds} />}
    </div>
  );
}

function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-[11.5px]">
      <span className="font-semibold text-ink">{label}</span>
      {children}
      {hint && !error && <span className="text-[10.5px] text-subtle">{hint}</span>}
      {error && <span className="text-[10.5px] text-rose-600">{error}</span>}
    </label>
  );
}

const text = (value?: string | null) => value ?? "";
const orNull = (value: string) => (value.trim() ? value.trim() : null);
const numberOrNull = (value: string) => (value.trim() && Number.isFinite(Number(value)) ? Number(value) : null);

function CompanyForm({ company }: { company: TenderCompany }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    name: text(company.name),
    legalForm: text(company.legalForm),
    street: text(company.street),
    postalCode: text(company.postalCode),
    city: text(company.city),
    phone: text(company.phone),
    email: text(company.email),
    website: text(company.website),
    register: text(company.register),
    vatId: text(company.vatId),
    founded: company.founded?.toString() ?? "",
    employees: company.employees?.toString() ?? "",
    revenues: (company.revenues ?? []).map((r) => `${r.year}: ${r.amountEur}`).join("\n"),
    insurance: text(company.insurance),
    certifications: text(company.certifications),
    contactPerson: text(company.contactPerson),
    referenceSites: (company.referenceSites ?? []).join("\n"),
  });

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setErrors({});
    setSaved(false);
    const revenues = form.revenues
      .split("\n")
      .map((line) => line.match(/^\s*(\d{4})\s*[:=;,]\s*([\d.,\s]+)/))
      .filter((match): match is RegExpMatchArray => match !== null)
      .map((match) => ({ year: Number(match[1]), amountEur: Number(match[2].replace(/[.\s]/g, "").replace(",", ".")) }));
    startTransition(async () => {
      const result = await saveTenderCompanyAction({
        name: orNull(form.name),
        legalForm: orNull(form.legalForm),
        street: orNull(form.street),
        postalCode: orNull(form.postalCode),
        city: orNull(form.city),
        phone: orNull(form.phone),
        email: orNull(form.email),
        website: orNull(form.website),
        register: orNull(form.register),
        vatId: orNull(form.vatId),
        founded: numberOrNull(form.founded),
        employees: numberOrNull(form.employees),
        revenues,
        insurance: orNull(form.insurance),
        certifications: orNull(form.certifications),
        contactPerson: orNull(form.contactPerson),
        referenceSites: form.referenceSites.split("\n").map((s) => s.trim()).filter(Boolean),
      });
      if (!result.ok) {
        setError(result.error);
        setErrors(result.errors ?? {});
        return;
      }
      setSaved(true);
      router.refresh();
    });
  }

  const input = (key: keyof typeof form, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input className="input" value={form[key]} onChange={set(key)} {...props} />
  );

  return (
    <form onSubmit={submit} className="card flex flex-col gap-4 p-4" aria-label="Firmendaten">
      <p className="text-[11.5px] text-muted">
        Diese Angaben setzt {agentName("tender-scout")} in Eigenerklärungen und Anschreiben ein. Was fehlt, bleibt als [Platzhalter] stehen.
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Firmenname" error={errors.name}>{input("name", { autoComplete: "organization" })}</Field>
        <Field label="Rechtsform">{input("legalForm", { placeholder: "z. B. GmbH, Einzelunternehmen" })}</Field>
        <Field label="Ansprechpartner">{input("contactPerson")}</Field>
        <Field label="Straße">{input("street", { autoComplete: "street-address" })}</Field>
        <Field label="PLZ">{input("postalCode", { autoComplete: "postal-code", inputMode: "numeric" })}</Field>
        <Field label="Ort">{input("city", { autoComplete: "address-level2" })}</Field>
        <Field label="Telefon">{input("phone", { type: "tel", autoComplete: "tel" })}</Field>
        <Field label="E-Mail" error={errors.email}>{input("email", { type: "email", autoComplete: "email" })}</Field>
        <Field label="Website">{input("website", { type: "url", placeholder: "https://" })}</Field>
        <Field label="Handelsregister">{input("register", { placeholder: "z. B. HRB 12345, AG Wuppertal" })}</Field>
        <Field label="USt-IdNr.">{input("vatId")}</Field>
        <Field label="Gegründet (Jahr)">{input("founded", { inputMode: "numeric" })}</Field>
        <Field label="Mitarbeitende">{input("employees", { inputMode: "numeric" })}</Field>
        <Field label="Betriebshaftpflicht" hint="Versicherer und Deckungssumme">{input("insurance")}</Field>
        <Field label="Zertifikate">{input("certifications", { placeholder: "z. B. ISO 27001 (falls vorhanden)" })}</Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Umsatz der letzten Jahre" hint="Eine Zeile je Jahr, z. B. 2025: 180000">
          <textarea className="input min-h-[80px]" value={form.revenues} onChange={set("revenues")} />
        </Field>
        <Field label="Referenz-Websites" error={errors.referenceSites} hint="Eine Adresse je Zeile; von hier liest die Referenz-Suche Projektseiten.">
          <textarea className="input min-h-[80px]" value={form.referenceSites} onChange={set("referenceSites")} />
        </Field>
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Speichert …" : "Speichern"}
        </button>
        {saved && <span className="text-[11.5px] text-emerald-700" role="status">Gespeichert.</span>}
        {error && <span className="text-[11.5px] text-rose-600" role="alert">{error}</span>}
      </div>
    </form>
  );
}

const REFERENCE_STATUS: Record<TenderReference["status"], { label: string; className: string }> = {
  draft: { label: "Entwurf · prüfen", className: "bg-amber-100 text-amber-800" },
  approved: { label: "Freigegeben", className: "bg-emerald-100 text-emerald-800" },
  archived: { label: "Archiviert", className: "bg-slate-100 text-slate-500" },
};

const SOURCE: Record<string, string> = { website: "Website", vercel: "Vercel", github: "GitHub", manual: "Von Hand" };

function References({ references }: { references: TenderReference[] }) {
  const router = useRouter();
  const [candidates, setCandidates] = useState<ReferenceCandidate[] | null>(null);
  const [filter, setFilter] = useState<"all" | "website" | "vercel" | "github">("all");
  const [loading, startLoading] = useTransition();
  const [importing, setImporting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<TenderReference | "new" | null>(null);

  function loadCandidates() {
    setError(null);
    startLoading(async () => {
      const result = await referenceCandidatesAction();
      if (!result.ok) setError(result.error);
      else setCandidates(result.items);
    });
  }

  async function importCandidate(candidate: ReferenceCandidate) {
    const key = `${candidate.sourceType}:${candidate.sourceRef}`;
    setImporting(key);
    setError(null);
    const result = await importReferenceAction(candidate.sourceType, candidate.sourceRef);
    setImporting(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setCandidates((current) => current?.map((c) => (c === candidate ? { ...c, imported: true } : c)) ?? null);
    setEditing(result.reference);
    router.refresh();
  }

  const shown = candidates?.filter((c) => filter === "all" || c.sourceType === filter) ?? [];

  return (
    <div className="flex flex-col gap-4">
      <section className="card flex flex-col gap-3 p-4" aria-labelledby="candidates-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="candidates-heading" className="text-[13px] font-semibold text-ink">Referenzen übernehmen</h2>
            <p className="text-[11px] text-muted">
              Projekte von unserer Website, aus Vercel oder GitHub auswählen. {agentName("tender-scout")} schreibt daraus einen Referenz-Entwurf; erst nach deiner Freigabe nutzt sie ihn in Bewerbungen.
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setEditing("new")}>Von Hand anlegen</button>
            <button type="button" className="btn btn-primary" onClick={loadCandidates} disabled={loading}>
              {loading ? "Lädt …" : candidates ? "Neu laden" : "Projekte laden"}
            </button>
          </div>
        </div>
        {error && <p className="text-[11.5px] text-rose-600" role="alert">{error}</p>}
        {candidates && (
          <>
            <div className="flex flex-wrap gap-1" role="group" aria-label="Quelle">
              {(["all", "website", "vercel", "github"] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={filter === key}
                  onClick={() => setFilter(key)}
                  className={cn("rounded-[7px] px-2.5 py-1 text-[11px] font-semibold", filter === key ? "bg-ink text-surface" : "text-muted hover:bg-surface-2")}
                >
                  {key === "all" ? "Alle" : SOURCE[key]} ({key === "all" ? candidates.length : candidates.filter((c) => c.sourceType === key).length})
                </button>
              ))}
            </div>
            {shown.length === 0 ? (
              <p className="text-[11.5px] text-muted">Keine Projekte gefunden. Für Vercel und GitHub müssen die Zugänge im Entwicklerteam hinterlegt sein.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {shown.map((candidate) => {
                  const key = `${candidate.sourceType}:${candidate.sourceRef}`;
                  return (
                    <li key={key} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold text-ink">
                          <span className="mr-1.5 rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold text-muted">{SOURCE[candidate.sourceType]}</span>
                          {candidate.title}
                        </p>
                        <p className="truncate text-[11px] text-muted">
                          {candidate.url && (
                            <a href={candidate.url} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">
                              {candidate.url}
                            </a>
                          )}
                          {candidate.description && ` · ${candidate.description}`}
                        </p>
                      </div>
                      {candidate.imported ? (
                        <span className="text-[11px] text-subtle">übernommen</span>
                      ) : (
                        <button type="button" className="btn btn-secondary" disabled={importing !== null} onClick={() => importCandidate(candidate)}>
                          {importing === key ? `${agentName("tender-scout")} liest …` : "Als Referenz übernehmen"}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </section>

      {editing && <ReferenceForm key={editing === "new" ? "new" : editing.id} reference={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}

      <section className="flex flex-col gap-2" aria-label="Referenzen">
        {references.length === 0 ? (
          <p className="card p-4 text-[12px] text-muted">Noch keine Referenzen. Projekte laden und übernehmen oder von Hand anlegen.</p>
        ) : (
          references.map((reference) => (
            <article key={reference.id} className="card flex flex-col gap-1.5 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[12.5px] font-semibold text-ink">
                  {reference.title}
                  {reference.client && <span className="font-normal text-muted"> · {reference.client}</span>}
                  {reference.year && <span className="font-normal text-muted"> · {reference.year}</span>}
                </p>
                <div className="flex items-center gap-2">
                  <span className={cn("rounded-[5px] px-1.5 py-0.5 text-[10px] font-semibold", REFERENCE_STATUS[reference.status].className)}>
                    {REFERENCE_STATUS[reference.status].label}
                  </span>
                  <span className="text-[10.5px] text-subtle">{SOURCE[reference.sourceType]}</span>
                  <button type="button" className="btn btn-secondary" onClick={() => setEditing(reference)}>
                    {reference.status === "draft" ? "Prüfen" : "Bearbeiten"}
                  </button>
                </div>
              </div>
              <p className="text-[12px] text-ink">{reference.summary}</p>
              {(reference.services || reference.technologies) && (
                <p className="text-[11px] text-muted">{[reference.services, reference.technologies].filter(Boolean).join(" · ")}</p>
              )}
            </article>
          ))
        )}
      </section>
    </div>
  );
}

function ReferenceForm({ reference, onClose }: { reference: TenderReference | null; onClose: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    title: text(reference?.title),
    client: text(reference?.client),
    industry: text(reference?.industry),
    year: reference?.year?.toString() ?? "",
    summary: text(reference?.summary),
    challenge: text(reference?.challenge),
    solution: text(reference?.solution),
    result: text(reference?.result),
    services: text(reference?.services),
    technologies: text(reference?.technologies),
    url: text(reference?.url),
    contactName: text(reference?.contactName),
  });

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  function save(status: TenderReference["status"]) {
    setError(null);
    setErrors({});
    const input: TenderReferenceInput = {
      status,
      title: form.title.trim(),
      client: orNull(form.client),
      industry: orNull(form.industry),
      year: numberOrNull(form.year),
      summary: form.summary.trim(),
      challenge: orNull(form.challenge),
      solution: orNull(form.solution),
      result: orNull(form.result),
      services: orNull(form.services),
      technologies: orNull(form.technologies),
      url: orNull(form.url),
      contactName: orNull(form.contactName),
    };
    startTransition(async () => {
      const result = await saveReferenceAction(reference?.id ?? null, input);
      if (!result.ok) {
        setError(result.error);
        setErrors(result.errors ?? {});
        return;
      }
      router.refresh();
      onClose();
    });
  }

  const area = (key: keyof typeof form, rows = 3) => <textarea className="input" rows={rows} value={form[key]} onChange={set(key)} />;

  return (
    <section className="card flex flex-col gap-3 border-amber-200 p-4" aria-labelledby="reference-form-heading">
      <div className="flex items-center justify-between gap-2">
        <h2 id="reference-form-heading" className="text-[13px] font-semibold text-ink">{reference ? "Referenz prüfen" : "Neue Referenz"}</h2>
        <button type="button" className="text-[11.5px] text-muted hover:text-ink" onClick={onClose}>Schließen</button>
      </div>
      {reference?.status === "draft" && (
        <p className="rounded-lg bg-amber-50 p-2 text-[11.5px] text-amber-900">
          Entwurf von {agentName("tender-scout")}: Bitte Fakten prüfen (Kunde, Jahr, Ergebnis) und nur Freigeben, was stimmt und genannt werden darf.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2"><Field label="Titel" error={errors.title}><input className="input" value={form.title} onChange={set("title")} /></Field></div>
        <Field label="Kunde"><input className="input" value={form.client} onChange={set("client")} /></Field>
        <Field label="Jahr" error={errors.year}><input className="input" inputMode="numeric" value={form.year} onChange={set("year")} /></Field>
        <Field label="Branche"><input className="input" value={form.industry} onChange={set("industry")} /></Field>
        <div className="sm:col-span-2"><Field label="Link" error={errors.url}><input className="input" type="url" value={form.url} onChange={set("url")} /></Field></div>
        <Field label="Ansprechpartner beim Kunden" hint="Nur mit Einverständnis nennen"><input className="input" value={form.contactName} onChange={set("contactName")} /></Field>
      </div>
      <Field label="Kurzbeschreibung" error={errors.summary}>{area("summary")}</Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Ausgangslage">{area("challenge")}</Field>
        <Field label="Lösung">{area("solution")}</Field>
        <Field label="Ergebnis">{area("result")}</Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Leistungen" hint="Kommagetrennt"><input className="input" value={form.services} onChange={set("services")} /></Field>
        <Field label="Technologien" hint="Kommagetrennt"><input className="input" value={form.technologies} onChange={set("technologies")} /></Field>
      </div>
      {error && <p className="text-[11.5px] text-rose-600" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" disabled={pending} onClick={() => save("approved")}>Freigeben</button>
        <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => save(reference?.status === "approved" ? "approved" : "draft")}>
          Speichern
        </button>
        {reference && reference.status !== "archived" && (
          <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => save("archived")}>Archivieren</button>
        )}
      </div>
    </section>
  );
}

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function Documents({ documents, kinds }: { documents: TenderDocument[]; kinds: { key: string; label: string }[] }) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setError(null);
    setUploading(true);
    try {
      const response = await fetch("/ai/ausschreibungen/unterlagen/hochladen", { method: "POST", body: new FormData(form) });
      const result = (await response.json().catch(() => ({ ok: false, error: "Upload fehlgeschlagen." }))) as { ok: boolean; error?: string };
      if (!result.ok) {
        setError(result.error ?? "Upload fehlgeschlagen.");
        return;
      }
      form.reset();
      router.refresh();
    } catch {
      setError("Upload fehlgeschlagen. Bitte erneut versuchen.");
    } finally {
      setUploading(false);
    }
  }

  function archive(document: TenderDocument) {
    setError(null);
    startTransition(async () => {
      const result = await updateTenderDocumentAction(document.id, { title: document.title, validUntil: document.validUntil ?? null, archived: true });
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={upload} className="card flex flex-col gap-3 p-4" aria-label="Nachweis hochladen">
        <p className="text-[11.5px] text-muted">
          Handelsregisterauszug, Gewerbeanmeldung, Unbedenklichkeitsbescheinigungen, Versicherung und Zertifikate einmal hochladen.
          {` ${agentName("tender-scout")}`} ordnet sie den geforderten Nachweisen zu; sie landen im Bewerbungspaket. 30 Tage vor Ablauf kommt eine Erinnerung.
        </p>
        <div className="grid gap-3 sm:grid-cols-4">
          <Field label="Art">
            <select name="kind" className="input" required defaultValue="">
              <option value="" disabled>Bitte wählen</option>
              {kinds.map((kind) => (
                <option key={kind.key} value={kind.key}>{kind.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Titel" hint="Leer = Art des Nachweises"><input name="title" className="input" maxLength={200} /></Field>
          <Field label="Gültig bis" hint="Leer, wenn unbegrenzt"><input name="validUntil" type="date" className="input" /></Field>
          <Field label="Datei" hint="PDF, PNG, JPG oder DOCX, max. 4 MB">
            <input name="file" type="file" required accept=".pdf,.png,.jpg,.jpeg,.docx" className="text-[11.5px]" />
          </Field>
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" className="btn btn-primary" disabled={uploading}>{uploading ? "Lädt hoch …" : "Hochladen"}</button>
          {error && <span className="text-[11.5px] text-rose-600" role="alert">{error}</span>}
        </div>
      </form>

      {documents.length === 0 ? (
        <p className="card p-4 text-[12px] text-muted">Noch keine Nachweise hochgeladen.</p>
      ) : (
        <ul className="card flex flex-col divide-y divide-line" aria-label="Nachweise">
          {documents.map((document) => (
            <li key={document.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-ink">
                  <a href={`/ai/ausschreibungen/unterlagen/dokumente/${document.id}`} className="underline-offset-2 hover:underline">{document.title}</a>
                </p>
                <p className="text-[11px] text-muted">
                  {document.kindLabel} · {document.fileName} · {formatSize(document.sizeBytes)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {document.validUntil ? (
                  <span
                    className={cn(
                      "rounded-[5px] px-1.5 py-0.5 text-[10px] font-semibold",
                      document.expired ? "bg-rose-100 text-rose-700" : document.expiresSoon ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800",
                    )}
                  >
                    {document.expired ? "abgelaufen seit" : "gültig bis"} {formatDate(document.validUntil)}
                  </span>
                ) : (
                  <span className="text-[10.5px] text-subtle">unbegrenzt</span>
                )}
                <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => archive(document)}>Archivieren</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
