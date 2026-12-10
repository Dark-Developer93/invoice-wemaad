import React from "react";

import { cn } from "@/lib/utils";

/** Sharp Cairo Press CTA — no rainbow gradients or glow. */
const ColoredButton = ({
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) => {
  return (
    <button
      className={cn(
        "inline-flex h-11 items-center justify-center rounded-none bg-primary px-8 text-sm font-medium uppercase tracking-wider text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

export default ColoredButton;
