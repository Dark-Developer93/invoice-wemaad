"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ClaimPaidFormProps = {
  invoiceId: string;
  shareToken: string;
  claimToken?: string | null;
  alreadyClaimed: boolean;
  alreadyPaid: boolean;
};

export function ClaimPaidForm({
  invoiceId,
  shareToken,
  claimToken,
  alreadyClaimed,
  alreadyPaid,
}: ClaimPaidFormProps) {
  const t = useTranslations("ShareInvoice");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(
    alreadyClaimed ? t("claimAlready") : alreadyPaid ? t("paidAlready") : null
  );
  const [success, setSuccess] = useState(alreadyClaimed);
  const [pending, startTransition] = useTransition();

  if (alreadyPaid) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        {t("paidAlready")}
      </p>
    );
  }

  if (success) {
    return (
      <p className="text-sm text-foreground" role="status">
        {message ?? t("claimSuccess")}
      </p>
    );
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      try {
        const res = await fetch(`/api/invoice/${invoiceId}/claim-paid`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            shareToken,
            claimToken: claimToken || undefined,
            note: note.trim() || undefined,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          alreadyClaimed?: boolean;
          error?: string;
        };
        if (res.status === 429) {
          setMessage(t("claimRateLimited"));
          return;
        }
        if (!res.ok) {
          setMessage(t("claimError"));
          return;
        }
        setSuccess(true);
        setMessage(data.alreadyClaimed ? t("claimAlready") : t("claimSuccess"));
      } catch {
        setMessage(t("claimError"));
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">
          {t("alreadyPaidTitle")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("alreadyPaidBody")}</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="claim-note">{t("noteLabel")}</Label>
        <Textarea
          id="claim-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t("notePlaceholder")}
          maxLength={500}
          rows={3}
        />
      </div>
      {message && !success ? (
        <p className="text-sm text-destructive" role="alert">
          {message}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="rounded-none">
        {pending ? "…" : t("alreadyPaidButton")}
      </Button>
    </form>
  );
}
