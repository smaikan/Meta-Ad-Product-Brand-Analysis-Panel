"use client";

// arama filtrelerini, sonuçları, sayfalama imlecini ve kayıtlı arama akışını birlikte yönetiyorum.
import { useMemo, useState, useTransition } from "react";
import { RotateCw, Save } from "lucide-react";
import { saveCurrentSearchAction } from "@/actions/savedSearch";
import { searchAdsAction } from "@/actions/searchAds";
import { buildSearchJobs } from "@/lib/categoryMatcher";
import { AdFilters } from "@/components/ads/AdFilters";
import { AdGrid } from "@/components/ads/AdGrid";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { defaultSearchFilters } from "@/lib/constants";
import { readLocalMetaToken } from "@/lib/clientMetaToken";
import type { AdCategoryOption, SearchFilters, SearchResultAd } from "@/types/ads";

// Daha fazla yükle akışında aynı libraryAdId'ye sahip reklamların tekrar görünmesini engeller.
function dedupeAds(ads: SearchResultAd[]) {
  return Array.from(new Map(ads.map((ad) => [ad.libraryAdId, ad])).values());
}

// Reklam arama ekranında filtre panelini, sonuç gridini, sayfalama ve kayıtlı arama akışını birlikte yönetir.
export function SearchWorkspace({
  categories,
  initialFilters = defaultSearchFilters,
}: {
  categories: AdCategoryOption[];
  initialFilters?: SearchFilters;
}) {
  const [filters, setFilters] = useState<SearchFilters>(initialFilters);
  const [ads, setAds] = useState<SearchResultAd[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [savedSearchName, setSavedSearchName] = useState("");
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isSaving, startSaveTransition] = useTransition();
  const [searchAttempted, setSearchAttempted] = useState(false);
  const [searchInvalidMessage, setSearchInvalidMessage] = useState<string | null>(null);

  const summary = useMemo(() => {
    const selectedCategories = categories.filter((category) =>
      filters.selectedCategoryIds.includes(category.id),
    );

    return {
      categories: selectedCategories.map((category) => category.name),
      countries: filters.countries,
      platforms: filters.platforms,
    };
  }, [categories, filters]);

  // Filtreleri server action'a gönderir, gelen sonuçları ilk arama veya sayfalama durumuna göre state'e yazar.
  function runSearch(nextCursor?: string | null) {
    const hasSearchInput = buildSearchJobs(
      categories,
      filters.selectedCategoryIds,
      filters.countries,
      filters.includeKeyword,
    ).length > 0;

    setSearchAttempted(true);
    setSearchInvalidMessage(null);
    setMessage(null);

    if (!hasSearchInput) {
      setSearchInvalidMessage("En az bir kategori seçin veya include keyword girin.");
      setAds([]);
      setCursor(null);
      return;
    }

    startTransition(async () => {
      const accessToken = readLocalMetaToken() ?? "";
      const result = await searchAdsAction({
        filters: { ...filters, cursor: nextCursor ?? undefined },
        accessToken,
      });
      setMessage(result.message);
      setCursor(result.nextCursor);
      setAds((current) => (nextCursor ? dedupeAds([...current, ...result.ads]) : result.ads));
    });
  }

  // Mevcut filtre setini kullanıcının verdiği adla kayıtlı arama olarak saklar.
  function saveSearch() {
    setSaveMessage(null);
    startSaveTransition(async () => {
      const result = await saveCurrentSearchAction({
        name: savedSearchName,
        filters,
      });
      setSaveMessage(result.message);
      if (result.ok) {
        setSavedSearchName("");
      }
    });
  }

  return (
    <div className="grid gap-4 items-start lg:grid-cols-[320px_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-5 lg:self-start lg:min-w-[320px] lg:max-w-[320px]">
        <Card className="min-w-0  overflow-hidden lg:max-h-[calc(100vh-4rem)]">
          <CardContent className="flex max-h-[calc(100vh-4rem)] flex-col overflow-hidden p-0">
            <div className="shrink-0  border-b border-border ">
              <h2 className="text-lg font-bold text-text">Filtreler</h2>
            </div>
            <div className="pt-4 min-w-0 flex-1 overflow-y-auto">
              <AdFilters
                categories={categories}
                filters={filters}
                loading={isPending}
                onChange={(value) => {
                  setFilters(value);
                  setCursor(null);
                  if (searchInvalidMessage) {
                    setSearchInvalidMessage(null);
                  }
                }}
                onSubmit={() => runSearch(null)}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid min-w-0 gap-4">
        {(ads.length > 0 || message) && (
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">{ads.length} reklam</Badge>
            {summary.categories.slice(0, 4).map((category) => (
              <Badge key={category}>{category}</Badge>
            ))}
            {summary.countries.map((country) => (
              <Badge key={country}>{country}</Badge>
            ))}
            {summary.platforms.map((platform) => (
              <Badge key={platform}>{platform}</Badge>
            ))}
          </div>
        )}

        <Card className="p-4">
          <div className="grid gap-3 md:grid-cols-[1fr_auto]">
            <Input
              value={savedSearchName}
              onChange={(event) => setSavedSearchName(event.target.value)}
              placeholder="Bu filtre seti için kayıtlı arama adı"
              aria-label="Kayıtlı arama adı"
            />
            <Button
              type="button"
              variant="secondary"
              onClick={saveSearch}
              disabled={isSaving}
              leftIcon={<Save className="h-4 w-4" />}
            >
              Aramayı Kaydet
            </Button>
          </div>
          {saveMessage ? <div className="mt-2 text-sm text-text-muted">{saveMessage}</div> : null}
        </Card>

        {message && ads.length > 0 ? (
          <div className="rounded-lg border border-warning/30 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {message}
          </div>
        ) : null}

        <AdGrid
          ads={ads}
          message={message}
          searched={searchAttempted && !searchInvalidMessage}
          loading={isPending}
          invalidFiltersMessage={searchInvalidMessage}
        />

        {cursor ? (
          <div className="flex justify-center">
            <Button
              type="button"
              variant="secondary"
              disabled={isPending}
              onClick={() => runSearch(cursor)}
              leftIcon={<RotateCw className="h-4 w-4" />}
            >
              {isPending ? "Yükleniyor" : "Daha fazla yükle"}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
