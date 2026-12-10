import { cache } from "react";
import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import Nodemailer from "next-auth/providers/nodemailer";
import { render } from "@react-email/render";
import WelcomeEmail from "./email/templates/welcomeEmail";
import { getEmailMessages, resolveEmailLocale } from "./email/getEmailMessages";

import prisma from "@/lib/db";
import { toMagicLinkLandingUrl } from "@/lib/magicLink";
import { checkRateLimit } from "@/lib/rateLimit";

const THIRTY_DAYS = 30 * 24 * 60 * 60;
const TWENTY_FOUR_HOURS = 24 * 60 * 60;

// Create a custom adapter that extends PrismaAdapter
const customPrismaAdapter = () => {
  const adapter = PrismaAdapter(prisma);
  return {
    ...adapter,
    deleteSession: async (sessionToken: string) => {
      // Check if session exists first
      const session = await prisma.session.findUnique({
        where: { sessionToken },
      });

      if (!session) {
        return null;
      }

      return prisma.session.delete({
        where: { sessionToken },
      });
    },
  };
};

const {
  handlers,
  signIn,
  signOut,
  auth: nextAuthAuth,
} = NextAuth({
  adapter: customPrismaAdapter(),
  session: {
    strategy: "database",
    maxAge: THIRTY_DAYS,
    updateAge: TWENTY_FOUR_HOURS,
  },
  providers: [
    Nodemailer({
      server: {
        host: process.env.EMAIL_SERVER_HOST,
        port: Number(process.env.EMAIL_SERVER_PORT),
        auth: {
          user: process.env.EMAIL_SERVER_USER,
          pass: process.env.EMAIL_SERVER_PASSWORD,
        },
      },
      from: process.env.EMAIL_FROM,
      async sendVerificationRequest({
        identifier: email,
        url,
        provider: { server, from },
      }) {
        if (!(await checkRateLimit(`magic-link:${email.toLowerCase()}`, 3, 5 * 60 * 1000))) {
          throw new Error("RATE_LIMITED");
        }

        const { createTransport } = await import("nodemailer");
        const transport = createTransport(server);

        // Returning users get their saved locale; new sign-ups fall back to "en".
        const existingUser = await prisma.user
          .findUnique({ where: { email }, select: { locale: true } })
          .catch(() => null);
        const locale = resolveEmailLocale(existingUser?.locale);
        const t = getEmailMessages(locale);

        // Land on /auth/verify first so email scanners' GET prefetch does not
        // consume the single-use Auth.js verification token.
        const landingUrl = toMagicLinkLandingUrl(url);

        const html = await render(WelcomeEmail({ url: landingUrl, locale }));
        const text = `${t.magicLinkSubject}\n${landingUrl}\n\n`;

        try {
          await transport.sendMail({
            to: email,
            from: {
              name: "InvoiceWeMaAd",
              address: from!,
            },
            subject: t.magicLinkSubject,
            text,
            html,
          });
        } catch (error) {
          console.error("SEND_VERIFICATION_EMAIL_ERROR", error);
          throw new Error("SEND_VERIFICATION_EMAIL_ERROR");
        }
      },
    }),
  ],
  pages: {
    verifyRequest: "/verify",
    error: "/auth/error",
  },
  callbacks: {
    session: async ({ session, user }) => {
      if (session?.user) {
        session.user.id = user.id;
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { isAdmin: true, isActive: true },
        });
        session.user.isAdmin = dbUser?.isAdmin ?? false;
        // Treat missing user (deleted but session not yet expired) as inactive
        session.user.isActive = dbUser?.isActive ?? false;
      }
      return session;
    },
  },
});

export { handlers, signIn, signOut };

// The database session strategy means every auth() call queries Postgres
// (session lookup + the user select in the session callback above). Several
// independent layouts/pages/actions each call auth()/requireUser() on a
// single request (dashboard layout, page, DashboardBlocks, NotificationBell,
// etc.) — wrapping in React's per-request cache() so they share one result
// instead of each re-querying the database.
export const auth = cache(nextAuthAuth);
