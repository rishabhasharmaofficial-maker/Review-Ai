import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import User from "@/lib/db/models/User";
import { connectDB } from "@/lib/db/mongoose";
import { accountsEnabled, sendAccountLink, tokenHash } from "@/lib/auth/account";
import { readJson } from "@/lib/security/request";
import { clientKey, consumeLimits } from "@/lib/security/rate-limit";

const email = z.string().trim().toLowerCase().max(254).email();
const token = z.string().regex(/^[a-f0-9]{64}$/);
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("resend"), email }).strict(),
  z.object({ action: z.literal("forgot"), email }).strict(),
  z.object({ action: z.literal("verify"), token }).strict(),
  z.object({ action: z.literal("reset"), token, password: z.string().min(15).refine(p => !bcrypt.truncates(p)) }).strict(),
]);
const reply = (message: string, status = 200) => NextResponse.json(status < 400 ? { message } : { error: message }, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  if (!accountsEnabled() || !process.env.RESEND_API_KEY || !process.env.MAIL_FROM) return reply("Account email service is unavailable.", 503);
  try {
    const input = schema.safeParse(await readJson(request, 4096));
    if (!input.success) return reply("Invalid account request.", 400);
    const data = input.data;
    if (!await consumeLimits([
      { scope: "account-client", key: clientKey(request), max: 20, windowMs: 3600000 },
      { scope: "account-global", key: "all", max: 200, windowMs: 3600000 },
    ])) return reply("Too many attempts. Try again later.", 429);
    await connectDB();

    if (data.action === "resend" || data.action === "forgot") {
      const generic = "If an eligible account exists, check your inbox and spam folder.";
      if (!await consumeLimits([{ scope: "account-email-" + data.action, key: data.email, max: 3, windowMs: 3600000 }])) return reply(generic);
      const user = await User.findOne({ email: data.email, isActive: true }).select("email emailVerified").lean();
      if (user && (data.action === "resend" ? !user.emailVerified : Boolean(user.emailVerified))) {
        try { await sendAccountLink(user._id, user.email, data.action === "resend" ? "verify" : "reset"); }
        catch { console.error("Account email delivery failed"); }
      }
      return reply(generic);
    }

    if (data.action === "verify") {
      const result = await User.updateOne({ isActive: true, emailVerified: null, verifyTokenHash: tokenHash(data.token), verifyExpires: { $gt: new Date() } },
        { $set: { emailVerified: new Date() }, $unset: { verifyTokenHash: 1, verifyExpires: 1 } });
      return result.matchedCount ? reply("Email verified. You can now sign in.") : reply("Invalid or expired link. Request a new email.", 400);
    }

    const filter = { isActive: true, emailVerified: { $ne: null }, resetTokenHash: tokenHash(data.token), resetExpires: { $gt: new Date() } };
    if (!await User.exists(filter)) return reply("Invalid or expired link. Request a new email.", 400);
    const passwordHash = await bcrypt.hash(data.password, 12);
    const result = await User.updateOne(filter, { $set: { passwordHash }, $inc: { sessionVersion: 1 }, $unset: { resetTokenHash: 1, resetExpires: 1 } });
    return result.matchedCount ? reply("Password changed. Sign in again.") : reply("Invalid or expired link. Request a new email.", 400);
  } catch { return reply("Unable to process your request. Try again.", 503); }
}
