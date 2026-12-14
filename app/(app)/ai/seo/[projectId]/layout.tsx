import Link from "next/link";
import { getSeoDetailData } from "@/lib/data";
import { SeoTabs } from "@/components/ai/seo/seo-tabs";

type Props = { children: React.ReactNode; params: Promise<{ projectId: string }> };

export default async function SeoProjectLayout({ children, params }: Props) {
  const { projectId } = await params;
  const detail = await getSeoDetailData(projectId);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <Link href="/ai/seo" className="text-[11.5px] font-semibold text-muted hover:text-ink">
          ← SEO & Sichtbarkeit
        </Link>
        <h1 className="text-[20px] font-semibold text-ink">{detail.site.projectName}</h1>
        <p className="text-[12px] text-muted">{detail.site.siteUrl}</p>
      </div>
      <SeoTabs projectId={projectId} />
      {children}
    </div>
  );
}
