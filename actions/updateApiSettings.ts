"use server";

import { testMetaConnection } from "@/lib/meta";

export async function testApiConnectionAction(token: string): Promise<{
  ok: boolean;
  message: string;
}> {
  const trimmed = token.trim();

  if (!trimmed) {
    return {
      ok: false,
      message: "Test için localStorage içinde Meta access token bulunamadı.",
    };
  }

  return testMetaConnection(trimmed);
}
