import { NextResponse, after } from "next/server";
import { randomBytes, createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db/mongoose";
import User from "@/lib/db/models/User";
import { allowRequest } from "@/lib/request-limit";
import { readJson } from "@/lib/read-json";

const inputSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("request"),
    email: z.string().trim().toLowerCase().max(254).email(),
  }).strict(),
  z.object({
    action: z.literal("reset"),
    token: z.string().regex(/^[a-f0-9]{64}$/),
    password: z.string().min(15).refine((value) => !bcrypt.truncates(value)),
  }).strict(),
]);

const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const genericMessage = "If an eligible account exists, a reset link will be sent. Check your inbox and spam folder.";
const invalidLink = "This reset link is invalid or expired. Request a new link.";

function respond(data: object, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development" && process.env.REVIEWAI_ENABLE_PRODUCTION_ACCESS !== "true") {
    return respond({ error: "Account recovery is temporarily unavailable." }, 503);
  }

  try {
    const parsed = inputSchema.safeParse(await readJson(request));
    if (!parsed.success) return respond({ error: "Invalid recovery information." }, 400);
    const data = parsed.data;
    await connectDB();

    if (data.action === "request") {
      const key = process.env.RESEND_API_KEY;
      const from = process.env.REVIEWAI_EMAIL_FROM;
      const configured = process.env.AUTH_URL;
      if (!key || !from || !configured || !URL.canParse(configured)) {
        return respond({ error: "Email recovery is not configured. Contact ReviewAI support." }, 503);
      }
      const origin = new URL(configured);
      const local = origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname);
      if ((origin.protocol !== "https:" && !local) || origin.username || origin.password) {
        return respond({ error: "Email recovery is temporarily unavailable." }, 503);
      }
      const debug = local && process.env.REVIEWAI_RECOVERY_DEBUG === "true";
      if (!await allowRequest("recovery:request:global", 30, 15 * 60_000)) {
        if (debug) console.warn("[Recovery] Global request limit reached.");
        return respond({ error: "Too many requests. Try again later." }, 429);
      }
      if (!await allowRequest("recovery:email:" + data.email, 3, 60 * 60_000)) {
        if (debug) console.warn("[Recovery] Per-email limit reached (3 requests per UTC hour).");
        return respond({ message: genericMessage });
      }

      // Return the same response before doing account-specific work.
      after(async () => {
        try {
          const token = randomBytes(32).toString("hex");
          const tokenHash = hash(token);
          const account = await User.findOneAndUpdate(
            { email: data.email, role: "business", isActive: true },
            { $set: { passwordResetHash: tokenHash, passwordResetExpiresAt: new Date(Date.now() + 30 * 60_000) } },
            { returnDocument: "after" }
          ).select("email").lean();
          if (!account) {
            if (debug) console.warn("[Recovery] No active business account matched. Admin accounts are excluded.");
            return;
          }
          const resetUrl = new URL("/forgot-password", origin.origin);
          resetUrl.hash = token;
          const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: "Bearer " + key, "Content-Type": "application/json", "User-Agent": "ReviewAI/1.0" },
            body: JSON.stringify({
              from,
              to: [account.email],
              subject: "Reset your ReviewAI password",
              text: "A password reset was requested for your ReviewAI account.\n\n" + resetUrl.toString() +
                "\n\nThis link expires in 30 minutes and can be used once. If you did not request this, ignore this email.",
            }),
            signal: AbortSignal.timeout(10000),
          }).catch(() => null);
          if (!response?.ok) {
            // Never log the provider response body: it can contain personal data.
            const error = await response?.json().catch(() => null);
            const detail = typeof error?.message === "string" ? error.message : "";
            const reason = /only send testing emails|testing domain|own email address/i.test(detail)
              ? "Testing sender restriction: use the Resend account's authorized email or a verified domain."
              : response?.status === 401 ? "Invalid or restricted API key."
              : response?.status === 403 ? "Sender, domain or recipient permission denied. Check Resend Logs."
              : response?.status === 429 ? "Resend rate limit or quota reached."
              : response?.status === 422 ? "Resend rejected the email fields."
              : response ? "See Resend Logs for the provider error." : "No response from Resend (network or timeout).";
            console.error("[Recovery] Resend rejected the email.", response?.status ?? "NETWORK", reason);
            await User.updateOne({ _id: account._id, passwordResetHash: tokenHash },
              { $unset: { passwordResetHash: 1, passwordResetExpiresAt: 1 } });
          } else {
            const result = await response.json().catch(() => null);
            const id = typeof result?.id === "string" && /^[a-f0-9-]{36}$/i.test(result.id) ? result.id : "unavailable";
            console.info("[Recovery] Resend accepted the email. Delivery not yet confirmed. ID:", id);
          }
        } catch {
          console.error("ReviewAI password reset request failed.");
        }
      });
      return respond({ message: genericMessage });
    }

    if (!await allowRequest("recovery:reset:global", 60, 15 * 60_000)) {
      return respond({ error: "Too many requests. Try again later." }, 429);
    }
    const tokenHash = hash(data.token);
    const filter = { passwordResetHash: tokenHash, passwordResetExpiresAt: { $gt: new Date() }, role: "business" as const, isActive: true };
    const account = await User.exists(filter);
    if (!account) return respond({ error: invalidLink }, 400);
    const passwordHash = await bcrypt.hash(data.password, 12);
    // Recheck expiry and consume atomically: concurrent requests cannot reuse the link.
    const result = await User.updateOne(
      { ...filter, _id: account._id, passwordResetExpiresAt: { $gt: new Date() } },
      { $set: { passwordHash }, $unset: { passwordResetHash: 1, passwordResetExpiresAt: 1 }, $inc: { sessionVersion: 1 } }
    );
    if (result.modifiedCount !== 1) return respond({ error: invalidLink }, 400);
    return respond({ message: "Password updated. Sign in with your new password." });
  } catch {
    console.error("ReviewAI account recovery failed.");
    return respond({ error: "Account recovery is temporarily unavailable." }, 500);
  }
}
