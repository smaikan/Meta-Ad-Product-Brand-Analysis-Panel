// Meta API sabitlerini, ülke seçeneklerini ve varsayılan arama filtrelerini tek yerde topluyorum.
export const META_API_VERSION = "v25.0";
export const META_FIELDS = [
  "id",
  "page_id",
  "page_name",
  "ad_creative_bodies",
  "ad_creative_link_titles",
  "ad_creative_link_descriptions",
  "ad_creative_link_captions",
  "ad_snapshot_url",
  "ad_creation_time",
  "ad_delivery_start_time",
  "ad_delivery_stop_time",
  "publisher_platforms",
  "media_type",
  "languages",
].join(",");

export const countryOptions = [
  { code: "TR", label: "Türkiye" },
  { code: "US", label: "Amerika" },
  { code: "GB", label: "İngiltere" },
  { code: "DE", label: "Almanya" },
  { code: "FR", label: "Fransa" },
  { code: "IT", label: "İtalya" },
  { code: "ES", label: "İspanya" },
  { code: "NL", label: "Hollanda" },
  { code: "BE", label: "Belçika" },
  { code: "SE", label: "İsveç" },
  { code: "CA", label: "Kanada" },
  { code: "AU", label: "Avustralya" },
];

export const languageOptions = [
  { value: "tr", label: "Türkçe" },
  { value: "en", label: "İngilizce" },
  { value: "de", label: "Almanca" },
  { value: "fr", label: "Fransızca" },
  { value: "it", label: "İtalyanca" },
  { value: "es", label: "İspanyolca" },
  { value: "nl", label: "Flemenkçe" },
  { value: "ar", label: "Arapça" },
];

export const platformOptions = [
  { value: "FACEBOOK", label: "Facebook" },
  { value: "INSTAGRAM", label: "Instagram" },
  { value: "MESSENGER", label: "Messenger" },
  { value: "AUDIENCE_NETWORK", label: "Audience Network" },
  { value: "THREADS", label: "Threads" },
  { value: "WHATSAPP", label: "WhatsApp" },
];

export const mediaTypeOptions = [
  { value: "ALL", label: "Tüm medya" },
  { value: "IMAGE", label: "Görsel" },
  { value: "VIDEO", label: "Video" },
  { value: "MEME", label: "Meme" },
  { value: "NONE", label: "Medya yok" },
];

export const activeStatusOptions = [
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Pasif" },
  { value: "ALL", label: "Tümü" },
];

export const adTypeOptions = [
  { value: "ALL", label: "Tüm reklamlar" },
  { value: "POLITICAL_AND_ISSUE_ADS", label: "Özel: Sosyal/politik" },
  { value: "EMPLOYMENT_ADS", label: "Özel: İstihdam" },
  { value: "FINANCIAL_PRODUCTS_AND_SERVICES_ADS", label: "Özel: Finans/kredi reklamları" },
  { value: "HOUSING_ADS", label: "Özel: Konut" },
];

export const defaultSearchFilters = {
  selectedCategoryIds: [] as string[],
  countries: ["TR"],
  languages: [] as string[],
  platforms: ["FACEBOOK", "INSTAGRAM"],
  mediaType: "ALL",
  activeStatus: "ACTIVE",
  adType: "ALL",
  dateMin: "",
  dateMax: "",
  includeKeyword: "",
  excludeKeyword: "",
  excludeTitle: "",
  excludeBody: "",
  excludePageName: "",
  excludeDescription: "",
  exactPhrase: false,
  limit: 50,
};
