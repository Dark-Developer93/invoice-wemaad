"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import type { TeamRole } from "@prisma/client";

import {
  inviteTeamMemberAction,
  removeTeamMemberAction,
  resendTeamInviteAction,
  revokeTeamInviteAction,
  updateTeamMemberRoleAction,
  updateTeamSettingsAction,
} from "@/app/actions/team";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toFormData } from "@/lib/toFormData";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type Member = {
  id: string;
  role: TeamRole;
  user: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
  };
};

type Invite = {
  id: string;
  email: string;
  role: TeamRole;
  expiresAt: Date | string;
};

type Seats = {
  used: number;
  limit: number | null;
  allowsInvites: boolean;
};

function roleLabel(t: ReturnType<typeof useTranslations<"Team">>, role: TeamRole) {
  switch (role) {
    case "OWNER":
      return t("roleOwner");
    case "ADMIN":
      return t("roleAdmin");
    case "MEMBER":
      return t("roleMember");
    case "VIEWER":
      return t("roleViewer");
    default: {
      const _exhaustive: never = role;
      return _exhaustive;
    }
  }
}

export function TeamSettingsPanel({
  teamName,
  members,
  invites,
  seats,
  currentUserId,
  canManageSettings,
  canManageMembers,
}: {
  teamName: string;
  members: Member[];
  invites: Invite[];
  seats: Seats;
  currentUserId: string;
  canManageSettings: boolean;
  canManageMembers: boolean;
}) {
  const t = useTranslations("Team");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState(teamName);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"ADMIN" | "MEMBER" | "VIEWER">("MEMBER");

  const seatReached = seats.allowsInvites
    ? seats.limit !== null && seats.used >= seats.limit
    : true;

  function refresh() {
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="rounded-none shadow-none">
        <CardHeader>
          <CardTitle className="font-display text-xl">{t("settingsTitle")}</CardTitle>
          <CardDescription>
            {seats.limit === null
              ? t("seatsUnlimited", { used: seats.used })
              : t("seatsUsed", { used: seats.used, limit: seats.limit })}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="h-2 w-full bg-muted">
            <div
              className={cn(
                "h-2 bg-primary transition-all",
                seatReached && "bg-destructive",
              )}
              style={{
                width:
                  seats.limit === null
                    ? "12%"
                    : `${Math.min(100, (seats.used / Math.max(seats.limit, 1)) * 100)}%`,
              }}
            />
          </div>
          {!seats.allowsInvites ? (
            <p className="text-sm text-muted-foreground">
              {t("upgradeForTeams")}{" "}
              <Link href="/dashboard/billing" className="underline text-primary">
                Upgrade
              </Link>
            </p>
          ) : seatReached ? (
            <p className="text-sm text-muted-foreground">
              {t("seatLimitReached")}{" "}
              <Link href="/dashboard/billing" className="underline text-primary">
                Upgrade
              </Link>
            </p>
          ) : null}

          {canManageSettings ? (
            <form
              className="flex flex-col sm:flex-row gap-3 sm:items-end"
              onSubmit={(e) => {
                e.preventDefault();
                startTransition(async () => {
                  const result = await updateTeamSettingsAction(null, toFormData({ name }));
                  if (result.status === "error") {
                    toast.error(Object.values(result.error ?? {}).flat()[0] ?? "Error");
                    return;
                  }
                  toast.success("Saved");
                  refresh();
                });
              }}
            >
              <div className="flex-1 space-y-2">
                <Label htmlFor="team-name">{t("nameLabel")}</Label>
                <Input
                  id="team-name"
                  className="rounded-none"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={pending}
                />
              </div>
              <Button type="submit" className="rounded-none" disabled={pending}>
                {t("saveName")}
              </Button>
            </form>
          ) : (
            <p className="text-sm">
              <span className="text-muted-foreground">{t("nameLabel")}: </span>
              {teamName}
            </p>
          )}
        </CardContent>
      </Card>

      {canManageMembers ? (
        <Card className="rounded-none shadow-none">
          <CardHeader>
            <CardTitle className="font-display text-xl">{t("inviteTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="grid gap-3 sm:grid-cols-[1fr_160px_auto]"
              onSubmit={(e) => {
                e.preventDefault();
                startTransition(async () => {
                  const result = await inviteTeamMemberAction(
                    null,
                    toFormData({ email, role }),
                  );
                  if (result.status === "error") {
                    toast.error(Object.values(result.error ?? {}).flat()[0] ?? "Error");
                    return;
                  }
                  toast.success("Invite sent");
                  setEmail("");
                  refresh();
                });
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="invite-email">{t("inviteEmail")}</Label>
                <Input
                  id="invite-email"
                  type="email"
                  className="rounded-none"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={pending || seatReached}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>{t("inviteRole")}</Label>
                <Select
                  value={role}
                  onValueChange={(v) => setRole(v as typeof role)}
                  disabled={pending || seatReached}
                >
                  <SelectTrigger className="rounded-none">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-none">
                    <SelectItem value="ADMIN">{t("roleAdmin")}</SelectItem>
                    <SelectItem value="MEMBER">{t("roleMember")}</SelectItem>
                    <SelectItem value="VIEWER">{t("roleViewer")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="submit"
                className="rounded-none sm:self-end"
                disabled={pending || seatReached}
              >
                {t("sendInvite")}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card className="rounded-none shadow-none">
        <CardHeader>
          <CardTitle className="font-display text-xl">{t("membersTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="divide-y">
          {members.map((member) => {
            const display =
              [member.user.firstName, member.user.lastName].filter(Boolean).join(" ") ||
              member.user.email;
            const isSelf = member.user.id === currentUserId;
            const canEdit =
              canManageMembers && member.role !== "OWNER" && !isSelf;

            return (
              <div
                key={member.id}
                className="flex flex-col sm:flex-row sm:items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">
                    {display}
                    {isSelf ? (
                      <span className="text-muted-foreground ms-2 text-xs">({t("you")})</span>
                    ) : null}
                  </p>
                  <p className="text-sm text-muted-foreground truncate">{member.user.email}</p>
                </div>
                <Badge variant="secondary" className="rounded-none w-fit">
                  {roleLabel(t, member.role)}
                </Badge>
                {canEdit ? (
                  <div className="flex items-center gap-2">
                    <Select
                      value={member.role}
                      onValueChange={(value) => {
                        startTransition(async () => {
                          const result = await updateTeamMemberRoleAction(
                            null,
                            toFormData({ memberId: member.id, role: value }),
                          );
                          if (result.status === "error") {
                            toast.error(
                              Object.values(result.error ?? {}).flat()[0] ?? "Error",
                            );
                            return;
                          }
                          toast.success("Role updated");
                          refresh();
                        });
                      }}
                    >
                      <SelectTrigger className="rounded-none w-[130px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-none">
                        <SelectItem value="ADMIN">{t("roleAdmin")}</SelectItem>
                        <SelectItem value="MEMBER">{t("roleMember")}</SelectItem>
                        <SelectItem value="VIEWER">{t("roleViewer")}</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-none"
                      disabled={pending}
                      onClick={() => {
                        startTransition(async () => {
                          const result = await removeTeamMemberAction(
                            null,
                            toFormData({ memberId: member.id }),
                          );
                          if (result.status === "error") {
                            toast.error(
                              Object.values(result.error ?? {}).flat()[0] ?? "Error",
                            );
                            return;
                          }
                          toast.success("Removed");
                          refresh();
                        });
                      }}
                    >
                      {t("remove")}
                    </Button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card className="rounded-none shadow-none">
        <CardHeader>
          <CardTitle className="font-display text-xl">{t("pendingTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          {invites.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noPending")}</p>
          ) : (
            <div className="divide-y">
              {invites.map((invite) => (
                <div
                  key={invite.id}
                  className="flex flex-col sm:flex-row sm:items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{invite.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {roleLabel(t, invite.role)}
                    </p>
                  </div>
                  {canManageMembers ? (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-none"
                        disabled={pending}
                        onClick={() => {
                          startTransition(async () => {
                            const result = await resendTeamInviteAction(invite.id);
                            if ("error" in result && result.error) {
                              toast.error(result.error);
                              return;
                            }
                            toast.success("Invite resent");
                            refresh();
                          });
                        }}
                      >
                        {t("resend")}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-none"
                        disabled={pending}
                        onClick={() => {
                          startTransition(async () => {
                            const result = await revokeTeamInviteAction(
                              null,
                              toFormData({ inviteId: invite.id }),
                            );
                            if (result.status === "error") {
                              toast.error(
                                Object.values(result.error ?? {}).flat()[0] ?? "Error",
                              );
                              return;
                            }
                            toast.success("Invite revoked");
                            refresh();
                          });
                        }}
                      >
                        {t("revoke")}
                      </Button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
