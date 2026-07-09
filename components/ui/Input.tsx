// tek satırlı giriş alanlarını ortak form diliyle yeniden kullanılır kılıyorum.
import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

// Ortak input stilini metin, tarih ve diğer tek satırlı form alanlarında kullanıma sunar.
export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-text outline-none transition focus:border-primary focus:ring-3 focus:ring-primary/15 disabled:bg-slate-100",
        className,
      )}
      {...props}
    />
  );
}
