import NextAuth, { CredentialsSignin } from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { authConfig } from "./auth.config";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
import { emailField } from "@/lib/validation";
import { signupSource } from "@/lib/signup-source";
import { sendWelcomeEmail } from "@/lib/email/send";

class UnverifiedEmail extends CredentialsSignin {
  code = "unverified";
}
class BlockedAccount extends CredentialsSignin {
  code = "blocked";
}
class GoogleOnly extends CredentialsSignin {
  code = "google_only";
}

const REFRESH_MS = 5 * 60 * 1000;

export const { handlers, auth, signIn, signOut, unstable_update } = NextAuth({
  ...authConfig,
  providers: [
    Google({
      allowDangerousEmailAccountLinking: false,
      authorization: { params: { prompt: "select_account" } },
    }),
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const email = emailField.safeParse(raw?.email);
        const password = typeof raw?.password === "string" ? raw.password : "";
        if (!email.success || !password) return null;
        await connectDB();
        const user = await User.findOne({ email: email.data }).select("+password");
        if (!user) {
          // Constant-ish time to avoid user enumeration by timing.
          await bcrypt.compare(password, "$2a$12$CwTycUXWue0Thq9StjUM0uJ8.0a7rJ8Ff4W0E2xq0r4z5YJm1Q6yG");
          return null;
        }
        if (!user.password) throw new GoogleOnly();
        const ok = await bcrypt.compare(password, user.password);
        if (!ok) return null;
        if (user.status === "blocked") throw new BlockedAccount();
        if (!user.emailVerified) throw new UnverifiedEmail();
        user.lastLoginAt = new Date();
        await user.save();
        return { id: String(user._id), name: user.name, email: user.email, image: user.image, role: user.role };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account, profile }) {
      if (account?.provider !== "google") return true;
      if (!profile?.email || profile.email_verified === false) return "/login?error=google_unverified";
      await connectDB();
      const email = profile.email.toLowerCase();
      let dbUser = await User.findOne({ email });
      if (dbUser?.status === "blocked") return "/login?error=blocked";
      if (!dbUser) {
        dbUser = await User.create({
          name: profile.name || email.split("@")[0],
          email,
          image: (profile.picture as string) || "",
          emailVerified: new Date(),
          providers: ["google"],
          role: null,
          ...(await signupSource()),
          lastLoginAt: new Date(),
        });
        sendWelcomeEmail(dbUser.email, dbUser.name).catch(() => {});
      } else {
        // Google has verified ownership of this email, so linking is safe.
        if (!dbUser.providers.includes("google")) dbUser.providers.push("google");
        if (!dbUser.emailVerified) dbUser.emailVerified = new Date();
        if (!dbUser.image && profile.picture) dbUser.image = profile.picture as string;
        dbUser.lastLoginAt = new Date();
        await dbUser.save();
      }
      user.id = String(dbUser._id);
      user.role = dbUser.role as never;
      return true;
    },
    async jwt({ token, user, trigger }) {
      if (user?.id) {
        token.uid = user.id;
        token.refreshedAt = 0; // force a DB read below
      }
      const stale = !token.refreshedAt || Date.now() - token.refreshedAt > REFRESH_MS;
      if (token.uid && (stale || trigger === "update")) {
        await connectDB();
        const dbUser = await User.findById(token.uid).select("role status emailVerified name image").lean();
        if (!dbUser || dbUser.status === "blocked") return null; // ends the session
        token.role = (dbUser.role as typeof token.role) ?? null;
        token.verified = Boolean(dbUser.emailVerified);
        token.name = dbUser.name;
        token.picture = dbUser.image || token.picture;
        token.refreshedAt = Date.now();
      }
      return token;
    },
  },
});
