import type { ReactNode } from "react";

import { formatCurrency } from "@/lib/formatCurrency";
import { formatDate } from "@/lib/formatDate";
import {
  calculateInvoiceTotals,
  parseInvoiceItems,
  taxDiscountFromRecord,
  type InvoiceItem,
} from "@/lib/invoiceItems";
import {
  getDisplayInvoiceStatus,
  getInvoiceDueDate,
  statusBadgeClass,
} from "@/lib/invoiceStatus";
import {
  parseInvoiceTemplate,
  type InvoiceTemplateId,
} from "@/lib/invoiceTemplates";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";
import { Currency } from "@/types";
import { Badge } from "@/components/ui/badge";
import { WEMAAD_ACCENT } from "@/lib/branding";

export type InvoiceDocumentBranding = {
  accentColor: string;
  logoUrl?: string | null;
  showLogo?: boolean;
};

export type InvoiceDocumentLabels = {
  invoice: string;
  from: string;
  to: string;
  invoiceNumber: string;
  date: string;
  due: string;
  description: string;
  qty: string;
  rate: string;
  amount: string;
  subtotal: string;
  discount: string;
  tax: string;
  total: string;
  note?: string;
  paid: string;
  pending: string;
  overdue: string;
};

export type InvoiceDocumentData = {
  invoiceName: string;
  total: number;
  status: "PAID" | "PENDING";
  date: Date | string;
  dueDate: number;
  fromName: string;
  fromEmail: string;
  fromAddress: string;
  currency: string;
  invoiceNumber: number;
  invoiceNote?: string | null;
  items: InvoiceItem[] | unknown;
  taxRate?: unknown;
  taxLabel?: string | null;
  discountType?: unknown;
  discountValue?: unknown;
  template?: unknown;
  client?: {
    name: string;
    email?: string | null;
    addresses?: Array<{
      street: string;
      city: string;
      state: string | null;
      country: string;
      zipCode: string;
    }>;
    contactPersons?: Array<{ email: string }>;
  } | null;
};

function statusLabel(
  display: ReturnType<typeof getDisplayInvoiceStatus>,
  labels: InvoiceDocumentLabels
) {
  if (display === "PAID") return labels.paid;
  if (display === "OVERDUE") return labels.overdue;
  return labels.pending;
}

function clientAddress(
  client: InvoiceDocumentData["client"],
  locale: Locale
): string | null {
  const address = client?.addresses?.[0];
  if (!address) return null;
  const sep = locale === "ar" ? "، " : ", ";
  return [
    address.street,
    [address.city, address.state].filter(Boolean).join(sep),
    [address.country, address.zipCode].filter(Boolean).join(" "),
  ]
    .filter(Boolean)
    .join(sep);
}

function TotalsBlock({
  totals,
  currency,
  locale,
  labels,
  taxLabel,
  taxRate,
  discountType,
  discountValue,
  className,
}: {
  totals: ReturnType<typeof calculateInvoiceTotals>;
  currency: string;
  locale: Locale;
  labels: InvoiceDocumentLabels;
  taxLabel: string;
  taxRate: number;
  discountType: unknown;
  discountValue: number;
  className?: string;
}) {
  const money = (amount: number) =>
    formatCurrency({
      amount,
      currency: currency as Currency,
      locale,
    });

  return (
    <div className={cn("ms-auto w-full max-w-xs space-y-2 text-sm", className)}>
      <div className="flex justify-between gap-4">
        <span className="text-muted-foreground">{labels.subtotal}</span>
        <span className="tabular-nums">{money(totals.subtotal)}</span>
      </div>
      {totals.discountAmount > 0 ? (
        <div className="flex justify-between gap-4">
          <span className="text-muted-foreground">
            {labels.discount}
            {discountType === "PERCENTAGE" ? ` (${discountValue}%)` : ""}
          </span>
          <span className="tabular-nums">-{money(totals.discountAmount)}</span>
        </div>
      ) : null}
      {totals.taxAmount > 0 ? (
        <div className="flex justify-between gap-4">
          <span className="text-muted-foreground">
            {taxLabel}
            {taxRate > 0 ? ` (${taxRate}%)` : ""}
          </span>
          <span className="tabular-nums">{money(totals.taxAmount)}</span>
        </div>
      ) : null}
      <div className="flex justify-between gap-4 border-t border-current/20 pt-2 text-base font-semibold">
        <span>{labels.total}</span>
        <span className="tabular-nums">{money(totals.total)}</span>
      </div>
    </div>
  );
}

