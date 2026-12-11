import type { Prisma } from "@prisma/client";

import prisma from "@/lib/db";
import { getPlanConfig } from "@/lib/planConfig";
import { planAllowsTeamSeats, type PlanType } from "@/lib/plans";

type Db = typeof prisma | Prisma.TransactionClient;

export interface SeatUsage {
  used: number;
  limit: number | null;
  memberCount: number;
  pendingInviteCount: number;
  remaining: number | null;
  allowsInvites: boolean;
}

export async function getTeamSeatUsage(teamId: string, ownerPlan: PlanType, db: Db = prisma): Promise<SeatUsage> {
  const planConfig = await getPlanConfig(ownerPlan);
  const seatLimit = planConfig.seatLimit;

  const [memberCount, pendingInviteCount] = await Promise.all([
    db.teamMember.count({ where: { teamId } }),
    db.teamInvite.count({ where: { teamId, status: "PENDING" } }),
  ]);

  const used = memberCount + pendingInviteCount;
  const remaining = seatLimit === null ? null : Math.max(0, seatLimit - used);

  return {
    used,
    limit: seatLimit,
    memberCount,
    pendingInviteCount,
    remaining,
    allowsInvites: planAllowsTeamSeats(planConfig),
  };
}

export function isSeatLimitReached(usage: SeatUsage): boolean {
  if (!usage.allowsInvites) return true;
  if (usage.limit === null) return false;
  return usage.used >= usage.limit;
}

export class SeatLimitError extends Error {
  constructor(public usage: SeatUsage) {
    const limitLabel = usage.limit === null ? "unlimited" : String(usage.limit);
    super(
      usage.allowsInvites
        ? `Seat limit reached (${usage.used}/${limitLabel}). Upgrade your plan to invite more teammates.`
        : "Team invites require Pro or Business. Upgrade your plan to collaborate.",
    );
    this.name = "SeatLimitError";
  }
}

export async function assertSeatAvailable(teamId: string, ownerPlan: PlanType, db: Db = prisma): Promise<SeatUsage> {
  const usage = await getTeamSeatUsage(teamId, ownerPlan, db);
  if (isSeatLimitReached(usage)) {
    throw new SeatLimitError(usage);
  }
  return usage;
}
