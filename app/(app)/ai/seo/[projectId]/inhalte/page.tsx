import type { Metadata } from "next";
import { getSeoContentData } from "@/lib/data";
import { SeoContentView } from "@/components/ai/seo/seo-content";

export const metadata: Metadata = { title: "Inhalte · SEO" };

type Params = { params: Promise<{ projectId: string }> };

export default async function SeoContentPage({ params }: Params) {
  const { projectId } = await params;
  return <SeoContentView projectId={projectId} data={await getSeoContentData(projectId)} />;
}
