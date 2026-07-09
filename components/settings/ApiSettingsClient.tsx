"use client";

import { useEffect, useState, useTransition } from "react";
import { CheckCircle2, Eye, EyeOff, PlugZap, Save, Trash2 } from "lucide-react";
import { testApiConnectionAction } from "@/actions/updateApiSettings";
import {
  readLocalMetaToken,
  readLocalTokenStatus,
  removeLocalMetaToken,
  saveLocalMetaToken,
  saveLocalTokenTestResult,
} from "@/lib/clientMetaToken";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import type { TokenStatus } from "@/types/ads";

function formatDate(value: string | null) {
  if (!value) {
    return "Veri yok";
  }

  return new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function ApiSettingsClient({ initialStatus }: { initialStatus: TokenStatus }) {
  const [status, setStatus] = useState(initialStatus);
  const [token, setToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setStatus(readLocalTokenStatus());
      setToken(readLocalMetaToken() ?? "");
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  function refreshStatus() {
    setStatus(readLocalTokenStatus());
  }

  function saveToken() {
    const trimmed = token.trim();
    if (!trimmed) {
      setMessage("Token alanı boş olamaz.");
      return;
    }

    saveLocalMetaToken(trimmed);
    refreshStatus();
    setMessage("Token localStorage içine kaydedildi. DB veya .env kullanılmaz.");
  }

  function clearToken() {
    removeLocalMetaToken();
    setToken("");
    refreshStatus();
    setMessage("Access Token silindi.");
  }

  function testConnection() {
    setMessage(null);
    const activeToken = readLocalMetaToken();

    startTransition(async () => {
      const result = await testApiConnectionAction(activeToken ?? "");
      saveLocalTokenTestResult(result.message, result.ok);
      refreshStatus();
      setMessage(result.message);
    });
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-5">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-text">Meta Access Token</h2>
              <p className="mt-1 text-sm text-text-muted">
                Token yalnızca bu tarayıcının localStorage alanında tutulur; veritabanına veya .env dosyasına yazılmaz.
              </p>
            </div>
            <Badge tone={status.source === "missing" ? "red" : "green"}>{status.label}</Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-5">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-lg border border-border bg-slate-50 p-4">
              <div className="text-xs font-medium uppercase text-text-muted">Aktif token</div>
              <div className="mt-2 text-lg font-semibold text-text">
                {status.maskedToken ?? "Tanımlı değil"}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-slate-50 p-4">
              <div className="text-xs font-medium uppercase text-text-muted">Son test</div>
              <div className="mt-2 line-clamp-2 text-sm font-medium text-text">
                {status.lastTestResult ?? "Veri yok"}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-slate-50 p-4">
              <div className="text-xs font-medium uppercase text-text-muted">Son başarılı bağlantı</div>
              <div className="mt-2 text-sm font-medium text-text">{formatDate(status.lastSuccessAt)}</div>
            </div>
          </div>

          <div className="grid gap-2">
            <label className="text-sm font-medium text-text" htmlFor="meta-token">
              Local access token
            </label>
            <div className="grid gap-2 md:grid-cols-[1fr_auto_auto_auto]">
              <Input
                id="meta-token"
                type={showToken ? "text" : "password"}
                value={token}
                onChange={(event) => setToken(event.target.value)}
                placeholder="Meta access token"
                autoComplete="off"
              />
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowToken((value) => !value)}
                leftIcon={showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              >
                {showToken ? "Gizle" : "Göster"}
              </Button>
              <Button
                type="button"
                onClick={saveToken}
                disabled={isPending}
                leftIcon={<Save className="h-4 w-4" />}
              >
                Güncelle
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={clearToken}
                disabled={isPending || !status.hasLocalToken}
                leftIcon={<Trash2 className="h-4 w-4" />}
              >
                Sil
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={testConnection}
              disabled={isPending || !status.hasLocalToken}
              leftIcon={<PlugZap className="h-4 w-4" />}
            >
              Token test et
            </Button>
            {message ? (
              <span className="inline-flex items-center gap-2 text-sm text-text-muted">
                <CheckCircle2 className="h-4 w-4 text-success" />
                {message}
              </span>
            ) : null}
            <span className="text-sm text-text-muted">
              LocalStorage tarayıcıya özeldir; farklı tarayıcıda token tekrar girilmelidir.
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
