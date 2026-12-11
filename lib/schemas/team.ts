import { z } from "zod";

export const teamInviteRoleSchema = z.enum(["ADMIN", "MEMBER", "VIEWER"]);

export const inviteTeamMemberSchema = z.object({
  email: z.string().email().max(200),
  role: teamInviteRoleSchema,
});

export const updateTeamMemberRoleSchema = z.object({
  memberId: z.string().min(1),
  role: teamInviteRoleSchema,
});

export const teamIdSchema = z.object({
  teamId: z.string().min(1),
});

export const inviteIdSchema = z.object({
  inviteId: z.string().min(1),
});

export const memberIdSchema = z.object({
  memberId: z.string().min(1),
});

export const updateTeamSettingsSchema = z.object({
  name: z.string().trim().min(2).max(200),
});
