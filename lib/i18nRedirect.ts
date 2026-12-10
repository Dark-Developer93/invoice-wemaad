import { getLocale } from "next-intl/server";

import { redirect } from "@/i18n/navigation";

type Href =
  | string
  | {
      pathname: string;
      query?: Record<string, string | string[] | undefined>;
    };

/** Locale-prefixed redirect for Server Components / Server Actions. */
export async function redirectLocalized(href: Href): Promise<never> {
  return redirect({ href, locale: await getLocale() });
}
