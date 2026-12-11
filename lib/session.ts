import { auth } from "./auth";
import prisma from "./db";
import { redirectLocalized } from "./i18nRedirect";

export async function requireUser() {
  const session = await auth();

  if (!session?.user) {
    return redirectLocalized("/login");
  }

  if (!session.user.isActive) {
    return redirectLocalized({
      pathname: "/login",
      query: { error: "AccountDeactivated" },
    });
  }

  return session;
}

export async function requireAdmin() {
  const session = await requireUser();

  if (!session.user.isAdmin) {
    return redirectLocalized("/dashboard");
  }

  return session;
}

export async function getRequiredUserId(): Promise<string> {
  const session = await requireUser();
  return session.user.id as string;
}

export async function requireInvoiceOwnership(invoiceId: string, userId: string): Promise<void> {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId, userId },
    select: { id: true },
  });
  if (!invoice) {
    return redirectLocalized("/dashboard/invoices");
  }
}

/**
 * Prefer requireWorkspace("invoice:read") + ownerId for team-aware checks.
 * Kept for call sites that already resolved the workspace owner id.
 */
export async function requireWorkspaceInvoiceAccess(
  invoiceId: string,
  ownerId: string,
): Promise<void> {
  return requireInvoiceOwnership(invoiceId, ownerId);
}
