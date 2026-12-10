import { ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

interface UpgradePromptProps {
  title: string;
  description?: string;
  message: ReactNode;
}

export function UpgradePrompt({ title, description, message }: UpgradePromptProps) {
  const t = useTranslations("Common");
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
        <p className="text-muted-foreground max-w-sm">{message}</p>
        <Button asChild>
          <Link href="/dashboard/billing">{t("upgradePlan")}</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
