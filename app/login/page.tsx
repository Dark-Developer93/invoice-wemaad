import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LocaleSwitcher } from "@/components/locale-switcher/LocaleSwitcher";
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
    <div className="relative min-h-screen bg-background">
      <div className="absolute inset-0 -z-10 opacity-40 bg-[linear-gradient(to_right,hsl(var(--border))_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border))_1px,transparent_1px)] bg-[size:4rem_4rem]" />
      <div className="flex justify-end p-4">
        <LocaleSwitcher />
      </div>
      <div className="flex min-h-[calc(100vh-4rem)] w-full items-center justify-center px-4 pb-16">
        <Card className="max-w-sm w-full rounded-none border-border shadow-none">
          <CardHeader>
            <Link href="/" className="mb-4 inline-flex border border-foreground px-2 py-1.5 w-fit">
              <span>
                <span className="font-display text-xs tracking-[0.16em] uppercase block">
                  WeMaAd
                </span>
                <span className="font-display text-[10px] tracking-[0.2em] uppercase block opacity-70">
                  Invoice
                </span>
              </span>
            </Link>
            <CardTitle className="font-display text-2xl tracking-tight">
              {t("loginTitle")}
            </CardTitle>
            <CardDescription>{t("loginDescription")}</CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default LoginPage;
