import { describe, expect, it } from "vitest";
import { addDays, subDays } from "date-fns";
import { getDisplayInvoiceStatus } from "../invoiceStatus";

describe("getDisplayInvoiceStatus", () => {
  it("returns PAID when status is PAID", () => {
    expect(
      getDisplayInvoiceStatus({
        status: "PAID",
        date: subDays(new Date(), 60),
        dueDate: 7,
      })
    ).toBe("PAID");
  });

  it("returns PENDING when unpaid and not past due", () => {
    expect(
      getDisplayInvoiceStatus({
        status: "PENDING",
        date: new Date(),
        dueDate: 14,
      })
    ).toBe("PENDING");
  });

  it("returns OVERDUE when unpaid and past due date", () => {
    expect(
      getDisplayInvoiceStatus({
        status: "PENDING",
        date: subDays(new Date(), 30),
        dueDate: 7,
      })
    ).toBe("OVERDUE");
  });

  it("treats dueDate relative to invoice date", () => {
    const date = subDays(new Date(), 5);
    expect(
      getDisplayInvoiceStatus({
        status: "PENDING",
        date,
        dueDate: 10,
      })
    ).toBe("PENDING");
    expect(addDays(date, 10).getTime()).toBeGreaterThan(Date.now());
  });
});
