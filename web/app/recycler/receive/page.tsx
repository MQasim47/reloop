"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { AlertTriangle, Camera, CameraOff, CheckCircle2, ScanLine, Search } from "lucide-react";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useMe, useRepo } from "@/lib/data/queries";
import type { ReceiveResult } from "@/lib/data/repository";
import { normaliseBatchCode, parseBatchQr } from "@/lib/domain/batch";
import type { Batch } from "@/lib/domain/types";
import { errorMessage } from "@/lib/i18n/errors";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardBody, PageHeader } from "@/components/ui/card";
import { CategoryIcon } from "@/components/ui/category";
import { Input, Label } from "@/components/ui/field";
import { Notice, PageSkeleton } from "@/components/ui/states";

/* Minimal typing for the Barcode Detection API (Chromium, Android). */
interface DetectedBarcode {
  rawValue: string;
}
interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<DetectedBarcode[]>;
}
type BarcodeDetectorCtor = new (opts: { formats: string[] }) => BarcodeDetectorLike;

const MAX_RECEIVED_KG = 5000;

function Scanner({ onCode, onError }: { onCode: (code: string) => void; onError: (key: "qrUnsupported" | "cameraDenied") => void }) {
  const { t } = useT();
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const Ctor = (globalThis as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
    if (!Ctor || !navigator.mediaDevices?.getUserMedia) {
      onError("qrUnsupported");
      return;
    }
    const detector = new Ctor({ formats: ["qr_code"] });
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    let stopped = false;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then(async (s) => {
        if (stopped) return s.getTracks().forEach((tr) => tr.stop());
        stream = s;
        if (!video.current) return;
        video.current.srcObject = s;
        await video.current.play().catch(() => {});
        timer = setInterval(async () => {
          if (!video.current || video.current.readyState < 2) return;
          try {
            const found = await detector.detect(video.current);
            for (const f of found) {
              const code = parseBatchQr(f.rawValue);
              if (code) {
                onCode(code);
                return;
              }
            }
          } catch {
            /* keep scanning */
          }
        }, 300);
      })
      .catch(() => onError("cameraDenied"));
    return () => {
      stopped = true;
      if (timer) clearInterval(timer);
      stream?.getTracks().forEach((tr) => tr.stop());
    };
  }, [onCode, onError]);

  return (
    <div className="relative overflow-hidden rounded-lg bg-ink">
      <video ref={video} className="aspect-square w-full object-cover sm:aspect-video" muted playsInline />
      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <div className="size-48 rounded-xl border-2 border-[var(--color-brand-spark)] shadow-[0_0_0_9999px_rgb(21_20_43/0.45)]" />
      </div>
      <p className="absolute inset-x-0 bottom-3 text-center text-sm text-bone">{t("recycler.scanning")}</p>
    </div>
  );
}

