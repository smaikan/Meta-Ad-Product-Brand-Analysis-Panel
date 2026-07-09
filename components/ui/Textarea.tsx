// çok satırlı metin girişini panelin ortak form stiliyle sunuyorum.
import type { TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

// Ortak textarea stilini tüm not ve açıklama alanlarında aynı görsel dilde kullanıma açar.
export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "min-h-24 w-full resize-none rounded-lg border border-border bg-white px-3 py-2 text-sm text-text outline-none transition focus:border-primary focus:ring-3 focus:ring-primary/15 disabled:bg-slate-100",
        className,
      )}
      {...props}
    />
  );
}
