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
import { requireWorkspace } from "@/lib/team/workspace";
import { TeamPermissionError } from "@/lib/team/permissions";

type ActionResult =
  | { status: "success" }
  | { status: "error"; error: Record<string, string[]> };

async function requireCustomBranding(ownerId: string): Promise<
  | { ok: true }
  | { ok: false; result: ActionResult }
> {
  const user = await prisma.user.findUnique({
    where: { id: ownerId },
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

async function requireBrandingWorkspace(): Promise<
  | { ok: true; ownerId: string }
  | { ok: false; result: ActionResult }
> {
  try {
    // Company logo / accent belong to the workspace owner (billing account).
    const workspace = await requireWorkspace("team:manage_settings");
    return { ok: true, ownerId: workspace.ownerId };
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return {
        ok: false,
        result: {
          status: "error",
          error: { "": ["Only the team owner can manage branding."] },
        },
      };
    }
    throw error;
  }
}

export async function uploadCompanyLogo(
  _prev: SubmissionResult<string[]> | null | undefined,
  formData: FormData
): Promise<ActionResult> {
  const access = await requireBrandingWorkspace();
  if (!access.ok) return access.result;
  const { ownerId } = access;

  const gate = await requireCustomBranding(ownerId);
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
      where: { id: ownerId },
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
    where: { id: ownerId },
    data: { companyLogoUrl: normalized.dataUrl },
  });

  return { status: "success" };
}

export async function removeCompanyLogo(): Promise<ActionResult> {
  const access = await requireBrandingWorkspace();
  if (!access.ok) return access.result;
  const { ownerId } = access;

  const gate = await requireCustomBranding(ownerId);
  if (!gate.ok) return gate.result;

  await prisma.user.update({
    where: { id: ownerId },
    data: { companyLogoUrl: null },
  });

  return { status: "success" };
}

export async function updateBrandAccentColor(
  _prev: SubmissionResult<string[]> | null | undefined,
  formData: FormData
): Promise<ActionResult> {
  const access = await requireBrandingWorkspace();
  if (!access.ok) return access.result;
  const { ownerId } = access;

  const gate = await requireCustomBranding(ownerId);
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
    where: { id: ownerId },
    data: { brandAccentColor: parsed.data.brandAccentColor },
  });

  return { status: "success" };
}
