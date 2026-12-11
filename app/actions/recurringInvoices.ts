"use server";

import { parseWithZod } from "@conform-to/zod/v4";
import { SubmissionResult } from "@conform-to/react";

import { revalidatePath, revalidateTag } from "next/cache";

import { recurringInvoiceSchema } from "@/lib/zodSchemas";
import { getPlanConfig } from "@/lib/planConfig";
import { getUserUsage } from "@/lib/usage";
import { calculateInvoiceTotals } from "@/lib/invoiceItems";
import prisma from "@/lib/db";
import { cacheTags } from "@/lib/cache";
import { computeNextRunAt } from "@/lib/processRecurringInvoices";
import { requireWorkspace } from "@/lib/team/workspace";
import { TeamPermissionError } from "@/lib/team/permissions";

export async function createRecurringInvoice(
  _prevState: SubmissionResult<string[]> | null | undefined,
  formData: FormData
): Promise<SubmissionResult<string[]>> {
  try {
    const workspace = await requireWorkspace("recurring:write");
    const ownerId = workspace.ownerId;

    const usage = await getUserUsage(ownerId);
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
          userId: ownerId,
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
    revalidateTag(cacheTags.recurringInvoices(ownerId));
    return { status: "success", error: {} };
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return { status: "error", error: { "": ["You have read-only access and cannot manage recurring invoices."] } };
    }
    throw error;
  }
}

export async function toggleRecurringInvoice(id: string) {
  try {
    const workspace = await requireWorkspace("recurring:write");
    const ownerId = workspace.ownerId;

    try {
      const current = await prisma.recurringInvoice.findUnique({
        where: { id, userId: ownerId },
        select: { isActive: true },
      });

      if (!current) return { error: "Not found" };

      await prisma.recurringInvoice.update({
        where: { id, userId: ownerId },
        data: { isActive: !current.isActive },
      });

      revalidatePath("/dashboard/recurring-invoices");
      revalidateTag(cacheTags.recurringInvoices(ownerId));
      return { success: true };
    } catch (error) {
      console.error("Failed to toggle recurring invoice:", error);
      return { error: "Failed to update recurring invoice" };
    }
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return { error: "You have read-only access and cannot manage recurring invoices." };
    }
    throw error;
  }
}

export async function deleteRecurringInvoice(id: string) {
  try {
    const workspace = await requireWorkspace("recurring:write");
    const ownerId = workspace.ownerId;

    try {
      await prisma.recurringInvoice.delete({ where: { id, userId: ownerId } });
      revalidatePath("/dashboard/recurring-invoices");
      revalidateTag(cacheTags.recurringInvoices(ownerId));
      return { success: true };
    } catch (error) {
      console.error("Failed to delete recurring invoice:", error);
      return { error: "Failed to delete recurring invoice" };
    }
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return { error: "You have read-only access and cannot manage recurring invoices." };
    }
    throw error;
  }
}
