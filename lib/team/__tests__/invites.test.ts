import { describe, expect, it } from "vitest";
import type { TeamInvite } from "@prisma/client";
import {
  generateInviteToken,
  inviteExpiresAt,
  isAssignableInviteRole,
  TEAM_INVITE_EXPIRY_DAYS,
  validateInvite,
} from "../invites";

function makeInvite(overrides: Partial<TeamInvite> = {}): TeamInvite {
  const now = new Date("2026-06-01T12:00:00.000Z");
  return {
    id: "inv-1",
    teamId: "team-1",
    email: "a@example.com",
    role: "MEMBER",
    token: "tok",
    status: "PENDING",
    expiresAt: new Date("2026-06-08T12:00:00.000Z"),
    invitedById: "user-1",
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe("generateInviteToken", () => {
  it("returns a long hex token", () => {
    const token = generateInviteToken();
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    expect(generateInviteToken()).not.toBe(token);
  });
});

describe("inviteExpiresAt", () => {
  it(`expires in ${TEAM_INVITE_EXPIRY_DAYS} days`, () => {
    const from = new Date("2026-01-01T00:00:00.000Z");
    const expires = inviteExpiresAt(from);
    expect(expires.toISOString()).toBe("2026-01-08T00:00:00.000Z");
  });
});

describe("isAssignableInviteRole", () => {
  it("rejects OWNER", () => {
    expect(isAssignableInviteRole("OWNER")).toBe(false);
    expect(isAssignableInviteRole("ADMIN")).toBe(true);
  });
});

describe("validateInvite", () => {
  const now = new Date("2026-06-02T12:00:00.000Z");

  it("accepts a pending non-expired invite", () => {
    const result = validateInvite(makeInvite(), now);
    expect(result.ok).toBe(true);
  });

  it("rejects missing invites", () => {
    expect(validateInvite(null, now)).toEqual({ ok: false, reason: "not_found" });
  });

  it("rejects revoked / accepted / expired status", () => {
    expect(validateInvite(makeInvite({ status: "REVOKED" }), now).ok).toBe(false);
    expect(validateInvite(makeInvite({ status: "ACCEPTED" }), now)).toEqual({
      ok: false,
      reason: "accepted",
    });
    expect(validateInvite(makeInvite({ status: "EXPIRED" }), now)).toEqual({
      ok: false,
      reason: "expired",
    });
  });

  it("treats past expiresAt as expired even when status is PENDING", () => {
    const result = validateInvite(
      makeInvite({ expiresAt: new Date("2026-06-01T00:00:00.000Z") }),
      now,
    );
    expect(result).toEqual({ ok: false, reason: "expired" });
  });

  it("rejects OWNER role invites", () => {
    expect(validateInvite(makeInvite({ role: "OWNER" }), now)).toEqual({
      ok: false,
      reason: "invalid_role",
    });
  });
});
