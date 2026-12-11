import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({
  default: {
    teamMember: { count: vi.fn() },
    teamInvite: { count: vi.fn() },
  },
}));

vi.mock("@/lib/planConfig", () => ({
  getPlanConfig: vi.fn(),
}));

import prisma from "@/lib/db";
import { getPlanConfig } from "@/lib/planConfig";
import {
  assertSeatAvailable,
  getTeamSeatUsage,
  isSeatLimitReached,
  SeatLimitError,
} from "../seats";

const db = prisma as unknown as {
  teamMember: { count: ReturnType<typeof vi.fn> };
  teamInvite: { count: ReturnType<typeof vi.fn> };
};

const mockGetPlanConfig = vi.mocked(getPlanConfig);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getTeamSeatUsage / isSeatLimitReached", () => {
  it("counts members + pending invites against the plan seat limit", async () => {
    mockGetPlanConfig.mockResolvedValue({
      price: 19,
      invoiceLimit: 100,
      emailLimit: 500,
      seatLimit: 5,
      recurringInvoices: true,
      analytics: true,
      customBranding: true,
      teamCollaboration: true,
      apiAccess: false,
      multiUser: false,
      description: "",
      extraFeatures: [],
      popular: true,
    });
    db.teamMember.count.mockResolvedValue(3);
    db.teamInvite.count.mockResolvedValue(1);

    const usage = await getTeamSeatUsage("team-1", "PRO");
    expect(usage.used).toBe(4);
    expect(usage.limit).toBe(5);
    expect(usage.remaining).toBe(1);
    expect(usage.allowsInvites).toBe(true);
    expect(isSeatLimitReached(usage)).toBe(false);
  });

  it("marks FREE/STARTER (seatLimit 1) as unable to invite", async () => {
    mockGetPlanConfig.mockResolvedValue({
      price: 0,
      invoiceLimit: 10,
      emailLimit: 20,
      seatLimit: 1,
      recurringInvoices: false,
      analytics: false,
      customBranding: false,
      teamCollaboration: false,
      apiAccess: false,
      multiUser: false,
      description: "",
      extraFeatures: [],
      popular: false,
    });
    db.teamMember.count.mockResolvedValue(1);
    db.teamInvite.count.mockResolvedValue(0);

    const usage = await getTeamSeatUsage("team-1", "FREE");
    expect(usage.allowsInvites).toBe(false);
    expect(isSeatLimitReached(usage)).toBe(true);
  });

  it("treats null seatLimit as unlimited", async () => {
    mockGetPlanConfig.mockResolvedValue({
      price: null,
      invoiceLimit: null,
      emailLimit: null,
      seatLimit: null,
      recurringInvoices: true,
      analytics: true,
      customBranding: true,
      teamCollaboration: true,
      apiAccess: false,
      multiUser: true,
      description: "",
      extraFeatures: [],
      popular: false,
    });
    db.teamMember.count.mockResolvedValue(50);
    db.teamInvite.count.mockResolvedValue(10);

    const usage = await getTeamSeatUsage("team-1", "BUSINESS");
    expect(usage.remaining).toBeNull();
    expect(isSeatLimitReached(usage)).toBe(false);
  });
});

describe("assertSeatAvailable", () => {
  it("throws SeatLimitError when at capacity", async () => {
    mockGetPlanConfig.mockResolvedValue({
      price: 19,
      invoiceLimit: 100,
      emailLimit: 500,
      seatLimit: 2,
      recurringInvoices: true,
      analytics: true,
      customBranding: true,
      teamCollaboration: true,
      apiAccess: false,
      multiUser: false,
      description: "",
      extraFeatures: [],
      popular: true,
    });
    db.teamMember.count.mockResolvedValue(1);
    db.teamInvite.count.mockResolvedValue(1);

    await expect(assertSeatAvailable("team-1", "PRO")).rejects.toBeInstanceOf(SeatLimitError);
  });
});
