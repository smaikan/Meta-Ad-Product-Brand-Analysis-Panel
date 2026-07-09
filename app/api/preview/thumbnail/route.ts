// Reklam kartlari icin snapshot thumbnail'i uretir; uretilen gorseli proje dizinine yazmaz.
import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { parseAllowedSnapshotUrl } from "@/lib/preview";
import { captureSnapshotPng, snapshotFallbackSvg } from "@/lib/snapshotImage";
import { getAccessTokenFromRequest } from "@/lib/requestAccessToken";
import { sanitizeSnapshotUrl } from "@/lib/snapshotUrl";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const thumbnailSize = {
  width: 540,
  height: 960,
};

const thumbnailViewportWidth = 720;
const thumbnailTopCrop = 40;
const thumbnailHorizontalCrop = Math.round((thumbnailViewportWidth - thumbnailSize.width) / 2);
const thumbnailCacheVersion = "postfit-540x960-x90-y40-v1";
const thumbnailMemoryCacheTtlMs = 10 * 60 * 1000;
const thumbnailMemoryCacheMaxItems = 120;
const thumbnailMemoryCache = new Map<string, { bytes: Uint8Array; expiresAt: number }>();
const thumbnailInFlight = new Map<string, Promise<Uint8Array>>();
const thumbnailRenderConcurrency = 4;
let activeThumbnailRenders = 0;
const thumbnailRenderWaiters: Array<() => void> = [];

const thumbnailViewport = {
  width: thumbnailViewportWidth,
  height: thumbnailSize.height + thumbnailTopCrop,
};

// ArrayBuffer cevabini NextResponse icin Buffer offsetlerinden arindirir.
function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

// Snapshot URL'yi cache anahtarina cevirirken token benzeri parametreleri once temizler.
function getThumbnailCacheKey(publicUrl: URL) {
  const sanitizedUrl = sanitizeSnapshotUrl(publicUrl.toString());
  return createHash("sha256")
    .update(thumbnailCacheVersion)
    .update("|")
    .update(sanitizedUrl)
    .digest("hex");
}

// Bellek cache sisip kalmasin diye suresi dolanlari ve eski girdileri temizler.
function pruneThumbnailMemoryCache() {
  const now = Date.now();

  for (const [key, value] of thumbnailMemoryCache) {
    if (value.expiresAt <= now) {
      thumbnailMemoryCache.delete(key);
    }
  }

  while (thumbnailMemoryCache.size > thumbnailMemoryCacheMaxItems) {
    const firstKey = thumbnailMemoryCache.keys().next().value as string | undefined;
    if (!firstKey) {
      break;
    }
    thumbnailMemoryCache.delete(firstKey);
  }
}

// Playwright render islerini sinirli sayida calistirarak ilk yuklemede server'i bogmaz.
async function runWithThumbnailSlot<T>(job: () => Promise<T>) {
  if (activeThumbnailRenders >= thumbnailRenderConcurrency) {
    await new Promise<void>((resolve) => thumbnailRenderWaiters.push(resolve));
  }

  activeThumbnailRenders += 1;

  try {
    return await job();
  } finally {
    activeThumbnailRenders -= 1;
    const next = thumbnailRenderWaiters.shift();
    next?.();
  }
}

// Ayni thumbnail ayni surecte daha once uretilmisse bellekten verir; diske cache yazmaz.
async function getMemoryCachedThumbnail(publicUrl: URL, token: string | null) {
  pruneThumbnailMemoryCache();

  const cacheKey = getThumbnailCacheKey(publicUrl);
  const cached = thumbnailMemoryCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      bytes: cached.bytes,
      cache: "hit" as const,
    };
  }

  const existingJob = thumbnailInFlight.get(cacheKey);
  if (existingJob) {
    return {
      bytes: await existingJob,
      cache: "wait" as const,
    };
  }

  const job = runWithThumbnailSlot(() =>
    captureSnapshotPng({
      publicUrl,
      token,
      viewport: thumbnailViewport,
      waitMs: 250,
      readiness: {
        enabled: true,
        strict: true,
        timeoutMs: 8500,
        pollMs: 600,
        stableChecks: 2,
        minImageWidth: 180,
        minImageHeight: 120,
      },
      clip: {
        x: thumbnailHorizontalCrop,
        y: thumbnailTopCrop,
        width: thumbnailSize.width,
        height: thumbnailSize.height,
      },
    }),
  );

  thumbnailInFlight.set(cacheKey, job);

  try {
    const bytes = await job;
    thumbnailMemoryCache.set(cacheKey, {
      bytes,
      expiresAt: Date.now() + thumbnailMemoryCacheTtlMs,
    });
    pruneThumbnailMemoryCache();

    return {
      bytes,
      cache: "miss" as const,
    };
  } finally {
    thumbnailInFlight.delete(cacheKey);
  }
}

// Thumbnail istegini dogrular, Meta snapshot sayfasindan screenshot uretir ve sadece response olarak dondurur.
export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url");
  if (!rawUrl) {
    return new NextResponse(
      snapshotFallbackSvg({
        ...thumbnailSize,
        title: "Thumbnail yok",
        message: "Snapshot URL bulunamadi.",
      }),
      {
        headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "no-store" },
      },
    );
  }

  const parsedUrl = parseAllowedSnapshotUrl(rawUrl);
  if (!parsedUrl) {
    return new NextResponse(
      snapshotFallbackSvg({
        ...thumbnailSize,
        title: "Guvenli URL degil",
        message: "Meta snapshot alani taninmadi.",
      }),
      {
        status: 400,
        headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "no-store" },
      },
    );
  }

  const publicUrl = parseAllowedSnapshotUrl(sanitizeSnapshotUrl(parsedUrl.toString())) ?? parsedUrl;
  const accessToken = getAccessTokenFromRequest(request);

  try {
    const { bytes, cache } = await getMemoryCachedThumbnail(publicUrl, accessToken);

    return new NextResponse(toArrayBuffer(bytes), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "private, max-age=300",
        "X-Thumbnail-Cache": cache,
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch {
    return new NextResponse(
      snapshotFallbackSvg({
        ...thumbnailSize,
        title: "Thumbnail uretilemedi",
        message: "Meta login veya bot korumasi engelledi.",
        actionText: "Onizle veya Meta uzerinde ac",
      }),
      {
        status: 200,
        headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "no-store" },
      },
    );
  }
}
