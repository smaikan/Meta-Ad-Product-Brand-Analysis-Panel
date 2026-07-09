"use client";

// kullanıcıya birden fazla ürün kategorisini kontrollü biçimde seçtiriyorum.
import type { AdCategoryOption } from "@/types/ads";

// Kategori listesini checkbox benzeri çoklu seçim UI'ı olarak render eder ve seçimi üst bileşene bildirir.
export function CategoryMultiSelect({
  categories,
  value,
  onChange,
}: {
  categories: AdCategoryOption[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  // Seçilen kategori id'sini mevcut listeden ekleyip çıkararak çoklu seçim state'ini günceller.
  function toggle(id: string) {
    onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
  }

  return (
    <div className="grid gap-2 rounded-lg border border-border bg-white p-2 sm:grid-cols-2">
      {categories.map((category) => (
        <label
          key={category.id}
          className="flex min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-primary-soft"
        >
          <input
            type="checkbox"
            checked={value.includes(category.id)}
            onChange={() => toggle(category.id)}
            className="h-4 w-4 rounded border-border text-primary"
          />
          <span className="truncate text-text">{category.name}</span>
        </label>
      ))}
    </div>
  );
}
