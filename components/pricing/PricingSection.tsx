"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { useClientSession } from "@/components/auth-session/useClientSession";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { planPriceEgp } from "@/lib/plans";

export interface MarketingPlanData {
  plan: string;
  title: string;
  price: number | null;
  description: string;
  extraFeatures: string[];
  popular: boolean;
  invoiceLimit: number | null;
  emailLimit: number | null;
  recurringInvoices: boolean;
  analytics: boolean;
  customBranding: boolean;
}

interface CompareRow {
  labelKey:
    | "rowInvoices"
    | "rowEmails"
    | "rowClients"
    | "rowPdf"
    | "rowEmailDelivery"
    | "rowRecurring"
    | "rowAnalytics"
    | "rowBranding";
  value: (plan: MarketingPlanData) => string | boolean;
}

/** Flip to true when yearly billing ships. Keeps toggle code ready to re-enable. */
const SHOW_YEARLY_BILLING = false;

const PricingSection = ({ plans }: { plans: MarketingPlanData[] }) => {
  const t = useTranslations("Pricing");
  const [isYearly, setIsYearly] = useState(false);
  const showYearly = SHOW_YEARLY_BILLING && isYearly;
  const sessionStatus = useClientSession();
  const isAuthenticated = sessionStatus === "authenticated";

  const compareRows: CompareRow[] = [
    {
      labelKey: "rowInvoices",
      value: (p) =>
        p.invoiceLimit?.toString() ?? t("unlimited"),
    },
    {
      labelKey: "rowEmails",
      value: (p) => p.emailLimit?.toString() ?? t("unlimited"),
    },
    { labelKey: "rowClients", value: () => true },
    { labelKey: "rowPdf", value: () => true },
    { labelKey: "rowEmailDelivery", value: () => true },
    { labelKey: "rowRecurring", value: (p) => p.recurringInvoices },
    { labelKey: "rowAnalytics", value: (p) => p.analytics },
    { labelKey: "rowBranding", value: (p) => p.customBranding },
  ];

  const getButtonConfig = (plan: MarketingPlanData) => {
    if (plan.price === null) {
      return {
        text: t("contactSales"),
        // Contact form on the homepage (mailto:invoice@wemaad.net as fallback).
        href: "/#contact",
      };
    }
    return {
      text: isAuthenticated ? t("upgrade") : t("getStarted"),
      href: isAuthenticated ? "/dashboard/billing" : "/login",
    };
  };

  return (
<section id="pricing" className="relative py-16 md:py-24 border-t border-border">
      <div className="max-w-2xl mb-10 md:mb-14">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-3">
          {t("eyebrow")}
        </p>
        <h2 className="font-display text-3xl sm:text-4xl md:text-5xl tracking-tight">
          {t("title")}
        </h2>
        <p className="mt-4 text-muted-foreground leading-relaxed">{t("subtitle")}</p>
      </div>

      {SHOW_YEARLY_BILLING ? (
        <Tabs
          defaultValue="0"
          className="w-fit mb-10"
          onValueChange={(value) => setIsYearly(value === "1")}
        >
          <TabsList className="grid w-48 grid-cols-2 h-10 rounded-none border border-border bg-transparent p-0">
            <TabsTrigger
              value="0"
              className="rounded-none data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              {t("monthly")}
            </TabsTrigger>
            <TabsTrigger
              value="1"
              className="rounded-none data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              {t("yearly")}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-border border border-border">
        {plans.map((plan) => {
          const yearlyPrice = plan.price !== null ? plan.price * 10 : null;
          const savings =
            plan.price !== null && plan.price > 0
              ? plan.price * 12 - (yearlyPrice ?? 0)
              : 0;
          const egp = planPriceEgp(plan.price);
          const features = [
            plan.invoiceLimit !== null
              ? t("invoices", { count: plan.invoiceLimit })
              : t("invoicesUnlimited"),
            plan.emailLimit !== null
              ? t("emails", { count: plan.emailLimit })
              : t("emailsUnlimited"),
            ...plan.extraFeatures,
          ];
          const btn = getButtonConfig(plan);

          return (
            <div
              key={plan.plan}
              className={cn(
                "flex flex-col bg-background p-6 md:p-7",
                plan.popular && "bg-accent/40"
              )}
            >
              <div className="flex items-baseline justify-between gap-2 mb-1">
                <h3 className="text-sm uppercase tracking-[0.18em] font-medium">
                  {plan.title}
                </h3>
                {plan.popular ? (
                  <span className="text-[10px] uppercase tracking-wider text-foreground/70">
                    {t("popular")}
                  </span>
                ) : null}
              </div>
              {showYearly && savings > 0 ? (
                <p className="text-xs text-muted-foreground mb-2">
                  {t("save", { amount: savings })}
                </p>
              ) : (
                <div className="h-5 mb-2" />
              )}
              <div className="flex items-end gap-1 mb-1">
                <span className="font-display text-4xl tabular-nums tracking-tight">
                  {plan.price !== null
                    ? `$${showYearly ? yearlyPrice : plan.price}`
                    : t("custom")}
                </span>
                {plan.price !== null ? (
                  <span className="text-sm text-muted-foreground mb-1">
                    {showYearly ? t("perYear") : t("perMonth")}
                  </span>
                ) : null}
              </div>
              {egp !== null && plan.price !== null && plan.price > 0 ? (
                <p className="text-xs text-muted-foreground tabular-nums mb-3">
                  {t("egpHint", {
                    amount: showYearly ? egp * 10 : egp,
                  })}
                </p>
              ) : (
                <div className="h-4 mb-3" />
              )}
              <p className="text-sm text-muted-foreground mb-6 min-h-[2.5rem]">
                {plan.description}
              </p>
              <ul className="space-y-2.5 mb-8 flex-1">
                {features.map((feature) => (
                  <li key={feature} className="flex gap-2 text-sm">
                    <Check className="size-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <Button asChild className="w-full rounded-none uppercase tracking-wider text-xs h-11">
                <Link href={btn.href}>{btn.text}</Link>
              </Button>
            </div>
          );
        })}
      </div>

      <div className="mt-16 md:mt-20 overflow-x-auto border border-border">
        <div className="p-5 border-b border-border">
          <h3 className="font-display text-2xl">{t("compareTitle")}</h3>
          <p className="text-sm text-muted-foreground mt-1">{t("compareSubtitle")}</p>
        </div>
        <table className="w-full min-w-[640px] table-fixed">
          <thead>
            <tr className="border-b border-border">
              <th className="p-4 text-start text-xs uppercase tracking-wider font-medium" />
              {plans.map((plan) => (
                <th
                  key={plan.plan}
                  className="p-4 text-center text-xs uppercase tracking-wider font-medium"
                >
                  {plan.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {compareRows.map((row) => (
              <tr key={row.labelKey} className="border-b border-border last:border-0">
                <td className="p-4 text-sm">{t(row.labelKey)}</td>
                {plans.map((plan) => {
                  const value = row.value(plan);
                  return (
                    <td key={`${plan.plan}-${row.labelKey}`} className="p-4 text-center">
                      {typeof value === "boolean" ? (
                        value ? (
                          <Check className="size-4 mx-auto" strokeWidth={1.5} />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )
                      ) : (
                        <span className="text-sm tabular-nums">{value}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default PricingSection;
