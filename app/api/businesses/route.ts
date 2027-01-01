
import { NextResponse, after } from "next/server";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { z } from "zod";

import { auth } from "@/auth";
import { connectDB } from "@/lib/db/mongoose";
import User from "@/lib/db/models/User";
import { allowRequest } from "@/lib/request-limit";
import { readJson } from "@/lib/read-json";
import { socialLink } from "@/lib/social-link";
import Business, {
  BUSINESS_CATEGORIES,
} from "@/lib/db/models/Business";

// Validate website URL
function isValidWebsite(value: string) {
  if (!value) return true;

  try {
    const url = new URL(value);

    return (
      ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

// Validate Google review link format
function isValidGoogleReviewUrl(value: string) {
  if (!value) return true;

  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port
    ) {
      return false;
    }

    if (
      url.hostname === "g.page" &&
      url.pathname.endsWith("/review")
    ) {
      return true;
    }

    if (
      url.hostname === "search.google.com" &&
      url.pathname === "/local/writereview" &&
      url.searchParams.get("placeid")
    ) {
      return true;
    }

    return false;

  } catch {
    return false;
  }
}

// Business input validation
const businessSchema = z.object({
  name: z.string().trim().min(2).max(100),

  category: z.enum(BUSINESS_CATEGORIES),

  description: z.string()
    .trim()
    .max(500)
    .optional()
    .default(""),

  address: z.string()
    .trim()
    .max(300)
    .optional()
    .default(""),

  city: z.string()
    .trim()
    .max(100)
    .optional()
    .default(""),

  state: z.string()
    .trim()
    .max(100)
    .optional()
    .default(""),

  country: z.string()
    .trim()
    .min(2)
    .max(100)
    .optional()
    .default("India"),

  phone: z.string()
    .trim()
    .max(30)
    .optional()
    .default(""),

  website: z.string()
    .trim()
    .max(2048)
    .refine(isValidWebsite, {
      message: "Enter a valid website URL.",
    })
    .optional()
    .default(""),

  googleReviewUrl: z.string()
    .trim()
    .max(2048)
    .refine(isValidGoogleReviewUrl, {
      message: "Enter a valid Google review link.",
    })
    .optional()
    .default(""),

  instagramUrl: z.string().trim().max(2048).optional().default("")
    .refine(value => !value || Boolean(socialLink(value, "instagram")), { message: "Enter a valid Instagram profile URL." })
    .transform(value => socialLink(value, "instagram") ?? ""),
  whatsappChannelUrl: z.string().trim().max(2048).optional().default("")
    .refine(value => !value || Boolean(socialLink(value, "whatsapp")), { message: "Enter a valid WhatsApp channel URL." })
    .transform(value => socialLink(value, "whatsapp") ?? ""),

}).strict();

// Prevent private API responses from being cached
function respond(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}

// Verify logged-in business owner
async function getBusinessOwner() {
  const session = await auth();

  const ownerId = session?.user?.id;

  if (
    !ownerId ||
    !mongoose.isObjectIdOrHexString(ownerId)
  ) {
    return {
      ownerId: null,
      status: 401,
    };
  }

  await connectDB();

  const user = await User.exists({
    _id: ownerId,
    role: "business",
    isActive: true,
  });

  if (!user) {
    return {
      ownerId: null,
      status: 403,
    };
  }

  return {
    ownerId,
    status: 200,
  };
}

// Generate unique business slug
function generateSlug(name: string) {
  const base =
    name
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 70)
      .replace(/-+$/g, "") || "business";

  const uniqueId = randomBytes(8).toString("hex");

  return `${base}-${uniqueId}`;
}

