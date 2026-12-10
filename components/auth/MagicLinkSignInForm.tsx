import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import {
  MAGIC_LINK_CALLBACK_PATH,
  type MagicLinkParams,
} from "@/lib/magicLink";

/**
 * Deliberate submit-only form. Email scanners GET `/auth/verify` but do not
 * submit this form, so the Auth.js token stays unused until a human clicks.
 */
export async function MagicLinkSignInForm({
  params,
}: {
  params: MagicLinkParams;
}) {
  const t = await getTranslations("Auth");

  return (
    <form method="GET" action={MAGIC_LINK_CALLBACK_PATH} className="w-full">
      <input type="hidden" name="token" value={params.token} />
      <input type="hidden" name="email" value={params.email} />
      {params.callbackUrl ? (
        <input type="hidden" name="callbackUrl" value={params.callbackUrl} />
      ) : null}
      <Button
        type="submit"
        className="w-full rounded-none uppercase tracking-wider text-xs"
      >
        {t("confirmSignIn")}
      </Button>
    </form>
  );
}
