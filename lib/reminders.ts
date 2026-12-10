import { addDays, differenceInCalendarDays, startOfDay } from "date-fns";

/** Default steps: 3 days before, on due date, 3 and 7 days after. */
export const DEFAULT_REMINDER_STEPS = [-3, 0, 3, 7] as const;

export type ReminderCandidate = {
  status: "PAID" | "PENDING";
  date: Date | string;
  dueDate: number;
  autoRemindDisabled?: boolean;
  remindersPaused?: boolean;
};

/**
 * Absolute due date for an invoice (invoice.date + dueDate days).
 */
export function getInvoiceDueDate(invoice: {
  date: Date | string;
  dueDate: number;
}): Date {
  return addDays(new Date(invoice.date), invoice.dueDate || 0);
}

/**
 * Calendar-day offset of `now` relative to the invoice due date.
 * Negative = before due, 0 = due day, positive = after due.
 */
export function getDaysFromDue(
  invoice: { date: Date | string; dueDate: number },
  now: Date = new Date()
): number {
  const due = startOfDay(getInvoiceDueDate(invoice));
  return differenceInCalendarDays(startOfDay(now), due);
}

/**
 * Whether automatic reminders may run for this invoice (ignores user toggle).
 * Stops for paid (non-PENDING), per-invoice opt-out, and client payment claims.
 */
export function canAutoRemindInvoice(invoice: ReminderCandidate): boolean {
  if (invoice.status !== "PENDING") return false;
  if (invoice.autoRemindDisabled) return false;
  if (invoice.remindersPaused) return false;
  return true;
}

/**
 * Which configured step (if any) should fire today for this invoice.
 * Returns null when no step matches or the invoice is not eligible.
 */
export function selectReminderStepForToday(
  invoice: ReminderCandidate,
  steps: readonly number[],
  now: Date = new Date()
): number | null {
  if (!canAutoRemindInvoice(invoice)) return null;
  if (!steps.length) return null;

  const daysFromDue = getDaysFromDue(invoice, now);
  const sorted = [...new Set(steps)].sort((a, b) => a - b);
  if (sorted.includes(daysFromDue)) return daysFromDue;
  return null;
}

/**
 * True when this step has already been recorded (idempotency).
 */
export function hasReminderStepBeenSent(
  sentSteps: readonly number[],
  step: number
): boolean {
  return sentSteps.includes(step);
}

/**
 * Normalize / validate user-selected steps. Keeps unique integers in
 * [-30, 60], sorted ascending. Falls back to defaults when empty/invalid.
 */
export function normalizeReminderSteps(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [...DEFAULT_REMINDER_STEPS];
  const parsed = raw
    .map((v) => (typeof v === "number" ? v : Number(v)))
    .filter((n) => Number.isInteger(n) && n >= -30 && n <= 60);
  const unique = [...new Set(parsed)].sort((a, b) => a - b);
  return unique.length > 0 ? unique : [...DEFAULT_REMINDER_STEPS];
}
