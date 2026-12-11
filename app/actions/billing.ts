"use server";

import { revalidatePath, revalidateTag } from "next/cache";

import prisma from "@/lib/db";
import { PlanType } from "@/lib/plans";
import { cacheTags } from "@/lib/cache";
import { requireWorkspace } from "@/lib/team/workspace";
import { TeamPermissionError } from "@/lib/team/permissions";

export async function requestPlanUpgrade(newPlan: PlanType) {
  try {
    const workspace = await requireWorkspace("team:manage_billing");
    const ownerId = workspace.ownerId;

    const user = await prisma.user.findUnique({
      where: { id: ownerId },
      select: { plan: true },
    });

    if (!user) {
      return { status: "error" as const, message: "User not found" };
    }

    if (user.plan === newPlan) {
      return { status: "error" as const, message: "You are already on this plan." };
    }

    // Billing is always against the workspace owner. Serialize per owner so
    // concurrent upgrade requests can't leave multiple PENDING rows.
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${ownerId}))`;

      await tx.planUpgradeRequest.updateMany({
        where: { userId: ownerId, status: "PENDING" },
        data: { status: "REJECTED", adminNote: "Superseded by a new request" },
      });

      await tx.planUpgradeRequest.create({
        data: {
          userId: ownerId,
          requestedPlan: newPlan,
          status: "PENDING",
        },
      });
    });

    revalidatePath("/dashboard/billing");
    revalidatePath(`/admin/users/${ownerId}`);
    revalidateTag(cacheTags.billing(ownerId));

    return { status: "success" as const };
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return { status: "error" as const, message: "Only the team owner can manage billing." };
    }
    console.error("Failed to request plan upgrade:", error);
    return { status: "error" as const, message: "Failed to submit upgrade request. Please try again." };
  }
}

// Not cached — same rationale as getUserUsage: pending-request status must
// always reflect the DB (E2E / admin / concurrent tab mutations can change
// rows without going through every revalidateTag call site).
export async function getUserPendingUpgradeRequest() {
  try {
    const workspace = await requireWorkspace("team:read");
    const ownerId = workspace.ownerId;

    return prisma.planUpgradeRequest.findFirst({
      where: { userId: ownerId, status: "PENDING" },
      orderBy: { createdAt: "desc" },
    });
  } catch {
    return null;
  }
}
