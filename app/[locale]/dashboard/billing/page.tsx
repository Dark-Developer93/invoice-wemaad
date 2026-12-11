import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CheckCircle2, XCircle, Clock } from "lucide-react";

export const metadata: Metadata = {
  title: "Billing",
  description: "Manage your subscription plan, usage limits, and billing details.",
  robots: { index: false, follow: false },
};
import { getLocale, getTranslations } from "next-intl/server";

import { requireWorkspace, workspaceCan } from "@/lib/team/workspace";
import { getUserUsage } from "@/lib/usage";
import { PLAN_NAMES, PlanType, PLAN_ORDER } from "@/lib/plans";
import { getPlanConfigs } from "@/lib/planConfig";
import { requestPlanUpgrade, getUserPendingUpgradeRequest } from "@/app/actions/billing";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/formatDate";
import type { Locale } from "@/i18n/config";
import prisma from "@/lib/db";

function UsageBar({
  label,
  used,
  limit,
}: {
  label: string;
  used: number;
  limit: number | null;
}) {
  const pct =
    limit === null ? 0 : Math.min(100, Math.round((used / limit) * 100));
  const nearLimit = limit !== null && pct >= 80;

  return (
    <div>
      <div className="flex justify-between text-sm mb-1.5">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">
          {used} / {limit ?? "∞"}
        </span>
      </div>
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        {limit !== null && (
          <div
            className={cn(
              "h-full rounded-full transition-all",
              nearLimit ? "bg-destructive" : "bg-primary"
            )}
            style={{ width: `${pct}%` }}
          />
        )}
      </div>
    </div>
  );
}

