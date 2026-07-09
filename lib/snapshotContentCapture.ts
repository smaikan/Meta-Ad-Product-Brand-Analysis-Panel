// Meta snapshot sayfasini Playwright ile acar ve diske dosya yazmadan structured preview verisi yakalar.
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import {
  buildServerSnapshotUrl,
  parseAllowedSnapshotUrl,
  sanitizeCapturedMediaUrl,
  sanitizeSnapshotUrl,
} from "@/lib/snapshotUrl";
import {
  sanitizePreviewHtmlForStorage,
  sanitizePreviewMediaUrls,
  sanitizePreviewText,
} from "@/lib/previewSanitizer";

type CaptureStatus = "success" | "partial" | "failed";

type CapturedImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

type CapturedVideo = {
  src: string;
  poster: string;
  width: number;
  height: number;
};

type CapturedSource = {
  src: string;
  type: string;
};

type DomCaptureResult = {
  visibleText: string;
  previewHtml: string;
  images: CapturedImage[];
  videos: CapturedVideo[];
  sources: CapturedSource[];
};

export type SnapshotContentCaptureResult = {
  status: CaptureStatus;
  thumbnailPath?: string;
  previewText?: string;
  previewHtml?: string;
  previewImageUrl?: string;
  previewVideoUrl?: string;
  previewPosterUrl?: string;
  previewMediaJson?: string;
  error?: string;
};

type CaptureBrowserOptions = {
  timeoutMs: number;
  waitMs: number;
};

type SnapshotContentCaptureInput = {
  libraryAdId: string;
  snapshotUrl: string;
  accessToken?: string | null;
  options?: Partial<CaptureBrowserOptions>;
};

const captureUserAgent =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149 Safari/537.36";

let sharedBrowserPromise: Promise<Browser> | null = null;

// Otomatik capture sirasinda her reklam icin yeni Chromium acmak yerine tek tarayiciyi paylastirir.
async function getSharedBrowser(): Promise<Browser> {
  if (!sharedBrowserPromise) {
    sharedBrowserPromise = chromium
      .launch({ headless: true })
      .then((browser) => {
        browser.on("disconnected", () => {
          sharedBrowserPromise = null;
        });

        return browser;
      })
      .catch((error) => {
        sharedBrowserPromise = null;
        throw error;
      });
  }

  const browser = await sharedBrowserPromise;
  if (!browser.isConnected()) {
    sharedBrowserPromise = null;
    return getSharedBrowser();
  }

  return browser;
}

// Her reklam capture'i icin izole context acar; is bitince sadece context kapanir.
async function createCaptureContext(): Promise<BrowserContext> {
  const browser = await getSharedBrowser();

  return browser.newContext({
    viewport: { width: 900, height: 1200 },
    locale: "tr-TR",
    userAgent: captureUserAgent,
  });
}

// Gorsel adaylarini kucuk avatar/logo ihtimaline gore eleyip kapladigi alana gore buyukten kucuge siralar.
function pickBestImage(images: CapturedImage[], token: string | null): string | null {
  const [best] = images
    .map((image) => ({
      ...image,
      safeSrc: sanitizeCapturedMediaUrl(image.src, token),
      area: Math.max(0, image.width) * Math.max(0, image.height),
    }))
    .filter((image) => image.safeSrc && image.width >= 200 && image.height >= 150)
    .sort((first, second) => second.area - first.area);

  return best?.safeSrc ?? null;
}

// Video, source ve poster alanlarindan kullanilabilir ilk video/poster bilgisini secer.
function pickVideoMedia(data: DomCaptureResult, token: string | null) {
  const videoUrl =
    sanitizePreviewMediaUrls(
      [
        ...data.videos.map((video) => video.src),
        ...data.sources
          .filter((source) => source.type.includes("video") || /\.(mp4|webm|mov)(?:$|\?)/i.test(source.src))
          .map((source) => source.src),
      ],
      token,
    )[0] ?? null;
  const posterUrl = sanitizePreviewMediaUrls(data.videos.map((video) => video.poster), token)[0] ?? null;

  return { videoUrl, posterUrl };
}

// Gorunen DOM'dan text, html, image, video ve source bilgisini browser context icinde cikarir.
async function captureDomData(page: Page): Promise<DomCaptureResult> {
  return page.evaluate(() => {
    const visibleText = document.body?.innerText ?? "";
    const article = document.querySelector('[role="article"]') ?? document.querySelector("main") ?? document.body;
    const previewHtml = article?.innerHTML ?? "";

    const images = Array.from(document.images)
      .map((img) => ({
        src: img.currentSrc || img.src,
        alt: img.alt || "",
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
      }))
      .filter((img) => img.src);

    const videos = Array.from(document.querySelectorAll("video"))
      .map((video) => ({
        src: video.currentSrc || video.src,
        poster: video.poster || "",
        width: video.videoWidth || video.clientWidth,
        height: video.videoHeight || video.clientHeight,
      }))
      .filter((video) => video.src || video.poster);

    const sources = Array.from(document.querySelectorAll("source"))
      .map((source) => ({
        src: source.getAttribute("src") || "",
        type: source.getAttribute("type") || "",
      }))
      .filter((source) => source.src);

    return {
      visibleText,
      previewHtml,
      images,
      videos,
      sources,
    };
  });
}

