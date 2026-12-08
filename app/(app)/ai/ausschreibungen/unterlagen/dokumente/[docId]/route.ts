import { API_URL } from "@/lib/constants";
import { getSessionToken } from "@/lib/session";

/** Streams one proof document from the Bewerbungsmappe. */
export async function GET(_request: Request, { params }: { params: Promise<{ docId: string }> }) {
  const { docId } = await params;
  const token = await getSessionToken();
  if (!token) {
    return new Response("Nicht angemeldet.", { status: 401 });
  }

  const response = await fetch(`${API_URL}/api/ai/tenders/dossier/documents/${encodeURIComponent(docId)}/file`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    return new Response("Nachweis nicht verfügbar.", { status: response.status });
  }

  return new Response(response.body, {
    status: 200,
    headers: {
      "Content-Type": response.headers.get("Content-Type") ?? "application/octet-stream",
      "Content-Disposition": response.headers.get("Content-Disposition") ?? "attachment",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}
