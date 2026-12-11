"use client";

import { useTranslations } from "next-intl";

import { TemplateThumbnail } from "@/components/invoice-template/TemplateThumbnail";
import {
  INVOICE_TEMPLATE_META,
  INVOICE_TEMPLATES,
  type InvoiceTemplateId,
} from "@/lib/invoiceTemplates";
import { cn } from "@/lib/utils";

type TemplatePickerProps = {
  value: InvoiceTemplateId;
  onChange: (value: InvoiceTemplateId) => void;
  available?: readonly InvoiceTemplateId[];
  name?: string;
  className?: string;
};

export function TemplatePicker({
  value,
  onChange,
  available = INVOICE_TEMPLATES,
  name = "template",
  className,
}: TemplatePickerProps) {
  const t = useTranslations("InvoiceTemplates");

  return (
    <fieldset className={cn("space-y-3", className)}>
      <legend className="text-sm font-medium">{t("pickerLabel")}</legend>
      <p className="text-sm text-muted-foreground">{t("pickerHint")}</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {available.map((template) => {
          const selected = value === template;
          const meta = INVOICE_TEMPLATE_META[template];
          return (
            <label
              key={template}
              className={cn(
                "cursor-pointer rounded-sm border p-3 transition-colors",
                selected
                  ? "border-foreground bg-muted/40 ring-1 ring-foreground"
                  : "border-border hover:border-foreground/40"
              )}
            >
              <input
                type="radio"
                className="sr-only"
                name={name}
                value={template}
                checked={selected}
                onChange={() => onChange(template)}
              />
              <TemplateThumbnail template={template} className="mb-3 w-full" />
              <div className="text-sm font-medium">{t(meta.nameKey)}</div>
              <div className="mt-1 text-xs text-muted-foreground">
                {t(meta.descriptionKey)}
              </div>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
