// kaydedilen reklamlar sayfasını DTO'ya çevrilmiş kayıtlarla dolduruyorum.
import { SavedAdsClient } from "@/components/saved-ads/SavedAdsClient";
import { prisma } from "@/lib/db";
import { toSavedAdDto } from "@/lib/savedAds";

// Kaydedilen reklamları tarih sırasına göre okuyup UI'ın beklediği DTO formatına dönüştürür.
export default async function SavedAdsPage() {
  const savedAds = await prisma.savedAd.findMany({
    orderBy: { savedAt: "desc" },
  });

  return <SavedAdsClient initialAds={savedAds.map(toSavedAdDto)} />;
}
