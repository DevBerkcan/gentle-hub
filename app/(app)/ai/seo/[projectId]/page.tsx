import type { Metadata } from "next";
import { getSeoDetailData } from "@/lib/data";
import { SeoDetailView } from "@/components/ai/seo/seo-detail";

export const metadata: Metadata = { title: "SEO-Check" };

type Params = { params: Promise<{ projectId: string }> };

export default async function SeoDetailPage({ params }: Params) {
  const { projectId } = await params;
  const detail = await getSeoDetailData(projectId);
  return <SeoDetailView detail={detail} />;
}
