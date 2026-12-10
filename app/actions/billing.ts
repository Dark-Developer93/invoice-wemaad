"use server";

import { revalidatePath, revalidateTag } from "next/cache";

import { requireUser } from "@/lib/session";
import prisma from "@/lib/db";
import { PlanType } from "@/lib/plans";
import { cacheTags } from "@/lib/cache";

export async function requestPlanUpgrade(newPlan: PlanType) {
  try {
    const session = await requireUser();

    if (!session?.user?.id) {
      return { status: "error" as const, message: "User not found" };
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { plan: true },
    });

    if (!user) {
      return { status: "error" as const, message: "User not found" };
    }

    if (user.plan === newPlan) {
      return { status: "error" as const, message: "You are already on this plan." };
    }

    // Serialize per user (Postgres advisory lock, released automatically at
    // transaction end) so two concurrent requests can't both miss each
    // other's still-uncommitted PENDING row: without the lock, a second
    // call's "reject existing pending" update could run before the first
    // call's create is visible, leaving two PENDING rows instead of
    // superseding the older one.
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${session.user.id}))`;

      await tx.planUpgradeRequest.updateMany({
        where: { userId: session.user.id, status: "PENDING" },
        data: { status: "REJECTED", adminNote: "Superseded by a new request" },
      });

      await tx.planUpgradeRequest.create({
        data: {
          userId: session.user.id,
          requestedPlan: newPlan,
          status: "PENDING",
        },
      });
    });

    revalidatePath("/dashboard/billing");
    revalidatePath(`/admin/users/${session.user.id}`);
    revalidateTag(cacheTags.billing(session.user.id));

    return { status: "success" as const };
  } catch (error) {
    console.error("Failed to request plan upgrade:", error);
    return { status: "error" as const, message: "Failed to submit upgrade request. Please try again." };
  }
}

// Not cached — same rationale as getUserUsage: pending-request status must
// always reflect the DB (E2E / admin / concurrent tab mutations can change
// rows without going through every revalidateTag call site).
export async function getUserPendingUpgradeRequest() {
  try {
    const session = await requireUser();
    const userId = session.user!.id as string;

    return prisma.planUpgradeRequest.findFirst({
      where: { userId, status: "PENDING" },
      orderBy: { createdAt: "desc" },
    });
  } catch {
    return null;
  }
}
