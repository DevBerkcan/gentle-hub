import type { Metadata } from "next";
import { getSeoGbpData } from "@/lib/data";
import { SeoProfileView } from "@/components/ai/seo/seo-profile";

export const metadata: Metadata = { title: "Unternehmensprofil · SEO" };

type Props = { params: Promise<{ projectId: string }>; searchParams: Promise<{ gbp?: string }> };

export default async function SeoProfilePage({ params, searchParams }: Props) {
  const { projectId } = await params;
  const { gbp: status } = await searchParams;
  const data = await getSeoGbpData(projectId);
  return <SeoProfileView projectId={projectId} {...data} status={status} />;
}
