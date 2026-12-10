import { localeTag, type Locale } from "@/i18n/config";

function toDate(d: Date | string) {
  return d instanceof Date ? d : new Date(d);
}

export function formatDateLocale(
  d: Date | string,
  locale: Locale = "en",
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }
) {
  return new Intl.DateTimeFormat(localeTag(locale), options).format(toDate(d));
}

/** Explicit parts — matches invoice PDF / email Arabic dates (e.g. ١٥ يناير ٢٠٢٧). */
const EMAIL_DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "long",
  year: "numeric",
};

export const formatDate = {
  long: (d: Date | string, locale: Locale = "en") =>
    formatDateLocale(d, locale, EMAIL_DATE_OPTIONS),
  /** Alias for invoice / transactional emails (same options as `long`). */
  email: (d: Date | string, locale: Locale = "en") =>
    formatDateLocale(d, locale, EMAIL_DATE_OPTIONS),
  short: (d: Date | string, locale: Locale = "en") =>
    formatDateLocale(d, locale, { dateStyle: "medium" }),
  monthYear: (d: Date | string, locale: Locale = "en") =>
    formatDateLocale(d, locale, { month: "short", year: "numeric" }),
  full: (d: Date | string, locale: Locale = "en") =>
    formatDateLocale(d, locale, {
      dateStyle: "medium",
      timeStyle: "short",
    }),
  picker: (d: Date | string, locale: Locale = "en") =>
    formatDateLocale(d, locale, EMAIL_DATE_OPTIONS),
};
