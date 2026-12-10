import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { AuthShell } from "@/components/auth-shell/AuthShell";
import { BrandMark } from "@/components/brand/BrandMark";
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
    <AuthShell>
      <Card className="max-w-sm w-full rounded-none border-border shadow-none animate-fade-up">
        <CardHeader>
          <BrandMark className="mb-4" />
          <div className="press-rule-cyan mb-4" />
          <CardTitle className="font-display text-2xl tracking-tight">
            {t("confirmTitle")}
          </CardTitle>
          <CardDescription>{t("confirmDescription")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground break-all border border-border bg-muted/40 p-3">
            {params.email}
          </p>
          <MagicLinkSignInForm params={params} />
        </CardContent>
        <CardFooter>
          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "w-full rounded-none uppercase tracking-wider text-xs"
            )}
          >
            {t("requestNewLink")}
          </Link>
        </CardFooter>
      </Card>
    </AuthShell>
  );
}
