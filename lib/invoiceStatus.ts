import { addDays } from "date-fns";

export type DisplayInvoiceStatus = "PAID" | "PENDING" | "OVERDUE";

export function getDisplayInvoiceStatus(invoice: {
  status: "PAID" | "PENDING";
  date: Date | string;
  dueDate: number;
}): DisplayInvoiceStatus {
  if (invoice.status === "PAID") return "PAID";
  const due = addDays(new Date(invoice.date), invoice.dueDate || 0);
  if (due.getTime() < Date.now()) return "OVERDUE";
  return "PENDING";
}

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
