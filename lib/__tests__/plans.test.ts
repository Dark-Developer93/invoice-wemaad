import { describe, it, expect } from "vitest";
import {
  DEFAULT_PLAN_CONFIG,
  PLAN_ORDER,
  PLAN_PRICE_EGP,
  normalizePlanExtraFeatures,
  planAllowsTeamSeats,
  planPriceEgp,
  type PlanType,
} from "../plans";

const ALL_PLANS: PlanType[] = ["FREE", "STARTER", "PRO", "BUSINESS"];

describe("DEFAULT_PLAN_CONFIG limits", () => {
  it("defines limits for every plan", () => {
    for (const plan of ALL_PLANS) {
      expect(DEFAULT_PLAN_CONFIG[plan]).toBeDefined();
      expect(DEFAULT_PLAN_CONFIG[plan]).toHaveProperty("invoiceLimit");
      expect(DEFAULT_PLAN_CONFIG[plan]).toHaveProperty("emailLimit");
      expect(DEFAULT_PLAN_CONFIG[plan]).toHaveProperty("seatLimit");
    }
  });

  it("FREE plan has the tightest limits", () => {
    expect(DEFAULT_PLAN_CONFIG.FREE.invoiceLimit).toBe(10);
    expect(DEFAULT_PLAN_CONFIG.FREE.emailLimit).toBe(20);
    expect(DEFAULT_PLAN_CONFIG.FREE.seatLimit).toBe(1);
  });

  it("limits increase as the plan upgrades", () => {
    const tiers: PlanType[] = ["FREE", "STARTER", "PRO"];
    for (let i = 0; i < tiers.length - 1; i++) {
      const lower = DEFAULT_PLAN_CONFIG[tiers[i]].invoiceLimit!;
      const higher = DEFAULT_PLAN_CONFIG[tiers[i + 1]].invoiceLimit!;
      expect(higher).toBeGreaterThan(lower);
    }
  });

  it("BUSINESS plan has no limits (unlimited)", () => {
    expect(DEFAULT_PLAN_CONFIG.BUSINESS.invoiceLimit).toBeNull();
    expect(DEFAULT_PLAN_CONFIG.BUSINESS.emailLimit).toBeNull();
    expect(DEFAULT_PLAN_CONFIG.BUSINESS.seatLimit).toBeNull();
  });
});

