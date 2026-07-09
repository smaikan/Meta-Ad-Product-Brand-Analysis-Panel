"use server";

import { prisma } from "@/lib/db";
import { defaultSearchFilters } from "@/lib/constants";
import { matchCategories, toCategoryOption } from "@/lib/categoryMatcher";
import { fetchAdsArchiveByPageIds, mapMetaAdToSearchResult, MetaApiError } from "@/lib/meta";
import type { SearchAdsResult, SearchFilters, SearchResultAd } from "@/types/ads";

async function attachSavedPreviewData(ads: SearchResultAd[]) {
  if (ads.length === 0) {
    return ads;
  }

  const savedAds = await prisma.savedAd.findMany({
    where: { libraryAdId: { in: ads.map((ad) => ad.libraryAdId) } },
  });
  const savedByLibraryId = new Map(savedAds.map((ad) => [ad.libraryAdId, ad]));

  return ads.map((ad) => {
    const saved = savedByLibraryId.get(ad.libraryAdId);
    if (!saved) {
      return ad;
    }

    return {
      ...ad,
      savedAdId: saved.id,
      thumbnailPath: saved.thumbnailPath,
      previewCapturedAt: saved.previewCapturedAt?.toISOString() ?? null,
      previewStatus: saved.previewStatus,
      previewError: saved.previewError,
      previewHtml: saved.previewHtml,
      previewText: saved.previewText,
      previewMediaJson: saved.previewMediaJson,
      previewImageUrl: saved.previewImageUrl,
      previewVideoUrl: saved.previewVideoUrl,
      previewPosterUrl: saved.previewPosterUrl,
      rating: saved.rating,
      note: saved.note,
    };
  });
}

export async function searchBrandWatchAdsAction(input: {
  pageIds: string[];
  countries: string[];
  accessToken: string;
}): Promise<SearchAdsResult> {
  const accessToken = input.accessToken.trim();

  if (!accessToken) {
    return {
      ok: false,
      ads: [],
      nextCursor: null,
      message: "Meta access token bulunamadı. API Ayarları ekranından Access Token gir.",
    };
  }

  const categoryRows = await prisma.adCategory.findMany({
    where: { isActive: true },
    orderBy: [{ parentCategory: "asc" }, { name: "asc" }],
  });
  const categories = categoryRows.map(toCategoryOption);
  const filters: SearchFilters = {
    ...defaultSearchFilters,
    selectedCategoryIds: [],
    countries: input.countries.length > 0 ? input.countries : ["TR"],
    platforms: [],
    activeStatus: "ALL",
    mediaType: "ALL",
    adType: "ALL",
    includeKeyword: "",
    excludeKeyword: "",
    limit: 50,
  };
  const resultMap = new Map<string, SearchResultAd>();
  const errorMessages = new Set<string>();

  for (const country of filters.countries) {
    try {
      const response = await fetchAdsArchiveByPageIds({
        token: accessToken,
        pageIds: input.pageIds,
        country,
        filters,
      });

      for (const metaAd of response.ads) {
        const mapped = mapMetaAdToSearchResult(metaAd, {
          token: accessToken,
          country,
          searchKeyword: "",
          categoryName: null,
          requestedMediaType: filters.mediaType,
        });

        if (!mapped) {
          continue;
        }

        mapped.matchedCategories = matchCategories(mapped, categories);
        resultMap.set(mapped.libraryAdId, mapped);
      }
    } catch (error) {
      errorMessages.add(
        error instanceof MetaApiError
          ? error.message
          : `${country} için Meta reklamları alınamadı.`,
      );
    }
  }

  const ads = await attachSavedPreviewData(Array.from(resultMap.values()));

  return {
    ok: ads.length > 0,
    ads,
    nextCursor: null,
    message:
      errorMessages.size > 0
        ? `Bazı marka reklamları alınamadı: ${Array.from(errorMessages).slice(0, 2).join(" ")}`
        : ads.length === 0
          ? "Bu marka için reklam bulunamadı."
          : null,
  };
}
