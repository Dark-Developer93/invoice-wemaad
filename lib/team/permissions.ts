import type { TeamRole } from "@prisma/client";

/**
 * Fine-grained team capabilities. Roles map to these centrally so server
 * actions and UI gates stay in sync — never scatter role comparisons.
 */
export type TeamPermission =
  | "team:read"
  | "team:manage_settings"
  | "team:manage_members"
  | "team:manage_billing"
  | "invoice:read"
  | "invoice:write"
  | "client:read"
  | "client:write"
  | "recurring:read"
  | "recurring:write"
  | "dashboard:read";

const ROLE_PERMISSIONS: Record<TeamRole, ReadonlySet<TeamPermission>> = {
  OWNER: new Set([
    "team:read",
    "team:manage_settings",
    "team:manage_members",
    "team:manage_billing",
    "invoice:read",
    "invoice:write",
    "client:read",
    "client:write",
    "recurring:read",
    "recurring:write",
    "dashboard:read",
  ]),
  ADMIN: new Set([
    "team:read",
    "team:manage_members",
    "invoice:read",
    "invoice:write",
    "client:read",
    "client:write",
    "recurring:read",
    "recurring:write",
    "dashboard:read",
  ]),
  MEMBER: new Set([
    "team:read",
    "invoice:read",
    "invoice:write",
    "client:read",
    "client:write",
    "recurring:read",
    "recurring:write",
    "dashboard:read",
  ]),
  VIEWER: new Set([
    "team:read",
    "invoice:read",
    "client:read",
    "recurring:read",
    "dashboard:read",
  ]),
};

export const ASSIGNABLE_TEAM_ROLES: TeamRole[] = ["ADMIN", "MEMBER", "VIEWER"];

export function hasTeamPermission(role: TeamRole, permission: TeamPermission): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}

export function assertTeamPermission(role: TeamRole, permission: TeamPermission): void {
  if (!hasTeamPermission(role, permission)) {
    throw new TeamPermissionError(permission, role);
  }
}

export class TeamPermissionError extends Error {
  constructor(
    public permission: TeamPermission,
    public role: TeamRole,
  ) {
    super(`Role ${role} cannot perform ${permission}`);
    this.name = "TeamPermissionError";
  }
}

/** Roles an actor may assign when inviting or updating a member. */
export function canAssignRole(actorRole: TeamRole, targetRole: TeamRole): boolean {
  if (targetRole === "OWNER") return false;
  if (!ASSIGNABLE_TEAM_ROLES.includes(targetRole)) return false;
  if (actorRole === "OWNER") return true;
  if (actorRole === "ADMIN") return targetRole === "MEMBER" || targetRole === "VIEWER";
  return false;
}

/** Whether the actor may remove / demote the target membership. */
export function canManageMember(actorRole: TeamRole, targetRole: TeamRole): boolean {
  if (targetRole === "OWNER") return false;
  if (actorRole === "OWNER") return true;
  if (actorRole === "ADMIN") return targetRole === "MEMBER" || targetRole === "VIEWER";
  return false;
}
