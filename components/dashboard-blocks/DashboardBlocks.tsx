import { Activity, AlertTriangle, CreditCard, DollarSign, Users } from "lucide-react";
import { unstable_cache } from "next/cache";
import { getTranslations } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import prisma from "@/lib/db";
import { requireUser } from "@/lib/session";
import { formatCurrency } from "@/lib/formatCurrency";
import { cacheTags } from "@/lib/cache";
import { getDisplayInvoiceStatus } from "@/lib/invoiceStatus";

// Cached until invalidated by revalidateTag(cacheTags.invoices(userId)) in
// every invoice-mutating action — no time-based staleness.
function getDashboardMetrics(userId: string) {
  return unstable_cache(
    async () => {
      const data = await prisma.invoice.findMany({
        where: { userId },
        select: {
          id: true,
          total: true,
          status: true,
          date: true,
          dueDate: true,
        },
      });

      const normalized = data.map((inv) => ({
        ...inv,
        date: new Date(inv.date),
      }));

      const paid = normalized.filter((i) => i.status === "PAID");
      const pending = normalized.filter(
        (i) => getDisplayInvoiceStatus(i) === "PENDING"
      );
      const overdue = normalized.filter(
        (i) => getDisplayInvoiceStatus(i) === "OVERDUE"
      );

      return {
        data: normalized,
        paid,
        pending,
        overdue,
      };
    },
    ["dashboard-metrics", userId],
    { tags: [cacheTags.invoices(userId)] }
  )();
}

export async function DashboardBlocks() {
  const session = await requireUser();
  const { data, paid, pending, overdue } = await getDashboardMetrics(
    session.user?.id as string
  );
  const t = await getTranslations("Status");

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5 md:gap-8">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
          <DollarSign className="size-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <h2 className="text-2xl font-bold">
            {formatCurrency({
              amount: data.reduce((acc, invoice) => acc + Number(invoice.total), 0),
              currency: "USD",
            })}
          </h2>
          <p className="text-xs text-muted-foreground">Based on total volume</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Total Invoices Issued
          </CardTitle>
          <Users className="size-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <h2 className="text-2xl font-bold">+{data.length}</h2>
          <p className="text-xs text-muted-foreground">Total Invoices Isued!</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Paid Invoices</CardTitle>
          <CreditCard className="size-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <h2 className="text-2xl font-bold">+{paid.length}</h2>
          <p className="text-xs text-muted-foreground">
            Total Invoices which have been paid!
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Pending Invoices
          </CardTitle>
          <Activity className="size-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <h2 className="text-2xl font-bold">+{pending.length}</h2>
          <p className="text-xs text-muted-foreground">
            Invoices which are currently pending!
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">{t("overdue")}</CardTitle>
          <AlertTriangle className="size-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <h2 className="text-2xl font-bold">+{overdue.length}</h2>
          <p className="text-xs text-muted-foreground">
            Unpaid invoices past their due date
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export function DashboardBlocksSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5 md:gap-8">
      {Array.from({ length: 5 }).map((_, i) => (
        <Card key={i}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div className="h-4 w-[120px] bg-muted animate-pulse rounded" />
            <div className="size-4 bg-muted animate-pulse rounded" />
          </CardHeader>
          <CardContent>
            <div className="h-7 w-[100px] mb-1 bg-muted animate-pulse rounded" />
            <div className="h-3 w-[140px] bg-muted animate-pulse rounded" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
