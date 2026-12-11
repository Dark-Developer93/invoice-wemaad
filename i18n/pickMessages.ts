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

/** Login / verify / Auth.js error client trees. */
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

/** Dashboard client components (nav, tables, actions, errors, reminders). */
export const DASHBOARD_CLIENT_NAMESPACES = [
  "LocaleSwitcher",
  "Common",
  "Errors",
  "Dashboard",
  "Invoices",
  "Clients",
  "Reminders",
  "Status",
  "Profile",
  "Branding",
  "Admin",
  "Team",
  "InvoiceAmounts",
  "InvoiceTemplates",
  "ShareInvoice",
] as const;

export const INVITE_CLIENT_NAMESPACES = [
  "LocaleSwitcher",
  "Common",
  "Team",
] as const;

/** Public signed invoice share page (`/invoice/[id]`). */
export const SHARE_CLIENT_NAMESPACES = [
  "Common",
  "ShareInvoice",
  "Status",
  "InvoiceAmounts",
  "InvoiceTemplates",
] as const;

/** Unprefixed `/share/error` status page shell. */
export const SHARE_ERROR_CLIENT_NAMESPACES = [
  "LocaleSwitcher",
  "Common",
  "ShareError",
] as const;

/** Admin shell (nav sheet, locale switcher, confirm dialogs). */
export const ADMIN_CLIENT_NAMESPACES = [
  "LocaleSwitcher",
  "Common",
  "Errors",
  "Dashboard",
  "Admin",
] as const;
