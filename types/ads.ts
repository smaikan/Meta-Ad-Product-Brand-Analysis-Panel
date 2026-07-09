// reklam arama, token durumu ve kayıt ekranlarının ortak tiplerini burada tutuyorum.
export type TokenSource = "local" | "missing";

export type TokenStatus = {
  source: TokenSource;
  label: string;
  hasLocalToken: boolean;
  maskedToken: string | null;
  lastTestResult: string | null;
  lastSuccessAt: string | null;
};

export type AdCategoryOption = {
  id: string;
  name: string;
  parentCategory: string | null;
  includeKeywords: string[];
  excludeKeywords: string[];
};

export type SearchFilters = {
  selectedCategoryIds: string[];
  countries: string[];
  languages: string[];
  platforms: string[];
  mediaType: string;
  activeStatus: string;
  adType: string;
  dateMin: string;
  dateMax: string;
  includeKeyword: string;
  excludeKeyword: string;
  excludeTitle: string;
  excludeBody: string;
  excludePageName: string;
  excludeDescription: string;
  exactPhrase: boolean;
  limit: number;
  cursor?: string;
};

export type MetaAd = {
  id?: string;
  page_id?: string;
  page_name?: string;
  ad_creative_bodies?: string[];
  ad_creative_link_titles?: string[];
  ad_creative_link_descriptions?: string[];
  ad_creative_link_captions?: string[];
  ad_snapshot_url?: string;
  ad_creation_time?: string;
  ad_delivery_start_time?: string;
  ad_delivery_stop_time?: string;
  publisher_platforms?: string[];
  media_type?: string | string[];
  languages?: string[];
  [key: string]: unknown;
};

export type SearchResultAd = {
  libraryAdId: string;
  pageId: string | null;
  pageName: string | null;
  creativeBody: string | null;
  creativeTitle: string | null;
  creativeDescription: string | null;
  creativeCaption: string | null;
  snapshotUrl: string | null;
  publisherPlatforms: string[];
  mediaType: string | null;
  matchedCategories: string[];
  country: string | null;
  searchKeyword: string | null;
  deliveryStartTime: string | null;
  deliveryStopTime: string | null;
  activeDurationDays: number | null;
  activityLabel: string;
  isActive: boolean;
  languages: string[];
  raw: MetaAd;
  savedAdId?: string | null;
  thumbnailPath?: string | null;
  previewCapturedAt?: string | null;
  previewStatus?: string | null;
  previewError?: string | null;
  previewHtml?: string | null;
  previewText?: string | null;
  previewMediaJson?: string | null;
  previewImageUrl?: string | null;
  previewVideoUrl?: string | null;
  previewPosterUrl?: string | null;
  rating?: number | null;
  note?: string | null;
};

export type SearchAdsResult = {
  ok: boolean;
  ads: SearchResultAd[];
  nextCursor: string | null;
  message: string | null;
};

export type SaveAdInput = {
  ad: SearchResultAd;
  rating?: number | null;
  note?: string;
  tags?: string[];
};

export type SavedAdDto = {
  id: string;
  libraryAdId: string;
  pageId: string | null;
  pageName: string | null;
  creativeBody: string | null;
  creativeTitle: string | null;
  creativeDescription: string | null;
  creativeCaption: string | null;
  snapshotUrl: string | null;
  publisherPlatforms: string[];
  mediaType: string | null;
  matchedCategories: string[];
  country: string | null;
  searchKeyword: string | null;
  deliveryStartTime: string | null;
  deliveryStopTime: string | null;
  activeDurationDays: number | null;
  activityLabel: string;
  isActive: boolean;
  rating: number | null;
  note: string | null;
  tags: string[];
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
  savedAt: string;
  updatedAt: string;
};
