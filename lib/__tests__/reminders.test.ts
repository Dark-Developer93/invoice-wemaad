import { describe, expect, it } from "vitest";
import { addDays, subDays } from "date-fns";
import {
  canAutoRemindInvoice,
  getDaysFromDue,
  hasReminderStepBeenSent,
  normalizeReminderSteps,
  selectReminderStepForToday,
  DEFAULT_REMINDER_STEPS,
} from "../reminders";

describe("selectReminderStepForToday", () => {
  const steps = [...DEFAULT_REMINDER_STEPS];

  it("selects -3 three calendar days before due", () => {
    const dueBase = new Date("2026-06-10T12:00:00Z");
    const invoice = {
      status: "PENDING" as const,
      date: subDays(dueBase, 14),
      dueDate: 14,
    };
    const now = addDays(dueBase, -3);
    expect(selectReminderStepForToday(invoice, steps, now)).toBe(-3);
  });

  it("selects 0 on the due date", () => {
    const dueBase = new Date("2026-06-10T12:00:00Z");
    const invoice = {
      status: "PENDING" as const,
      date: subDays(dueBase, 14),
      dueDate: 14,
    };
    expect(selectReminderStepForToday(invoice, steps, dueBase)).toBe(0);
  });

  it("selects 3 and 7 after due", () => {
    const dueBase = new Date("2026-06-10T12:00:00Z");
    const invoice = {
      status: "PENDING" as const,
      date: subDays(dueBase, 14),
      dueDate: 14,
    };
    expect(selectReminderStepForToday(invoice, steps, addDays(dueBase, 3))).toBe(3);
    expect(selectReminderStepForToday(invoice, steps, addDays(dueBase, 7))).toBe(7);
  });

  it("returns null when no step matches today", () => {
    const dueBase = new Date("2026-06-10T12:00:00Z");
    const invoice = {
      status: "PENDING" as const,
      date: subDays(dueBase, 14),
      dueDate: 14,
    };
    expect(selectReminderStepForToday(invoice, steps, addDays(dueBase, 1))).toBeNull();
  });
});

describe("canAutoRemindInvoice / paid+cancelled stops", () => {
  const base = {
    date: subDays(new Date(), 40),
    dueDate: 7,
    autoRemindDisabled: false,
    remindersPaused: false,
  };

  it("stops when invoice is paid", () => {
    expect(canAutoRemindInvoice({ ...base, status: "PAID" })).toBe(false);
  });

  it("stops when autoRemindDisabled", () => {
    expect(
      canAutoRemindInvoice({
        ...base,
        status: "PENDING",
        autoRemindDisabled: true,
      })
    ).toBe(false);
  });

  it("stops when remindersPaused (client payment claim)", () => {
    expect(
      canAutoRemindInvoice({
        ...base,
        status: "PENDING",
        remindersPaused: true,
      })
    ).toBe(false);
  });

  it("allows pending eligible invoices", () => {
    expect(canAutoRemindInvoice({ ...base, status: "PENDING" })).toBe(true);
  });

  it("selectReminderStepForToday returns null for paid invoices", () => {
    expect(
      selectReminderStepForToday(
        { ...base, status: "PAID" },
        [...DEFAULT_REMINDER_STEPS],
        new Date()
      )
    ).toBeNull();
  });
});

describe("hasReminderStepBeenSent (idempotency)", () => {
  it("detects already-sent steps", () => {
    expect(hasReminderStepBeenSent([-3, 0], 0)).toBe(true);
    expect(hasReminderStepBeenSent([-3, 0], 3)).toBe(false);
  });
});

describe("normalizeReminderSteps", () => {
  it("falls back to defaults when empty", () => {
    expect(normalizeReminderSteps([])).toEqual([...DEFAULT_REMINDER_STEPS]);
    expect(normalizeReminderSteps("nope")).toEqual([...DEFAULT_REMINDER_STEPS]);
  });

  it("dedupes and sorts", () => {
    expect(normalizeReminderSteps([7, -3, 7, 0])).toEqual([-3, 0, 7]);
  });
});

describe("getDaysFromDue", () => {
  it("is 0 on the due day", () => {
    const date = new Date("2026-01-01T00:00:00Z");
    expect(getDaysFromDue({ date, dueDate: 10 }, addDays(date, 10))).toBe(0);
  });
});
