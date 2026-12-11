"use server";

import { after } from "next/server";
import { cookies } from "next/headers";

import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import {
  defaultLocale,
  isLocale,
  LOCALE_COOKIE,
  type Locale,
} from "@/i18n/config";

/**
 * Persist locale preference.
 *
 * Hot path: write the NEXT_LOCALE cookie and return immediately.
 * DB persistence for signed-in users runs in `after()` so language switching
 * never waits on auth()/Postgres. Callers must NOT await this before
 * navigating — fire-and-forget alongside `router.replace`.
 *
 * No `revalidatePath` here: locale-prefixed navigation already loads the
 * other locale's RSC tree; blasting layout revalidation made switches take
 * several seconds.
 */
export async function setLocalePreference(locale: string) {
  const nextLocale: Locale = isLocale(locale) ? locale : defaultLocale;
  const store = await cookies();
  store.set(LOCALE_COOKIE, nextLocale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  after(async () => {
    try {
      const session = await auth();
      if (!session?.user?.id) return;
      await prisma.user.update({
        where: { id: session.user.id },
        data: { locale: nextLocale },
      });
    } catch (error) {
      console.error("Failed to persist user locale preference", error);
    }
  });

  return { success: true as const, locale: nextLocale };
}
