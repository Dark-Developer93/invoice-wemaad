import type { Metadata } from "next";
import { AlertCircle } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Authentication Error",
  description: "An error occurred during authentication. Please try again.",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function readErrorCode(
  searchParams: Record<string, string | string[] | undefined>
): string | undefined {
  const raw = searchParams.error;
  if (typeof raw === "string" && raw.length > 0) return raw;
  if (Array.isArray(raw) && typeof raw[0] === "string") return raw[0];
  return undefined;
}

export default async function AuthError({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const [t, params] = await Promise.all([
    getTranslations("Auth"),
    searchParams,
  ]);
  const errorCode = readErrorCode(params);
  const isVerification = errorCode === "Verification";

  return (
    <div className="min-h-screen w-full flex items-center justify-center px-4">
      <div className="absolute inset-0 -z-10 h-full w-full bg-white bg-[linear-gradient(to_right,#f0f0f0_1px,transparent_1px),linear-gradient(to_bottom,#f0f0f0_1px,transparent_1px)] bg-[size:6rem_4rem]">
        <div className="absolute bottom-0 left-0 right-0 top-0 bg-[radial-gradient(circle_500px_at_50%_200px,#FFF0F0,transparent)]"></div>
      </div>
      <Card className="w-full max-w-[380px] px-5 rounded-none shadow-none">
        <CardHeader className="text-center">
          <div className="mb-4 mx-auto flex size-20 items-center justify-center rounded-full bg-red-100">
            <AlertCircle className="size-12 text-red-500" />
          </div>

          <CardTitle className="text-2xl font-bold">
            {isVerification ? t("verificationErrorTitle") : t("errorTitle")}
          </CardTitle>
          <CardDescription>
            {isVerification ? t("verificationErrorBody") : t("errorBody")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mt-4 rounded-md bg-red-50 border border-red-300 p-4">
            <div className="flex items-center">
              <AlertCircle className="size-5 text-red-400 shrink-0" />
              <p className="text-sm font-medium text-red-700 ms-3">
                {t("requestNewLinkHint")}
              </p>
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <Link
            href="/login"
            className={cn(buttonVariants(), "w-full rounded-none")}
          >
            {t("requestNewLink")}
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