async function BillingContent({ userId, canManageBilling }: { userId: string; canManageBilling: boolean }) {
  const [usage, userData, pendingRequest, planConfigs, t, tp, locale] = await Promise.all([
    getUserUsage(userId),
    prisma.user.findUnique({
      where: { id: userId },
      select: { plan: true, planUpdatedAt: true },
    }),
    getUserPendingUpgradeRequest(),
    getPlanConfigs(),
    getTranslations("Billing"),
    getTranslations("Pricing"),
    getLocale(),
  ]);
  const loc = locale as Locale;

  if (!userData) notFound();

  const currentPlan = userData.plan as PlanType;
  const currentFeatures = planConfigs[currentPlan];

  const lockedFeatures: string[] = [];
if (!currentFeatures.recurringInvoices) lockedFeatures.push(tp("rowRecurring"));
  if (!currentFeatures.analytics) lockedFeatures.push(tp("rowAnalytics"));
  if (!currentFeatures.customBranding) lockedFeatures.push(tp("rowBranding"));

  return (
    <>
      {pendingRequest && (
        <Card className="border-yellow-500/50 bg-yellow-500/5">
          <CardContent className="pt-4 flex items-start gap-3">
            <Clock className="size-5 text-yellow-600 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-medium">
                {t("pendingUpgrade")}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t("pendingBody", {
                  plan: PLAN_NAMES[pendingRequest.requestedPlan as PlanType],
                  date: formatDate.short(pendingRequest.createdAt, loc),
                })}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <CardTitle>{t("currentPlan")}</CardTitle>
            <Badge variant="secondary">{PLAN_NAMES[currentPlan]}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {currentFeatures.price !== null
              ? currentFeatures.price === 0
                ? t("freeForever")
                : `$${currentFeatures.price}${tp("perMonth")}`
              : t("customPricing")}{" "}
            · {t("activeSince", { date: formatDate.short(userData.planUpdatedAt, loc) })}
          </p>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <UsageBar
            label={t("invoicesThisMonth")}
            used={usage.invoicesThisMonth}
            limit={usage.invoiceLimit}
          />
          <UsageBar
            label={t("emailsThisMonth")}
            used={usage.emailsThisMonth}
            limit={usage.emailLimit}
          />
        </CardContent>
      </Card>

      <div>
        <h2 className="text-lg font-semibold mb-4">{t("availablePlans")}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLAN_ORDER.map((plan) => {
            const isCurrentPlan = plan === currentPlan;
            const isPendingPlan = pendingRequest?.requestedPlan === plan;
            const planConfig = planConfigs[plan];
            const price = planConfig.price;
            const isExclusive = plan === "BUSINESS";
            const isUpgrade = PLAN_ORDER.indexOf(plan) > PLAN_ORDER.indexOf(currentPlan);

            return (
              <Card
                key={plan}
                className={cn("flex flex-col", {
                  "border-primary shadow-md": isCurrentPlan,
                  "border-yellow-500/50": isPendingPlan && !isCurrentPlan,
                })}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between flex-wrap gap-1">
                    <CardTitle className="text-base">{PLAN_NAMES[plan]}</CardTitle>
                    {isCurrentPlan && <Badge className="text-xs">{t("badgeCurrent")}</Badge>}
                    {isPendingPlan && !isCurrentPlan && (
                      <Badge variant="outline" className="text-xs text-yellow-600 border-yellow-600">
                        {t("badgePending")}
                      </Badge>
                    )}
                  </div>
                  <p className="text-2xl font-bold mt-2">
                    {price !== null ? (price === 0 ? t("free") : `$${price}`) : tp("custom")}
                    {price !== null && price > 0 && (
                      <span className="text-sm font-normal text-muted-foreground">{tp("perMonth")}</span>
                    )}
                  </p>
                </CardHeader>
                <CardContent className="flex-1 text-sm text-muted-foreground space-y-1.5">
                  <p>
                    {planConfig.invoiceLimit === null
                      ? tp("invoicesUnlimited")
                      : tp("invoices", { count: planConfig.invoiceLimit })}
                  </p>
                  <p>
                    {planConfig.emailLimit === null
                      ? tp("emailsUnlimited")
                      : tp("emails", { count: planConfig.emailLimit })}
                  </p>
                  <p className="flex items-center gap-1">
                    {planConfig.recurringInvoices ? (
                      <CheckCircle2 className="size-3.5 text-emerald-500" />
                    ) : (
                      <XCircle className="size-3.5 text-muted-foreground/50" />
                    )}
                    {tp("rowRecurring")}
                  </p>
                  <p className="flex items-center gap-1">
                    {planConfig.analytics ? (
                      <CheckCircle2 className="size-3.5 text-emerald-500" />
                    ) : (
                      <XCircle className="size-3.5 text-muted-foreground/50" />
                    )}
                    {tp("rowAnalytics")}
                  </p>
                  <p className="flex items-center gap-1">
                    {planConfig.customBranding ? (
                      <CheckCircle2 className="size-3.5 text-emerald-500" />
                    ) : (
                      <XCircle className="size-3.5 text-muted-foreground/50" />
                    )}
{tp("rowBranding")}
                  </p>
                </CardContent>
                <CardFooter>
                  {isCurrentPlan ? (
                    <Button variant="outline" className="w-full" disabled>
                      {t("currentPlan")}
                    </Button>
                  ) : isPendingPlan ? (
                    <Button variant="outline" className="w-full" disabled>
                      <Clock className="size-3.5 me-1.5" />
                      {t("requestPending")}
                    </Button>
                  ) : isExclusive ? (
                    <Button variant="outline" className="w-full" asChild>
                      <Link href="/#contact">{tp("contactSales")}</Link>
                    </Button>
                  ) : canManageBilling ? (
                    <form
                      action={async () => {
                        "use server";
                        await requestPlanUpgrade(plan);
                      }}
                      className="w-full"
                    >
                      <Button
                        type="submit"
                        className="w-full"
                        variant={isUpgrade ? "default" : "outline"}
                      >
                        {isUpgrade ? t("requestUpgrade") : t("requestDowngrade")}
                      </Button>
                    </form>
                  ) : (
                    <Button variant="outline" className="w-full" disabled>
                      {t("ownerOnlyBilling")}
                    </Button>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>

      {lockedFeatures.length > 0 && (
        <Card className="border-dashed">
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">
              {t("notIncluded", { features: lockedFeatures.join(", ") })}
            </p>
          </CardContent>
        </Card>
      )}
    </>
  );
}

function BillingContentSkeleton() {
  return (
    <>
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <Skeleton className="h-4 w-48 mt-1" />
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="flex justify-between">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-4 w-12" />
              </div>
              <Skeleton className="h-2 w-full rounded-full" />
            </div>
          ))}
        </CardContent>
      </Card>
      <div>
        <Skeleton className="h-6 w-36 mb-4" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="flex flex-col">
              <CardHeader className="pb-2">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-8 w-16 mt-2" />
              </CardHeader>
              <CardContent className="flex-1 space-y-2">
                {[...Array(4)].map((_, j) => (
                  <Skeleton key={j} className="h-4 w-full" />
                ))}
              </CardContent>
              <CardFooter>
                <Skeleton className="h-9 w-full" />
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}

export default async function BillingPage() {
  const [workspace, t] = await Promise.all([
    requireWorkspace("team:read"),
    getTranslations("Billing"),
  ]);
  const canManageBilling = workspaceCan(workspace, "team:manage_billing");

  return (
    <div className="flex flex-col gap-6 p-4">
      <div>
        <h1 className="text-2xl font-bold">{t("title")}</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {t("description")}
        </p>
      </div>
      <Suspense fallback={<BillingContentSkeleton />}>
        <BillingContent userId={workspace.ownerId} canManageBilling={canManageBilling} />
      </Suspense>
    </div>
  );
}
