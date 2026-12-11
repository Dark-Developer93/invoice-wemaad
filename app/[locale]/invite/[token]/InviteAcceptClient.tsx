"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { acceptTeamInviteAction } from "@/app/actions/team";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export function InviteAcceptClient({
  token,
  teamName,
  role,
  email,
  inviterName,
  signedInEmail,
  isSignedIn,
}: {
  token: string;
  teamName: string;
  role: string;
  email: string;
  inviterName: string;
  signedInEmail: string | null;
  isSignedIn: boolean;
}) {
  const t = useTranslations("Team");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const wrongEmail =
    isSignedIn &&
    signedInEmail &&
    signedInEmail.toLowerCase() !== email.toLowerCase();

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {t("inviteAcceptBody", { inviterName, teamName, role })}
      </p>
      {wrongEmail ? (
        <p className="text-sm text-destructive">{t("inviteWrongEmail", { email })}</p>
      ) : null}

      {!isSignedIn ? (
        <Button asChild className="rounded-none w-full">
          <Link href={`/login?next=/invite/${token}`}>{t("inviteSignIn")}</Link>
        </Button>
      ) : (
        <Button
          className="rounded-none w-full"
          disabled={pending || Boolean(wrongEmail)}
          onClick={() => {
            startTransition(async () => {
              const result = await acceptTeamInviteAction(token);
              if (result.status === "auth_required") {
                router.push(`/login?next=/invite/${token}`);
                return;
              }
              if (result.status === "error") {
                toast.error(result.message);
                return;
              }
              toast.success(t("inviteAccepted"));
              router.push("/dashboard/team");
              router.refresh();
            });
          }}
        >
          {t("inviteAcceptCta")}
        </Button>
      )}
    </div>
  );
}
