import { getInvoiceDueDate } from "@/lib/reminders";

export type DisplayInvoiceStatus = "PAID" | "PENDING" | "OVERDUE";

export function getDisplayInvoiceStatus(
  invoice: {
    status: "PAID" | "PENDING";
    date: Date | string;
    dueDate: number;
  },
  now: Date = new Date()
): DisplayInvoiceStatus {
  if (invoice.status === "PAID") return "PAID";
  const due = getInvoiceDueDate(invoice);
  if (due.getTime() < now.getTime()) return "OVERDUE";
  return "PENDING";
}

/** Re-export so callers share one due-date helper. */
export { getInvoiceDueDate } from "@/lib/reminders";

export function statusBadgeClass(status: DisplayInvoiceStatus): string {
  switch (status) {
    case "PAID":
      return "bg-status-paid text-status-paid-fg border-transparent";
    case "PENDING":
      return "bg-status-pending text-status-pending-fg border-transparent";
    case "OVERDUE":
      return "bg-status-overdue text-status-overdue-fg border-transparent";
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}
