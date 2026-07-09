// API ayarları sayfasına mevcut token durumunu server tarafında hazırlıyorum.
import { ApiSettingsClient } from "@/components/settings/ApiSettingsClient";
import { getTokenStatus } from "@/lib/settings";

// API Ayarları ekranı için token durumunu server tarafında çözer ve istemci bileşenine verir.
export default async function ApiSettingsPage() {
  const status = await getTokenStatus();

  return <ApiSettingsClient initialStatus={status} />;
}
