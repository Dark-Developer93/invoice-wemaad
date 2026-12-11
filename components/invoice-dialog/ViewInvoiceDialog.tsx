"use client";

import { ReactNode, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { useControllableOpenState } from "@/lib/hooks/useControllableOpenState";
import { ClientSaysPaidBadge } from "@/components/payment-claim/ClientSaysPaidBadge";
import { InvoiceDocumentView } from "@/components/invoice-template/InvoiceDocumentView";
import { updateInvoiceAutoRemind } from "@/app/actions/reminders";
import { useUser } from "@/components/providers/UserProvider";
import { accentForBranding } from "@/lib/branding";
import { toFormData } from "@/lib/toFormData";
import { formatDate } from "@/lib/formatDate";
import type { InvoiceItem } from "@/lib/invoiceItems";
import type { Locale } from "@/i18n/config";

interface ViewInvoiceDialogProps {
  invoice: {
    id: string;
    invoiceName: string;
    total: number;
    status: "PAID" | "PENDING";
    date: Date;
    dueDate: number;
    fromName: string;
    fromEmail: string;
    fromAddress: string;
    currency: string;
    invoiceNumber: number;
    invoiceNote: string | null;
    items: InvoiceItem[];
    taxRate?: unknown;
    taxLabel?: string | null;
    discountType?: unknown;
    discountValue?: unknown;
    template?: unknown;
    autoRemindDisabled?: boolean;
    lastReminderAt?: Date | string | null;
    clientPaymentClaimedAt?: Date | string | null;
    clientPaymentClaimNote?: string | null;
    client: {
      name: string;
      email: string | null;
      addresses: Array<{
        id: string;
        type: "BILLING" | "SHIPPING" | "OTHER";
        street: string;
        city: string;
        state: string | null;
        country: string;
        zipCode: string;
        isDefault: boolean;
      }>;
      contactPersons: Array<{
        id: string;
        firstName: string;
        lastName: string;
        email: string;
        phone: string | null;
        position: string | null;
        isPrimary: boolean;
      }>;
    } | null;
  };
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ViewInvoiceDialog({
  invoice,
  trigger,
  open: openProp,
  onOpenChange,
}: ViewInvoiceDialogProps) {
  const [open, setOpen] = useControllableOpenState(openProp, onOpenChange);
  const t = useTranslations("Reminders");
  const ti = useTranslations("InvoiceAmounts");
  const ts = useTranslations("Status");
  const tt = useTranslations("InvoiceTemplates");
  const tShare = useTranslations("ShareInvoice");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [optOut, setOptOut] = useState(!!invoice.autoRemindDisabled);
  const [pending, startTransition] = useTransition();
  const user = useUser();
  const accent = accentForBranding(
    user.customBranding,
    user.brandAccentColor
  );
  const showLogo = user.customBranding && Boolean(user.companyLogoUrl);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && (
        <DialogTrigger asChild onClick={() => setOpen(true)}>
          {trigger}
        </DialogTrigger>
      )}
      <DialogContent className="w-full max-w-none sm:max-w-4xl max-h-[90vh] overflow-y-auto p-0">
        <div className="h-[3px] w-full" style={{ backgroundColor: accent }} />
        <div className="p-6">
          <DialogHeader>
            <DialogTitle>Invoice Details</DialogTitle>
            <DialogDescription>
              View detailed information about this invoice.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 space-y-6">
            {invoice.clientPaymentClaimedAt && invoice.status === "PENDING" ? (
              <ClientSaysPaidBadge
                invoiceId={invoice.id}
                claimedAt={invoice.clientPaymentClaimedAt}
                note={invoice.clientPaymentClaimNote}
              />
            ) : null}

            <div className="space-y-2 text-sm">
              <p className="text-muted-foreground">
                {invoice.lastReminderAt
                  ? `${t("lastSent")}: ${formatDate.long(invoice.lastReminderAt, locale)}`
                  : t("neverSent")}
              </p>
              {invoice.status === "PENDING" ? (
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={optOut}
                    disabled={pending}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setOptOut(next);
                      startTransition(async () => {
                        const result = await updateInvoiceAutoRemind(
                          null,
                          toFormData({
                            invoiceId: invoice.id,
                            autoRemindDisabled: next,
                          })
                        );
                        if (result.status === "error") {
                          setOptOut(!next);
                          toast.error(t("actionFailed"));
                          return;
                        }
                        router.refresh();
                      });
                    }}
                  />
                  <span>
                    {t("invoiceOptOut")}
                    <span className="ms-1 text-muted-foreground">
                      ({t("invoiceOptOutHint")})
                    </span>
                  </span>
                </label>
              ) : null}
            </div>

            <InvoiceDocumentView
              invoice={invoice}
              locale={locale}
              branding={{
                accentColor: accent,
                logoUrl: user.companyLogoUrl,
                showLogo,
              }}
              labels={{
                invoice: tShare("title"),
                from: tShare("from"),
                to: tShare("to"),
                invoiceNumber: tt("invoiceNumber"),
                date: tt("date"),
                due: tShare("due"),
                description: tt("description"),
                qty: tt("qty"),
                rate: tt("rate"),
                amount: tt("amount"),
                subtotal: ti("subtotal"),
                discount: ti("discount"),
                tax: ti("tax"),
                total: ti("total"),
                note: tt("note"),
                paid: ts("paid"),
                pending: ts("pending"),
                overdue: ts("overdue"),
              }}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
