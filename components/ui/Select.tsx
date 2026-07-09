// seçim alanlarını ortak panel görünümüyle tutarlı hale getiriyorum.
import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

// Ortak select stilini filtre ve form seçimlerinde tekrar kullanılabilir hale getirir.
export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-text outline-none transition focus:border-primary focus:ring-3 focus:ring-primary/15 disabled:bg-slate-100",
        className,
      )}
      {...props}
    />
  );
}
