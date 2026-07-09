// snapshot bağlantılarını token taşımadan uygulama içi güvenli açma route'una çeviriyorum.
export function buildSnapshotOpenPath(snapshotUrl: string): string {
  return `/api/preview/open?url=${encodeURIComponent(snapshotUrl)}`;
}
