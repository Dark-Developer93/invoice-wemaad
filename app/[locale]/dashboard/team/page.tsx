import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { getTeamSettingsData } from "@/app/actions/team";
import { TeamSettingsPanel } from "@/components/team-settings/TeamSettingsPanel";
import { workspaceCan } from "@/lib/team/workspace";

export const metadata: Metadata = {
  title: "Team | WeMaAd Invoice",
  description: "Manage team members, roles, and invites.",
  robots: { index: false, follow: false },
};

export default async function TeamSettingsPage() {
  const [data, t] = await Promise.all([
    getTeamSettingsData(),
    getTranslations("Team"),
  ]);

  const { workspace, members, invites, seats } = data;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground mt-1">{t("description")}</p>
      </div>
      <TeamSettingsPanel
        teamName={workspace.teamName}
        members={members}
        invites={invites}
        seats={seats}
        currentUserId={workspace.userId}
        canManageSettings={workspaceCan(workspace, "team:manage_settings")}
        canManageMembers={workspaceCan(workspace, "team:manage_members")}
      />
    </div>
  );
}
