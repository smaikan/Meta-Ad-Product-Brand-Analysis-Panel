// kayıtlı arama filtrelerini formun anlayacağı temiz değerlere dönüştürüyorum.
import type { SavedSearch } from "@prisma/client";
import { defaultSearchFilters } from "@/lib/constants";
import { parseJsonArray, splitCommaList } from "@/lib/json";
import type { SearchFilters } from "@/types/ads";

// DB'de JSON string olarak duran kayıtlı aramayı arama formunun beklediği SearchFilters şekline çevirir.
export function savedSearchToFilters(search: SavedSearch | null): SearchFilters {
  if (!search) {
    return defaultSearchFilters;
  }

  const includeWords = parseJsonArray<string>(search.includeWordsJson);
  const excludeWords = parseJsonArray<string>(search.excludeWordsJson);

  return {
    ...defaultSearchFilters,
    selectedCategoryIds: parseJsonArray(search.selectedCategoriesJson),
    countries: parseJsonArray(search.countriesJson),
    languages: parseJsonArray(search.languagesJson),
    platforms: parseJsonArray(search.platformsJson),
    includeKeyword: includeWords.join(", "),
    excludeKeyword: excludeWords.join(", "),
    adType: search.adType,
    mediaType: search.mediaType,
    activeStatus: search.activeStatus,
    dateMin: search.dateMin?.toISOString().slice(0, 10) ?? "",
    dateMax: search.dateMax?.toISOString().slice(0, 10) ?? "",
  };
}

// Aktif arama filtresini SavedSearch modelinin JSON kolonlarına yazılabilecek veri nesnesine dönüştürür.
export function searchFiltersToSavedSearchData(filters: SearchFilters) {
  return {
    selectedCategoriesJson: JSON.stringify(filters.selectedCategoryIds),
    countriesJson: JSON.stringify(filters.countries),
    languagesJson: JSON.stringify(filters.languages),
    platformsJson: JSON.stringify(filters.platforms),
    includeWordsJson: JSON.stringify(splitCommaList(filters.includeKeyword)),
    excludeWordsJson: JSON.stringify(splitCommaList(filters.excludeKeyword)),
    adType: filters.adType,
    mediaType: filters.mediaType,
    activeStatus: filters.activeStatus,
    dateMin: filters.dateMin ? new Date(filters.dateMin) : null,
    dateMax: filters.dateMax ? new Date(filters.dateMax) : null,
  };
}
