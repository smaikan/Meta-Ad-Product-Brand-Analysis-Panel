// Meta snapshot önizlemesini güvenli HTML ve URL kurallarıyla hazırlıyorum.
import { sanitizeUrl } from "@/lib/security";
import { buildSnapshotOpenPath } from "@/lib/snapshotLinks";
import { buildServerSnapshotUrl, parseAllowedSnapshotUrl } from "@/lib/snapshotUrl";

export { parseAllowedSnapshotUrl };

// Fallback HTML içinde kullanıcıdan gelen metni güvenli biçimde yazdırmak için özel karakterleri escape eder.
function htmlEscape(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Temiz public snapshot URL'sine token'ı sadece server tarafındaki fetch veya redirect için ekler.
export function buildServerFetchSnapshotUrl(publicUrl: URL, token: string | null): URL {
  return buildServerSnapshotUrl(publicUrl, token);
}

// Meta HTML'ini scriptlerden, inline eventlerden ve token izlerinden arındırıp HTML fallback için hazırlar.
export function sanitizePreviewHtml(html: string, sourceUrl: URL, token: string | null): string {
  let sanitized = html;

  if (token) {
    sanitized = sanitized.replaceAll(token, "[redacted]");
  }

  sanitized = sanitized
    .replace(/([?&](?:access_token|token)=)[^"'&\s<>]+/gi, "$1[redacted]")
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, "")
    .replace(/\son[a-z]+\s*=\s*'[^']*'/gi, "");

  const base = `<base href="${htmlEscape(sourceUrl.origin)}/" target="_blank">`;
  const style = `
    <style>
      body { margin: 0; font-family: Arial, sans-serif; background: #f6f8fb; color: #111827; }
      img, video { max-width: 100%; height: auto; }
      a { color: #1877f2; }
      .meta-panel-preview-banner {
        position: sticky; top: 0; z-index: 99999; padding: 10px 14px;
        background: #e7f0ff; border-bottom: 1px solid #dde3ee;
        color: #0e5fd8; font-size: 13px; font-weight: 600;
      }
    </style>
  `;
  const banner =
    '<div class="meta-panel-preview-banner">Reklam Önizleme: scriptler kapalı, token içeren parametreler temizlendi.</div>';

  if (/<head[^>]*>/i.test(sanitized)) {
    sanitized = sanitized.replace(/<head[^>]*>/i, (match) => `${match}${base}${style}`);
  } else {
    sanitized = `${base}${style}${sanitized}`;
  }

  if (/<body[^>]*>/i.test(sanitized)) {
    sanitized = sanitized.replace(/<body[^>]*>/i, (match) => `${match}${banner}`);
  } else {
    sanitized = `${banner}${sanitized}`;
  }

  return sanitized;
}

// Önizleme üretilemediğinde açıklama ve güvenli Meta üzerinde aç bağlantısı veren basit HTML döndürür.
export function previewFallbackHtml(message: string, url?: string | null): string {
  const safeUrl = url ? sanitizeUrl(url) : null;
  const safeOpenPath = safeUrl ? buildSnapshotOpenPath(safeUrl) : null;
  const link = safeUrl
    ? `<a href="${htmlEscape(safeOpenPath ?? safeUrl)}" target="_blank" rel="noreferrer">Meta üzerinde aç</a>`
    : "";

  return `<!doctype html>
  <html lang="tr">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #f6f8fb; color: #111827; font-family: Arial, sans-serif; }
        main { max-width: 560px; padding: 24px; text-align: center; }
        p { color: #6b7280; line-height: 1.55; }
        a { color: #1877f2; font-weight: 700; }
      </style>
    </head>
    <body>
      <main>
        <h1>Önizleme gösterilemedi</h1>
        <p>${htmlEscape(message)}</p>
        ${link}
      </main>
    </body>
  </html>`;
}
