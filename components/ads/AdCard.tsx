"use client";

// Tek bir arama sonucunu gorsel tarama karti ve detay modal akisiyle gosterir.
import { useState, type KeyboardEvent } from "react";
import { Eye } from "lucide-react";
import { AdPreviewModal } from "@/components/ads/AdPreviewModal";
import { AdPreviewThumbnail } from "@/components/ads/AdPreviewThumbnail";
import { BrandWatchButton } from "@/components/ads/BrandWatchButton";
import { SaveAdButton } from "@/components/ads/SaveAdButton";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { formatDeliveryEndDate, formatShortDate, visiblePublisherPlatforms } from "@/lib/adDisplay";
import type { SearchResultAd } from "@/types/ads";

// Aktiflik sinyalini kart uzerinde hizli okunacak renge cevirir.
function signalTone(label: string | null | undefined) {
  if (!label || label === "Veri yok") {
    return "gray" as const;
  }

  if (label.includes("Çok") || label.includes("Güçlü")) {
    return "green" as const;
  }

  if (label.includes("Orta")) {
    return "blue" as const;
  }

  return "amber" as const;
}

// Arama sonucundaki reklam kartini gorsel ve alt bilgi rozetleriyle render eder.
export function AdCard({ ad }: { ad: SearchResultAd }) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const platformBadges = visiblePublisherPlatforms(ad.publisherPlatforms);

  // Kart klavyeyle secildiginde de detay modalini acar.
  function openWithKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setPreviewOpen(true);
    }
  }

  const modalActions = (
    <div className="grid gap-2">
      <SaveAdButton ad={ad} compact onSaved={() => window.location.reload()} />
      <BrandWatchButton ad={ad} compact />
      {ad.previewStatus === "failed" && ad.previewError ? (
        <div className="text-xs text-danger">{ad.previewError}</div>
      ) : null}
    </div>
  );

  return (
    <>
      <Card
        role="button"
        tabIndex={0}
        aria-label={`${ad.pageName ?? "Reklam"} detayını aç`}
        onClick={() => setPreviewOpen(true)}
        onKeyDown={openWithKeyboard}
        className="group relative aspect-[9/16] min-w-0 cursor-pointer overflow-hidden transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary/30"
      >
        <div className="absolute inset-0 bg-[#f3f6fb]">
          <AdPreviewThumbnail
            pageName={ad.pageName}
            previewStatus={ad.previewStatus}
            previewImageUrl={ad.previewImageUrl}
            previewVideoUrl={ad.previewVideoUrl}
            previewPosterUrl={ad.previewPosterUrl}
            thumbnailPath={ad.thumbnailPath}
            fallbackSnapshotUrl={ad.snapshotUrl}
            interactive={false}
            fit="cover"
            showOverlay={false}
            className="h-full border-b-0"
          />

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/34 via-transparent to-transparent opacity-80 transition group-hover:opacity-90" />

          <div className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-primary shadow-sm transition group-hover:scale-105">
            <Eye className="h-4 w-4" />
          </div>

          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap gap-1">
            <Badge tone={ad.isActive ? "green" : "gray"}>{ad.isActive ? "Aktif" : "Pasif"}</Badge>
            {ad.country ? <Badge tone="blue">{ad.country}</Badge> : null}
            <Badge tone="gray">Baş: {formatShortDate(ad.deliveryStartTime)}</Badge>
            <Badge tone={ad.isActive ? "green" : "gray"}>
              Bitiş: {formatDeliveryEndDate(ad.deliveryStopTime, ad.isActive)}
            </Badge>
            {platformBadges.slice(0, 2).map((platform) => (
              <Badge key={platform} tone="gray">
                {platform}
              </Badge>
            ))}
            {platformBadges.length > 2 ? <Badge tone="gray">+{platformBadges.length - 2}</Badge> : null}
            <Badge tone={signalTone(ad.activityLabel)}>{ad.activityLabel}</Badge>
          </div>
        </div>
      </Card>

      <AdPreviewModal
        ad={ad}
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Reklam Detayı"
        actions={modalActions}
      />
    </>
  );
}
