import { describe, expect, it } from "vitest";

import {
  DEFAULT_INVOICE_TEMPLATE,
  INVOICE_TEMPLATES,
  clampTemplateForPlan,
  isInvoiceTemplateId,
  isTemplateAllowedForPlan,
  parseInvoiceTemplate,
  resolveInvoiceTemplate,
  templatesForPlan,
} from "@/lib/invoiceTemplates";
import type { PlanType } from "@/lib/plans";

const ALL_PLANS: PlanType[] = ["FREE", "STARTER", "PRO", "BUSINESS"];

describe("parseInvoiceTemplate", () => {
  it("returns CLASSIC for nullish / unknown values (backwards compatible)", () => {
    expect(parseInvoiceTemplate(undefined)).toBe("CLASSIC");
    expect(parseInvoiceTemplate(null)).toBe("CLASSIC");
    expect(parseInvoiceTemplate("")).toBe("CLASSIC");
    expect(parseInvoiceTemplate("legacy")).toBe("CLASSIC");
    expect(parseInvoiceTemplate(42)).toBe("CLASSIC");
  });

  it("accepts each known template id", () => {
    for (const id of INVOICE_TEMPLATES) {
      expect(parseInvoiceTemplate(id)).toBe(id);
      expect(isInvoiceTemplateId(id)).toBe(true);
    }
  });
});

describe("resolveInvoiceTemplate", () => {
  it("prefers an explicit selection over the user default", () => {
    expect(
      resolveInvoiceTemplate({ selected: "MINIMAL", userDefault: "MODERN" })
    ).toBe("MINIMAL");
  });

  it("falls back to the user default, then CLASSIC", () => {
    expect(resolveInvoiceTemplate({ userDefault: "MODERN" })).toBe("MODERN");
    expect(resolveInvoiceTemplate({})).toBe(DEFAULT_INVOICE_TEMPLATE);
    expect(
      resolveInvoiceTemplate({ selected: "nope", userDefault: "bad" })
    ).toBe("CLASSIC");
  });
});

describe("plan gating for invoice templates", () => {
  it("exposes all three templates on every plan (Free-tier feature)", () => {
    for (const plan of ALL_PLANS) {
      expect(templatesForPlan(plan)).toEqual([...INVOICE_TEMPLATES]);
      for (const template of INVOICE_TEMPLATES) {
        expect(isTemplateAllowedForPlan(template, plan)).toBe(true);
      }
    }
  });

  it("clamps unknown templates to CLASSIC for any plan", () => {
    for (const plan of ALL_PLANS) {
      expect(clampTemplateForPlan("unknown", plan)).toBe("CLASSIC");
      expect(clampTemplateForPlan("MODERN", plan)).toBe("MODERN");
    }
  });
});
