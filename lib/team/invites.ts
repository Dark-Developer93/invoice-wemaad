import { createHash, randomBytes } from "crypto";

import type { TeamInvite, TeamInviteStatus, TeamRole } from "@prisma/client";

export const TEAM_INVITE_EXPIRY_DAYS = 7;

export function generateInviteToken(): string {
  return randomBytes(32).toString("hex");
}

/** Stable non-reversible fingerprint for logging (never log raw tokens). */
export function inviteTokenFingerprint(token: string): string {
  return createHash("sha256").update(token).digest("hex").slice(0, 12);
}

export function inviteExpiresAt(from: Date = new Date()): Date {
  const expires = new Date(from);
  expires.setUTCDate(expires.getUTCDate() + TEAM_INVITE_EXPIRY_DAYS);
  return expires;
}

export type InviteValidationResult =
  | { ok: true; invite: TeamInvite }
  | { ok: false; reason: "not_found" | "revoked" | "accepted" | "expired" | "invalid_role" };

const NON_OWNER_ROLES: TeamRole[] = ["ADMIN", "MEMBER", "VIEWER"];

export function isAssignableInviteRole(role: TeamRole): boolean {
  return NON_OWNER_ROLES.includes(role);
}

/**
 * Pure validation of invite token state. Callers load the invite by token
 * first; this decides accept / reject without DB writes.
 */
export function validateInvite(
  invite: TeamInvite | null | undefined,
  now: Date = new Date(),
): InviteValidationResult {
  if (!invite) {
    return { ok: false, reason: "not_found" };
  }

  if (!isAssignableInviteRole(invite.role)) {
    return { ok: false, reason: "invalid_role" };
  }

  const status = invite.status as TeamInviteStatus;
  switch (status) {
    case "REVOKED":
      return { ok: false, reason: "revoked" };
    case "ACCEPTED":
      return { ok: false, reason: "accepted" };
    case "EXPIRED":
      return { ok: false, reason: "expired" };
    case "PENDING":
      if (invite.expiresAt.getTime() <= now.getTime()) {
        return { ok: false, reason: "expired" };
      }
      return { ok: true, invite };
    default: {
      const _exhaustive: never = status;
      void _exhaustive;
      return { ok: false, reason: "not_found" };
    }
  }
}
