import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe config shared with middleware. No database access here —
 * the Node-only callbacks live in src/auth.ts.
 */
export const authConfig = {
  pages: { signIn: "/login", error: "/login", newUser: "/onboarding" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  providers: [],
  callbacks: {
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.uid ?? "";
        session.user.role = token.role ?? null;
        session.user.emailVerified = Boolean(token.verified) as never;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
