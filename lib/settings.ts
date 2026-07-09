import type { TokenStatus } from "@/types/ads";

export async function getTokenStatus(): Promise<TokenStatus> {
  return {
    source: "missing",
    label: "Access Token tanımlı değil",
    hasLocalToken: false,
    maskedToken: null,
    lastTestResult: null,
    lastSuccessAt: null,
  };
}
