import type { DefaultSession } from "next-auth";

type AppRole = "student" | "employer" | "admin" | null;

declare module "next-auth" {
  interface Session {
    user: { id: string; role: AppRole; emailVerified: boolean } & DefaultSession["user"];
  }
  interface User {
    role?: AppRole;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    uid?: string;
    role?: AppRole;
    verified?: boolean;
    refreshedAt?: number;
    blocked?: boolean;
  }
}
