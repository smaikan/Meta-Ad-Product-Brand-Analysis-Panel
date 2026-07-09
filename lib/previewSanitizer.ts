// Yakalanan preview metni ve HTML'ini saklama/render öncesi sadeleştirip güvenli hale getiriyorum.
import { sanitizeCapturedMediaUrl, sanitizeSnapshotUrl } from "@/lib/snapshotUrl";

const maxTextLength = 6000;
const maxHtmlLength = 12000;

// Görünür metni fazla boşluklardan arındırır ve DB/UI için makul uzunlukta tutar.
export function sanitizePreviewText(value: string | null | undefined): string | null {
  const normalized = value?.replace(/\s+/g, " ").trim();
  if (!normalized) {
    return null;
  }

  return normalized.slice(0, maxTextLength);
}

// Yakalanan HTML'den script, style, iframe ve inline eventleri çıkarır; token parametrelerini redakte eder.
export function sanitizePreviewHtmlForStorage(html: string | null | undefined, token?: string | null): string | null {
  const trimmed = html?.trim();
  if (!trimmed) {
    return null;
  }

  const sanitized = sanitizeSnapshotUrl(trimmed, token)
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
    .replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, "")
    .replace(/\son[a-z]+\s*=\s*'[^']*'/gi, "")
    .replace(/\s(?:src|href)\s*=\s*"javascript:[^"]*"/gi, "")
    .replace(/\s(?:src|href)\s*=\s*'javascript:[^']*'/gi, "");

  return sanitized.slice(0, maxHtmlLength);
}

// Medya URL listesindeki hassas parametreleri temizler ve boş/geçersiz değerleri çıkarır.
export function sanitizePreviewMediaUrls(values: Array<string | null | undefined>, token?: string | null): string[] {
  return Array.from(
    new Set(values.map((value) => sanitizeCapturedMediaUrl(value, token)).filter((value): value is string => Boolean(value))),
  );
}
