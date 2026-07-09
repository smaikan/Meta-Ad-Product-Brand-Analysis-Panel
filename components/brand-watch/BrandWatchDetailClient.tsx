"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { searchBrandWatchAdsAction } from "@/actions/searchBrandWatchAds";
import { AdGrid } from "@/components/ads/AdGrid";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { readLocalMetaToken } from "@/lib/clientMetaToken";
import type { SearchResultAd } from "@/types/ads";

export function BrandWatchDetailClient({
  brandName,
  pageIds,
  countries,
  categories,
  notes,
}: {
  brandName: string;
  pageIds: string[];
  countries: string[];
  categories: string[];
  notes: string | null;
}) {
  const [ads, setAds] = useState<SearchResultAd[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const accessToken = readLocalMetaToken();
    if (!accessToken) {
      const frame = window.requestAnimationFrame(() => {
        setMessage("Meta access token bulunamadı. API Ayarları ekranından Access Token gir.");
      });

      return () => window.cancelAnimationFrame(frame);
    }

    startTransition(async () => {
      const result = await searchBrandWatchAdsAction({
        pageIds,
        countries,
        accessToken,
      });
      setAds(result.ads);
      setMessage(result.message);
    });
  }, [countries, pageIds]);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/brand-watch"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-white text-text-muted hover:text-primary"
            aria-label="Marka takibine dön"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold text-text">{brandName}</h1>
            <p className="text-sm text-text-muted">Meta Ad Library Page ID araması</p>
          </div>
        </div>
        <Badge tone="blue">{isPending ? "Yükleniyor" : `${ads.length} reklam`}</Badge>
      </div>

      <Card className="grid gap-3 p-4">
        <div className="flex flex-wrap gap-1">
          {pageIds.map((pageId) => (
            <Badge key={pageId}>Page ID: {pageId}</Badge>
          ))}
          {(countries.length > 0 ? countries : ["TR"]).map((country) => (
            <Badge key={country} tone="blue">
              {country}
            </Badge>
          ))}
          {categories.map((category) => (
            <Badge key={category} tone="green">
              {category}
            </Badge>
          ))}
        </div>
        {notes ? <p className="text-sm text-text-muted">{notes}</p> : null}
      </Card>

      {message ? (
        <div className="rounded-lg border border-warning/30 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {message}
        </div>
      ) : null}

      <AdGrid ads={ads} message={message ?? "Bu marka için reklam bulunamadı."} searched />
    </div>
  );
}
