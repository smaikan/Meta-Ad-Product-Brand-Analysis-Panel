// Meta snapshot sayfasindan server tarafinda guvenli gorsel uretme yardimcilarini toplar.
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { buildServerFetchSnapshotUrl } from "@/lib/preview";

type SnapshotViewport = {
  width: number;
  height: number;
};

type SnapshotReadinessOptions = {
  enabled?: boolean;
  strict?: boolean;
  timeoutMs?: number;
  pollMs?: number;
  stableChecks?: number;
  minImageWidth?: number;
  minImageHeight?: number;
};

type CaptureSnapshotInput = {
  publicUrl: URL;
  token: string | null;
  viewport: SnapshotViewport;
  waitMs: number;
  readiness?: SnapshotReadinessOptions;
  clip?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
};

type SnapshotReadinessState = {
  ready: boolean;
  hasContainer: boolean;
  hasLoadedLargeImage: boolean;
  hasVideoSignal: boolean;
  hasMeaningfulText: boolean;
  pendingLargeImages: number;
  signature: string;
  reason: string;
};

let sharedBrowserPromise: Promise<Browser> | null = null;

// Thumbnail isteklerinde her kart icin Chromium'u yeniden baslatmak yerine tek browser'i paylasir.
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

// Screenshot alinamadiginda image response bozulmasin diye ayni olcude aciklayici SVG fallback uretir.
export function snapshotFallbackSvg(input: {
  width: number;
  height: number;
  title: string;
  message: string;
  actionText?: string;
}) {
  const safeTitle = input.title
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  const safeMessage = input.message
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  const safeAction = input.actionText
    ?.replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  const cardWidth = Math.round(input.width * 0.72);
  const cardHeight = Math.round(input.height * 0.38);
  const cardX = Math.round((input.width - cardWidth) / 2);
  const cardY = Math.round((input.height - cardHeight) / 2);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${input.width}" height="${input.height}" viewBox="0 0 ${input.width} ${input.height}">
    <rect width="${input.width}" height="${input.height}" fill="#f6f8fb"/>
    <rect x="${cardX}" y="${cardY}" width="${cardWidth}" height="${cardHeight}" rx="16" fill="#ffffff" stroke="#dde3ee"/>
    <text x="${input.width / 2}" y="${cardY + cardHeight * 0.38}" text-anchor="middle" font-family="Arial" font-size="${Math.max(18, Math.round(input.width / 36))}" font-weight="700" fill="#111827">${safeTitle}</text>
    <text x="${input.width / 2}" y="${cardY + cardHeight * 0.58}" text-anchor="middle" font-family="Arial" font-size="${Math.max(13, Math.round(input.width / 54))}" fill="#6b7280">${safeMessage}</text>
    ${safeAction ? `<text x="${input.width / 2}" y="${cardY + cardHeight * 0.76}" text-anchor="middle" font-family="Arial" font-size="${Math.max(12, Math.round(input.width / 62))}" fill="#1877f2">${safeAction}</text>` : ""}
  </svg>`;
}

// Snapshot sayfasinda reklam container'i, buyuk medya ve anlamli metin hazir mi diye bakar.
async function getSnapshotReadiness(
  page: Page,
  options: {
    minImageWidth: number;
    minImageHeight: number;
  },
): Promise<SnapshotReadinessState> {
  return page.evaluate(({ minImageWidth, minImageHeight }) => {
    const selectors = ['[role="article"]', "main", "div[aria-label]", "body"];
    const containers = selectors
      .map((selector) => document.querySelector(selector))
      .filter((element): element is Element => Boolean(element))
      .map((element) => {
        const box = element.getBoundingClientRect();
        return {
          element,
          width: box.width,
          height: box.height,
          area: Math.max(0, box.width) * Math.max(0, box.height),
        };
      })
      .filter((item) => item.width >= 220 && item.height >= 180)
      .sort((first, second) => second.area - first.area);
    const container = containers[0] ?? null;
    const text = (container?.element.textContent ?? document.body?.innerText ?? "").replace(/\s+/g, " ").trim();
    const lowerText = text.toLocaleLowerCase("tr-TR");
    const normalizedText = lowerText
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\u0131/g, "i");
    const hasLoginPrompt =
      normalizedText.includes("log in") ||
      normalizedText.includes("login") ||
      normalizedText.includes("sign in") ||
      normalizedText.includes("giris yap");
    const hasUnavailableText =
      normalizedText.includes("can't be displayed") ||
      normalizedText.includes("cant be displayed") ||
      normalizedText.includes("not available") ||
      normalizedText.includes("kullanilamiyor") ||
      normalizedText.includes("kullanilamadi");
    const legacyBlockerText =
      normalizedText.includes("log in") ||
      normalizedText.includes("login") ||
      normalizedText.includes("sign in") ||
      normalizedText.includes("giris yap") ||
      normalizedText.includes("can't be displayed") ||
      normalizedText.includes("cant be displayed") ||
      normalizedText.includes("not available") ||
      normalizedText.includes("kullanilamiyor") ||
      normalizedText.includes("kullanilamadi") ||
      lowerText.includes("log in") ||
      lowerText.includes("giriş yap") ||
      lowerText.includes("giris yap") ||
      lowerText.includes("can't be displayed") ||
      lowerText.includes("kullanılamıyor") ||
      lowerText.includes("kullanilamiyor");
    const blockerText = hasUnavailableText || (hasLoginPrompt && text.length < 120) || (legacyBlockerText && text.length < 120);

    const imageStates = Array.from(document.images)
      .map((image) => {
        const box = image.getBoundingClientRect();
        const renderedWidth = Math.max(box.width, image.width, image.naturalWidth);
        const renderedHeight = Math.max(box.height, image.height, image.naturalHeight);
        const large = renderedWidth >= minImageWidth && renderedHeight >= minImageHeight;
        return {
          large,
          loaded: image.complete && image.naturalWidth > 0 && image.naturalHeight > 0,
          area: Math.max(0, renderedWidth) * Math.max(0, renderedHeight),
        };
      })
      .filter((image) => image.large);
    const loadedLargeImages = imageStates.filter((image) => image.loaded);
    const pendingLargeImages = imageStates.filter((image) => !image.loaded).length;
    const videoSignal = Array.from(document.querySelectorAll("video"))
      .map((video) => {
        const box = video.getBoundingClientRect();
        return {
          hasSource: Boolean(video.currentSrc || video.src || video.poster),
          width: Math.max(box.width, video.videoWidth, video.clientWidth),
          height: Math.max(box.height, video.videoHeight, video.clientHeight),
        };
      })
      .some((video) => video.hasSource && video.width >= minImageWidth && video.height >= minImageHeight);
    const sourceVideoSignal = Array.from(document.querySelectorAll("source")).some((source) => {
      const src = source.getAttribute("src") ?? "";
      const type = source.getAttribute("type") ?? "";
      return type.includes("video") || /\.(mp4|webm|mov)(?:$|\?)/i.test(src);
    });
    const hasVideoSignal = videoSignal || sourceVideoSignal;
    const hasMeaningfulText = text.length >= 80 && !blockerText;
    const hasLoadedLargeImage = loadedLargeImages.length > 0;
    const hasContainer = Boolean(container);
    const hasReadyMedia = hasLoadedLargeImage || hasVideoSignal;
    const textOnlyReady = hasMeaningfulText && pendingLargeImages === 0;
    const ready = hasContainer && !blockerText && (hasReadyMedia || textOnlyReady);
    const biggestImageArea = loadedLargeImages[0]?.area ?? 0;
    const signature = [
      hasContainer ? "container" : "no-container",
      hasLoadedLargeImage ? "image" : "no-image",
      hasVideoSignal ? "video" : "no-video",
      Math.round(biggestImageArea),
      Math.min(text.length, 240),
      pendingLargeImages,
    ].join("|");

    return {
      ready,
      hasContainer,
      hasLoadedLargeImage,
      hasVideoSignal,
      hasMeaningfulText,
      pendingLargeImages,
      signature,
      reason: blockerText
        ? "Meta login veya engel metni gorundu."
        : !hasContainer
          ? "Reklam container'i henuz gorunmedi."
          : pendingLargeImages > 0
            ? "Buyuk gorsel henuz yukleniyor."
            : ready
              ? "Hazir."
              : "Reklam icerigi henuz anlamli degil.",
    };
  }, options);
}

// Sabit sureye guvenmek yerine, icerik hazir ve stabil olana kadar kisa araliklarla bekler.
async function waitForSnapshotReadiness(
  page: Page,
  options: SnapshotReadinessOptions,
): Promise<SnapshotReadinessState> {
  const timeoutMs = options.timeoutMs ?? 8000;
  const pollMs = options.pollMs ?? 600;
  const stableChecks = Math.max(1, options.stableChecks ?? 2);
  const minImageWidth = options.minImageWidth ?? 180;
  const minImageHeight = options.minImageHeight ?? 120;
  const startedAt = Date.now();
  let lastState: SnapshotReadinessState | null = null;
  let stableCount = 0;

  await page.waitForLoadState("networkidle", { timeout: Math.min(2500, timeoutMs) }).catch(() => undefined);

  while (Date.now() - startedAt <= timeoutMs) {
    const state = await getSnapshotReadiness(page, { minImageWidth, minImageHeight });

    if (state.ready && lastState?.signature === state.signature) {
      stableCount += 1;
    } else if (state.ready) {
      stableCount = 1;
    } else {
      stableCount = 0;
    }

    lastState = state;

    if (state.ready && stableCount >= stableChecks) {
      return state;
    }

    await page.waitForTimeout(pollMs);
  }

  return lastState ?? {
    ready: false,
    hasContainer: false,
    hasLoadedLargeImage: false,
    hasVideoSignal: false,
    hasMeaningfulText: false,
    pendingLargeImages: 0,
    signature: "no-check",
    reason: "Hazirlik kontrolu tamamlanamadi.",
  };
}

// Meta snapshot URL'sini token'i sadece server tarafinda ekleyerek Chromium ile render eder ve PNG screenshot dondurur.
export async function captureSnapshotPng(input: CaptureSnapshotInput): Promise<Uint8Array> {
  const fetchUrl = buildServerFetchSnapshotUrl(input.publicUrl, input.token);
  const browser = await getSharedBrowser();
  let context: BrowserContext | null = null;

  try {
    context = await browser.newContext({
      viewport: input.viewport,
      deviceScaleFactor: 1,
      locale: "tr-TR",
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149 Safari/537.36",
    });
    const page = await context.newPage();
    await page.goto(fetchUrl.toString(), {
      waitUntil: "domcontentloaded",
      timeout: 35000,
    });

    if (input.readiness?.enabled) {
      const readiness = await waitForSnapshotReadiness(page, input.readiness);

      if (input.readiness.strict && !readiness.ready && !readiness.hasMeaningfulText) {
        throw new Error(`Snapshot hazir degil: ${readiness.reason}`);
      }
    }

    if (input.waitMs > 0) {
      await page.waitForTimeout(input.waitMs);
    }

    const screenshot = await page.screenshot({
      type: "png",
      fullPage: false,
      animations: "disabled",
      clip: input.clip,
    });

    await context.close();
    context = null;

    return new Uint8Array(screenshot);
  } catch (error) {
    if (context) {
      await context.close().catch(() => undefined);
    }

    throw error;
  }
}
