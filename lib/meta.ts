// Meta Ad Library API çağrılarını ve gelen reklamları uygulamanın arama modeline dönüştürmeyi üstleniyorum.
import { META_API_VERSION, META_FIELDS } from "@/lib/constants";
import { calculateActiveDurationDays, getActivityLabel, isAdActive } from "@/lib/activeDuration";
import { sanitizeMetaPayload, sanitizeUrl } from "@/lib/security";
import type { MetaAd, SearchFilters, SearchResultAd } from "@/types/ads";

type MetaPaging = {
  cursors?: {
    before?: string;
    after?: string;
  };
  next?: string;
};

type MetaResponse = {
  data?: MetaAd[];
  paging?: MetaPaging;
  error?: {
    message?: string;
    code?: number;
    error_subcode?: number;
    type?: string;
  };
};

const platformValueMap: Record<string, string> = {
  facebook: "FACEBOOK",
  instagram: "INSTAGRAM",
  messenger: "MESSENGER",
  audience_network: "AUDIENCE_NETWORK",
  threads: "THREADS",
  whatsapp: "WHATSAPP",
  oculus: "OCULUS",
};

export class MetaApiError extends Error {
  // Meta API hata mesajını standart Error sınıfına bağlar ve yakalama sırasında ayırt edilebilir isim verir.
  constructor(message: string) {
    super(message);
    this.name = "MetaApiError";
  }
}

// Meta'nın bazen dizi bazen string döndürdüğü kreatif alanlarında ilk dolu metni seçer.
function firstText(value: unknown): string | null {
  if (Array.isArray(value)) {
    return value.find((item): item is string => typeof item === "string" && item.trim().length > 0) ?? null;
  }

  return typeof value === "string" && value.trim() ? value : null;
}

// Meta'nin endpointten dondurdugu media_type alanini tek uppercase degere indirger.
function firstMediaType(value: unknown): string | null {
  function normalize(mediaType: string) {
    const normalized = mediaType.trim().toUpperCase();
    return normalized && normalized !== "ALL" ? normalized : null;
  }

  if (Array.isArray(value)) {
    const mediaType = value.find((item): item is string => typeof item === "string" && item.trim().length > 0);
    return mediaType ? normalize(mediaType) : null;
  }

  return typeof value === "string" && value.trim() ? normalize(value) : null;
}

// Meta'nın publisher_platforms parametresinde beklediği enum değerlerini uppercase formata normalleştirir.
function normalizePublisherPlatforms(platforms: string[]): string[] {
  return platforms
    .map((platform) => platformValueMap[platform.toLocaleLowerCase("tr-TR")] ?? platform.toUpperCase())
    .filter(Boolean);
}

// Meta API hata detaylarını token sızdırmadan kullanıcıya teşhis edilebilir kısa parçalara böler.
function formatMetaErrorDetails(
  response: MetaResponse,
  options: {
    status?: number;
    token?: string | null;
    requestSummary?: string;
    adType?: string;
  },
): string {
  const details = [
    options.status ? `HTTP ${options.status}` : null,
    response.error?.code ? `Kod ${response.error.code}` : null,
    response.error?.error_subcode ? `Alt kod ${response.error.error_subcode}` : null,
    response.error?.type ? `Tip ${response.error.type}` : null,
  ].filter(Boolean);
  const rawMessage = response.error?.message
    ? sanitizeUrl(response.error.message, options.token).slice(0, 700)
    : null;
  const specialAdTypeHint =
    options.adType && options.adType !== "ALL"
      ? "Seçili reklam tipi Meta özel reklam kategorisi filtresidir; ürün kategorisi değildir. Satılabilir ürün araştırması için genelde 'Tüm reklamlar' daha doğru çalışır."
      : null;
  const countryScopeHint =
    options.adType && options.adType !== "ALL"
      ? "Bu özel reklam tipi bazı ülke/kapsam kombinasyonlarında desteklenmeyebilir."
      : null;

  return [
    details.length > 0 ? `Detay: ${details.join(" · ")}.` : null,
    rawMessage ? `Meta mesajı: ${rawMessage}` : null,
    options.requestSummary ? `Gönderilen filtre özeti: ${options.requestSummary}` : null,
    specialAdTypeHint,
    countryScopeHint,
  ]
    .filter(Boolean)
    .join(" ");
}

