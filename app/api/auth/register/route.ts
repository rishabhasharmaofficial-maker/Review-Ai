
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";

import { connectDB } from "@/lib/db/mongoose";
import User from "@/lib/db/models/User";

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
  // Keep registration local until production
  // security and rate limiting are implemented.
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json(
      { error: "Registration is not available yet." },
      { status: 503 }
    );
  }

  try {
    // Read request data
    const body = await request.json().catch(() => null);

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

    // Connect to MongoDB
    await connectDB();

    // Wait for database indexes
    await User.init();

    // Check whether email already exists
    const existingUser = await User.exists({ email });

    if (existingUser) {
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
