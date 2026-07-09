"use client";

// Reklam modalindan saticiyi takip listesine ekler ve marka reklam sayfasina gecis verir.
import { useEffect, useState, useTransition } from "react";
import { ArrowUpRight, ShieldPlus } from "lucide-react";
import { followBrandFromAdAction, getBrandWatchHrefFromAdAction } from "@/actions/saveBrandWatch";
import { Button, ButtonLink } from "@/components/ui/Button";
import type { SearchResultAd } from "@/types/ads";

export function BrandWatchButton({ ad, compact = false }: { ad: SearchResultAd; compact?: boolean }) {
  const [message, setMessage] = useState<string | null>(null);
  const [sellerPageHref, setSellerPageHref] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let active = true;

    async function resolveSellerPage() {
      const result = await getBrandWatchHrefFromAdAction({ pageId: ad.pageId }).catch(() => null);

      if (active && result?.href) {
        setSellerPageHref(result.href);
      }
    }

    resolveSellerPage();

    return () => {
      active = false;
    };
  }, [ad.pageId]);

  function followBrand() {
    setMessage(null);
    startTransition(async () => {
      const result = await followBrandFromAdAction({
        brandName: ad.pageName,
        pageId: ad.pageId,
        country: ad.country,
        categories: ad.matchedCategories,
      });

      setMessage(result.message);
      setSellerPageHref(result.href ?? null);
    });
  }

  return (
    <div className="grid gap-2">
      <Button
        type="button"
        variant="secondary"
        size={compact ? "sm" : "md"}
        onClick={followBrand}
        disabled={isPending || !ad.pageId}
        leftIcon={<ShieldPlus className="h-4 w-4" />}
        className="w-full"
      >
        {isPending ? "Takibe aliniyor" : "Saticiyi Takibe Al"}
      </Button>

      {sellerPageHref ? (
        <ButtonLink
          href={sellerPageHref}
          variant="primary"
          size={compact ? "sm" : "md"}
          rightIcon={<ArrowUpRight className="h-4 w-4" />}
          className="w-full"
        >
          Saticinin Sayfasina Git
        </ButtonLink>
      ) : null}

      {message ? <div className="text-xs text-text-muted">{message}</div> : null}
    </div>
  );
}
