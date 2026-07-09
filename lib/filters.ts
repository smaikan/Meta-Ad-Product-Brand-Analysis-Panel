// Meta'dan gelen sonuçları panelin ek filtre kurallarına göre süzer.
import { splitCommaList } from "@/lib/json";
import type { SearchFilters, SearchResultAd } from "@/types/ads";

const nonProductContentTerms = [
  "tv show",
  "television show",
  "series premiere",
  "new episode",
  "full episode",
  "episode",
  "season",
  "trailer",
  "movie",
  "cinema",
  "streaming",
  "netflix",
  "disney+",
  "hbo",
  "prime video",
  "watch now",
  "podcast",
  "music video",
  "album",
  "short drama",
  "short series",
  "drama series",
  "dizi",
  "kısa dizi",
  "mini dizi",
  "bölüm",
  "sezon",
  "fragman",
  "sinema",
  "yayında",
  "canlı yayın",
  "oyuncu kadrosu",
  "programı",
];

const commerceIntentTerms = [
  "shop",
  "buy",
  "sale",
  "discount",
  "order",
  "free shipping",
  "add to cart",
  "new collection",
  "store",
  "product",
  "satın",
  "sipariş",
  "indirim",
  "kargo",
  "koleksiyon",
  "mağaza",
  "ürün",
  "fiyat",
  "stok",
];

// Turkce karakter farklarini ve buyuk/kucuk harfi esitleyerek keyword karsilastirmasini kararli yapar.
function normalizeForMatch(value: string): string {
  return value
    .toLocaleLowerCase("tr-TR")
    .replaceAll("ı", "i")
    .replaceAll("ğ", "g")
    .replaceAll("ü", "u")
    .replaceAll("ş", "s")
    .replaceAll("ö", "o")
    .replaceAll("ç", "c")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

// Reklamin gercek gorunen metin alanlarini toplar; arama keyword'unu bilerek dahil etmez.
function searchableText(ad: SearchResultAd): string {
  return [
    ad.pageName,
    ad.creativeBody,
    ad.creativeTitle,
    ad.creativeDescription,
    ad.creativeCaption,
  ]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase("tr-TR");
}

// Tek bir metin alaninda terim geciyor mu diye Turkce karakterleri normalize ederek kontrol eder.
function includesTerm(value: string | null, term: string): boolean {
  const normalizedTerm = normalizeForMatch(term.trim());
  if (!normalizedTerm) {
    return false;
  }

  return normalizeForMatch(value ?? "").includes(normalizedTerm);
}

// Meta'nin genis eslestirdigi sonuclari, gorunen reklam metninde aranan keyword yoksa eler.
function passesSearchKeywordRelevance(ad: SearchResultAd, filters: SearchFilters): boolean {
  const keyword = ad.searchKeyword?.trim();
  if (!keyword) {
    return true;
  }

  const text = searchableText(ad);
  if (filters.exactPhrase) {
    return includesTerm(text, keyword);
  }

  const words = normalizeForMatch(keyword)
    .split(/\s+/)
    .map((word) => word.trim())
    .filter((word) => word.length > 1);

  if (words.length === 0) {
    return true;
  }

  const normalizedText = normalizeForMatch(text);
  return words.every((word) => normalizedText.includes(word));
}

// Exclude keyword etiketlerinden herhangi biri gorunen reklam metninde varsa reklami eler.
function passesExcludeKeywords(ad: SearchResultAd, filters: SearchFilters): boolean {
  const excludeKeywords = splitCommaList(filters.excludeKeyword);
  if (excludeKeywords.length === 0) {
    return true;
  }

  const text = searchableText(ad);
  return !excludeKeywords.some((keyword) => includesTerm(text, keyword));
}

// Secili dil filtresi varsa Meta'nin dondurdugu dil kodlariyla kesisim olup olmadigini kontrol eder.
function passesLanguageFilter(ad: SearchResultAd, filters: SearchFilters): boolean {
  if (filters.languages.length === 0 || ad.languages.length === 0) {
    return true;
  }

  const selected = new Set(filters.languages.map((language) => language.toLocaleLowerCase("tr-TR")));
  return ad.languages.some((language) => selected.has(language.toLocaleLowerCase("tr-TR")));
}

// Urun arastirmasi disindaki dizi, film, fragman ve yayin iceriklerini satilabilir urun sinyali yoksa eler.
function passesProductResearchFocus(ad: SearchResultAd): boolean {
  const text = normalizeForMatch(searchableText(ad));
  const looksLikeNonProductContent = nonProductContentTerms.some((term) =>
    text.includes(normalizeForMatch(term)),
  );

  if (!looksLikeNonProductContent) {
    return true;
  }

  return commerceIntentTerms.some((term) => text.includes(normalizeForMatch(term)));
}

// Meta API'nin dogrudan desteklemedigi relevance ve exclude kontrollerini tek reklam uzerinde uygular.
export function passesClientSideFilters(ad: SearchResultAd, filters: SearchFilters): boolean {
  return (
    passesLanguageFilter(ad, filters) &&
    passesSearchKeywordRelevance(ad, filters) &&
    passesExcludeKeywords(ad, filters) &&
    passesProductResearchFocus(ad)
  );
}
