// kategori anahtar kelimelerinden Meta arama işleri üretip sonuçları kategorilerle eşleştiriyorum.
import type { AdCategory } from "@prisma/client";
import { parseJsonArray, splitCommaList, uniqueStrings } from "@/lib/json";
import type { AdCategoryOption, SearchResultAd } from "@/types/ads";

export type SearchJob = {
  key: string;
  keyword: string;
  country: string;
  categoryName: string | null;
};

// Prisma kategori kaydındaki JSON keyword alanlarını parse ederek arama ve matcher için sade seçenek üretir.
export function toCategoryOption(category: AdCategory): AdCategoryOption {
  return {
    id: category.id,
    name: category.name,
    parentCategory: category.parentCategory,
    includeKeywords: parseJsonArray(category.includeKeywordsJson),
    excludeKeywords: parseJsonArray(category.excludeKeywordsJson),
  };
}

// Seçili kategorilerin include keyword'leri ile ülkeleri çaprazlayıp Meta API işleri üretir.
export function buildSearchJobs(
  categories: AdCategoryOption[],
  selectedCategoryIds: string[],
  countries: string[],
  includeKeyword: string,
): SearchJob[] {
  const selected = categories.filter((category) => selectedCategoryIds.includes(category.id));
  const jobs: SearchJob[] = [];

  for (const category of selected) {
    for (const keyword of category.includeKeywords) {
      for (const country of countries) {
        jobs.push({
          key: `${category.id}:${keyword}:${country}`,
          keyword,
          country,
          categoryName: category.name,
        });
      }
    }
  }

  const manualKeywords = splitCommaList(includeKeyword);
  for (const manualKeyword of manualKeywords) {
    if (manualKeyword) {
      for (const country of countries) {
        jobs.push({
          key: `manual:${manualKeyword}:${country}`,
          keyword: manualKeyword,
          country,
          categoryName: null,
        });
      }
    }
  }

  const deduped = new Map<string, SearchJob>();
  for (const job of jobs) {
    deduped.set(job.key.toLowerCase(), job);
  }

  return Array.from(deduped.values());
}

// Reklam metin alanlarını kategori keyword'leriyle karşılaştırır ve mevcut etiketleri koruyarak genişletir.
export function matchCategories(ad: SearchResultAd, categories: AdCategoryOption[]): string[] {
  const haystack = [
    ad.pageName,
    ad.creativeBody,
    ad.creativeTitle,
    ad.creativeDescription,
    ad.creativeCaption,
  ]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase("tr-TR");

  const matched = categories
    .filter((category) =>
      category.includeKeywords.some((keyword) =>
        haystack.includes(keyword.toLocaleLowerCase("tr-TR")),
      ),
    )
    .map((category) => category.name);

  return uniqueStrings([...ad.matchedCategories, ...matched]);
}

// Eşleşmiş kategorilerin exclude keyword'leri reklam metninde varsa sonucu elemek için true döndürür.
export function containsCategoryExclusion(ad: SearchResultAd, categories: AdCategoryOption[]): boolean {
  const matchedCategoryNames = new Set(ad.matchedCategories);
  const haystack = [
    ad.pageName,
    ad.creativeBody,
    ad.creativeTitle,
    ad.creativeDescription,
    ad.creativeCaption,
  ]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase("tr-TR");

  return categories
    .filter((category) => matchedCategoryNames.has(category.name))
    .some((category) =>
      category.excludeKeywords.some((keyword) =>
        haystack.includes(keyword.toLocaleLowerCase("tr-TR")),
      ),
    );
}
