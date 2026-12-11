import path from "path";
import React from "react";
import { Font } from "@react-pdf/renderer";

import { ClassicInvoicePDF } from "@/components/pdf/ClassicInvoicePDF";
import { ModernInvoicePDF } from "@/components/pdf/ModernInvoicePDF";
import { MinimalInvoicePDF } from "@/components/pdf/MinimalInvoicePDF";
import { buildInvoicePdfModel } from "@/components/pdf/buildInvoicePdfModel";
import type { InvoiceWithRelations } from "@/lib/invoicePdf";
import {
  parseInvoiceTemplate,
  type InvoiceTemplateId,
} from "@/lib/invoiceTemplates";

Font.register({
  family: "NotoNaskhArabic",
  fonts: [
    {
      src: path.join(process.cwd(), "public/fonts/NotoNaskhArabic-Regular.ttf"),
      fontWeight: 400,
    },
    {
      src: path.join(process.cwd(), "public/fonts/NotoNaskhArabic-Bold.ttf"),
      fontWeight: 700,
    },
  ],
});

// Default hyphenation inserts soft breaks that split Arabic letter runs.
Font.registerHyphenationCallback((word: string) => [word]);

function renderTemplate(
  template: InvoiceTemplateId,
  model: ReturnType<typeof buildInvoicePdfModel>
) {
  switch (template) {
    case "CLASSIC":
      return <ClassicInvoicePDF model={model} />;
    case "MODERN":
      return <ModernInvoicePDF model={model} />;
    case "MINIMAL":
      return <MinimalInvoicePDF model={model} />;
    default: {
      const _exhaustive: never = template;
      return _exhaustive;
    }
  }
}

export function InvoicePDF({
  invoice,
  showCustomBranding = false,
}: {
  invoice: InvoiceWithRelations;
  /** When false, logo/stamp URLs stay stored but are not rendered (plan gate). */
  showCustomBranding?: boolean;
}) {
  const template = parseInvoiceTemplate(
    (invoice as { template?: unknown }).template
  );
  const model = buildInvoicePdfModel(invoice, showCustomBranding);
  return renderTemplate(template, model);
}
