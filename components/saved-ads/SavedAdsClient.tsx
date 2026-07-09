"use client";

// kaydedilen reklamların puan, not ve etiket güncelleme deneyimini yönetiyorum.
import { useMemo, useState, useTransition, type KeyboardEvent } from "react";
import { CalendarDays, Camera, Download, Eye, Save, Trash2 } from "lucide-react";
import { captureSnapshotContentForSavedAd } from "@/actions/captureSnapshotContent";
import { deleteSavedAdAction, updateSavedAdAction } from "@/actions/saveAd";
import { AdPreviewModal } from "@/components/ads/AdPreviewModal";
import { AdPreviewThumbnail } from "@/components/ads/AdPreviewThumbnail";
import { BrandWatchButton } from "@/components/ads/BrandWatchButton";
import { RatingInput } from "@/components/ads/RatingInput";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { readLocalMetaToken } from "@/lib/clientMetaToken";
import { uniqueStrings } from "@/lib/json";
import {
  formatDeliveryEndDate,
  formatShortDate,
  visiblePublisherPlatforms,
} from "@/lib/adDisplay";
import { calculateSystemScore, scoreLabel, scoreTone } from "@/lib/scoring";
import type { SavedAdDto, SearchResultAd } from "@/types/ads";

type Filters = {
  ratingMin: string;
  category: string;
  platform: string;
  tag: string;
  dateMin: string;
  dateMax: string;
};

// Kaydedilen reklam DTO'sunu önizleme modalının beklediği SearchResultAd modeline uyarlar.
function toSearchResult(ad: SavedAdDto): SearchResultAd {
  return {
    savedAdId: ad.id,
    libraryAdId: ad.libraryAdId,
    pageId: ad.pageId,
    pageName: ad.pageName,
    creativeBody: ad.creativeBody,
    creativeTitle: ad.creativeTitle,
    creativeDescription: ad.creativeDescription,
    creativeCaption: ad.creativeCaption,
    snapshotUrl: ad.snapshotUrl,
    publisherPlatforms: ad.publisherPlatforms,
    mediaType: ad.mediaType,
    matchedCategories: ad.matchedCategories,
    country: ad.country,
    searchKeyword: ad.searchKeyword,
    deliveryStartTime: ad.deliveryStartTime,
    deliveryStopTime: ad.deliveryStopTime,
    activeDurationDays: ad.activeDurationDays,
    activityLabel: ad.activityLabel,
    isActive: ad.isActive,
    languages: [],
    thumbnailPath: ad.thumbnailPath,
    previewCapturedAt: ad.previewCapturedAt,
    previewStatus: ad.previewStatus,
    previewError: ad.previewError,
    previewHtml: ad.previewHtml,
    previewText: ad.previewText,
    previewMediaJson: ad.previewMediaJson,
    previewImageUrl: ad.previewImageUrl,
    previewVideoUrl: ad.previewVideoUrl,
    previewPosterUrl: ad.previewPosterUrl,
    rating: ad.rating,
    note: ad.note,
    raw: { id: ad.libraryAdId },
  };
}

