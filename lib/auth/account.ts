import { createHash, randomBytes } from "node:crypto";
import { Types } from "mongoose";
import User from "@/lib/db/models/User";
import { publicOrigin } from "@/lib/validation/urls";

export const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
export const requiresVerification = () => process.env.NODE_ENV !== "development";
export function accountsEnabled() {
  return !requiresVerification() || (
    process.env.ENABLE_PRODUCTION_AUTH === "true" &&
    Boolean(publicOrigin() && process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 32 &&
      process.env.MONGODB_URI && process.env.RESEND_API_KEY && process.env.MAIL_FROM)
  );
}

export async function sendAccountLink(userId: Types.ObjectId, email: string, purpose: "verify" | "reset") {
  const origin = publicOrigin(), key = process.env.RESEND_API_KEY, from = process.env.MAIL_FROM;
  if (!origin || !key || !from) throw new Error("Account email is unavailable");
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + (purpose === "verify" ? 86400000 : 1800000));
  const fields = purpose === "verify"
    ? { verifyTokenHash: tokenHash(token), verifyExpires: expires }
    : { resetTokenHash: tokenHash(token), resetExpires: expires };
  await User.updateOne({ _id: userId, isActive: true }, { $set: fields });
  const url = origin + "/account/" + purpose + "?token=" + token;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [email],
      subject: purpose === "verify" ? "Verify your ReviewAI email" : "Reset your ReviewAI password",
      text: (purpose === "verify" ? "Confirm your email within 24 hours:" : "Reset your password within 30 minutes:") + "\n\n" + url + "\n\nIf you did not request this email, ignore it."
    }),
    signal: AbortSignal.timeout(10000), cache: "no-store",
  });
  if (!response.ok) throw new Error("Email delivery failed");
}
