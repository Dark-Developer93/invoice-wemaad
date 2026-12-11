"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { parseWithZod } from "@conform-to/zod/v4";
import type { SubmissionResult } from "@conform-to/react";
import type { TeamRole } from "@prisma/client";

import prisma from "@/lib/db";
import { cacheTags } from "@/lib/cache";
import { env } from "@/lib/env";
import { sendEmail } from "@/lib/email/index";
import { resolveEmailLocale } from "@/lib/email/getEmailMessages";
import {
  inviteTeamMemberSchema,
  inviteIdSchema,
  memberIdSchema,
  teamIdSchema,
  updateTeamMemberRoleSchema,
  updateTeamSettingsSchema,
} from "@/lib/zodSchemas";
import { canAssignRole, canManageMember, TeamPermissionError } from "@/lib/team/permissions";
import {
  generateInviteToken,
  inviteExpiresAt,
  isAssignableInviteRole,
  validateInvite,
} from "@/lib/team/invites";
import { assertSeatAvailable, getTeamSeatUsage, SeatLimitError } from "@/lib/team/seats";
import {
  getWorkspace,
  listUserTeams,
  requireWorkspace,
  switchActiveTeam,
} from "@/lib/team/workspace";
import { getRequiredUserId } from "@/lib/session";
import { auth } from "@/lib/auth";

function formError(message: string): SubmissionResult<string[]> {
  return { status: "error", error: { "": [message] } };
}

function revalidateTeam(teamId: string, ownerId: string) {
  revalidateTag(cacheTags.team(teamId));
  revalidateTag(cacheTags.billing(ownerId));
  revalidatePath("/dashboard/team");
  revalidatePath("/dashboard");
}

export async function getTeamSettingsData() {
  const workspace = await requireWorkspace("team:read");

  const [members, invites, owner] = await Promise.all([
    prisma.teamMember.findMany({
      where: { teamId: workspace.teamId },
      select: {
        id: true,
        role: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            image: true,
          },
        },
      },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    }),
    prisma.teamInvite.findMany({
      where: { teamId: workspace.teamId, status: "PENDING" },
      select: {
        id: true,
        email: true,
        role: true,
        expiresAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findUniqueOrThrow({
      where: { id: workspace.ownerId },
      select: { plan: true, email: true },
    }),
  ]);

  const seats = await getTeamSeatUsage(workspace.teamId, owner.plan);

  return {
    workspace,
    members,
    invites,
    seats,
    ownerEmail: owner.email,
  };
}

export async function getMyTeams() {
  const userId = await getRequiredUserId();
  const workspace = await getWorkspace();
  const teams = await listUserTeams(userId);
  return { teams, activeTeamId: workspace.teamId };
}

export async function updateTeamSettingsAction(
  _prev: SubmissionResult<string[]> | null | undefined,
  formData: FormData,
): Promise<SubmissionResult<string[]>> {
  try {
    const workspace = await requireWorkspace("team:manage_settings");
    const submission = parseWithZod(formData, { schema: updateTeamSettingsSchema });
    if (submission.status !== "success") return submission.reply();

    await prisma.team.update({
      where: { id: workspace.teamId },
      data: { name: submission.value.name },
    });

    revalidateTeam(workspace.teamId, workspace.ownerId);
    return { status: "success", error: {} };
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return formError("You do not have permission to update team settings.");
    }
    console.error("updateTeamSettingsAction", error);
    return formError("Failed to update team settings.");
  }
}

