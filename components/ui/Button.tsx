// buton ve link aksiyonlarını ortak varyantlarla tutarlı biçimde çiziyorum.
import type { ButtonHTMLAttributes, AnchorHTMLAttributes, ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "success";
type ButtonSize = "sm" | "md" | "lg" | "icon";

const variants: Record<ButtonVariant, string> = {
  primary: "border-primary bg-primary text-white hover:bg-primary-dark",
  secondary: "border-border bg-surface text-text hover:border-primary hover:text-primary",
  ghost: "border-transparent bg-transparent text-text-muted hover:bg-primary-soft hover:text-primary",
  danger: "border-danger bg-danger text-white hover:bg-red-700",
  success: "border-success bg-success text-white hover:bg-green-700",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-sm",
  md: "h-10 px-4 text-sm",
  lg: "h-11 px-5 text-base",
  icon: "h-10 w-10 p-0",
};

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & CommonProps;
type ButtonLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> &
  CommonProps & {
    href: string;
  };

const baseClass =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60";

// Buton varyant, boyut ve ikonlarını tek bileşende birleştirerek aksiyonları tutarlı çizer.
export function Button({
  className,
  variant = "primary",
  size = "md",
  leftIcon,
  rightIcon,
  children,
  ...props
}: ButtonProps) {
  return (
    <button className={cn(baseClass, variants[variant], sizes[size], className)} {...props}>
      {leftIcon}
      {children}
      {rightIcon}
    </button>
  );
}

// Link davranışını buton görünümüyle birleştirir ve dış/iç navigasyon aksiyonlarını aynı tasarımla sunar.
export function ButtonLink({
  className,
  variant = "primary",
  size = "md",
  leftIcon,
  rightIcon,
  children,
  href,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={cn(baseClass, variants[variant], sizes[size], className)}
      href={href}
      {...props}
    >
      {leftIcon}
      {children}
      {rightIcon}
    </Link>
  );
}
