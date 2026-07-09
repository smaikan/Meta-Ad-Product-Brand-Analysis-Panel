"use client";

// Meta reklam aramasi icin kategori, ulke, platform ve keyword filtrelerini toplar.
import { useState, type KeyboardEvent } from "react";
import { Plus, Search, X } from "lucide-react";
import { CategoryMultiSelect } from "@/components/categories/CategoryMultiSelect";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import {
  activeStatusOptions,
  adTypeOptions,
  countryOptions,
  languageOptions,
  mediaTypeOptions,
  platformOptions,
} from "@/lib/constants";
import { splitCommaList } from "@/lib/json";
import type { AdCategoryOption, SearchFilters } from "@/types/ads";

// Platform gibi coklu secim dizilerinde secili degeri ekleyip cikarir.
function toggle(value: string[], item: string) {
  return value.includes(item) ? value.filter((entry) => entry !== item) : [...value, item];
}

// Keyword listesini form state'inde saklanan virgullu string formuna cevirir.
function serializeKeywords(keywords: string[]) {
  return keywords.join(", ");
}

// Include ve exclude keyword alanlarini silinebilir etiketler olarak yonetir.
function KeywordTagInput({
  label,
  value,
  onChange,
  placeholder,
  tone = "blue",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  tone?: "blue" | "red";
}) {
  const [draft, setDraft] = useState("");
  const tags = splitCommaList(value);
  const toneClass =
    tone === "red"
      ? "border-danger/30 bg-red-50 text-danger"
      : "border-primary/25 bg-primary-soft text-primary";

  function addKeywords(rawValue = draft) {
    const nextItems = splitCommaList(rawValue);
    if (nextItems.length === 0) {
      return;
    }

    const nextTags = [...tags, ...nextItems].filter((item, index, items) => items.indexOf(item) === index);
    onChange(serializeKeywords(nextTags));
    setDraft("");
  }

  function removeKeyword(keyword: string) {
    onChange(serializeKeywords(tags.filter((tag) => tag !== keyword)));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addKeywords();
    }

    if (event.key === "Backspace" && !draft && tags.length > 0) {
      removeKeyword(tags[tags.length - 1]);
    }
  }

  return (
    <section className="grid gap-2 rounded-lg border border-border bg-white p-3 shadow-sm">
      <div className="text-sm font-semibold text-text">{label}</div>
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => addKeywords()}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Ekle
        </Button>
      </div>
      {tags.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span
              key={tag}
              className={`inline-flex max-w-full items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${toneClass}`}
            >
              <span className="truncate">{tag}</span>
              <button
                type="button"
                onClick={() => removeKeyword(tag)}
                className="inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-white/80"
                aria-label={`${tag} keyword sil`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      ) : null}
    </section>
  );
}

// Reklam arama parametrelerini form kontrolleriyle toplar ve ust bilesene SearchFilters olarak bildirir.
export function AdFilters({
  categories,
  filters,
  loading,
  onChange,
  onSubmit,
}: {
  categories: AdCategoryOption[];
  filters: SearchFilters;
  loading: boolean;
  onChange: (filters: SearchFilters) => void;
  onSubmit: () => void;
}) {
  // Tek bir filtre alanini degistirirken SearchFilters nesnesinin geri kalanini korur.
  function set<K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) {
    onChange({ ...filters, [key]: value });
  }

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <section className="grid gap-2">
        <div className="text-sm font-semibold text-text">Kategoriler</div>
        <CategoryMultiSelect
          categories={categories}
          value={filters.selectedCategoryIds}
          onChange={(value) => set("selectedCategoryIds", value)}
        />
      </section>

      <section className="grid gap-2">
        <div className="text-sm font-semibold text-text">Ülkeler</div>
        <div className="grid gap-2 rounded-lg border border-border bg-white p-2">
          {countryOptions.map((country) => (
            <label key={country.code} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-primary-soft">
              <input
                type="checkbox"
                checked={filters.countries.includes(country.code)}
                onChange={() => set("countries", toggle(filters.countries, country.code))}
                className="h-4 w-4 rounded border-border text-primary"
              />
              {country.label}
            </label>
          ))}
        </div>
      </section>

      <section className="grid gap-2">
        <div className="text-sm font-semibold text-text">Diller</div>
        <div className="grid gap-2 rounded-lg border border-border bg-white p-2">
          {languageOptions.map((language) => (
            <label key={language.value} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-primary-soft">
              <input
                type="checkbox"
                checked={filters.languages.includes(language.value)}
                onChange={() => set("languages", toggle(filters.languages, language.value))}
                className="h-4 w-4 rounded border-border text-primary"
              />
              {language.label}
            </label>
          ))}
        </div>
      </section>

      <section className="grid gap-2">
        <div className="text-sm font-semibold text-text">Platformlar</div>
        <div className="grid gap-2 rounded-lg border border-border bg-white p-2">
          {platformOptions.map((platform) => (
            <label key={platform.value} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-primary-soft">
              <input
                type="checkbox"
                checked={filters.platforms.includes(platform.value)}
                onChange={() => set("platforms", toggle(filters.platforms, platform.value))}
                className="h-4 w-4 rounded border-border text-primary"
              />
              {platform.label}
            </label>
          ))}
        </div>
      </section>

      <section className="grid gap-3">
        <label className="grid gap-1 text-sm font-medium text-text">
          Medya tipi
          <Select value={filters.mediaType} onChange={(event) => set("mediaType", event.target.value)}>
            {mediaTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </label>
        <label className="grid gap-1 text-sm font-medium text-text">
          Aktiflik
          <Select value={filters.activeStatus} onChange={(event) => set("activeStatus", event.target.value)}>
            {activeStatusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </label>
        <label className="grid gap-1 text-sm font-medium text-text">
          Reklam tipi
          <Select value={filters.adType} onChange={(event) => set("adType", event.target.value)}>
            {adTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <span className="text-xs font-normal leading-5 text-text-muted">
            Satılabilir ürün araştırması için Tüm reklamlar önerilir. Özel seçenekler Meta&apos;nın finans, konut,
            istihdam veya politik reklam kategorisi filtresidir; ürün kategorisi değildir.
          </span>
        </label>
        <label className="grid gap-1 text-sm font-medium text-text">
          Limit
          <Select value={String(filters.limit)} onChange={(event) => set("limit", Number(event.target.value))}>
            {[12, 24, 50].map((limit) => (
              <option key={limit} value={limit}>
                {limit}
              </option>
            ))}
          </Select>
        </label>
      </section>

      <section className="grid gap-3">
        <label className="grid gap-1 text-sm font-medium text-text">
          Başlangıç tarihi
          <Input type="date" value={filters.dateMin} onChange={(event) => set("dateMin", event.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-medium text-text">
          Bitiş tarihi
          <Input type="date" value={filters.dateMax} onChange={(event) => set("dateMax", event.target.value)} />
        </label>
      </section>

      <section className="grid gap-3">
        <KeywordTagInput
          label="Include keyword"
          value={filters.includeKeyword}
          onChange={(value) => set("includeKeyword", value)}
          placeholder="Örn. ayakkabı"
        />
        <KeywordTagInput
          label="Exclude keyword"
          value={filters.excludeKeyword}
          onChange={(value) => set("excludeKeyword", value)}
          placeholder="Örn. dizi"
          tone="red"
        />
      </section>

      <Button type="submit" disabled={loading} leftIcon={<Search className="h-4 w-4" />}>
        {loading ? "Aranıyor" : "Reklam Ara"}
      </Button>
    </form>
  );
}
