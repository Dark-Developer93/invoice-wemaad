"use server";

import { redirectLocalized } from "@/lib/i18nRedirect";
import { revalidatePath, revalidateTag } from "next/cache";
import { parseWithZod } from "@conform-to/zod/v4";
import { SubmissionResult } from "@conform-to/react";
import { addDays } from "date-fns";

import { invoiceSchema } from "@/lib/zodSchemas";
import {
  calculateInvoiceTotals,
  parseInvoiceItems,
  taxDiscountFromRecord,
} from "@/lib/invoiceItems";
import prisma from "@/lib/db";
import { getUserUsage, isEmailLimitOk, type UserUsage } from "@/lib/usage";
import { dispatchInvoiceEmail } from "@/lib/email/invoice";
import { cacheTags } from "@/lib/cache";
import { requireWorkspace } from "@/lib/team/workspace";
import { TeamPermissionError } from "@/lib/team/permissions";

class InvoiceLimitReachedError extends Error {
  constructor(public usage: UserUsage) {
    super("Invoice limit reached");
  }
}

export async function createInvoice(
  _prevState: SubmissionResult<string[]> | null | undefined,
  formData: FormData
): Promise<SubmissionResult<string[]>> {
  try {
    const workspace = await requireWorkspace("invoice:write");
    const ownerId = workspace.ownerId;

    const submission = parseWithZod(formData, { schema: invoiceSchema });
    if (submission.status !== "success") {
      return { status: "error", error: { form: ["Invalid form data"] } };
    }

    let data;
    try {
      data = await prisma.$transaction(async (tx) => {
        // Serialize invoice creation per workspace owner so the usage-limit
        // check can't race with a concurrent create for the same owner.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${ownerId}))`;

        const usage = await getUserUsage(ownerId, tx);
        if (usage.invoiceLimit !== null && usage.invoicesThisMonth >= usage.invoiceLimit) {
          throw new InvoiceLimitReachedError(usage);
        }

        const { note, taxLabel, ...invoiceFields } = submission.value;
        const totals = calculateInvoiceTotals({
          items: submission.value.items,
          taxRate: submission.value.taxRate,
          discountType: submission.value.discountType,
          discountValue: submission.value.discountValue,
        });
        return tx.invoice.create({
          data: {
            ...invoiceFields,
            invoiceNote: note,
            taxLabel: taxLabel?.trim() || null,
            total: totals.total,
            userId: ownerId,
          },
        });
      });
    } catch (error) {
      if (error instanceof InvoiceLimitReachedError) {
        return {
          status: "error",
          error: { "": [`Monthly invoice limit (${error.usage.invoiceLimit}) reached on the ${error.usage.plan} plan. Upgrade to create more.`] },
        };
      }
      console.error("Failed to create invoice:", error);
      return { status: "error", error: { "": ["Failed to create invoice"] } };
    }

    try {
      const usage = await getUserUsage(ownerId);
      const shouldSendEmail = formData.get("sendEmail") !== "false";
      if (shouldSendEmail && isEmailLimitOk(usage)) {
        const client = await prisma.client.findUnique({
          where: { id: submission.value.clientId, userId: ownerId },
          include: { contactPersons: { where: { isPrimary: true }, take: 1 } },
        });

        if (client?.contactPersons[0]) {
          dispatchInvoiceEmail({
            userId: ownerId,
            clientName: client.name,
            contactEmail: client.contactPersons[0].email,
            templateName: "newInvoice",
            invoiceNumber: submission.value.invoiceNumber,
            invoiceDueDate: addDays(new Date(submission.value.date), submission.value.dueDate),
            total: Number(data.total),
            currency: submission.value.currency,
            invoiceId: data.id,
            language: data.language,
            items: submission.value.items,
            taxRate: submission.value.taxRate,
            taxLabel: submission.value.taxLabel,
            discountType: submission.value.discountType,
            discountValue: submission.value.discountValue,
          }).catch(() => { /* email is best-effort; failure creates an in-app notification */ });
        }
      }
    } catch (error) {
      console.error(`Failed to dispatch email for invoice ${data.id}:`, error);
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/invoices");
    revalidateTag(cacheTags.invoices(ownerId));
    return { status: "success", error: {} };
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return { status: "error", error: { "": ["You have read-only access and cannot create invoices."] } };
    }
    throw error;
  }
}

