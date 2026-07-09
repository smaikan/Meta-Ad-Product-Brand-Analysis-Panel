// paneldeki yüzeyleri sade kart bileşenleriyle standartlaştırıyorum.
import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

// Paneldeki ana yüzey kutusunu ortak border, zemin ve gölge kurallarıyla render eder.
export const Card = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function Card(
  { className, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn("rounded-lg border border-border bg-surface shadow-sm shadow-slate-200/60", className)}
      {...props}
    />
  );
});

// Kart içindeki başlık bölümüne tutarlı boşluk ve alt çizgi uygular.
export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("border-b border-border px-5 py-4", className)} {...props} />;
}

// Kart içeriğine standart iç boşluk vererek tekrar eden layout kodunu azaltır.
export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5", className)} {...props} />;
}
