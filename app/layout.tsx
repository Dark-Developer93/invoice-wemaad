import type { ReactNode } from "react";

/**
 * Root layout is a pass-through so locale-specific `<html lang/dir>` can live
 * in `app/[locale]/layout.tsx` and public pages can be statically rendered.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
