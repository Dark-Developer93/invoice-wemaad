"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { parseWithZod } from "@conform-to/zod/v4";
import { SubmissionResult } from "@conform-to/react";

import { getRequiredUserId } from "@/lib/session";
import {
  reminderSettingsSchema,
  invoiceAutoRemindSchema,
} from "@/lib/zodSchemas";
import prisma from "@/lib/db";
import { cacheTags } from "@/lib/cache";
import {
  confirmClientPaymentClaim,
  resumeInvoiceReminders,
} from "@/lib/paymentClaims";

export async function updateReminderSettings(
  _prev: SubmissionResult<string[]> | null | undefined,
  formData: FormData
): Promise<SubmissionResult<string[]>> {
  const userId = await getRequiredUserId();

  const submission = parseWithZod(formData, { schema: reminderSettingsSchema });
  if (submission.status !== "success") {
    return submission.reply();
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        autoRemindersEnabled: submission.value.autoRemindersEnabled,
        autoReminderSteps: submission.value.autoReminderSteps,
      },
    });
  } catch (error) {
    console.error("Failed to update reminder settings:", error);
    return {
      status: "error",
      error: { "": ["Failed to save reminder settings"] },
    };
  }

  revalidatePath("/dashboard/profile");
  return { status: "success", error: {} };
}

export async function updateInvoiceAutoRemind(
  _prev: SubmissionResult<string[]> | null | undefined,
  formData: FormData
): Promise<SubmissionResult<string[]>> {
  const userId = await getRequiredUserId();

  const submission = parseWithZod(formData, { schema: invoiceAutoRemindSchema });
  if (submission.status !== "success") {
    return submission.reply();
  }

  try {
    await prisma.invoice.update({
      where: { id: submission.value.invoiceId, userId },
      data: { autoRemindDisabled: submission.value.autoRemindDisabled },
    });
  } catch (error) {
    console.error("Failed to update invoice auto-remind:", error);
    return {
      status: "error",
      error: { "": ["Failed to update invoice reminder setting"] },
    };
  }

  revalidateTag(cacheTags.invoices(userId));
  revalidatePath("/dashboard/invoices");
  return { status: "success", error: {} };
}

/** Issuer confirms a client's "already paid" claim → mark PAID. */
export async function confirmInvoiceClientClaim(invoiceId: string) {
  const userId = await getRequiredUserId();
  const result = await confirmClientPaymentClaim(userId, invoiceId);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return { success: true as const };
}

/** Issuer dismisses the claim and resumes automatic reminders. */
export async function resumeInvoiceAutoReminders(invoiceId: string) {
  const userId = await getRequiredUserId();
  const result = await resumeInvoiceReminders(userId, invoiceId);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return { success: true as const };
}
