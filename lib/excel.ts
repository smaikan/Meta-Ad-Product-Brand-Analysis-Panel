// kaydedilen reklamları analiz edilebilir Excel çalışma kitabına dönüştürüyorum.
import ExcelJS from "exceljs";
import type { SavedAd } from "@prisma/client";
import { parseJsonArray } from "@/lib/json";

// Dizi alanlarını Excel hücresinde okunabilir tek satır metne çevirmek için virgülle birleştirir.
function csv(values: string[]): string {
  return values.filter(Boolean).join(", ");
}

// Kaydedilen reklamlar için ana sheet ve özet sheet'ler içeren ExcelJS çalışma kitabı oluşturur.
export async function buildSavedAdsWorkbook(savedAds: SavedAd[]) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Meta Panel";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Saved Ads");
  sheet.columns = [
    { header: "Library Ad ID", key: "libraryAdId", width: 24 },
    { header: "Page ID", key: "pageId", width: 18 },
    { header: "Page Name", key: "pageName", width: 28 },
    { header: "Country", key: "country", width: 14 },
    { header: "Matched Categories", key: "matchedCategories", width: 28 },
    { header: "Search Keyword", key: "searchKeyword", width: 22 },
    { header: "Creative Body", key: "creativeBody", width: 46 },
    { header: "Creative Title", key: "creativeTitle", width: 34 },
    { header: "Creative Description", key: "creativeDescription", width: 42 },
    { header: "Creative Caption", key: "creativeCaption", width: 28 },
    { header: "Platforms", key: "platforms", width: 22 },
    { header: "Delivery Start Time", key: "deliveryStartTime", width: 22 },
    { header: "Delivery Stop Time", key: "deliveryStopTime", width: 22 },
    { header: "Active Duration Days", key: "activeDurationDays", width: 20 },
    { header: "Is Active", key: "isActive", width: 12 },
    { header: "User Rating", key: "rating", width: 14 },
    { header: "Note", key: "note", width: 36 },
    { header: "Tags", key: "tags", width: 24 },
    { header: "Snapshot URL", key: "snapshotUrl", width: 48 },
    { header: "Saved At", key: "savedAt", width: 22 },
  ];

  for (const ad of savedAds) {
    sheet.addRow({
      libraryAdId: ad.libraryAdId,
      pageId: ad.pageId ?? "",
      pageName: ad.pageName ?? "",
      country: ad.country ?? "",
      matchedCategories: csv(parseJsonArray(ad.matchedCategoriesJson)),
      searchKeyword: ad.searchKeyword ?? "",
      creativeBody: ad.creativeBody ?? "",
      creativeTitle: ad.creativeTitle ?? "",
      creativeDescription: ad.creativeDescription ?? "",
      creativeCaption: ad.creativeCaption ?? "",
      platforms: csv(parseJsonArray(ad.publisherPlatformsJson)),
      deliveryStartTime: ad.deliveryStartTime?.toISOString() ?? "",
      deliveryStopTime: ad.deliveryStopTime?.toISOString() ?? "",
      activeDurationDays: ad.activeDurationDays ?? "",
      isActive: ad.isActive ? "Evet" : "Hayır",
      rating: ad.rating ?? "",
      note: ad.note ?? "",
      tags: csv(parseJsonArray(ad.tagsJson)),
      snapshotUrl: ad.snapshotUrl ?? "",
      savedAt: ad.savedAt.toISOString(),
    });
  }

  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1877F2" },
  };
  sheet.views = [{ state: "frozen", ySplit: 1 }];

  return workbook;
}
