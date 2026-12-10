import { buttonVariants } from "@/components/ui/button";
import { FileText, PlusCircle } from "lucide-react";
import Link from "next/link";
import { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  description: string;
  buttontext?: string;
  href?: string;
  button?: ReactNode;
}

export function EmptyState({
  buttontext,
  description,
  href,
  title,
  button,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col flex-1 h-full items-center justify-center border border-dashed border-border p-10 text-center animate-in fade-in-50">
      <div className="flex items-center justify-center size-16 border border-border bg-muted/40">
        <FileText className="size-7 text-foreground/70" strokeWidth={1.25} />
      </div>
      <h2 className="mt-6 font-display text-2xl tracking-tight">{title}</h2>
      <p className="mb-8 mt-2 text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
        {description}
      </p>
      {button ??
        (href && buttontext ? (
          <Link href={href} className={buttonVariants({ className: "rounded-none uppercase tracking-wider text-xs" })}>
            <PlusCircle className="size-4 me-2" /> {buttontext}
          </Link>
        ) : null)}
    </div>
  );
}