// GET: Fetch logged-in owner's businesses
export async function GET() {
  try {
    const { ownerId, status } =
      await getBusinessOwner();

    if (!ownerId) {
      return respond(
        {
          success: false,
          error: "Access denied.",
        },
        status
      );
    }

    const businesses = await Business.find({
      ownerId,
    })
      .select(
        "name slug category description address city state country phone website googleReviewUrl instagramUrl whatsappChannelUrl logo isActive pendingApproval approvalRejected createdAt updatedAt"
      )
      .sort({ createdAt: -1 })
      .lean();

    return respond({
      success: true,
      businesses,
    });

  } catch {
    console.error("Unable to fetch businesses.");

    return respond(
      {
        success: false,
        error: "Unable to fetch businesses.",
      },
      500
    );
  }
}

// POST: Create a new business
export async function POST(request: Request) {
  try {

    // Local development only until production
    // security controls are implemented.
    if (process.env.NODE_ENV !== "development" && process.env.REVIEWAI_ENABLE_PRODUCTION_ACCESS !== "true") {
      return respond(
        {
          success: false,
          error: "Business creation is not enabled.",
        },
        503
      );
    }

    const { ownerId, status } =
      await getBusinessOwner();

    if (!ownerId) {
      return respond(
        {
          success: false,
          error: "Access denied.",
        },
        status
      );
    }

    const body = await readJson(request);

    const validation =
      businessSchema.safeParse(body);

    if (!validation.success) {
      return respond(
        {
          success: false,
          error:
            validation.error.issues[0]?.message ||
            "Invalid business information.",
        },
        400
      );
    }

    const data = validation.data;

    if (process.env.NODE_ENV !== "development" &&
        !await allowRequest(`business:create:${ownerId}`, 10, 60 * 60_000)) {
      return respond({ success: false, error: "Business creation limit reached. Try again later." }, 429);
    }

    // Ensure model indexes are initialized
    await Business.init();

    if (await Business.exists({ ownerId, pendingApproval: true })) {
      return respond({ success: false, error: "You already have a business request awaiting approval." }, 409);
    }

    const slug = generateSlug(data.name);

    // Owner ID is obtained from session,
    // never from customer-supplied input.
    const business = await Business.create({
      ...data,
      ownerId,
      slug,
      isActive: false,
      pendingApproval: true,
    });

    // Optional owner alert; a mail failure must never undo a saved business request.
    const notifyTo = process.env.REVIEWAI_ADMIN_NOTIFICATION_EMAIL?.trim();
    const mailKey = process.env.RESEND_API_KEY;
    const mailFrom = process.env.REVIEWAI_EMAIL_FROM;
    if (notifyTo && mailKey && mailFrom && z.string().email().safeParse(notifyTo).success) {
      after(async () => {
        try {
          if (!await allowRequest("admin:approval-email", 20, 60 * 60_000)) return;
          const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: "Bearer " + mailKey, "Content-Type": "application/json" },
            body: JSON.stringify({
              from: mailFrom, to: [notifyTo],
              subject: "ReviewAI: New business approval request",
              text: "A new business request is awaiting your approval. Sign in to ReviewAI and open the Admin Dashboard to verify payment and review the request.",
            }),
            signal: AbortSignal.timeout(10000),
          });
          if (!response.ok) console.warn("ReviewAI admin notification rejected:", response.status);
        } catch {
          console.warn("ReviewAI admin notification failed.");
        }
      });
    }

    return respond(
      {
        success: true,
        message: "Business request submitted for admin approval.",

        business: {
          _id: business._id.toString(),
          ...data,
          slug: business.slug,
          logo: business.logo,
          isActive: business.isActive,
          pendingApproval: business.pendingApproval,
          createdAt: business.createdAt,
          updatedAt: business.updatedAt,
        },
      },
      201
    );

  } catch (error) {

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return respond(
        {
          success: false,
          error:
            "A business request or identifier already exists. Check My Businesses before trying again.",
        },
        409
      );
    }

    console.error("Business creation failed.");

    return respond(
      {
        success: false,
        error:
          "Unable to create business. Please try again.",
      },
      500
    );
  }
}
