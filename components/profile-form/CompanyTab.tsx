"use client";

import { UseFormReturn } from "react-hook-form";
import * as z from "zod";
import { useTranslations } from "next-intl";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { onboardingSchema } from "@/lib/zodSchemas";
import { BrandingPanel } from "@/components/branding/BrandingPanel";

type ProfileFormValues = z.infer<typeof onboardingSchema>;

interface CompanyTabProps {
  form: UseFormReturn<ProfileFormValues>;
  companyLogoUrl: string;
  brandAccentColor: string | null;
  customBranding: boolean;
}

export function CompanyTab({
  form,
  companyLogoUrl,
  brandAccentColor,
  customBranding,
}: CompanyTabProps) {
  const t = useTranslations("Profile");
  const companyName = form.watch("companyName") || "";

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-6">
          <div className="grid gap-4">
            <FormField
              control={form.control}
              name="companyName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("companyName")}</FormLabel>
                  <FormControl>
                    <Input placeholder={t("companyNamePlaceholder")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="companyEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("companyEmail")}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t("companyEmailPlaceholder")}
                      type="email"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="companyAddress"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("companyAddress")}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t("companyAddressPlaceholder")}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="companyTaxId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("companyTaxId")}</FormLabel>
                  <FormControl>
                    <Input placeholder={t("companyTaxIdPlaceholder")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="stampsUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("stampsUrl")}</FormLabel>
                  <FormControl>
                    <Input placeholder={t("stampsUrlPlaceholder")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <BrandingPanel
            companyName={companyName}
            companyLogoUrl={companyLogoUrl}
            brandAccentColor={brandAccentColor}
            customBranding={customBranding}
          />
        </CardContent>
      </Card>
    </div>
  );
}
