"use server";

// kategori formundan gelen anahtar kelime ve hariç tutma listelerini veritabanına yazıyorum.
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { splitCommaList } from "@/lib/json";

// Kategori formundan gelen ad, üst kategori ve keyword listelerini create veya update olarak kaydeder.
export async function saveCategoryAction(input: {
  id?: string;
  name: string;
  parentCategory?: string;
  includeKeywordsText: string;
  excludeKeywordsText?: string;
  isActive: boolean;
}) {
  const name = input.name.trim();
  const includeKeywords = splitCommaList(input.includeKeywordsText);

  if (!name) {
    return { ok: false, message: "Kategori adı boş olamaz." };
  }

  if (includeKeywords.length === 0) {
    return { ok: false, message: "En az bir include keyword gir." };
  }

  const data = {
    name,
    parentCategory: input.parentCategory?.trim() || null,
    includeKeywordsJson: JSON.stringify(includeKeywords),
    excludeKeywordsJson: JSON.stringify(splitCommaList(input.excludeKeywordsText ?? "")),
    isActive: input.isActive,
  };

  if (input.id) {
    await prisma.adCategory.update({ where: { id: input.id }, data });
  } else {
    await prisma.adCategory.create({ data });
  }

  revalidatePath("/categories");
  revalidatePath("/search");

  return { ok: true, message: "Kategori kaydedildi." };
}

// Seçilen kategoriyi kalıcı olarak siler ve kategori ile arama sayfalarını yeniletir.
export async function deleteCategoryAction(id: string) {
  await prisma.adCategory.delete({ where: { id } });
  revalidatePath("/categories");
  revalidatePath("/search");

  return { ok: true, message: "Kategori silindi." };
}

// Kategori aktiflik durumunu değiştirir ve arama ekranındaki seçeneklerin güncellenmesini sağlar.
export async function toggleCategoryAction(id: string, isActive: boolean) {
  await prisma.adCategory.update({
    where: { id },
    data: { isActive },
  });
  revalidatePath("/categories");
  revalidatePath("/search");

  return { ok: true, message: isActive ? "Kategori aktif edildi." : "Kategori pasif edildi." };
}