// DOM'dan yakalanan veriyi token temizlenmis preview payload'una cevirir; diske dosya yazmaz.
function buildCaptureResult(domData: DomCaptureResult, token: string | null): SnapshotContentCaptureResult {
  const previewText = sanitizePreviewText(domData.visibleText) ?? undefined;
  const previewHtml = sanitizePreviewHtmlForStorage(domData.previewHtml, token) ?? undefined;
  const { videoUrl, posterUrl } = pickVideoMedia(domData, token);
  const imageUrl = pickBestImage(domData.images, token);
  const previewMediaJson = JSON.stringify({
    images: domData.images
      .map((image) => ({ ...image, src: sanitizeCapturedMediaUrl(image.src, token) }))
      .filter((image) => image.src),
    videos: domData.videos
      .map((video) => ({
        ...video,
        src: sanitizeCapturedMediaUrl(video.src, token) ?? "",
        poster: sanitizeCapturedMediaUrl(video.poster, token) ?? "",
      }))
      .filter((video) => video.src || video.poster),
    sources: domData.sources
      .map((source) => ({ ...source, src: sanitizeCapturedMediaUrl(source.src, token) }))
      .filter((source) => source.src),
  });
  const hasMedia = Boolean(videoUrl || imageUrl || posterUrl);

  return {
    status: hasMedia ? "success" : "partial",
    thumbnailPath: undefined,
    previewText,
    previewHtml,
    previewImageUrl: imageUrl ?? undefined,
    previewVideoUrl: videoUrl ?? undefined,
    previewPosterUrl: posterUrl ?? undefined,
    previewMediaJson,
    error: hasMedia ? undefined : "Medya URL'si yakalanamadi.",
  };
}

// Snapshot sayfasini acar, medya/text/html bilgisini yakalar ve dosya yazmadan cagirona dondurur.
export async function captureSnapshotContent(input: SnapshotContentCaptureInput): Promise<SnapshotContentCaptureResult> {
  const publicUrl = parseAllowedSnapshotUrl(input.snapshotUrl);
  if (!publicUrl) {
    return {
      status: "failed",
      error: "Snapshot URL guvenli Meta/Facebook alani olarak dogrulanamadi.",
    };
  }

  const token = input.accessToken?.trim() || null;
  const fetchUrl = buildServerSnapshotUrl(publicUrl, token);
  const options = {
    timeoutMs: input.options?.timeoutMs ?? 30000,
    waitMs: input.options?.waitMs ?? 2500,
  };
  let context: BrowserContext | null = null;

  try {
    context = await createCaptureContext();
    const page = await context.newPage();

    await page.goto(fetchUrl.toString(), {
      waitUntil: "domcontentloaded",
      timeout: options.timeoutMs,
    });
    await page.waitForTimeout(options.waitMs);

    return buildCaptureResult(await captureDomData(page), token);
  } catch (error) {
    const safeError = error instanceof Error
      ? sanitizeSnapshotUrl(error.message, token)
      : "Snapshot icerigi yakalanamadi.";

    return {
      status: "failed",
      error: safeError,
    };
  } finally {
    if (context) {
      await context.close().catch(() => undefined);
    }
  }
}

// Kaydedilmemis arama kartlari veya kayitli reklam capture icin DB'ye/diske yazmadan medya icerigi uretir.
export async function captureSnapshotMedia(input: {
  snapshotUrl: string;
  accessToken?: string | null;
  options?: Partial<CaptureBrowserOptions>;
}): Promise<SnapshotContentCaptureResult> {
  const publicUrl = parseAllowedSnapshotUrl(input.snapshotUrl);
  if (!publicUrl) {
    return {
      status: "failed",
      error: "Snapshot URL guvenli Meta/Facebook alani olarak dogrulanamadi.",
    };
  }

  const token = input.accessToken?.trim() || null;
  const fetchUrl = buildServerSnapshotUrl(publicUrl, token);
  const options = {
    timeoutMs: input.options?.timeoutMs ?? 15000,
    waitMs: input.options?.waitMs ?? 1400,
  };
  let context: BrowserContext | null = null;

  try {
    context = await createCaptureContext();
    const page = await context.newPage();

    await page.goto(fetchUrl.toString(), {
      waitUntil: "domcontentloaded",
      timeout: options.timeoutMs,
    });
    await page.waitForTimeout(options.waitMs);

    return buildCaptureResult(await captureDomData(page), token);
  } catch (error) {
    const safeError = error instanceof Error
      ? sanitizeSnapshotUrl(error.message, token)
      : "Snapshot medyasi yakalanamadi.";

    return {
      status: "failed",
      error: safeError,
    };
  } finally {
    if (context) {
      await context.close().catch(() => undefined);
    }
  }
}
