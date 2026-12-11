import { cache } from "react";

import { redirectLocalized } from "@/lib/i18nRedirect";
import { getRequiredUserId } from "@/lib/session";
import {
  assertTeamPermission,
  hasTeamPermission,
  TeamPermissionError,
  type TeamPermission,
} from "@/lib/team/permissions";
import {
  ensurePersonalTeam,
  getWorkspaceForUser,
  listUserTeams,
  loadWorkspace,
  switchActiveTeam,
  userCanAccessOwnerWorkspace,
  type WorkspaceContext,
} from "@/lib/team/access";

export type { WorkspaceContext };
export {
  ensurePersonalTeam,
  getWorkspaceForUser,
  listUserTeams,
  switchActiveTeam,
  userCanAccessOwnerWorkspace,
};

/** Per-request cached workspace for the signed-in user. */
export const getWorkspace = cache(async (): Promise<WorkspaceContext> => {
  const userId = await getRequiredUserId();
  return loadWorkspace(userId);
});

/**
 * Auth + optional permission gate. Returns workspace context with ownerId
 * for data scoping. Throws TeamPermissionError on missing permission
 * (callers map to SubmissionResult / redirect).
 */
export async function requireWorkspace(permission?: TeamPermission): Promise<WorkspaceContext> {
  const workspace = await getWorkspace();
  if (permission) {
    assertTeamPermission(workspace.role, permission);
  }
  return workspace;
}

export async function requireWorkspaceOrRedirect(
  permission: TeamPermission,
  fallbackPath = "/dashboard",
): Promise<WorkspaceContext> {
  try {
    return await requireWorkspace(permission);
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return redirectLocalized(fallbackPath);
    }
    throw error;
  }
}

export function workspaceCan(workspace: WorkspaceContext, permission: TeamPermission): boolean {
  return hasTeamPermission(workspace.role, permission);
}
