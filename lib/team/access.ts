import type { Prisma, TeamRole } from "@prisma/client";

import prisma from "@/lib/db";
import type { PlanType } from "@/lib/plans";

type Db = typeof prisma | Prisma.TransactionClient;

export interface WorkspaceContext {
  /** Signed-in user. */
  userId: string;
  /** Active team id. */
  teamId: string;
  teamName: string;
  /** Billing / data owner — use this for Invoice/Client/Recurring where clauses. */
  ownerId: string;
  role: TeamRole;
  isPersonal: boolean;
  ownerPlan: PlanType;
}

function personalTeamName(user: {
  companyName: string | null;
  firstName: string | null;
}): string {
  const base = user.companyName?.trim() || user.firstName?.trim() || "Personal";
  return `${base}'s workspace`;
}

/**
 * Ensure the user owns a personal team and has an OWNER membership.
 * Idempotent — safe to call on every request.
 */
export async function ensurePersonalTeam(userId: string, db: Db = prisma): Promise<string> {
  const existing = await db.team.findFirst({
    where: { ownerId: userId, isPersonal: true },
    select: { id: true },
  });
  if (existing) {
    const membership = await db.teamMember.findUnique({
      where: { teamId_userId: { teamId: existing.id, userId } },
      select: { id: true },
    });
    if (!membership) {
      await db.teamMember.create({
        data: { teamId: existing.id, userId, role: "OWNER" },
      });
    }
    return existing.id;
  }

  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { companyName: true, firstName: true },
  });

  const team = await db.team.create({
    data: {
      name: personalTeamName(user),
      ownerId: userId,
      isPersonal: true,
      members: {
        create: { userId, role: "OWNER" },
      },
    },
    select: { id: true },
  });

  return team.id;
}

async function resolveActiveTeamId(userId: string, db: Db = prisma): Promise<string> {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { activeTeamId: true },
  });

  if (user.activeTeamId) {
    const membership = await db.teamMember.findUnique({
      where: { teamId_userId: { teamId: user.activeTeamId, userId } },
      select: { id: true },
    });
    if (membership) return user.activeTeamId;
  }

  const personalTeamId = await ensurePersonalTeam(userId, db);

  await db.user.update({
    where: { id: userId },
    data: { activeTeamId: personalTeamId },
  });

  return personalTeamId;
}

export async function loadWorkspace(userId: string, db: Db = prisma): Promise<WorkspaceContext> {
  let teamId = await resolveActiveTeamId(userId, db);

  let membership = await db.teamMember.findUnique({
    where: { teamId_userId: { teamId, userId } },
    select: {
      role: true,
      team: {
        select: {
          id: true,
          name: true,
          ownerId: true,
          isPersonal: true,
          owner: { select: { plan: true } },
        },
      },
    },
  });

  if (!membership) {
    teamId = await ensurePersonalTeam(userId, db);
    await db.user.update({
      where: { id: userId },
      data: { activeTeamId: teamId },
    });
    membership = await db.teamMember.findUnique({
      where: { teamId_userId: { teamId, userId } },
      select: {
        role: true,
        team: {
          select: {
            id: true,
            name: true,
            ownerId: true,
            isPersonal: true,
            owner: { select: { plan: true } },
          },
        },
      },
    });
  }

  if (!membership) {
    throw new Error("Failed to resolve workspace membership");
  }

  return {
    userId,
    teamId: membership.team.id,
    teamName: membership.team.name,
    ownerId: membership.team.ownerId,
    role: membership.role,
    isPersonal: membership.team.isPersonal,
    ownerPlan: membership.team.owner.plan as PlanType,
  };
}

/** Workspace lookup without redirect — for API route handlers using auth(). */
export async function getWorkspaceForUser(userId: string): Promise<WorkspaceContext> {
  return loadWorkspace(userId);
}

/**
 * True when the user owns the workspace or is a member of any team owned by
 * `ownerId`. Used by PDF/API routes that receive a resource id rather than
 * going through the active-team context.
 */
export async function userCanAccessOwnerWorkspace(
  userId: string,
  ownerId: string,
): Promise<boolean> {
  if (userId === ownerId) return true;
  const membership = await prisma.teamMember.findFirst({
    where: { userId, team: { ownerId } },
    select: { id: true },
  });
  return !!membership;
}

export async function listUserTeams(userId: string) {
  const memberships = await prisma.teamMember.findMany({
    where: { userId },
    select: {
      role: true,
      team: {
        select: {
          id: true,
          name: true,
          isPersonal: true,
          ownerId: true,
        },
      },
    },
    orderBy: [{ team: { isPersonal: "desc" } }, { team: { name: "asc" } }],
  });

  return memberships.map((m) => ({
    teamId: m.team.id,
    name: m.team.name,
    role: m.role,
    isPersonal: m.team.isPersonal,
    isOwner: m.team.ownerId === userId,
  }));
}

export async function switchActiveTeam(userId: string, teamId: string): Promise<void> {
  const membership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId, userId } },
    select: { id: true },
  });
  if (!membership) {
    throw new Error("You are not a member of that team");
  }
  await prisma.user.update({
    where: { id: userId },
    data: { activeTeamId: teamId },
  });
}
