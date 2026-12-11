import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/usage", () => ({
  getUserUsage: vi.fn(),
}));

vi.mock("@/lib/planConfig", () => ({
  getPlanConfig: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  default: {
    invoice: { findMany: vi.fn() },
  },
}));

vi.mock("@/lib/team/access", () => ({
  getWorkspaceForUser: vi.fn(),
}));

import { auth } from "@/lib/auth";
import { getUserUsage } from "@/lib/usage";
import { getPlanConfig } from "@/lib/planConfig";
import { getWorkspaceForUser } from "@/lib/team/access";
import prisma from "@/lib/db";
import { GET } from "../route";

const mockAuth = auth as unknown as ReturnType<typeof vi.fn>;
const mockGetUserUsage = vi.mocked(getUserUsage);
const mockGetPlanConfig = vi.mocked(getPlanConfig);
const mockGetWorkspaceForUser = vi.mocked(getWorkspaceForUser);
const mockFindMany = vi.mocked(prisma.invoice.findMany);

beforeEach(() => {
  vi.clearAllMocks();
  mockGetWorkspaceForUser.mockResolvedValue({
    userId: "user-1",
    teamId: "team-1",
    teamName: "Personal",
    ownerId: "user-1",
    role: "OWNER",
    isPersonal: true,
    ownerPlan: "STARTER",
  } as never);
});

describe("GET /api/reports/export", () => {
  it("returns 401 when unauthenticated", async () => {
    mockAuth.mockResolvedValue(null);

    const res = await GET();

    expect(res.status).toBe(401);
    expect(mockGetUserUsage).not.toHaveBeenCalled();
    expect(mockFindMany).not.toHaveBeenCalled();
  });

  it("returns 403 when the plan lacks analytics", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetUserUsage.mockResolvedValue({
      plan: "FREE",
      invoicesThisMonth: 0,
      emailsThisMonth: 0,
      invoiceLimit: 10,
      emailLimit: 20,
    });
    mockGetPlanConfig.mockResolvedValue({
      analytics: false,
    } as never);

    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(403);
    expect(body.error).toMatch(/starter/i);
    expect(mockFindMany).not.toHaveBeenCalled();
  });

  it("exports CSV when analytics is enabled", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetUserUsage.mockResolvedValue({
      plan: "STARTER",
      invoicesThisMonth: 1,
      emailsThisMonth: 0,
      invoiceLimit: 25,
      emailLimit: 50,
    });
    mockGetPlanConfig.mockResolvedValue({
      analytics: true,
    } as never);
    mockFindMany.mockResolvedValue([]);

    const res = await GET();
    const text = await res.text();

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/csv");
    expect(text).toContain("Invoice Number");
    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user-1" } })
    );
  });
});
