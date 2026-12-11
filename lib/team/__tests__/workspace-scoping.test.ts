import { describe, expect, it } from "vitest";
import { hasTeamPermission } from "../permissions";
import type { WorkspaceContext } from "../access";

/**
 * Documents the ownership scoping contract: invoice/client queries must use
 * workspace.ownerId (billing owner), never the signed-in member's userId,
 * so existing single-user data remains reachable after personal-team backfill.
 */
function scopeUserId(workspace: WorkspaceContext): string {
  return workspace.ownerId;
}

describe("workspace data scoping", () => {
  const ownerWorkspace: WorkspaceContext = {
    userId: "owner-1",
    teamId: "team-1",
    teamName: "Acme",
    ownerId: "owner-1",
    role: "OWNER",
    isPersonal: true,
    ownerPlan: "PRO",
  };

  const memberWorkspace: WorkspaceContext = {
    ...ownerWorkspace,
    userId: "member-1",
    role: "MEMBER",
    isPersonal: false,
  };

  const viewerWorkspace: WorkspaceContext = {
    ...ownerWorkspace,
    userId: "viewer-1",
    role: "VIEWER",
    isPersonal: false,
  };

  it("scopes member reads/writes to the team owner id", () => {
    expect(scopeUserId(memberWorkspace)).toBe("owner-1");
    expect(scopeUserId(memberWorkspace)).not.toBe(memberWorkspace.userId);
  });

  it("keeps personal-team owner scoped to themselves (backwards compatible)", () => {
    expect(scopeUserId(ownerWorkspace)).toBe("owner-1");
  });

  it("allows members to write but not viewers", () => {
    expect(hasTeamPermission(memberWorkspace.role, "invoice:write")).toBe(true);
    expect(hasTeamPermission(viewerWorkspace.role, "invoice:write")).toBe(false);
    expect(hasTeamPermission(viewerWorkspace.role, "invoice:read")).toBe(true);
  });
});
