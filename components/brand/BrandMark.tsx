import Link from "next/link";

import { cn } from "@/lib/utils";

type BrandMarkProps = {
  /** Pass `null` to render a non-linking mark (e.g. onboarding). */
  href?: string | null;
  className?: string;
  size?: "sm" | "md";
};

export function BrandMark({
  href = "/",
  className,
  size = "md",
}: BrandMarkProps) {
  const titleClass =
    size === "sm"
      ? "font-display text-[10px] tracking-[0.14em] uppercase leading-none block"
      : "font-display text-xs tracking-[0.16em] uppercase block";
  const subClass =
    size === "sm"
      ? "font-display text-[8px] tracking-[0.16em] uppercase leading-none block mt-0.5 opacity-70"
      : "font-display text-[10px] tracking-[0.2em] uppercase block opacity-70";

  const mark = (
    <span
      className={cn(
        "inline-flex border border-foreground",
        size === "sm" ? "px-1.5 py-1" : "px-2 py-1.5",
        className
      )}
    >
      <span>
        <span className={titleClass}>WeMaAd</span>
        <span className={subClass}>Invoice</span>
      </span>
    </span>
  );

  if (href === null) return mark;
  return (
    <Link href={href} className="inline-flex w-fit">
      {mark}
    </Link>
  );
}
