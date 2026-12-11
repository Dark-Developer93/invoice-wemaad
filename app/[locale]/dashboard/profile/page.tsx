import { ProfileForm } from "@/components/profile-form/ProfileForm";
import { ReminderSettingsForm } from "@/components/reminder-settings/ReminderSettingsForm";
import prisma from "@/lib/db";
import { getPlanConfig } from "@/lib/planConfig";
import type { PlanType } from "@/lib/plans";
import { requireUser } from "@/lib/session";
import { redirectLocalized } from "@/lib/i18nRedirect";
import { DEFAULT_REMINDER_STEPS } from "@/lib/reminders";

export const metadata = {
  title: "Profile",
  description: "Manage your account profile, business details, and preferences.",
  robots: { index: false, follow: false },
};

async function getUserData(userId: string) {
  const data = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      firstName: true,
      lastName: true,
      address: true,
      email: true,
      companyName: true,
      companyEmail: true,
      companyAddress: true,
      companyTaxId: true,
      companyLogoUrl: true,
      brandAccentColor: true,
      stampsUrl: true,
      bankName: true,
      bankAccountName: true,
      bankAccountNumber: true,
      bankSwiftCode: true,
      bankIBAN: true,
      bankAddress: true,
      defaultInvoiceTemplate: true,
      plan: true,
      autoRemindersEnabled: true,
      autoReminderSteps: true,
    },
  });

  if (!data?.firstName || !data.lastName || !data.address) {
    return redirectLocalized("/onboarding");
  }

  return data;
}

export default async function Profile() {
  const session = await requireUser();
  const data = await getUserData(session.user?.id as string);
  const planConfig = await getPlanConfig(data.plan as PlanType);

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 py-6">
      <ProfileForm
        firstName={data.firstName as string}
        lastName={data.lastName as string}
        address={data.address as string}
        email={data.email as string}
        companyName={data.companyName || ""}
        companyEmail={data.companyEmail || ""}
        companyAddress={data.companyAddress || ""}
        companyTaxId={data.companyTaxId || ""}
        companyLogoUrl={data.companyLogoUrl || ""}
        brandAccentColor={data.brandAccentColor}
        customBranding={planConfig.customBranding}
        stampsUrl={data.stampsUrl || ""}
        bankName={data.bankName || ""}
        bankAccountName={data.bankAccountName || ""}
        bankAccountNumber={data.bankAccountNumber || ""}
        bankSwiftCode={data.bankSwiftCode || ""}
        bankIBAN={data.bankIBAN || ""}
        bankAddress={data.bankAddress || ""}
        defaultInvoiceTemplate={data.defaultInvoiceTemplate}
      />
      <ReminderSettingsForm
        autoRemindersEnabled={data.autoRemindersEnabled}
        autoReminderSteps={
          data.autoReminderSteps?.length
            ? data.autoReminderSteps
            : [...DEFAULT_REMINDER_STEPS]
        }
      />
    </div>
  );
}
