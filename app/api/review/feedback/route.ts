import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db/mongoose";
import Business from "@/lib/db/models/Business";
import User from "@/lib/db/models/User";
import FeedbackEvent from "@/lib/db/models/FeedbackEvent";
import { readJson } from "@/lib/read-json";
import { allowRequest } from "@/lib/request-limit";
import { googleReviewLink } from "@/lib/google-review-link";

const inputSchema = z.object({
  businessSlug: z.string().min(3).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  eventId: z.string().uuid(),
  kind: z.literal("google_click"),
}).strict();

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development" && process.env.REVIEWAI_ENABLE_PRODUCTION_ACCESS !== "true") {
    return NextResponse.json({ error: "Analytics is temporarily unavailable." }, { status: 503 });
  }
  try {
    const input = inputSchema.safeParse(await readJson(request));
    if (!input.success) return NextResponse.json({ error: "Invalid analytics event." }, { status: 400 });
    const data = input.data;
    await connectDB();
    const business = await Business.findOne({
      slug: data.businessSlug, isActive: true,
      pendingApproval: { $ne: true }, approvalRejected: { $ne: true },
    }).select("ownerId googleReviewUrl").lean();
    if (!business || !await User.exists({ _id: business.ownerId, role: "business", isActive: true })) {
      return NextResponse.json({ error: "Business unavailable." }, { status: 404 });
    }
    if (!googleReviewLink(business.googleReviewUrl)) {
      return NextResponse.json({ error: "Google review link unavailable." }, { status: 404 });
    }
    await FeedbackEvent.init();
    if (await FeedbackEvent.exists({ businessSlug: data.businessSlug, eventId: data.eventId, kind: data.kind })) {
      return NextResponse.json({ success: true });
    }
    if (!await allowRequest("feedback:global", 1000, 15 * 60_000) ||
        !await allowRequest("feedback:" + data.businessSlug + ":" + data.kind, 60, 15 * 60_000)) {
      return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
    }
    try {
      await FeedbackEvent.create(data);
    } catch (error) {
      if (typeof error !== "object" || error === null || !("code" in error) || error.code !== 11000) throw error;
      if (!await FeedbackEvent.exists({ businessSlug: data.businessSlug, eventId: data.eventId, kind: data.kind })) {
        return NextResponse.json({ error: "Conflicting analytics event." }, { status: 409 });
      }
    }
    return NextResponse.json({ success: true });
  } catch {
    console.error("ReviewAI analytics event failed.");
    return NextResponse.json({ error: "Unable to record analytics event." }, { status: 500 });
  }
}