// Kaydedilen reklam tarihlerini Türkçe kısa tarih biçiminde gösterir ve eksik veriye güvenli metin döndürür.
function formatDate(value: string | null) {
  if (!value) {
    return "Veri yok";
  }

  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

// Yakalanan medya alanlarına göre kayıtlı reklam kartında gösterilecek medya tipini üretir.
// Tek bir kaydedilen reklamın özet kartını ve modal içi düzenleme aksiyonlarını yönetir.
function SavedAdEditor({
  ad,
  onUpdated,
  onDeleted,
}: {
  ad: SavedAdDto;
  onUpdated: (ad: SavedAdDto) => void;
  onDeleted: (id: string) => void;
}) {
  const [rating, setRating] = useState(ad.rating ? String(ad.rating) : "");
  const [note, setNote] = useState(ad.note ?? "");
  const [tagsText, setTagsText] = useState(ad.tags.join(", "));
  const [previewOpen, setPreviewOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isCapturing, startCaptureTransition] = useTransition();
  const capturePending = isCapturing || ad.previewStatus === "pending";
  const searchResultAd = toSearchResult(ad);
  const visiblePlatforms = visiblePublisherPlatforms(ad.publisherPlatforms);
  const score = calculateSystemScore({
    rating: ad.rating,
    activeDurationDays: ad.activeDurationDays,
    platformCount: visiblePlatforms.length,
    categoryCount: ad.matchedCategories.length,
    hasBody: Boolean(ad.creativeBody),
    hasTitle: Boolean(ad.creativeTitle),
  });

  // Editördeki puan, not ve etiket değişikliklerini server action ile kalıcı kayda yazar.
  function update() {
    setMessage(null);
    startTransition(async () => {
      const result = await updateSavedAdAction({
        id: ad.id,
        rating: rating ? Number(rating) : null,
        note,
        tagsText,
      });
      setMessage(result.message);
      onUpdated({
        ...ad,
        rating: rating ? Number(rating) : null,
        note: note || null,
        tags: uniqueStrings(tagsText.split(",")),
      });
    });
  }

  // Editördeki reklam kaydını siler ve üst liste state'inden kaldırılması için callback çağırır.
  function remove() {
    startTransition(async () => {
      const result = await deleteSavedAdAction(ad.id);
      setMessage(result.message);
      onDeleted(ad.id);
    });
  }

  // Meta snapshot sayfasını server tarafında Playwright ile yakalar ve sonucu kayıtlı reklama işler.
  function captureContent() {
    setMessage(null);

    if (!ad.snapshotUrl) {
      setMessage("Önizleme bağlantısı yok.");
      return;
    }

    startCaptureTransition(async () => {
      const result = await captureSnapshotContentForSavedAd(ad.id, readLocalMetaToken());
      setMessage(result.message);

      if (result.ok) {
        window.location.reload();
      }
    });
  }

  // Kart klavye odağındayken Enter veya Space ile detay modalını açar.
  function openWithKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setPreviewOpen(true);
    }
  }

  const modalActions = (
    <div className="grid gap-2">
      <Button
        type="button"
        variant="secondary"
        onClick={captureContent}
        disabled={capturePending || !ad.snapshotUrl}
        leftIcon={<Camera className="h-4 w-4" />}
        className="w-full"
      >
        {capturePending ? "Yakalanıyor..." : "İçeriği Yakala"}
      </Button>
      <BrandWatchButton ad={searchResultAd} compact />
    </div>
  );

  const modalEditor = (
    <div className="grid gap-3">
      <div className="grid grid-cols-[88px_1fr] gap-2">
        <RatingInput value={rating} onChange={setRating} />
        <Input value={tagsText} onChange={(event) => setTagsText(event.target.value)} aria-label="Etiketler" />
      </div>
      <Textarea value={note} onChange={(event) => setNote(event.target.value)} aria-label="Not" className="min-h-24" />
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" onClick={update} disabled={isPending} leftIcon={<Save className="h-4 w-4" />}>
          Güncelle
        </Button>
        <Button type="button" variant="danger" onClick={remove} disabled={isPending} leftIcon={<Trash2 className="h-4 w-4" />}>
          Sil
        </Button>
      </div>
      {message ? <div className="text-xs text-success">{message}</div> : null}
    </div>
  );

  return (
    <>
      <Card
        role="button"
        tabIndex={0}
        onClick={() => setPreviewOpen(true)}
        onKeyDown={openWithKeyboard}
        className="group flex h-[400px] min-w-0 cursor-pointer flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary/30"
      >
        <div className="relative h-[292px] shrink-0">
          <AdPreviewThumbnail
            pageName={ad.pageName}
            previewStatus={ad.previewStatus}
            previewImageUrl={ad.previewImageUrl}
            previewVideoUrl={ad.previewVideoUrl}
            previewPosterUrl={ad.previewPosterUrl}
            thumbnailPath={ad.thumbnailPath}
            fallbackSnapshotUrl={ad.snapshotUrl}
            interactive={false}
            className="h-full border-b-0"
          />
          <div className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-primary shadow-sm opacity-90 transition group-hover:scale-105">
            <Eye className="h-4 w-4" />
          </div>
        </div>

        <div className="grid min-h-0 flex-1 gap-2 border-t border-border p-3">
          <div className="flex max-h-20 flex-wrap gap-1 overflow-hidden">
            <Badge tone={ad.isActive ? "green" : "gray"}>{ad.isActive ? "Aktif" : "Pasif"}</Badge>
            {ad.country ? <Badge tone="blue">{ad.country}</Badge> : null}
            {ad.rating ? <Badge tone="green">{ad.rating}/10</Badge> : null}
            <Badge tone="gray">Baş: {formatShortDate(ad.deliveryStartTime)}</Badge>
            <Badge tone={ad.isActive ? "green" : "gray"}>
              Bitiş: {formatDeliveryEndDate(ad.deliveryStopTime, ad.isActive)}
            </Badge>
            {visiblePlatforms.slice(0, 3).map((platform) => (
              <Badge key={platform} tone="gray">
                {platform}
              </Badge>
            ))}
            {visiblePlatforms.length > 3 ? <Badge tone="gray">+{visiblePlatforms.length - 3}</Badge> : null}
            <Badge tone={scoreTone(score)}>Skor {score}</Badge>
            <Badge tone={scoreTone(score)}>{scoreLabel(score)}</Badge>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-text-muted">
            <div className="flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" />
              <span>Baş: {formatDate(ad.deliveryStartTime)}</span>
            </div>
            <div>Bitiş: {formatDate(ad.deliveryStopTime)}</div>
            <div>Süre: {ad.activeDurationDays ?? "Veri yok"} gün</div>
            <div>{ad.activityLabel}</div>
          </div>
        </div>
      </Card>

      <AdPreviewModal
        ad={searchResultAd}
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Reklam Detayı"
        actions={modalActions}
        editor={modalEditor}
        tags={ad.tags}
      />
    </>
  );
}

