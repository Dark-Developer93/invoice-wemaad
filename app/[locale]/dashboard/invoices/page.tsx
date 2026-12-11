import { Suspense } from "react";
import { PlusIcon } from "lucide-react";
import { unstable_cache } from "next/cache";
import prisma from "@/lib/db";
import { getTranslations } from "next-intl/server";
import { requireWorkspace, workspaceCan } from "@/lib/team/workspace";

import {
  InvoiceList,
  InvoiceListSkeleton,
} from "@/components/invoice-list/InvoiceList";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { InvoiceDialog } from "@/components/invoice-dialog/InvoiceDialog";
import { cacheTags } from "@/lib/cache";

// Cached until invalidated by revalidateTag(cacheTags.clients(userId)) in
// every client-mutating action — no time-based staleness.
function getClientsForPicker(userId: string) {
  return unstable_cache(
    () =>
      prisma.client.findMany({
        where: { userId },
        include: {
          addresses: {
            select: {
              id: true,
              type: true,
              street: true,
              city: true,
              state: true,
              country: true,
              zipCode: true,
              isDefault: true,
            },
          },
          contactPersons: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
              position: true,
              isPrimary: true,
            },
          },
        },
      }),
    ["clients-for-picker", userId],
    { tags: [cacheTags.clients(userId)] }
  )();
}

export const metadata = {
  title: "Invoices",
  description: "View, create, and manage all your invoices.",
  robots: { index: false, follow: false },
};

export default async function InvoicesRoute() {
  const workspace = await requireWorkspace("invoice:read");
  const canWrite = workspaceCan(workspace, "invoice:write");

  const [clients, t] = await Promise.all([
    getClientsForPicker(workspace.ownerId),
    getTranslations("Invoices"),
  ]);

  return (
    <Card className="rounded-none shadow-none">
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="font-display text-2xl tracking-tight">{t("title")}</CardTitle>
            <CardDescription>{t("description")}</CardDescription>
          </div>
          {canWrite ? (
            <InvoiceDialog
              trigger={
                <Button className="rounded-none uppercase tracking-wider text-xs">
                  <PlusIcon className="me-2 h-4 w-4" /> {t("create")}
                </Button>
              }
              clients={clients}
            />
          ) : null}
        </div>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<InvoiceListSkeleton />}>
          <InvoiceList
            emptyButton={
              canWrite ? (
                <InvoiceDialog
                  trigger={
                    <Button className="rounded-none uppercase tracking-wider text-xs">
                      <PlusIcon className="me-2 h-4 w-4" /> {t("create")}
                    </Button>
                  }
                  clients={clients}
                />
              ) : undefined
            }
          />
        </Suspense>
      </CardContent>
    </Card>
  );
}
