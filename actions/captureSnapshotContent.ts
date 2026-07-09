"use server";

// Kaydedilmiş reklam için Playwright snapshot capture akışını çalıştırıp preview alanlarını veritabanına yazar.
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { captureSnapshotMedia } from "@/lib/snapshotContentCapture";
import type { SearchResultAd } from "@/types/ads";

type CaptureActionResult = {
  ok: boolean;
  message: string;
  preview?: {
    savedAdId?: string;
    thumbnailPath: string | null;
    previewCapturedAt: string | null;
    previewStatus: string | null;
    previewError: string | null;
    previewHtml: string | null;
    previewText: string | null;
    previewMediaJson: string | null;
    previewImageUrl: string | null;
    previewVideoUrl: string | null;
    previewPosterUrl: string | null;
  };
};

type CapturableSavedAd = {
  id: string;
  libraryAdId: string;
  snapshotUrl: string | null;
};

// Verilen kaydedilmiş reklam için capture durumunu DB'ye işler, sonucu yazar ve ilgili sayfaları yeniletir.
async function captureAndPersistSavedAd(
  savedAd: CapturableSavedAd,
  accessToken: string | null,
): Promise<CaptureActionResult> {
  if (!savedAd.snapshotUrl) {
    return { ok: false, message: "Bu reklamda snapshot URL yok." };
  }

  await prisma.savedAd.update({
    where: { id: savedAd.id },
    data: {
      previewStatus: "pending",
      previewError: null,
    },
  });

  try {
    const result = await captureSnapshotMedia({
      snapshotUrl: savedAd.snapshotUrl,
      accessToken,
    });

    const capturedAt = new Date();
    await prisma.savedAd.update({
      where: { id: savedAd.id },
      data: {
        thumbnailPath: null,
        previewStatus: result.status,
        previewCapturedAt: capturedAt,
        previewError: result.error ?? null,
        previewText: result.previewText ?? null,
        previewHtml: result.previewHtml ?? null,
        previewMediaJson: result.previewMediaJson ?? null,
        previewImageUrl: result.previewImageUrl ?? null,
        previewVideoUrl: result.previewVideoUrl ?? null,
        previewPosterUrl: result.previewPosterUrl ?? null,
      },
    });

    revalidatePath("/saved-ads");
    revalidatePath("/search");

    const preview = {
      savedAdId: savedAd.id,
      thumbnailPath: null,
      previewCapturedAt: capturedAt.toISOString(),
      previewStatus: result.status,
      previewError: result.error ?? null,
      previewText: result.previewText ?? null,
      previewHtml: result.previewHtml ?? null,
      previewMediaJson: result.previewMediaJson ?? null,
      previewImageUrl: result.previewImageUrl ?? null,
      previewVideoUrl: result.previewVideoUrl ?? null,
      previewPosterUrl: result.previewPosterUrl ?? null,
    };

    if (result.status === "failed") {
      return { ok: false, message: result.error ?? "Önizleme alınamadı.", preview };
    }

    if (result.status === "partial") {
      return { ok: true, message: "Medya URL'si yakalanamadı; yakalanan metin kaydedildi.", preview };
    }

    return { ok: true, message: "Reklam içeriği yakalandı.", preview };
  } catch {
    const capturedAt = new Date();
    await prisma.savedAd.update({
      where: { id: savedAd.id },
      data: {
        previewStatus: "failed",
        previewCapturedAt: capturedAt,
        previewError: "Snapshot capture sırasında beklenmeyen hata oluştu.",
      },
    });

    revalidatePath("/saved-ads");
    revalidatePath("/search");

    return {
      ok: false,
      message: "Önizleme alınamadı.",
      preview: {
        savedAdId: savedAd.id,
        thumbnailPath: null,
        previewCapturedAt: capturedAt.toISOString(),
        previewStatus: "failed",
        previewError: "Snapshot capture sırasında beklenmeyen hata oluştu.",
        previewText: null,
        previewHtml: null,
        previewMediaJson: null,
        previewImageUrl: null,
        previewVideoUrl: null,
        previewPosterUrl: null,
      },
    };
  }
}

// SavedAd kaydını bulur ve mevcut kayıt üzerinden Playwright capture akışını çalıştırır.
export async function captureSnapshotContentForSavedAd(
  savedAdId: string,
  accessToken: string | null,
): Promise<CaptureActionResult> {
  const savedAd = await prisma.savedAd.findUnique({ where: { id: savedAdId } });
  if (!savedAd) {
    return { ok: false, message: "Kaydedilmiş reklam bulunamadı." };
  }

  return captureAndPersistSavedAd(savedAd, accessToken);
}

// Kaydedilmemiş arama kartı için DB'ye yazmadan geçici medya içeriği üretir.
export async function captureSnapshotContentForSearchAd(
  ad: SearchResultAd,
  accessToken: string | null,
): Promise<CaptureActionResult> {
  if (!ad.snapshotUrl) {
    return { ok: false, message: "Bu reklamda snapshot URL yok." };
  }

  const result = await captureSnapshotMedia({
    snapshotUrl: ad.snapshotUrl,
    accessToken,
    options: {
      timeoutMs: 15000,
      waitMs: 1400,
    },
  });

  const preview = {
    savedAdId: ad.savedAdId ?? undefined,
    thumbnailPath: null,
    previewCapturedAt: new Date().toISOString(),
    previewStatus: result.status,
    previewError: result.error ?? null,
    previewText: result.previewText ?? null,
    previewHtml: result.previewHtml ?? null,
    previewMediaJson: result.previewMediaJson ?? null,
    previewImageUrl: result.previewImageUrl ?? null,
    previewVideoUrl: result.previewVideoUrl ?? null,
    previewPosterUrl: result.previewPosterUrl ?? null,
  };

  if (result.status === "failed") {
    return { ok: false, message: result.error ?? "Önizleme alınamadı.", preview };
  }

  if (result.status === "partial") {
    return { ok: true, message: "Medya URL'si yakalanamadı; yakalanan metin gösteriliyor.", preview };
  }

  return { ok: true, message: "Reklam medyası yakalandı.", preview };
}