// Kaydedilen reklamları filtreler, export aksiyonunu sunar ve her kayıt için editör kartlarını render eder.
export function SavedAdsClient({ initialAds }: { initialAds: SavedAdDto[] }) {
  const [ads, setAds] = useState(initialAds);
  const [filters, setFilters] = useState<Filters>({
    ratingMin: "",
    category: "",
    platform: "",
    tag: "",
    dateMin: "",
    dateMax: "",
  });

  const options = useMemo(
    () => ({
      categories: uniqueStrings(ads.flatMap((ad) => ad.matchedCategories)),
      platforms: uniqueStrings(ads.flatMap((ad) => visiblePublisherPlatforms(ad.publisherPlatforms))),
      tags: uniqueStrings(ads.flatMap((ad) => ad.tags)),
    }),
    [ads],
  );

  const filteredAds = useMemo(() => {
    return ads.filter((ad) => {
      if (filters.ratingMin && (ad.rating ?? 0) < Number(filters.ratingMin)) {
        return false;
      }
      if (filters.category && !ad.matchedCategories.includes(filters.category)) {
        return false;
      }
      if (filters.platform && !visiblePublisherPlatforms(ad.publisherPlatforms).includes(filters.platform)) {
        return false;
      }
      if (filters.tag && !ad.tags.includes(filters.tag)) {
        return false;
      }
      if (filters.dateMin && new Date(ad.savedAt) < new Date(filters.dateMin)) {
        return false;
      }
      if (filters.dateMax && new Date(ad.savedAt) > new Date(filters.dateMax)) {
        return false;
      }
      return true;
    });
  }, [ads, filters]);

  return (
    <div className="grid gap-5">
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-6">
          <Select value={filters.ratingMin} onChange={(event) => setFilters({ ...filters, ratingMin: event.target.value })}>
            <option value="">Puan</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((rating) => (
              <option key={rating} value={rating}>
                {rating}+ puan
              </option>
            ))}
          </Select>
          <Select value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })}>
            <option value="">Kategori</option>
            {options.categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </Select>
          <Select value={filters.platform} onChange={(event) => setFilters({ ...filters, platform: event.target.value })}>
            <option value="">Platform</option>
            {options.platforms.map((platform) => (
              <option key={platform} value={platform}>
                {platform}
              </option>
            ))}
          </Select>
          <Select value={filters.tag} onChange={(event) => setFilters({ ...filters, tag: event.target.value })}>
            <option value="">Etiket</option>
            {options.tags.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </Select>
          <Input type="date" value={filters.dateMin} onChange={(event) => setFilters({ ...filters, dateMin: event.target.value })} />
          <Input type="date" value={filters.dateMax} onChange={(event) => setFilters({ ...filters, dateMax: event.target.value })} />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <Badge tone="blue">{filteredAds.length} kayıt</Badge>
          <ButtonLink href="/export" variant="secondary" leftIcon={<Download className="h-4 w-4" />}>
            {"Excel'e Aktar"}
          </ButtonLink>
        </div>
      </Card>

      {filteredAds.length === 0 ? (
        <Card className="flex min-h-80 items-center justify-center border-dashed text-sm text-text-muted">
          Kaydedilen reklam bulunamadı.
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredAds.map((ad) => (
            <SavedAdEditor
              key={ad.id}
              ad={ad}
              onUpdated={(updatedAd) =>
                setAds((current) => current.map((item) => (item.id === updatedAd.id ? updatedAd : item)))
              }
              onDeleted={(id) => setAds((current) => current.filter((item) => item.id !== id))}
            />
          ))}
        </div>
      )}
    </div>
  );
}
