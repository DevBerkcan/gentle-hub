import { API_URL } from "@/lib/constants";
import { getSessionToken } from "@/lib/session";

/** Streams the bid package (ZIP) from the API; the browser never sees the session token. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = await getSessionToken();
  if (!token) {
    return new Response("Nicht angemeldet.", { status: 401 });
  }

  const response = await fetch(`${API_URL}/api/ai/tenders/${encodeURIComponent(id)}/package`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(60_000),
  });

  if (!response.ok) {
    return new Response(response.status === 409 ? "Erst das Antragspaket schreiben lassen." : "Paket nicht verfügbar.", { status: response.status });
  }

  return new Response(response.body, {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": response.headers.get("Content-Disposition") ?? `attachment; filename="Bewerbung.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
