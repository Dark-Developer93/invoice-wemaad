"use client";

import { useEffect } from "react";

import { useRouter } from "@/i18n/navigation";
import { useClientSession } from "@/components/auth-session/useClientSession";

/**
 * Client-side redirect for already-signed-in visitors on the static login page.
 * Keeps `/[locale]/login` force-static (no auth()/cookies on the server render).
 */
export function LoginAuthRedirect() {
  const status = useClientSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") {
      router.replace("/dashboard");
    }
  }, [status, router]);

  return null;
}
