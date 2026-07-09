// kategori yönetimi sayfasını aktif kategori kayıtlarıyla besliyorum.
import { CategoryManagerClient } from "@/components/categories/CategoryManagerClient";
import { prisma } from "@/lib/db";
import { toCategoryOption } from "@/lib/categoryMatcher";

// Aktif ve pasif kategorileri Prisma üzerinden okuyup kategori yönetimi bileşenine aktarır.
export default async function CategoriesPage() {
  const categories = await prisma.adCategory.findMany({
    orderBy: [{ parentCategory: "asc" }, { name: "asc" }],
  });

  return (
    <CategoryManagerClient
      initialCategories={categories.map((category) => ({
        ...toCategoryOption(category),
        isActive: category.isActive,
      }))}
    />
  );
}
