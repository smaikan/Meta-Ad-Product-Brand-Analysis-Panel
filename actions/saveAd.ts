"use server";

// reklam kaydetme, puanlama, not ve etiket güncelleme işlemlerini server tarafında yapıyorum.
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { calculateActiveDurationDays, isAdActive } from "@/lib/activeDuration";
import { sanitizeMetaPayload, sanitizeUrl } from "@/lib/security";
import { splitCommaList, uniqueStrings } from "@/lib/json";
import type { SaveAdInput, SearchResultAd } from "@/types/ads";

// Kullanıcı puanını 1-10 aralığında tam sayıya sabitler; boş veya geçersiz değerlerde null döndürür.
function clampRating(value: number | null | undefined): number | null {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return null;
  }

  return Math.min(10, Math.max(1, Math.round(value)));
}

// Form veya Meta tarih değerini Date nesnesine çevirir; boş ya da geçersiz tarihleri null yapar.
function parseDate(value: string | null | undefined): Date | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

// Preview alanlarinda token veya hassas query varsa DB'ye yazmadan once temizler.
function sanitizeOptionalPreviewValue(value: string | null | undefined, token: string | null) {
  return value ? sanitizeUrl(value, token) : null;
}

// Arama kartinda gecici olarak yakalanan preview alanlarini sadece veri varsa kayit payload'ina ekler.
function buildPreviewData(ad: SearchResultAd, token: string | null) {
  const hasPreviewData = Boolean(
    ad.previewCapturedAt ||
      ad.previewStatus ||
      ad.previewError ||
      ad.previewHtml ||
      ad.previewText ||
      ad.previewMediaJson ||
      ad.previewImageUrl ||
      ad.previewVideoUrl ||
      ad.previewPosterUrl,
  );

  if (!hasPreviewData) {
    return {};
  }

  return {
    thumbnailPath: null,
    previewCapturedAt: parseDate(ad.previewCapturedAt),
    previewStatus: ad.previewStatus ?? null,
    previewError: sanitizeOptionalPreviewValue(ad.previewError, token),
    previewHtml: sanitizeOptionalPreviewValue(ad.previewHtml, token),
    previewText: sanitizeOptionalPreviewValue(ad.previewText, token),
    previewMediaJson: sanitizeOptionalPreviewValue(ad.previewMediaJson, token),
    previewImageUrl: sanitizeOptionalPreviewValue(ad.previewImageUrl, token),
    previewVideoUrl: sanitizeOptionalPreviewValue(ad.previewVideoUrl, token),
    previewPosterUrl: sanitizeOptionalPreviewValue(ad.previewPosterUrl, token),
  };
}

// Arama sonucundaki reklamı kaydedilmiş reklam tablosuna yazar ve mevcut kaydı isteğe göre manuel alanları koruyarak günceller.
export async function upsertSavedAdFromSearchResult(
  input: SaveAdInput,
  options: { preserveManualFields?: boolean } = {},
) {
  const ad = input.ad;
  const token = null;
  const deliveryStartTime = parseDate(ad.deliveryStartTime);
  const deliveryStopTime = parseDate(ad.deliveryStopTime);
  const activeDurationDays = calculateActiveDurationDays(deliveryStartTime, deliveryStopTime);
  const tags = uniqueStrings(input.tags ?? []);
  const rawJson = JSON.stringify(sanitizeMetaPayload({ ...ad.raw, media_type: ad.mediaType ?? ad.raw.media_type }, token));
  const previewData = buildPreviewData(ad, token);
  const baseData = {
    pageId: ad.pageId,
    pageName: ad.pageName,
    creativeBody: ad.creativeBody,
    creativeTitle: ad.creativeTitle,
    creativeDescription: ad.creativeDescription,
    creativeCaption: ad.creativeCaption,
    snapshotUrl: ad.snapshotUrl ? sanitizeUrl(ad.snapshotUrl, token) : null,
    publisherPlatformsJson: JSON.stringify(ad.publisherPlatforms),
    matchedCategoriesJson: JSON.stringify(ad.matchedCategories),
    country: ad.country,
    searchKeyword: ad.searchKeyword,
    deliveryStartTime,
    deliveryStopTime,
    activeDurationDays,
    isActive: isAdActive(deliveryStopTime),
    rawJson,
    thumbnailPath: null,
    ...previewData,
  };
  const manualData = {
    rating: clampRating(input.rating),
    note: input.note?.trim() || null,
    tagsJson: JSON.stringify(tags),
  };

  return prisma.savedAd.upsert({
    where: { libraryAdId: ad.libraryAdId },
    update: {
      ...baseData,
      ...(options.preserveManualFields ? {} : manualData),
    },
    create: {
      libraryAdId: ad.libraryAdId,
      ...baseData,
      ...manualData,
    },
  });
}

// Reklamı sanitize edilmiş snapshot ve raw JSON ile kaydeder, varsa mevcut kaydı günceller.
export async function saveAdAction(input: SaveAdInput): Promise<{ ok: boolean; message: string }> {
  await upsertSavedAdFromSearchResult(input);

  revalidatePath("/saved-ads");

  return { ok: true, message: "Reklam kaydedildi." };
}

// Kaydedilmiş reklamın manuel puan, not ve etiket alanlarını günceller.
export async function updateSavedAdAction(input: {
  id: string;
  rating?: number | null;
  note?: string;
  tagsText?: string;
}): Promise<{ ok: boolean; message: string }> {
  await prisma.savedAd.update({
    where: { id: input.id },
    data: {
      rating: clampRating(input.rating),
      note: input.note?.trim() || null,
      tagsJson: JSON.stringify(splitCommaList(input.tagsText ?? "")),
    },
  });

  revalidatePath("/saved-ads");

  return { ok: true, message: "Kayıt güncellendi." };
}

// Kaydedilmiş reklamı siler ve ilgili sayfaların yeniden doğrulanmasını tetikler.
export async function deleteSavedAdAction(id: string): Promise<{ ok: boolean; message: string }> {
  await prisma.savedAd.delete({ where: { id } });
  revalidatePath("/saved-ads");

  return { ok: true, message: "Kayıt silindi." };
}
