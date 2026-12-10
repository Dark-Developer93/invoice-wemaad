import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    isAdmin: boolean;
    isActive: boolean;
  }

  interface Session {
    user: {
      id: string;
      isAdmin: boolean;
      isActive: boolean;
    } & DefaultSession["user"];
  }
}
