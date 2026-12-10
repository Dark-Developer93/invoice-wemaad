"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { updateReminderSettings } from "@/app/actions/reminders";
import SubmitButton from "@/components/submit-button/SubmitButton";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toFormData } from "@/lib/toFormData";
import { DEFAULT_REMINDER_STEPS } from "@/lib/reminders";

const STEP_OPTIONS = [
  { value: -3, key: "stepBefore3" as const },
  { value: 0, key: "stepOnDue" as const },
  { value: 3, key: "stepAfter3" as const },
  { value: 7, key: "stepAfter7" as const },
];

type ReminderSettingsFormProps = {
  autoRemindersEnabled: boolean;
  autoReminderSteps: number[];
};

export function ReminderSettingsForm({
  autoRemindersEnabled,
  autoReminderSteps,
}: ReminderSettingsFormProps) {
  const t = useTranslations("Reminders");
  const router = useRouter();
  const [enabled, setEnabled] = useState(autoRemindersEnabled);
  const [steps, setSteps] = useState<number[]>(
    autoReminderSteps.length > 0
      ? autoReminderSteps
      : [...DEFAULT_REMINDER_STEPS]
  );
  const [loading, setLoading] = useState(false);

  const toggleStep = (value: number, checked: boolean) => {
    setSteps((prev) => {
      const next = checked
        ? [...new Set([...prev, value])].sort((a, b) => a - b)
        : prev.filter((s) => s !== value);
      return next.length > 0 ? next : [...DEFAULT_REMINDER_STEPS];
    });
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await updateReminderSettings(
        null,
        toFormData({
          autoRemindersEnabled: enabled,
          autoReminderSteps: JSON.stringify(steps),
        })
      );
      if (result.status === "error") {
        toast.error(
          Object.values(result.error ?? {}).flat()[0] ?? t("saveFailed")
        );
        return;
      }
      toast.success(t("saved"));
      router.refresh();
    } catch {
      toast.error(t("saveFailed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <Label htmlFor="auto-reminders">{t("enabled")}</Label>
              <p className="text-sm text-muted-foreground">{t("enabledHint")}</p>
            </div>
            <Switch
              id="auto-reminders"
              checked={enabled}
              onCheckedChange={setEnabled}
            />
          </div>

          <fieldset disabled={!enabled} className="space-y-3 disabled:opacity-50">
            <legend className="text-sm font-medium">{t("stepsLabel")}</legend>
            {STEP_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className="flex items-center gap-3 text-sm"
              >
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={steps.includes(opt.value)}
                  onChange={(e) => toggleStep(opt.value, e.target.checked)}
                />
                {t(opt.key)}
              </label>
            ))}
          </fieldset>

          <SubmitButton text={t("save")} isLoading={loading} />
        </form>
      </CardContent>
    </Card>
  );
}
