// temiz snapshot URL'sini doğrulayıp Meta üzerinde açılacak gerçek bağlantıya server tarafında yönlendiriyorum.
import { NextRequest, NextResponse } from "next/server";
import {
  buildServerFetchSnapshotUrl,
  parseAllowedSnapshotUrl,
  previewFallbackHtml,
} from "@/lib/preview";
import { getAccessTokenFromRequest } from "@/lib/requestAccessToken";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Redirect veya hata yanıtına cache, referrer ve robot koruma başlıklarını ekleyerek token sızıntısı riskini azaltır.
function noStore(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

// Temiz snapshot URL'sini doğrular, token'ı sadece server tarafında ekler ve kullanıcıyı Meta bağlantısına yönlendirir.
export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url");
  if (!rawUrl) {
    return noStore(
      new NextResponse(previewFallbackHtml("Snapshot URL bulunamadı."), {
        status: 400,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
    );
  }

  const publicUrl = parseAllowedSnapshotUrl(rawUrl);
  if (!publicUrl) {
    return noStore(
      new NextResponse(previewFallbackHtml("Bu URL güvenli Meta snapshot alanı olarak tanınmadı."), {
        status: 400,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
    );
  }

  const accessToken = getAccessTokenFromRequest(request);
  if (!accessToken) {
    return noStore(
      new NextResponse(
        previewFallbackHtml(
          "Meta üzerinde açmak için localStorage içinde access token bulunamadı. API Ayarları ekranından token ekle.",
          publicUrl.toString(),
        ),
        {
          status: 401,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        },
      ),
    );
  }

  const targetUrl = buildServerFetchSnapshotUrl(publicUrl, accessToken);
  return noStore(NextResponse.redirect(targetUrl, { status: 302 }));
}
