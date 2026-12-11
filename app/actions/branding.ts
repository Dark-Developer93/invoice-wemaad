"use server";

import { SubmissionResult } from "@conform-to/react";

import prisma from "@/lib/db";
import {
  logoValidationMessage,
  type LogoValidationError,
} from "@/lib/branding";
import { normalizeLogoForStorage } from "@/lib/normalizeLogo";
import { getPlanConfig } from "@/lib/planConfig";
import type { PlanType } from "@/lib/plans";
import { brandAccentColorSchema, companyLogoSchema } from "@/lib/zodSchemas";
import { getRequiredUserId } from "@/lib/session";

type ActionResult =
  | { status: "success" }
  | { status: "error"; error: Record<string, string[]> };

async function requireCustomBranding(userId: string): Promise<
  | { ok: true }
  | { ok: false; result: ActionResult }
> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true },
  });
  if (!user) {
    return {
      ok: false,
      result: { status: "error", error: { "": ["User not found"] } },
    };
  }
  const planConfig = await getPlanConfig(user.plan as PlanType);
  if (!planConfig.customBranding) {
    return {
      ok: false,
      result: {
        status: "error",
        error: {
          "": ["Custom branding requires the Pro plan or higher."],
        },
      },
    };
  }
  return { ok: true };
}

export async function uploadCompanyLogo(
  _prev: SubmissionResult<string[]> | null | undefined,
  formData: FormData
): Promise<ActionResult> {
  const userId = await getRequiredUserId();
  const gate = await requireCustomBranding(userId);
  if (!gate.ok) return gate.result;

  const parsed = companyLogoSchema.safeParse({
    companyLogoUrl: String(formData.get("companyLogoUrl") ?? ""),
  });
  if (!parsed.success) {
    return {
      status: "error",
      error: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const dataUrl = parsed.data.companyLogoUrl;
  if (dataUrl === "") {
    await prisma.user.update({
      where: { id: userId },
      data: { companyLogoUrl: null },
    });
    return { status: "success" };
  }

  const normalized = await normalizeLogoForStorage(dataUrl);
  if (!normalized.ok) {
    return {
      status: "error",
      error: {
        companyLogoUrl: [
          logoValidationMessage(
            normalized.error as LogoValidationError | "conversion_failed"
          ),
        ],
      },
    };
  }

  await prisma.user.update({
    where: { id: userId },
    data: { companyLogoUrl: normalized.dataUrl },
  });

  return { status: "success" };
}

export async function removeCompanyLogo(): Promise<ActionResult> {
  const userId = await getRequiredUserId();
  const gate = await requireCustomBranding(userId);
  if (!gate.ok) return gate.result;

  await prisma.user.update({
    where: { id: userId },
    data: { companyLogoUrl: null },
  });

  return { status: "success" };
}

export async function updateBrandAccentColor(
  _prev: SubmissionResult<string[]> | null | undefined,
  formData: FormData
): Promise<ActionResult> {
  const userId = await getRequiredUserId();
  const gate = await requireCustomBranding(userId);
  if (!gate.ok) return gate.result;

  const parsed = brandAccentColorSchema.safeParse({
    brandAccentColor: String(formData.get("brandAccentColor") ?? ""),
  });
  if (!parsed.success) {
    return {
      status: "error",
      error: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  await prisma.user.update({
    where: { id: userId },
    data: { brandAccentColor: parsed.data.brandAccentColor },
  });

  return { status: "success" };
}
