import { Suspense } from "react";
import { unstable_cache } from "next/cache";

import { DashboardBlocks, DashboardBlocksSkeleton } from "@/components/dashboard-blocks/DashboardBlocks";
import { EmptyState } from "@/components/empty-state/EmptyState";
import {
  InvoiceGraph,
  InvoiceGraphSkeleton,
} from "@/components/invoice-graph/InvoiceGraph";
import RecentInvoices, {
  getRecentInvoices,
} from "@/components/recent-invoices/RecentInvoices";
import { Card } from "@/components/ui/card";
import prisma from "@/lib/db";
import { requireUser } from "@/lib/session";
import { redirectLocalized } from "@/lib/i18nRedirect";
import { PlanType } from "@/lib/plans";
import { getPlanConfig } from "@/lib/planConfig";
import { cacheTags } from "@/lib/cache";
import { getDashboardChartData } from "@/lib/dashboardChartData";
import { getCachedUserProfile } from "@/lib/user";
import { Link } from "@/i18n/navigation";

// Cached until invalidated by revalidateTag(cacheTags.invoices(userId)) in
// every invoice-mutating action — no time-based staleness.
function getHasInvoices(userId: string): Promise<boolean> {
  return unstable_cache(
    async () => {
      const count = await prisma.invoice.count({
        where: { userId },
      });
      return count > 0;
    },
    ["has-invoices", userId],
    { tags: [cacheTags.invoices(userId)] },
  )();
}

export const metadata = {
  title: "Dashboard",
  description: "Overview of your invoices, revenue, and recent activity.",
  robots: { index: false, follow: false },
};

export default async function DashboardRoute() {
  const session = await requireUser();

  if (!session?.user?.id) {
    return null;
  }

  const userId = session.user.id;

  const [hasInvoices, recentInvoices, user, chartData] = await Promise.all([
    getHasInvoices(userId),
    getRecentInvoices(userId),
    getCachedUserProfile(userId),
    getDashboardChartData(userId, 30, "PAID"),
  ]);

  if (!user) {
    return redirectLocalized("/login");
  }

  // getPlanConfig is a thin wrapper over the globally cached PlanConfig map —
  // safe to await after user is known (depends on user.plan).
  const planFeatures = await getPlanConfig(user.plan as PlanType);

  return (
    <main className="p-4 flex flex-col gap-5">
      {!hasInvoices ? (
        <EmptyState
          title="No invoices found"
          description="Create an invoice to see it right here"
          buttontext="Create Invoice"
          href="/dashboard/invoices"
        />
      ) : (
        <>
          <Suspense fallback={<DashboardBlocksSkeleton />}>
            <DashboardBlocks />
          </Suspense>
          {planFeatures.analytics ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 md:gap-8">
              <Suspense fallback={<InvoiceGraphSkeleton />}>
                <InvoiceGraph initialData={chartData} />
              </Suspense>
              <RecentInvoices data={recentInvoices} />
            </div>
          ) : (
            <Card className="p-6 text-center border-dashed">
              <p className="text-muted-foreground mb-2">
                Analytics are available on Starter and higher plans.
              </p>
              <Link
                href="/dashboard/billing"
                className="text-primary text-sm underline"
              >
                Upgrade your plan →
              </Link>
            </Card>
          )}
        </>
      )}
    </main>
  );
}
