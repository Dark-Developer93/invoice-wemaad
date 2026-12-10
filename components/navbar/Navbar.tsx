import { getTranslations } from "next-intl/server";

import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { LocaleSwitcher } from "@/components/locale-switcher/LocaleSwitcher";
import { NavbarAuthCta } from "@/components/auth-session/NavbarAuthCta";
import { Link } from "@/i18n/navigation";

export default async function Navbar() {
  const t = await getTranslations("Nav");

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
        <NavbarAuthCta />
      </div>
    </header>
  );
}
