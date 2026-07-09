// Kaydedilen reklam kayitlarini UI tarafinda kullanilacak DTO yapisina cevirir.
import type { SavedAd } from "@prisma/client";
import { calculateActiveDurationDays, getActivityLabel } from "@/lib/activeDuration";
import { parseJsonArray } from "@/lib/json";
import type { SavedAdDto } from "@/types/ads";

// Kayitli raw JSON icinden Meta'nin dondurdugu media_type alanini okur.
function parseRawMediaType(rawJson: string | null): string | null {
  if (!rawJson) {
    return null;
  }

  try {
    const raw = JSON.parse(rawJson) as { media_type?: unknown };
    const value = raw.media_type;

    if (Array.isArray(value)) {
      const mediaType = value.find((item): item is string => typeof item === "string" && item.trim().length > 0);
      return mediaType ? mediaType.trim().toUpperCase() : null;
    }

    return typeof value === "string" && value.trim() ? value.trim().toUpperCase() : null;
  } catch {
    return null;
  }
}

// Prisma SavedAd kaydini tarihleri ISO string'e, JSON kolonlari diziye cevrilmis UI DTO'suna donusturur.
export function toSavedAdDto(ad: SavedAd): SavedAdDto {
  const start = ad.deliveryStartTime?.toISOString() ?? null;
  const stop = ad.deliveryStopTime?.toISOString() ?? null;
  const duration = ad.activeDurationDays ?? calculateActiveDurationDays(start, stop);

  return {
    id: ad.id,
    libraryAdId: ad.libraryAdId,
    pageId: ad.pageId,
    pageName: ad.pageName,
    creativeBody: ad.creativeBody,
    creativeTitle: ad.creativeTitle,
    creativeDescription: ad.creativeDescription,
    creativeCaption: ad.creativeCaption,
    snapshotUrl: ad.snapshotUrl,
    publisherPlatforms: parseJsonArray(ad.publisherPlatformsJson),
    mediaType: parseRawMediaType(ad.rawJson),
    matchedCategories: parseJsonArray(ad.matchedCategoriesJson),
    country: ad.country,
    searchKeyword: ad.searchKeyword,
    deliveryStartTime: start,
    deliveryStopTime: stop,
    activeDurationDays: duration,
    activityLabel: getActivityLabel(duration),
    isActive: ad.isActive,
    rating: ad.rating,
    note: ad.note,
    tags: parseJsonArray(ad.tagsJson),
    thumbnailPath: ad.thumbnailPath,
    previewCapturedAt: ad.previewCapturedAt?.toISOString() ?? null,
    previewStatus: ad.previewStatus,
    previewError: ad.previewError,
    previewHtml: ad.previewHtml,
    previewText: ad.previewText,
    previewMediaJson: ad.previewMediaJson,
    previewImageUrl: ad.previewImageUrl,
    previewVideoUrl: ad.previewVideoUrl,
    previewPosterUrl: ad.previewPosterUrl,
    savedAt: ad.savedAt.toISOString(),
    updatedAt: ad.updatedAt.toISOString(),
  };
}
