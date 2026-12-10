import ar from "@/messages/ar.json";
import en from "@/messages/en.json";
import {
  defaultLocale,
  isLocale,
  localeDirection,
  type Locale,
} from "@/i18n/config";

export type EmailMessages = typeof en.Emails;
export type EmailMessageKey = keyof EmailMessages;

const CATALOGS: Record<Locale, EmailMessages> = {
  en: en.Emails,
  ar: ar.Emails,
};

/**
 * Loads the `Emails` catalog directly from the JSON files so it works outside
 * a request (cron, server actions, NextAuth callbacks) where next-intl's
 * cookie-based config is unavailable.
 */
export function getEmailMessages(locale: Locale = defaultLocale): EmailMessages {
  return CATALOGS[locale];
}

export function emailDirection(locale: Locale): "ltr" | "rtl" {
  return localeDirection(locale);
}

/**
 * First valid locale wins; later candidates are fallbacks
 * (e.g. invoice.language → user.locale → "en").
 */
export function resolveEmailLocale(
  ...candidates: Array<string | null | undefined>
): Locale {
  for (const candidate of candidates) {
    if (isLocale(candidate)) return candidate;
  }
  return defaultLocale;
}

export function formatEmailMessage(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}
