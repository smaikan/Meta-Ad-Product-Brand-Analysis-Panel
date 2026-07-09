// kaydedilen reklamları Excel dosyası olarak indiren route handler'ı çalıştırıyorum.
import { NextResponse } from "next/server";
import { buildSavedAdsWorkbook } from "@/lib/excel";
import { prisma } from "@/lib/db";

// Kaydedilen reklamları veritabanından okuyup Excel çalışma kitabı olarak indirilmesi için HTTP yanıtına yazar.
export async function GET() {
  const savedAds = await prisma.savedAd.findMany({
    orderBy: { savedAt: "desc" },
  });
  const workbook = await buildSavedAdsWorkbook(savedAds);
  const buffer = await workbook.xlsx.writeBuffer();
  const fileName = `meta-panel-saved-ads-${new Date().toISOString().slice(0, 10)}.xlsx`;

  return new NextResponse(buffer as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
