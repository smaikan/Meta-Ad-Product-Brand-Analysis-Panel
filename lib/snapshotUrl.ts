// Meta snapshot URL'lerini doğrulama, token ekleme ve sanitize etme yardımcılarını topluyorum.
const allowedSnapshotHosts = new Set([
  "facebook.com",
  "www.facebook.com",
  "m.facebook.com",
  "fb.com",
  "www.fb.com",
]);

const sensitiveSnapshotParams = new Set(["access_token", "token", "__cft__", "__tn__", "fbclid"]);

// Verilen değerin izinli Meta/Facebook hostuna ait geçerli bir URL olup olmadığını kontrol eder.
export function parseAllowedSnapshotUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    return allowedSnapshotHosts.has(url.hostname) ? url : null;
  } catch {
    return null;
  }
}

// Snapshot URL'sinden client'a veya DB'ye taşınmaması gereken token ve takip parametrelerini çıkarır.
export function sanitizeSnapshotUrl(value: string, token?: string | null): string {
  let sanitized = token ? value.replaceAll(token, "[redacted]") : value;

  try {
    const url = new URL(sanitized);
    for (const key of Array.from(url.searchParams.keys())) {
      if (sensitiveSnapshotParams.has(key.toLocaleLowerCase("tr-TR"))) {
        url.searchParams.delete(key);
      }
    }
    sanitized = url.toString();
  } catch {
    sanitized = sanitized.replace(
      /([?&](?:access_token|token|__cft__|__tn__|fbclid)=)[^&\s"'<>]+/gi,
      "$1[redacted]",
    );
  }

  return sanitized;
}

// Server tarafında screenshot/capture yaparken temiz URL'ye access token'ı sadece memory içinde ekler.
export function buildServerSnapshotUrl(publicUrl: URL, token: string | null): URL {
  const fetchUrl = new URL(publicUrl.toString());

  if (token && !fetchUrl.searchParams.has("access_token")) {
    fetchUrl.searchParams.set("access_token", token);
  }

  return fetchUrl;
}

// Yakalanan medya URL'lerini DB'ye yazmadan önce hassas query parametrelerinden arındırır.
export function sanitizeCapturedMediaUrl(value: string | null | undefined, token?: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) {
    return null;
  }

  if (!/^https?:\/\//i.test(trimmed) && !trimmed.startsWith("data:image/")) {
    return null;
  }

  return sanitizeSnapshotUrl(trimmed, token);
}
