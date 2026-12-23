import bcrypt from "bcryptjs";
import NextAuth, { CredentialsSignin, type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import {
  checkLoginRateLimit,
  clearLoginFailures,
  clientIpFromRequest,
  loginRateKey,
  recordLoginFailure,
} from "@/lib/auth/rate-limit";
import { queryRows } from "@/lib/db";
import type { Role } from "@/lib/types";
import { loginSchema } from "@/lib/validators";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      username: string;
      full_name: string;
      role: Role;
    } & DefaultSession["user"];
  }
  interface User {
    username: string;
    full_name: string;
    role: Role;
  }
}

class LoginError extends CredentialsSignin {
  code: string;
  constructor(code: "invalid" | "inactive" | "rate_limited") {
    super();
    this.code = code;
  }
}

const DUMMY_HASH = "$2b$10$tuJ4U8WZpAbz0OD7oRIP5eoAKBqIRzeoMeBEyrIG5x4Ltc0T4RVgq";

interface AuthUserRow {
  id: string;
  full_name: string;
  username: string;
  password_hash: string;
  role: Role;
  is_active: boolean;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: process.env.AUTH_SECRET,
  session: { strategy: "jwt", maxAge: 12 * 60 * 60 },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse({
          username: credentials?.username,
          password: credentials?.password,
        });
        if (!parsed.success) throw new LoginError("invalid");
        const { username, password } = parsed.data;
        const rateKey = loginRateKey(clientIpFromRequest(request), username);
        const limit = await checkLoginRateLimit(rateKey);
        if (!limit.allowed) throw new LoginError("rate_limited");

        const rows = await queryRows<AuthUserRow>(
          `SELECT id, full_name, username, password_hash, role, is_active
           FROM users WHERE LOWER(username) = $1 LIMIT 1`,
          [username],
        );
        const user = rows[0];
        const valid = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
        if (!user || !valid) {
          await recordLoginFailure(rateKey);
          throw new LoginError("invalid");
        }
        if (!user.is_active) throw new LoginError("inactive");

        await clearLoginFailures(rateKey);
        return {
          id: user.id,
          name: user.full_name,
          email: `${user.username}@kdmp.local`,
          username: user.username,
          full_name: user.full_name,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.uid = user.id;
        token.username = user.username;
        token.full_name = user.full_name;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      const uid = token.uid as string | undefined;
      const username = token.username as string | undefined;
      const fullName = token.full_name as string | undefined;
      const role = token.role as Role | undefined;
      if (uid && username && fullName && role) {
        session.user = {
          ...session.user,
          id: uid,
          username,
          full_name: fullName,
          role,
        };
      }
      return session;
    },
  },
});
