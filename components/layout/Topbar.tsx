"use client";

// üst çubukta sayfa bağlamını, arama alanını ve API durumunu görünür tutuyorum.
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Activity, Search, Settings } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { readLocalTokenStatus } from "@/lib/clientMetaToken";
import type { TokenStatus } from "@/types/ads";

const titles: Record<string, string> = {
  "/search": "Reklam Ara",
  "/saved-ads": "Kaydedilen Reklamlar",
  "/categories": "Kategoriler",
  "/brand-watch": "Marka Takibi",
  "/saved-searches": "Kayıtlı Aramalar",
  "/settings/api": "API Ayarları",
};

// Aktif route path'inden topbar üzerinde gösterilecek Türkçe sayfa başlığını seçer.
function resolveTitle(pathname: string) {
  return titles[pathname] ?? "Meta Panel";
}

// Üst çubukta aktif sayfa başlığını, global arama alanını ve token durumunu gösterir.
export function Topbar({ tokenStatus }: { tokenStatus: TokenStatus }) {
  const pathname = usePathname();
  const [status, setStatus] = useState(tokenStatus);
  const connected = status.source !== "missing";

  useEffect(() => {
    function syncStatus() {
      setStatus(readLocalTokenStatus());
    }

    syncStatus();
    window.addEventListener("storage", syncStatus);
    window.addEventListener("meta-panel-token-change", syncStatus);

    return () => {
      window.removeEventListener("storage", syncStatus);
      window.removeEventListener("meta-panel-token-change", syncStatus);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 flex min-h-16 items-center gap-4 border-b border-border bg-surface/95 px-4 backdrop-blur lg:px-6">
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-lg font-semibold text-text">{resolveTitle(pathname)}</h1>
        <div className="mt-0.5 flex items-center gap-2 text-xs text-text-muted">
          <Activity className="h-3.5 w-3.5" />
          <span>Aktif filtre özeti sayfa içinde gösterilir</span>
        </div>
      </div>
      <div className="hidden w-full max-w-sm items-center gap-2 rounded-lg border border-border bg-slate-50 px-3 md:flex">
        <Search className="h-4 w-4 text-text-muted" />
        <Input
          aria-label="Global arama"
          placeholder="Sayfa, marka veya etiket ara"
          className="h-9 border-0 bg-transparent px-0 shadow-none focus:ring-0"
        />
      </div>
      <Badge tone={connected ? "green" : "red"}>{status.label}</Badge>
      <ButtonLink
        href="/settings/api"
        variant="secondary"
        size="icon"
        aria-label="API ayarları"
        title="API ayarları"
      >
        <Settings className="h-4 w-4" />
      </ButtonLink>
    </header>
  );
}