function ItemsTable({
  items,
  currency,
  locale,
  labels,
  headerClassName,
  rowClassName,
}: {
  items: InvoiceItem[];
  currency: string;
  locale: Locale;
  labels: InvoiceDocumentLabels;
  headerClassName?: string;
  rowClassName?: string;
}) {
  const money = (amount: number) =>
    formatCurrency({
      amount,
      currency: currency as Currency,
      locale,
    });

  return (
    <div className="overflow-x-auto">
      <div
        className={cn(
          "mb-2 hidden grid-cols-12 gap-3 text-xs font-medium sm:grid",
          headerClassName
        )}
      >
        <div className="col-span-6">{labels.description}</div>
        <div className="col-span-2 text-end">{labels.qty}</div>
        <div className="col-span-2 text-end">{labels.rate}</div>
        <div className="col-span-2 text-end">{labels.amount}</div>
      </div>
      {items.map((item, index) => (
        <div key={index}>
          <div className="mb-3 space-y-1 text-sm sm:hidden">
            <div className="whitespace-pre-line">{item.description}</div>
            <div className="flex flex-wrap gap-x-4 text-muted-foreground">
              <span>
                {labels.qty}: {item.quantity}
              </span>
              <span>
                {labels.rate}: {money(item.rate)}
              </span>
              <span>
                {labels.amount}: {money(item.quantity * item.rate)}
              </span>
            </div>
          </div>
          <div
            className={cn(
              "mb-2 hidden grid-cols-12 gap-3 py-2 text-sm sm:grid",
              rowClassName
            )}
          >
            <div className="col-span-6 whitespace-pre-line">{item.description}</div>
            <div className="col-span-2 text-end tabular-nums">{item.quantity}</div>
            <div className="col-span-2 text-end tabular-nums">
              {money(item.rate)}
            </div>
            <div className="col-span-2 text-end tabular-nums">
              {money(item.quantity * item.rate)}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function ClassicLayout({
  invoice,
  labels,
  locale,
  items,
  totals,
  taxRate,
  discountValue,
  taxLabel,
  displayStatus,
  branding,
}: {
  invoice: InvoiceDocumentData;
  labels: InvoiceDocumentLabels;
  locale: Locale;
  items: InvoiceItem[];
  totals: ReturnType<typeof calculateInvoiceTotals>;
  taxRate: number;
  discountValue: number;
  taxLabel: string;
  displayStatus: ReturnType<typeof getDisplayInvoiceStatus>;
  branding: InvoiceDocumentBranding;
}) {
  const due = getInvoiceDueDate(invoice);

  return (
    <article className="rounded-sm border border-[#C9C2B4] bg-[#FBF8F2] p-5 text-[#0C0F16] sm:p-8">
      <div
        className="mb-5 h-0.5 w-full"
        style={{ backgroundColor: branding.accentColor }}
      />
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          {branding.showLogo && branding.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- issuer logo data URL / URL
            <img
              src={branding.logoUrl}
              alt=""
              className="mb-3 max-h-12 max-w-[10rem] object-contain"
            />
          ) : (
            <div className="inline-block border border-[#0C0F16] px-2 py-1 text-xs uppercase tracking-[0.2em]">
              {invoice.fromName || labels.invoice}
            </div>
          )}
          <h2 className="mt-3 font-display text-2xl tracking-tight">
            {invoice.invoiceName}
          </h2>
          <p className="mt-1 text-sm text-[#5C5A55]">
            {labels.invoiceNumber} #{invoice.invoiceNumber}
          </p>
        </div>
        <Badge className={cn("rounded-none", statusBadgeClass(displayStatus))}>
          {statusLabel(displayStatus, labels)}
        </Badge>
      </div>

      <div className="mb-6 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <span className="text-[#5C5A55]">{labels.date}: </span>
          {formatDate.long(invoice.date, locale)}
        </div>
        <div>
          <span className="text-[#5C5A55]">{labels.due}: </span>
          {formatDate.long(due, locale)}
        </div>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2">
        <div className="border border-[#C9C2B4] bg-white p-4 text-sm">
          <div className="mb-2 text-xs uppercase tracking-[0.16em] text-[#5C5A55]">
            {labels.from}
          </div>
          <div>{invoice.fromName}</div>
          <div>{invoice.fromEmail}</div>
          <div className="whitespace-pre-line">{invoice.fromAddress}</div>
        </div>
        <div className="border border-[#C9C2B4] bg-white p-4 text-sm">
          <div className="mb-2 text-xs uppercase tracking-[0.16em] text-[#5C5A55]">
            {labels.to}
          </div>
          {invoice.client ? (
            <>
              <div>{invoice.client.name}</div>
              <div>
                {invoice.client.email ||
                  invoice.client.contactPersons?.[0]?.email}
              </div>
              {clientAddress(invoice.client, locale) ? (
                <div>{clientAddress(invoice.client, locale)}</div>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      <ItemsTable
        items={items}
        currency={invoice.currency}
        locale={locale}
        labels={labels}
        headerClassName="border-b border-[#0C0F16] pb-2 uppercase tracking-wide text-[#5C5A55]"
        rowClassName="border-b border-[#D6CFC2]"
      />
      <TotalsBlock
        className="mt-6"
        totals={totals}
        currency={invoice.currency}
        locale={locale}
        labels={labels}
        taxLabel={taxLabel}
        taxRate={taxRate}
        discountType={invoice.discountType}
        discountValue={discountValue}
      />
      {invoice.invoiceNote ? (
        <div className="mt-8 text-sm">
          <div className="mb-1 font-medium">{labels.note ?? "Notes"}</div>
          <div className="whitespace-pre-line text-[#5C5A55]">
            {invoice.invoiceNote}
          </div>
        </div>
      ) : null}
    </article>
  );
}

function ModernLayout({
  invoice,
  labels,
  locale,
  items,
  totals,
  taxRate,
  discountValue,
  taxLabel,
  displayStatus,
  branding,
}: {
  invoice: InvoiceDocumentData;
  labels: InvoiceDocumentLabels;
  locale: Locale;
  items: InvoiceItem[];
  totals: ReturnType<typeof calculateInvoiceTotals>;
  taxRate: number;
  discountValue: number;
  taxLabel: string;
  displayStatus: ReturnType<typeof getDisplayInvoiceStatus>;
  branding: InvoiceDocumentBranding;
}) {
  const due = getInvoiceDueDate(invoice);

  return (
    <article className="overflow-hidden rounded-sm border border-slate-200 bg-white text-slate-900">
      <div
        className="h-[3px] w-full"
        style={{ backgroundColor: branding.accentColor }}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 px-5 py-4 text-slate-50 sm:px-8">
        <div>
          {branding.showLogo && branding.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- issuer logo data URL / URL
            <img
              src={branding.logoUrl}
              alt=""
              className="mb-2 max-h-10 max-w-[9rem] object-contain"
            />
          ) : null}
          <div
            className="text-xs uppercase tracking-[0.2em]"
            style={{ color: branding.accentColor }}
          >
            {labels.invoice}
          </div>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">
            {invoice.invoiceName}
          </h2>
        </div>
        <Badge className={cn("rounded-none", statusBadgeClass(displayStatus))}>
          {statusLabel(displayStatus, labels)}
        </Badge>
      </div>

      <div className="space-y-6 p-5 sm:p-8">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-sm border border-slate-200 bg-slate-50 p-3 text-sm">
            <div className="text-xs uppercase tracking-wide text-slate-500">
              {labels.invoiceNumber}
            </div>
            <div className="mt-1 tabular-nums">#{invoice.invoiceNumber}</div>
          </div>
          <div className="rounded-sm border border-slate-200 bg-slate-50 p-3 text-sm">
            <div className="text-xs uppercase tracking-wide text-slate-500">
              {labels.date}
            </div>
            <div className="mt-1">{formatDate.long(invoice.date, locale)}</div>
          </div>
          <div className="rounded-sm border border-slate-200 bg-slate-50 p-3 text-sm">
            <div className="text-xs uppercase tracking-wide text-slate-500">
              {labels.due}
            </div>
            <div className="mt-1">{formatDate.long(due, locale)}</div>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="text-sm">
            <div className="mb-2 text-xs uppercase tracking-wide text-slate-500">
              {labels.from}
            </div>
            <div>{invoice.fromName}</div>
            <div>{invoice.fromEmail}</div>
            <div className="whitespace-pre-line">{invoice.fromAddress}</div>
          </div>
          <div className="text-sm">
            <div className="mb-2 text-xs uppercase tracking-wide text-slate-500">
              {labels.to}
            </div>
            {invoice.client ? (
              <>
                <div>{invoice.client.name}</div>
                <div>
                  {invoice.client.email ||
                    invoice.client.contactPersons?.[0]?.email}
                </div>
                {clientAddress(invoice.client, locale) ? (
                  <div>{clientAddress(invoice.client, locale)}</div>
                ) : null}
              </>
            ) : null}
          </div>
        </div>

        <ItemsTable
          items={items}
          currency={invoice.currency}
          locale={locale}
          labels={labels}
          headerClassName="bg-slate-900 px-3 py-2 text-slate-50"
          rowClassName="border-b border-slate-200 px-3 odd:bg-slate-50"
        />
        <TotalsBlock
          className="rounded-sm border border-slate-200 bg-slate-50 p-4"
          totals={totals}
          currency={invoice.currency}
          locale={locale}
          labels={labels}
          taxLabel={taxLabel}
          taxRate={taxRate}
          discountType={invoice.discountType}
          discountValue={discountValue}
        />
      </div>
    </article>
  );
}

function MinimalLayout({
  invoice,
  labels,
  locale,
  items,
  totals,
  taxRate,
  discountValue,
  taxLabel,
  displayStatus,
  branding,
}: {
  invoice: InvoiceDocumentData;
  labels: InvoiceDocumentLabels;
  locale: Locale;
  items: InvoiceItem[];
  totals: ReturnType<typeof calculateInvoiceTotals>;
  taxRate: number;
  discountValue: number;
  taxLabel: string;
  displayStatus: ReturnType<typeof getDisplayInvoiceStatus>;
  branding: InvoiceDocumentBranding;
}) {
  const due = getInvoiceDueDate(invoice);

  return (
    <article className="border border-neutral-200 bg-white p-6 text-neutral-900 sm:p-10">
      <div
        className="-mx-6 mb-6 h-0.5 sm:-mx-10"
        style={{ backgroundColor: branding.accentColor }}
      />
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          {branding.showLogo && branding.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- issuer logo data URL / URL
            <img
              src={branding.logoUrl}
              alt=""
              className="mb-3 max-h-12 max-w-[10rem] object-contain"
            />
          ) : (
            <div className="text-2xl tracking-tight">{invoice.fromName}</div>
          )}
          <p className="mt-2 text-sm text-neutral-500">{invoice.fromEmail}</p>
        </div>
        <div className="text-end">
          <div className="text-xs uppercase tracking-[0.25em] text-neutral-400">
            {labels.invoice}
          </div>
          <div className="mt-1 text-3xl tracking-tight">
            #{invoice.invoiceNumber}
          </div>
          <div className="mt-2 text-xs uppercase tracking-[0.2em] text-neutral-500">
            {statusLabel(displayStatus, labels)}
          </div>
        </div>
      </div>

      <div
        className="mb-8 h-px"
        style={{ backgroundColor: branding.accentColor }}
      />

      <div className="mb-10 grid gap-8 sm:grid-cols-3">
        <div className="text-sm">
          <div className="mb-2 text-xs uppercase tracking-[0.2em] text-neutral-400">
            {labels.to}
          </div>
          {invoice.client ? (
            <>
              <div>{invoice.client.name}</div>
              <div className="text-neutral-500">
                {invoice.client.email ||
                  invoice.client.contactPersons?.[0]?.email}
              </div>
              {clientAddress(invoice.client, locale) ? (
                <div className="text-neutral-500">
                  {clientAddress(invoice.client, locale)}
                </div>
              ) : null}
            </>
          ) : null}
        </div>
        <div className="text-sm">
          <div className="mb-2 text-xs uppercase tracking-[0.2em] text-neutral-400">
            {labels.date}
          </div>
          <div>{formatDate.long(invoice.date, locale)}</div>
          <div className="mt-3 text-xs uppercase tracking-[0.2em] text-neutral-400">
            {labels.due}
          </div>
          <div>{formatDate.long(due, locale)}</div>
        </div>
        <div className="text-sm">
          <div className="mb-2 text-xs uppercase tracking-[0.2em] text-neutral-400">
            {invoice.invoiceName}
          </div>
          <div className="text-neutral-500">{invoice.fromAddress}</div>
        </div>
      </div>

      <ItemsTable
        items={items}
        currency={invoice.currency}
        locale={locale}
        labels={labels}
        headerClassName="border-b border-neutral-900 pb-2 uppercase tracking-[0.16em] text-neutral-500"
        rowClassName="border-b border-neutral-200"
      />
      <TotalsBlock
        className="mt-8"
        totals={totals}
        currency={invoice.currency}
        locale={locale}
        labels={labels}
        taxLabel={taxLabel}
        taxRate={taxRate}
        discountType={invoice.discountType}
        discountValue={discountValue}
      />
      {invoice.invoiceNote ? (
        <div className="mt-10 text-sm">
          <div className="mb-2 text-xs uppercase tracking-[0.2em] text-neutral-400">
            {labels.note ?? "Notes"}
          </div>
          <div className="whitespace-pre-line text-neutral-600">
            {invoice.invoiceNote}
          </div>
        </div>
      ) : null}
    </article>
  );
}

export function InvoiceDocumentView({
  invoice,
  labels,
  locale,
  template: templateProp,
  branding,
  className,
}: {
  invoice: InvoiceDocumentData;
  labels: InvoiceDocumentLabels;
  locale: Locale;
  template?: InvoiceTemplateId | unknown;
  branding?: InvoiceDocumentBranding;
  className?: string;
}) {
  const template = parseInvoiceTemplate(templateProp ?? invoice.template);
  const items = Array.isArray(invoice.items)
    ? (invoice.items as InvoiceItem[])
    : parseInvoiceItems(invoice.items);
  const taxDiscount = taxDiscountFromRecord(invoice);
  const totals = calculateInvoiceTotals({ items, ...taxDiscount });
  const taxRate = Number(invoice.taxRate ?? 0);
  const discountValue = Number(invoice.discountValue ?? 0);
  const taxLabel = invoice.taxLabel?.trim() || labels.tax;
  const displayStatus = getDisplayInvoiceStatus(invoice);
  const resolvedBranding: InvoiceDocumentBranding = {
    accentColor: branding?.accentColor ?? WEMAAD_ACCENT,
    logoUrl: branding?.logoUrl ?? null,
    showLogo: Boolean(branding?.showLogo && branding.logoUrl),
  };

  const shared = {
    invoice,
    labels,
    locale,
    items,
    totals,
    taxRate,
    discountValue,
    taxLabel,
    displayStatus,
    branding: resolvedBranding,
  };

  let body: ReactNode;
  switch (template) {
    case "CLASSIC":
      body = <ClassicLayout {...shared} />;
      break;
    case "MODERN":
      body = <ModernLayout {...shared} />;
      break;
    case "MINIMAL":
      body = <MinimalLayout {...shared} />;
      break;
    default: {
      const _exhaustive: never = template;
      body = _exhaustive;
    }
  }

  return <div className={className}>{body}</div>;
}
