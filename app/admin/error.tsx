"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("Errors");
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-4 text-center animate-fade-up">
      <div className="press-rule-cyan" />
      <h2 className="font-display text-2xl tracking-tight">{t("somethingWrong")}</h2>
      <p className="text-muted-foreground text-sm max-w-sm leading-relaxed">
        {t("unexpected")}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button
          variant="outline"
          asChild
          className="rounded-none uppercase tracking-wider text-xs"
        >
          <Link href="/admin">{t("backToAdmin")}</Link>
        </Button>
        <Button
          onClick={reset}
          className="rounded-none uppercase tracking-wider text-xs"
        >
          {t("tryAgain")}
        </Button>
      </div>
    </div>
  );
}
