"use client";

// 10 üzerinden puan seçimini tek ve anlaşılır bir kontrol olarak sunuyorum.
import { Select } from "@/components/ui/Select";

// Kullanıcıya 10 üzerinden manuel puan seçimi için standart select kontrolü sunar.
export function RatingInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Select aria-label="Puan" value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">Puan yok</option>
      {Array.from({ length: 10 }, (_, index) => index + 1).map((rating) => (
        <option key={rating} value={rating}>
          {rating}/10
        </option>
      ))}
    </Select>
  );
}
