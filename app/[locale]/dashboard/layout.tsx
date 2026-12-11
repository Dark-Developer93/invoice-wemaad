import { ReactNode } from "react";
import { connection } from "next/server";
import { LogOut, User2, UserCircle } from "lucide-react";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";

import { BrandMark } from "@/components/brand/BrandMark";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DashboardLinks } from "@/components/dashboard-links/DashboardLinks";
import { NavSheet } from "@/components/nav-sheet/NavSheet";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { signOut } from "@/lib/auth";
import { getRequiredUserId } from "@/lib/session";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { LocaleSwitcher } from "@/components/locale-switcher/LocaleSwitcher";
import { UserProvider } from "@/components/providers/UserProvider";
import { getCachedUserProfile } from "@/lib/user";
import { getPlanConfig } from "@/lib/planConfig";
import type { PlanType } from "@/lib/plans";
import {
  DASHBOARD_CLIENT_NAMESPACES,
  pickMessages,
} from "@/i18n/pickMessages";
import type { Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import { redirectLocalized } from "@/lib/i18nRedirect";
import { getMyTeams } from "@/app/actions/team";
import { TeamSwitcher } from "@/components/team-switcher/TeamSwitcher";
import { ensurePersonalTeam, loadWorkspace } from "@/lib/team/access";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await connection();
  const userId = await getRequiredUserId();
  // Ensure legacy accounts have a personal team before any dashboard query.
  await ensurePersonalTeam(userId);
  const workspace = await loadWorkspace(userId);
  const [userData, ownerData, localeRaw, allMessages, t, teamsData] =
    await Promise.all([
      getCachedUserProfile(userId),
      // Company branding + default template follow the workspace owner so
      // members creating invoices inherit the team's logo/accent/template.
      workspace.ownerId === userId
        ? Promise.resolve(null)
        : getCachedUserProfile(workspace.ownerId),
      getLocale(),
      getMessages(),
      getTranslations("Dashboard"),
      getMyTeams(),
    ]);
  const locale = localeRaw as Locale;

  if (!userData?.firstName || !userData.lastName || !userData.address) {
    return redirectLocalized("/onboarding");
  }

  const brandingSource = ownerData ?? userData;
  const planConfig = await getPlanConfig(
    (brandingSource.plan ?? "FREE") as PlanType,
  );
  const messages = pickMessages(allMessages, [...DASHBOARD_CLIENT_NAMESPACES]);

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[260px_1fr]">
        <div className="hidden border-e bg-muted/30 md:block">
          <div className="flex flex-col max-h-screen h-full gap-2">
            <div className="h-14 flex items-center border-b px-4 lg:h-[60px] lg:px-5">
              <BrandMark href="/" size="sm" />
            </div>
            <div className="flex-1">
              <nav className="grid items-start px-2 text-sm font-medium lg:px-3">
                <DashboardLinks isAdmin={userData?.isAdmin} />
              </nav>
            </div>
          </div>
        </div>

        <div className="flex flex-col">
          <header className="flex h-14 items-center gap-3 border-b bg-muted/30 px-4 lg:h-[60px] lg:px-6">
            <NavSheet isAdmin={userData?.isAdmin} className="md:hidden" />

            <div className="flex items-center ms-auto gap-2">
              <TeamSwitcher
                teams={teamsData.teams}
                activeTeamId={teamsData.activeTeamId}
                className="hidden sm:inline-flex"
              />
              <LocaleSwitcher />
              <ThemeToggle />
              <NotificationBell />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button className="rounded-none" variant="outline" size="icon">
                    <User2 />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="rounded-none">
                  <DropdownMenuLabel>{t("account")}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/profile">
                      <UserCircle className="size-4 me-2" /> {t("profile")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <form
                      className="w-full"
                      action={async () => {
                        "use server";
                        await signOut();
                      }}
                    >
                      <button className="w-full text-start flex items-center">
                        <LogOut className="size-4 me-2" /> {t("logout")}
                      </button>
                    </form>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-5 lg:p-6">
            <UserProvider
              user={{
                firstName: userData?.firstName ?? "",
                lastName: userData?.lastName ?? "",
                address: userData?.address ?? "",
                email: userData?.email ?? "",
                companyName: brandingSource?.companyName ?? "",
                companyEmail: brandingSource?.companyEmail ?? "",
                companyAddress: brandingSource?.companyAddress ?? "",
                defaultInvoiceTemplate:
                  brandingSource?.defaultInvoiceTemplate ?? "CLASSIC",
                companyLogoUrl: brandingSource?.companyLogoUrl ?? "",
                brandAccentColor: brandingSource?.brandAccentColor ?? null,
                customBranding: planConfig.customBranding,
              }}
            >
              {children}
            </UserProvider>
          </main>
        </div>
      </div>
    </NextIntlClientProvider>
  );
}
