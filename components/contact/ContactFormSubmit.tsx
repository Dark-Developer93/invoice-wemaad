"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export function ContactFormSubmit() {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      disabled={pending}
      className="rounded-none uppercase tracking-wider text-xs"
    >
      {pending ? "Sending..." : "Send message"}
      {pending && <Loader2 className="w-4 h-4 ms-2 animate-spin" />}
    </Button>
  );
}
