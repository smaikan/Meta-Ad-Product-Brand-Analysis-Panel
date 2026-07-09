// reklamın aktif kaldığı süreyi ve araştırma sinyali etiketini hesaplıyorum.
const MS_PER_DAY = 1000 * 60 * 60 * 24;

// Başlangıç ve bitiş tarihinden gün farkını hesaplar; bitiş yoksa bugüne kadar aktif kabul eder.
export function calculateActiveDurationDays(
  startTime: string | Date | null | undefined,
  stopTime?: string | Date | null,
): number | null {
  if (!startTime) {
    return null;
  }

  const start = new Date(startTime);
  if (Number.isNaN(start.getTime())) {
    return null;
  }

  const stop = stopTime ? new Date(stopTime) : new Date();
  if (Number.isNaN(stop.getTime())) {
    return null;
  }

  return Math.max(0, Math.ceil((stop.getTime() - start.getTime()) / MS_PER_DAY));
}

// Aktiflik gün sayısını ürün araştırmasında anlaşılır sinyal seviyesine çevirir.
export function getActivityLabel(days: number | null): string {
  if (days === null) {
    return "Veri yok";
  }

  if (days <= 3) {
    return "Yeni test";
  }

  if (days <= 14) {
    return "Orta süreli";
  }

  if (days <= 30) {
    return "Güçlü sinyal";
  }

  return "Çok güçlü sinyal";
}

// Bitiş tarihi yoksa reklamı aktif kabul eder; geçmiş bitiş tarihi varsa pasif olarak işaretler.
export function isAdActive(stopTime?: string | Date | null): boolean {
  if (!stopTime) {
    return true;
  }

  const stop = new Date(stopTime);
  return Number.isNaN(stop.getTime()) ? true : stop.getTime() > Date.now();
}
