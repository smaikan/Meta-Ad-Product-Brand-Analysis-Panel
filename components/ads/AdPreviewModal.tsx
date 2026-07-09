"use client";

/* eslint-disable @next/next/no-img-element */

// Reklam detay modalini buyuk medya alani ve bolumlenmis reklam bilgileriyle render eder.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ExternalLink, ImageIcon } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { buildLocalTokenHeaders } from "@/lib/clientMetaToken";
import {
  formatDeliveryEndDate,
  formatShortDate,
  visiblePublisherPlatforms,
} from "@/lib/adDisplay";
import { calculateSystemScore, scoreLabel, scoreTone } from "@/lib/scoring";
import type { SearchResultAd } from "@/types/ads";

// Modal sol tarafinda gosterilecek medya turunu yakalanan preview alanlarinin onceligine gore secer.
function resolvePreviewMedia(ad: SearchResultAd) {
  if (ad.previewVideoUrl) {
    return { type: "video" as const, src: ad.previewVideoUrl, poster: ad.previewPosterUrl ?? undefined };
  }

  if (ad.previewImageUrl) {
    return { type: "image" as const, src: ad.previewImageUrl };
  }

  if (ad.previewPosterUrl) {
    return { type: "image" as const, src: ad.previewPosterUrl };
  }

  if (ad.snapshotUrl) {
    return {
      type: "image" as const,
      src: `/api/preview/screenshot?url=${encodeURIComponent(ad.snapshotUrl)}`,
    };
  }

  return null;
}

// Aktiflik sinyalini okunabilir badge rengine cevirir.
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

// Tek tip bolum basligi ve govde araligi kullanarak modal okunurlugunu korur.
function DetailSection({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <div className="text-xs font-semibold uppercase tracking-wide text-text-muted">{title}</div>
      <div className="mt-2">{children}</div>
    </section>
  );
}

// Kisa etiket/deger satirlarini yayin bilgileri bolumunde duzenli gosterir.
function DetailItem({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-white p-3">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">{label}</div>
      <div className="mt-1 text-sm font-medium text-text">{value}</div>
    </div>
  );
}

// Yakalanmis HTML sadece sanitize edilmis olarak geldigi icin en son fallback olarak render edilir.
function CapturedHtmlPreview({ html }: { html: string }) {
  return (
    <div
      className="max-h-[72vh] overflow-auto rounded-lg border border-border bg-white p-4 text-sm text-text"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function AuthorizedPreviewImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const objectUrlRef = useRef<string | null>(null);
  const [displaySrc, setDisplaySrc] = useState(src.startsWith("/api/preview/screenshot") ? null : src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!src.startsWith("/api/preview/screenshot")) {
      const frame = window.requestAnimationFrame(() => setDisplaySrc(src));
      return () => window.cancelAnimationFrame(frame);
    }

    let cancelled = false;
    const frame = window.requestAnimationFrame(() => {
      setDisplaySrc(null);
      setFailed(false);
    });

    void fetch(src, {
      cache: "no-store",
      headers: buildLocalTokenHeaders(),
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Önizleme görseli alınamadı.");
        }

        const blob = await response.blob();
        if (!blob.type.startsWith("image/")) {
          throw new Error("Önizleme image response değil.");
        }

        const objectUrl = URL.createObjectURL(blob);
        objectUrlRef.current = objectUrl;

        if (cancelled) {
          URL.revokeObjectURL(objectUrl);
          return;
        }

        setDisplaySrc(objectUrl);
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
        }
      });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, [src]);

  if (failed) {
    return (
      <div className="flex min-h-[420px] items-center justify-center bg-[#f3f6fb] text-sm text-text-muted">
        Önizleme görseli alınamadı.
      </div>
    );
  }

  if (!displaySrc) {
    return (
      <div className="flex min-h-[420px] items-center justify-center bg-[#f3f6fb] text-sm text-text-muted">
        Önizleme hazırlanıyor...
      </div>
    );
  }

  return (
    <img
      src={displaySrc}
      alt={alt}
      className={className ?? "max-h-[72vh] min-h-[420px] w-full bg-[#f3f6fb] object-contain"}
    />
  );
}

