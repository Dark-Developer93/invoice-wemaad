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

export const formatDate = {
  long: (d: Date | string, locale: Locale = "en") =>
    formatDateLocale(d, locale, { dateStyle: "long" }),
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
    formatDateLocale(d, locale, { dateStyle: "long" }),
};
