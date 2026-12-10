import { Currency } from "@/types";
import { localeTag, type Locale } from "@/i18n/config";

interface FormatCurrencyProps {
  amount: number;
  currency: Currency;
  locale?: Locale;
}

export function formatCurrency({
  amount,
  currency,
  locale = "en",
}: FormatCurrencyProps) {
  return new Intl.NumberFormat(localeTag(locale), {
    style: "currency",
    currency,
  }).format(amount);
}
