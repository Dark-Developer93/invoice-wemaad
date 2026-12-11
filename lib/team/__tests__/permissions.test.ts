import { describe, expect, it } from "vitest";
import {
  assertTeamPermission,
  canAssignRole,
  canManageMember,
  hasTeamPermission,
  TeamPermissionError,
} from "../permissions";

describe("hasTeamPermission", () => {
  it("gives OWNER full control including billing and settings", () => {
    expect(hasTeamPermission("OWNER", "team:manage_billing")).toBe(true);
    expect(hasTeamPermission("OWNER", "team:manage_settings")).toBe(true);
    expect(hasTeamPermission("OWNER", "team:manage_members")).toBe(true);
    expect(hasTeamPermission("OWNER", "invoice:write")).toBe(true);
  });

  it("lets ADMIN manage members and CRUD but not billing/settings", () => {
    expect(hasTeamPermission("ADMIN", "team:manage_members")).toBe(true);
    expect(hasTeamPermission("ADMIN", "invoice:write")).toBe(true);
    expect(hasTeamPermission("ADMIN", "client:write")).toBe(true);
    expect(hasTeamPermission("ADMIN", "team:manage_billing")).toBe(false);
    expect(hasTeamPermission("ADMIN", "team:manage_settings")).toBe(false);
  });

  it("lets MEMBER write invoices/clients but not manage the team", () => {
    expect(hasTeamPermission("MEMBER", "invoice:write")).toBe(true);
    expect(hasTeamPermission("MEMBER", "client:write")).toBe(true);
    expect(hasTeamPermission("MEMBER", "team:manage_members")).toBe(false);
    expect(hasTeamPermission("MEMBER", "team:manage_settings")).toBe(false);
  });

  it("restricts VIEWER to read-only access", () => {
    expect(hasTeamPermission("VIEWER", "invoice:read")).toBe(true);
    expect(hasTeamPermission("VIEWER", "client:read")).toBe(true);
    expect(hasTeamPermission("VIEWER", "dashboard:read")).toBe(true);
    expect(hasTeamPermission("VIEWER", "invoice:write")).toBe(false);
    expect(hasTeamPermission("VIEWER", "client:write")).toBe(false);
    expect(hasTeamPermission("VIEWER", "team:manage_members")).toBe(false);
  });
});

describe("assertTeamPermission", () => {
  it("throws TeamPermissionError when denied", () => {
    expect(() => assertTeamPermission("VIEWER", "invoice:write")).toThrow(
      TeamPermissionError,
    );
  });

  it("does not throw when allowed", () => {
    expect(() => assertTeamPermission("MEMBER", "invoice:write")).not.toThrow();
  });
});

describe("canAssignRole / canManageMember", () => {
  it("never allows assigning or managing OWNER", () => {
    expect(canAssignRole("OWNER", "OWNER")).toBe(false);
    expect(canManageMember("OWNER", "OWNER")).toBe(false);
    expect(canManageMember("ADMIN", "OWNER")).toBe(false);
  });

  it("lets OWNER assign any non-owner role", () => {
    expect(canAssignRole("OWNER", "ADMIN")).toBe(true);
    expect(canAssignRole("OWNER", "MEMBER")).toBe(true);
    expect(canAssignRole("OWNER", "VIEWER")).toBe(true);
  });

  it("lets ADMIN assign only MEMBER and VIEWER", () => {
    expect(canAssignRole("ADMIN", "ADMIN")).toBe(false);
    expect(canAssignRole("ADMIN", "MEMBER")).toBe(true);
    expect(canAssignRole("ADMIN", "VIEWER")).toBe(true);
    expect(canManageMember("ADMIN", "ADMIN")).toBe(false);
    expect(canManageMember("ADMIN", "MEMBER")).toBe(true);
  });

  it("denies MEMBER/VIEWER from managing anyone", () => {
    expect(canAssignRole("MEMBER", "VIEWER")).toBe(false);
    expect(canManageMember("VIEWER", "MEMBER")).toBe(false);
  });
});
