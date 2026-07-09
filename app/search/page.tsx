// reklam arama sayfasını aktif kategoriler ve arama çalışma alanıyla kuruyorum.
import { SearchWorkspace } from "@/components/ads/SearchWorkspace";
import { prisma } from "@/lib/db";
import { toCategoryOption } from "@/lib/categoryMatcher";
import { savedSearchToFilters } from "@/lib/searchFilters";

// Arama sayfası için aktif kategorileri ve isteğe bağlı kayıtlı arama filtresini hazırlayıp çalışma alanını açar.
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ savedSearchId?: string }>;
}) {
  const params = await searchParams;
  const categories = await prisma.adCategory.findMany({
    where: { isActive: true },
    orderBy: [{ parentCategory: "asc" }, { name: "asc" }],
  });
  const savedSearch = params.savedSearchId
    ? await prisma.savedSearch.findUnique({ where: { id: params.savedSearchId } })
    : null;

  return (
    <SearchWorkspace
      categories={categories.map(toCategoryOption)}
      initialFilters={savedSearchToFilters(savedSearch)}
    />
  );
}
