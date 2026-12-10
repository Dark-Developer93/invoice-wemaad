import { createHash, randomBytes } from "crypto";
import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { E2E_USER_EMAIL } from "./global-setup";

/**
 * Auth.js stores sha256(`${rawToken}${AUTH_SECRET}`) in VerificationToken.
 * Mirror that hashing so E2E can complete the real callback without SMTP.
 */
async function hashToken(rawToken: string, secret: string): Promise<string> {
  return createHash("sha256").update(`${rawToken}${secret}`).digest("hex");
}

test.describe("magic-link intermediate landing", () => {
  test(
    "GET /auth/verify does not consume the token; Sign in completes the flow",
    { tag: "@smoke" },
    async ({ page, baseURL }) => {
      const secret = process.env.AUTH_SECRET;
      test.skip(!secret, "AUTH_SECRET required to seed a VerificationToken");
      test.skip(!process.env.DATABASE_URL, "DATABASE_URL required");

      const prisma = new PrismaClient();
      const rawToken = randomBytes(32).toString("hex");
      const hashed = await hashToken(rawToken, secret!);
      const email = E2E_USER_EMAIL;

      try {
        await prisma.verificationToken.deleteMany({
          where: { identifier: email },
        });
        await prisma.verificationToken.create({
          data: {
            identifier: email,
            token: hashed,
            expires: new Date(Date.now() + 60 * 60 * 1000),
          },
        });

        const landing = new URL("/auth/verify", baseURL);
        landing.searchParams.set("token", rawToken);
        landing.searchParams.set("email", email);
        landing.searchParams.set("callbackUrl", `${baseURL}/dashboard`);

        // Prefetch-style GET of the emailed landing page — must NOT burn the token.
        await page.goto(landing.toString());
        // CardTitle is a <div> in shadcn — assert by text, not heading role.
        await expect(
          page.getByText(/Confirm sign-in|تأكيد تسجيل الدخول/i)
        ).toBeVisible();
        const signIn = page.getByRole("button", {
          name: /Sign in|تسجيل الدخول/i,
        });
        await expect(signIn).toBeVisible();

        const stillThere = await prisma.verificationToken.findUnique({
          where: { identifier_token: { identifier: email, token: hashed } },
        });
        expect(stillThere).not.toBeNull();

        // Deliberate human submit → Auth.js callback consumes token and signs in.
        await signIn.click();
        await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });

        const after = await prisma.verificationToken.findUnique({
          where: { identifier_token: { identifier: email, token: hashed } },
        });
        expect(after).toBeNull();
      } finally {
        await prisma.verificationToken.deleteMany({
          where: { identifier: email },
        });
        await prisma.$disconnect();
      }
    }
  );

  test(
    "GET /auth/verify without token redirects to the Verification error page",
    { tag: "@smoke" },
    async ({ page }) => {
      await page.goto("/auth/verify");
      await expect(page).toHaveURL(/\/auth\/error\?error=Verification/);
      await expect(
        page.getByRole("link", {
          name: /Request a new link|طلب رابط جديد/i,
        })
      ).toBeVisible();
    }
  );
});
