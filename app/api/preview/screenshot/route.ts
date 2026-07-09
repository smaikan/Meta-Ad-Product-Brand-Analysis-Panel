// önizleme iframe'i çalışmazsa reklam snapshot'ından ekran görüntüsü üretmeyi deniyorum.
import { NextRequest, NextResponse } from "next/server";
import { parseAllowedSnapshotUrl } from "@/lib/preview";
import { captureSnapshotPng, snapshotFallbackSvg } from "@/lib/snapshotImage";
import { getAccessTokenFromRequest } from "@/lib/requestAccessToken";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const screenshotSize = {
  width: 1200,
  height: 900,
};

// Snapshot URL doğrulamasını yapar, Playwright ile güvenli önizleme görseli üretir ve sonucu image response olarak döndürür.
export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url");
  if (!rawUrl) {
    return new NextResponse(snapshotFallbackSvg({
      ...screenshotSize,
      title: "Önizleme üretilemedi",
      message: "Snapshot URL bulunamadı.",
      actionText: "Meta üzerinde aç butonunu kullan.",
    }), {
      headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  const publicUrl = parseAllowedSnapshotUrl(rawUrl);
  if (!publicUrl) {
    return new NextResponse(snapshotFallbackSvg({
      ...screenshotSize,
      title: "Önizleme üretilemedi",
      message: "URL güvenli Meta snapshot alanı değil.",
      actionText: "Meta üzerinde aç butonunu kullan.",
    }), {
      status: 400,
      headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  const accessToken = getAccessTokenFromRequest(request);

  try {
    const screenshot = await captureSnapshotPng({
      publicUrl,
      token: accessToken,
      viewport: screenshotSize,
      waitMs: 3500,
    });

    const body = screenshot.buffer.slice(
      screenshot.byteOffset,
      screenshot.byteOffset + screenshot.byteLength,
    ) as ArrayBuffer;

    return new NextResponse(body, {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch {
    return new NextResponse(
      snapshotFallbackSvg({
        ...screenshotSize,
        title: "Önizleme üretilemedi",
        message: "Meta login, izin veya bot koruması nedeniyle screenshot alınamadı.",
        actionText: "Meta üzerinde aç butonunu kullan.",
      }),
      {
        status: 200,
        headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "no-store" },
      },
    );
  }
}
