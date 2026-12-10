/**
 * Client trees only need a subset of the message catalog. Passing the full
 * JSON (especially Emails + large AR strings) bloats every HTML response.
 */
export function pickMessages<T extends Record<string, unknown>>(
  messages: T,
  namespaces: readonly (keyof T & string)[],
): Partial<T> {
  const picked: Partial<T> = {};
  for (const ns of namespaces) {
    if (ns in messages) {
      picked[ns] = messages[ns];
    }
  }
  return picked;
}

/** Root shell for public pages (navbar/footer CTAs + locale switcher). */
export const ROOT_CLIENT_NAMESPACES = [
  "LocaleSwitcher",
  "Common",
  "Nav",
  "Footer",
] as const;

/** Landing: pricing/contact client sections on top of the root set. */
export const MARKETING_CLIENT_NAMESPACES = [
  ...ROOT_CLIENT_NAMESPACES,
  "Pricing",
  "Contact",
] as const;

/** Login / verify client forms. */
export const AUTH_CLIENT_NAMESPACES = [
  "LocaleSwitcher",
  "Common",
  "Auth",
] as const;

/** Onboarding form + AuthShell locale switcher. */
export const ONBOARDING_CLIENT_NAMESPACES = [
  "LocaleSwitcher",
  "Common",
  "Onboarding",
] as const;

/** Dashboard client components (nav, tables, actions, errors). */
export const DASHBOARD_CLIENT_NAMESPACES = [
  "LocaleSwitcher",
  "Common",
  "Errors",
  "Dashboard",
  "Invoices",
  "Clients",
  "Profile",
  "Admin",
] as const;

/** Admin shell (nav sheet, locale switcher, confirm dialogs). */
export const ADMIN_CLIENT_NAMESPACES = [
  "LocaleSwitcher",
  "Common",
  "Errors",
  "Dashboard",
  "Admin",
] as const;
