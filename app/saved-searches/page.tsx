// kayıtlı aramalar sayfasını son kaydedilen filtre setleriyle hazırlıyorum.
import { SavedSearchesClient } from "@/components/saved-searches/SavedSearchesClient";
import { prisma } from "@/lib/db";

// Kayıtlı aramaları en güncel sıralamayla okuyup yönetim ekranına aktarır.
export default async function SavedSearchesPage() {
  const searches = await prisma.savedSearch.findMany({
    orderBy: { updatedAt: "desc" },
  });

  return <SavedSearchesClient initialSearches={searches} />;
}
