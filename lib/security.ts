// token ve gizli değerlerin kullanıcıya, loglara veya exportlara sızmasını engelleyen yardımcıları topluyorum.
const sensitiveKeyPattern = /(access[_-]?token|token|app[_-]?secret|client[_-]?secret)/i;

// Token'ın tamamını göstermeden baş ve son karakterlerini bırakır; boş değerlerde null döndürür.
export function maskToken(token: string | null | undefined): string | null {
  const trimmed = token?.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.length <= 10) {
    return "••••••";
  }

  return `${trimmed.slice(0, 4)}••••••${trimmed.slice(-4)}`;
}

// URL içindeki access token ve benzeri hassas query parametrelerini temizleyerek güvenli saklama değeri üretir.
export function sanitizeUrl(value: string, token?: string | null): string {
  let sanitized = token ? value.replaceAll(token, "[redacted]") : value;

  try {
    const url = new URL(sanitized);
    for (const key of Array.from(url.searchParams.keys())) {
      if (sensitiveKeyPattern.test(key)) {
        url.searchParams.delete(key);
      }
    }
    sanitized = url.toString();
  } catch {
    sanitized = sanitized.replace(/([?&](?:access_token|token)=)[^&\s]+/gi, "$1[redacted]");
  }

  return sanitized;
}

// Meta'dan gelen ham JSON'u derinlemesine dolaşır ve token içerebilecek alanları kaydetmeden önce redakte eder.
export function sanitizeMetaPayload<T>(value: T, token?: string | null): T {
  if (typeof value === "string") {
    return sanitizeUrl(value, token) as T;
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeMetaPayload(item, token)) as T;
  }

  if (value && typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, nestedValue] of Object.entries(value as Record<string, unknown>)) {
      output[key] = sensitiveKeyPattern.test(key)
        ? "[redacted]"
        : sanitizeMetaPayload(nestedValue, token);
    }
    return output as T;
  }

  return value;
}
