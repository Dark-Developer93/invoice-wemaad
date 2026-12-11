import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/session", () => ({
  getRequiredUserId: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  default: {
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock("@/lib/planConfig", () => ({
  getPlanConfig: vi.fn(),
}));

vi.mock("@/lib/normalizeLogo", () => ({
  normalizeLogoForStorage: vi.fn(async (dataUrl: string) => ({
    ok: true as const,
    dataUrl,
  })),
}));

import { getRequiredUserId } from "@/lib/session";
import prisma from "@/lib/db";
import { getPlanConfig } from "@/lib/planConfig";
import {
  removeCompanyLogo,
  updateBrandAccentColor,
  uploadCompanyLogo,
} from "../branding";

const mockGetUserId = vi.mocked(getRequiredUserId);
const mockFindUnique = vi.mocked(prisma.user.findUnique);
const mockUpdate = vi.mocked(prisma.user.update);
const mockGetPlanConfig = vi.mocked(getPlanConfig);

const tinyPng =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

beforeEach(() => {
  vi.clearAllMocks();
  mockGetUserId.mockResolvedValue("user-1");
  mockFindUnique.mockResolvedValue({ plan: "PRO" } as never);
  mockGetPlanConfig.mockResolvedValue({ customBranding: true } as never);
  mockUpdate.mockResolvedValue({} as never);
});

describe("uploadCompanyLogo", () => {
  it("rejects when custom branding is not on the plan", async () => {
    mockGetPlanConfig.mockResolvedValue({ customBranding: false } as never);
    const fd = new FormData();
    fd.set("companyLogoUrl", tinyPng);
    const result = await uploadCompanyLogo(null, fd);
    expect(result.status).toBe("error");
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("stores a validated logo data URL", async () => {
    const fd = new FormData();
    fd.set("companyLogoUrl", tinyPng);
    const result = await uploadCompanyLogo(null, fd);
    expect(result).toEqual({ status: "success" });
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { companyLogoUrl: tinyPng },
    });
  });

  it("clears the logo when given an empty string", async () => {
    const fd = new FormData();
    fd.set("companyLogoUrl", "");
    const result = await uploadCompanyLogo(null, fd);
    expect(result).toEqual({ status: "success" });
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { companyLogoUrl: null },
    });
  });
});

describe("removeCompanyLogo", () => {
  it("nulls companyLogoUrl", async () => {
    const result = await removeCompanyLogo();
    expect(result).toEqual({ status: "success" });
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { companyLogoUrl: null },
    });
  });
});

describe("updateBrandAccentColor", () => {
  it("saves a normalized hex color", async () => {
    const fd = new FormData();
    fd.set("brandAccentColor", "#0f766e");
    const result = await updateBrandAccentColor(null, fd);
    expect(result).toEqual({ status: "success" });
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { brandAccentColor: "#0F766E" },
    });
  });

  it("resets to null when empty (default accent)", async () => {
    const fd = new FormData();
    fd.set("brandAccentColor", "");
    const result = await updateBrandAccentColor(null, fd);
    expect(result).toEqual({ status: "success" });
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { brandAccentColor: null },
    });
  });

  it("rejects invalid hex", async () => {
    const fd = new FormData();
    fd.set("brandAccentColor", "teal");
    const result = await updateBrandAccentColor(null, fd);
    expect(result.status).toBe("error");
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});
