// JSON alanlarını güvenli biçimde okuyup tekrar yazmak için küçük yardımcılar sağlıyorum.
export function parseJsonArray<T = string>(value: string | null | undefined): T[] {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

// String listesini trimleyip boşları atar ve aynı değerin tekrar görünmesini önlemek için tekilleştirir.
export function uniqueStrings(values: Array<string | null | undefined>): string[] {
  return Array.from(
    new Set(
      values
        .map((value) => value?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  );
}

// Virgülle yazılmış form metnini temiz string dizisine çevirir; etiket, ülke ve keyword girişlerinde kullanılır.
export function splitCommaList(value: string): string[] {
  return uniqueStrings(value.split(/[,;\n]/));
}
