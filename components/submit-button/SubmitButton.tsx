"use client";

import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

interface iAppProps {
  text: string;
  variant?:
    | "default"
    | "destructive"
    | "outline"
    | "secondary"
    | "ghost"
    | "link"
    | null
    | undefined;
  isLoading?: boolean;
  form?: string;
}

const SubmitButton = ({
  text,
  variant,
  isLoading = false,
  form,
}: iAppProps) => {
  const t = useTranslations("Common");
  return (
    <>
      {isLoading ? (
        <Button
          disabled
          className="w-full rounded-none uppercase tracking-wider text-xs"
          variant={variant}
        >
          <Loader2 className="size-4 me-2 animate-spin" /> {t("pleaseWait")}
        </Button>
      ) : (
        <Button
          type="submit"
          className="w-full rounded-none uppercase tracking-wider text-xs"
          variant={variant}
          form={form}
        >
          {text}
        </Button>
      )}
    </>
  );
};

export default SubmitButton;
