import type { Metadata } from "next";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";

import { auth } from "@/lib/auth";
import { getInvitePreview } from "@/app/actions/team";
import { InviteAcceptClient } from "./InviteAcceptClient";
import { BrandMark } from "@/components/brand/BrandMark";
import { Link } from "@/i18n/navigation";
import {
  INVITE_CLIENT_NAMESPACES,
  pickMessages,
} from "@/i18n/pickMessages";
import type { Locale } from "@/i18n/config";

export const metadata: Metadata = {
  title: "Team invite | WeMaAd Invoice",
  description: "Accept a team invitation.",
  robots: { index: false, follow: false },
};

type Params = Promise<{ token: string }>;

export default async function InvitePage({ params }: { params: Params }) {
  const { token } = await params;
  const [preview, session, t, localeRaw, allMessages] = await Promise.all([
    getInvitePreview(token),
    auth(),
    getTranslations("Team"),
    getLocale(),
    getMessages(),
  ]);
  const locale = localeRaw as Locale;
  const messages = pickMessages(allMessages, [...INVITE_CLIENT_NAMESPACES]);

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-muted/60 via-background to-background">
        <div className="w-full max-w-md space-y-6">
          <BrandMark href="/" size="sm" />
          <div className="border bg-card p-6 space-y-4">
            <h1 className="font-display text-2xl tracking-tight">{t("inviteAcceptTitle")}</h1>
            {!preview.ok ? (
              <p className="text-sm text-muted-foreground">{t("inviteInvalid")}</p>
            ) : (
              <InviteAcceptClient
                token={token}
                teamName={preview.teamName}
                role={preview.role}
                email={preview.email}
                inviterName={preview.invitedByName}
                signedInEmail={session?.user?.email ?? null}
                isSignedIn={Boolean(session?.user?.id)}
              />
            )}
          </div>
          <p className="text-center text-xs text-muted-foreground">
            <Link href="/login" className="underline">
              {t("inviteSignIn")}
            </Link>
          </p>
        </div>
      </main>
    </NextIntlClientProvider>
  );
}
