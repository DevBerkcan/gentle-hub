import type { DevStatus } from "@/lib/types";

export const DEV_STATUS: Record<DevStatus, { label: string; className: string }> = {
  branding: { label: "Branding wird entworfen", className: "bg-pink-100 text-pink-800" },
  brand_review: { label: "Branding freigeben", className: "bg-amber-100 text-amber-800" },
  planning: { label: "Team plant", className: "bg-sky-100 text-sky-800" },
  planned: { label: "Bauauftrag fertig", className: "bg-amber-100 text-amber-800" },
  building: { label: "Claude Code baut", className: "bg-violet-100 text-violet-800" },
  review: { label: "Vorschau prüfen", className: "bg-emerald-100 text-emerald-800" },
  live: { label: "Live", className: "bg-ink text-surface" },
  failed: { label: "Fehler", className: "bg-rose-100 text-rose-700" },
};

export const CHECKS: Record<string, { label: string; className: string }> = {
  pending: { label: "Checks laufen", className: "text-amber-700" },
  success: { label: "Checks grün", className: "text-emerald-700" },
  failure: { label: "Checks rot", className: "text-rose-600" },
};