// Page ID varsa saticinin Meta Ad Library sayfasina token tasimadan gidilecek URL'yi uretir.
function buildSellerPageUrl(ad: SearchResultAd) {
  if (!ad.pageId) {
    return null;
  }

  const params = new URLSearchParams({
    active_status: "all",
    ad_type: "all",
    country: ad.country ?? "ALL",
    media_type: "all",
    search_type: "page",
    view_all_page_id: ad.pageId,
  });

  return `https://www.facebook.com/ads/library/?${params.toString()}`;
}

// Reklam snapshot'ini video, gorsel, screenshot, sanitize HTML veya Meta uzerinde ac fallback'iyle gosterir.
export function AdPreviewModal({
  ad,
  open,
  onClose,
  title = "Reklam Detayı",
  actions,
  editor,
  tags = [],
}: {
  ad: SearchResultAd;
  open: boolean;
  onClose: () => void;
  title?: string;
  actions?: ReactNode;
  editor?: ReactNode;
  tags?: string[];
}) {
  const snapshotOpenPath = ad.snapshotUrl;
  const sellerPageUrl = buildSellerPageUrl(ad);
  const media = resolvePreviewMedia(ad);
  const platforms = visiblePublisherPlatforms(ad.publisherPlatforms);
  const previewText = ad.previewText && ad.previewText !== ad.creativeBody ? ad.previewText : null;
  const score = calculateSystemScore({
    rating: ad.rating,
    activeDurationDays: ad.activeDurationDays,
    platformCount: platforms.length,
    categoryCount: ad.matchedCategories.length,
    hasBody: Boolean(ad.creativeBody),
    hasTitle: Boolean(ad.creativeTitle),
  });

  return (
    <Modal open={open} title={title} onClose={onClose}>
      <div className="grid gap-5 p-5 xl:grid-cols-[minmax(0,1.35fr)_380px]">
        <div className="grid min-w-0 content-start gap-4">
          <div className="overflow-hidden rounded-lg border border-border bg-[#f3f6fb]">
            {media?.type === "video" ? (
              <video
                controls
                src={media.src}
                poster={media.poster}
                className="max-h-[72vh] min-h-[420px] w-full bg-black object-contain"
              />
            ) : media?.type === "image" ? (
              <AuthorizedPreviewImage
                src={media.src}
                alt={ad.pageName ?? "Reklam önizleme"}
                className="max-h-[72vh] min-h-[420px] w-full bg-[#f3f6fb] object-contain"
              />
            ) : ad.previewHtml ? (
              <CapturedHtmlPreview html={ad.previewHtml} />
            ) : (
              <div className="flex min-h-[420px] items-center justify-center bg-[#f3f6fb]">
                <div className="grid justify-items-center gap-3 px-6 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-white text-primary shadow-sm">
                    <ImageIcon className="h-6 w-6" />
                  </div>
                  <div className="text-sm font-semibold text-text">Önizleme alınamadı</div>
                  <p className="max-w-md text-sm text-text-muted">
                    Meta sayfası medya yakalamayı engellemiş olabilir. Reklamı Meta üzerinde açabilirsin.
                  </p>
                </div>
              </div>
            )}
          </div>

          {ad.previewError ? (
            <div className="rounded-lg border border-danger/20 bg-red-50 p-3 text-sm text-danger">
              {ad.previewError}
            </div>
          ) : null}
        </div>

        <aside className="grid h-fit gap-4">
          <div className="rounded-lg border border-border bg-slate-50 p-4">
            <DetailSection title="Sayfa / Marka">
              <div className="text-base font-semibold text-text">{ad.pageName ?? "Sayfa adı yok"}</div>
              <div className="mt-1 text-xs text-text-muted">Kütüphane Kodu: {ad.libraryAdId}</div>
              {ad.pageId ? <div className="mt-1 text-xs text-text-muted">Page ID: {ad.pageId}</div> : null}
            </DetailSection>

            <div className="mt-4 flex flex-wrap gap-1">
              <Badge tone={ad.isActive ? "green" : "gray"}>{ad.isActive ? "Aktif" : "Pasif"}</Badge>
              {ad.country ? <Badge tone="blue">{ad.country}</Badge> : null}
              {ad.languages.slice(0, 2).map((language) => (
                <Badge key={language} tone="green">
                  {language.toLocaleUpperCase("tr-TR")}
                </Badge>
              ))}
              <Badge tone={signalTone(ad.activityLabel)}>{ad.activityLabel}</Badge>
              <Badge tone={scoreTone(score)}>
                Skor {score} · {scoreLabel(score)}
              </Badge>
            </div>
          </div>

          <div className="grid gap-2 rounded-lg border border-border bg-white p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-text-muted">Aksiyonlar</div>
            {snapshotOpenPath ? (
              <ButtonLink
                href={snapshotOpenPath}
                target="_blank"
                rel="noopener noreferrer"
                rightIcon={<ExternalLink className="h-4 w-4" />}
                className="w-full"
              >
                Reklama Git
              </ButtonLink>
            ) : (
              <Button type="button" disabled className="w-full">
                Link yok
              </Button>
            )}
            {sellerPageUrl ? (
              <ButtonLink
                href={sellerPageUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="secondary"
                rightIcon={<ExternalLink className="h-4 w-4" />}
                className="w-full"
              >
                Satıcıya Git
              </ButtonLink>
            ) : (
              <Button type="button" variant="secondary" disabled className="w-full">
                Satıcı Linki Yok
              </Button>
            )}
            {actions}
          </div>

          {editor ? (
            <div className="grid gap-2 rounded-lg border border-border bg-white p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-text-muted">Puan, not ve etiket</div>
              {editor}
            </div>
          ) : null}

          <DetailSection title="Yayın Bilgileri">
            <div className="grid grid-cols-2 gap-2">
              <DetailItem label="Başlangıç" value={formatShortDate(ad.deliveryStartTime)} />
              <DetailItem label="Bitiş" value={formatDeliveryEndDate(ad.deliveryStopTime, ad.isActive)} />
              <DetailItem label="Süre" value={ad.activeDurationDays === null ? "Veri yok" : `${ad.activeDurationDays} gün`} />
              <DetailItem label="Durum" value={ad.isActive ? "Aktif" : "Pasif"} />
            </div>
          </DetailSection>

          <DetailSection title="Reklam Başlığı">
            <p className="rounded-lg border border-border bg-white p-3 text-sm font-medium text-text">
              {ad.creativeTitle ?? "Başlık yok"}
            </p>
          </DetailSection>

          <DetailSection title="Reklam Metni">
            <p className="max-h-72 overflow-auto whitespace-pre-line rounded-lg border border-border bg-white p-3 text-sm leading-6 text-text">
              {ad.creativeBody ?? "Reklam metni yok"}
            </p>
          </DetailSection>

          <DetailSection title="Reklam Açıklaması">
            <p className="rounded-lg border border-border bg-white p-3 text-sm leading-6 text-text">
              {ad.creativeDescription ?? "Açıklama yok"}
            </p>
          </DetailSection>

          {ad.creativeCaption ? (
            <DetailSection title="Link Caption">
              <p className="rounded-lg border border-border bg-white p-3 text-sm text-text">{ad.creativeCaption}</p>
            </DetailSection>
          ) : null}

          {previewText ? (
            <DetailSection title="Yakalanan Metin">
              <p className="max-h-44 overflow-auto whitespace-pre-line rounded-lg border border-border bg-white p-3 text-sm leading-6 text-text-muted">
                {previewText}
              </p>
            </DetailSection>
          ) : null}

          <DetailSection title="Platformlar">
            <div className="flex flex-wrap gap-1">
              {platforms.length > 0 ? (
                platforms.map((platform) => <Badge key={platform}>{platform}</Badge>)
              ) : (
                <Badge>Platform yok</Badge>
              )}
            </div>
          </DetailSection>

          <DetailSection title="Kategoriler">
            <div className="flex flex-wrap gap-1">
              {ad.matchedCategories.length > 0 ? (
                ad.matchedCategories.map((category) => (
                  <Badge key={category} tone="blue">
                    {category}
                  </Badge>
                ))
              ) : (
                <Badge>Kategori yok</Badge>
              )}
            </div>
          </DetailSection>

          <DetailSection title="Kullanıcı Alanları">
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-white p-3 text-sm text-text-muted">
              <div>Puan: {ad.rating ?? "Yok"}</div>
              <div>Not: {ad.note ? "Var" : "Yok"}</div>
              <div className="col-span-2">Etiket: {tags.length > 0 ? tags.join(", ") : "Yok"}</div>
            </div>
            {ad.note ? <p className="mt-2 rounded-lg border border-border bg-white p-3 text-sm text-text">{ad.note}</p> : null}
          </DetailSection>
        </aside>
      </div>
    </Modal>
  );
}
