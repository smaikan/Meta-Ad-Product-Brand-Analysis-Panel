"use client";

// kayıtlı aramaları okunabilir filtre özetleriyle kullanıcıya sunuyorum.
import Link from "next/link";
import { useState, useTransition } from "react";
import { Play, Save, Trash2 } from "lucide-react";
import { deleteSavedSearchAction, saveSavedSearchAction } from "@/actions/savedSearch";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { activeStatusOptions, adTypeOptions, languageOptions, mediaTypeOptions } from "@/lib/constants";
import type { SavedSearch } from "@prisma/client";

// DB'de string olarak saklanan JSON listelerini yönetim ekranında okunabilir metne çevirir.
function jsonList(value: string | null) {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
}

// Kayıtlı aramaları listeler, düzenleme formunu yönetir ve silme/kaydetme aksiyonlarını bağlar.
export function SavedSearchesClient({ initialSearches }: { initialSearches: SavedSearch[] }) {
  const [searches, setSearches] = useState(initialSearches);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [form, setForm] = useState({
    name: "",
    countriesText: "TR",
    languagesText: "",
    platformsText: "facebook, instagram",
    includeWordsText: "",
    excludeWordsText: "",
    adType: "ALL",
    mediaType: "ALL",
    activeStatus: "ACTIVE",
    dateMin: "",
    dateMax: "",
  });

  // Kayıtlı arama formunu oluşturma veya güncelleme için server action'a yollar.
  function save() {
    setMessage(null);
    startTransition(async () => {
      const result = await saveSavedSearchAction(form);
      setMessage(result.message);
      if (result.ok) {
        window.location.reload();
      }
    });
  }

  // Seçilen kayıtlı aramayı siler ve yerel listeyi işlem sonucuna göre yeniler.
  function remove(id: string) {
    startTransition(async () => {
      const result = await deleteSavedSearchAction(id);
      setMessage(result.message);
      setSearches((current) => current.filter((search) => search.id !== id));
    });
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[380px_1fr]">
      <Card className="h-fit p-4">
        <h2 className="mb-4 font-semibold text-text">Yeni Kayıtlı Arama</h2>
        <div className="grid gap-3">
          <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Arama adı" />
          <Input value={form.countriesText} onChange={(event) => setForm({ ...form, countriesText: event.target.value })} placeholder="Ülkeler: TR, US" />
          <Input value={form.languagesText} onChange={(event) => setForm({ ...form, languagesText: event.target.value })} placeholder="Diller: tr, en" />
          <Input value={form.platformsText} onChange={(event) => setForm({ ...form, platformsText: event.target.value })} placeholder="Platformlar" />
          <Textarea value={form.includeWordsText} onChange={(event) => setForm({ ...form, includeWordsText: event.target.value })} placeholder="Include kelimeler" />
          <Textarea value={form.excludeWordsText} onChange={(event) => setForm({ ...form, excludeWordsText: event.target.value })} placeholder="Exclude kelimeler" />
          <Select value={form.adType} onChange={(event) => setForm({ ...form, adType: event.target.value })}>
            {adTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Select value={form.mediaType} onChange={(event) => setForm({ ...form, mediaType: event.target.value })}>
            {mediaTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Select value={form.activeStatus} onChange={(event) => setForm({ ...form, activeStatus: event.target.value })}>
            {activeStatusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-2 gap-2">
            <Input type="date" value={form.dateMin} onChange={(event) => setForm({ ...form, dateMin: event.target.value })} />
            <Input type="date" value={form.dateMax} onChange={(event) => setForm({ ...form, dateMax: event.target.value })} />
          </div>
          <Button type="button" onClick={save} disabled={isPending} leftIcon={<Save className="h-4 w-4" />}>
            Kaydet
          </Button>
          {message ? <div className="text-sm text-text-muted">{message}</div> : null}
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {searches.map((search) => (
          <Card key={search.id} className="grid min-h-72 gap-3 p-4">
            <div>
              <h2 className="line-clamp-1 font-semibold text-text">{search.name}</h2>
              <p className="mt-1 text-sm text-text-muted">
                {search.activeStatus} · {search.mediaType} · {search.adType}
              </p>
            </div>
            <div className="flex flex-wrap gap-1">
              {jsonList(search.countriesJson).map((country) => (
                <Badge key={country} tone="blue">
                  {country}
                </Badge>
              ))}
              {jsonList(search.languagesJson).map((language) => {
                const label = languageOptions.find((option) => option.value === language)?.label ?? language;
                return (
                  <Badge key={language} tone="green">
                    {label}
                  </Badge>
                );
              })}
              {jsonList(search.platformsJson).map((platform) => (
                <Badge key={platform}>{platform}</Badge>
              ))}
              {jsonList(search.includeWordsJson).map((word) => (
                <Badge key={word} tone="green">
                  {word}
                </Badge>
              ))}
            </div>
            <div className="mt-auto grid grid-cols-2 gap-2">
              <Link
                href={`/search?savedSearchId=${search.id}`}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-primary bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-dark"
              >
                <Play className="h-4 w-4" />
                Uygula
              </Link>
              <Button type="button" variant="danger" onClick={() => remove(search.id)} disabled={isPending} leftIcon={<Trash2 className="h-4 w-4" />}>
                Sil
              </Button>
            </div>
          </Card>
        ))}
        {searches.length === 0 ? (
          <Card className="flex min-h-72 items-center justify-center border-dashed text-sm text-text-muted">
            Kayıtlı arama yok.
          </Card>
        ) : null}
      </div>
    </div>
  );
}
