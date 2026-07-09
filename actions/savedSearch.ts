"use server";

// kullanıcının filtre setlerini kayıtlı arama olarak saklıyorum.
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { searchFiltersToSavedSearchData } from "@/lib/searchFilters";
import { splitCommaList } from "@/lib/json";
import type { SearchFilters } from "@/types/ads";

// Arama ekranındaki mevcut filtre setini kullanıcı adıyla yeni kayıtlı arama olarak saklar.
export async function saveCurrentSearchAction(input: {
  name: string;
  filters: SearchFilters;
}) {
  const name = input.name.trim();
  if (!name) {
    return { ok: false, message: "Kayıtlı arama adı boş olamaz." };
  }

  await prisma.savedSearch.create({
    data: {
      name,
      ...searchFiltersToSavedSearchData(input.filters),
    },
  });

  revalidatePath("/saved-searches");
  return { ok: true, message: "Arama kaydedildi." };
}

// Kayıtlı arama yönetim formundan gelen veriyi create veya update akışıyla kalıcı hale getirir.
export async function saveSavedSearchAction(input: {
  id?: string;
  name: string;
  selectedCategoryIdsText?: string;
  countriesText?: string;
  languagesText?: string;
  platformsText?: string;
  includeWordsText?: string;
  excludeWordsText?: string;
  adType: string;
  mediaType: string;
  activeStatus: string;
  dateMin?: string;
  dateMax?: string;
}) {
  const name = input.name.trim();
  if (!name) {
    return { ok: false, message: "Kayıtlı arama adı boş olamaz." };
  }

  const data = {
    name,
    selectedCategoriesJson: JSON.stringify(splitCommaList(input.selectedCategoryIdsText ?? "")),
    countriesJson: JSON.stringify(splitCommaList(input.countriesText ?? "")),
    languagesJson: JSON.stringify(splitCommaList(input.languagesText ?? "")),
    platformsJson: JSON.stringify(splitCommaList(input.platformsText ?? "")),
    includeWordsJson: JSON.stringify(splitCommaList(input.includeWordsText ?? "")),
    excludeWordsJson: JSON.stringify(splitCommaList(input.excludeWordsText ?? "")),
    adType: input.adType || "ALL",
    mediaType: input.mediaType || "ALL",
    activeStatus: input.activeStatus || "ACTIVE",
    dateMin: input.dateMin ? new Date(input.dateMin) : null,
    dateMax: input.dateMax ? new Date(input.dateMax) : null,
  };

  if (input.id) {
    await prisma.savedSearch.update({ where: { id: input.id }, data });
  } else {
    await prisma.savedSearch.create({ data });
  }

  revalidatePath("/saved-searches");
  revalidatePath("/search");

  return { ok: true, message: "Kayıtlı arama kaydedildi." };
}

// Seçilen kayıtlı aramayı siler ve kayıtlı aramalar sayfasını yeniden doğrulatır.
export async function deleteSavedSearchAction(id: string) {
  await prisma.savedSearch.delete({ where: { id } });
  revalidatePath("/saved-searches");

  return { ok: true, message: "Kayıtlı arama silindi." };
}
