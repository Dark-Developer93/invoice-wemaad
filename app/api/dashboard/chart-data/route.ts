import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPlanConfig } from "@/lib/planConfig";
import { getUserUsage } from "@/lib/usage";
import {
  getDashboardChartData,
  type ChartStatusFilter,
} from "@/lib/dashboardChartData";
import { getWorkspaceForUser } from "@/lib/team/access";
import { hasTeamPermission } from "@/lib/team/permissions";

const CHART_RANGE_DEFAULT = 30;
const CHART_RANGE_MIN = 1;
const CHART_RANGE_MAX = 365;

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const workspace = await getWorkspaceForUser(session.user.id);
  if (!hasTeamPermission(workspace.role, "dashboard:read")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const usage = await getUserUsage(workspace.ownerId);
  const planConfig = await getPlanConfig(usage.plan);
  if (!planConfig.analytics) {
    return NextResponse.json(
      { error: "Analytics require the Starter plan or above" },
      { status: 403 },
    );
  }

  const { searchParams } = new URL(request.url);
  const range = Math.min(
    Math.max(parseInt(searchParams.get("range") ?? String(CHART_RANGE_DEFAULT), 10), CHART_RANGE_MIN),
    CHART_RANGE_MAX,
  );
  const statusParam = searchParams.get("status") ?? "PAID";

  type InvoiceStatus = "PAID" | "PENDING";
  const validStatuses: InvoiceStatus[] = ["PAID", "PENDING"];
  const statusFilter: ChartStatusFilter = validStatuses.includes(statusParam as InvoiceStatus)
    ? (statusParam as InvoiceStatus)
    : undefined;

  try {
    const data = await getDashboardChartData(workspace.ownerId, range, statusFilter);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Failed to fetch chart data:", error);
    return NextResponse.json({ error: "Failed to fetch chart data" }, { status: 500 });
  }
}
