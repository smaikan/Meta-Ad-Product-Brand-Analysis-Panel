// Reklam karti ve modalinda tekrar eden medya, tarih ve platform metinlerini tek yerde toplar.
import type { SearchResultAd } from "@/types/ads";

const platformLabels: Record<string, string> = {
  FACEBOOK: "Facebook",
  INSTAGRAM: "Instagram",
  MESSENGER: "Messenger",
  AUDIENCE_NETWORK: "Audience Network",
  THREADS: "Threads",
  WHATSAPP: "WhatsApp",
  OCULUS: "Oculus",
};

// Meta disi veya hatali platform adlarini baloncuklarda gostermeden temizler.
export function visiblePublisherPlatforms(platforms: string[]) {
  return platforms
    .map((platform) => platform.trim().toUpperCase())
    .filter((platform) => platform in platformLabels)
    .map((platform) => platformLabels[platform]);
}

// Meta endpointinden gelen media_type degerini kullaniciya okunur etikete cevirir.
export function formatEndpointMediaType(mediaType: string | null | undefined) {
  const normalized = mediaType?.trim().toUpperCase();

  if (normalized === "VIDEO") {
    return "Video";
  }

  if (normalized === "IMAGE") {
    return "Görsel";
  }

  if (normalized === "MEME") {
    return "Meme";
  }

  if (normalized === "IMAGE_AND_MEME") {
    return "Görsel/Meme";
  }

  if (normalized === "NONE") {
    return "Medya yok";
  }

  return "Medya tipi yok";
}

// Reklam medya etiketini sadece Meta endpointinden gelen media_type alanindan okur.
export function getAdMediaType(ad: SearchResultAd) {
  return formatEndpointMediaType(ad.mediaType);
}

// Tarihi kisa Turkce bicimde gosterir; gecersiz tarihleri kirici olmadan gizler.
export function formatShortDate(value: string | null | undefined) {
  if (!value) {
    return "Veri yok";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Veri yok";
  }

  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

// Bitis tarihi yok ama reklam aktifse kullaniciya veri yok yerine yayin devam ediyor bilgisini verir.
export function formatDeliveryEndDate(value: string | null | undefined, isActive: boolean) {
  if (!value && isActive) {
    return "Devam ediyor";
  }

  return formatShortDate(value);
}
