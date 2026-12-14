import { describe, it, expect, vi, beforeEach } from "vitest";
import crypto from "crypto";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/env", () => ({
  env: { AUTH_SECRET: "a".repeat(32) },
}));

vi.mock("@/lib/db", () => ({
  default: {
    user: {
      findUnique: vi.fn(),
    },
  },
}));

import prisma from "@/lib/db";
import { GET } from "../route";

const mockFindUnique = vi.mocked(prisma.user.findUnique);
const AUTH_SECRET = "a".repeat(32);

const TINY_PNG_B64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const TINY_PNG_DATA_URL = `data:image/png;base64,${TINY_PNG_B64}`;

function tokenFor(userId: string): string {
  return crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(`company-logo:${userId}`)
    .digest("hex");
}

function callRoute(userId: string, token?: string, extraHeaders?: HeadersInit) {
  const url = new URL(`http://localhost/api/logo/${userId}`);
  if (token !== undefined) url.searchParams.set("token", token);
  return GET(new NextRequest(url, { headers: extraHeaders }), {
    params: Promise.resolve({ userId }),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/logo/[userId]", () => {
  it("returns 404 with no token", async () => {
    const res = await callRoute("user-1");
    expect(res.status).toBe(404);
    expect(mockFindUnique).not.toHaveBeenCalled();
  });

  it("returns 404 for a tampered token", async () => {
    const good = tokenFor("user-1");
    const tampered = `${good.slice(0, -4)}0000`;
    const res = await callRoute("user-1", tampered);
    expect(res.status).toBe(404);
    expect(mockFindUnique).not.toHaveBeenCalled();
  });

  it("returns 404 for a token minted for a different user", async () => {
    const res = await callRoute("user-1", tokenFor("user-OTHER"));
    expect(res.status).toBe(404);
    expect(mockFindUnique).not.toHaveBeenCalled();
  });

  it("returns 404 when the user has no logo", async () => {
    mockFindUnique.mockResolvedValue({ companyLogoUrl: null } as never);
    const res = await callRoute("user-1", tokenFor("user-1"));
    expect(res.status).toBe(404);
  });

  it("returns 404 for SVG data URLs", async () => {
    mockFindUnique.mockResolvedValue({
      companyLogoUrl:
        "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4=",
    } as never);
    const res = await callRoute("user-1", tokenFor("user-1"));
    expect(res.status).toBe(404);
  });

  it("serves PNG bytes with cache headers", async () => {
    mockFindUnique.mockResolvedValue({
      companyLogoUrl: TINY_PNG_DATA_URL,
    } as never);
    const res = await callRoute("user-1", tokenFor("user-1"));

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(res.headers.get("Cache-Control")).toContain("max-age=31536000");
    expect(res.headers.get("ETag")).toBeTruthy();

    const body = Buffer.from(await res.arrayBuffer());
    expect(body.equals(Buffer.from(TINY_PNG_B64, "base64"))).toBe(true);
  });

  it("returns 304 when If-None-Match matches", async () => {
    mockFindUnique.mockResolvedValue({
      companyLogoUrl: TINY_PNG_DATA_URL,
    } as never);
    const first = await callRoute("user-1", tokenFor("user-1"));
    const etag = first.headers.get("ETag");
    expect(etag).toBeTruthy();

    const second = await callRoute("user-1", tokenFor("user-1"), {
      "if-none-match": etag!,
    });
    expect(second.status).toBe(304);
  });
});
