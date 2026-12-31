import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db/mongoose";
import Business from "@/lib/db/models/Business";
import User from "@/lib/db/models/User";
import FeedbackEvent from "@/lib/db/models/FeedbackEvent";
import { readJson } from "@/lib/read-json";
import { allowRequest } from "@/lib/request-limit";
import { experienceTags } from "@/lib/experience-tags";
import { googleReviewLink } from "@/lib/google-review-link";

const common = {
  businessSlug: z.string().min(3).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  eventId: z.string().uuid(),
};

const inputSchema = z.discriminatedUnion("kind", [
  z.object({
    ...common,
    kind: z.literal("feedback"),
    rating: z.number().int().min(1).max(5),
    tags: z.array(z.enum(experienceTags)).max(experienceTags.length),
    comment: z.string().trim().max(1000),
  }).strict(),
  z.object({ ...common, kind: z.literal("google_click") }).strict(),
]);

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development" && process.env.REVIEWAI_ENABLE_PRODUCTION_ACCESS !== "true") {
    return NextResponse.json({ error: "Feedback is temporarily unavailable." }, { status: 503 });
  }
  try {
    const input = inputSchema.safeParse(await readJson(request));
    if (!input.success) return NextResponse.json({ error: "Invalid feedback." }, { status: 400 });
    const data = input.data;
    await connectDB();
    const business = await Business.findOne({
      slug: data.businessSlug, isActive: true,
      pendingApproval: { $ne: true }, approvalRejected: { $ne: true },
    }).select("ownerId googleReviewUrl").lean();
    if (!business || !await User.exists({ _id: business.ownerId, role: "business", isActive: true })) {
      return NextResponse.json({ error: "Business unavailable." }, { status: 404 });
    }
    if (data.kind === "google_click" && !googleReviewLink(business.googleReviewUrl)) {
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
      await FeedbackEvent.create(data.kind === "feedback"
        ? { ...data, tags: [...new Set(data.tags)] }
        : data);
    } catch (error) {
      if (typeof error !== "object" || error === null || !("code" in error) || error.code !== 11000) throw error;
      if (!await FeedbackEvent.exists({ businessSlug: data.businessSlug, eventId: data.eventId, kind: data.kind })) {
        return NextResponse.json({ error: "Conflicting feedback request." }, { status: 409 });
      }
    }
    return NextResponse.json({ success: true });
  } catch {
    console.error("ReviewAI feedback submission failed.");
    return NextResponse.json({ error: "Unable to save feedback." }, { status: 500 });
  }
}