// Meta API hata payload'unu kullanıcıya gösterilecek Türkçe aksiyon mesajına ve teşhis detayına dönüştürür.
function normalizeApiError(
  response: MetaResponse,
  options: {
    status?: number;
    token?: string | null;
    requestSummary?: string;
    adType?: string;
  } = {},
): string {
  const message = response.error?.message ?? "";
  const lower = message.toLocaleLowerCase("tr-TR");
  const details = formatMetaErrorDetails(response, options);

  if (
    options.status === 401 ||
    lower.includes("invalid") ||
    lower.includes("oauth") ||
    lower.includes("expired") ||
    lower.includes("access token")
  ) {
    return `Meta token geçersiz veya süresi dolmuş görünüyor. ${details}`.trim();
  }

  if (lower.includes("permission") || lower.includes("permissions")) {
    return `Meta API izni eksik. Token yetkilerini ve uygulama erişimini kontrol et. ${details}`.trim();
  }

  if (lower.includes("rate") || options.status === 429) {
    return `Meta API hız limitine takıldı. Biraz bekleyip tekrar dene. ${details}`.trim();
  }

  if (options.status && options.status >= 400) {
    return `Meta API parametreleri veya kapsamı nedeniyle yanıt alınamadı. ${details}`.trim();
  }

  return `Meta API beklenmeyen bir yanıt döndürdü. ${details}`.trim();
}

// Tek bir Meta reklamını SearchResultAd modeline çevirir ve token içerebilecek alanları sanitize eder.
export function mapMetaAdToSearchResult(
  ad: MetaAd,
  context: {
    country: string;
    searchKeyword: string;
    categoryName: string | null;
    requestedMediaType?: string | null;
    token: string | null;
  },
): SearchResultAd | null {
  if (!ad.id) {
    return null;
  }

  const deliveryStartTime = ad.ad_delivery_start_time ?? null;
  const deliveryStopTime = ad.ad_delivery_stop_time ?? null;
  const activeDurationDays = calculateActiveDurationDays(deliveryStartTime, deliveryStopTime);
  const sanitizedRaw = sanitizeMetaPayload(ad, context.token);

  return {
    libraryAdId: ad.id,
    pageId: ad.page_id ?? null,
    pageName: ad.page_name ?? null,
    creativeBody: firstText(ad.ad_creative_bodies),
    creativeTitle: firstText(ad.ad_creative_link_titles),
    creativeDescription: firstText(ad.ad_creative_link_descriptions),
    creativeCaption: firstText(ad.ad_creative_link_captions),
    snapshotUrl: ad.ad_snapshot_url ? sanitizeUrl(ad.ad_snapshot_url, context.token) : null,
    publisherPlatforms: Array.isArray(ad.publisher_platforms) ? ad.publisher_platforms : [],
    mediaType: firstMediaType(ad.media_type) ?? firstMediaType(context.requestedMediaType),
    matchedCategories: context.categoryName ? [context.categoryName] : [],
    country: context.country,
    searchKeyword: context.searchKeyword,
    deliveryStartTime,
    deliveryStopTime,
    activeDurationDays,
    activityLabel: getActivityLabel(activeDurationDays),
    isActive: isAdActive(deliveryStopTime),
    languages: Array.isArray(ad.languages) ? ad.languages : [],
    raw: sanitizedRaw,
  };
}

// Ads Archive endpoint'ine query string ile istek atar, sayfalama imlecini ve reklam listesini döndürür.
export async function fetchAdsArchive(input: {
  token: string;
  keyword: string;
  country: string;
  filters: SearchFilters;
  after?: string;
}): Promise<{ ads: MetaAd[]; after: string | null }> {
  const params = new URLSearchParams();
  params.set("access_token", input.token);
  params.set("search_terms", input.keyword);
  params.set("ad_reached_countries", JSON.stringify([input.country]));
  params.set("ad_type", input.filters.adType || "ALL");
  params.set("ad_active_status", input.filters.activeStatus || "ACTIVE");
  params.set("fields", META_FIELDS);
  params.set("limit", String(Math.min(Math.max(input.filters.limit || 50, 1), 50)));
  params.set("search_type", input.filters.exactPhrase ? "KEYWORD_EXACT_PHRASE" : "KEYWORD_UNORDERED");

  if (input.filters.mediaType && input.filters.mediaType !== "ALL") {
    params.set("media_type", input.filters.mediaType);
  }

  if (input.filters.platforms.length > 0) {
    params.set("publisher_platforms", JSON.stringify(normalizePublisherPlatforms(input.filters.platforms)));
  }

  if (input.filters.languages.length > 0) {
    params.set("languages", JSON.stringify(input.filters.languages));
  }

  if (input.filters.dateMin) {
    params.set("ad_delivery_date_min", input.filters.dateMin);
  }

  if (input.filters.dateMax) {
    params.set("ad_delivery_date_max", input.filters.dateMax);
  }

  if (input.after) {
    params.set("after", input.after);
  }

  const response = await fetch(
    `https://graph.facebook.com/${META_API_VERSION}/ads_archive?${params.toString()}`,
    { cache: "no-store" },
  );
  const payload = (await response.json().catch(() => ({}))) as MetaResponse;

  if (!response.ok || payload.error) {
    throw new MetaApiError(
      normalizeApiError(payload, {
        status: response.status,
        token: input.token,
        adType: input.filters.adType,
        requestSummary: [
          `keyword="${input.keyword}"`,
          `ülke=${input.country}`,
          `reklamTipi=${input.filters.adType || "ALL"}`,
          input.filters.languages.length > 0 ? `diller=${input.filters.languages.join(",")}` : null,
          input.filters.platforms.length > 0
            ? `platformlar=${normalizePublisherPlatforms(input.filters.platforms).join(",")}`
            : null,
          input.filters.mediaType && input.filters.mediaType !== "ALL" ? `medya=${input.filters.mediaType}` : null,
        ]
          .filter(Boolean)
          .join(" · "),
      }),
    );
  }

  return {
    ads: payload.data ?? [],
    after: payload.paging?.cursors?.after ?? null,
  };
}

