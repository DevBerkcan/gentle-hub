import type { SeoSeverity } from "@/lib/types";

export function scoreClass(score?: number | null) {
  if (score == null) return "bg-slate-100 text-slate-600";
  if (score >= 90) return "bg-emerald-50 text-emerald-700";
  if (score >= 70) return "bg-amber-50 text-amber-800";
  return "bg-rose-50 text-rose-700";
}

export const SEVERITY: Record<SeoSeverity, { label: string; className: string }> = {
  critical: { label: "Kritisch", className: "bg-rose-100 text-rose-700" },
  warning: { label: "Wichtig", className: "bg-amber-100 text-amber-800" },
  info: { label: "Hinweis", className: "bg-slate-100 text-slate-600" },
};

export const IMPACT: Record<string, string> = { high: "große Wirkung", medium: "mittlere Wirkung", low: "kleine Wirkung" };
export const EFFORT: Record<string, string> = { small: "wenig Aufwand", medium: "mittlerer Aufwand", large: "viel Aufwand" };
export const AREA: Record<string, string> = {
  technical: "Technik",
  content: "Inhalt",
  performance: "Ladezeit",
  geo: "KI-Sichtbarkeit",
  aeo: "Antworten",
  local: "Lokal",
  conversion: "Anfragen",
};

export function delta(current: number, previous: number) {
  if (!previous) return null;
  const change = Math.round(((current - previous) / previous) * 100);
  return { change, label: `${change > 0 ? "+" : ""}${change} %` };
}

export const number = (value: number, digits = 0) => value.toLocaleString("de-DE", { maximumFractionDigits: digits, minimumFractionDigits: digits });
