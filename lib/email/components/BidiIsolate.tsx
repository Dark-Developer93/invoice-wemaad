import type { CSSProperties, ReactNode } from "react";

type BidiIsolateProps = {
  children: ReactNode;
  style?: CSSProperties;
};

/**
 * Isolates mixed-direction fragments (Latin names, #invoice, currency codes)
 * inside RTL email copy so Gmail/Outlook don't reorder them.
 */
export function BidiIsolate({ children, style }: BidiIsolateProps) {
  return (
    <span
      dir="auto"
      style={{
        unicodeBidi: "isolate",
        ...style,
      }}
    >
      {children}
    </span>
  );
}
