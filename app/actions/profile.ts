"use server";

import { SubmissionResult } from "@conform-to/react";
import { requireUser } from "@/lib/session";
import { logoValidationMessage, type BrandingAssetError } from "@/lib/branding";
import {
  deleteOwnedBlobUrl,
  rehostBrandingSource,
} from "@/lib/brandingAssets";
import { onboardingSchema } from "@/lib/zodSchemas";
import prisma from "@/lib/db";

export async function updateProfile(
  _prevState: SubmissionResult<string[]> | null | undefined,
  formData: FormData
): Promise<
  { status: "error"; error: Record<string, string[]> } | { status: "success" }
> {
  try {
    const session = await requireUser();

    if (!session.user?.id) {
      return {
        status: "error",
        error: { "": ["User not found"] },
      };
    }

    const parsed = onboardingSchema.safeParse(Object.fromEntries(formData));

    if (!parsed.success) {
      return {
        status: "error",
        error: parsed.error.flatten().fieldErrors,
      };
    }

    const existing = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { stampsUrl: true },
    });

    // Stamp paste field: fetch once and re-host on Vercel Blob (PNG/JPEG).
    // Empty clears; already-owned Blob URLs are left unchanged.
    let stampsUrl: string | null = null;
    const stampInput = parsed.data.stampsUrl?.trim() || "";
    if (stampInput) {
      let rehosted: Awaited<ReturnType<typeof rehostBrandingSource>>;
      try {
        rehosted = await rehostBrandingSource({
          userId: session.user.id,
          kind: "stamp",
          source: stampInput,
          previousUrl: existing?.stampsUrl,
        });
      } catch (error) {
        console.error("[updateProfile.stamps]", error);
        return {
          status: "error",
          error: {
            stampsUrl: [
              "Image storage is not configured. Ask an admin to set BLOB_READ_WRITE_TOKEN.",
            ],
          },
        };
      }
      if (!rehosted.ok) {
        return {
          status: "error",
          error: {
            stampsUrl: [
              logoValidationMessage(rehosted.error as BrandingAssetError),
            ],
          },
        };
      }
      stampsUrl = rehosted.url;
    } else if (existing?.stampsUrl) {
      await deleteOwnedBlobUrl(existing.stampsUrl);
    }

    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        firstName: parsed.data.firstName,
        lastName: parsed.data.lastName,
        address: parsed.data.address,
        companyName: parsed.data.companyName,
        companyEmail: parsed.data.companyEmail,
        companyAddress: parsed.data.companyAddress,
        companyTaxId: parsed.data.companyTaxId,
        // Logo + accent are owned by branding actions (upload/remove/color)
        // so a profile save never clobbers a freshly uploaded logo.
        stampsUrl,
        bankName: parsed.data.bankName,
        bankAccountName: parsed.data.bankAccountName,
        bankAccountNumber: parsed.data.bankAccountNumber,
        bankSwiftCode: parsed.data.bankSwiftCode,
        bankIBAN: parsed.data.bankIBAN,
        bankAddress: parsed.data.bankAddress,
        defaultInvoiceTemplate: parsed.data.defaultInvoiceTemplate,
      },
    });

    return { status: "success" };
  } catch (error) {
    console.error(error);
    return {
      status: "error",
      error: { form: ["Failed to update profile"] },
    };
  }
}
