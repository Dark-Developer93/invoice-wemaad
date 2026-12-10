"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useState } from "react";

import {
  confirmInvoiceClientClaim,
  resumeInvoiceAutoReminders,
} from "@/app/actions/reminders";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type ClientSaysPaidBadgeProps = {
  invoiceId: string;
  claimedAt: Date | string | null;
  note?: string | null;
};

/**
 * Shown only in the invoice issuer's dashboard when a client claimed payment.
 * Confirm paid / Resume reminders — never surfaces to platform admins.
 */
export function ClientSaysPaidBadge({
  invoiceId,
  claimedAt,
  note,
}: ClientSaysPaidBadgeProps) {
  const t = useTranslations("Reminders");
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  if (!claimedAt) return null;

  const run = async (action: "confirm" | "resume") => {
    setBusy(true);
    try {
      if (action === "confirm") {
        await confirmInvoiceClientClaim(invoiceId);
        toast.success(t("confirmPaidSuccess"));
      } else {
        await resumeInvoiceAutoReminders(invoiceId);
        toast.success(t("resumeSuccess"));
      }
      router.refresh();
    } catch {
      toast.error(t("actionFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2 rounded-none border border-orange-300 bg-orange-50 p-3 dark:border-orange-800 dark:bg-orange-950/40">
      <div className="flex flex-wrap items-center gap-2">
        <Badge className="rounded-none bg-orange-600 text-white hover:bg-orange-600">
          {t("clientSaysPaid")}
        </Badge>
        <span className="text-sm text-muted-foreground">
          {t("clientSaysPaidHint")}
        </span>
      </div>
      {note ? (
        <p className="text-sm text-foreground/80">&ldquo;{note}&rdquo;</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          className="rounded-none"
          disabled={busy}
          onClick={() => run("confirm")}
        >
          {t("confirmPaid")}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="rounded-none"
          disabled={busy}
          onClick={() => run("resume")}
        >
          {t("resumeReminders")}
        </Button>
      </div>
    </div>
  );
}
