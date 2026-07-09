"use client";

// Ana panel navigasyonunu sol menude Turkce bolum basliklariyla sunar.
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookmarkCheck,
  Boxes,
  Download,
  History,
  PanelLeftClose,
  Search,
  Settings,
  ShieldCheck,
  Tags,
} from "lucide-react";
import { cn } from "@/lib/cn";

const navItems = [
  { href: "/search", label: "Reklam Ara", icon: Search },
  { href: "/saved-ads", label: "Kaydedilen Reklamlar", icon: BookmarkCheck },
  { href: "/categories", label: "Kategoriler", icon: Tags },
  { href: "/brand-watch", label: "Marka Takibi", icon: ShieldCheck },
  { href: "/saved-searches", label: "Kayıtlı Aramalar", icon: History },
  { href: "/export", label: "Excel Export", icon: Download },
  { href: "/settings/api", label: "API Ayarları", icon: Settings },
];

// Ana navigasyon menusunu aktif rota vurgusu ve daraltma davranisiyla render eder.
export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 overflow-y-auto border-r border-border bg-surface transition-[width] duration-200 lg:flex lg:flex-col",
        collapsed ? "w-[72px]" : "w-72",
      )}
    >
      <div
        className={cn(
          "flex h-16 items-center gap-3 border-b border-border",
          collapsed ? "justify-center px-2" : "px-5",
        )}
      >
        {collapsed ? (
          <button
            type="button"
            onClick={onToggle}
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-white transition hover:bg-primary-dark"
            title="Sidebar genişlet"
            aria-label="Sidebar genişlet"
          >
            <Boxes className="h-5 w-5" />
          </button>
        ) : (
          <>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-white">
              <Boxes className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-text">Meta Panel</div>
              <div className="truncate text-xs text-text-muted">Ürün ve reklam analizi</div>
            </div>
            <button
              type="button"
              onClick={onToggle}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-text-muted transition hover:bg-slate-50 hover:text-text"
              title="Sidebar küçült"
              aria-label="Sidebar küçült"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              className={cn(
                "flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                collapsed && "justify-center px-0",
                active
                  ? "bg-primary-soft text-primary"
                  : "text-text-muted hover:bg-slate-50 hover:text-text",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className={cn("truncate", collapsed && "hidden")}>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
