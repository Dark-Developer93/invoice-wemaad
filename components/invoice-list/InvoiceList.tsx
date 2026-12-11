import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { InvoiceActions } from "@/components/invoice-actions/InvoiceActions";
import prisma from "@/lib/db";
import { formatCurrency } from "@/lib/formatCurrency";
import { requireWorkspace } from "@/lib/team/workspace";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state/EmptyState";
import { Currency } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";
import { ReactNode } from "react";
import { unstable_cache } from "next/cache";
import { cacheTags } from "@/lib/cache";
import { getLocale, getTranslations } from "next-intl/server";
import {
  getDisplayInvoiceStatus,
  statusBadgeClass,
} from "@/lib/invoiceStatus";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";
import { formatDate } from "@/lib/formatDate";

async function getData(userId: string) {
  const data = await unstable_cache(
    () =>
      prisma.invoice.findMany({
        where: {
          userId: userId,
        },
        include: {
          client: {
            select: {
              name: true,
              email: true,
              addresses: {
                select: {
                  id: true,
                  type: true,
                  street: true,
                  city: true,
                  state: true,
                  country: true,
                  zipCode: true,
                  isDefault: true,
                },
              },
              contactPersons: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                  phone: true,
                  position: true,
                  isPrimary: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      }),
    ["invoice-list", userId],
    { tags: [cacheTags.invoices(userId)] }
  )();

  return data.map((invoice) => ({
    ...invoice,
    date: new Date(invoice.date),
    createdAt: new Date(invoice.createdAt),
    updatedAt: new Date(invoice.updatedAt),
    clientPaymentClaimedAt: invoice.clientPaymentClaimedAt
      ? new Date(invoice.clientPaymentClaimedAt)
      : null,
  }));
}

function InvoiceListSkeleton() {
  return (
    <>
      <div className="md:hidden space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="border p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-16" />
            </div>
            <Skeleton className="h-4 w-32" />
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-24" />
            </div>
          </div>
        ))}
      </div>

      <div className="hidden md:block border">
        <div className="border-b">
          <div className="grid grid-cols-6 p-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-24 ms-auto" />
          </div>
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="border-b">
            <div className="grid grid-cols-6 p-4">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-20 ms-auto" />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export { InvoiceListSkeleton };

export async function InvoiceList({ emptyButton }: { emptyButton?: ReactNode }) {
  const workspace = await requireWorkspace("invoice:read");
  const [data, localeRaw, t, ts, tClaim] = await Promise.all([
    getData(workspace.ownerId),
    getLocale(),
    getTranslations("Invoices"),
    getTranslations("Status"),
    getTranslations("Reminders"),
  ]);
  const locale = localeRaw as Locale;

  return (
    <>
      {data.length === 0 ? (
        <EmptyState
          title={t("emptyTitle")}
          description={t("emptyDescription")}
          button={emptyButton}
          buttontext={t("create")}
          href="/dashboard/invoices"
        />
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {data.map((invoice) => {
              const displayStatus = getDisplayInvoiceStatus(invoice);
              return (
                <div
                  key={invoice.id}
                  className="border bg-card p-4 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium tabular-nums">
                      #{invoice.invoiceNumber}
                    </span>
                    <div className="flex flex-wrap items-center gap-1 justify-end">
                      <Badge className={cn("rounded-none", statusBadgeClass(displayStatus))}>
                        {displayStatus === "PAID"
                          ? ts("paid")
                          : displayStatus === "OVERDUE"
                            ? ts("overdue")
                            : ts("pending")}
                      </Badge>
                      {invoice.clientPaymentClaimedAt && invoice.status === "PENDING" ? (
                        <Badge className="rounded-none bg-orange-600 text-white hover:bg-orange-600">
                          {tClaim("clientSaysPaid")}
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {invoice.client?.name || "—"}
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="tabular-nums">
                      {formatCurrency({
                        amount: Number(invoice.total),
                        currency: invoice.currency as Currency,
                        locale,
                      })}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {formatDate.short(invoice.createdAt, locale)}
                    </span>
                  </div>
                  <div className="flex justify-end pt-1">
                    <InvoiceActions invoice={invoice} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block overflow-x-auto -mx-1">
            <Table className="min-w-[540px]">
              <TableHeader>
                <TableRow>
                  <TableHead>{t("invoiceNo")}</TableHead>
                  <TableHead>{t("customer")}</TableHead>
                  <TableHead>{t("amount")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                  <TableHead>{t("date")}</TableHead>
                  <TableHead className="text-end">{t("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((invoice) => {
                  const displayStatus = getDisplayInvoiceStatus(invoice);
                  return (
                    <TableRow key={invoice.id}>
                      <TableCell className="tabular-nums">
                        #{invoice.invoiceNumber}
                      </TableCell>
                      <TableCell>{invoice.client?.name || "—"}</TableCell>
                      <TableCell className="tabular-nums">
                        {formatCurrency({
                          amount: Number(invoice.total),
                          currency: invoice.currency as Currency,
                          locale,
                        })}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1">
                          <Badge
                            className={cn(
                              "rounded-none font-normal",
                              statusBadgeClass(displayStatus)
                            )}
                          >
                            {displayStatus === "PAID"
                              ? ts("paid")
                              : displayStatus === "OVERDUE"
                                ? ts("overdue")
                                : ts("pending")}
                          </Badge>
                          {invoice.clientPaymentClaimedAt &&
                          invoice.status === "PENDING" ? (
                            <Badge className="rounded-none bg-orange-600 text-white hover:bg-orange-600">
                              {tClaim("clientSaysPaid")}
                            </Badge>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {formatDate.short(invoice.createdAt, locale)}
                      </TableCell>
                      <TableCell className="text-end">
                        <InvoiceActions invoice={invoice} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </>
  );
}
