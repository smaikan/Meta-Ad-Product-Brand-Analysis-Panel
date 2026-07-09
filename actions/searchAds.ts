"use server";

import { prisma } from "@/lib/db";
import { buildSearchJobs, containsCategoryExclusion, matchCategories, toCategoryOption } from "@/lib/categoryMatcher";
import { passesClientSideFilters } from "@/lib/filters";
import { fetchAdsArchive, mapMetaAdToSearchResult, MetaApiError } from "@/lib/meta";
import { uniqueStrings } from "@/lib/json";
import type { SearchAdsResult, SearchFilters, SearchResultAd } from "@/types/ads";

type CursorState = Record<string, string>;

const MAX_SEARCH_JOBS = 30;
const DONE_CURSOR = "__META_PANEL_DONE__";

function decodeCursor(cursor?: string): CursorState {
  if (!cursor) {
    return {};
  }

  try {
    return JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as CursorState;
  } catch {
    return {};
  }
}

function encodeCursor(cursor: CursorState): string | null {
  const entries = Object.entries(cursor).filter(([, value]) => Boolean(value));
  const hasActiveCursor = entries.some(([, value]) => value !== DONE_CURSOR);

  if (entries.length === 0 || !hasActiveCursor) {
    return null;
  }

  return Buffer.from(JSON.stringify(Object.fromEntries(entries)), "utf8").toString("base64url");
}

function mergeAd(existing: SearchResultAd, incoming: SearchResultAd): SearchResultAd {
  return {
    ...existing,
    pageId: existing.pageId ?? incoming.pageId,
    pageName: existing.pageName ?? incoming.pageName,
    creativeBody: existing.creativeBody ?? incoming.creativeBody,
    creativeTitle: existing.creativeTitle ?? incoming.creativeTitle,
    creativeDescription: existing.creativeDescription ?? incoming.creativeDescription,
    creativeCaption: existing.creativeCaption ?? incoming.creativeCaption,
    snapshotUrl: existing.snapshotUrl ?? incoming.snapshotUrl,
    publisherPlatforms: uniqueStrings([...existing.publisherPlatforms, ...incoming.publisherPlatforms]),
    mediaType: existing.mediaType ?? incoming.mediaType,
    matchedCategories: uniqueStrings([...existing.matchedCategories, ...incoming.matchedCategories]),
    country: uniqueStrings([existing.country, incoming.country]).join(", "),
    searchKeyword: uniqueStrings([existing.searchKeyword, incoming.searchKeyword]).join(", "),
    languages: uniqueStrings([...existing.languages, ...incoming.languages]),
  };
}

async function attachSavedPreviewData(ads: SearchResultAd[]): Promise<SearchResultAd[]> {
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

export async function searchAdsAction(input: {
  filters: SearchFilters;
  accessToken: string;
}): Promise<SearchAdsResult> {
  const filters = input.filters;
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
  const countries = filters.countries.length > 0 ? filters.countries : ["TR"];
  const allJobs = buildSearchJobs(
    categories,
    filters.selectedCategoryIds,
    countries,
    filters.includeKeyword,
  );

  if (allJobs.length === 0) {
    return {
      ok: false,
      ads: [],
      nextCursor: null,
      message: "Arama için en az bir kategori veya include keyword seç.",
    };
  }

  const cursorState = decodeCursor(filters.cursor);
  const nextCursorState: CursorState = {};
  const resultMap = new Map<string, SearchResultAd>();
  const jobs = allJobs.slice(0, MAX_SEARCH_JOBS);
  let lastError: string | null = null;
  const errorMessages = new Set<string>();

  for (const job of jobs) {
    const jobCursor = cursorState[job.key];

    if (jobCursor === DONE_CURSOR) {
      nextCursorState[job.key] = DONE_CURSOR;
      continue;
    }

    try {
      const response = await fetchAdsArchive({
        token: accessToken,
        keyword: job.keyword,
        country: job.country,
        filters,
        after: jobCursor,
      });

      if (response.after) {
        nextCursorState[job.key] = response.after;
      } else {
        nextCursorState[job.key] = DONE_CURSOR;
      }

      for (const metaAd of response.ads) {
        const mapped = mapMetaAdToSearchResult(metaAd, {
          token: accessToken,
          country: job.country,
          searchKeyword: job.keyword,
          categoryName: job.categoryName,
          requestedMediaType: filters.mediaType,
        });

        if (!mapped) {
          continue;
        }

        mapped.matchedCategories = matchCategories(mapped, categories);

        if (containsCategoryExclusion(mapped, categories) || !passesClientSideFilters(mapped, filters)) {
          continue;
        }

        const existing = resultMap.get(mapped.libraryAdId);
        resultMap.set(mapped.libraryAdId, existing ? mergeAd(existing, mapped) : mapped);
      }
    } catch (error) {
      lastError =
        error instanceof MetaApiError
          ? error.message
          : "Meta API araması sırasında beklenmeyen bir hata oluştu.";
      errorMessages.add(lastError);

      if (jobCursor) {
        nextCursorState[job.key] = jobCursor;
      }
    }
  }

  const ads = await attachSavedPreviewData(
    Array.from(resultMap.values()).slice(0, Math.max(1, filters.limit || 6)),
  );
  const truncatedMessage =
    allJobs.length > MAX_SEARCH_JOBS
      ? `Çok geniş arama olduğu için ilk ${MAX_SEARCH_JOBS} keyword/ülke kombinasyonu çalıştırıldı.`
      : null;
  const partialErrorMessage =
    errorMessages.size > 0
      ? `Bazı Meta API işleri hata verdi: ${Array.from(errorMessages).slice(0, 2).join(" ")}`
      : null;

  return {
    ok: ads.length > 0,
    ads,
    nextCursor: encodeCursor(nextCursorState),
    message:
      ads.length > 0
        ? truncatedMessage ?? partialErrorMessage
        : lastError ??
          "Sonuç bulunamadı. Filtreleri azaltmayı, farklı ülke seçmeyi veya daha genel keyword kullanmayı dene.",
  };
}
