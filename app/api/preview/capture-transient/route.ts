// Arama sonuclari icin icerik yakalama kapali; yalnizca kaydedilen reklamlar icin capture yapilir.
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type CaptureTransientRequest = {
  libraryAdId?: unknown;
};

// Eski client bundle'i bu endpoint'i cagirirsa agir Playwright capture baslatmadan guvenli cevap dondurur.
export async function POST(request: NextRequest) {
  let body: CaptureTransientRequest = {};

  try {
    body = (await request.json()) as CaptureTransientRequest;
  } catch {
    body = {};
  }

  const libraryAdId = typeof body.libraryAdId === "string" ? body.libraryAdId.trim() : "";

  return NextResponse.json({
    libraryAdId,
    status: "failed",
    previewImageUrl: null,
    previewVideoUrl: null,
    previewPosterUrl: null,
    thumbnailPath: null,
    previewText: null,
    previewHtml: null,
    previewMediaJson: null,
    error: "Arama sonucunda içerik yakalama kapalı. İçerik yalnızca kaydedilen reklamlarda yakalanır.",
  });
}