export async function inviteTeamMemberAction(
  _prev: SubmissionResult<string[]> | null | undefined,
  formData: FormData,
): Promise<SubmissionResult<string[]>> {
  try {
    const workspace = await requireWorkspace("team:manage_members");
    const submission = parseWithZod(formData, { schema: inviteTeamMemberSchema });
    if (submission.status !== "success") return submission.reply();

    const email = submission.value.email.trim().toLowerCase();
    const role = submission.value.role as TeamRole;

    if (!canAssignRole(workspace.role, role)) {
      return formError("You cannot invite someone with that role.");
    }

    const existingMember = await prisma.teamMember.findFirst({
      where: {
        teamId: workspace.teamId,
        user: { email: { equals: email, mode: "insensitive" } },
      },
      select: { id: true },
    });
    if (existingMember) {
      return formError("That user is already a member of this team.");
    }

    const pending = await prisma.teamInvite.findFirst({
      where: {
        teamId: workspace.teamId,
        status: "PENDING",
        email: { equals: email, mode: "insensitive" },
      },
      select: { id: true },
    });
    if (pending) {
      return formError("An invite is already pending for that email.");
    }

    const token = generateInviteToken();
    const invite = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`team-seats-${workspace.teamId}`}))`;
      await assertSeatAvailable(workspace.teamId, workspace.ownerPlan, tx);

      return tx.teamInvite.create({
        data: {
          teamId: workspace.teamId,
          email,
          role,
          token,
          expiresAt: inviteExpiresAt(),
          invitedById: workspace.userId,
        },
      });
    });

    const inviter = await prisma.user.findUniqueOrThrow({
      where: { id: workspace.userId },
      select: { firstName: true, lastName: true, email: true, locale: true },
    });
    const inviteUrl = `${env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "")}/invite/${invite.token}`;
    const locale = resolveEmailLocale(inviter.locale);
    const inviterName =
      [inviter.firstName, inviter.lastName].filter(Boolean).join(" ") || inviter.email;

    sendEmail({
      to: email,
      templateName: "teamInvite",
      locale,
      variables: {
        inviterName,
        teamName: workspace.teamName,
        role: role as "ADMIN" | "MEMBER" | "VIEWER",
        inviteUrl,
        expiresInDays: 7,
      },
    }).catch(() => {
      /* invite row already exists; user can resend */
    });

    revalidateTeam(workspace.teamId, workspace.ownerId);
    return { status: "success", error: {} };
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return formError("You do not have permission to invite members.");
    }
    if (error instanceof SeatLimitError) {
      return formError(error.message);
    }
    console.error("inviteTeamMemberAction", error);
    return formError("Failed to send invite.");
  }
}

export async function resendTeamInviteAction(inviteId: string) {
  try {
    const workspace = await requireWorkspace("team:manage_members");

    const invite = await prisma.teamInvite.findFirst({
      where: { id: inviteId, teamId: workspace.teamId, status: "PENDING" },
    });
    if (!invite) return { error: "Invite not found" };

    const token = generateInviteToken();
    const updated = await prisma.teamInvite.update({
      where: { id: invite.id },
      data: {
        token,
        expiresAt: inviteExpiresAt(),
      },
    });

    const inviter = await prisma.user.findUniqueOrThrow({
      where: { id: workspace.userId },
      select: { firstName: true, lastName: true, email: true, locale: true },
    });
    const inviteUrl = `${env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "")}/invite/${updated.token}`;
    const locale = resolveEmailLocale(inviter.locale);
    const inviterName =
      [inviter.firstName, inviter.lastName].filter(Boolean).join(" ") || inviter.email;

    await sendEmail({
      to: invite.email,
      templateName: "teamInvite",
      locale,
      variables: {
        inviterName,
        teamName: workspace.teamName,
        role: invite.role as "ADMIN" | "MEMBER" | "VIEWER",
        inviteUrl,
        expiresInDays: 7,
      },
    });

    revalidateTeam(workspace.teamId, workspace.ownerId);
    return { success: true };
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return { error: "Permission denied" };
    }
    console.error("resendTeamInviteAction", error);
    return { error: "Failed to resend invite" };
  }
}

export async function revokeTeamInviteAction(
  _prev: SubmissionResult<string[]> | null | undefined,
  formData: FormData,
): Promise<SubmissionResult<string[]>> {
  try {
    const workspace = await requireWorkspace("team:manage_members");
    const submission = parseWithZod(formData, { schema: inviteIdSchema });
    if (submission.status !== "success") return submission.reply();

    const result = await prisma.teamInvite.updateMany({
      where: {
        id: submission.value.inviteId,
        teamId: workspace.teamId,
        status: "PENDING",
      },
      data: { status: "REVOKED" },
    });
    if (result.count === 0) return formError("Invite not found.");

    revalidateTeam(workspace.teamId, workspace.ownerId);
    return { status: "success", error: {} };
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return formError("You do not have permission to revoke invites.");
    }
    console.error("revokeTeamInviteAction", error);
    return formError("Failed to revoke invite.");
  }
}

export async function updateTeamMemberRoleAction(
  _prev: SubmissionResult<string[]> | null | undefined,
  formData: FormData,
): Promise<SubmissionResult<string[]>> {
  try {
    const workspace = await requireWorkspace("team:manage_members");
    const submission = parseWithZod(formData, { schema: updateTeamMemberRoleSchema });
    if (submission.status !== "success") return submission.reply();

    const member = await prisma.teamMember.findFirst({
      where: { id: submission.value.memberId, teamId: workspace.teamId },
      select: { id: true, role: true, userId: true },
    });
    if (!member) return formError("Member not found.");
    if (!canManageMember(workspace.role, member.role)) {
      return formError("You cannot change that member's role.");
    }
    if (!canAssignRole(workspace.role, submission.value.role)) {
      return formError("You cannot assign that role.");
    }
    if (member.userId === workspace.userId) {
      return formError("You cannot change your own role.");
    }

    await prisma.teamMember.update({
      where: { id: member.id },
      data: { role: submission.value.role },
    });

    revalidateTeam(workspace.teamId, workspace.ownerId);
    return { status: "success", error: {} };
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return formError("You do not have permission to change roles.");
    }
    console.error("updateTeamMemberRoleAction", error);
    return formError("Failed to update role.");
  }
}

export async function removeTeamMemberAction(
  _prev: SubmissionResult<string[]> | null | undefined,
  formData: FormData,
): Promise<SubmissionResult<string[]>> {
  try {
    const workspace = await requireWorkspace("team:manage_members");
    const submission = parseWithZod(formData, { schema: memberIdSchema });
    if (submission.status !== "success") return submission.reply();

    const member = await prisma.teamMember.findFirst({
      where: { id: submission.value.memberId, teamId: workspace.teamId },
      select: { id: true, role: true, userId: true },
    });
    if (!member) return formError("Member not found.");
    if (!canManageMember(workspace.role, member.role)) {
      return formError("You cannot remove that member.");
    }
    if (member.userId === workspace.userId) {
      return formError("You cannot remove yourself. Leave the team instead.");
    }

    await prisma.$transaction(async (tx) => {
      await tx.teamMember.delete({ where: { id: member.id } });
      await tx.user.updateMany({
        where: { id: member.userId, activeTeamId: workspace.teamId },
        data: { activeTeamId: null },
      });
    });

    revalidateTeam(workspace.teamId, workspace.ownerId);
    return { status: "success", error: {} };
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return formError("You do not have permission to remove members.");
    }
    console.error("removeTeamMemberAction", error);
    return formError("Failed to remove member.");
  }
}

export async function leaveTeamAction() {
  try {
    const workspace = await requireWorkspace("team:read");
    if (workspace.role === "OWNER") {
      return { error: "Owners cannot leave their team. Transfer ownership first." };
    }

    await prisma.$transaction(async (tx) => {
      await tx.teamMember.delete({
        where: {
          teamId_userId: { teamId: workspace.teamId, userId: workspace.userId },
        },
      });
      await tx.user.update({
        where: { id: workspace.userId },
        data: { activeTeamId: null },
      });
    });

    revalidateTeam(workspace.teamId, workspace.ownerId);
    return { success: true };
  } catch (error) {
    console.error("leaveTeamAction", error);
    return { error: "Failed to leave team" };
  }
}

export async function switchTeamAction(
  _prev: SubmissionResult<string[]> | null | undefined,
  formData: FormData,
): Promise<SubmissionResult<string[]>> {
  try {
    const userId = await getRequiredUserId();
    const submission = parseWithZod(formData, { schema: teamIdSchema });
    if (submission.status !== "success") return submission.reply();

    await switchActiveTeam(userId, submission.value.teamId);
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/team");
    revalidatePath("/dashboard/invoices");
    revalidatePath("/dashboard/clients");
    return { status: "success", error: {} };
  } catch (error) {
    console.error("switchTeamAction", error);
    return formError(error instanceof Error ? error.message : "Failed to switch team.");
  }
}

export async function getInvitePreview(token: string) {
  const invite = await prisma.teamInvite.findUnique({
    where: { token },
    include: {
      team: { select: { name: true, id: true } },
      invitedBy: { select: { firstName: true, lastName: true, email: true } },
    },
  });

  const validation = validateInvite(invite);
  if (!validation.ok || !invite) {
    return { ok: false as const, reason: validation.ok ? "not_found" : validation.reason };
  }

  return {
    ok: true as const,
    email: invite.email,
    role: invite.role,
    teamName: invite.team.name,
    teamId: invite.team.id,
    expiresAt: invite.expiresAt,
    invitedByName:
      [invite.invitedBy.firstName, invite.invitedBy.lastName].filter(Boolean).join(" ") ||
      invite.invitedBy.email,
  };
}

export async function acceptTeamInviteAction(token: string) {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) {
    return { status: "auth_required" as const };
  }

  const userId = session.user.id;
  const userEmail = session.user.email.toLowerCase();

  try {
    const result = await prisma.$transaction(async (tx) => {
      const invite = await tx.teamInvite.findUnique({ where: { token } });
      const validation = validateInvite(invite);
      if (!validation.ok || !invite) {
        return { status: "error" as const, message: validation.ok ? "Invite not found" : validation.reason };
      }

      if (invite.email.toLowerCase() !== userEmail) {
        return {
          status: "error" as const,
          message: "Sign in with the email address this invite was sent to.",
        };
      }

      if (!isAssignableInviteRole(invite.role)) {
        return { status: "error" as const, message: "Invalid invite role" };
      }

      const team = await tx.team.findUniqueOrThrow({
        where: { id: invite.teamId },
        select: { id: true, ownerId: true, owner: { select: { plan: true } } },
      });

      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`team-seats-${team.id}`}))`;

      const existing = await tx.teamMember.findUnique({
        where: { teamId_userId: { teamId: team.id, userId } },
        select: { id: true },
      });
      if (!existing) {
        await assertSeatAvailable(team.id, team.owner.plan, tx);
        await tx.teamMember.create({
          data: { teamId: team.id, userId, role: invite.role },
        });
      }

      await tx.teamInvite.update({
        where: { id: invite.id },
        data: { status: "ACCEPTED" },
      });

      await tx.user.update({
        where: { id: userId },
        data: { activeTeamId: team.id },
      });

      return { status: "success" as const, teamId: team.id, ownerId: team.ownerId };
    });

    if (result.status === "success") {
      revalidateTeam(result.teamId, result.ownerId);
    }
    return result;
  } catch (error) {
    if (error instanceof SeatLimitError) {
      return { status: "error" as const, message: error.message };
    }
    console.error("acceptTeamInviteAction", error);
    return { status: "error" as const, message: "Failed to accept invite" };
  }
}
