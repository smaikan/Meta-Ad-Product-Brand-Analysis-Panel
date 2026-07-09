"use client";

import { maskToken } from "@/lib/security";
import type { TokenStatus } from "@/types/ads";

export const LOCAL_META_ACCESS_TOKEN_KEY = "meta-panel:meta-access-token";
export const LOCAL_META_LAST_TEST_RESULT_KEY = "meta-panel:meta-last-test-result";
export const LOCAL_META_LAST_SUCCESS_AT_KEY = "meta-panel:meta-last-success-at";

export function readLocalMetaToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  const token = window.localStorage.getItem(LOCAL_META_ACCESS_TOKEN_KEY)?.trim() ?? "";
  return token || null;
}

export function saveLocalMetaToken(token: string) {
  window.localStorage.setItem(LOCAL_META_ACCESS_TOKEN_KEY, token.trim());
  window.dispatchEvent(new Event("meta-panel-token-change"));
}

export function removeLocalMetaToken() {
  window.localStorage.removeItem(LOCAL_META_ACCESS_TOKEN_KEY);
  window.dispatchEvent(new Event("meta-panel-token-change"));
}

export function readLocalTokenStatus(): TokenStatus {
  const token = readLocalMetaToken();
  const lastTestResult =
    typeof window === "undefined"
      ? null
      : window.localStorage.getItem(LOCAL_META_LAST_TEST_RESULT_KEY);
  const lastSuccessAt =
    typeof window === "undefined"
      ? null
      : window.localStorage.getItem(LOCAL_META_LAST_SUCCESS_AT_KEY);

  return {
    source: token ? "local" : "missing",
    label: token ? "Access Token aktif" : "Access Token tanımlı değil",
    hasLocalToken: Boolean(token),
    maskedToken: maskToken(token),
    lastTestResult,
    lastSuccessAt,
  };
}

export function saveLocalTokenTestResult(message: string, success: boolean) {
  window.localStorage.setItem(LOCAL_META_LAST_TEST_RESULT_KEY, message);

  if (success) {
    window.localStorage.setItem(LOCAL_META_LAST_SUCCESS_AT_KEY, new Date().toISOString());
  }

  window.dispatchEvent(new Event("meta-panel-token-change"));
}

export function buildLocalTokenHeaders(): HeadersInit {
  const token = readLocalMetaToken();

  return token ? { Authorization: `Bearer ${token}` } : {};
}
