import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { parseInvoiceItems } from "@/lib/invoiceItems";
import { getPlanConfig } from "@/lib/planConfig";
import { getUserUsage } from "@/lib/usage";
import { getWorkspaceForUser } from "@/lib/team/access";
import { hasTeamPermission } from "@/lib/team/permissions";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const workspace = await getWorkspaceForUser(session.user.id);
  if (!hasTeamPermission(workspace.role, "invoice:read")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const usage = await getUserUsage(workspace.ownerId);
  const planConfig = await getPlanConfig(usage.plan);
  if (!planConfig.analytics) {
    return NextResponse.json(
      { error: "Reports require the Starter plan or above" },
      { status: 403 }
    );
  }

  try {
    const invoices = await prisma.invoice.findMany({
      where: { userId: workspace.ownerId },
      include: { client: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });

    const headers = [
      "Invoice Number",
      "Invoice Name",
      "Client",
      "Status",
      "Date",
      "Due Date (days)",
      "Total",
      "Currency",
      "Items",
    ];

    const rows = invoices.map((inv) => {
      const items = parseInvoiceItems(inv.items);
      const itemsSummary = items
        .map((item) => `${item.description} (${item.quantity} x ${item.rate.toFixed(2)})`)
        .join("; ");

      return [
        inv.invoiceNumber,
        `"${inv.invoiceName.replace(/"/g, '""')}"`,
        `"${(inv.client?.name ?? "").replace(/"/g, '""')}"`,
        inv.status,
        new Date(inv.date).toISOString().split("T")[0],
        inv.dueDate,
        Number(inv.total).toFixed(2),
        inv.currency,
        `"${itemsSummary.replace(/"/g, '""')}"`,
      ];
    });

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": 'attachment; filename="invoices.csv"',
      },
    });
  } catch (error) {
    console.error("Failed to export report:", error);
    return NextResponse.json({ error: "Failed to generate export" }, { status: 500 });
  }
}
