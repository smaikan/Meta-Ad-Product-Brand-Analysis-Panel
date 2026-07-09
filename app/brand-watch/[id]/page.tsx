import { notFound } from "next/navigation";
import { BrandWatchDetailClient } from "@/components/brand-watch/BrandWatchDetailClient";
import { prisma } from "@/lib/db";
import { parseJsonArray } from "@/lib/json";

export default async function BrandWatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const item = await prisma.brandWatchItem.findUnique({ where: { id } });

  if (!item) {
    notFound();
  }

  return (
    <BrandWatchDetailClient
      brandName={item.brandName}
      pageIds={parseJsonArray<string>(item.pageIdsJson)}
      countries={parseJsonArray<string>(item.countriesJson)}
      categories={parseJsonArray<string>(item.categoriesJson)}
      notes={item.notes}
    />
  );
}
