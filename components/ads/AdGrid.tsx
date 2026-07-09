"use client";

// Arama kartlarını otomatik içerik yakalamadan, snapshot screenshot thumbnail ile listeler.
import { SearchX } from "lucide-react";
import { AdCard } from "@/components/ads/AdCard";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import type { SearchResultAd } from "@/types/ads";

// Arama sonuçlarını boş durum mesajı veya alanı dolduran responsive reklam grid olarak render eder.
export function AdGrid({
  ads,
  message,
  searched = false,
  loading = false,
  invalidFiltersMessage = null,
  layout = "filtered",
}: {
  ads: SearchResultAd[];
  message?: string | null;
  searched?: boolean;
  loading?: boolean;
  invalidFiltersMessage?: string | null;
  layout?: "filtered" | "wide";
}) {
  if (ads.length === 0) {
    const title = loading
      ? "Aranıyor"
      : invalidFiltersMessage
      ? "Arama bekleniyor"
      : searched
      ? "Sonuç bulunamadı"
      : "Arama bekleniyor";

    return (
      <Card className="flex min-h-[16rem] items-center justify-center border-dashed px-4 py-6">
        <div className="grid justify-items-center gap-2 text-center">
          <SearchX className="h-8 w-8 text-text-muted" />
          <div className="text-sm font-medium text-text">{title}</div>
          <p className="max-w-lg text-sm leading-6 text-text-muted">
            {loading
              ? "Lütfen bekleyin, reklamlar aranıyor."
              : invalidFiltersMessage
              ? invalidFiltersMessage
              : searched
              ? message ??
                "Filtreleri azaltmayı, farklı ülke seçmeyi veya daha genel keyword kullanmayı dene."
              : "Filtreleri seçip Reklam Ara butonuna bastığında sonuçlar burada listelenir."}
          </p>
        </div>
      </Card>
    );
  }

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3",
        layout === "wide"
          ? "xl:grid-cols-4"
          : "lg:grid-cols-3",
      )}
    >
      {ads.map((ad) => (
        <AdCard key={ad.libraryAdId} ad={ad} />
      ))}
    </div>
  );
}
