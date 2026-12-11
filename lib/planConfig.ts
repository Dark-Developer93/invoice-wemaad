import { unstable_cache } from "next/cache";
import prisma from "@/lib/db";
import { cacheTags } from "@/lib/cache";
import {
  DEFAULT_PLAN_CONFIG,
  normalizePlanExtraFeatures,
  PLAN_ORDER,
  PlanConfigData,
  PlanType,
} from "@/lib/plans";

// Cached until invalidated by revalidateTag(cacheTags.planConfig) in
// adminUpdatePlanConfig — no time-based staleness. This is read on every
// invoice/email limit check (lib/usage.ts) and every billing page load, so
// it's worth caching even though PlanConfig rows change rarely.
async function fetchPlanConfigs(): Promise<Record<PlanType, PlanConfigData>> {
  let rows: Awaited<ReturnType<typeof prisma.planConfig.findMany>> = [];
  try {
    rows = await prisma.planConfig.findMany();
  } catch (error) {
    // Fall back to code defaults if the DB is unreachable (local/dev without
    // migrate, cold Neon wake failures). Callers still get a valid config.
    console.error("PlanConfig fetch failed; using DEFAULT_PLAN_CONFIG", error);
    return { ...DEFAULT_PLAN_CONFIG };
  }

  const byPlan = new Map(rows.map((row) => [row.plan, row]));

  const result = {} as Record<PlanType, PlanConfigData>;
  for (const plan of PLAN_ORDER) {
    const row = byPlan.get(plan);
    const defaults = DEFAULT_PLAN_CONFIG[plan];
    if (!row) {
      result[plan] = defaults;
      continue;
    }

    // seatLimit: existing rows stay NULL (migration never UPDATEs PlanConfig).
    // Coalesce to code defaults so seat enforcement works without mutating DB.
    // teamCollaboration / multiUser: enable when either the DB flag or the
    // shipped code default says so — admins can still turn them on via UI;
    // turning them off in DB alone cannot disable seats that code defaults
    // allow (seatLimit is the hard gate for invites).
    const seatLimit = row.seatLimit ?? defaults.seatLimit;
    const teamCollaboration = row.teamCollaboration || defaults.teamCollaboration;
    const multiUser = row.multiUser || defaults.multiUser;
    const config: PlanConfigData = {
      price: row.price,
      invoiceLimit: row.invoiceLimit,
      emailLimit: row.emailLimit,
      seatLimit,
      recurringInvoices: row.recurringInvoices,
      analytics: row.analytics,
      customBranding: row.customBranding,
      teamCollaboration,
      apiAccess: row.apiAccess,
      multiUser,
      description: row.description || defaults.description,
      extraFeatures:
        row.extraFeatures.length > 0 ? row.extraFeatures : defaults.extraFeatures,
      popular: row.popular,
    };
    result[plan] = {
      ...config,
      extraFeatures: normalizePlanExtraFeatures(config.extraFeatures, config),
    };
  }
  return result;
}

export async function getPlanConfigs(): Promise<Record<PlanType, PlanConfigData>> {
  return unstable_cache(fetchPlanConfigs, ["plan-configs"], {
    tags: [cacheTags.planConfig],
  })();
}

export async function getPlanConfig(plan: PlanType): Promise<PlanConfigData> {
  const configs = await getPlanConfigs();
  return configs[plan];
}
