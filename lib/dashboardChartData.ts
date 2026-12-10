import { subDays } from "date-fns";
import { unstable_cache } from "next/cache";

import prisma from "@/lib/db";
import { cacheTags } from "@/lib/cache";

export type ChartDataPoint = {
  date: number;
  amount: number;
};

export type ChartStatusFilter = "PAID" | "PENDING" | undefined;

const CHART_RANGE_DEFAULT = 30;

export function getDashboardChartData(
  userId: string,
  range: number = CHART_RANGE_DEFAULT,
  statusFilter: ChartStatusFilter = "PAID",
): Promise<ChartDataPoint[]> {
  const dayBucket = new Date().toISOString().slice(0, 10);

  return unstable_cache(
    async () => {
      const rawData = await prisma.invoice.findMany({
        where: {
          userId,
          ...(statusFilter ? { status: statusFilter } : {}),
          createdAt: {
            gte: subDays(new Date(), range),
            lte: new Date(),
          },
        },
        select: { createdAt: true, total: true },
        orderBy: { createdAt: "asc" },
      });

      const aggregated = rawData.reduce((acc: Record<number, number>, curr) => {
        const timestamp = new Date(curr.createdAt).setHours(0, 0, 0, 0);
        acc[timestamp] = (acc[timestamp] ?? 0) + Number(curr.total);
        return acc;
      }, {});

      return Object.entries(aggregated)
        .map(([date, amount]) => ({ date: Number(date), amount }))
        .sort((a, b) => a.date - b.date);
    },
    ["chart-data", userId, String(range), statusFilter ?? "all", dayBucket],
    { tags: [cacheTags.invoices(userId)] },
  )();
}