export async function editInvoice(
  _prevState: SubmissionResult<string[]> | null | undefined,
  formData: FormData
): Promise<SubmissionResult<string[]>> {
  try {
    const workspace = await requireWorkspace("invoice:write");
    const ownerId = workspace.ownerId;

    const invoiceId = formData.get("id");
    if (typeof invoiceId !== "string" || !invoiceId) {
      return { status: "error", error: { "": ["Invoice ID is missing"] } };
    }

    const submission = parseWithZod(formData, { schema: invoiceSchema });
    if (submission.status !== "success") {
      return submission.reply();
    }

    try {
      const { note, taxLabel, ...invoiceFields } = submission.value;
      const totals = calculateInvoiceTotals({
        items: submission.value.items,
        taxRate: submission.value.taxRate,
        discountType: submission.value.discountType,
        discountValue: submission.value.discountValue,
      });
      const data = await prisma.invoice.update({
        where: { id: invoiceId, userId: ownerId },
        data: {
          ...invoiceFields,
          invoiceNote: note,
          taxLabel: taxLabel?.trim() || null,
          total: totals.total,
          userId: ownerId,
        },
      });

      const shouldSendEmail = formData.get("sendEmail") !== "false";

      if (shouldSendEmail) {
        const [client, usage] = await Promise.all([
          prisma.client.findUnique({
            where: { id: submission.value.clientId, userId: ownerId },
            include: { contactPersons: { where: { isPrimary: true }, take: 1 } },
          }),
          getUserUsage(ownerId),
        ]);

        if (client?.contactPersons[0] && isEmailLimitOk(usage)) {
          dispatchInvoiceEmail({
            userId: ownerId,
            clientName: client.name,
            contactEmail: client.contactPersons[0].email,
            templateName: "updatedInvoice",
            invoiceNumber: submission.value.invoiceNumber,
            invoiceDueDate: addDays(new Date(submission.value.date), submission.value.dueDate),
            total: Number(data.total),
            currency: submission.value.currency,
            invoiceId: data.id,
            language: data.language,
            items: submission.value.items,
            taxRate: submission.value.taxRate,
            taxLabel: submission.value.taxLabel,
            discountType: submission.value.discountType,
            discountValue: submission.value.discountValue,
          }).catch(() => { /* email is best-effort; failure creates an in-app notification */ });
        }
      }

      revalidatePath("/dashboard");
      revalidatePath("/dashboard/invoices");
      revalidateTag(cacheTags.invoices(ownerId));
      return { status: "success", error: {} };
    } catch (error) {
      console.error("Failed to update invoice:", error);
      return { status: "error", error: { "": ["Failed to update invoice"] } };
    }
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return { status: "error", error: { "": ["You have read-only access and cannot edit invoices."] } };
    }
    throw error;
  }
}

export async function deleteInvoice(invoiceId: string) {
  try {
    const workspace = await requireWorkspace("invoice:write");
    const ownerId = workspace.ownerId;

    try {
      await prisma.invoice.delete({ where: { userId: ownerId, id: invoiceId } });
    } catch (error) {
      console.error("Failed to delete invoice:", error);
      return { error: "Failed to delete invoice" };
    }

    revalidatePath("/dashboard");
    revalidateTag(cacheTags.invoices(ownerId));
    return redirectLocalized("/dashboard/invoices");
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return { error: "You have read-only access and cannot delete invoices." };
    }
    throw error;
  }
}

export async function sendReminderEmail(invoiceId: string) {
  const workspace = await requireWorkspace("invoice:write");
  const ownerId = workspace.ownerId;

  const invoiceData = await prisma.invoice.findUnique({
    where: { id: invoiceId, userId: ownerId },
    include: {
      client: {
        include: {
          contactPersons: { where: { isPrimary: true }, take: 1 },
        },
      },
    },
  });

  if (!invoiceData || !invoiceData.client || !invoiceData.client.contactPersons[0]) {
    throw new Error("Invoice or client contact not found");
  }

  const usage = await getUserUsage(ownerId);
  if (!isEmailLimitOk(usage)) {
    throw new Error(
      `Monthly email limit (${usage.emailLimit}) reached on the ${usage.plan} plan. Upgrade your plan to send more emails.`
    );
  }

  const dueDate = addDays(new Date(invoiceData.date), invoiceData.dueDate);

  const items = parseInvoiceItems(invoiceData.items);
  const taxDiscount = taxDiscountFromRecord(invoiceData);

  await dispatchInvoiceEmail({
    userId: ownerId,
    clientName: invoiceData.client.name,
    contactEmail: invoiceData.client.contactPersons[0].email,
    templateName: "reminderInvoice",
    invoiceNumber: invoiceData.invoiceNumber,
    invoiceDueDate: dueDate,
    total: Number(invoiceData.total),
    currency: invoiceData.currency,
    invoiceId: invoiceData.id,
    language: invoiceData.language,
    items,
    taxRate: taxDiscount.taxRate,
    taxLabel: invoiceData.taxLabel,
    discountType: taxDiscount.discountType,
    discountValue: taxDiscount.discountValue,
  });
}

export async function markAsPaid(invoiceId: string) {
  try {
    const workspace = await requireWorkspace("invoice:write");
    const ownerId = workspace.ownerId;

    try {
      await prisma.invoice.update({
        where: { userId: ownerId, id: invoiceId },
        data: {
          status: "PAID",
          remindersPaused: false,
        },
      });
    } catch (error) {
      console.error("Failed to mark invoice as paid:", error);
      return { error: "Failed to update invoice status" };
    }

    revalidatePath("/dashboard");
    revalidateTag(cacheTags.invoices(ownerId));

    return redirectLocalized("/dashboard/invoices");
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return { error: "You have read-only access and cannot update invoices." };
    }
    throw error;
  }
}
