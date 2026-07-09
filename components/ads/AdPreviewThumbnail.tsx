"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import { Eye, ImageIcon, Loader2 } from "lucide-react";
import { buildLocalTokenHeaders } from "@/lib/clientMetaToken";
import { cn } from "@/lib/cn";

type AdPreviewThumbnailProps = {
  pageName: string | null;
  previewStatus?: string | null;
  previewImageUrl?: string | null;
  previewVideoUrl?: string | null;
  previewPosterUrl?: string | null;
  thumbnailPath?: string | null;
  fallbackSnapshotUrl?: string | null;
  onOpen?: () => void;
  className?: string;
  interactive?: boolean;
  fit?: "cover" | "contain" | "smart";
  showOverlay?: boolean;
};

const thumbnailQueueConcurrency = 8;
const thumbnailQueue: Array<() => void> = [];
let activeThumbnailLoads = 0;

function acquireThumbnailSlot(): Promise<() => void> {
  return new Promise((resolve) => {
    const run = () => {
      activeThumbnailLoads += 1;
      let released = false;

      resolve(() => {
        if (released) {
          return;
        }

        released = true;
        activeThumbnailLoads = Math.max(0, activeThumbnailLoads - 1);
        const next = thumbnailQueue.shift();
        next?.();
      });
    };

    if (activeThumbnailLoads < thumbnailQueueConcurrency) {
      run();
    } else {
      thumbnailQueue.push(run);
    }
  });
}

function resolveThumbnailSources(input: AdPreviewThumbnailProps) {
  const mediaSource = input.previewImageUrl ?? input.previewPosterUrl ?? null;
  const snapshotScreenshotSource = input.fallbackSnapshotUrl
    ? `/api/preview/thumbnail?v=postfit-540x960-x90-y40&url=${encodeURIComponent(input.fallbackSnapshotUrl)}`
    : null;

  return {
    primary: snapshotScreenshotSource ?? mediaSource,
    fallback: snapshotScreenshotSource && mediaSource && mediaSource !== snapshotScreenshotSource ? mediaSource : null,
  };
}

function shouldContainImage(source: string | null, props: AdPreviewThumbnailProps) {
  if (!source) {
    return false;
  }

  if (props.fit === "contain") {
    return true;
  }

  if (props.fit === "cover") {
    return false;
  }

  return source.startsWith("/api/preview/thumbnail");
}

function isThumbnailRoute(source: string | null) {
  return Boolean(source?.startsWith("/api/preview/thumbnail"));
}

