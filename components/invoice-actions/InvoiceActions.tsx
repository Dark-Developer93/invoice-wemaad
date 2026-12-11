"use client";

import {
  CheckCircle,
  DownloadCloudIcon,
  Eye,
  Mail,
  MoreHorizontal,
  Pencil,
  Trash,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Prisma } from "@prisma/client";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InvoiceDialog } from "../invoice-dialog/InvoiceDialog";
import Link from "next/link";
import { ViewInvoiceDialog } from "../invoice-dialog/ViewInvoiceDialog";
import { generateInvoicePDF } from "@/app/actions/generate-invoice";
import { sendReminderEmail } from "@/app/actions/invoices";
import { parseInvoiceItems } from "@/lib/invoiceItems";
import { openAfterMenuCloses } from "@/lib/openAfterMenuCloses";

interface iAppProps {
  invoice: Prisma.InvoiceGetPayload<{
    include: {
      client: {
        select: {
          name: true;
          email: true;
          addresses: {
            select: {
              id: true;
              type: true;
              street: true;
              city: true;
              state: true;
              country: true;
              zipCode: true;
              isDefault: true;
            };
          };
          contactPersons: {
            select: {
              id: true;
              firstName: true;
              lastName: true;
              email: true;
              phone: true;
              position: true;
              isPrimary: true;
            };
          };
        };
      };
    };
  }>;
}

export function InvoiceActions({ invoice }: iAppProps) {
  const t = useTranslations("Invoices");
  const [isLoading, setIsLoading] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const handleSendReminder = () => {
    toast.promise(sendReminderEmail(invoice.id), {
      loading: t("reminderSending"),
      success: t("reminderSent"),
      error: (err: Error) => err.message || t("reminderFailed"),
    });
  };

  const handleDownload = async () => {
    setIsLoading(true);
    toast.promise(
      generateInvoicePDF(invoice.id).then((arrayBuffer) => {
        const blob = new Blob([arrayBuffer], { type: "application/pdf" });
        const url = window.URL.createObjectURL(blob);

        // Create temporary link and trigger download
        const link = document.createElement("a");
        link.href = url;
        link.download = `invoice-${invoice.invoiceName}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        setIsLoading(false);
      }),
      {
        loading: t("preparingPdf"),
        success: t("downloaded"),
        error: t("downloadFailed"),
      }
    );
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="icon" variant="secondary">
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => openAfterMenuCloses(setViewOpen)}>
            <Eye className="size-4 me-2" /> {t("view")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => openAfterMenuCloses(setEditOpen)}>
            <Pencil className="size-4 me-2" /> {t("edit")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleDownload} disabled={isLoading}>
            <DownloadCloudIcon className="size-4 me-2" /> {t("download")}
          </DropdownMenuItem>
          <DropdownMenuItem asChild className="text-destructive focus:text-destructive focus:bg-destructive/10">
            <Link href={`/dashboard/invoices/${invoice.id}/delete`}>
              <Trash className="size-4 me-2" /> {t("delete")}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleSendReminder}>
            <Mail className="size-4 me-2" /> {t("sendReminder")}
          </DropdownMenuItem>
          {invoice.status !== "PAID" && (
            <DropdownMenuItem asChild>
              <Link href={`/dashboard/invoices/${invoice.id}/paid`}>
                <CheckCircle className="size-4 me-2" /> {t("markPaid")}
              </Link>
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <ViewInvoiceDialog
        open={viewOpen}
        onOpenChange={setViewOpen}
        invoice={{
          ...invoice,
          total: Number(invoice.total),
          items: parseInvoiceItems(invoice.items),
        }}
      />
      <InvoiceDialog open={editOpen} onOpenChange={setEditOpen} invoice={invoice} />
    </>
  );
}
