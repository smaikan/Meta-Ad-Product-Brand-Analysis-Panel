// Marka takibi sayfasina sadece kartlarin ihtiyaci olan sade veriyi hazirlar.
import { BrandWatchClient, type BrandWatchDto } from "@/components/brand-watch/BrandWatchClient";
import { prisma } from "@/lib/db";
import { parseJsonArray } from "@/lib/json";

export default async function BrandWatchPage() {
  const items = await prisma.brandWatchItem.findMany({ orderBy: { updatedAt: "desc" } });

  const dtos: BrandWatchDto[] = items.map((item) => ({
    id: item.id,
    brandName: item.brandName,
    pageIds: parseJsonArray<string>(item.pageIdsJson),
    countries: parseJsonArray<string>(item.countriesJson),
    categories: parseJsonArray<string>(item.categoriesJson),
    notes: item.notes,
    updatedAt: item.updatedAt.toISOString(),
  }));

  return <BrandWatchClient initialItems={dtos} />;
}
