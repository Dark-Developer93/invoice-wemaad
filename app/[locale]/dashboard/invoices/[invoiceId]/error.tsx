"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function InvoiceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("Errors");
  const ti = useTranslations("Invoices");
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
      <h2 className="text-xl font-semibold">{t("somethingWrong")}</h2>
      <p className="text-muted-foreground text-sm max-w-sm text-center">
        {t("unexpected")}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" asChild>
          <Link href="/dashboard/invoices">{ti("back")}</Link>
        </Button>
        <Button onClick={reset}>{t("tryAgain")}</Button>
      </div>
    </div>
  );
}
