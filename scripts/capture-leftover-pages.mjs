import { mkdir } from "fs/promises";
import path from "path";
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const OUT = process.env.OUT_DIR || "/opt/cursor/artifacts/pages";
const PHASE = process.env.PHASE || "before"; // before | after

const PAGES = [
  { name: "auth-error-verification", path: "/auth/error?error=Verification" },
  { name: "auth-error-configuration", path: "/auth/error?error=Configuration" },
  { name: "auth-error-access-denied", path: "/auth/error?error=AccessDenied" },
  { name: "verify", path: "/verify" },
  { name: "login", path: "/login" },
  { name: "onboarding", path: "/onboarding" },
  { name: "privacy", path: "/privacy" },
  { name: "terms", path: "/terms" },
  { name: "not-found", path: "/this-page-does-not-exist-cairo" },
];

async function shot(page, name) {
  const file = path.join(OUT, `${PHASE}-${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  console.log("wrote", file);
}

async function setLocale(context, locale) {
  await context.addCookies([
    {
      name: "NEXT_LOCALE",
      value: locale,
      domain: "localhost",
      path: "/",
      expires: Math.floor(Date.now() / 1000) + 86400,
      httpOnly: false,
      secure: false,
      sameSite: "Lax",
    },
  ]);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  for (const locale of ["en", "ar"]) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      locale: locale === "ar" ? "ar-EG" : "en-US",
    });
    await setLocale(context, locale);
    const page = await context.newPage();

    for (const entry of PAGES) {
      await page.goto(`${BASE}${entry.path}`, {
        waitUntil: "networkidle",
        timeout: 60000,
      });
      await shot(page, `${entry.name}-${locale}`);
    }

    // Share error page only exists after implementation
    if (PHASE === "after") {
      await page.goto(`${BASE}/share/error?reason=expired`, {
        waitUntil: "networkidle",
        timeout: 60000,
      });
      await shot(page, `share-error-expired-${locale}`);
      await page.goto(`${BASE}/share/error?reason=invalid`, {
        waitUntil: "networkidle",
        timeout: 60000,
      });
      await shot(page, `share-error-invalid-${locale}`);
      await page.goto(`${BASE}/auth/error?error=Default`, {
        waitUntil: "networkidle",
        timeout: 60000,
      });
      await shot(page, `auth-error-default-${locale}`);
    }

    await context.close();
  }

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
