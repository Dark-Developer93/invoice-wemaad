import type { PlanType } from "@/lib/plans";

/** Visual invoice layouts — CLASSIC is the existing Cairo Press design. */
export const INVOICE_TEMPLATES = ["CLASSIC", "MODERN", "MINIMAL"] as const;

export type InvoiceTemplateId = (typeof INVOICE_TEMPLATES)[number];

export const DEFAULT_INVOICE_TEMPLATE: InvoiceTemplateId = "CLASSIC";

export const INVOICE_TEMPLATE_META: Record<
  InvoiceTemplateId,
  { nameKey: string; descriptionKey: string }
> = {
  CLASSIC: {
    nameKey: "classicName",
    descriptionKey: "classicDescription",
  },
  MODERN: {
    nameKey: "modernName",
    descriptionKey: "modernDescription",
  },
  MINIMAL: {
    nameKey: "minimalName",
    descriptionKey: "minimalDescription",
  },
};

export function isInvoiceTemplateId(
  value: unknown
): value is InvoiceTemplateId {
  return (
    typeof value === "string" &&
    (INVOICE_TEMPLATES as readonly string[]).includes(value)
  );
}

/** Coerce unknown / legacy values to a valid template; never throws. */
export function parseInvoiceTemplate(value: unknown): InvoiceTemplateId {
  if (isInvoiceTemplateId(value)) return value;
  return DEFAULT_INVOICE_TEMPLATE;
}

/**
 * Resolve which template to use for a new invoice.
 * Prefer an explicit selection; otherwise the user's settings default; else CLASSIC.
 */
export function resolveInvoiceTemplate(options: {
  selected?: unknown;
  userDefault?: unknown;
}): InvoiceTemplateId {
  if (isInvoiceTemplateId(options.selected)) return options.selected;
  if (isInvoiceTemplateId(options.userDefault)) return options.userDefault;
  return DEFAULT_INVOICE_TEMPLATE;
}

/**
 * Templates available on a plan.
 * All three layouts ship as the Free-tier "invoice templates" feature
 * (see DEFAULT_PLAN_CONFIG.FREE.extraFeatures) — no PlanConfig column.
 */
export function templatesForPlan(plan: PlanType): InvoiceTemplateId[] {
  void plan; // Reserved for future PlanConfig gating without schema churn.
  return [...INVOICE_TEMPLATES];
}

export function isTemplateAllowedForPlan(
  template: InvoiceTemplateId,
  plan: PlanType
): boolean {
  return templatesForPlan(plan).includes(template);
}

/**
 * Clamp a requested template to what the plan allows.
 * Unknown / disallowed values fall back to CLASSIC (always allowed).
 */
export function clampTemplateForPlan(
  template: unknown,
  plan: PlanType
): InvoiceTemplateId {
  const parsed = parseInvoiceTemplate(template);
  if (isTemplateAllowedForPlan(parsed, plan)) return parsed;
  return DEFAULT_INVOICE_TEMPLATE;
}