// Kullanıcının token'ını küçük bir ads_archive sorgusuyla doğrular ve anlaşılır sonuç mesajı döndürür.
// Ads Archive endpoint'inde Page ID listesiyle marka/satici reklamlarini getirir.
export async function fetchAdsArchiveByPageIds(input: {
  token: string;
  pageIds: string[];
  country: string;
  filters: SearchFilters;
  after?: string;
}): Promise<{ ads: MetaAd[]; after: string | null }> {
  const pageIds = input.pageIds.map((pageId) => pageId.trim()).filter(Boolean).slice(0, 10);
  if (pageIds.length === 0) {
    return { ads: [], after: null };
  }

  const params = new URLSearchParams();
  params.set("access_token", input.token);
  params.set("search_page_ids", JSON.stringify(pageIds));
  params.set("ad_reached_countries", JSON.stringify([input.country]));
  params.set("ad_type", input.filters.adType || "ALL");
  params.set("ad_active_status", input.filters.activeStatus || "ACTIVE");
  params.set("fields", META_FIELDS);
  params.set("limit", String(Math.min(Math.max(input.filters.limit || 50, 1), 50)));

  if (input.filters.mediaType && input.filters.mediaType !== "ALL") {
    params.set("media_type", input.filters.mediaType);
  }

  if (input.filters.platforms.length > 0) {
    params.set("publisher_platforms", JSON.stringify(normalizePublisherPlatforms(input.filters.platforms)));
  }

  if (input.filters.languages.length > 0) {
    params.set("languages", JSON.stringify(input.filters.languages));
  }

  if (input.filters.dateMin) {
    params.set("ad_delivery_date_min", input.filters.dateMin);
  }

  if (input.filters.dateMax) {
    params.set("ad_delivery_date_max", input.filters.dateMax);
  }

  if (input.after) {
    params.set("after", input.after);
  }

  const response = await fetch(
    `https://graph.facebook.com/${META_API_VERSION}/ads_archive?${params.toString()}`,
    { cache: "no-store" },
  );
  const payload = (await response.json().catch(() => ({}))) as MetaResponse;

  if (!response.ok || payload.error) {
    throw new MetaApiError(
      normalizeApiError(payload, {
        status: response.status,
        token: input.token,
        adType: input.filters.adType,
        requestSummary: [
          `pageIds=${pageIds.join(",")}`,
          `ülke=${input.country}`,
          `reklamTipi=${input.filters.adType || "ALL"}`,
        ]
          .filter(Boolean)
          .join(" · "),
      }),
    );
  }

  return {
    ads: payload.data ?? [],
    after: payload.paging?.cursors?.after ?? null,
  };
}

export async function testMetaConnection(token: string): Promise<{ ok: boolean; message: string }> {
  try {
    const params = new URLSearchParams({
      access_token: token,
      search_terms: "shoe",
      ad_reached_countries: JSON.stringify(["US"]),
      ad_type: "ALL",
      ad_active_status: "ALL",
      fields: "id,page_name",
      limit: "1",
    });

    const response = await fetch(
      `https://graph.facebook.com/${META_API_VERSION}/ads_archive?${params.toString()}`,
      { cache: "no-store" },
    );
    const payload = (await response.json().catch(() => ({}))) as MetaResponse;

    if (!response.ok || payload.error) {
      return {
        ok: false,
        message: normalizeApiError(payload, {
          status: response.status,
          token,
          adType: "ALL",
          requestSummary: 'keyword="shoe" · ülke=US · reklamTipi=ALL',
        }),
      };
    }

    return { ok: true, message: "Meta bağlantısı başarılı." };
  } catch {
    return { ok: false, message: "Meta API bağlantısı kurulamadı. Ağ bağlantısını kontrol et." };
  }
}
