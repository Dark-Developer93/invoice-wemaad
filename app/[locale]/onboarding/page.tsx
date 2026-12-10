"use client";

import { useActionState } from "react";
import { useForm } from "@conform-to/react";
import { parseWithZod } from "@conform-to/zod/v4";
import { useTranslations } from "next-intl";

import { AuthShell } from "@/components/auth-shell/AuthShell";
import { BrandMark } from "@/components/brand/BrandMark";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import SubmitButton from "@/components/submit-button/SubmitButton";
import { onboardUser } from "@/app/actions/onboarding";
import { onboardingSchema } from "@/lib/zodSchemas";

export default function Onboarding() {
  const t = useTranslations("Onboarding");
  const [lastResult, action, isPending] = useActionState(onboardUser, null);
  const [form, fields] = useForm({
    lastResult,

    onValidate({ formData }) {
      return parseWithZod(formData, {
        schema: onboardingSchema,
      });
    },

    shouldValidate: "onBlur",
    shouldRevalidate: "onInput",
  });

  return (
    <AuthShell localeMode="prefix">
      <Card className="max-w-sm w-full rounded-none border-border shadow-none animate-fade-up">
        <CardHeader>
          <BrandMark className="mb-4" href={null} />
          <div className="press-rule-cyan mb-4" />
          <CardTitle className="font-display text-2xl tracking-tight">
            {t("title")}
          </CardTitle>
          <CardDescription>{t("description")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4"
            action={action}
            id={form.id}
            onSubmit={form.onSubmit}
            noValidate
          >
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor={fields.firstName.id}>{t("firstName")}</Label>
                <Input
                  id={fields.firstName.id}
                  name={fields.firstName.name}
                  key={fields.firstName.key}
                  defaultValue={fields.firstName.initialValue}
                  placeholder={t("firstNamePlaceholder")}
                  className="rounded-none"
                />
                <p className="text-destructive text-sm">
                  {fields.firstName.errors}
                </p>
              </div>
              <div className="grid gap-2">
                <Label htmlFor={fields.lastName.id}>{t("lastName")}</Label>
                <Input
                  id={fields.lastName.id}
                  name={fields.lastName.name}
                  key={fields.lastName.key}
                  defaultValue={fields.lastName.initialValue}
                  placeholder={t("lastNamePlaceholder")}
                  className="rounded-none"
                />
                <p className="text-destructive text-sm">{fields.lastName.errors}</p>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor={fields.address.id}>{t("address")}</Label>
              <Input
                id={fields.address.id}
                name={fields.address.name}
                key={fields.address.key}
                defaultValue={fields.address.initialValue}
                placeholder={t("addressPlaceholder")}
                className="rounded-none"
              />
              <p className="text-destructive text-sm">{fields.address.errors}</p>
            </div>

            <SubmitButton text={t("submit")} isLoading={isPending} />
          </form>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
