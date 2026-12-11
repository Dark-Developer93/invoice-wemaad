import { beforeEach, describe, expect, it, vi } from "vitest";

const cookieSet = vi.fn();
const afterMock = vi.fn((fn: () => void | Promise<void>) => {
  // Run deferred work immediately in tests so we can assert DB updates.
  return Promise.resolve(fn());
});

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    set: cookieSet,
  })),
}));

vi.mock("next/server", () => ({
  after: (fn: () => void | Promise<void>) => afterMock(fn),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

const authMock = vi.fn();
vi.mock("@/lib/auth", () => ({
  auth: () => authMock(),
}));

const userUpdate = vi.fn();
vi.mock("@/lib/db", () => ({
  default: {
    user: {
      update: (...args: unknown[]) => userUpdate(...args),
    },
  },
}));

describe("setLocalePreference", () => {
  beforeEach(() => {
    cookieSet.mockReset();
    afterMock.mockClear();
    authMock.mockReset();
    userUpdate.mockReset();
  });

  it("sets the locale cookie immediately and does not revalidate layouts", async () => {
    authMock.mockResolvedValue(null);
    const { setLocalePreference } = await import("../locale");
    const { revalidatePath } = await import("next/cache");

    const result = await setLocalePreference("ar");

    expect(result).toEqual({ success: true, locale: "ar" });
    expect(cookieSet).toHaveBeenCalledWith(
      "NEXT_LOCALE",
      "ar",
      expect.objectContaining({ path: "/", sameSite: "lax" }),
    );
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("persists locale for signed-in users via after()", async () => {
    authMock.mockResolvedValue({ user: { id: "user-1" } });
    userUpdate.mockResolvedValue({});
    const { setLocalePreference } = await import("../locale");

    await setLocalePreference("en");

    expect(afterMock).toHaveBeenCalled();
    expect(userUpdate).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { locale: "en" },
    });
  });

  it("falls back to default locale for invalid input", async () => {
    authMock.mockResolvedValue(null);
    const { setLocalePreference } = await import("../locale");

    const result = await setLocalePreference("fr");

    expect(result.locale).toBe("en");
    expect(cookieSet).toHaveBeenCalledWith(
      "NEXT_LOCALE",
      "en",
      expect.any(Object),
    );
  });
});
