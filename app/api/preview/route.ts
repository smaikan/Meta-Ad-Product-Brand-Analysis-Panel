// Meta snapshot içeriğini server tarafında çekip güvenli önizleme HTML'i olarak döndürüyorum.
import { NextRequest, NextResponse } from "next/server";
import {
  buildServerFetchSnapshotUrl,
  parseAllowedSnapshotUrl,
  previewFallbackHtml,
  sanitizePreviewHtml,
} from "@/lib/preview";
import { getAccessTokenFromRequest } from "@/lib/requestAccessToken";
import { sanitizeUrl } from "@/lib/security";

// Meta snapshot HTML içeriğini server tarafında çekip temizlenmiş ve scriptleri kapatılmış önizleme olarak döndürür.
export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url");
  if (!rawUrl) {
    return new NextResponse(previewFallbackHtml("Snapshot URL bulunamadı."), {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  const publicUrl = parseAllowedSnapshotUrl(rawUrl);
  if (!publicUrl) {
    return new NextResponse(previewFallbackHtml("Bu URL güvenli Meta snapshot alanı olarak tanınmadı."), {
      status: 400,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  const accessToken = getAccessTokenFromRequest(request);
  const fetchUrl = buildServerFetchSnapshotUrl(publicUrl, accessToken);

  try {
    const response = await fetch(fetchUrl, {
      cache: "no-store",
      headers: {
        "User-Agent": "Mozilla/5.0 MetaPanelPreview/1.0",
        Accept: "text/html,application/xhtml+xml,image/avif,image/webp,image/apng,*/*;q=0.8",
      },
      redirect: "follow",
    });

    if (!response.ok) {
      return new NextResponse(
        previewFallbackHtml(
          "Meta snapshot sayfası server-side önizleme isteğine yanıt vermedi. Meta üzerinde aç butonunu kullan.",
          sanitizeUrl(publicUrl.toString(), accessToken),
        ),
        {
          status: 200,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        },
      );
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.startsWith("image/")) {
      const buffer = await response.arrayBuffer();
      return new NextResponse(buffer, {
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "no-store",
        },
      });
    }

    const html = await response.text();
    const sanitizedHtml = sanitizePreviewHtml(html, publicUrl, accessToken);

    return new NextResponse(sanitizedHtml, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Content-Security-Policy":
          "default-src https: data: blob:; script-src 'none'; style-src 'unsafe-inline' https:; img-src https: data: blob:; media-src https: data: blob:; frame-ancestors 'self';",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch {
    return new NextResponse(
      previewFallbackHtml(
        "Meta snapshot içeriği alınamadı. Bu reklam için Meta server-side önizlemeyi kısıtlıyor olabilir.",
        sanitizeUrl(publicUrl.toString(), accessToken),
      ),
      {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      },
    );
  }
}
