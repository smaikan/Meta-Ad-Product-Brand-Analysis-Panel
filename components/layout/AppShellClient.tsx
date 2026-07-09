"use client";

// aktif rota bilgisinden başlık üretip uygulama kabuğunu istemci tarafında tamamlıyorum.
import { useEffect, useState, type ReactNode } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import type { TokenStatus } from "@/types/ads";

// Sidebar ve topbar düzeninin istemci tarafındaki daraltma ve mobil state'ini yönetir.
export function AppShellClient({
  children,
  tokenStatus,
}: {
  children: ReactNode;
  tokenStatus: TokenStatus;
}) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setCollapsed(window.localStorage.getItem("meta-panel-sidebar") === "collapsed");
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  // Sidebar daraltma durumunu tersine çevirir ve mobil menü açıksa kapatarak layout'u dengede tutar.
  function toggleSidebar() {
    setCollapsed((current) => {
      const next = !current;
      if (typeof window !== "undefined") {
        window.localStorage.setItem("meta-panel-sidebar", next ? "collapsed" : "expanded");
      }
      return next;
    });
  }

  return (
    <div className="flex min-h-screen bg-bg text-text">
      <Sidebar collapsed={collapsed} onToggle={toggleSidebar} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar tokenStatus={tokenStatus} />
        <main className="flex-1 px-3 py-4 lg:px-4">{children}</main>
      </div>
    </div>
  );
}
