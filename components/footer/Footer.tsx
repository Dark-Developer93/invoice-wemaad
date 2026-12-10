import Link from "next/link";
import { getTranslations } from "next-intl/server";

const Footer = async ({ isAuthenticated }: { isAuthenticated: boolean }) => {
  const t = await getTranslations("Footer");
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-border mt-8 py-12">
      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-10">
          <div className="md:col-span-1">
            <Link href="/" className="inline-block border border-foreground px-2 py-1.5 mb-4">
              <span className="font-display text-xs tracking-[0.16em] uppercase block">
                WeMaAd
              </span>
              <span className="font-display text-[10px] tracking-[0.2em] uppercase block opacity-70">
                Invoice
              </span>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed">{t("tagline")}</p>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-[0.18em] mb-3">{t("product")}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/#features" className="hover:text-foreground transition-colors">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/#pricing" className="hover:text-foreground transition-colors">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/#contact" className="hover:text-foreground transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-[0.18em] mb-3">{t("account")}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {!isAuthenticated && (
                <>
                  <li>
                    <Link href="/login" className="hover:text-foreground transition-colors">
                      {t("signIn")}
                    </Link>
                  </li>
                  <li>
                    <Link href="/login" className="hover:text-foreground transition-colors">
                      {t("getStarted")}
                    </Link>
                  </li>
                </>
              )}
              {isAuthenticated && (
                <li>
                  <Link href="/dashboard" className="hover:text-foreground transition-colors">
                    Dashboard
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {isAuthenticated && (
            <div>
              <h4 className="text-xs uppercase tracking-[0.18em] mb-3">{t("manage")}</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link
                    href="/dashboard/invoices"
                    className="hover:text-foreground transition-colors"
                  >
                    Invoices
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard/clients"
                    className="hover:text-foreground transition-colors"
                  >
                    Clients
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard/recurring-invoices"
                    className="hover:text-foreground transition-colors"
                  >
                    Recurring
                  </Link>
                </li>
              </ul>
            </div>
          )}
        </div>

        <div className="border-t border-border pt-6 flex flex-col md:flex-row items-center justify-between gap-3 text-sm text-muted-foreground">
          <p>{t("rights", { year: currentYear })}</p>
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:text-foreground transition-colors">
              {t("home")}
            </Link>
            <Link href="/privacy" className="hover:text-foreground transition-colors">
              {t("privacy")}
            </Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">
              {t("terms")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
