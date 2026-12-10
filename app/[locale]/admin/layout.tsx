import { ReactNode } from "react";
import { connection } from "next/server";
import { Shield } from "lucide-react";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";

import { signOut } from "@/lib/auth";
import { requireAdmin } from "@/lib/session";
import { BrandMark } from "@/components/brand/BrandMark";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { NavSheet } from "@/components/nav-sheet/NavSheet";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { LocaleSwitcher } from "@/components/locale-switcher/LocaleSwitcher";
import { Button } from "@/components/ui/button";
import { DashboardLinks } from "@/components/dashboard-links/DashboardLinks";
import { Link } from "@/i18n/navigation";
import {
  ADMIN_CLIENT_NAMESPACES,
  pickMessages,
} from "@/i18n/pickMessages";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await connection();
  await requireAdmin();
  const [t, localeRaw, allMessages] = await Promise.all([
    getTranslations("Admin"),
    getLocale(),
    getMessages(),
  ]);
  const locale = localeRaw as Locale;
  const messages = pickMessages(allMessages, [...ADMIN_CLIENT_NAMESPACES]);

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <div className="grid min-h-screen w-full lg:grid-cols-[280px_1fr]">
        <div className="hidden border-e bg-muted/30 lg:block">
          <div className="flex flex-col h-full gap-2">
            <div className="h-14 flex items-center border-b px-4 lg:h-[60px] lg:px-5 shrink-0">
              <Link href="/admin" className="flex items-center gap-3">
                <BrandMark href={null} size="sm" />
                <span className="font-display text-sm tracking-tight">{t("panel")}</span>
              </Link>
            </div>
            <div className="flex-1 overflow-y-auto">
              <nav className="grid items-start px-2 font-medium lg:px-3 mt-2">
                <DashboardLinks isAdmin={true} />
              </nav>
            </div>
          </div>
        </div>

        <div className="flex flex-col min-h-screen">
          <header className="flex h-14 items-center gap-4 border-b bg-muted/30 px-4 lg:h-[60px] lg:px-6 shrink-0">
            <NavSheet isAdmin={true} className="lg:hidden shrink-0" />

            <div className="hidden sm:flex items-center gap-2">
              <Shield className="size-4 text-foreground" strokeWidth={1.5} />
              <span className="font-display text-sm tracking-tight">{t("panel")}</span>
            </div>

            <div className="flex items-center ms-auto gap-2">
              <LocaleSwitcher />
              <ThemeToggle />
              <NotificationBell />
              <form
                action={async () => {
                  "use server";
                  await signOut();
                }}
              >
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-none uppercase tracking-wider text-xs"
                >
                  {t("logOut")}
                </Button>
              </form>
            </div>
          </header>

          <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
            {children}
          </main>
        </div>
      </div>
    </NextIntlClientProvider>
  );
}
