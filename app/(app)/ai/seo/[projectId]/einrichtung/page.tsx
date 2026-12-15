import type { Metadata } from "next";
import { getSeoSetupData } from "@/lib/data";
import { SeoSetupView } from "@/components/ai/seo/seo-setup";

export const metadata: Metadata = { title: "Einrichtung · SEO" };

type Props = { params: Promise<{ projectId: string }>; searchParams: Promise<{ google?: string }> };

export default async function SeoSetupPage({ params, searchParams }: Props) {
  const { projectId } = await params;
  const { google: status } = await searchParams;
  const { setup, google, run } = await getSeoSetupData(projectId);
  return <SeoSetupView setup={setup} google={google} run={run} status={status} />;
}
