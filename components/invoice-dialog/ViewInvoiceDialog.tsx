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
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/formatCurrency";
import { formatDate } from "@/lib/formatDate";
import { Currency } from "@/types";
import { InvoiceItem } from "@/lib/invoiceItems";
import { useControllableOpenState } from "@/lib/hooks/useControllableOpenState";
import {
  getDisplayInvoiceStatus,
  getInvoiceDueDate,
  statusBadgeClass,
} from "@/lib/invoiceStatus";
import { ClientSaysPaidBadge } from "@/components/payment-claim/ClientSaysPaidBadge";
import { InvoiceAmountBreakdown } from "@/components/invoice-totals/InvoiceAmountBreakdown";
import { updateInvoiceAutoRemind } from "@/app/actions/reminders";
import { useUser } from "@/components/providers/UserProvider";
import { accentForBranding } from "@/lib/branding";
import { toFormData } from "@/lib/toFormData";
import { cn } from "@/lib/utils";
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
  const dueDate = getInvoiceDueDate(invoice);
  const displayStatus = getDisplayInvoiceStatus(invoice);
  const t = useTranslations("Reminders");
  const ti = useTranslations("InvoiceAmounts");
  const ts = useTranslations("Status");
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

        <div className="mt-4">
          <div className="flex items-center justify-between mb-6 gap-4">
            <div className="min-w-0">
              {showLogo ? (
                // eslint-disable-next-line @next/next/no-img-element -- user logo data URL / URL
                <img
                  src={user.companyLogoUrl}
                  alt=""
                  className="mb-3 max-h-12 max-w-[10rem] object-contain"
                />
              ) : null}
              <h2 className="text-2xl font-bold">{invoice.invoiceName}</h2>
              <div className="text-sm text-muted-foreground mt-1">
                #{invoice.invoiceNumber}
              </div>
            </div>
            <Badge className={cn("rounded-none", statusBadgeClass(displayStatus))}>
              {displayStatus === "PAID"
                ? ts("paid")
                : displayStatus === "OVERDUE"
                  ? ts("overdue")
                  : ts("pending")}
            </Badge>
          </div>

          {invoice.clientPaymentClaimedAt && invoice.status === "PENDING" ? (
            <div className="mb-6">
              <ClientSaysPaidBadge
                invoiceId={invoice.id}
                claimedAt={invoice.clientPaymentClaimedAt}
                note={invoice.clientPaymentClaimNote}
              />
            </div>
          ) : null}

          <div className="mb-6 space-y-2 text-sm">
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

          <div className="grid md:grid-cols-2 gap-8">
            <Card>
              <CardContent className="pt-6">
                <h3 className="font-medium mb-4">From</h3>
                <div className="space-y-1 text-sm">
                  <div>{invoice.fromName}</div>
                  <div>{invoice.fromEmail}</div>
                  <div className="whitespace-pre-line">
                    {invoice.fromAddress}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <h3 className="font-medium mb-4">To</h3>
                {invoice.client ? (
                  <div className="space-y-1 text-sm">
                    <div>{invoice.client.name}</div>
                    <div>{invoice.client.email}</div>
                    {invoice.client.addresses[0] && (
                      <div className="whitespace-pre-line">
                        {[
                          invoice.client.addresses[0].street,
                          invoice.client.addresses[0].city,
                          invoice.client.addresses[0].state,
                          invoice.client.addresses[0].country,
                          invoice.client.addresses[0].zipCode,
                        ]
                          .filter(Boolean)
                          .join("\n")}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground">
                    No client information
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="mt-8">
            <CardContent className="pt-6">
              {/* Mobile: stacked item layout */}
              <div className="sm:hidden flex flex-col gap-4 mb-4 text-sm">
                {invoice.items.map((item, index) => (
                  <div key={index} className="flex flex-col gap-1">
                    <div className="whitespace-pre-line">{item.description}</div>
                    <div className="flex flex-wrap gap-x-6 gap-y-1 text-muted-foreground">
                      <span>Qty: {item.quantity}</span>
                      <span>
                        Rate:{" "}
                        {formatCurrency({
                          amount: item.rate,
                          currency: invoice.currency as Currency,
                        })}
                      </span>
                      <span>
                        Amount:{" "}
                        {formatCurrency({
                          amount: item.quantity * item.rate,
                          currency: invoice.currency as Currency,
                        })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop: 12-col grid */}
              <div className="hidden sm:grid grid-cols-12 gap-4 mb-2 font-medium">
                <p className="col-span-6">Description</p>
                <p className="col-span-2">Quantity</p>
                <p className="col-span-2">Rate</p>
                <p className="col-span-2">Amount</p>
              </div>

              {invoice.items.map((item, index) => (
                <div key={index} className="hidden sm:grid grid-cols-12 gap-4 mb-4">
                  <div className="col-span-6">
                    <div className="whitespace-pre-line">{item.description}</div>
                  </div>
                  <div className="col-span-2">{item.quantity}</div>
                  <div className="col-span-2">
                    {formatCurrency({
                      amount: item.rate,
                      currency: invoice.currency as Currency,
                    })}
                  </div>
                  <div className="col-span-2">
                    {formatCurrency({
                      amount: item.quantity * item.rate,
                      currency: invoice.currency as Currency,
                    })}
                  </div>
                </div>
              ))}

              <div className="flex justify-end">
                <InvoiceAmountBreakdown
                  className="sm:w-1/2 md:w-1/3"
                  items={invoice.items}
                  currency={invoice.currency as Currency}
                  taxRate={invoice.taxRate}
                  taxLabel={invoice.taxLabel}
                  discountType={invoice.discountType}
                  discountValue={invoice.discountValue}
                  locale={locale}
                  labels={{
                    subtotal: ti("subtotal"),
                    discount: ti("discount"),
                    tax: ti("tax"),
                    total: ti("totalWithCurrency", { currency: invoice.currency }),
                  }}
                />
              </div>
            </CardContent>
          </Card>

          <div className="mt-8 grid md:grid-cols-2 gap-4">
            <div>
              <h3 className="font-medium mb-2">Dates</h3>
              <div className="space-y-1 text-sm">
                <div>
                  <span className="text-muted-foreground">Invoice Date: </span>
                  {new Intl.DateTimeFormat("en-US", {
                    dateStyle: "long",
                  }).format(new Date(invoice.date))}
                </div>
                <div>
                  <span className="text-muted-foreground">Due Date: </span>
                  {new Intl.DateTimeFormat("en-US", {
                    dateStyle: "long",
                  }).format(dueDate)}
                </div>
              </div>
            </div>

            {invoice.invoiceNote && (
              <div>
                <h3 className="font-medium mb-2">Notes</h3>
                <div className="text-sm whitespace-pre-line">
                  {invoice.invoiceNote}
                </div>
              </div>
            )}
          </div>
        </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
