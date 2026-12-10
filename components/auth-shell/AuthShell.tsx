import { AuthLocaleSwitcher } from "@/components/auth/AuthLocaleSwitcher";
import { LocaleSwitcher } from "@/components/locale-switcher/LocaleSwitcher";

type AuthShellProps = {
  children: React.ReactNode;
  /**
   * `prefix` — next-intl router (for `/[locale]/login|verify|onboarding`).
   * `cookie` — refresh-only (for unprefixed `/auth/*` and `/share/error`).
   */
  localeMode?: "prefix" | "cookie";
};

/**
 * Cairo Press auth/status chrome. Unprefixed auth/share pages must use
 * cookie-only switching so next-intl does not invent `/{locale}/auth/...`.
 */
export function AuthShell({
  children,
  localeMode = "cookie",
}: AuthShellProps) {
  return (
    <div className="relative min-h-screen bg-background">
      <div className="absolute inset-0 -z-10 opacity-40 bg-[linear-gradient(to_right,hsl(var(--border))_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border))_1px,transparent_1px)] bg-[size:4rem_4rem]" />
      <div className="flex justify-end p-4">
        {localeMode === "prefix" ? <LocaleSwitcher /> : <AuthLocaleSwitcher />}
      </div>
      <div className="flex min-h-[calc(100vh-4rem)] w-full items-center justify-center px-4 pb-16">
        {children}
      </div>
    </div>
  );
}
