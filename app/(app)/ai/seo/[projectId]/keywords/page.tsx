import type { Metadata } from "next";
import { getSeoKeywordsData } from "@/lib/data";
import { SeoKeywordsView } from "@/components/ai/seo/seo-keywords";

export const metadata: Metadata = { title: "Keywords · SEO" };

type Params = { params: Promise<{ projectId: string }> };

export default async function SeoKeywordsPage({ params }: Params) {
  const { projectId } = await params;
  return <SeoKeywordsView projectId={projectId} data={await getSeoKeywordsData(projectId)} />;
}