describe("DEFAULT_PLAN_CONFIG features", () => {
  it("defines features for every plan", () => {
    for (const plan of ALL_PLANS) {
      const f = DEFAULT_PLAN_CONFIG[plan];
      expect(typeof f.analytics).toBe("boolean");
      expect(typeof f.customBranding).toBe("boolean");
      expect(typeof f.teamCollaboration).toBe("boolean");
      expect(typeof f.apiAccess).toBe("boolean");
      expect(typeof f.multiUser).toBe("boolean");
    }
  });

  it("FREE plan has no premium features", () => {
    const f = DEFAULT_PLAN_CONFIG.FREE;
    expect(f.analytics).toBe(false);
    expect(f.customBranding).toBe(false);
    expect(f.teamCollaboration).toBe(false);
    expect(f.apiAccess).toBe(false);
    expect(f.multiUser).toBe(false);
  });

  it("analytics unlocks at STARTER and stays on for higher plans", () => {
    expect(DEFAULT_PLAN_CONFIG.FREE.analytics).toBe(false);
    expect(DEFAULT_PLAN_CONFIG.STARTER.analytics).toBe(true);
    expect(DEFAULT_PLAN_CONFIG.PRO.analytics).toBe(true);
    expect(DEFAULT_PLAN_CONFIG.BUSINESS.analytics).toBe(true);
  });

  it("enables team collaboration on PRO and multi-user on BUSINESS", () => {
    expect(DEFAULT_PLAN_CONFIG.FREE.teamCollaboration).toBe(false);
    expect(DEFAULT_PLAN_CONFIG.STARTER.teamCollaboration).toBe(false);
    expect(DEFAULT_PLAN_CONFIG.PRO.teamCollaboration).toBe(true);
    expect(DEFAULT_PLAN_CONFIG.PRO.seatLimit).toBe(5);
    expect(DEFAULT_PLAN_CONFIG.BUSINESS.teamCollaboration).toBe(true);
    expect(DEFAULT_PLAN_CONFIG.BUSINESS.multiUser).toBe(true);
    expect(planAllowsTeamSeats(DEFAULT_PLAN_CONFIG.PRO)).toBe(true);
    expect(planAllowsTeamSeats(DEFAULT_PLAN_CONFIG.FREE)).toBe(false);
  });

  it("keeps unimplemented API flags off", () => {
    for (const plan of ALL_PLANS) {
      expect(DEFAULT_PLAN_CONFIG[plan].apiAccess).toBe(false);
    }
  });

  it("BUSINESS plan enables the features that exist", () => {
    const f = DEFAULT_PLAN_CONFIG.BUSINESS;
    expect(f.recurringInvoices).toBe(true);
    expect(f.analytics).toBe(true);
    expect(f.customBranding).toBe(true);
  });

  it("marks remaining unbuilt marketing extras as coming soon and ships team copy", () => {
    const comingSoon = [
      "Advanced analytics (coming soon)",
      "Basic API access (coming soon)",
      "Advanced API access (coming soon)",
      "Custom integrations (coming soon)",
      "SLA guarantee (coming soon)",
    ];
    const allExtras = ALL_PLANS.flatMap((p) => DEFAULT_PLAN_CONFIG[p].extraFeatures);
    for (const phrase of comingSoon) {
      expect(allExtras).toContain(phrase);
    }
    expect(DEFAULT_PLAN_CONFIG.PRO.extraFeatures).toContain("Team collaboration");
    expect(DEFAULT_PLAN_CONFIG.PRO.extraFeatures).not.toContain(
      "Team collaboration (coming soon)",
    );
    expect(DEFAULT_PLAN_CONFIG.BUSINESS.extraFeatures).toContain("Multi-user access");
    expect(DEFAULT_PLAN_CONFIG.BUSINESS.extraFeatures).not.toContain(
      "Multi-user access (coming soon)",
    );
    expect(DEFAULT_PLAN_CONFIG.FREE.extraFeatures).toContain(
      "3 invoice templates (Classic, Modern, Minimal)"
    );
    expect(DEFAULT_PLAN_CONFIG.FREE.extraFeatures).not.toContain(
      "Basic invoice templates (coming soon)"
    );
    expect(DEFAULT_PLAN_CONFIG.FREE.extraFeatures).toContain("Tax/VAT & discounts");
    expect(DEFAULT_PLAN_CONFIG.STARTER.extraFeatures).toContain("Priority email support");
    expect(DEFAULT_PLAN_CONFIG.PRO.extraFeatures).toContain("Priority support");
    expect(DEFAULT_PLAN_CONFIG.PRO.extraFeatures).toContain(
      "Company logo & brand accent color"
    );
    expect(DEFAULT_PLAN_CONFIG.BUSINESS.extraFeatures).toContain("Full custom branding");
    expect(DEFAULT_PLAN_CONFIG.BUSINESS.extraFeatures).toContain("Dedicated support");
  });

  it("normalizes stale coming-soon team strings without mutating source arrays", () => {
    const stale = ["Team collaboration (coming soon)", "Multi-user access (coming soon)"];
    const normalized = normalizePlanExtraFeatures(stale, DEFAULT_PLAN_CONFIG.PRO);
    expect(normalized).toEqual(["Team collaboration", "Multi-user access"]);
    expect(stale[0]).toContain("coming soon");
  });
});

describe("PLAN_ORDER", () => {
  it("starts with FREE and ends with BUSINESS", () => {
    expect(PLAN_ORDER[0]).toBe("FREE");
    expect(PLAN_ORDER[PLAN_ORDER.length - 1]).toBe("BUSINESS");
  });

  it("contains every plan exactly once", () => {
    expect(PLAN_ORDER).toHaveLength(ALL_PLANS.length);
    for (const plan of ALL_PLANS) {
      expect(PLAN_ORDER).toContain(plan);
    }
  });
});

describe("DEFAULT_PLAN_CONFIG price", () => {
  it("FREE plan costs nothing", () => {
    expect(DEFAULT_PLAN_CONFIG.FREE.price).toBe(0);
  });

  it("PRO is $19", () => {
    expect(DEFAULT_PLAN_CONFIG.PRO.price).toBe(19);
  });

  it("BUSINESS plan has no fixed price (custom/enterprise)", () => {
    expect(DEFAULT_PLAN_CONFIG.BUSINESS.price).toBeNull();
  });

  it("paid plan prices increase with tier", () => {
    expect(DEFAULT_PLAN_CONFIG.STARTER.price!).toBeGreaterThan(DEFAULT_PLAN_CONFIG.FREE.price!);
    expect(DEFAULT_PLAN_CONFIG.PRO.price!).toBeGreaterThan(DEFAULT_PLAN_CONFIG.STARTER.price!);
  });

  it("derives EGP marketing hints from DEFAULT_PLAN_CONFIG USD prices", () => {
    expect(PLAN_PRICE_EGP.STARTER).toBe(planPriceEgp(DEFAULT_PLAN_CONFIG.STARTER.price));
    expect(PLAN_PRICE_EGP.PRO).toBe(planPriceEgp(DEFAULT_PLAN_CONFIG.PRO.price));
    expect(planPriceEgp(25)).toBe(1250);
    expect(planPriceEgp(null)).toBeNull();
  });
});
