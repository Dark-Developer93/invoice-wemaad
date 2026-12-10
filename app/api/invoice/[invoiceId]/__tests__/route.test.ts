import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import crypto from "crypto";
import { NextRequest } from "next/server";

vi.mock("@/lib/env", () => ({
  env: { AUTH_SECRET: "a".repeat(32) },
}));

vi.mock("@/lib/invoicePdf", () => ({
  loadInvoiceForSignedLink: vi.fn(),
  renderInvoicePDF: vi.fn(),
}));

import { loadInvoiceForSignedLink, renderInvoicePDF } from "@/lib/invoicePdf";
import { GET } from "../route";

const mockLoadSigned = vi.mocked(loadInvoiceForSignedLink);
const mockRender = vi.mocked(renderInvoicePDF);

const AUTH_SECRET = "a".repeat(32);

function tokenFor(invoiceId: string, ttlSeconds = 3600): string {
  const expiresAtUnix = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(`${invoiceId}:${expiresAtUnix}`)
    .digest("hex");
  return `${expiresAtUnix}.${sig}`;
}

function makeRequest(invoiceId: string, token?: string): NextRequest {
  const url = new URL(`http://localhost/api/invoice/${invoiceId}`);
  if (token !== undefined) url.searchParams.set("token", token);
  return new NextRequest(url);
}

function callRoute(invoiceId: string, token?: string) {
  return GET(makeRequest(invoiceId, token), {
    params: Promise.resolve({ invoiceId }),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-01T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("GET /api/invoice/[invoiceId]", () => {
  it("rejects a request with no token", async () => {
    const res = await callRoute("inv-1");

    expect(res.status).toBe(401);
    expect(mockLoadSigned).not.toHaveBeenCalled();
    expect(mockRender).not.toHaveBeenCalled();
  });

  it("rejects a tampered token", async () => {
    const [exp, sig] = tokenFor("inv-1").split(".");
    const tampered = `${exp}.${sig.slice(0, -4)}0000`;
    const res = await callRoute("inv-1", tampered);

    expect(res.status).toBe(401);
    expect(mockLoadSigned).not.toHaveBeenCalled();
  });

  it("rejects a valid token generated for a different invoice", async () => {
    const res = await callRoute("inv-1", tokenFor("inv-OTHER"));

    expect(res.status).toBe(401);
    expect(mockLoadSigned).not.toHaveBeenCalled();
  });

  it("returns 410 when the share link has expired", async () => {
    const token = tokenFor("inv-1", 60);
    vi.setSystemTime(new Date("2026-06-01T12:05:00Z"));

    const res = await callRoute("inv-1", token);
    const body = await res.json();

    expect(res.status).toBe(410);
    expect(body.error).toMatch(/expired/i);
    expect(mockLoadSigned).not.toHaveBeenCalled();
  });

  it("redirects browser navigations with an expired link to the share error page", async () => {
    const token = tokenFor("inv-1", 60);
    vi.setSystemTime(new Date("2026-06-01T12:05:00Z"));

    const url = new URL(`http://localhost/api/invoice/inv-1`);
    url.searchParams.set("token", token);
    const request = new NextRequest(url, {
      headers: {
        accept: "text/html,application/xhtml+xml",
        "sec-fetch-dest": "document",
      },
    });

    const res = await GET(request, {
      params: Promise.resolve({ invoiceId: "inv-1" }),
    });

    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toContain(
      "/share/error?reason=expired"
    );
    expect(mockLoadSigned).not.toHaveBeenCalled();
  });

  it("returns 404 when the token is valid but the invoice no longer exists", async () => {
    mockLoadSigned.mockResolvedValue(null);

    const res = await callRoute("inv-1", tokenFor("inv-1"));

    expect(res.status).toBe(404);
    expect(mockRender).not.toHaveBeenCalled();
  });

  it("returns the PDF when the token is valid and the invoice exists", async () => {
    mockLoadSigned.mockResolvedValue({
      id: "inv-1",
      invoiceName: "Invoice-1",
    } as Awaited<ReturnType<typeof loadInvoiceForSignedLink>>);
    mockRender.mockResolvedValue(new ArrayBuffer(8));

    const res = await callRoute("inv-1", tokenFor("inv-1"));

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    // Public share path uses the signed-link loader (not the owner server action).
    expect(mockLoadSigned).toHaveBeenCalledWith("inv-1");
    expect(mockRender).toHaveBeenCalled();
  });

  it("returns 500 and does not leak internals when the DB lookup throws", async () => {
    mockLoadSigned.mockRejectedValue(new Error("connection reset"));

    const res = await callRoute("inv-1", tokenFor("inv-1"));
    const body = await res.json();

    expect(res.status).toBe(500);
    expect(body).toEqual({ error: "Failed to generate invoice" });
  });
});
