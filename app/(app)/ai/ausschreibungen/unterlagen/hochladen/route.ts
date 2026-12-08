import { revalidatePath } from "next/cache";
import { API_URL } from "@/lib/constants";
import { getSessionToken } from "@/lib/session";

/** Hosting limit for request bodies is 4.5 MB; the API itself accepts up to 10 MB. */
const MAX_BYTES = 4 * 1024 * 1024;

/** Uploads a proof document to the Bewerbungsmappe. */
export async function POST(request: Request) {
  const token = await getSessionToken();
  if (!token) {
    return Response.json({ ok: false, error: "Deine Sitzung ist abgelaufen. Bitte neu anmelden." }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ ok: false, error: "Upload nicht lesbar." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ ok: false, error: "Bitte eine Datei auswählen." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ ok: false, error: "Höchstens 4 MB pro Datei (größere PDFs bitte vorher verkleinern)." }, { status: 400 });
  }

  const outgoing = new FormData();
  outgoing.append("file", file, file.name);
  for (const key of ["kind", "title", "validUntil"]) {
    const value = form.get(key);
    if (typeof value === "string" && value.trim()) outgoing.append(key, value.trim());
  }

  const response = await fetch(`${API_URL}/api/ai/tenders/dossier/documents`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: outgoing,
    cache: "no-store",
    signal: AbortSignal.timeout(60_000),
  });

  if (!response.ok) {
    const problem = (await response.json().catch(() => null)) as { message?: string } | null;
    return Response.json({ ok: false, error: problem?.message ?? "Upload fehlgeschlagen." }, { status: response.status });
  }

  revalidatePath("/ai/ausschreibungen/unterlagen");
  return Response.json({ ok: true });
}
