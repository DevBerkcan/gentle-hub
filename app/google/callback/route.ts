import { NextResponse, type NextRequest } from "next/server";
import { api } from "@/lib/api";
import { getSessionToken } from "@/lib/session";

/**
 * Google redirects here after the consent screen. Code and state go to the API together with this browser's session,
 * so a grant can only land in the account of the user who started it (the API checks the state against the user).
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const back = (path: string, status: string) => {
    const url = request.nextUrl.clone();
    const [pathname] = path.split("?");
    url.pathname = pathname.startsWith("/") && !pathname.startsWith("//") ? pathname : "/ai/connections";
    url.search = `?google=${encodeURIComponent(status)}`;
    return NextResponse.redirect(url);
  };

  const token = await getSessionToken();
  if (!token) return back("/login", "expired");

  try {
    const result = await api.googleCallback(token, { code: params.get("code"), state: params.get("state"), error: params.get("error") });
    return back(result.returnPath, result.status);
  } catch {
    return back("/ai/connections", "failed");
  }
}
