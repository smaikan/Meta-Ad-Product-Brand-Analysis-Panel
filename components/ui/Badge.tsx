// küçük durum ve kategori etiketlerini ortak renk tonlarıyla gösteriyorum.
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type BadgeTone = "blue" | "green" | "amber" | "red" | "gray";

const tones: Record<BadgeTone, string> = {
  blue: "border-primary/20 bg-primary-soft text-primary",
  green: "border-success/20 bg-green-50 text-success",
  amber: "border-warning/25 bg-amber-50 text-amber-700",
  red: "border-danger/20 bg-red-50 text-danger",
  gray: "border-border bg-slate-50 text-text-muted",
};

// Durum, kategori ve skor etiketlerini seçilen tona göre ortak badge görünümüyle gösterir.
export function Badge({
  tone = "gray",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center rounded-full border px-2 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