function Receive() {
  const me = useMe();
  const repo = useRepo();
  const { t, fmt } = useT();
  const params = useSearchParams();
  const [code, setCode] = useState(() => normaliseBatchCode(params.get("code") ?? ""));
  const [batch, setBatch] = useState<Batch | null>(null);
  const [kg, setKg] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<ReceiveResult | null>(null);
  const kgInput = useRef<HTMLInputElement>(null);

  const find = useCallback(
    async (value: string) => {
      const clean = normaliseBatchCode(value);
      if (clean.length !== 6) return setError(t("errors.batchCodeNotFound", { code: value || "—" }));
      setBusy(true);
      setError(null);
      try {
        const b = await repo.batches.findIncomingByCode(clean, me.id);
        setBatch(b);
        setTimeout(() => kgInput.current?.focus(), 50);
      } catch (e) {
        setError(errorMessage(t, e));
      } finally {
        setBusy(false);
      }
    },
    [repo, me.id, t],
  );

  // Arriving from "Receive" on an incoming batch: look it up straight away.
  // Only the code from the URL is looked up automatically, never one being typed.
  const [initialCode] = useState(code);
  const auto = useRef(false);
  useEffect(() => {
    if (auto.current || initialCode.length !== 6) return;
    auto.current = true;
    void find(initialCode);
  }, [initialCode, find]);

  const onScan = useCallback(
    (c: string) => {
      setScanning(false);
      setCode(c);
      void find(c);
    },
    [find],
  );
  const onScanError = useCallback(
    (key: "qrUnsupported" | "cameraDenied") => {
      setScanning(false);
      setError(t(`errors.${key}`));
    },
    [t],
  );

  const reset = () => {
    setBatch(null);
    setResult(null);
    setCode("");
    setKg("");
    setError(null);
  };

  const kgNum = Number(kg);
  const kgValid = kg !== "" && kgNum > 0 && kgNum <= MAX_RECEIVED_KG;

  if (result) {
    const flagged = result.flagged;
    const body = t(flagged ? "recycler.resultFlagBody" : "recycler.resultMatchBody", {
      received: fmt.number(result.batch.receivedKg ?? 0, 1),
      expected: fmt.number(result.batch.totalKg, 1),
      variance: fmt.percent(result.variance, 1, true),
    });
    return (
      <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="mx-auto flex max-w-lg flex-col gap-4">
        <Card
          tone={flagged ? "outline" : "ink"}
          className={cn("overflow-hidden", flagged ? "border-danger/40 bg-danger-soft" : "grain")}
          data-testid="receive-result"
          data-flagged={flagged ? "true" : "false"}
        >
          <CardBody className="flex flex-col items-center py-10 text-center">
            <span className={cn("grid size-16 place-items-center rounded-full", flagged ? "bg-danger text-bg" : "bg-spark text-on-spark")}>
              {flagged ? <AlertTriangle className="size-8" aria-hidden /> : <CheckCircle2 className="size-8" aria-hidden />}
            </span>
            <h1 className={cn("mt-5 font-display text-3xl", flagged && "text-danger")}>{flagged ? t("recycler.resultFlag") : t("recycler.resultMatch")}</h1>
            <p className={cn("mt-3 max-w-sm", flagged ? "text-fg/80" : "text-on-panel-muted")}>{body}</p>
            <div className="num mt-5 text-[44px] leading-none" dir="ltr">
              {fmt.percent(result.variance, 1, true)}
            </div>
          </CardBody>
        </Card>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" size="lg" asChild>
            <Link href={`/recycler/batches/${result.batch.id}`}>{t("recycler.viewBatch")}</Link>
          </Button>
          <Button size="lg" onClick={reset} data-testid="receive-another">
            {t("recycler.receiveAnother")}
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-6">
      <PageHeader title={t("recycler.receiveTitle")} description={t("recycler.receiveBody")} />

      {!batch && (
        <Card>
          <CardBody className="flex flex-col gap-4">
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                void find(code);
              }}
            >
              <Label htmlFor="batch-code">{t("recycler.codeLabel")}</Label>
              <Input
                id="batch-code"
                data-testid="receive-code"
                value={code}
                onChange={(e) => {
                  setCode(normaliseBatchCode(e.target.value).slice(0, 6));
                  setError(null);
                }}
                placeholder={t("recycler.codePlaceholder")}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                dir="ltr"
                className="num h-16 text-center text-[32px] tracking-[0.3em] uppercase placeholder:text-base placeholder:tracking-normal placeholder:normal-case"
                aria-invalid={error ? true : undefined}
              />
              <Button type="submit" size="lg" loading={busy} disabled={code.length !== 6} data-testid="find-batch">
                <Search className="size-5" aria-hidden />
                {t("recycler.find")}
              </Button>
            </form>
            <div className="flex items-center gap-3 text-xs text-muted">
              <span className="h-px flex-1 bg-line" />
              {t("common.or")}
              <span className="h-px flex-1 bg-line" />
            </div>
            {scanning ? (
              <>
                <Scanner onCode={onScan} onError={onScanError} />
                <Button variant="ghost" onClick={() => setScanning(false)}>
                  <CameraOff className="size-5" aria-hidden />
                  {t("recycler.stopScan")}
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                size="lg"
                onClick={() => {
                  setError(null);
                  setScanning(true);
                }}
              >
                <Camera className="size-5" aria-hidden />
                {t("recycler.scan")}
              </Button>
            )}
            {error && (
              <Notice tone="danger" icon={AlertTriangle}>
                <span data-testid="receive-error">{error}</span>
              </Notice>
            )}
          </CardBody>
        </Card>
      )}

      {batch && (
        <Card className="overflow-hidden">
          <div className="flex items-center gap-4 bg-panel p-5 text-on-panel">
            <CategoryIcon category={batch.category} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="num text-sm text-on-panel-muted" dir="ltr">
                {batch.code}
              </p>
              <h2 className="font-display text-xl">{fmt.category(batch.category)}</h2>
              <p className="text-sm text-on-panel-muted">{t("recycler.pickupsInside", { n: batch.items.length })}</p>
            </div>
            <div className="text-end">
              <div className="text-xs text-on-panel-muted">{t("recycler.expected")}</div>
              <div className="num text-3xl" dir="ltr">
                {fmt.kg(batch.totalKg)}
              </div>
            </div>
          </div>
          <CardBody>
            <form
              className="flex flex-col gap-3"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!kgValid) return;
                setBusy(true);
                try {
                  const r = await repo.batches.receive(batch.id, me.id, Math.round(kgNum * 10) / 10);
                  setResult(r);
                  if (r.flagged) toast.warning(t("toast.receivedFlagged"));
                  else toast.success(t("toast.received"));
                } catch (err) {
                  setError(errorMessage(t, err));
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Label htmlFor="received-kg">{t("recycler.receivedLabel")}</Label>
              <div className="relative">
                <Input
                  id="received-kg"
                  ref={kgInput}
                  data-testid="received-kg"
                  inputMode="decimal"
                  value={kg}
                  onChange={(e) => setKg(e.target.value.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1").slice(0, 7))}
                  dir="ltr"
                  className="num h-16 pe-14 text-[32px]"
                  placeholder={fmt.number(batch.totalKg, 1)}
                  autoComplete="off"
                />
                <span className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-muted">{t("common.kg")}</span>
              </div>
              {kg !== "" && !kgValid && <p className="text-sm text-danger">{t("errors.max", { max: fmt.number(MAX_RECEIVED_KG) })}</p>}
              {error && <p className="text-sm text-danger">{error}</p>}
              <Button type="submit" size="xl" loading={busy} disabled={!kgValid} data-testid="submit-received">
                <ScanLine className="size-5" aria-hidden />
                {t("recycler.submit")}
              </Button>
              <Button type="button" variant="ghost" onClick={reset}>
                {t("common.cancel")}
              </Button>
            </form>
          </CardBody>
        </Card>
      )}
    </div>
  );
}

export default function RecyclerReceivePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Receive />
    </Suspense>
  );
}
