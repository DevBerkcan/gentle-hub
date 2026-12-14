/** Each agent has a first name and a short role, so the team feels like colleagues. */
export type TeamKey = "projektleitung" | "entwicklung" | "buero" | "vertrieb";

export type AgentPersona = { firstName: string; role: string; team?: TeamKey };

export const TEAMS: { key: TeamKey; title: string; description: string }[] = [
  {
    key: "projektleitung",
    title: "Projektleitung",
    description: "Nimmt die Anfrage an, schreibt die Anforderungen, schätzt und berichtet dem Kunden.",
  },
  {
    key: "entwicklung",
    title: "Entwicklung",
    description: "Plant Frontend, Backend und Deployment als Bauauftrag für Claude Code und prüft vor dem Go-Live.",
  },
  {
    key: "buero",
    title: "Büro",
    description: "Liest E-Mails, ordnet Kunden zu, schreibt Antworten, fasst nach und hält den Tag zusammen.",
  },
  {
    key: "vertrieb",
    title: "Vertrieb",
    description: "Findet Firmen in der Umgebung, prüft ihre Website und bereitet die Ansprache vor.",
  },
];

export const AGENT_PERSONAS: Record<string, AgentPersona> = {
  "project-notes": { firstName: "Defne", role: "Anforderungen", team: "projektleitung" },
  estimation: { firstName: "Emre", role: "Pauschal-Schätzung", team: "projektleitung" },
  "customer-report": { firstName: "Aylin", role: "Kundenberichte", team: "projektleitung" },
  "frontend-plan": { firstName: "Baran", role: "Frontend", team: "entwicklung" },
  "backend-plan": { firstName: "Onur", role: "Backend", team: "entwicklung" },
  deployment: { firstName: "Tolga", role: "Deployment", team: "entwicklung" },
  "site-builder": { firstName: "Lara", role: "Branding & Website", team: "entwicklung" },
  "tech-lead": { firstName: "Yusuf", role: "Tech Lead", team: "entwicklung" },
  "website-monitor": { firstName: "Kaan", role: "Website-Wächter", team: "entwicklung" },
  "email-intelligence": { firstName: "Elif", role: "E-Mail-Analyse", team: "buero" },
  "crm-matching": { firstName: "Kerem", role: "CRM-Zuordnung", team: "buero" },
  "reply-drafter": { firstName: "Marie", role: "Kundenantworten", team: "buero" },
  "follow-up": { firstName: "Burak", role: "Nachfassen", team: "buero" },
  "support-triage": { firstName: "Mert", role: "Support", team: "buero" },
  "voice-notes": { firstName: "Deniz", role: "Sprachnotizen", team: "buero" },
  "draft-review": { firstName: "Ece", role: "Qualitätsprüfung", team: "buero" },
  "daily-briefing": { firstName: "Leyla", role: "Tagesbriefing", team: "buero" },
  "lead-finder": { firstName: "Arda", role: "Lead-Finder", team: "vertrieb" },
  "lead-check": { firstName: "Selin", role: "Lead-Check", team: "vertrieb" },
  outreach: { firstName: "Cem", role: "Ansprache", team: "vertrieb" },
  "tender-scout": { firstName: "Nora", role: "Ausschreibungen", team: "vertrieb" },
  "seo-analyst": { firstName: "Selin", role: "SEO, GEO & AEO", team: "vertrieb" },
  "seo-content": { firstName: "Mara", role: "Inhalte & Texte", team: "vertrieb" },
};

export const PLANNED_PERSONAS: Record<string, AgentPersona> = {
  "offer-contract": { firstName: "Can", role: "Angebot & Vertrag", team: "projektleitung" },
  "project-control": { firstName: "Esra", role: "Projektsteuerung", team: "projektleitung" },
  billing: { firstName: "Melis", role: "Abrechnung", team: "projektleitung" },
};

/** Colleagues without an AI agent of their own: they work without AI or come with phase 2. */
export const TEAM_EXTRAS: { id: string; href?: string; note: string; planned?: boolean }[] = [
  { id: "offer-contract", href: "/ai/vorgaenge", note: "Legt aus der freigegebenen Schätzung Angebot und Vertragsentwurf in GentleSuite an und verschickt das Angebot auf deinen Klick. Ohne KI." },
  { id: "project-control", href: "/ai/projekte", note: "Legt Meilensteine je Vorgang an, hakt Vorschau und Go-Live selbst ab und meldet Verzug per Telegram/WhatsApp. Ohne KI, nur im Hub." },
  { id: "billing", href: "/ai/vorgaenge", note: "Verfolgt das Angebot bis zur Unterschrift und erinnert ans Überführen in GentleSuite. Rechnungen legt sie nicht selbst an. Ohne KI." },
  { id: "website-monitor", href: "/ai/monitoring", note: "Prüft alle Websites regelmäßig, ganz ohne KI." },
  { id: "lead-finder", href: "/ai/leads", note: "Sucht Firmen über Google Places, ganz ohne KI." },
];

/** Names the user gave the agents in the AI settings (same for everyone); defaults otherwise. */
let customNames: Record<string, string> = {};

export function setAgentNames(names?: Record<string, string> | null) {
  customNames = { ...(names ?? {}) };
}

/** Current first name of an agent, e.g. agentName("site-builder") → "Lara". */
export function agentName(agentId: string): string {
  return customNames[agentId] ?? (AGENT_PERSONAS[agentId] ?? PLANNED_PERSONAS[agentId])?.firstName ?? "Agent";
}

/** "Emres", but "Jonas'" for names ending in s, x or z. */
export function agentGenitive(agentId: string): string {
  const name = agentName(agentId);
  return /[sßxz]$/i.test(name) ? `${name}'` : `${name}s`;
}

export function persona(agentId: string | null | undefined, fallbackName?: string): AgentPersona {
  const base = agentId ? (AGENT_PERSONAS[agentId] ?? PLANNED_PERSONAS[agentId]) : undefined;
  if (!base) return { firstName: fallbackName ?? "Agent", role: fallbackName ?? "" };
  return { ...base, firstName: customNames[agentId!] ?? base.firstName };
}

/** "Marie · Kundenantworten" */
export function personaLabel(agentId: string | null | undefined, fallbackName?: string) {
  const p = persona(agentId, fallbackName);
  return p.role ? `${p.firstName} · ${p.role}` : p.firstName;
}
