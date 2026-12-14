import type { Metadata } from "next";
import { getSeoAiData } from "@/lib/data";
import { SeoAiView } from "@/components/ai/seo/seo-ai";

export const metadata: Metadata = { title: "KI-Sichtbarkeit · SEO" };

type Params = { params: Promise<{ projectId: string }> };

export default async function SeoAiPage({ params }: Params) {
  const { projectId } = await params;
  return <SeoAiView projectId={projectId} data={await getSeoAiData(projectId)} />;
}
