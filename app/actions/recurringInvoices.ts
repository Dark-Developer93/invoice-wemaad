"use server";

import { parseWithZod } from "@conform-to/zod/v4";
import { SubmissionResult } from "@conform-to/react";

import { revalidatePath, revalidateTag } from "next/cache";

import { getRequiredUserId } from "@/lib/session";
import { recurringInvoiceSchema } from "@/lib/zodSchemas";
import { getPlanConfig } from "@/lib/planConfig";
import { getUserUsage } from "@/lib/usage";
import { calculateInvoiceTotals } from "@/lib/invoiceItems";
import prisma from "@/lib/db";
import { cacheTags } from "@/lib/cache";
import { computeNextRunAt } from "@/lib/processRecurringInvoices";

export async function createRecurringInvoice(
  _prevState: SubmissionResult<string[]> | null | undefined,
  formData: FormData
): Promise<SubmissionResult<string[]>> {
  const userId = await getRequiredUserId();

  const usage = await getUserUsage(userId);
  const planConfig = await getPlanConfig(usage.plan);
  if (!planConfig.recurringInvoices) {
    return {
      status: "error",
      error: { "": ["Recurring invoices require a Starter plan or above."] },
    };
  }

  const submission = parseWithZod(formData, { schema: recurringInvoiceSchema });
  if (submission.status !== "success") {
    return submission.reply();
  }

  const { interval, startDate, endDate, note, clientId, taxLabel, ...rest } =
    submission.value;
  const start = new Date(startDate);
  const nextRunAt = start <= new Date() ? computeNextRunAt(start, interval) : start;
  const totals = calculateInvoiceTotals({
    items: rest.items,
    taxRate: rest.taxRate,
    discountType: rest.discountType,
    discountValue: rest.discountValue,
  });

  try {
    await prisma.recurringInvoice.create({
      data: {
        interval,
        startDate: start,
        endDate: endDate ? new Date(endDate) : null,
        nextRunAt,
        invoiceNote: note,
        clientId,
        userId,
        ...rest,
        taxLabel: taxLabel?.trim() || null,
        total: totals.total,
      },
    });
  } catch (error) {
    console.error("Failed to create recurring invoice:", error);
    return { status: "error", error: { "": ["Failed to create recurring invoice"] } };
  }

  revalidatePath("/dashboard/recurring-invoices");
  revalidateTag(cacheTags.recurringInvoices(userId));
  return { status: "success", error: {} };
}

export async function toggleRecurringInvoice(id: string) {
  const userId = await getRequiredUserId();

  try {
    const current = await prisma.recurringInvoice.findUnique({
      where: { id, userId },
      select: { isActive: true },
    });

    if (!current) return { error: "Not found" };

    await prisma.recurringInvoice.update({
      where: { id, userId },
      data: { isActive: !current.isActive },
    });

    revalidatePath("/dashboard/recurring-invoices");
    revalidateTag(cacheTags.recurringInvoices(userId));
    return { success: true };
  } catch (error) {
    console.error("Failed to toggle recurring invoice:", error);
    return { error: "Failed to update recurring invoice" };
  }
}

export async function deleteRecurringInvoice(id: string) {
  const userId = await getRequiredUserId();

  try {
    await prisma.recurringInvoice.delete({ where: { id, userId } });
    revalidatePath("/dashboard/recurring-invoices");
    revalidateTag(cacheTags.recurringInvoices(userId));
    return { success: true };
  } catch (error) {
    console.error("Failed to delete recurring invoice:", error);
    return { error: "Failed to delete recurring invoice" };
  }
}
