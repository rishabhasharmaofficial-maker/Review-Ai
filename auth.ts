
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";

import { connectDB } from "@/lib/db/mongoose";
import User from "@/lib/db/models/User";
import { allowRequest } from "@/lib/request-limit";
import { adminMfaRequired, adminMfaConfig, matchingStep } from "@/lib/admin-mfa";

// Only reveal the extra verification step after validating the password.
class VerificationRequired extends CredentialsSignin {
  code = "verification_required";
}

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
  otp: z.string().regex(/^(?:\d{6})?$/).optional().default(""),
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
    if (user) {
      token.sessionVersion = (user as { sessionVersion?: number }).sessionVersion ?? 0;
      token.adminMfa = (user as { adminMfa?: string }).adminMfa;
    }
    if (!token.sub || !/^[a-f0-9]{24}$/i.test(token.sub)) return null;
    await connectDB();
    const current = await User.findById(token.sub).select("sessionVersion isActive role email").lean();
    if (!current?.isActive || (current.sessionVersion ?? 0) !== (token.sessionVersion ?? 0)) return null;
    if (current.role === "admin" && adminMfaRequired()) {
      const config = adminMfaConfig(current.email);
      if (!config || token.adminMfa !== config.marker) return null;
    }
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
        otp: { label: "Authenticator code", type: "text" },
      },

      async authorize(credentials) {

        if (process.env.NODE_ENV !== "development" && process.env.REVIEWAI_ENABLE_PRODUCTION_ACCESS !== "true") {
          return null;
        }

        // Validate login information
        const validation =
          loginSchema.safeParse(credentials);

        if (!validation.success) {
          return null;
        }

        const { email, password, otp } = validation.data;

        // Connect to MongoDB
        await connectDB();

        if (process.env.NODE_ENV !== "development" || adminMfaRequired()) {
          if (!await allowRequest("login:global", 300, 15 * 60_000) ||
              !await allowRequest(`login:${email}`, 10, 15 * 60_000)) return null;
        }

        // Find registered user
        const user = await User.findOne({
          email,
        }).select("+passwordHash");

        if (!user || !user.isActive) {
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

        let adminMfa: string | undefined;
        if (user.role === "admin" && adminMfaRequired()) {
          const config = adminMfaConfig(user.email);
          if (!config) return null;
          const step = matchingStep(config.key, otp);
          if (step === null) throw new VerificationRequired();
          // A successfully used time step cannot be used again, even by a concurrent request.
          const consumed = await User.updateOne({
            _id: user._id, role: "admin", isActive: true,
            $or: [{ adminTotpLastStep: { $exists: false } }, { adminTotpLastStep: { $lt: step } }],
          }, { $set: { adminTotpLastStep: step } });
          if (consumed.modifiedCount !== 1) throw new VerificationRequired();
          adminMfa = config.marker;
        }

        // Return safe authenticated user information
        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          image: user.image || null,
          sessionVersion: user.sessionVersion ?? 0,
          adminMfa,
        };
      },
    }),
  ],

});
