"use client";

import { UseFormReturn } from "react-hook-form";
import * as z from "zod";
import { useTranslations } from "next-intl";

import { Card, CardContent } from "@/components/ui/card";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { TemplatePicker } from "@/components/invoice-template/TemplatePicker";
import type { InvoiceTemplateId } from "@/lib/invoiceTemplates";
import { onboardingSchema } from "@/lib/zodSchemas";

type ProfileFormValues = z.infer<typeof onboardingSchema>;

interface TemplatesTabProps {
  form: UseFormReturn<ProfileFormValues>;
}

export function TemplatesTab({ form }: TemplatesTabProps) {
  const t = useTranslations("InvoiceTemplates");

  return (
    <Card>
      <CardContent className="pt-6">
        <FormField
          control={form.control}
          name="defaultInvoiceTemplate"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <TemplatePicker
                  name="defaultInvoiceTemplate"
                  value={(field.value as InvoiceTemplateId) || "CLASSIC"}
                  onChange={field.onChange}
                />
              </FormControl>
              <FormDescription>{t("defaultHint")}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      </CardContent>
    </Card>
  );
}
