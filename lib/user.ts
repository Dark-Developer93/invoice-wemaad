import { cache } from "react";

import prisma from "@/lib/db";

/**
 * Per-request deduped user profile lookup. Dashboard layout + page both need
 * overlapping user fields; React.cache() ensures one query per request.
 */
export const getCachedUserProfile = cache(async (userId: string) => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      firstName: true,
      lastName: true,
      address: true,
      email: true,
      companyName: true,
      companyEmail: true,
      companyAddress: true,
      defaultInvoiceTemplate: true,
      companyLogoUrl: true,
      brandAccentColor: true,
      isAdmin: true,
      plan: true,
    },
  });
});
