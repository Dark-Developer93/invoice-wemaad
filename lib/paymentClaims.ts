import { revalidatePath, revalidateTag } from "next/cache";

import prisma from "@/lib/db";
import { cacheTags } from "@/lib/cache";
import { notifyIssuerOfPaymentClaim } from "@/lib/email/paymentClaim";
import { checkRateLimit } from "@/lib/rateLimit";
import { verifyActionToken } from "@/lib/actionTokens";
import { verifyInvoiceToken } from "@/lib/urls";

export type ClaimPaymentResult =
  | { ok: true; alreadyClaimed: boolean }
  | { ok: false; error: "invalid_token" | "expired" | "rate_limited" | "not_found" | "already_paid" };

/**
 * Client reports they already paid. Does NOT mark the invoice PAID.
 * Pauses automatic reminders for this invoice and emails the invoice issuer
 * (the app user who created it) — never platform admins.
 */
export async function claimInvoiceAlreadyPaid(opts: {
  invoiceId: string;
  /** Dedicated payment-claim HMAC token (preferred). */
  claimToken?: string | null;
  /** Share-page token accepted as fallback when claimToken is absent. */
  shareToken?: string | null;
  note?: string | null;
  rateLimitKey: string;
}): Promise<ClaimPaymentResult> {
  const allowed = await checkRateLimit(
    `payment-claim:${opts.rateLimitKey}:${opts.invoiceId}`,
    5,
    60 * 60 * 1000
  );
  if (!allowed) return { ok: false, error: "rate_limited" };

  let tokenOk = false;
  if (opts.claimToken) {
    const v = verifyActionToken(opts.invoiceId, "payment_claim", opts.claimToken);
    if (v.valid) tokenOk = true;
    else if (v.reason === "expired") return { ok: false, error: "expired" };
  }
  if (!tokenOk && opts.shareToken) {
    const v = verifyInvoiceToken(opts.invoiceId, opts.shareToken);
    if (v.valid) tokenOk = true;
    else if (v.reason === "expired") return { ok: false, error: "expired" };
  }
  if (!tokenOk) return { ok: false, error: "invalid_token" };

  const invoice = await prisma.invoice.findUnique({
    where: { id: opts.invoiceId },
    select: {
      id: true,
      userId: true,
      status: true,
      invoiceNumber: true,
      invoiceName: true,
      total: true,
      currency: true,
      language: true,
      clientPaymentClaimedAt: true,
      client: { select: { name: true } },
      User: {
        select: {
          id: true,
          email: true,
          firstName: true,
          locale: true,
        },
      },
    },
  });

  if (!invoice || !invoice.userId || !invoice.User) {
    return { ok: false, error: "not_found" };
  }
  if (invoice.status === "PAID") {
    return { ok: false, error: "already_paid" };
  }

  if (invoice.clientPaymentClaimedAt) {
    return { ok: true, alreadyClaimed: true };
  }

  const note =
    opts.note && opts.note.trim().length > 0
      ? opts.note.trim().slice(0, 500)
      : null;

  await prisma.invoice.update({
    where: { id: invoice.id },
    data: {
      remindersPaused: true,
      clientPaymentClaimedAt: new Date(),
      clientPaymentClaimNote: note,
    },
  });

  const issuer = invoice.User;
  await prisma.notification.create({
    data: {
      userId: issuer.id,
      title: "Client says they paid",
      message: `Client reported payment for invoice #${invoice.invoiceNumber}${
        invoice.client?.name ? ` (${invoice.client.name})` : ""
      }. Confirm paid or resume reminders.`,
      href: "/dashboard/invoices",
    },
  });

  revalidateTag(cacheTags.invoices(issuer.id));
  revalidateTag(cacheTags.notifications(issuer.id));
  revalidatePath("/dashboard/invoices");

  notifyIssuerOfPaymentClaim({
    issuerEmail: issuer.email,
    issuerName: issuer.firstName,
    issuerLocale: issuer.locale,
    clientName: invoice.client?.name ?? "Client",
    invoiceNumber: invoice.invoiceNumber,
    invoiceName: invoice.invoiceName,
    total: Number(invoice.total),
    currency: invoice.currency,
    note,
  }).catch((err) => {
    console.error(
      `Failed to email issuer about payment claim for invoice ${invoice.id}:`,
      err
    );
  });

  return { ok: true, alreadyClaimed: false };
}

/**
 * Invoice issuer confirms the client's claim — marks invoice PAID and clears
 * the claim/pause flags (reminders already stop because status is PAID).
 */
export async function confirmClientPaymentClaim(
  userId: string,
  invoiceId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const updated = await prisma.invoice.updateMany({
      where: {
        id: invoiceId,
        userId,
        status: "PENDING",
        clientPaymentClaimedAt: { not: null },
      },
      data: {
        status: "PAID",
        remindersPaused: false,
        // Keep claim timestamp for history; clear note optional — keep both.
      },
    });
    if (updated.count === 0) {
      return { ok: false, error: "Invoice not found or not claimable" };
    }
    revalidateTag(cacheTags.invoices(userId));
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/invoices");
    return { ok: true };
  } catch (error) {
    console.error("confirmClientPaymentClaim failed:", error);
    return { ok: false, error: "Failed to confirm payment" };
  }
}

/**
 * Invoice issuer dismisses the claim and resumes automatic reminders.
 */
export async function resumeInvoiceReminders(
  userId: string,
  invoiceId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const updated = await prisma.invoice.updateMany({
      where: {
        id: invoiceId,
        userId,
        status: "PENDING",
      },
      data: {
        remindersPaused: false,
        clientPaymentClaimedAt: null,
        clientPaymentClaimNote: null,
      },
    });
    if (updated.count === 0) {
      return { ok: false, error: "Invoice not found" };
    }
    revalidateTag(cacheTags.invoices(userId));
    revalidatePath("/dashboard/invoices");
    return { ok: true };
  } catch (error) {
    console.error("resumeInvoiceReminders failed:", error);
    return { ok: false, error: "Failed to resume reminders" };
  }
}
