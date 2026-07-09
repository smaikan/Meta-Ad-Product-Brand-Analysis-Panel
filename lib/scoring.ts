// reklamları araştırma sinyallerine göre basit ve açıklanabilir bir skorla değerlendiriyorum.
export type ScoreInput = {
  rating?: number | null;
  activeDurationDays?: number | null;
  platformCount?: number;
  categoryCount?: number;
  hasBody?: boolean;
  hasTitle?: boolean;
};

// Puan, aktiflik süresi, platform sayısı ve içerik varlığından 0-100 arası araştırma skoru üretir.
export function calculateSystemScore(input: ScoreInput): number {
  let score = 0;

  if (input.rating) {
    score += input.rating * 5;
  }

  const days = input.activeDurationDays ?? 0;
  if (days >= 30) {
    score += 25;
  } else if (days >= 15) {
    score += 18;
  } else if (days >= 4) {
    score += 10;
  } else if (days > 0) {
    score += 5;
  }

  score += Math.min(input.platformCount ?? 0, 4) * 4;
  score += Math.min(input.categoryCount ?? 0, 3) * 3;

  if (input.hasBody) {
    score += 4;
  }

  if (input.hasTitle) {
    score += 3;
  }

  return Math.min(100, Math.max(0, Math.round(score)));
}

// Sayısal sistem skorunu kartlarda hızlı okunacak Türkçe güç etiketine dönüştürür.
export function scoreLabel(score: number): string {
  if (score >= 80) {
    return "Çok güçlü";
  }

  if (score >= 60) {
    return "Güçlü";
  }

  if (score >= 35) {
    return "İzlemeye değer";
  }

  return "Zayıf sinyal";
}

// Skora göre Badge bileşeninin kullanacağı renk tonunu seçer ve görsel önceliği tutarlı kılar.
export function scoreTone(score: number): "green" | "blue" | "amber" | "gray" {
  if (score >= 80) {
    return "green";
  }

  if (score >= 60) {
    return "blue";
  }

  if (score >= 35) {
    return "amber";
  }

  return "gray";
}
