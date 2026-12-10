import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { LocaleSwitcher } from "@/components/locale-switcher/LocaleSwitcher";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";

export default async function Navbar() {
  const t = await getTranslations("Nav");
  const session = await auth();
  const isAuthenticated = !!session?.user;

  return (
    <header className="flex items-center justify-between gap-4 py-5 animate-fade-in">
      <Link href="/" className="flex items-center gap-3 shrink-0">
        <span className="border border-foreground px-2 py-1.5">
          <span className="font-display text-[11px] sm:text-xs tracking-[0.16em] uppercase leading-none block">
            WeMaAd
          </span>
          <span className="font-display text-[9px] sm:text-[10px] tracking-[0.2em] uppercase leading-none block mt-0.5 opacity-70">
            Invoice
          </span>
        </span>
      </Link>

      <nav className="hidden md:flex items-center gap-6 text-xs uppercase tracking-[0.18em] text-foreground/80">
        <Link href="/#features" className="hover:text-foreground transition-colors">
          {t("features")}
        </Link>
        <Link href="/#pricing" className="hover:text-foreground transition-colors">
          {t("pricing")}
        </Link>
        <Link href="/#contact" className="hover:text-foreground transition-colors">
          {t("contact")}
        </Link>
      </nav>

      <div className="flex items-center gap-2 sm:gap-3">
        <LocaleSwitcher />
        <ThemeToggle />
        {isAuthenticated ? (
          <Button asChild className="rounded-none uppercase tracking-wider text-xs h-9 px-4">
            <Link href="/dashboard">{t("dashboard")}</Link>
          </Button>
        ) : (
          <>
            <Link
              href="/login"
              className="hidden sm:inline text-xs uppercase tracking-[0.18em] hover:underline underline-offset-4"
            >
              {t("login")}
            </Link>
            <Button asChild className="rounded-none uppercase tracking-wider text-xs h-9 px-4">
              <Link href="/login">{t("createInvoice")}</Link>
            </Button>
          </>
        )}
      </div>
    </header>
  );
}
