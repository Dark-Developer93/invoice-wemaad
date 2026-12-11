import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/session", () => ({
  getRequiredUserId: vi.fn(),
}));

vi.mock("@/lib/team/workspace", () => ({
  requireWorkspace: vi.fn(),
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

import { requireWorkspace } from "@/lib/team/workspace";
import prisma from "@/lib/db";
import { getPlanConfig } from "@/lib/planConfig";
import {
  removeCompanyLogo,
  updateBrandAccentColor,
  uploadCompanyLogo,
} from "../branding";

const mockRequireWorkspace = vi.mocked(requireWorkspace);
const mockFindUnique = vi.mocked(prisma.user.findUnique);
const mockUpdate = vi.mocked(prisma.user.update);
const mockGetPlanConfig = vi.mocked(getPlanConfig);

const tinyPng =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

beforeEach(() => {
  vi.clearAllMocks();
  mockRequireWorkspace.mockResolvedValue({
    userId: "user-1",
    teamId: "team-1",
    teamName: "Personal",
    ownerId: "user-1",
    role: "OWNER",
    isPersonal: true,
    ownerPlan: "PRO",
  } as never);
  mockFindUnique.mockResolvedValue({ plan: "PRO" } as never);
  mockGetPlanConfig.mockResolvedValue({ customBranding: true } as never);
  mockUpdate.mockResolvedValue({} as never);
});

describe("uploadCompanyLogo", () => {
  it("stores a normalized logo for the workspace owner", async () => {
    const fd = new FormData();
    fd.set("companyLogoUrl", tinyPng);

    const result = await uploadCompanyLogo(null, fd);

    expect(result).toEqual({ status: "success" });
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { companyLogoUrl: tinyPng },
    });
  });

  it("clears the logo when an empty string is submitted", async () => {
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
  it("nulls companyLogoUrl for the workspace owner", async () => {
    const result = await removeCompanyLogo();
    expect(result).toEqual({ status: "success" });
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { companyLogoUrl: null },
    });
  });
});

describe("updateBrandAccentColor", () => {
  it("stores a normalized hex accent on the workspace owner", async () => {
    const fd = new FormData();
    fd.set("brandAccentColor", "#0f766e");

    const result = await updateBrandAccentColor(null, fd);

    expect(result).toEqual({ status: "success" });
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { brandAccentColor: "#0F766E" },
    });
  });

  it("clears accent when blank", async () => {
    const fd = new FormData();
    fd.set("brandAccentColor", "");

    const result = await updateBrandAccentColor(null, fd);

    expect(result).toEqual({ status: "success" });
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { brandAccentColor: null },
    });
  });

  it("rejects invalid colors", async () => {
    const fd = new FormData();
    fd.set("brandAccentColor", "teal");

    const result = await updateBrandAccentColor(null, fd);

    expect(result.status).toBe("error");
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("rejects when the owner plan lacks custom branding", async () => {
    mockGetPlanConfig.mockResolvedValue({ customBranding: false } as never);
    const fd = new FormData();
    fd.set("brandAccentColor", "#0f766e");

    const result = await updateBrandAccentColor(null, fd);

    expect(result.status).toBe("error");
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});
