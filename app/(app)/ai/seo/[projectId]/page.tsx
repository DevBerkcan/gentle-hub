import type { Metadata } from "next";
import Link from "next/link";
import { getSeoDetailData } from "@/lib/data";
import { SeoDetailView } from "@/components/ai/seo/seo-detail";

export const metadata: Metadata = { title: "SEO-Check" };

type Params = { params: Promise<{ projectId: string }> };

export default async function SeoDetailPage({ params }: Params) {
  const { projectId } = await params;
  const detail = await getSeoDetailData(projectId);

  return (
    <div className="flex flex-col gap-6">
      <Link href="/ai/seo" className="text-[11.5px] font-semibold text-muted hover:text-ink">
        ← SEO & Sichtbarkeit
      </Link>
      <SeoDetailView detail={detail} />
    </div>
  );
}
