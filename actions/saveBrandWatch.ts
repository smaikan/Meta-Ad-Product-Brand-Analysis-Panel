"use server";

// Marka takibi kayitlarini ve reklam modalindan gelen satici takip aksiyonunu yonetir.
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { parseJsonArray, splitCommaList } from "@/lib/json";

function brandWatchHref(id: string) {
  return `/brand-watch/${id}`;
}

// Page ID zaten takipteyse modal acildiginda marka detay linkini dondurur.
export async function getBrandWatchHrefFromAdAction(input: { pageId: string | null }) {
  const pageId = input.pageId?.trim();

  if (!pageId) {
    return { ok: false, href: null };
  }

  const items = await prisma.brandWatchItem.findMany();
  const existing = items.find((item) => parseJsonArray<string>(item.pageIdsJson).includes(pageId));

  return {
    ok: Boolean(existing),
    href: existing ? brandWatchHref(existing.id) : null,
  };
}

// Marka takibi kartindaki marka, Page ID, ulke, kategori ve not alanlarini kaydeder.
export async function saveBrandWatchAction(input: {
  id?: string;
  brandName: string;
  pageIdsText: string;
  countriesText?: string;
  categoriesText?: string;
  notes?: string;
}) {
  const brandName = input.brandName.trim();
  const pageIds = splitCommaList(input.pageIdsText);

  if (!brandName) {
    return { ok: false, message: "Marka adi bos olamaz." };
  }

  if (pageIds.length === 0) {
    return { ok: false, message: "En az bir Page ID gir." };
  }

  const data = {
    brandName,
    pageIdsJson: JSON.stringify(pageIds),
    countriesJson: JSON.stringify(splitCommaList(input.countriesText ?? "")),
    categoriesJson: JSON.stringify(splitCommaList(input.categoriesText ?? "")),
    notes: input.notes?.trim() || null,
  };

  if (input.id) {
    const updated = await prisma.brandWatchItem.update({ where: { id: input.id }, data });
    revalidatePath("/brand-watch");
    revalidatePath(brandWatchHref(updated.id));

    return {
      ok: true,
      message: "Marka takibi kaydedildi.",
      brandWatchId: updated.id,
      href: brandWatchHref(updated.id),
    };
  }

  const created = await prisma.brandWatchItem.create({ data });
  revalidatePath("/brand-watch");
  revalidatePath(brandWatchHref(created.id));

  return {
    ok: true,
    message: "Marka takibi kaydedildi.",
    brandWatchId: created.id,
    href: brandWatchHref(created.id),
  };
}

// Secilen marka takibi kaydini siler ve liste ekranini yeniden dogrulatir.
export async function deleteBrandWatchAction(id: string) {
  await prisma.brandWatchItem.delete({ where: { id } });
  revalidatePath("/brand-watch");
  revalidatePath(brandWatchHref(id));

  return { ok: true, message: "Marka takibi silindi." };
}

// Reklam modalindan gelen sayfa bilgisini kullanarak saticiyi/markayi takip listesine ekler.
export async function followBrandFromAdAction(input: {
  brandName: string | null;
  pageId: string | null;
  country?: string | null;
  categories?: string[];
}) {
  const brandName = input.brandName?.trim();
  const pageId = input.pageId?.trim();

  if (!brandName) {
    return { ok: false, message: "Marka adi bulunamadi." };
  }

  if (!pageId) {
    return { ok: false, message: "Page ID olmadigi icin marka takibe alinamadi." };
  }

  const existingItems = await prisma.brandWatchItem.findMany();
  const existing = existingItems.find((item) => parseJsonArray<string>(item.pageIdsJson).includes(pageId));

  if (existing) {
    const pageIds = Array.from(new Set([...parseJsonArray<string>(existing.pageIdsJson), pageId]));
    const countries = Array.from(
      new Set([...parseJsonArray<string>(existing.countriesJson), ...splitCommaList(input.country ?? "")]),
    ).filter(Boolean);
    const categories = Array.from(
      new Set([...parseJsonArray<string>(existing.categoriesJson), ...(input.categories ?? [])]),
    ).filter(Boolean);

    await prisma.brandWatchItem.update({
      where: { id: existing.id },
      data: {
        brandName: existing.brandName || brandName,
        pageIdsJson: JSON.stringify(pageIds),
        countriesJson: JSON.stringify(countries),
        categoriesJson: JSON.stringify(categories),
      },
    });

    revalidatePath("/brand-watch");
    revalidatePath(brandWatchHref(existing.id));

    return {
      ok: true,
      message: "Bu marka zaten takipte, bilgiler guncellendi.",
      brandWatchId: existing.id,
      href: brandWatchHref(existing.id),
    };
  }

  const created = await prisma.brandWatchItem.create({
    data: {
      brandName,
      pageIdsJson: JSON.stringify([pageId]),
      countriesJson: JSON.stringify(splitCommaList(input.country ?? "")),
      categoriesJson: JSON.stringify(input.categories ?? []),
      notes: null,
    },
  });

  revalidatePath("/brand-watch");
  revalidatePath(brandWatchHref(created.id));

  return {
    ok: true,
    message: "Satici marka takibine eklendi.",
    brandWatchId: created.id,
    href: brandWatchHref(created.id),
  };
}
