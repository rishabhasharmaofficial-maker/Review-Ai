
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { accountsEnabled, requiresVerification } from "@/lib/auth/account";
import { clientKey, consumeLimits } from "@/lib/security/rate-limit";
import { z } from "zod";

import { connectDB } from "@/lib/db/mongoose";
import User from "@/lib/db/models/User";

// Login input validation
const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .email(),

  password: z
    .string()
    .min(15)
    .refine((password) => !bcrypt.truncates(password)),
});

// NextAuth configuration
export const {
  handlers,
  auth,
  signIn,
  signOut,
} = NextAuth({

  secret: process.env.AUTH_SECRET,

  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60,
  },
pages: {
  signIn: "/login",
},

callbacks: {
  async jwt({ token, user }) {
    const id = user?.id || token.sub;
    if (!accountsEnabled() || !id || !mongoose.isObjectIdOrHexString(id)) return null;
    await connectDB();
    const current = await User.findById(id).select("isActive emailVerified sessionVersion").lean();
    if (!current?.isActive || (requiresVerification() && !current.emailVerified)) return null;
    const version = current.sessionVersion ?? 0;
    if (user) token.sessionVersion = version;
    else if ((token.sessionVersion ?? 0) !== version) return null;
    return token;
  },
  async session({ session, token }) {
    if (session.user && token.sub) {
      session.user.id = token.sub;
    }

    return session;
  },
},
  providers: [
    Credentials({

      name: "Credentials",

      credentials: {
        email: {
          label: "Email Address",
          type: "email",
        },

        password: {
          label: "Password",
          type: "password",
        },
      },

      async authorize(credentials, request) {

        if (!accountsEnabled()) {
          return null;
        }

        // Validate login information
        const validation =
          loginSchema.safeParse(credentials);

        if (!validation.success) {
          return null;
        }

        const { email, password } = validation.data;
        if (!await consumeLimits([
          { scope: "login-client", key: clientKey(request), max: 30, windowMs: 900000 },
          { scope: "login-email", key: email, max: 10, windowMs: 900000 },
          { scope: "login-global", key: "all", max: 300, windowMs: 900000 },
        ])) return null;

        // Connect to MongoDB
        await connectDB();

        // Find registered user
        const user = await User.findOne({
          email,
        }).select("+passwordHash");

        if (!user || !user.isActive || (requiresVerification() && !user.emailVerified)) {
          return null;
        }

        // Verify password
        const passwordMatches = await bcrypt.compare(
          password,
          user.passwordHash
        );

        if (!passwordMatches) {
          return null;
        }

        // Return safe authenticated user information
        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          image: user.image || null,
        };
      },
    }),
  ],

});
