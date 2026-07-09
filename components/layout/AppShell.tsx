// sayfaları ortak sidebar ve topbar düzeni içinde sarmalıyorum.
import type { ReactNode } from "react";
import { AppShellClient } from "@/components/layout/AppShellClient";
import { getTokenStatus } from "@/lib/settings";

// Server tarafında token durumunu alır ve sayfaları ortak uygulama kabuğu içinde gösterir.
export async function AppShell({ children }: { children: ReactNode }) {
  const tokenStatus = await getTokenStatus();

  return <AppShellClient tokenStatus={tokenStatus}>{children}</AppShellClient>;
}
