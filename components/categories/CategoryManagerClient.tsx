"use client";

// kategori oluşturma, düzenleme ve listeleme akışını istemci tarafında yönetiyorum.
import { useMemo, useState, useTransition } from "react";
import { Edit3, Plus, Power, Save, Trash2 } from "lucide-react";
import { deleteCategoryAction, saveCategoryAction, toggleCategoryAction } from "@/actions/saveCategory";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { uniqueStrings } from "@/lib/json";
import type { AdCategoryOption } from "@/types/ads";

type CategoryForm = {
  id?: string;
  name: string;
  parentCategory: string;
  includeKeywordsText: string;
  excludeKeywordsText: string;
  isActive: boolean;
};

// Yeni kategori oluştururken formun tüm alanlarını temiz ve varsayılan değerlerle başlatır.
function emptyForm(): CategoryForm {
  return {
    name: "",
    parentCategory: "",
    includeKeywordsText: "",
    excludeKeywordsText: "",
    isActive: true,
  };
}

// Kategori yönetimi ekranında form state'ini, düzenleme modunu ve server action sonuçlarını yönetir.
export function CategoryManagerClient({
  initialCategories,
}: {
  initialCategories: Array<AdCategoryOption & { isActive: boolean }>;
}) {
  const [categories, setCategories] = useState(initialCategories);
  const [form, setForm] = useState<CategoryForm>(emptyForm());
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const parentCategories = useMemo(
    () => uniqueStrings(categories.map((category) => category.parentCategory)),
    [categories],
  );

  // Seçilen kategori kaydını düzenleme moduna alır ve JSON dizilerini virgüllü form metnine dönüştürür.
  function edit(category: AdCategoryOption & { isActive: boolean }) {
    setForm({
      id: category.id,
      name: category.name,
      parentCategory: category.parentCategory ?? "",
      includeKeywordsText: category.includeKeywords.join(", "),
      excludeKeywordsText: category.excludeKeywords.join(", "),
      isActive: category.isActive,
    });
  }

  // Kategori formunu server action'a gönderir, başarılı olursa formu sıfırlar ve sonucu kullanıcıya bildirir.
  function save() {
    setMessage(null);
    startTransition(async () => {
      const result = await saveCategoryAction(form);
      setMessage(result.message);
      if (result.ok) {
        window.location.reload();
      }
    });
  }

  // Kategori silme isteğini server action üzerinden çalıştırır ve işlem mesajını ekranda gösterir.
  function remove(id: string) {
    setMessage(null);
    startTransition(async () => {
      const result = await deleteCategoryAction(id);
      setMessage(result.message);
      if (result.ok) {
        setCategories((current) => current.filter((category) => category.id !== id));
      }
    });
  }

  // Kategori aktiflik durumunu tek tıklamayla tersine çevirir ve listeyi yeniden doğrulatır.
  function toggle(id: string, isActive: boolean) {
    startTransition(async () => {
      const result = await toggleCategoryAction(id, isActive);
      setMessage(result.message);
      setCategories((current) =>
        current.map((category) => (category.id === id ? { ...category, isActive } : category)),
      );
    });
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[380px_1fr]">
      <Card className="h-fit p-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-semibold text-text">{form.id ? "Kategori Düzenle" : "Yeni Kategori"}</h2>
          <Button type="button" variant="ghost" size="sm" onClick={() => setForm(emptyForm())}>
            Temizle
          </Button>
        </div>
        <div className="grid gap-3">
          <label className="grid gap-1 text-sm font-medium text-text">
            Kategori adı
            <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </label>
          <label className="grid gap-1 text-sm font-medium text-text">
            Üst kategori
            <Input
              value={form.parentCategory}
              onChange={(event) => setForm({ ...form, parentCategory: event.target.value })}
              list="parent-categories"
            />
            <datalist id="parent-categories">
              {parentCategories.map((parent) => (
                <option key={parent} value={parent} />
              ))}
            </datalist>
          </label>
          <label className="grid gap-1 text-sm font-medium text-text">
            Include keywordleri
            <Textarea
              value={form.includeKeywordsText}
              onChange={(event) => setForm({ ...form, includeKeywordsText: event.target.value })}
              placeholder="ayakkabı, sneaker, shoes"
            />
          </label>
          <label className="grid gap-1 text-sm font-medium text-text">
            Exclude keywordleri
            <Textarea
              value={form.excludeKeywordsText}
              onChange={(event) => setForm({ ...form, excludeKeywordsText: event.target.value })}
              placeholder="çanta, elbise"
            />
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-text">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
              className="h-4 w-4 rounded border-border text-primary"
            />
            Aktif
          </label>
          <Button type="button" onClick={save} disabled={isPending} leftIcon={<Save className="h-4 w-4" />}>
            Kaydet
          </Button>
          {message ? <div className="text-sm text-text-muted">{message}</div> : null}
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {categories.map((category) => (
          <Card key={category.id} className="grid min-h-64 gap-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="line-clamp-1 font-semibold text-text">{category.name}</h2>
                <p className="text-sm text-text-muted">{category.parentCategory ?? "Üst kategori yok"}</p>
              </div>
              <Badge tone={category.isActive ? "green" : "gray"}>
                {category.isActive ? "Aktif" : "Pasif"}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-1">
              {category.includeKeywords.slice(0, 10).map((keyword) => (
                <Badge key={keyword} tone="blue">
                  {keyword}
                </Badge>
              ))}
            </div>
            <div className="mt-auto grid grid-cols-3 gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => edit(category)} leftIcon={<Edit3 className="h-4 w-4" />}>
                Düzenle
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => toggle(category.id, !category.isActive)}
                leftIcon={<Power className="h-4 w-4" />}
              >
                {category.isActive ? "Pasif" : "Aktif"}
              </Button>
              <Button type="button" variant="danger" size="sm" onClick={() => remove(category.id)} leftIcon={<Trash2 className="h-4 w-4" />}>
                Sil
              </Button>
            </div>
          </Card>
        ))}
        <Card className="flex min-h-64 items-center justify-center border-dashed text-sm text-text-muted">
          <div className="grid justify-items-center gap-2">
            <Plus className="h-8 w-8" />
            Yeni kategori formdan eklenir
          </div>
        </Card>
      </div>
    </div>
  );
}