export function AdPreviewThumbnail(props: AdPreviewThumbnailProps) {
  const elementRef = useRef<HTMLElement | null>(null);
  const objectUrlsRef = useRef<string[]>([]);
  const { primary, fallback } = resolveThumbnailSources(props);
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const [blobSources, setBlobSources] = useState<Record<string, string>>({});
  const [loadingSources, setLoadingSources] = useState<string[]>([]);
  const source =
    primary && !failedSources.includes(primary)
      ? primary
      : fallback && !failedSources.includes(fallback)
        ? fallback
        : null;
  const expensiveSource = isThumbnailRoute(source);
  const imageSource = source ? (expensiveSource ? blobSources[source] ?? null : source) : null;
  const loading = Boolean(source && expensiveSource && loadingSources.includes(source));
  const queued = Boolean(source && expensiveSource && !imageSource);
  const pending = props.previewStatus === "pending";
  const completedWithoutMedia =
    !imageSource && !queued && ["success", "partial", "failed"].includes(props.previewStatus ?? "");
  const failed = props.previewStatus === "failed" && !imageSource;
  const interactive = props.interactive ?? true;
  const showOverlay = props.showOverlay ?? true;
  const containImage = shouldContainImage(source, props);
  const className = cn(
    "group relative flex h-44 shrink-0 items-center justify-center overflow-hidden border-b border-border bg-[#f3f6fb] text-left",
    interactive ? "disabled:cursor-not-allowed" : "",
    props.className,
  );

  useEffect(() => {
    return () => {
      for (const objectUrl of objectUrlsRef.current) {
        URL.revokeObjectURL(objectUrl);
      }

      objectUrlsRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (!source || !expensiveSource || blobSources[source]) {
      return;
    }

    const queuedSource = source;
    let cancelled = false;
    let started = false;
    const fallbackTimerId = window.setTimeout(startQueue, 1200);
    let observer: IntersectionObserver | null = null;

    function startQueue() {
      if (started || cancelled) {
        return;
      }

      started = true;
      window.clearTimeout(fallbackTimerId);
      observer?.disconnect();

      void acquireThumbnailSlot().then(async (release) => {
        if (cancelled) {
          release();
          return;
        }

        setLoadingSources((current) =>
          current.includes(queuedSource) ? current : [...current, queuedSource],
        );

        try {
          const response = await fetch(queuedSource, {
            cache: "no-store",
            headers: buildLocalTokenHeaders(),
          });

          if (!response.ok) {
            throw new Error("Thumbnail isteği başarısız oldu.");
          }

          const blob = await response.blob();
          if (!blob.type.startsWith("image/")) {
            throw new Error("Thumbnail image response değil.");
          }

          const objectUrl = URL.createObjectURL(blob);
          objectUrlsRef.current.push(objectUrl);

          if (cancelled) {
            URL.revokeObjectURL(objectUrl);
            return;
          }

          setBlobSources((current) => ({ ...current, [queuedSource]: objectUrl }));
        } catch {
          setFailedSources((current) =>
            current.includes(queuedSource) ? current : [...current, queuedSource],
          );
        } finally {
          setLoadingSources((current) => current.filter((item) => item !== queuedSource));
          release();
        }
      });
    }

    const element = elementRef.current;
    if (element && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            startQueue();
          }
        },
        { rootMargin: "1200px 0px", threshold: 0.01 },
      );
      observer.observe(element);
    }

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimerId);
      observer?.disconnect();
    };
  }, [blobSources, expensiveSource, source]);

  function handleImageError() {
    if (source) {
      setFailedSources((current) => (current.includes(source) ? current : [...current, source]));
    }
  }

  const content = (
    <>
      {imageSource ? (
        <img
          src={imageSource}
          alt={`${props.pageName ?? "Meta reklam"} thumbnail`}
          loading={expensiveSource ? "eager" : "lazy"}
          decoding="async"
          onError={handleImageError}
          className={cn(
            "h-full w-full bg-[#f3f6fb] object-top transition-transform duration-200 group-hover:scale-[1.015]",
            containImage ? "object-contain" : "object-cover",
          )}
        />
      ) : (
        <div className="grid justify-items-center gap-1 px-3 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-primary shadow-sm">
            {pending || queued || loading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <ImageIcon className="h-5 w-5" />
            )}
          </div>
          <div className="line-clamp-1 text-xs font-medium text-primary">
            {queued
              ? ""
              : pending || loading
                ? "Önizleme hazırlanıyor..."
                : failed
                  ? "Önizleme alınamadı"
                  : completedWithoutMedia
                    ? "Medya bulunamadı"
                    : "Önizleme yok"}
          </div>
        </div>
      )}

      {imageSource && showOverlay ? (
        <>
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/0 to-black/0 opacity-80" />
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
            <span className="line-clamp-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-text shadow-sm">
              {props.previewVideoUrl ? "Video görseli" : "Reklam thumbnail"}
            </span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-primary shadow-sm">
              <Eye className="h-4 w-4" />
            </span>
          </div>
        </>
      ) : null}
    </>
  );

  if (!interactive) {
    return (
      <div
        ref={(node) => {
          elementRef.current = node;
        }}
        className={className}
      >
        {content}
      </div>
    );
  }

  return (
    <button
      ref={(node) => {
        elementRef.current = node;
      }}
      type="button"
      className={className}
      onClick={props.onOpen}
      disabled={!imageSource}
      aria-label="Reklam önizlemesini aç"
    >
      {content}
    </button>
  );
}
