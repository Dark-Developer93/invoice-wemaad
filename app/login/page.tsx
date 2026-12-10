import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { AuthShell } from "@/components/auth-shell/AuthShell";
import { BrandMark } from "@/components/brand/BrandMark";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { auth } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Login",
  description:
    "Sign in to your WeMaAd Invoice account to manage invoices, clients, and billing.",
  robots: { index: false, follow: false },
};

const LoginPage = async () => {
  const session = await auth();
  const t = await getTranslations("Auth");

  if (session?.user) {
    redirect("/dashboard");
  }
  return (
    <AuthShell>
      <Card className="max-w-sm w-full rounded-none border-border shadow-none animate-fade-up">
        <CardHeader>
          <BrandMark className="mb-4" />
          <CardTitle className="font-display text-2xl tracking-tight">
            {t("loginTitle")}
          </CardTitle>
          <CardDescription>{t("loginDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm />
        </CardContent>
      </Card>
    </AuthShell>
  );
};

export default LoginPage;
