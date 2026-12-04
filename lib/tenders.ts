import type { TenderStatus } from "@/lib/types";
import { agentName } from "@/lib/agent-personas";

export const TENDER_STATUS: Record<TenderStatus, { label: string; className: string }> = {
  new: { label: "Neu", className: "bg-slate-100 text-slate-700" },
  scoring: { get label() { return `${agentName("tender-scout")} prüft`; }, className: "bg-sky-50 text-sky-700" },
  scored: { label: "Bewertet", className: "bg-indigo-50 text-indigo-700" },
  failed: { label: "Fehler", className: "bg-rose-50 text-rose-700" },
  bid: { label: "Wir bewerben uns", className: "bg-amber-50 text-amber-800" },
  submitted: { label: "Eingereicht", className: "bg-blue-50 text-blue-700" },
  won: { label: "Gewonnen", className: "bg-emerald-50 text-emerald-700" },
  lost: { label: "Verloren", className: "bg-rose-50 text-rose-700" },
  skipped: { label: "Gelassen", className: "bg-slate-100 text-slate-500" },
};

export const TENDER_SOURCE: Record<string, string> = {
  ted: "TED (EU)",
  bund: "Bekanntmachungsservice (DE)",
  berlin: "Vergabeplattform Berlin",
  simap: "simap.ch (Schweiz)",
  freelancer: "Freelancer.com",
  mail: "Portal-Alarm",
  manual: "Von Hand",
};

/** Sources Nora reads on her own, with a short note for the settings. */
export const AUTOMATIC_SOURCES: { key: string; label: string; note: string }[] = [
  { key: "ted", label: "TED (EU)", note: "EU-weite Ausschreibungen über der Schwelle" },
  { key: "bund", label: "Bekanntmachungsservice", note: "Alle deutschen Vergaben, auch kleine" },
  { key: "berlin", label: "Vergabeplattform Berlin", note: "Landesvergaben Berlin (RSS)" },
  { key: "simap", label: "simap.ch", note: "Öffentliche Aufträge in der Schweiz" },
  { key: "freelancer", label: "Freelancer.com", note: "Deutschsprachige Projekte von Firmen, eher klein" },
];

export const TENDER_VIEWS = [
  { key: "recommended", label: "Empfohlen" },
  { key: "open", label: "Offen" },
  { key: "active", label: "Laufend" },
  { key: "done", label: "Erledigt" },
  { key: "all", label: "Alle" },
] as const;

export function fitClass(fit?: number | null) {
  if (fit == null) return "bg-slate-100 text-slate-600";
  if (fit >= 70) return "bg-emerald-50 text-emerald-700";
  if (fit >= 50) return "bg-amber-50 text-amber-800";
  return "bg-slate-100 text-slate-600";
}
