"use server";

import { parseWithZod } from "@conform-to/zod/v4";
import { SubmissionResult } from "@conform-to/react";

import { requireUser } from "@/lib/session";
import { redirectLocalized } from "@/lib/i18nRedirect";
import { onboardingSchema } from "@/lib/zodSchemas";
import prisma from "@/lib/db";

export async function onboardUser(
  _prevState: SubmissionResult<string[]> | null | undefined,
  formData: FormData
): Promise<SubmissionResult<string[]>> {
  const session = await requireUser();

  if (!session.user?.id) {
    return {
      status: "error",
      error: { "": ["User not found"] },
    };
  }

  const submission = parseWithZod(formData, {
    schema: onboardingSchema,
  });

  if (submission.status !== "success") {
    return submission.reply();
  }

  try {
    await prisma.user.update({
      where: {
        id: session.user.id,
      },
      data: {
        firstName: submission.value.firstName,
        lastName: submission.value.lastName,
        address: submission.value.address,
      },
    });
  } catch (error) {
    console.error("Failed to onboard user:", error);
    return {
      status: "error" as const,
      error: { "": ["Failed to save profile. Please try again."] },
    };
  }

  return redirectLocalized("/dashboard");
}
