
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";

import { connectDB } from "@/lib/db/mongoose";
import User from "@/lib/db/models/User";
import { accountsEnabled, requiresVerification, sendAccountLink } from "@/lib/auth/account";
import { readJson } from "@/lib/security/request";
import { clientKey, consumeLimits } from "@/lib/security/rate-limit";

// Registration input validation
const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters.")
    .max(80, "Name is too long."),

  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .email("Please enter a valid email address."),

  password: z
    .string()
    .min(15, "Password must contain at least 15 characters.")
    .refine(
      (password) => !bcrypt.truncates(password),
      "Password must not exceed 72 UTF-8 bytes."
    ),
}).strict();

// Registration API
export async function POST(request: Request) {
  if (!accountsEnabled()) {
    return NextResponse.json(
      { error: "Registration is not available yet." },
      { status: 503 }
    );
  }

  try {
    // Read request data
    const body = await readJson(request, 4096);

    // Validate user information
    const validation = registerSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error:
            validation.error.issues[0]?.message ||
            "Invalid registration information.",
        },
        { status: 400 }
      );
    }

    const { name, email, password } = validation.data;
    if (!await consumeLimits([
      { scope: "register-client", key: clientKey(request), max: 10, windowMs: 3600000 },
      { scope: "register-email", key: email, max: 3, windowMs: 3600000 },
      { scope: "register-global", key: "all", max: 100, windowMs: 3600000 },
    ])) return NextResponse.json({ error: "Too many registration attempts." }, { status: 429 });

    // Connect to MongoDB
    await connectDB();

    // Wait for database indexes
    await User.init();

    // Check whether email already exists
    const existingUser = await User.exists({ email });

    if (existingUser) {
      if (requiresVerification()) return NextResponse.json({ success: true, verificationRequired: true }, { status: 202 });
      return NextResponse.json(
        {
          success: false,
          error: "An account with this email already exists.",
        },
        { status: 409 }
      );
    }

    // Securely hash the password
    const passwordHash = await bcrypt.hash(
      password,
      12
    );

    // Create real user account
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: "business",
      emailVerified: null,
      isActive: true,
    });

    if (requiresVerification()) {
      try { await sendAccountLink(user._id, email, "verify"); }
      catch { console.error("Verification email could not be sent"); }
      return NextResponse.json({ success: true, verificationRequired: true }, { status: 202 });
    }

    // Return safe user information
    return NextResponse.json(
      {
        success: true,
        message: "Account created successfully!",
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      { status: 201 }
    );

  } catch (error) {
    // Handle duplicate database entries
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      if (requiresVerification()) return NextResponse.json({ success: true, verificationRequired: true }, { status: 202 });
      return NextResponse.json(
        {
          success: false,
          error: "An account with this email already exists.",
        },
        { status: 409 }
      );
    }

    // Log safe error information
    console.error(
      "Registration failed:",
      error instanceof Error
        ? error.name
        : "UnknownError"
    );

    return NextResponse.json(
      {
        success: false,
        error: "Unable to create account. Please try again.",
      },
      { status: 500 }
    );
  }
}
