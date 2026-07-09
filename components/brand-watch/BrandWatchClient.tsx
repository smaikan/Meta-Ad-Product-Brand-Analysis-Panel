"use client";

// Takip edilen markaları sade kartlar halinde gösterir ve düzenlemeyi kart içinde yapar.
import { useState, useTransition } from "react";
import { Edit3, Save, Trash2, X } from "lucide-react";
import { deleteBrandWatchAction, saveBrandWatchAction } from "@/actions/saveBrandWatch";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";

export type BrandWatchDto = {
  id: string;
  brandName: string;
  pageIds: string[];
  countries: string[];
  categories: string[];
  notes: string | null;
  updatedAt: string;
};

type BrandForm = {
  id: string;
  brandName: string;
  pageIdsText: string;
  countriesText: string;
  categoriesText: string;
  notes: string;
};

// Marka takip kaydını kart içi form state'ine dönüştürür.
function toForm(item: BrandWatchDto): BrandForm {
  return {
    id: item.id,
    brandName: item.brandName,
    pageIdsText: item.pageIds.join(", "),
    countriesText: item.countries.join(", "),
    categoriesText: item.categories.join(", "),
    notes: item.notes ?? "",
  };
}

export function BrandWatchClient({ initialItems }: { initialItems: BrandWatchDto[] }) {
  const [items, setItems] = useState(initialItems);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<BrandForm | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Seçilen marka kartını düzenleme moduna geçirir.
  function edit(item: BrandWatchDto) {
    setMessage(null);
    setEditingId(item.id);
    setForm(toForm(item));
  }

  // Kart içindeki düzenleme formunu kapatır.
  function cancelEdit() {
    setEditingId(null);
    setForm(null);
  }

  // Marka takip kartındaki alanları kaydeder ve sayfayı güncel veriyle yeniler.
  function save() {
    if (!form) {
      return;
    }

    setMessage(null);
    startTransition(async () => {
      const result = await saveBrandWatchAction(form);
      setMessage(result.message);

      if (result.ok) {
        window.location.reload();
      }
    });
  }

  // Marka takip kaydını siler ve kartı listeden kaldırır.
  function remove(id: string) {
    setMessage(null);
    startTransition(async () => {
      const result = await deleteBrandWatchAction(id);
      setMessage(result.message);

      if (result.ok) {
        setItems((current) => current.filter((item) => item.id !== id));
      }
    });
  }

  if (items.length === 0) {
    return (
      <Card className="flex min-h-80 items-center justify-center border-dashed p-6 text-center text-sm text-text-muted">
        Marka takibi kaydı yok. Reklam detayından satıcıyı takibe alınca burada görünür.
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => {
        const isEditing = editingId === item.id && form;

        return (
          <Card key={item.id} className="grid min-h-64 gap-3 p-4">
            {isEditing ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-semibold text-text">Marka Takibi Düzenle</h2>
                  <Button type="button" variant="ghost" size="icon" onClick={cancelEdit} aria-label="Düzenlemeyi kapat">
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid gap-3">
                  <Input
                    value={form.brandName}
                    onChange={(event) => setForm({ ...form, brandName: event.target.value })}
                    placeholder="Marka adı"
                  />
                  <Textarea
                    value={form.pageIdsText}
                    onChange={(event) => setForm({ ...form, pageIdsText: event.target.value })}
                    placeholder="Facebook Page ID listesi"
                  />
                  <Input
                    value={form.countriesText}
                    onChange={(event) => setForm({ ...form, countriesText: event.target.value })}
                    placeholder="Ülkeler: TR, US, GB"
                  />
                  <Input
                    value={form.categoriesText}
                    onChange={(event) => setForm({ ...form, categoriesText: event.target.value })}
                    placeholder="Kategoriler"
                  />
                  <Textarea
                    value={form.notes}
                    onChange={(event) => setForm({ ...form, notes: event.target.value })}
                    placeholder="Not"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Button type="button" onClick={save} disabled={isPending} leftIcon={<Save className="h-4 w-4" />}>
                      Kaydet
                    </Button>
                    <Button type="button" variant="secondary" onClick={cancelEdit} disabled={isPending}>
                      Vazgeç
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="min-w-0">
                  <h2 className="line-clamp-1 font-semibold text-text">{item.brandName}</h2>
                  <p className="mt-1 text-sm text-text-muted">{item.notes ?? "Not yok"}</p>
                </div>

                <div className="flex flex-wrap gap-1">
                  {item.pageIds.map((pageId) => (
                    <Badge key={pageId}>Page ID: {pageId}</Badge>
                  ))}
                  {item.countries.map((country) => (
                    <Badge key={country} tone="blue">
                      {country}
                    </Badge>
                  ))}
                  {item.categories.map((category) => (
                    <Badge key={category} tone="green">
                      {category}
                    </Badge>
                  ))}
                </div>

                <div className="mt-auto grid gap-2">
                  <ButtonLink href={`/brand-watch/${item.id}`} variant="secondary" className="w-full">
                    Reklamları Gör
                  </ButtonLink>
                  <div className="grid grid-cols-2 gap-2">
                    <Button type="button" variant="secondary" onClick={() => edit(item)} leftIcon={<Edit3 className="h-4 w-4" />}>
                      Düzenle
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      onClick={() => remove(item.id)}
                      disabled={isPending}
                      leftIcon={<Trash2 className="h-4 w-4" />}
                    >
                      Sil
                    </Button>
                  </div>
                </div>
              </>
            )}

            {message && (editingId === item.id || !editingId) ? (
              <div className="text-xs text-text-muted">{message}</div>
            ) : null}
          </Card>
        );
      })}
    </div>
  );
}
