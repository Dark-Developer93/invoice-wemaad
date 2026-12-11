"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ImageIcon, Trash2, Upload } from "lucide-react";

import {
  removeCompanyLogo,
  updateBrandAccentColor,
  uploadCompanyLogo,
} from "@/app/actions/branding";
import {
  BRAND_ACCENT_PRESETS,
  DEFAULT_BRAND_ACCENT,
  MAX_LOGO_BYTES,
  parseLogoDataUrl,
  resolveBrandAccentColor,
} from "@/lib/branding";
import { toFormData } from "@/lib/toFormData";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UpgradePrompt } from "@/components/upgrade-prompt/UpgradePrompt";

type BrandingPanelProps = {
  companyName: string;
  companyLogoUrl: string;
  brandAccentColor: string | null;
  customBranding: boolean;
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("read_failed"));
    reader.readAsDataURL(file);
  });
}

export function BrandingPanel({
  companyName,
  companyLogoUrl,
  brandAccentColor,
  customBranding,
}: BrandingPanelProps) {
  const t = useTranslations("Branding");
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [logoPreview, setLogoPreview] = useState(companyLogoUrl);
  const [accent, setAccent] = useState(
    resolveBrandAccentColor(brandAccentColor)
  );
  const [pending, startTransition] = useTransition();

  if (!customBranding) {
    return (
      <UpgradePrompt
        title={t("upgradeTitle")}
        description={t("upgradeDescription")}
        message={t("upgradeMessage")}
      />
    );
  }

  const onPickFile = async (file: File | null) => {
    if (!file) return;
    if (file.size > MAX_LOGO_BYTES) {
      toast.error(t("logoTooLarge", { kb: Math.floor(MAX_LOGO_BYTES / 1024) }));
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const parsed = parseLogoDataUrl(dataUrl);
      if (!parsed.ok) {
        toast.error(t("logoInvalid"));
        return;
      }
      setLogoPreview(dataUrl);
      startTransition(async () => {
        const result = await uploadCompanyLogo(
          null,
          toFormData({ companyLogoUrl: dataUrl })
        );
        if (result.status === "error") {
          toast.error(
            Object.values(result.error ?? {}).flat()[0] ?? t("logoSaveFailed")
          );
          setLogoPreview(companyLogoUrl);
          return;
        }
        toast.success(t("logoSaved"));
        router.refresh();
      });
    } catch {
      toast.error(t("logoInvalid"));
    }
  };

  const onRemoveLogo = () => {
    startTransition(async () => {
      const result = await removeCompanyLogo();
      if (result.status === "error") {
        toast.error(
          Object.values(result.error ?? {}).flat()[0] ?? t("logoSaveFailed")
        );
        return;
      }
      setLogoPreview("");
      toast.success(t("logoRemoved"));
      router.refresh();
    });
  };

  const saveAccent = (next: string) => {
    const value = next.trim();
    setAccent(value || DEFAULT_BRAND_ACCENT);
    startTransition(async () => {
      const result = await updateBrandAccentColor(
        null,
        toFormData({
          brandAccentColor:
            !value || value.toUpperCase() === DEFAULT_BRAND_ACCENT
              ? ""
              : value,
        })
      );
      if (result.status === "error") {
        toast.error(
          Object.values(result.error ?? {}).flat()[0] ?? t("colorSaveFailed")
        );
        setAccent(resolveBrandAccentColor(brandAccentColor));
        return;
      }
      toast.success(t("colorSaved"));
      router.refresh();
    });
  };

  const previewName = companyName.trim() || t("previewCompanyFallback");

  return (
    <div className="space-y-8">
      <div>
        <h3 className="font-display text-lg tracking-tight">{t("title")}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </div>

      {/* Live invoice-header preview */}
      <div
        className="overflow-hidden border border-border bg-[#FBF8F2]"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="h-[3px] w-full" style={{ backgroundColor: accent }} />
        <div className="flex items-start justify-between gap-4 p-5">
          <div className="min-w-0">
            {logoPreview ? (
              // eslint-disable-next-line @next/next/no-img-element -- data URL / user logo
              <img
                src={logoPreview}
                alt={t("logoAlt")}
                className="max-h-12 max-w-[10rem] object-contain"
              />
            ) : (
              <div className="inline-block border border-[#0C0F16] px-2 py-1.5">
                <p className="font-display text-xs uppercase tracking-[0.14em] text-[#0C0F16]">
                  {previewName}
                </p>
                <p className="mt-0.5 text-[10px] uppercase tracking-[0.16em] text-[#0C0F16]/70">
                  {t("previewInvoice")}
                </p>
              </div>
            )}
          </div>
          <div className="text-end">
            <p className="font-display text-xl tracking-tight text-[#0C0F16]">
              {t("previewInvoice")}
            </p>
            <span
              className="mt-2 inline-block border px-2 py-0.5 text-[10px] uppercase tracking-wider"
              style={{ borderColor: accent, color: accent }}
            >
              {t("previewStatus")}
            </span>
          </div>
        </div>
      </div>

      {/* Logo upload */}
      <div className="space-y-3">
        <Label htmlFor="brand-logo">{t("logoLabel")}</Label>
        <p className="text-sm text-muted-foreground">{t("logoHint")}</p>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            id="brand-logo"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg"
            className="sr-only"
            disabled={pending}
            onChange={(e) => {
              void onPickFile(e.target.files?.[0] ?? null);
              e.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="outline"
            className="rounded-none"
            disabled={pending}
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="me-2 size-4" />
            {logoPreview ? t("replaceLogo") : t("uploadLogo")}
          </Button>
          {logoPreview ? (
            <Button
              type="button"
              variant="ghost"
              className="rounded-none text-destructive"
              disabled={pending}
              onClick={onRemoveLogo}
            >
              <Trash2 className="me-2 size-4" />
              {t("removeLogo")}
            </Button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
              <ImageIcon className="size-4" />
              {t("noLogo")}
            </span>
          )}
        </div>
      </div>

      {/* Accent color */}
      <div className="space-y-3">
        <Label htmlFor="brand-accent">{t("colorLabel")}</Label>
        <p className="text-sm text-muted-foreground">{t("colorHint")}</p>
        <div className="flex flex-wrap gap-2">
          {BRAND_ACCENT_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              title={preset}
              disabled={pending}
              aria-label={t("presetAria", { color: preset })}
              className={cn(
                "size-8 border-2 border-transparent transition-transform",
                accent.toUpperCase() === preset &&
                  "scale-110 border-[#0C0F16] ring-1 ring-[#0C0F16]"
              )}
              style={{ backgroundColor: preset }}
              onClick={() => saveAccent(preset)}
            />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            id="brand-accent-picker"
            type="color"
            value={accent}
            disabled={pending}
            className="h-10 w-14 cursor-pointer border border-border bg-transparent p-1"
            onChange={(e) => setAccent(e.target.value.toUpperCase())}
            onBlur={(e) => saveAccent(e.target.value)}
          />
          <Input
            id="brand-accent"
            value={accent}
            disabled={pending}
            maxLength={7}
            className="max-w-[8rem] rounded-none font-mono uppercase"
            onChange={(e) => setAccent(e.target.value)}
            onBlur={(e) => {
              const v = e.target.value.trim();
              if (/^#[0-9A-Fa-f]{6}$/.test(v)) saveAccent(v);
              else setAccent(resolveBrandAccentColor(brandAccentColor));
            }}
          />
          <Button
            type="button"
            variant="outline"
            className="rounded-none"
            disabled={pending}
            onClick={() => saveAccent(DEFAULT_BRAND_ACCENT)}
          >
            {t("resetColor")}
          </Button>
        </div>
      </div>
    </div>
  );
}
