"use client";

import { useEffect, useState } from "react";

export type ClientSessionStatus =
  | "loading"
  | "authenticated"
  | "unauthenticated";

/**
 * Lightweight session probe for marketing CTAs — avoids calling auth() on
 * the landing server render. Hits Auth.js's session endpoint once.
 */
export function useClientSession(): ClientSessionStatus {
  const [status, setStatus] = useState<ClientSessionStatus>("loading");

  useEffect(() => {
    let cancelled = false;

    fetch("/api/auth/session")
      .then((res) => res.json())
      .then((session: { user?: unknown } | null) => {
        if (!cancelled) {
          setStatus(session?.user ? "authenticated" : "unauthenticated");
        }
      })
      .catch(() => {
        if (!cancelled) setStatus("unauthenticated");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return status;
}
