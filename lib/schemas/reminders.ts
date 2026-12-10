import { z } from "zod";

import { DEFAULT_REMINDER_STEPS, normalizeReminderSteps } from "@/lib/reminders";

export const reminderSettingsSchema = z.object({
  autoRemindersEnabled: z.preprocess(
    (v) => v === true || v === "true" || v === "on" || v === "1",
    z.boolean()
  ),
  autoReminderSteps: z.preprocess((v) => {
    if (typeof v === "string") {
      try {
        return JSON.parse(v);
      } catch {
        return [...DEFAULT_REMINDER_STEPS];
      }
    }
    return v;
  }, z.array(z.coerce.number().int()).transform(normalizeReminderSteps)),
});

export const invoiceAutoRemindSchema = z.object({
  invoiceId: z.string().uuid(),
  autoRemindDisabled: z.preprocess(
    (v) => v === true || v === "true" || v === "on" || v === "1",
    z.boolean()
  ),
});
