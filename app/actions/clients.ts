"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { parseWithZod } from "@conform-to/zod/v4";
import { SubmissionResult } from "@conform-to/react";

import { redirectLocalized } from "@/lib/i18nRedirect";
import { clientFormSchema } from "@/lib/zodSchemas";
import prisma from "@/lib/db";
import { cacheTags } from "@/lib/cache";
import { requireWorkspace } from "@/lib/team/workspace";
import { TeamPermissionError } from "@/lib/team/permissions";

export async function createClient(
  _prevState: SubmissionResult<string[]> | null | undefined,
  formData: FormData
): Promise<SubmissionResult<string[]>> {
  try {
    const workspace = await requireWorkspace("client:write");
    const ownerId = workspace.ownerId;

    const submission = parseWithZod(formData, {
      schema: clientFormSchema,
    });

    if (submission.status !== "success") {
      return submission.reply();
    }

    try {
      await prisma.client.create({
        data: {
          userId: ownerId,
          name: submission.value.name,
          email: submission.value.email,
          phone: submission.value.phone,
          taxId: submission.value.taxId,
          website: submission.value.website,
          notes: submission.value.notes,
          category: submission.value.category,
          addresses: {
            create: submission.value.addresses,
          },
          contactPersons: {
            create: submission.value.contactPersons,
          },
          customFields: {
            create: submission.value.customFields,
          },
        },
      });

      revalidatePath("/dashboard/clients");
      revalidateTag(cacheTags.clients(ownerId));
      return { status: "success", error: {} };
    } catch (error) {
      console.error(error);
      return {
        status: "error",
        error: { form: ["Failed to create client"] },
      };
    }
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return { status: "error", error: { "": ["You have read-only access and cannot create clients."] } };
    }
    throw error;
  }
}

export async function editClient(
  clientId: string,
  _prevState: SubmissionResult<string[]> | null | undefined,
  formData: FormData
): Promise<SubmissionResult<string[]>> {
  try {
    const workspace = await requireWorkspace("client:write");
    const ownerId = workspace.ownerId;

    const submission = parseWithZod(formData, {
      schema: clientFormSchema,
    });

    if (submission.status !== "success") {
      console.error("Validation errors:", submission.error);
      return {
        status: "error",
        error: { form: ["Invalid form data"] },
      };
    }

    try {
      const existingClient = await prisma.client.findUnique({
        where: {
          id: clientId,
          userId: ownerId,
        },
      });

      if (!existingClient) {
        return {
          status: "error",
          error: { form: ["Client not found"] },
        };
      }

      await prisma.$transaction(async (tx) => {
        await tx.address.deleteMany({
          where: { clientId },
        });
        await tx.address.createMany({
          data: submission.value.addresses.map((addr) => ({
            ...addr,
            clientId,
          })),
        });

        await tx.contactPerson.deleteMany({
          where: { clientId },
        });
        await tx.contactPerson.createMany({
          data: submission.value.contactPersons.map((contact) => ({
            ...contact,
            clientId,
          })),
        });

        await tx.clientCustomField.deleteMany({
          where: { clientId },
        });
        await tx.clientCustomField.createMany({
          data: submission.value.customFields.map((field) => ({
            ...field,
            clientId,
          })),
        });

        await tx.client.update({
          where: { id: clientId },
          data: {
            name: submission.value.name,
            email: submission.value.email,
            phone: submission.value.phone,
            taxId: submission.value.taxId,
            website: submission.value.website,
            notes: submission.value.notes,
            category: submission.value.category,
          },
        });
      });

      revalidatePath("/dashboard/clients");
      revalidatePath(`/dashboard/clients/${clientId}`);
      revalidateTag(cacheTags.clients(ownerId));
      return { status: "success", error: {} };
    } catch (error) {
      console.error("Database error:", error);
      return {
        status: "error",
        error: { form: ["Failed to update client"] },
      };
    }
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return { status: "error", error: { "": ["You have read-only access and cannot edit clients."] } };
    }
    throw error;
  }
}

export async function deleteClient(clientId: string) {
  try {
    const workspace = await requireWorkspace("client:write");
    const ownerId = workspace.ownerId;

    try {
      await prisma.client.delete({
        where: {
          id: clientId,
          userId: ownerId,
        },
      });

      revalidatePath("/dashboard/clients");
      revalidateTag(cacheTags.clients(ownerId));
      return redirectLocalized("/dashboard/clients");
    } catch (error) {
      console.error(error);
      return { error: "Failed to delete client" };
    }
  } catch (error) {
    if (error instanceof TeamPermissionError) {
      return { error: "You have read-only access and cannot delete clients." };
    }
    throw error;
  }
}
