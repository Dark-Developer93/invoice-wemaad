"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronsUpDown, Users } from "lucide-react";
import { toast } from "sonner";

import { switchTeamAction } from "@/app/actions/team";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toFormData } from "@/lib/toFormData";
import { cn } from "@/lib/utils";

type TeamOption = {
  teamId: string;
  name: string;
  role: string;
  isPersonal: boolean;
};

export function TeamSwitcher({
  teams,
  activeTeamId,
  className,
}: {
  teams: TeamOption[];
  activeTeamId: string;
  className?: string;
}) {
  const t = useTranslations("Team");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (teams.length <= 1) return null;

  const active = teams.find((team) => team.teamId === activeTeamId) ?? teams[0];

  function onSelect(teamId: string) {
    if (teamId === activeTeamId) return;
    startTransition(async () => {
      const result = await switchTeamAction(null, toFormData({ teamId }));
      if (result.status === "error") {
        toast.error(Object.values(result.error ?? {}).flat()[0] ?? "Failed to switch team");
        return;
      }
      router.refresh();
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          className={cn("rounded-none max-w-[220px] justify-between gap-2", className)}
        >
          <Users className="size-3.5 shrink-0" />
          <span className="truncate text-xs uppercase tracking-wider">{active.name}</span>
          <ChevronsUpDown className="size-3.5 shrink-0 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="rounded-none w-56">
        <DropdownMenuLabel>{t("switcherLabel")}</DropdownMenuLabel>
        {teams.map((team) => (
          <DropdownMenuItem
            key={team.teamId}
            onClick={() => onSelect(team.teamId)}
            className={cn(team.teamId === activeTeamId && "bg-muted")}
          >
            <div className="flex flex-col">
              <span>{team.name}</span>
              <span className="text-xs text-muted-foreground">{team.role}</span>
            </div>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
