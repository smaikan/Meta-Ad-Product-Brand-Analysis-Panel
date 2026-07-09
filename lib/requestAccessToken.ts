import type { NextRequest } from "next/server";

export function getAccessTokenFromRequest(request: NextRequest): string | null {
  const authorization = request.headers.get("authorization")?.trim() ?? "";

  if (authorization.toLowerCase().startsWith("bearer ")) {
    const token = authorization.slice(7).trim();
    return token || null;
  }

  const headerToken = request.headers.get("x-meta-access-token")?.trim() ?? "";
  return headerToken || null;
}
