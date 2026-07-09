"use client";

// reklam kaydetme aksiyonunu puan ve not girişiyle birlikte tetikliyorum.
import { useState, useTransition } from "react";
import { BookmarkPlus, Save } from "lucide-react";
import { saveAdAction } from "@/actions/saveAd";
import { RatingInput } from "@/components/ads/RatingInput";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import type { SearchResultAd } from "@/types/ads";

// Kaydetme formundaki virgüllü etiket metnini temiz ve boşluksuz diziye dönüştürür.
function splitTags(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

// Arama kartındaki reklam kaydetme formunu, kompakt görünümü ve server action mesajını yönetir.
export function SaveAdButton({
  ad,
  compact = false,
  onSaved,
}: {
  ad: SearchResultAd;
  compact?: boolean;
  onSaved?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState("");
  const [note, setNote] = useState("");
  const [tags, setTags] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Reklamı puan, not ve etiket bilgileriyle birlikte server action üzerinden kaydeder.
  function onSave() {
    setMessage(null);
    startTransition(async () => {
      const result = await saveAdAction({
        ad,
        rating: rating ? Number(rating) : null,
        note,
        tags: splitTags(tags),
      });
      setMessage(result.message);
      if (result.ok) {
        setOpen(false);
        onSaved?.();
      }
    });
  }

  return (
    <>
      <Button
        type="button"
        onClick={() => setOpen(true)}
        leftIcon={<BookmarkPlus className="h-4 w-4" />}
        size={compact ? "sm" : "md"}
        className="w-full"
      >
        Kaydet
      </Button>

      <Modal open={open} title={ad.pageName ?? "Reklamı kaydet"} onClose={() => setOpen(false)}>
        <div className="grid gap-4 p-5">
          <div className="rounded-lg border border-border bg-slate-50 p-4">
            <div className="line-clamp-1 text-sm font-semibold text-text">
              {ad.creativeTitle ?? ad.pageName ?? "Reklam"}
            </div>
            <p className="mt-2 line-clamp-3 text-sm text-text-muted">
              {ad.creativeBody ?? "Reklam metni yok"}
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-[120px_1fr]">
            <label className="grid gap-1 text-sm font-medium text-text">
              Puan
              <RatingInput value={rating} onChange={setRating} />
            </label>
            <label className="grid gap-1 text-sm font-medium text-text">
              Etiketler
              <Input
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                placeholder="kazanan, incelenecek, test"
                aria-label="Etiketler"
              />
            </label>
          </div>

          <label className="grid gap-1 text-sm font-medium text-text">
            Not / yorum
            <Textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Bu reklam hakkında not ekle"
              aria-label="Not / yorum"
              className="min-h-32"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {message ? <span className="text-sm text-success">{message}</span> : <span />}
            <Button
              type="button"
              onClick={onSave}
              disabled={isPending}
              leftIcon={<Save className="h-4 w-4" />}
            >
              {isPending ? "Kaydediliyor" : "Kaydı Tamamla"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
