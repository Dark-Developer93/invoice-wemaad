import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@vercel/blob", () => ({
  put: vi.fn(),
  del: vi.fn(),
}));

vi.mock("@/lib/env", () => ({
  env: {
    BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_test_token",
  },
}));

import { put } from "@vercel/blob";
import {
  isVercelBlobPublicUrl,
  planBrandingRehost,
  rasterizeImageBytes,
  rehostBrandingSource,
} from "../brandingAssets";

const mockPut = vi.mocked(put);

const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

beforeEach(() => {
  vi.clearAllMocks();
  mockPut.mockResolvedValue({
    url: "https://abc123.public.blob.vercel-storage.com/branding/user-1/logo-xyz.png",
    pathname: "branding/user-1/logo-xyz.png",
    contentType: "image/png",
    contentDisposition: "inline",
    downloadUrl:
      "https://abc123.public.blob.vercel-storage.com/branding/user-1/logo-xyz.png?download=1",
  } as never);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("isVercelBlobPublicUrl", () => {
  it("accepts public blob hosts", () => {
    expect(
      isVercelBlobPublicUrl(
        "https://abc.public.blob.vercel-storage.com/branding/u/logo.png"
      )
    ).toBe(true);
  });

  it("rejects third-party hosts", () => {
    expect(isVercelBlobPublicUrl("https://i.ibb.co/foo.png")).toBe(false);
    expect(isVercelBlobPublicUrl("https://static.wixstatic.com/x.avif")).toBe(
      false
    );
  });
});

describe("rasterizeImageBytes", () => {
  it("passes through PNG bytes", async () => {
    const result = await rasterizeImageBytes(TINY_PNG, "image/png");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.contentType).toBe("image/png");
      expect(result.buffer.equals(TINY_PNG)).toBe(true);
    }
  });

  it("rejects empty input", async () => {
    const result = await rasterizeImageBytes(Buffer.alloc(0));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("empty");
  });
});

describe("planBrandingRehost", () => {
  it("plans rehost for external hotlinks", () => {
    const plan = planBrandingRehost({
      userId: "u1",
      field: "companyLogoUrl",
      current: "https://i.ibb.co/abc/logo.png",
    });
    expect(plan?.action).toBe("rehost");
  });

  it("skips already-owned Blob URLs (dry-run idempotent)", () => {
    const plan = planBrandingRehost({
      userId: "u1",
      field: "stampsUrl",
      current:
        "https://abc.public.blob.vercel-storage.com/branding/u1/stamp.png",
    });
    expect(plan?.action).toBe("skip_owned");
  });

  it("returns null when field empty", () => {
    expect(
      planBrandingRehost({
        userId: "u1",
        field: "companyLogoUrl",
        current: null,
      })
    ).toBeNull();
  });
});

describe("rehostBrandingSource", () => {
  it("uploads a data URL to Blob", async () => {
    const dataUrl = `data:image/png;base64,${TINY_PNG.toString("base64")}`;
    const result = await rehostBrandingSource({
      userId: "user-1",
      kind: "logo",
      source: dataUrl,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.skipped).toBe(false);
      expect(result.url).toContain("public.blob.vercel-storage.com");
    }
    expect(mockPut).toHaveBeenCalled();
  });

  it("skips when source is already a Blob URL", async () => {
    const url =
      "https://abc.public.blob.vercel-storage.com/branding/user-1/logo.png";
    const result = await rehostBrandingSource({
      userId: "user-1",
      kind: "logo",
      source: url,
    });
    expect(result).toEqual({ ok: true, url, skipped: true });
    expect(mockPut).not.toHaveBeenCalled();
  });

  it("fetches an external URL then uploads", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        headers: {
          get: (name: string) =>
            name.toLowerCase() === "content-type" ? "image/png" : null,
        },
        arrayBuffer: async () =>
          TINY_PNG.buffer.slice(
            TINY_PNG.byteOffset,
            TINY_PNG.byteOffset + TINY_PNG.byteLength
          ),
      })
    );

    const result = await rehostBrandingSource({
      userId: "user-1",
      kind: "stamp",
      source: "https://i.ibb.co/example/stamp.png",
    });

    expect(result.ok).toBe(true);
    expect(mockPut).toHaveBeenCalled();
  });
});
