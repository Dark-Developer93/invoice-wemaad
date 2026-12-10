import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { AuthLocaleSwitcher } from "@/components/auth/AuthLocaleSwitcher";
import { MagicLinkSignInForm } from "@/components/auth/MagicLinkSignInForm";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { auth } from "@/lib/auth";
import { redirectLocalized } from "@/lib/i18nRedirect";
import { parseMagicLinkParams } from "@/lib/magicLink";
import { cn } from "@/lib/utils";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Confirm sign-in",
  description: "Confirm your WeMaAd Invoice magic-link sign-in.",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function MagicLinkVerifyPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const [session, t, rawParams] = await Promise.all([
    auth(),
    getTranslations("Auth"),
    searchParams,
  ]);

  if (session?.user) {
    return redirectLocalized("/dashboard");
  }

  const params = parseMagicLinkParams(rawParams);

  if (!params) {
    // Stay on the unprefixed Auth.js error URL (middleware skips /auth).
    redirect("/auth/error?error=Verification");
  }

  return (
    <div className="relative min-h-screen bg-background">
      <div className="absolute inset-0 -z-10 opacity-40 bg-[linear-gradient(to_right,hsl(var(--border))_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border))_1px,transparent_1px)] bg-[size:4rem_4rem]" />
      <div className="flex justify-end p-4">
        <AuthLocaleSwitcher />
      </div>
      <div className="flex min-h-[calc(100vh-4rem)] w-full items-center justify-center px-4 pb-16">
        <Card className="max-w-sm w-full rounded-none border-border shadow-none">
          <CardHeader>
            <Link
              href="/"
              className="mb-4 inline-flex border border-foreground px-2 py-1.5 w-fit"
            >
              <span>
                <span className="font-display text-xs tracking-[0.16em] uppercase block">
                  WeMaAd
                </span>
                <span className="font-display text-[10px] tracking-[0.2em] uppercase block opacity-70">
                  Invoice
                </span>
              </span>
            </Link>
            <CardTitle className="font-display text-2xl tracking-tight">
              {t("confirmTitle")}
            </CardTitle>
            <CardDescription>{t("confirmDescription")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground break-all">
              {params.email}
            </p>
            <MagicLinkSignInForm params={params} />
          </CardContent>
          <CardFooter>
            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "w-full rounded-none"
              )}
            >
              {t("requestNewLink")}
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
