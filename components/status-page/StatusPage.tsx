import Link from "next/link";

import { BrandMark } from "@/components/brand/BrandMark";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

type StatusPageProps = {
  title: string;
  description: string;
  detail?: string;
  primaryHref: string;
  primaryLabel: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  tone?: "default" | "warning" | "destructive";
};

export function StatusPage({
  title,
  description,
  detail,
  primaryHref,
  primaryLabel,
  secondaryHref,
  secondaryLabel,
  tone = "default",
}: StatusPageProps) {
  const detailTone =
    tone === "destructive"
      ? "border-destructive/40 bg-destructive/5 text-destructive"
      : tone === "warning"
        ? "border-status-pending/40 bg-status-pending/10 text-foreground"
        : "border-border bg-muted/40 text-muted-foreground";

  return (
    <Card className="max-w-sm w-full rounded-none border-border shadow-none animate-fade-up">
      <CardHeader>
        <BrandMark className="mb-4" />
        <div className="press-rule-cyan mb-4" />
        <CardTitle className="font-display text-2xl tracking-tight">
          {title}
        </CardTitle>
        <CardDescription className="leading-relaxed">
          {description}
        </CardDescription>
      </CardHeader>
      {detail ? (
        <CardContent>
          <div className={cn("border p-4 text-sm leading-relaxed", detailTone)}>
            {detail}
          </div>
        </CardContent>
      ) : null}
      <CardFooter className="flex flex-col gap-2 sm:flex-col">
        <Link
          href={primaryHref}
          className={buttonVariants({
            className:
              "w-full rounded-none uppercase tracking-wider text-xs",
          })}
        >
          {primaryLabel}
        </Link>
        {secondaryHref && secondaryLabel ? (
          <Link
            href={secondaryHref}
            className={buttonVariants({
              variant: "outline",
              className:
                "w-full rounded-none uppercase tracking-wider text-xs",
            })}
          >
            {secondaryLabel}
          </Link>
        ) : null}
      </CardFooter>
    </Card>
  );
}
