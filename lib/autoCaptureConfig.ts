// Arama kartlari icin otomatik preview yakalama ayarlarini tek yerde tutar.
export const autoCaptureConfig = {
  enabled: false,
  batchSize: 30,
  concurrency: 30,
  maxItems: 50,
  requestTimeoutMs: 14000,
} as const;
