"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Menu } from "lucide-react";

import { BrandMark } from "@/components/brand/BrandMark";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { DashboardLinks } from "@/components/dashboard-links/DashboardLinks";
import { usePathname } from "@/i18n/navigation";

export function NavSheet({
  isAdmin,
  className,
}: {
  isAdmin?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const tAdmin = useTranslations("Admin");

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <>
      <Button
        variant="outline"
        size="icon"
        className={className}
        onClick={() => setOpen(true)}
      >
        <Menu className="size-5" />
        <span className="sr-only">Toggle navigation</span>
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-[280px] p-0 rounded-none">
          <div className="flex flex-col h-full">
            <div className="h-14 flex items-center gap-3 border-b px-4 shrink-0">
              <BrandMark href={isAdmin ? "/admin" : "/"} size="sm" />
              <SheetTitle className="font-display text-sm tracking-tight leading-none">
                {isAdmin ? tAdmin("panel") : "WeMaAd"}
              </SheetTitle>
            </div>
            <nav className="grid items-start px-2 text-sm font-medium py-4">
              <DashboardLinks isAdmin={isAdmin} />
            </nav>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
