import type { Metadata } from "next";
import Link from "next/link";
import { getTenderDossierData } from "@/lib/data";
import { PageHeader } from "@/components/ui/page-header";
import { TenderDossierView } from "@/components/ai/tenders/tender-dossier";
import { agentName } from "@/lib/agent-personas";

export const metadata: Metadata = { title: "Bewerbungsmappe" };

export default async function TenderDossierPage() {
  const dossier = await getTenderDossierData();

  return (
    <div className="flex flex-col gap-6">
      <Link href="/ai/ausschreibungen" className="text-[11.5px] font-semibold text-muted hover:text-ink">
        ← Ausschreibungen
      </Link>
      <PageHeader
        eyebrow="Ausschreibungen"
        title="Bewerbungsmappe"
        description={`Firmendaten, freigegebene Referenzen und Nachweise an einem Ort. ${agentName("tender-scout")} nutzt sie für jedes Antragspaket und packt alles als ZIP zum Hochladen ins Vergabeportal. Einreichen tust du.`}
      />
      <TenderDossierView dossier={dossier} />
    </div>
  );
}
