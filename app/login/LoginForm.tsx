"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { loginAction } from "./actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import SubmitButton from "@/components/submit-button/SubmitButton";

export function LoginForm() {
  const t = useTranslations("Auth");
  const [error, formAction, isPending] = useActionState(loginAction, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-y-4">
      <div className="flex flex-col gap-y-2">
        <Label htmlFor="email">{t("email")}</Label>
        <Input
          id="email"
          name="email"
          type="email"
          required
          placeholder={t("emailPlaceholder")}
        />
      </div>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <SubmitButton text={t("sendLink")} isLoading={isPending} />
    </form>
  );
}
