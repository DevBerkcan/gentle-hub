import { IconExternal } from "@/components/ui/icons";
import { agentName } from "@/lib/agent-personas";

type Platform = { name: string; kind: string; url: (term: string) => string; withTerm: boolean; note: string };

/** Links into the portals without an open interface: one click per search term, applying stays with you. */
const PLATFORMS: Platform[] = [
  {
    name: "service.bund.de",
    kind: "Öffentlich (Bund, Länder, Kommunen)",
    url: (t) => `https://www.service.bund.de/Content/DE/Ausschreibungen/Suche/Formular.html?templateQueryString=${encodeURIComponent(t)}`,
    withTerm: true,
    note: "Suchauftrag mit E-Mail möglich",
  },
  {
    name: "freelancermap",
    kind: "Freie Projekte",
    url: (t) => `https://www.freelancermap.de/projektboerse.html?query=${encodeURIComponent(t)}`,
    withTerm: true,
    note: "Projekt-Alarm per E-Mail",
  },
  {
    name: "GULP",
    kind: "Freie Projekte",
    url: (t) => `https://www.gulp.de/gulp2/g/projekte?query=${encodeURIComponent(t)}`,
    withTerm: true,
    note: "Projekt-Agent per E-Mail",
  },
  { name: "freelance.de", kind: "Freie Projekte", url: () => "https://www.freelance.de/projekte", withTerm: false, note: "Suche dort eingeben, Alarm anlegen" },
  { name: "Malt", kind: "Freie Projekte", url: () => "https://www.malt.de/", withTerm: false, note: "Profil anlegen, Anfragen kommen per E-Mail" },
  { name: "DTVP", kind: "Vergabeportal", url: () => "https://www.dtvp.de/Center/common/project/search.do?method=showExtendedSearch", withTerm: false, note: "Viele Kommunen, kostenloser Suchauftrag" },
  { name: "Vergabe.NRW", kind: "Vergabeportal NRW", url: () => "https://www.evergabe.nrw.de/VMPCenter/common/project/search.do?method=showExtendedSearch", withTerm: false, note: "Für Aufträge in NRW" },
  { name: "evergabe.de", kind: "Vergabeportal", url: () => "https://www.evergabe.de/auftraege/auftrag-suchen", withTerm: false, note: "Suche nach Leistung und Region" },
  { name: "subreport", kind: "Vergabeportal", url: () => "https://www.subreport.de/", withTerm: false, note: "Teilweise kostenpflichtig" },
];

export function TenderPlatforms({ terms }: { terms: string[] }) {
  const searchTerms = (terms.length > 0 ? terms : ["Website"]).slice(0, 4);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[11.5px] text-muted">
        Automatisch durchsucht werden TED, der Bekanntmachungsservice, die Vergabeplattform Berlin, simap.ch und Freelancer.com (abschaltbar in den Einstellungen).
        Für diese Portale gibt es keine offene Schnittstelle: Hier öffnest du die Suche mit deinen Suchbegriffen
        und bewirbst dich direkt dort. Tipp: Lege auf dem Portal einen Suchalarm an und lass ihn an das Ausschreibungs-Postfach schicken, dann bewertet {agentName("tender-scout")} jeden
        Treffer automatisch.
      </p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {PLATFORMS.map((platform) => (
          <li key={platform.name} className="flex flex-col gap-1.5 rounded-[8px] border border-line p-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[12.5px] font-semibold text-ink">{platform.name}</span>
              <span className="text-[10.5px] text-subtle">{platform.kind}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {platform.withTerm ? (
                searchTerms.map((term) => (
                  <a
                    key={term}
                    href={platform.url(term)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-[11px] text-ink hover:border-line-strong"
                  >
                    {term} <IconExternal className="h-3 w-3" />
                  </a>
                ))
              ) : (
                <a href={platform.url("")} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-[11px] text-ink hover:border-line-strong">
                  Suche öffnen <IconExternal className="h-3 w-3" />
                </a>
              )}
            </div>
            <span className="text-[10.5px] text-muted">{platform.note}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
